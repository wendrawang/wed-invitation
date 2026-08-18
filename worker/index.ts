/** Standalone Cloudflare Worker entry point for the wedding invitation. */
import handler from "vinext/server/app-router-entry";

interface AssetFetcher {
  fetch(request: Request): Promise<Response>;
}

interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  first<T>(): Promise<T | null>;
  run(): Promise<unknown>;
}

interface WeddingD1 {
  prepare(query: string): D1Statement;
}

interface WeddingR2Object {
  body: ReadableStream;
  size: number;
  httpEtag: string;
  writeHttpMetadata(headers: Headers): void;
}

interface WeddingR2 {
  get(key: string, options?: { range?: Headers }): Promise<WeddingR2Object | null>;
}

interface Env {
  ASSETS: AssetFetcher;
  DB: WeddingD1;
  MEDIA: WeddingR2;
  PUBLIC_SITE_URL?: string;
  CHECKIN_SECRET?: string;
  SHEETS_WEBHOOK_URL?: string;
  SHEETS_SHARED_SECRET?: string;
}

interface WorkerContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

type RsvpStatus = "pending" | "yes" | "no";

interface InvitationRow {
  id: string;
  guestToken: string;
  guestName: string;
  partySize: 2;
  rsvpStatus: RsvpStatus;
  note: string | null;
  qrToken: string | null;
  rsvpUpdatedAt: string | null;
  checkedInAt: string | null;
}

const INVITE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{24,128}$/;
const PASS_TOKEN_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const CHECKIN_COOKIE = "wedding_checkin_session";
const CHECKIN_SESSION_MESSAGE = "wendra-licia-checkin-v1";

const selectInvitation = `
  SELECT
    id,
    guest_token AS guestToken,
    guest_name AS guestName,
    party_size AS partySize,
    rsvp_status AS rsvpStatus,
    note,
    qr_token AS qrToken,
    rsvp_updated_at AS rsvpUpdatedAt,
    checked_in_at AS checkedInAt
  FROM invitations
`;

function json(data: unknown, status = 200, headers?: HeadersInit) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...headers,
    },
  });
}

function error(message: string, status: number) {
  return json({ error: message }, status);
}

function normalizeSiteUrl(request: Request, configuredUrl?: string) {
  const candidate = configuredUrl?.trim();
  if (candidate) {
    try {
      return new URL(candidate).origin;
    } catch {
      // Fall through to the request origin when configuration is incomplete.
    }
  }
  return new URL(request.url).origin;
}

function qrPayload(request: Request, env: Env, row: InvitationRow) {
  if (!row.qrToken) return null;
  return `${normalizeSiteUrl(request, env.PUBLIC_SITE_URL)}/check-in?pass=${encodeURIComponent(row.qrToken)}`;
}

function publicInvitation(request: Request, env: Env, row: InvitationRow) {
  return {
    guestName: row.guestName,
    partySize: 2 as const,
    rsvpStatus: row.rsvpStatus,
    note: row.note ?? "",
    qrPayload: row.rsvpStatus === "yes" ? qrPayload(request, env, row) : null,
    checkedIn: Boolean(row.checkedInAt),
  };
}

async function invitationByGuestToken(env: Env, token: string) {
  return env.DB.prepare(`${selectInvitation} WHERE guest_token = ? LIMIT 1`)
    .bind(token)
    .first<InvitationRow>();
}

async function invitationByPassToken(env: Env, pass: string) {
  return env.DB.prepare(`${selectInvitation} WHERE qr_token = ? LIMIT 1`)
    .bind(pass)
    .first<InvitationRow>();
}

async function parseJsonBody(request: Request) {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > 16_384) throw new Error("PAYLOAD_TOO_LARGE");
  return (await request.json()) as Record<string, unknown>;
}

async function digest(value: string) {
  return new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
  );
}

async function safeEqual(left: string, right: string) {
  const [leftDigest, rightDigest] = await Promise.all([digest(left), digest(right)]);
  let difference = leftDigest.length ^ rightDigest.length;
  for (let index = 0; index < leftDigest.length; index += 1) {
    difference |= leftDigest[index] ^ rightDigest[index];
  }
  return difference === 0;
}

async function checkinSessionValue(secret: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(CHECKIN_SESSION_MESSAGE)),
  );
  return btoa(String.fromCharCode(...signature))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

