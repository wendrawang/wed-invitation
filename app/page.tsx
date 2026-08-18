"use client";

import { FormEvent, useEffect, useState } from "react";
import { OpeningEnvelope } from "./components/OpeningEnvelope";
import { weddingConfig, weddingDerived } from "./wedding.config";

type Attendance = "yes" | "no" | null;
type GiftView = "transfer" | "registry";
type InviteState = "loading" | "ready" | "preview" | "missing" | "invalid";

interface InvitationApiResponse {
  invitation?: {
    guestName: string;
    partySize: 2;
    rsvpStatus: "pending" | "yes" | "no";
    note: string;
    qrPayload: string | null;
    checkedIn: boolean;
  };
  error?: string;
}

const { couple, invitation, event, media, bankAccounts, giftIdeas, copy, theme } =
  weddingConfig;

const scrollTo = (id: string) => {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
};

export default function Home() {
  const [guestName, setGuestName] = useState<string>(invitation.defaultGuestName);
  const [inviteToken, setInviteToken] = useState("");
  const [inviteState, setInviteState] = useState<InviteState>("loading");
  const [attendance, setAttendance] = useState<Attendance>(null);
  const [note, setNote] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [videoOpen, setVideoOpen] = useState(false);
  const [giftOpen, setGiftOpen] = useState(false);
  const [giftView, setGiftView] = useState<GiftView>("transfer");
  const [notice, setNotice] = useState("");

  const makeQrCode = async (payload: string) => {
    const QRCode = await import("qrcode");
    return QRCode.toDataURL(payload, {
      width: 640,
      margin: 2,
      color: { dark: theme.colors.ink, light: theme.colors.paper },
    });
  };

  useEffect(() => {
    let cancelled = false;
    window.queueMicrotask(() => {
      if (cancelled) return;
      const params = new URLSearchParams(window.location.search);
      const token = params.get("invite")?.trim() ?? "";
      const preview = params.get("preview") === "1";

      if (!token) {
        const previewName = params.get("to")?.trim().slice(0, 60);
        if (preview) {
          if (previewName) setGuestName(previewName);
          setInviteState("preview");
        } else {
          setInviteState("missing");
        }
        return;
      }

      setInviteToken(token);
      fetch(`/api/invitation?token=${encodeURIComponent(token)}`, {
        headers: { accept: "application/json" },
        cache: "no-store",
      })
        .then(async (response) => {
          const result = (await response.json()) as InvitationApiResponse;
          if (!response.ok || !result.invitation) throw new Error(result.error || "Undangan tidak ditemukan.");
          return result.invitation;
        })
        .then(async (record) => {
          if (cancelled) return;
          setGuestName(record.guestName);
          setAttendance(record.rsvpStatus === "pending" ? null : record.rsvpStatus);
          setNote(record.note);
          if (record.rsvpStatus === "yes" && record.qrPayload) {
            setQrCode(await makeQrCode(record.qrPayload));
            setSubmitted(true);
          } else if (record.rsvpStatus === "no") {
            setSubmitted(true);
          }
          setInviteState("ready");
        })
        .catch((caught) => {
          if (!cancelled) {
            console.error("Unable to resolve invitation", caught);
            setInviteState("invalid");
          }
        });
    });

    return () => {
      cancelled = true;
    };
    // The URL is intentionally read once: each page load represents one invitation.
  }, []);

  const showNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3200);
  };

  const copyAccountNumber = async (bank: string, accountNumber: string) => {
    try {
      await navigator.clipboard.writeText(accountNumber.replace(/\s/g, ""));
      showNotice(`Nomor rekening ${bank} berhasil disalin.`);
    } catch {
      showNotice("Belum dapat menyalin otomatis. Silakan tekan lama pada nomor rekening.");
    }
  };

  const handleSubmit = async (formEvent: FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault();
    if (!attendance || inviteState !== "ready" || !inviteToken) {
      showNotice("Buka tautan undangan pribadi Anda untuk mengirim RSVP.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ token: inviteToken, attendance, note }),
      });
      const result = (await response.json()) as InvitationApiResponse;
      if (!response.ok || !result.invitation) {
        throw new Error(result.error || "RSVP belum berhasil disimpan.");
      }

      if (attendance === "yes" && result.invitation.qrPayload) {
        setQrCode(await makeQrCode(result.invitation.qrPayload));
      } else {
        setQrCode(null);
      }

      setSubmitted(true);
      window.setTimeout(() => scrollTo("confirmation"), 80);
    } catch (error) {
      console.error("Unable to save RSVP", error);
      showNotice(error instanceof Error ? error.message : "RSVP belum berhasil disimpan. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main>
      <OpeningEnvelope guestName={guestName} />

      <header className="site-nav" aria-label="Navigasi undangan">
        <button className="monogram" onClick={() => scrollTo("top")} aria-label="Kembali ke awal">
          {couple.partnerOne.charAt(0)}<span>&amp;</span>{couple.partnerTwo.charAt(0)}
        </button>
        <button className="nav-rsvp" onClick={() => scrollTo("rsvp")}>
          RSVP <span aria-hidden="true">↘</span>
        </button>
      </header>

      <section className="hero" id="top" aria-labelledby="couple-names" tabIndex={-1}>
        <div className="hero-wash" aria-hidden="true" />
        <p className="guest-line">
          With love, for <span>{guestName}</span>
        </p>

        <div className={media.heroPhoto ? "hero-photo photo-placeholder has-photo" : "hero-photo photo-placeholder"} role="img" aria-label={`Foto utama ${weddingDerived.coupleName}`}>
          {media.heroPhoto && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="photo-slot-image" src={media.heroPhoto} alt={`Foto utama ${weddingDerived.coupleName}`} loading="eager" fetchPriority="high" />
          )}
          <span className="photo-index">Portrait · 01</span>
          {!media.heroPhoto && <span className="photo-note">Your photograph will live here</span>}
        </div>

        <div className="hero-title">
          <p className="eyebrow">THE WEDDING OF</p>
          <h1 id="couple-names">
            <span>{couple.partnerOne}</span>
            <em>&amp;</em>
            <span>{couple.partnerTwo}</span>
          </h1>
          <p className="date-line">{weddingDerived.date.hero} · {event.venue.name.toUpperCase()} · {event.city.toUpperCase()}</p>
        </div>

        <button className="enter-button" onClick={() => scrollTo("invitation")}>
          Enter invitation <span aria-hidden="true">↓</span>
        </button>
      </section>

      <section className="invitation section" id="invitation">
        <p className="section-kicker">A quiet celebration of us</p>
        <blockquote>
          “{copy.invitationQuote[0]}
          <br />{copy.invitationQuote[1]}”
        </blockquote>
        <p className="invitation-copy">
          {copy.invitationBody}
        </p>
        <div className="fine-rule" aria-hidden="true" />
      </section>

      <section className="story section" aria-labelledby="story-title">
        <div className="story-heading">
          <p className="section-kicker">Portraits of a promise</p>
          <h2 id="story-title">A story told<br /><em>in still moments.</em></h2>
        </div>

        <div className="editorial-grid">
          <div className={media.portraitPhoto ? "photo-placeholder portrait-one has-photo" : "photo-placeholder portrait-one"} role="img" aria-label={`Foto portrait ${weddingDerived.coupleName}`}>
            {media.portraitPhoto && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="photo-slot-image" src={media.portraitPhoto} alt={`Foto portrait ${weddingDerived.coupleName}`} loading="lazy" />
            )}
            <span className="photo-index">Portrait · 02</span>
          </div>
          <p className="image-caption">{copy.storyCaption}</p>
          <div className={media.detailPhoto ? "photo-placeholder portrait-two has-photo" : "photo-placeholder portrait-two"} role="img" aria-label={`Foto detail ${weddingDerived.coupleName}`}>
            {media.detailPhoto && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="photo-slot-image" src={media.detailPhoto} alt={`Foto detail ${weddingDerived.coupleName}`} loading="lazy" />
            )}
            <span className="photo-index">Detail · 03</span>
          </div>
          <div className="story-number" aria-hidden="true">01</div>
        </div>
      </section>

      <section className="event section" aria-labelledby="event-title">
        <div className="event-date" aria-hidden="true">
          <span>{weddingDerived.date.day}</span>
          <small>{weddingDerived.date.monthShort} · {weddingDerived.date.year}</small>
        </div>
        <div className="event-content">
          <p className="section-kicker">Save our date</p>
          <h2 id="event-title">{weddingDerived.date.weekdayEnglish}<br /><em>{weddingDerived.date.dayOrdinalEnglish} of {weddingDerived.date.monthLong}</em></h2>
          <dl className="event-meta">
            <div>
              <dt>Date</dt>
              <dd>{weddingDerived.date.fullIndonesian}</dd>
            </div>
            <div>
              <dt>{event.blessing.label}</dt>
              <dd><strong>{event.venue.name}</strong><small>{event.blessing.time}</small></dd>
            </div>
            <div>
              <dt>{event.reception.label}</dt>
              <dd><strong>{event.venue.name}</strong><small>{event.reception.time}</small></dd>
            </div>
            <div>
              <dt>Address</dt>
              <dd className="venue-address">{event.venue.address}</dd>
            </div>
          </dl>
          <div className="action-row">
            <a href={event.calendarPath}>Add to calendar <span aria-hidden="true">↗</span></a>
            <a href={event.venue.mapsUrl} target="_blank" rel="noreferrer">Get directions <span aria-hidden="true">↗</span></a>
          </div>
        </div>
      </section>

      <section className="film section" aria-labelledby="film-title">
        <div className="film-heading">
          <p className="section-kicker">Our film</p>
          <h2 id="film-title">A little piece<br />of <em>forever.</em></h2>
        </div>
        <button className="film-poster" onClick={() => setVideoOpen(true)} aria-label="Buka preview video prewedding">
          {media.filmPoster && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="film-poster-image" src={media.filmPoster} alt="Poster video prewedding" loading="lazy" />
          )}
          <span className="film-frame">PREWEDDING FILM · {media.filmDurationLabel}</span>
          <span className="play-button" aria-hidden="true">Play</span>
          <span className="film-caption">Video loads only after you press play</span>
        </button>
      </section>

      <section className="rsvp section" id="rsvp" aria-labelledby="rsvp-title">
        <div className="rsvp-intro">
          <p className="section-kicker">Kindly reply</p>
          <h2 id="rsvp-title">Will you be<br /><em>joining us?</em></h2>
          <p>Respons Anda membantu kami mempersiapkan hari itu dengan lebih baik.</p>
        </div>

        {!submitted ? (
          <form className="rsvp-form" onSubmit={handleSubmit}>
            <div className="guest-identity">
              <span>Invitation for</span>
              <strong>{guestName}</strong>
            </div>

            {inviteState !== "ready" && (
              <p className={`invite-status ${inviteState === "invalid" ? "error" : ""}`} role="status">
                {inviteState === "loading" && "Memeriksa tautan undangan…"}
                {inviteState === "preview" && "Mode preview — RSVP dinonaktifkan. Gunakan tautan pribadi hasil generator untuk pengujian penuh."}
                {inviteState === "missing" && "Tautan ini belum memuat kode undangan pribadi. Minta kembali link Anda kepada Wendra & Licia."}
                {inviteState === "invalid" && "Kode undangan tidak ditemukan atau sudah tidak berlaku."}
              </p>
            )}

            <div className="guest-allocation" aria-label="Undangan berlaku untuk dua orang">
              <div>
                <span>Invitation admits</span>
                <strong>02</strong>
              </div>
              <p>Undangan ini tetap berlaku untuk {invitation.partySize} orang, baik Anda hadir sendiri maupun berdua. QR pass akan selalu mencakup dua tamu.</p>
            </div>

            <fieldset>
              <legend>Konfirmasi kehadiran</legend>
              <div className="choice-grid">
                <label className={attendance === "yes" ? "choice selected" : "choice"}>
                  <input type="radio" name="attendance" value="yes" checked={attendance === "yes"} onChange={() => setAttendance("yes")} />
                  <span>Dengan senang hati hadir</span>
                </label>
                <label className={attendance === "no" ? "choice selected" : "choice"}>
                  <input type="radio" name="attendance" value="no" checked={attendance === "no"} onChange={() => setAttendance("no")} />
                  <span>Maaf, belum dapat hadir</span>
                </label>
              </div>
            </fieldset>

            <label className="note-field">
              <span>Pesan untuk kami <small>(optional)</small></span>
              <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} maxLength={240} placeholder="Write a little note…" />
            </label>

            <button className="submit-button" type="submit" disabled={!attendance || submitting || inviteState !== "ready"}>
              {submitting ? "Preparing your reply…" : "Send my reply"}
              <span aria-hidden="true">→</span>
            </button>
          </form>
        ) : (
          <div className="confirmation" id="confirmation" tabIndex={-1}>
            {attendance === "yes" && qrCode ? (
              <>
                <p className="section-kicker">Your invitation pass</p>
                <h3>We cannot wait<br />to see you.</h3>
                <div className="pass-card">
                  {/* QR is generated after interaction, so it is never an LCP asset. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={qrCode} alt={`QR pass untuk ${guestName}`} width="260" height="260" />
                  <div className="pass-details">
                    <span>Guest</span>
                    <strong>{guestName}</strong>
                    <span>Admit</span>
                    <strong>{invitation.partySize} people</strong>
                  </div>
                </div>
                <p className="prototype-note">Simpan QR ini dan tunjukkan saat check-in. Pass berlaku satu kali untuk undangan berisi dua orang.</p>
              </>
            ) : (
              <>
                <p className="section-kicker">Thank you for letting us know</p>
                <h3>You will be<br />in our thoughts.</h3>
                <p className="decline-copy">Terima kasih sudah memberikan kabar. Kehangatan dan doa Anda tetap berarti bagi kami.</p>
              </>
            )}
            <button className="edit-reply" onClick={() => { setSubmitted(false); setQrCode(null); }}>Edit my reply</button>
          </div>
        )}
      </section>

      <section className="gift section" aria-labelledby="gift-title">
        <div className="gift-heading">
          <p className="section-kicker">A gentle gesture</p>
          <h2 id="gift-title">Your presence<br />is <em>enough.</em></h2>
          <p>
            Kehadiran dan doa Anda sudah menjadi hadiah yang paling berarti. Jika Anda tetap ingin mengirimkan tanda kasih, kami menyediakannya dengan penuh terima kasih.
          </p>
        </div>
        <button className="gift-reveal" onClick={() => setGiftOpen(true)}>
          <span>Lihat pilihan tanda kasih</span>
          <span aria-hidden="true">＋</span>
        </button>
        <p className="gift-footnote">Sepenuhnya opsional · detail hanya tampil setelah tombol dibuka</p>
      </section>

      <footer className="closing section">
        <p className="section-kicker">With all our love</p>
        <h2>{couple.partnerOne} <em>&amp;</em> {couple.partnerTwo}</h2>
        <p>We hope to celebrate with you.</p>
        <span className="footer-date">{event.venue.name.toUpperCase()} · {weddingDerived.date.hero}</span>
      </footer>

      {videoOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setVideoOpen(false)}>
          <div className="film-modal" role="dialog" aria-modal="true" aria-labelledby="film-modal-title" onMouseDown={(event) => event.stopPropagation()}>
            <button className="modal-close" onClick={() => setVideoOpen(false)} aria-label="Tutup video">×</button>
            {media.filmVideo ? (
              <>
                <p className="section-kicker">Our prewedding film</p>
                <h2 id="film-modal-title">A little piece<br /><em>of forever.</em></h2>
                <video className="film-video" controls autoPlay preload="metadata" poster={media.filmPoster || undefined}>
                  <source src={media.filmVideo} />
                  Browser Anda belum mendukung pemutar video.
                </video>
              </>
            ) : (
              <>
                <p className="section-kicker">Optimized film placeholder</p>
                <h2 id="film-modal-title">Your prewedding film<br /><em>will play here.</em></h2>
                <p>Isi `media.filmVideo` di wedding.config.ts. Video baru dimuat setelah tombol play ditekan.</p>
              </>
            )}
          </div>
        </div>
      )}

      {giftOpen && (
        <div className="modal-backdrop gift-backdrop" role="presentation" onMouseDown={() => setGiftOpen(false)}>
          <div className="gift-modal" role="dialog" aria-modal="true" aria-labelledby="gift-modal-title" onMouseDown={(event) => event.stopPropagation()}>
            <button className="modal-close" onClick={() => setGiftOpen(false)} aria-label="Tutup pilihan tanda kasih">×</button>
            <p className="section-kicker">Tanda kasih · optional</p>
            <h2 id="gift-modal-title">A small gesture,<br /><em>held with gratitude.</em></h2>

            <div className="gift-tabs" role="tablist" aria-label="Pilihan tanda kasih">
              <button type="button" role="tab" aria-selected={giftView === "transfer"} className={giftView === "transfer" ? "active" : ""} onClick={() => setGiftView("transfer")}>Transfer</button>
              <button type="button" role="tab" aria-selected={giftView === "registry"} className={giftView === "registry" ? "active" : ""} onClick={() => setGiftView("registry")}>Gift registry</button>
            </div>

            {giftView === "transfer" ? (
              <div className="gift-panel" role="tabpanel">
                <p className="gift-panel-copy">Untuk tanda kasih dalam bentuk transfer, detail rekening hanya ditampilkan di ruang ini.</p>
                <div className="bank-list">
                  {bankAccounts.map((account) => (
                    <div className="bank-card" key={account.bank}>
                      <div>
                        <span className="bank-name">{account.bank} {account.isDummy && <em>Nomor demo</em>}</span>
                        <strong>{account.number}</strong>
                        <small>a.n. {account.holder}</small>
                      </div>
                      <button type="button" onClick={() => copyAccountNumber(account.bank, account.number)}>
                        Copy nomor
                      </button>
                    </div>
                  ))}
                </div>
                <p className="secure-note">Nomor rekening pada versi ini masih berupa data dummy. Tidak ada nominal yang disarankan dan tidak ada biaya tambahan dari situs ini.</p>
              </div>
            ) : (
              <div className="gift-panel" role="tabpanel">
                <p className="gift-panel-copy">Pilihan kecil yang nantinya terhubung ke checkout resmi toko atau gift registry.</p>
                <div className="registry-list">
                  {giftIdeas.map((item, index) => (
                    <button key={item.name} type="button" onClick={() => {
                      if (item.url) {
                        window.open(item.url, "_blank", "noopener,noreferrer");
                      } else {
                        showNotice("Tautan produk akan aktif setelah gift registry final dipilih.");
                      }
                    }}>
                      <span className="registry-index">{String(index + 1).padStart(2, "0")}</span>
                      <span className="registry-copy"><strong>{item.name}</strong><small>{item.detail}</small></span>
                      <span aria-hidden="true">↗</span>
                    </button>
                  ))}
                </div>
                <p className="secure-note">Checkout dan pembayaran tetap dilakukan di layanan resmi pilihan Anda.</p>
              </div>
            )}
          </div>
        </div>
      )}

      <div className={notice ? "toast visible" : "toast"} role="status" aria-live="polite">{notice}</div>
    </main>
  );
}
