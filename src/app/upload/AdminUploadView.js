"use client";

import { useEffect, useState } from "react";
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

export default function AdminUploadView() {
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [configured, setConfigured] = useState(true);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [file, setFile] = useState(null);
  const [scripts, setScripts] = useState([]);
  const [events, setEvents] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const origin = typeof window === "undefined" ? "" : window.location.origin;

  async function loadData() {
    const [{ data: scriptRows, error: scriptError }, { data: eventRows }] = await Promise.all([
      supabase.from("sotarix_scripts").select("id,slug,name,enabled,current_build_id,created_at,updated_at").order("updated_at", { ascending: false }),
      supabase.from("sotarix_audit_events").select("id,event_type,script_id,actor_email,metadata,created_at").order("created_at", { ascending: false }).limit(40),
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

  async function verifyCode(event) {
    event.preventDefault();
    const clean = code.replace(/\D/g, "").slice(0, 6);
    if (clean.length !== 6) {
      setError("Enter the 6-digit code from Google Authenticator.");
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
        setError(data?.error || "Invalid authenticator code.");
        setCode("");
        return;
      }
      setCode("");
      setAuthenticated(true);
    } catch {
      setError("Verification failed.");
    } finally {
      setBusy(false);
    }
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
      setMessage(`Uploaded ${safeSlug} build ${version}. It is private until you publish it.`);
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
      setMessage(`Published ${script.slug}.`);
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
      setMessage(`Disabled ${script.slug}.`);
      await loadData();
    } catch (e) { setError(e.message || "Unpublish failed."); } finally { setBusy(false); }
  }

  if (checking) {
    return (
      <section className="admin-shell">
        <div className="admin-auth-card">
          <div className="admin-auth-brand"><span className="admin-auth-mark">S</span><span>Sotarix</span></div>
          <div className="admin-kicker">Private console</div>
          <h1>Checking access…</h1>
        </div>
      </section>
    );
  }

  if (!authenticated) {
    return (
      <section className="admin-shell">
        <div className="admin-auth-card">
          <div className="admin-auth-brand"><span className="admin-auth-mark">S</span><span>Sotarix</span></div>
          <div className="admin-kicker">Private console</div>
          <h1>Authenticator required.</h1>
          <p>Enter the 6-digit code from your Google Authenticator app to unlock the upload console.</p>
          <div className="admin-auth-trust"><span className="admin-trust-dot" /> Google Authenticator 2FA</div>
          <form className="admin-form" onSubmit={verifyCode}>
            <label>
              6-digit code
              <input
                className="admin-code-input"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="000000"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                  if (error) setError("");
                }}
              />
            </label>
            <button className="admin-primary admin-submit" type="submit" disabled={busy || !configured}>
              {busy ? "Verifying…" : "Unlock console"}
            </button>
          </form>
          {!configured && <div className="admin-error">TOTP_SECRET is not set on this server yet.</div>}
          {message && <div className="admin-success">{message}</div>}
          {error && <div className="admin-error">{error}</div>}
        </div>
      </section>
    );
  }

  return (
    <section className="admin-shell">
      <div className="admin-topbar"><div><div className="admin-auth-brand"><span className="admin-auth-mark">S</span><span>Sotarix</span></div><div className="admin-kicker">Private console</div><h1>Script manager</h1></div><button className="admin-link" onClick={signOut}>Lock console</button></div>
      <div className="admin-grid">
        <form className="admin-card admin-form" onSubmit={uploadScript}>
          <h2>Upload a build</h2>
          <p>Source files go into a private bucket. Uploading does not publish them.</p>
          <label>Script name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="My GUI script" /></label>
          <label>URL slug<input value={slug} onChange={(e) => setSlug(cleanSlug(e.target.value))} placeholder="guiscript" /></label>
          <label className="admin-file">Lua source<input type="file" accept=".lua,.luau,text/plain" onChange={(e) => setFile(e.target.files?.[0] || null)} /></label>
          <button className="admin-primary" disabled={busy} type="submit">{busy ? "Uploading…" : "Upload privately"}</button>
        </form>
        <div className="admin-card"><h2>Your scripts</h2><div className="admin-script-list">{scripts.length ? scripts.map((script) => (
          <div className="admin-script" key={script.id}><div><strong>{script.name}</strong><span>/{script.slug} · {script.enabled ? "published" : "private"}</span></div><div className="admin-actions">{script.enabled ? <button className="admin-secondary" disabled={busy} onClick={() => unpublish(script)}>Disable</button> : <button className="admin-primary small" disabled={busy} onClick={() => publish(script)}>Publish</button>}</div>{script.enabled && <code>{origin}/api/script/{script.slug}</code>}</div>
        )) : <div className="admin-muted">No scripts uploaded yet.</div>}</div></div>
      </div>
      {(message || error) && <div className={error ? "admin-error" : "admin-success"}>{error || message}</div>}
      <div className="admin-card admin-events"><h2>Private activity</h2>{events.length ? events.slice(0, 12).map((event) => <div className="admin-event" key={event.id}><span>{event.event_type}</span><time>{new Date(event.created_at).toLocaleString()}</time></div>) : <div className="admin-muted">No events yet.</div>}</div>
    </section>
  );
}