function readCookie(request: Request, name: string) {
  const prefix = `${name}=`;
  for (const cookie of (request.headers.get("cookie") ?? "").split(";")) {
    const value = cookie.trim();
    if (value.startsWith(prefix)) return value.slice(prefix.length);
  }
  return "";
}

async function isCheckinAuthorized(request: Request, env: Env) {
  if (!env.CHECKIN_SECRET || env.CHECKIN_SECRET.length < 16) return false;
  const cookie = readCookie(request, CHECKIN_COOKIE);
  if (!cookie) return false;
  return safeEqual(cookie, await checkinSessionValue(env.CHECKIN_SECRET));
}

async function syncToSheets(env: Env, row: InvitationRow) {
  if (!env.SHEETS_WEBHOOK_URL || !env.SHEETS_SHARED_SECRET) return;

  const response = await fetch(env.SHEETS_WEBHOOK_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      sharedSecret: env.SHEETS_SHARED_SECRET,
      invitationId: row.id,
      guestName: row.guestName,
      partySize: 2,
      rsvpStatus: row.rsvpStatus,
      note: row.note ?? "",
      rsvpUpdatedAt: row.rsvpUpdatedAt,
      checkedInAt: row.checkedInAt,
    }),
  });

  const result = (await response.json().catch(() => null)) as { ok?: boolean } | null;
  if (!response.ok || result?.ok !== true) {
    throw new Error(`Google Sheets sync failed with ${response.status}`);
  }
  await env.DB.prepare(
    "UPDATE invitations SET sheets_synced_at = datetime('now') WHERE id = ?",
  )
    .bind(row.id)
    .run();
}

async function handleInvitationLookup(request: Request, env: Env) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!INVITE_TOKEN_PATTERN.test(token)) return error("Tautan undangan tidak valid.", 400);

  const row = await invitationByGuestToken(env, token);
  if (!row) return error("Undangan tidak ditemukan.", 404);
  return json({ invitation: publicInvitation(request, env, row) });
}

async function handleRsvp(request: Request, env: Env, ctx: WorkerContext) {
  let body: Record<string, unknown>;
  try {
    body = await parseJsonBody(request);
  } catch (caught) {
    return error(caught instanceof Error && caught.message === "PAYLOAD_TOO_LARGE" ? "Data terlalu besar." : "Format data tidak valid.", 400);
  }

  const token = typeof body.token === "string" ? body.token : "";
  const attendance = body.attendance === "yes" || body.attendance === "no" ? body.attendance : null;
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 240) : "";

  if (!INVITE_TOKEN_PATTERN.test(token) || !attendance) {
    return error("Tautan atau pilihan RSVP tidak valid.", 400);
  }

  const existing = await invitationByGuestToken(env, token);
  if (!existing) return error("Undangan tidak ditemukan.", 404);

  if (attendance === "yes") {
    const generatedPass = crypto.randomUUID();
    await env.DB.prepare(`
      UPDATE invitations
      SET rsvp_status = 'yes', note = ?, qr_token = COALESCE(qr_token, ?),
          rsvp_updated_at = datetime('now'), checked_in_at = NULL,
          sheets_synced_at = NULL
      WHERE guest_token = ?
    `)
      .bind(note, generatedPass, token)
      .run();
  } else {
    await env.DB.prepare(`
      UPDATE invitations
      SET rsvp_status = 'no', note = ?, qr_token = NULL,
          rsvp_updated_at = datetime('now'), checked_in_at = NULL,
          sheets_synced_at = NULL
      WHERE guest_token = ?
    `)
      .bind(note, token)
      .run();
  }

  const updated = await invitationByGuestToken(env, token);
  if (!updated) return error("RSVP belum berhasil disimpan.", 500);

  ctx.waitUntil(
    syncToSheets(env, updated).catch((caught) => {
      console.error("Optional Google Sheets sync failed", caught);
    }),
  );

  return json({ invitation: publicInvitation(request, env, updated) });
}

async function handleCheckinLogin(request: Request, env: Env) {
  if (!env.CHECKIN_SECRET || env.CHECKIN_SECRET.length < 16) {
    return error("CHECKIN_SECRET belum dikonfigurasi.", 503);
  }

  let body: Record<string, unknown>;
  try {
    body = await parseJsonBody(request);
  } catch {
    return error("Format data tidak valid.", 400);
  }
  const secret = typeof body.secret === "string" ? body.secret : "";
  if (!(await safeEqual(secret, env.CHECKIN_SECRET))) {
    return error("Passphrase petugas salah.", 401);
  }

  const session = await checkinSessionValue(env.CHECKIN_SECRET);
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return json(
    { ok: true },
    200,
    {
      "set-cookie": `${CHECKIN_COOKIE}=${session}; HttpOnly${secure}; SameSite=Strict; Path=/; Max-Age=43200`,
    },
  );
}

