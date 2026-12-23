"use client";

import { useEffect, useRef, useState } from "react";

const LOCKR_SITE_URL = "https://lockr.so";
const LOCKR_ICON_URL = "https://i.ibb.co/rfxhRCnB/Screenshot-2026-12-23-033157.png";

export default function FreeKeyModal({ lang, label }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const triggerRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !busy) {
        setOpen(false);
        setError("");
        triggerRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, busy]);

  function closeModal() {
    if (busy) return;
    setOpen(false);
    setError("");
    triggerRef.current?.focus();
  }

  async function startLockr() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/lockr/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok || !data.url) {
        throw new Error(data.error || "Could not create a Lockr link.");
      }
      window.location.assign(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lockr is temporarily unavailable. Please try again.");
      setBusy(false);
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="btn btn-primary btn-lg"
        onClick={() => { setError(""); setOpen(true); }}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        {label}
      </button>

      {open && (
        <div
          className="lockr-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <section
            className="lockr-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lockr-modal-title"
            aria-busy={busy}
          >
            <button
              ref={closeRef}
              className="lockr-modal-close"
              type="button"
              aria-label="Close"
              onClick={closeModal}
              disabled={busy}
            >
              ×
            </button>
            <h2 className="lockr-modal-title" id="lockr-modal-title">Choose your ad provider</h2>

            <div className="lockr-provider-card" aria-label="Lockr free key">
              <div className="lockr-provider-heading">
                <img
                  className="lockr-provider-icon"
                  src={LOCKR_ICON_URL}
                  alt="Lockr icon"
                  width="52"
                  height="60"
                />
                <div className="lockr-provider-copy">
                  <div className="lockr-provider-meta">
                    <span className="lockr-provider-name">Lockr</span>
                    <span className="lockr-provider-badge">FREE · 24 HOURS</span>
                  </div>
                  <p className="lockr-provider-description">
                    Complete the Lockr step to unlock one 24-hour license key. Your key appears here after the server verifies a clean completion.
                  </p>
                </div>
                <span className="lockr-provider-arrow" aria-hidden="true">›</span>
              </div>

              <a className="lockr-official-link" href={LOCKR_SITE_URL} target="_blank" rel="noopener noreferrer">
                Visit the official Lockr website <span aria-hidden="true">↗</span>
              </a>
              <button className="lockr-continue" type="button" onClick={startLockr} disabled={busy}>
                {busy ? "Creating Lockr link…" : "Continue with Lockr"}
              </button>
            </div>

            {error && <p className="lockr-modal-error" role="alert">{error}</p>}
            <button className="lockr-modal-cancel" type="button" onClick={closeModal} disabled={busy}>Cancel</button>
          </section>
        </div>
      )}
    </>
  );
}
