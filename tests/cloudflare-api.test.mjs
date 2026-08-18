import assert from "node:assert/strict";
import test from "node:test";

class MemoryD1 {
  constructor(row) {
    this.row = row;
  }

  prepare(source) {
    const sql = source.replace(/\s+/g, " ").trim();
    let values = [];
    const row = this.row;

    return {
      bind(...nextValues) {
        values = nextValues;
        return this;
      },
      async first() {
        if (sql.includes("WHERE guest_token = ?")) {
          return row.guestToken === values[0] ? { ...row } : null;
        }
        if (sql.includes("WHERE qr_token = ?")) {
          return row.qrToken === values[0] ? { ...row } : null;
        }
        return null;
      },
      async run() {
        if (sql.includes("SET rsvp_status = 'yes'")) {
          const [note, generatedPass, token] = values;
          if (row.guestToken === token) {
            row.rsvpStatus = "yes";
            row.note = note;
            row.qrToken ||= generatedPass;
            row.rsvpUpdatedAt = new Date().toISOString();
            row.checkedInAt = null;
          }
        } else if (sql.includes("SET rsvp_status = 'no'")) {
          const [note, token] = values;
          if (row.guestToken === token) {
            row.rsvpStatus = "no";
            row.note = note;
            row.qrToken = null;
            row.checkedInAt = null;
          }
        } else if (sql.includes("SET checked_in_at = datetime('now')")) {
          if (row.qrToken === values[0] && !row.checkedInAt) {
            row.checkedInAt = new Date().toISOString();
          }
        }
        return { meta: { changes: 1 } };
      },
    };
  }
}

const requestContext = {
  waitUntil() {},
  passThroughOnException() {},
};

test("personalized RSVP stays fixed at two people and produces a check-in pass", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("api-test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  const token = "abcdefghijklmnopqrstuvwxyzABCDEF";
  const database = new MemoryD1({
    id: "f9c4b34b-2862-4ac2-87a1-7a88a2b77fd6",
    guestToken: token,
    guestName: "Bapak Andi & Ibu Sari",
    partySize: 2,
    rsvpStatus: "pending",
    note: null,
    qrToken: null,
    rsvpUpdatedAt: null,
    checkedInAt: null,
  });
  const env = {
    DB: database,
    PUBLIC_SITE_URL: "https://wendrafelicia.com",
    CHECKIN_SECRET: "petugas-test-minimal-16-karakter",
    ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) },
  };

  const lookup = await worker.fetch(
    new Request(`https://wendrafelicia.com/api/invitation?token=${token}`),
    env,
    requestContext,
  );
  assert.equal(lookup.status, 200);
  assert.equal((await lookup.json()).invitation.partySize, 2);

  const rsvp = await worker.fetch(
    new Request("https://wendrafelicia.com/api/rsvp", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token, attendance: "yes", note: "Sampai jumpa!", partySize: 99 }),
    }),
    env,
    requestContext,
  );
  assert.equal(rsvp.status, 200);
  const rsvpBody = await rsvp.json();
  assert.equal(rsvpBody.invitation.partySize, 2);
  assert.match(rsvpBody.invitation.qrPayload, /^https:\/\/wendrafelicia\.com\/check-in\?pass=/);

  const pass = new URL(rsvpBody.invitation.qrPayload).searchParams.get("pass");
  assert.ok(pass);

  const login = await worker.fetch(
    new Request("https://wendrafelicia.com/api/check-in/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ secret: env.CHECKIN_SECRET }),
    }),
    env,
    requestContext,
  );
  assert.equal(login.status, 200);
  const cookie = login.headers.get("set-cookie")?.split(";", 1)[0];
  assert.ok(cookie);

  const checkin = await worker.fetch(
    new Request("https://wendrafelicia.com/api/check-in", {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ pass }),
    }),
    env,
    requestContext,
  );
  assert.equal(checkin.status, 200);
  const checkinBody = await checkin.json();
  assert.equal(checkinBody.invitation.guestName, "Bapak Andi & Ibu Sari");
  assert.equal(checkinBody.invitation.partySize, 2);
  assert.ok(checkinBody.invitation.checkedInAt);

  const duplicate = await worker.fetch(
    new Request("https://wendrafelicia.com/api/check-in", {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ pass }),
    }),
    env,
    requestContext,
  );
  assert.equal(duplicate.status, 200);
  assert.equal((await duplicate.json()).invitation.wasAlreadyCheckedIn, true);
});