async function handleCheckin(request: Request, env: Env, ctx: WorkerContext) {
  if (!(await isCheckinAuthorized(request, env))) return error("Petugas perlu masuk.", 401);

  let pass = "";
  if (request.method === "GET") {
    pass = new URL(request.url).searchParams.get("pass") ?? "";
  } else {
    try {
      const body = await parseJsonBody(request);
      pass = typeof body.pass === "string" ? body.pass : "";
    } catch {
      return error("Format data tidak valid.", 400);
    }
  }

  if (!PASS_TOKEN_PATTERN.test(pass)) return error("QR pass tidak valid.", 400);
  let row = await invitationByPassToken(env, pass);
  if (!row) return error("QR pass tidak ditemukan atau sudah dibatalkan.", 404);
  if (row.rsvpStatus !== "yes") return error("Tamu belum mengonfirmasi kehadiran.", 409);

  const wasAlreadyCheckedIn = Boolean(row.checkedInAt);
  if (request.method === "POST" && !wasAlreadyCheckedIn) {
    await env.DB.prepare(
      "UPDATE invitations SET checked_in_at = datetime('now'), sheets_synced_at = NULL WHERE qr_token = ? AND checked_in_at IS NULL",
    )
      .bind(pass)
      .run();
    row = (await invitationByPassToken(env, pass)) ?? row;
    ctx.waitUntil(
      syncToSheets(env, row).catch((caught) => console.error("Optional Google Sheets sync failed", caught)),
    );
  }

  return json({
    invitation: {
      guestName: row.guestName,
      partySize: 2,
      rsvpStatus: row.rsvpStatus,
      checkedInAt: row.checkedInAt,
      wasAlreadyCheckedIn,
    },
  });
}

async function handleR2Media(request: Request, env: Env) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed", { status: 405, headers: { allow: "GET, HEAD" } });
  }

  const url = new URL(request.url);
  const key = decodeURIComponent(url.pathname.slice("/media-r2/".length));
  if (!key || key.includes("..") || key.startsWith("/")) return new Response("Not found", { status: 404 });

  const object = await env.MEDIA.get(key, { range: request.headers });
  if (!object) return new Response("Not found", { status: 404 });

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("accept-ranges", "bytes");
  headers.set("cache-control", "public, max-age=31536000, immutable");
  headers.set("x-content-type-options", "nosniff");

  const range = (object as unknown as { range?: { offset: number; length: number } }).range;
  if (range) headers.set("content-range", `bytes ${range.offset}-${range.offset + range.length - 1}/${object.size}`);

  return new Response(request.method === "HEAD" ? null : object.body, {
    status: range ? 206 : 200,
    headers,
  });
}

function withSecurityHeaders(response: Response) {
  const secured = new Response(response.body, response);
  secured.headers.set("x-content-type-options", "nosniff");
  secured.headers.set("referrer-policy", "strict-origin-when-cross-origin");
  secured.headers.set("permissions-policy", "camera=(), microphone=(), geolocation=()");
  secured.headers.set("x-frame-options", "DENY");
  return secured;
}

const worker = {
  async fetch(request: Request, env: Env, ctx: WorkerContext): Promise<Response> {
    const url = new URL(request.url);

    try {
      if (request.method === "GET" && url.pathname === "/api/invitation") {
        return handleInvitationLookup(request, env);
      }
      if (request.method === "POST" && url.pathname === "/api/rsvp") {
        return handleRsvp(request, env, ctx);
      }
      if (request.method === "POST" && url.pathname === "/api/check-in/login") {
        return handleCheckinLogin(request, env);
      }
      if ((request.method === "GET" || request.method === "POST") && url.pathname === "/api/check-in") {
        return handleCheckin(request, env, ctx);
      }
      if (url.pathname.startsWith("/media-r2/")) {
        return handleR2Media(request, env);
      }

      return withSecurityHeaders(await handler.fetch(request, env, ctx));
    } catch (caught) {
      console.error("Unhandled worker error", caught);
      return error("Terjadi gangguan sementara. Silakan coba lagi.", 500);
    }
  },
};

export default worker;
