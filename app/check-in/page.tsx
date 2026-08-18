"use client";

import { FormEvent, useEffect, useState } from "react";
import { weddingConfig, weddingDerived } from "../wedding.config";

type ScreenState = "checking" | "locked" | "ready" | "checked-in" | "error";

interface CheckinResponse {
  invitation?: {
    guestName: string;
    partySize: 2;
    rsvpStatus: "yes";
    checkedInAt: string | null;
    wasAlreadyCheckedIn: boolean;
  };
  error?: string;
}

export default function CheckinPage() {
  const [pass] = useState(() =>
    typeof window === "undefined"
      ? ""
      : new URLSearchParams(window.location.search).get("pass") ?? "",
  );
  const [secret, setSecret] = useState("");
  const [state, setState] = useState<ScreenState>("checking");
  const [message, setMessage] = useState("Memeriksa QR pass…");
  const [invitation, setInvitation] = useState<CheckinResponse["invitation"]>();

  const inspectPass = async (passValue: string) => {
    if (!passValue) {
      setState("error");
      setMessage("QR pass tidak ditemukan pada tautan ini.");
      return;
    }

    const response = await fetch(`/api/check-in?pass=${encodeURIComponent(passValue)}`, {
      headers: { accept: "application/json" },
      cache: "no-store",
    });
    const result = (await response.json()) as CheckinResponse;
    if (response.status === 401) {
      setState("locked");
      setMessage("Masuk sebagai petugas untuk memvalidasi QR.");
      return;
    }
    if (!response.ok || !result.invitation) {
      setState("error");
      setMessage(result.error || "QR pass tidak dapat dibaca.");
      return;
    }

    setInvitation(result.invitation);
    if (result.invitation.checkedInAt) {
      setState("checked-in");
      setMessage("Tamu ini sudah tercatat check-in.");
    } else {
      setState("ready");
      setMessage("QR valid. Cocokkan nama, lalu konfirmasi kedatangan.");
    }
  };

  useEffect(() => {
    window.queueMicrotask(() => {
      inspectPass(pass).catch(() => {
        setState("error");
        setMessage("Terjadi gangguan saat memeriksa QR.");
      });
    });
  }, [pass]);

  const login = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setState("checking");
    setMessage("Memeriksa passphrase petugas…");
    const response = await fetch("/api/check-in/login", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ secret }),
    });
    const result = (await response.json()) as CheckinResponse;
    if (!response.ok) {
      setState("locked");
      setMessage(result.error || "Belum dapat masuk.");
      return;
    }
    setSecret("");
    await inspectPass(pass);
  };

  const confirmCheckin = async () => {
    setState("checking");
    setMessage("Menyimpan check-in…");
    const response = await fetch("/api/check-in", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ pass }),
    });
    const result = (await response.json()) as CheckinResponse;
    if (!response.ok || !result.invitation) {
      setState(response.status === 401 ? "locked" : "error");
      setMessage(result.error || "Check-in belum berhasil.");
      return;
    }
    setInvitation(result.invitation);
    setState("checked-in");
    setMessage(result.invitation.wasAlreadyCheckedIn ? "Tamu ini sebelumnya sudah check-in." : "Check-in berhasil disimpan.");
  };

  return (
    <main className="checkin-shell">
      <section className="checkin-card" aria-labelledby="checkin-title">
        <p className="section-kicker">Staff check-in · {weddingDerived.date.hero}</p>
        <h1 id="checkin-title">{weddingDerived.coupleName}</h1>
        <p className={`checkin-message ${state === "error" ? "error" : ""}`} role="status">{message}</p>

        {state === "locked" && (
          <form className="checkin-login" onSubmit={login}>
            <label>
              <span>Passphrase petugas</span>
              <input type="password" value={secret} onChange={(event) => setSecret(event.target.value)} minLength={16} autoComplete="current-password" required />
            </label>
            <button type="submit">Masuk &amp; periksa QR</button>
          </form>
        )}

        {invitation && state !== "locked" && (
          <div className="checkin-result">
            <span>Invitation for</span>
            <strong>{invitation.guestName}</strong>
            <dl>
              <div><dt>Admit</dt><dd>{invitation.partySize} orang</dd></div>
              <div><dt>RSVP</dt><dd>Hadir</dd></div>
            </dl>
            {state === "ready" && <button onClick={confirmCheckin}>Konfirmasi check-in</button>}
            {state === "checked-in" && <div className="checkin-success">✓ Checked in</div>}
          </div>
        )}

        <p className="checkin-venue">{weddingConfig.event.venue.name} · {weddingConfig.event.city}</p>
      </section>
    </main>
  );
}
