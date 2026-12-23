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

function CopyIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

export default function AdminUploadView() {
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [configured, setConfigured] = useState(true);
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const inputRefs = useRef([]);
  const fileInputRef = useRef(null);
  const [showModal, setShowModal] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [file, setFile] = useState(null);
  const [scripts, setScripts] = useState([]);
  const [busy, setBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const origin = typeof window === "undefined" ? "" : window.location.origin;

  async function loadData() {
    const { data: scriptRows, error: scriptError } = await supabase
      .from("sotarix_scripts")
      .select("id,slug,name,enabled,current_build_id,created_at,updated_at")
      .order("updated_at", { ascending: false });
    if (scriptError) throw scriptError;
    setScripts(scriptRows || []);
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

  useEffect(() => {
    if (!showModal) return;
    const onKey = (e) => {
      if (e.key === "Escape") setShowModal(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showModal]);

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

  async function copyText(text, key) {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 1500);
  }

  async function signOut() {
    await fetch("/api/upload-auth/", { method: "DELETE" });
    setAuthenticated(false);
    setScripts([]);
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
      setShowModal(false);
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

  const totalCount = scripts.length;
  const activeCount = scripts.filter((s) => s.enabled).length;
  const privateCount = totalCount - activeCount;
  const q = search.trim().toLowerCase();
  const filtered = q
    ? scripts.filter((s) => (s.name || "").toLowerCase().includes(q) || (s.slug || "").toLowerCase().includes(q))
    : scripts;

  return (
    <div className="sc-page">
      <div className="sc-wrap">
        <div className="sc-topbar">
          <span className="sc-brand">Sotarix</span>
          <button type="button" className="sc-lock" onClick={signOut}>Lock</button>
        </div>

        <header className="sc-head">
          <div>
            <h1 className="sc-title">Scripts</h1>
            <p className="sc-sub">Manage your uploaded scripts, toggle access, and copy each script&apos;s loadstring.</p>
          </div>
          <button
            type="button"
            className="sc-new-btn"
            onClick={() => { setError(""); setShowModal(true); }}
          >
            + New script
          </button>
        </header>

        {(message || error) && !showModal && (
          <div className={`sc-toast ${error ? "sc-toast-err" : "sc-toast-ok"}`}>
            <span>{error || message}</span>
            <button type="button" onClick={() => { setError(""); setMessage(""); }}>×</button>
          </div>
        )}

        <div className="sc-stats">
          <div className="sc-stat">
            <span className="sc-stat-label">Total scripts</span>
            <strong className="sc-stat-val">{totalCount}</strong>
            <span className="sc-stat-foot">Uploaded to console</span>
          </div>
          <div className="sc-stat">
            <span className="sc-stat-label">Active</span>
            <strong className="sc-stat-val">{activeCount}</strong>
            <span className="sc-stat-foot">Published and live</span>
          </div>
          <div className="sc-stat">
            <span className="sc-stat-label">Private</span>
            <strong className="sc-stat-val">{privateCount}</strong>
            <span className="sc-stat-foot">Hidden from players</span>
          </div>
        </div>

        <div className="sc-toolbar">
          <div>
            <h2 className="sc-section-title">Your scripts</h2>
            <p className="sc-section-sub">
              {totalCount} {totalCount === 1 ? "script" : "scripts"} · {activeCount} active
            </p>
          </div>
          <div className="sc-search-wrap">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="search"
              placeholder="Search scripts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="sc-empty">
            <p>{totalCount === 0 ? "No scripts uploaded yet." : "No scripts match your search."}</p>
            {totalCount === 0 && (
              <button type="button" className="sc-new-btn" onClick={() => setShowModal(true)}>
                + New script
              </button>
            )}
          </div>
        ) : (
          <div className="sc-grid">
            {filtered.map((script) => {
              const endpoint = `${origin}/api/script/${script.slug}`;
              const loadstring = `loadstring(game:HttpGet("${endpoint}"))()`;
              const slugKey = `slug:${script.id}`;
              const lsKey = `ls:${script.id}`;
              return (
                <article className="sc-card" key={script.id}>
                  <div className="sc-card-top">
                    <h3 className="sc-card-name">{script.name}</h3>
                    <span className={`sc-badge ${script.enabled ? "sc-badge-live" : ""}`}>
                      <span className={`sc-dot ${script.enabled ? "sc-dot-live" : ""}`} />
                      {script.enabled ? "Active" : "Private"}
                    </span>
                  </div>

                  <div className="sc-slug-box">
                    <div className="sc-slug-text">
                      <span className="sc-micro">SCRIPT SLUG</span>
                      <code>/{script.slug}</code>
                    </div>
                    <button
                      type="button"
                      className="sc-copy-icon"
                      onClick={() => copyText(`/${script.slug}`, slugKey)}
                      aria-label="Copy slug"
                    >
                      {copiedKey === slugKey ? <CheckIcon /> : <CopyIcon />}
                    </button>
                  </div>

                  <div className="sc-ls-group">
                    <span className="sc-micro">PLAYER LOADSTRING</span>
                    <div className="sc-ls-row">
                      <code className="sc-ls-code">{loadstring}</code>
                      <button
                        type="button"
                        className="sc-copy-icon"
                        onClick={() => copyText(loadstring, lsKey)}
                        aria-label="Copy loadstring"
                      >
                        {copiedKey === lsKey ? <CheckIcon /> : <CopyIcon />}
                      </button>
                    </div>
                  </div>

                  <div className="sc-card-foot">
                    {script.enabled ? (
                      <button
                        type="button"
                        className="sc-config-btn"
                        disabled={busy}
                        onClick={() => unpublish(script)}
                      >
                        Disable script
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="sc-config-btn sc-config-primary"
                        disabled={busy}
                        onClick={() => publish(script)}
                      >
                        Publish script
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {showModal && (
        <div className="sc-modal-bg" onClick={() => setShowModal(false)}>
          <form className="sc-modal" onClick={(e) => e.stopPropagation()} onSubmit={uploadScript}>
            <div className="sc-modal-head">
              <h2>New script</h2>
              <button type="button" className="sc-modal-x" onClick={() => setShowModal(false)}>×</button>
            </div>

            <div className="sc-field">
              <label htmlFor="m-name">Script name</label>
              <input
                id="m-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Sotarium"
                autoFocus
              />
            </div>

            <div className="sc-field">
              <label htmlFor="m-slug">Script slug</label>
              <div className="console-slug-wrap">
                <span className="console-slug-prefix">/</span>
                <input
                  id="m-slug"
                  value={slug}
                  onChange={(e) => setSlug(cleanSlug(e.target.value))}
                  placeholder={cleanSlug(name) || "sotarium"}
                />
              </div>
            </div>

            <div className="sc-field">
              <label>Lua source</label>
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

            {error && <div className="auth2-err">{error}</div>}

            <div className="sc-modal-actions">
              <button type="button" className="sc-config-btn" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="sc-new-btn" disabled={busy || !file}>
                {busy ? "Uploading…" : "Upload script"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}