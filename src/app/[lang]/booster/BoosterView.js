"use client";

import { useEffect, useState } from "react";

export default function BoosterView({ tr, lang }) {
  const [issued, setIssued] = useState(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const result = params.get("lockr");
    const state = params.get("state");

    if (result === "failed") {
      setError("Lockr completion could not be verified. Please try again from the official link.");
      window.history.replaceState(null, "", window.location.pathname);
      return;
    }
    if (result !== "success" || !state) return;

    let active = true;
    setVerifying(true);
    (async () => {
      try {
        const response = await fetch(`/api/lockr/result?state=${encodeURIComponent(state)}`, { cache: "no-store" });
        const data = await response.json();
        if (!response.ok || !data.ok || !data.key) throw new Error(data.error || "The verified key could not be loaded.");
        if (active) {
          setIssued(data);
          window.history.replaceState(null, "", window.location.pathname);
        }
      } catch {
        if (active) setError("Your return was received, but the key could not be loaded. Refresh this page to retry.");
      } finally {
        if (active) setVerifying(false);
      }
    })();
    return () => { active = false; };
  }, []);

  async function startLockr() {
    setBusy(true);
    setError("");
    setIssued(null);
    try {
      const response = await fetch("/api/lockr/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok || !data.url) throw new Error(data.error || "Could not create a Lockr link.");
      window.location.assign(data.url);
    } catch (err) {
      setError(err.message || "Lockr is temporarily unavailable. Please try again.");
      setBusy(false);
    }
  }

  async function copyKey() {
    try {
      await navigator.clipboard.writeText(issued.key);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setError("Clipboard access was blocked. Select and copy the key manually.");
    }
  }

  return (
    <div className="sub-shell">
      <div className="page-head">
        <div className="pr-eyebrow">{tr.freeKey}</div>
        <h1 className="page-title">Get your free key</h1>
        <p className="page-sub">Complete the Lockr step to unlock one 24-hour license key.</p>
      </div>

      <div className="plans-grid" style={{ maxWidth: 520, margin: "0 auto" }}>
        <section className="card plan-card plan-featured" aria-label="Lockr free key">
          <div>
            <div className="lockr-plan-heading">
              <img className="lockr-plan-icon" src="https://i.ibb.co/rfxhRCnB/Screenshot-2026-12-23-033157.png" alt="Lockr icon" width="48" height="56" />
              <div>
                <div className="card-label">FREE · 24 HOURS</div>
                <div className="price" style={{ marginBottom: 8 }}>Lockr</div>
              </div>
            </div>
            <p className="page-sub" style={{ margin: "0 0 14px" }}>
              Continue through Lockr. Your key appears here after the server verifies a clean completion.
            </p>
            <a href="https://lockr.so" target="_blank" rel="noreferrer" style={{ color: "inherit" }}>
              Visit the official Lockr website
            </a>
          </div>
          <button className="btn btn-primary btn-lg" style={{ width: "100%", marginTop: 22 }} onClick={startLockr} disabled={busy || verifying}>
            {busy ? "Creating Lockr link…" : verifying ? "Verifying completion…" : "Continue with Lockr"}
          </button>
        </section>
      </div>

      {error && <p className="co-error" role="alert" style={{ maxWidth: 520, margin: "18px auto 0" }}>{error}</p>}

      {issued?.key && (
        <div className="key-card" style={{ maxWidth: 520, margin: "24px auto 0" }}>
          <div className="card-label" style={{ marginBottom: 10 }}>{tr.yourKey}</div>
          <div className="key-row">
            <span className="key-value">{issued.key}</span>
            <button className="btn btn-primary btn-sm" onClick={copyKey}>{copied ? tr.copied : tr.copy}</button>
          </div>
          <p className="page-sub" style={{ margin: "12px 0 0" }}>Free license · 24 hours</p>
        </div>
      )}
    </div>
  );
}
