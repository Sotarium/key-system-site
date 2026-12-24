"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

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

      {open && createPortal(
        <div
          className="adp-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <section className="adp" role="dialog" aria-modal="true" aria-labelledby="adp-title" aria-busy={busy}>
            <button ref={closeRef} className="adp-x" type="button" aria-label="Close" onClick={closeModal} disabled={busy}>
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path d="M1.5 1.5l11 11M12.5 1.5l-11 11" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
            </button>
            <h2 id="adp-title">Choose your ad provider</h2>
            <button
              className="adp-card"
              type="button"
              onClick={startLockr}
              disabled={busy}
              aria-label="Continue with Lockr to unlock a free 24-hour key"
            >
              <img src={LOCKR_ICON_URL} alt="" width="99" height="98" />
              <span>{busy ? "Opening…" : "Lockr"}</span>
            </button>
            {error && <p role="alert">{error}</p>}
            <button className="adp-cancel" type="button" onClick={closeModal} disabled={busy}>
              Cancel
              </button>
          </section>
        </div>,
        document.body
      )}
    </>
  );
}
