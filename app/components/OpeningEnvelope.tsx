"use client";

import { useEffect, useRef, useState } from "react";
import { weddingConfig, weddingDerived } from "../wedding.config";

type OpeningEnvelopeProps = {
  guestName: string;
};

type OpeningPhase = "sealed" | "revealed" | "leaving";

const { opening, couple } = weddingConfig;

export function OpeningEnvelope({ guestName }: OpeningEnvelopeProps) {
  const [phase, setPhase] = useState<OpeningPhase>("sealed");
  const [visible, setVisible] = useState<boolean>(opening.enabled);
  const dismissTimer = useRef<number | null>(null);

  const revealed = phase !== "sealed";
  const [titleFirst, titleAccent, ...titleRest] = opening.title.split(" ");
  const titleLast = titleRest.join(" ");
  const previewPhoto = opening.photoBoothPhotos[0];

  useEffect(() => {
    if (!visible) return;

    const previousOverflow = document.body.style.overflow;
    const protectedContent = Array.from(
      document.querySelectorAll<HTMLElement>("main > :not(.opening-screen)"),
    ).map((element) => ({
      element,
      wasInert: element.hasAttribute("inert"),
      ariaHidden: element.getAttribute("aria-hidden"),
    }));

    document.body.style.overflow = "hidden";
    protectedContent.forEach(({ element }) => {
      element.setAttribute("inert", "");
      element.setAttribute("aria-hidden", "true");
    });

    return () => {
      document.body.style.overflow = previousOverflow;
      protectedContent.forEach(({ element, wasInert, ariaHidden }) => {
        if (!wasInert) element.removeAttribute("inert");
        if (ariaHidden === null) element.removeAttribute("aria-hidden");
        else element.setAttribute("aria-hidden", ariaHidden);
      });
    };
  }, [visible]);

  useEffect(
    () => () => {
      if (dismissTimer.current) window.clearTimeout(dismissTimer.current);
    },
    [],
  );

  const revealPhotos = () => {
    if (phase === "sealed") setPhase("revealed");
  };

  const enterInvitation = () => {
    setPhase("leaving");
    window.scrollTo({ top: 0, behavior: "auto" });
    dismissTimer.current = window.setTimeout(() => {
      setVisible(false);
      window.requestAnimationFrame(() => document.getElementById("top")?.focus());
    }, 520);
  };

  if (!visible) return null;

  return (
    <section
      className={`opening-screen opening-${phase}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="opening-title"
    >
      <div className="opening-shell">
        <header className="opening-header">
          <p>{opening.eyebrow}</p>
          <span aria-hidden="true">{weddingDerived.monogram}</span>
        </header>

        <div className="opening-center">
          <div className="opening-intro">
            <h1 className="sr-only" id="opening-title">
              {opening.title} — {weddingDerived.coupleName}
            </h1>
            <p>Especially for</p>
            <strong>{guestName}</strong>
          </div>

          <button
            type="button"
            className="envelope-trigger"
            onClick={revealPhotos}
            aria-expanded={revealed}
            aria-label={
              revealed
                ? "Photo strip undangan sudah terbuka"
                : "Buka amplop dan tampilkan photo strip"
            }
          >
            <span className="envelope-scene" aria-hidden="true">
              <span className="opening-card-composition">
                <span className="sleeve-ribbon" />
                <span className="sleeve-paper-layer" />

                <span className="photo-booth-strip">
                  <span className="photo-booth-mark">Photographs · {weddingDerived.monogram}</span>
                  {opening.photoBoothPhotos.map((photo, index) => (
                    <span className="photo-booth-frame" key={photo.alt}>
                      {photo.src ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={photo.src}
                          alt=""
                          loading={index === 0 ? "eager" : "lazy"}
                          style={{ objectPosition: photo.position }}
                        />
                      ) : (
                        <span className="photo-booth-placeholder">
                          <small>{String(index + 1).padStart(2, "0")}</small>
                          <em>{couple.partnerOne.charAt(0)} · {couple.partnerTwo.charAt(0)}</em>
                        </span>
                      )}
                    </span>
                  ))}
                  <span className="photo-booth-caption">
                    Save the date · {weddingDerived.date.hero}
                  </span>
                </span>

                <span className="invitation-sleeve">
                  <span className="sleeve-topline">
                    <span>{weddingDerived.monogram}</span>
                    <span>Est. 2023</span>
                  </span>

                  <span className="sleeve-title">
                    <span>{titleFirst}</span>
                    <em>{titleAccent}</em>
                    <span>{titleLast}</span>
                  </span>

                  <span className="sleeve-rule" />

                  <span className="sleeve-window">
                    {previewPhoto.src ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={previewPhoto.src}
                        alt=""
                        loading="eager"
                        style={{ objectPosition: previewPhoto.position }}
                      />
                    ) : (
                      <span className="sleeve-window-placeholder">
                        <small>Preview</small>
                        <em>{weddingDerived.monogram}</em>
                      </span>
                    )}
                  </span>

                  <span className="sleeve-date">
                    <span>{weddingDerived.date.day}</span>
                    <i />
                    <span>{weddingDerived.date.monthShort}</span>
                    <i />
                    <span>{weddingDerived.date.year}</span>
                  </span>

                  <span className="sleeve-location">
                    {weddingConfig.event.city} · Indonesia
                  </span>
                </span>
              </span>
            </span>
          </button>

          <p className="opening-hint" aria-hidden={revealed}>
            <span>{opening.revealLabel}</span>
            <i aria-hidden="true">↓</i>
          </p>
        </div>

        <div className="opening-footer">
          {revealed ? (
            <button type="button" className="opening-enter" onClick={enterInvitation}>
              {opening.enterLabel}
              <span aria-hidden="true">↘</span>
            </button>
          ) : (
            <p>{couple.partnerOne} <em>&amp;</em> {couple.partnerTwo}</p>
          )}
        </div>
      </div>
    </section>
  );
}
