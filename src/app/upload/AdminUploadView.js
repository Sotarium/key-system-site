"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase-browser";

const ADMIN_EMAIL = "thebancantstop@gmail.com";

function cleanSlug(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AdminUploadView() {
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [configured, setConfigured] = useState(true);
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const inputRefs = useRef([]);
  const fileInputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [file, setFile] = useState(null);
  const [scripts, setScripts] = useState([]);
  const [events, setEvents] = useState([]);
  const [busy, setBusy] = useState(false);
  const [copiedId, setCopiedId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const origin = typeof window === "undefined" ? "" : window.location.origin;

  async function loadData() {
    const [{ data: scriptRows, error: scriptError }, { data: eventRows }] = await Promise.all([
      supabase.from("sotarix_scripts").select("id,slug,name,enabled,current_build_id,created_at,updated_at").order("updated_at", { ascending: false }),
      supabase.from("sotarix_audit_events").select("id,event_type,script_id,actor_email,metadata,created_at").order("created_at", { ascending: false }).limit(20),
    ]);
    if (scriptError) throw scriptError;
    setScripts(scriptRows || []);
    setEvents(eventRows || []);
  }

  useEffect(() => {
    fetch("/api/upload-auth/", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        setAuthenticated(Boolean(data?.authenticated));
        setConfigured(data?.configured !== false);
      })
      .catch(() => setAuthenticated(false))
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    loadData().catch((e) => setError(e.message));
  }, [authenticated]);

  async function submitCode(rawCode) {
    const clean = String(rawCode || "").replace(/\D/g, "").slice(0, 6);
    if (clean.length !== 6) {
      setError("Enter all 6 digits.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/upload-auth/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: clean }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setError(data?.error || "Invalid code.");
        setDigits(["", "", "", "", "", ""]);
        inputRefs.current[0]?.focus();
        return;
      }
      setDigits(["", "", "", "", "", ""]);
      setAuthenticated(true);
    } catch {
      setError("Verification failed.");
    } finally {
      setBusy(false);
    }
  }

  function handleDigitChange(index, value) {
    const cleaned = value.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }
    if (error) setError("");
    const next = [...digits];
    if (cleaned.length > 1) {
      for (let i = 0; i < cleaned.length && index + i < 6; i += 1) next[index + i] = cleaned[i];
      setDigits(next);
      inputRefs.current[Math.min(index + cleaned.length, 5)]?.focus();
      if (next.every((d) => d !== "")) submitCode(next.join(""));
      return;
    }
    next[index] = cleaned;
    setDigits(next);
    if (index < 5) inputRefs.current[index + 1]?.focus();
    else if (next.every((d) => d !== "")) submitCode(next.join(""));
  }

  function handleDigitKeyDown(index, event) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      event.preventDefault();
      const next = [...digits];
      next[index - 1] = "";
      setDigits(next);
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handlePaste(event) {
    const text = (event.clipboardData?.getData("text") || "").replace(/\D/g, "").slice(0, 6);
    if (!text) return;
    event.preventDefault();
    const next = ["", "", "", "", "", ""];
    for (let i = 0; i < text.length; i += 1) next[i] = text[i];
    setDigits(next);
    if (error) setError("");
    inputRefs.current[Math.min(text.length, 5)]?.focus();
    if (text.length === 6) submitCode(text);
  }

  function pickFile(candidate) {
    if (!candidate) return;
    if (!/\.(lua|luau)$/i.test(candidate.name)) {
      setError("Only .lua and .luau files are allowed.");
      return;
    }
    setError("");
    setFile(candidate);
  }

  async function copyUrl(script) {
    const url = `${origin}/api/script/${script.slug}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(script.id);
    setTimeout(() => setCopiedId(""), 1500);
  }

  async function signOut() {
    await fetch("/api/upload-auth/", { method: "DELETE" });
    setAuthenticated(false);
    setScripts([]);
    setEvents([]);
    setMessage("");
    setError("");
  }

  async function uploadScript(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (!file) throw new Error("Choose a .lua or .luau file first.");
      const safeSlug = cleanSlug(slug || name);
      if (!safeSlug) throw new Error("Enter a script name or slug.");
      if (!/\.(lua|luau)$/i.test(file.name)) throw new Error("Only .lua and .luau files are accepted.");
      const sourcePath = `sources/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const { error: uploadError } = await supabase.storage.from("sotarix-scripts").upload(sourcePath, file, { upsert: false, contentType: "text/plain" });
      if (uploadError) throw uploadError;

      const { data: existing, error: existingError } = await supabase.from("sotarix_scripts").select("id").eq("slug", safeSlug).maybeSingle();
      if (existingError) throw existingError;
      let script = existing;
      if (!script) {
        const { data, error: createError } = await supabase.from("sotarix_scripts").insert({ slug: safeSlug, name: name.trim() || safeSlug }).select("id").single();
        if (createError) throw createError;
        script = data;
      }
      const { data: previous, error: previousError } = await supabase.from("sotarix_builds").select("version").eq("script_id", script.id).order("version", { ascending: false }).limit(1).maybeSingle();
      if (previousError) throw previousError;
      const version = Number(previous?.version || 0) + 1;
      const source = await file.text();
      const { data: build, error: buildError } = await supabase.from("sotarix_builds").insert({ script_id: script.id, version, source_path: sourcePath, payload: source, checksum: `${file.size}:${file.lastModified}`, published: false }).select("id").single();
      if (buildError) throw buildError;
      await supabase.from("sotarix_audit_events").insert({ event_type: "upload", script_id: script.id, actor_email: ADMIN_EMAIL, metadata: { build_id: build.id, version, source_name: file.name } });
      setFile(null);
      setName("");
      setSlug("");
      setMessage(`Uploaded /${safeSlug} (v${version})`);
      await loadData();
    } catch (e) {
      setError(e.message || "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  async function publish(script) {
    setBusy(true);
    setError("");
    try {
      const { data: build, error: buildError } = await supabase.from("sotarix_builds").select("id,version").eq("script_id", script.id).order("version", { ascending: false }).limit(1).single();
      if (buildError) throw buildError;
      const { error: updateError } = await supabase.from("sotarix_builds").update({ published: true }).eq("id", build.id);
      if (updateError) throw updateError;
      const { error: scriptError } = await supabase.from("sotarix_scripts").update({ current_build_id: build.id, enabled: true, updated_at: new Date().toISOString() }).eq("id", script.id);
      if (scriptError) throw scriptError;
      await supabase.from("sotarix_audit_events").insert({ event_type: "publish", script_id: script.id, actor_email: ADMIN_EMAIL, metadata: { build_id: build.id, version: build.version } });
      setMessage(`Published /${script.slug}`);
      await loadData();
    } catch (e) { setError(e.message || "Publish failed."); } finally { setBusy(false); }
  }

  async function unpublish(script) {
    setBusy(true);
    setError("");
    try {
      const { error: e } = await supabase.from("sotarix_scripts").update({ enabled: false, updated_at: new Date().toISOString() }).eq("id", script.id);
      if (e) throw e;
      await supabase.from("sotarix_audit_events").insert({ event_type: "unpublish", script_id: script.id, actor_email: ADMIN_EMAIL });
      setMessage(`Disabled /${script.slug}`);
      await loadData();
    } catch (e) { setError(e.message || "Unpublish failed."); } finally { setBusy(false); }
  }

  if (checking) {
    return (
      <section className="auth2-wrap">
        <div className="auth2-card">
          <div className="auth2-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
          </div>
          <p className="auth2-sub" style={{ marginTop: 10 }}>Checking access…</p>
        </div>
      </section>
    );
  }

  if (!authenticated) {
    const filled = digits.every((d) => d !== "");
    return (
      <section className="auth2-wrap">
        <div className="auth2-card">
          <div className="auth2-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
          </div>
          <h1 className="auth2-title">Verification</h1>
          <p className="auth2-sub">Enter the 6-digit code from Google Authenticator</p>
          <form className="auth2-form" onSubmit={(e) => { e.preventDefault(); submitCode(digits.join("")); }}>
            <div className="otp-row" onPaste={handlePaste}>
              {digits.map((d, i) => (
                <input
                  key={i}
                  ref={(el) => { inputRefs.current[i] = el; }}
                  className={`otp-box${error ? " otp-box-err" : ""}${d ? " otp-box-filled" : ""}`}
                  type="text"
                  inputMode="numeric"
                  autoComplete={i === 0 ? "one-time-code" : "off"}
                  maxLength={1}
                  autoFocus={i === 0}
                  value={d}
                  disabled={busy || !configured}
                  onChange={(e) => handleDigitChange(i, e.target.value)}
                  onKeyDown={(e) => handleDigitKeyDown(i, e)}
                  aria-label={`Digit ${i + 1}`}
                />
              ))}
            </div>
            {!configured && <div className="auth2-err">TOTP_SECRET is not configured on this server.</div>}
            {error && <div className="auth2-err">{error}</div>}
            <button className="auth2-btn" type="submit" disabled={busy || !configured || !filled}>
              {busy ? "Verifying…" : "Continue"}
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <div className="console-page">
      <header className="console-nav">
        <div className="console-nav-left">
          <span className="console-brand">Sotarix</span>
          <span className="console-slash">/</span>
          <span className="console-section">Scripts</span>
        </div>
        <button className="console-lock-btn" type="button" onClick={signOut}>
          Lock
        </button>
      </header>

      <main className="console-body">
        {(message || error) && (
          <div className={`console-banner ${error ? "console-banner-err" : "console-banner-ok"}`}>
            <span>{error || message}</span>
            <button type="button" className="console-banner-x" onClick={() => { setError(""); setMessage(""); }}>×</button>
          </div>
        )}

        <div className="console-grid">
          <form className="console-panel" onSubmit={uploadScript}>
            <div className="console-panel-head">
              <h2>New build</h2>
            </div>

            <div className="console-field">
              <label htmlFor="s-name">Name</label>
              <input
                id="s-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="My script"
              />
            </div>

            <div className="console-field">
              <label htmlFor="s-slug">Slug</label>
              <div className="console-slug-wrap">
                <span className="console-slug-prefix">/</span>
                <input
                  id="s-slug"
                  value={slug}
                  onChange={(e) => setSlug(cleanSlug(e.target.value))}
                  placeholder={cleanSlug(name) || "guiscript"}
                />
              </div>
            </div>

            <div className="console-field">
              <label>Source file</label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".lua,.luau,text/plain"
                style={{ display: "none" }}
                onChange={(e) => pickFile(e.target.files?.[0] || null)}
              />
              <div
                className={`console-drop${dragging ? " console-drop-active" : ""}${file ? " console-drop-has" : ""}`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  pickFile(e.dataTransfer.files?.[0] || null);
                }}
              >
                {file ? (
                  <div className="console-file-info">
                    <span className="console-file-name">{file.name}</span>
                    <span className="console-file-meta">{formatBytes(file.size)} · Click to replace</span>
                  </div>
                ) : (
                  <div className="console-drop-empty">
                    <span className="console-drop-title">Drop .lua or .luau file</span>
                    <span className="console-drop-sub">or click to browse</span>
                  </div>
                )}
              </div>
            </div>

            <button className="console-submit" disabled={busy || !file} type="submit">
              {busy ? "Uploading…" : "Upload build"}
            </button>
          </form>

          <section className="console-panel">
            <div className="console-panel-head">
              <h2>Scripts</h2>
              <span className="console-count">{scripts.length}</span>
            </div>

            {scripts.length === 0 ? (
              <div className="console-empty">No scripts yet</div>
            ) : (
              <div className="console-list">
                {scripts.map((script) => (
                  <div className="console-row" key={script.id}>
                    <div className="console-row-main">
                      <div className="console-row-title">
                        <span className={`console-dot ${script.enabled ? "console-dot-live" : ""}`} />
                        <strong>{script.name}</strong>
                      </div>
                      <span className="console-row-slug">/{script.slug}</span>
                    </div>
                    <div className="console-row-actions">
                      {script.enabled && (
                        <button
                          type="button"
                          className="console-btn-ghost"
                          onClick={() => copyUrl(script)}
                        >
                          {copiedId === script.id ? "Copied" : "Copy URL"}
                        </button>
                      )}
                      {script.enabled ? (
                        <button
                          type="button"
                          className="console-btn-ghost"
                          disabled={busy}
                          onClick={() => unpublish(script)}
                        >
                          Disable
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="console-btn-solid"
                          disabled={busy}
                          onClick={() => publish(script)}
                        >
                          Publish
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <section className="console-activity">
          <div className="console-activity-head">
            <span>Activity</span>
            <span className="console-count">{events.length}</span>
          </div>
          {events.length === 0 ? (
            <div className="console-activity-empty">No activity yet</div>
          ) : (
            <div className="console-activity-list">
              {events.slice(0, 10).map((ev) => (
                <div className="console-activity-row" key={ev.id}>
                  <span className="console-activity-type">{ev.event_type}</span>
                  <time>{new Date(ev.created_at).toLocaleString()}</time>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}