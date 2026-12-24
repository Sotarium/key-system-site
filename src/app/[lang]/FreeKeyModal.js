"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const LOCKR_ICON_URL = "https://i.ibb.co/rfxhRCnB/Screenshot-2026-12-23-033157.png";

function isFreeModalPath(pathname) {
  return /^\/[^/]+\/free\/?$/.test(pathname);
}

function homepagePathFromFreePath(pathname) {
  const homepagePath = pathname.replace(/\/free\/?$/, "");
  return homepagePath.endsWith("/") ? homepagePath : `${homepagePath}/`;
}

export default function FreeKeyModal({ lang, label }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState("");
  const [issued, setIssued] = useState(null);
  const [copied, setCopied] = useState(false);
  const triggerRef = useRef(null);
  const closeRef = useRef(null);

  const claimRef = useRef(null);
  useEffect(() => {
    const pathname = window.location.pathname;
    if (isFreeModalPath(pathname) && window.history.state?.__sotarixFreeModal !== true) {
      const currentUrl = `${pathname}${window.location.search}${window.location.hash}`;
      const currentState = window.history.state && typeof window.history.state === "object"
        ? window.history.state
        : {};
      window.history.replaceState(
        { ...currentState, __sotarixFreeModalBase: true },
        "",
        homepagePathFromFreePath(pathname)
      );
      const homepageState = window.history.state && typeof window.history.state === "object"
        ? window.history.state
        : {};
      window.history.pushState({ ...homepageState, __sotarixFreeModal: true }, "", currentUrl);
    }

    let active = true;
    const syncOpenFromUrl = () => {
      const shouldOpen = isFreeModalPath(window.location.pathname);
      setOpen(shouldOpen);
      if (!shouldOpen) {
        setError("");
        setVerifying(false);
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const outcome = params.get("lockr");
      const state = params.get("state");
      if (outcome === "failed") {
        setIssued(null);
        setVerifying(false);
        setError("Lockr completion could not be verified. Please try again from the official link. [code: " + (state || "none") + "]");
        window.history.replaceState(window.history.state, "", window.location.pathname);
        return;
      }
      if (outcome !== "success" || !state) return;

      setIssued(null);
      setCopied(false);
      setError("");
      setVerifying(true);
      const query = new URLSearchParams({ state });
      (async () => {
        try {
          // The link works once, so reuse the same request if this effect runs twice.
          if (claimRef.current?.state !== state) {
            claimRef.current = {
              state,
              request: fetch(`/api/lockr/result/?${query.toString()}`, { cache: "no-store" })
                .then(async (response) => ({ response, data: await response.json() })),
            };
          }
          const { response, data } = await claimRef.current.request;
          if (!response.ok || !data.ok || !data.key) {
            throw new Error(data.error || "The verified key could not be loaded.");
          }
          if (active) {
            setIssued(data);
            window.history.replaceState(window.history.state, "", window.location.pathname);
          }
        } catch {
          if (active) setError("The key could not be loaded. This link may already be used. Please start again with Lockr.");
        } finally {
          if (active) setVerifying(false);
        }
      })();
    };

    syncOpenFromUrl();
    window.addEventListener("popstate", syncOpenFromUrl);
    return () => {
      active = false;
      window.removeEventListener("popstate", syncOpenFromUrl);
    };
  }, []);

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !busy) closeModal();
    };

    window.addEventListener("keydown", handleKeyDown);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, busy]);

  function openModal() {
    setError("");
    const pathname = window.location.pathname;
    if (!isFreeModalPath(pathname)) {
      const homepagePath = pathname.replace(/\/+$/, "") || `/${lang}`;
      const currentState = window.history.state && typeof window.history.state === "object"
        ? window.history.state
        : {};
      window.history.pushState(
        { ...currentState, __sotarixFreeModal: true },
        "",
        `${homepagePath}/free/`
      );
    }
    setOpen(true);
  }

  function closeModal() {
    if (busy) return;

    const pathname = window.location.pathname;
    if (isFreeModalPath(pathname)) {
      const homepagePath = homepagePathFromFreePath(pathname);
      if (window.history.state?.__sotarixFreeModal === true) {
        window.history.back();
      } else {
        window.history.replaceState(window.history.state, "", homepagePath);
      }
    }

    setOpen(false);
    setError("");
    triggerRef.current?.focus();
  }

  async function startLockr() {
    setBusy(true);
    setError("");
    setIssued(null);
    setCopied(false);
    try {
      const response = await fetch("/api/lockr/start/", {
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

  async function copyKey() {
    if (!issued?.key) return;
    try {
      await navigator.clipboard.writeText(issued.key);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setError("Clipboard access was blocked. Select and copy the key manually.");
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="btn btn-primary btn-lg"
        onClick={openModal}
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
          <section className="adp" role="dialog" aria-modal="true" aria-labelledby="adp-title" aria-busy={busy || verifying}>
            <button ref={closeRef} className="adp-x" type="button" aria-label="Close" onClick={closeModal} disabled={busy}>
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path d="M1.5 1.5l11 11M12.5 1.5l-11 11" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
            </button>
            <h2 id="adp-title">{issued ? "Your free key is ready" : verifying ? "Verifying Lockr completion" : "Choose your ad provider"}</h2>
            {verifying ? (
              <p className="adp-status" role="status">Verifying your Lockr completion…</p>
            ) : issued?.key ? (
              <>
                <div className="key-box adp-key-box">
                  <span>{issued.key}</span>
                  <button type="button" className="btn btn-primary btn-sm" onClick={copyKey} style={{ color: "#000000" }}>
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
                <p className="adp-key-note">Free license · 24 hours</p>
              </>
            ) : (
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
            )}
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
