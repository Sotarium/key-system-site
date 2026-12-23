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
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState(ADMIN_EMAIL);
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [file, setFile] = useState(null);
  const [scripts, setScripts] = useState([]);
  const [events, setEvents] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const loggedIn = Boolean(session?.user?.email);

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
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!loggedIn) return;
    loadData().catch((e) => setError(e.message));
  }, [loggedIn]);

  async function sendCode(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (email.toLowerCase() !== ADMIN_EMAIL) return setError("This email is not authorized.");
    const { error: e } = await supabase.auth.signInWithOtp({
      email: ADMIN_EMAIL,
      options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/upload` },
    });
    if (e) {
      setSent(false);
      setMessage("");
      setError(e.message);
    }
    else {
      setSent(true);
      setMessage("Verification code sent. Check your email.");
    }
  }

  async function verifyCode(event) {
    event.preventDefault();
    setError("");
    const { data, error: e } = await supabase.auth.verifyOtp({ email: ADMIN_EMAIL, token: code.trim(), type: "email" });
    if (e) {
      setMessage("");
      setError(e.message);
    }
    else setSession(data.session);
  }

  async function signOut() {
    await supabase.auth.signOut();
    setSession(null);
    setScripts([]);
    setEvents([]);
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

  if (!loggedIn) {
    return (
      <section className="admin-shell">
        <div className="admin-auth-card">
          <div className="admin-auth-brand"><span className="admin-auth-mark">S</span><span>Sotarix</span></div>
          <div className="admin-kicker">Private console</div>
          <h1>{sent ? "Check your inbox." : "Welcome back."}</h1>
          <p>{sent ? `We sent a six-digit verification code to ${ADMIN_EMAIL}.` : "Manage protected script builds from one quiet, private workspace."}</p>
          <div className="admin-auth-trust"><span className="admin-trust-dot" /> Email verification required</div>
          {!sent ? (
            <form onSubmit={sendCode} className="admin-form">
              <label>Admin email<input value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" /></label>
              <button className="admin-primary admin-submit" type="submit">Continue with email <span>→</span></button>
            </form>
          ) : (
            <form onSubmit={verifyCode} className="admin-form">
              <label>Verification code<input className="admin-code-input" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="000000" /></label>
              <button className="admin-primary admin-submit" type="submit">Open console <span>→</span></button>
              <button className="admin-link" type="button" onClick={() => { setSent(false); setMessage(""); setError(""); }}>Use a different email</button>
            </form>
          )}
          {message && <div className="admin-success">{message}</div>}
          {error && <div className="admin-error">{error}</div>}
        </div>
      </section>
    );
  }

  return (
    <section className="admin-shell">
      <div className="admin-topbar"><div><div className="admin-auth-brand"><span className="admin-auth-mark">S</span><span>Sotarix</span></div><div className="admin-kicker">Private console</div><h1>Script manager</h1></div><button className="admin-link" onClick={signOut}>Sign out</button></div>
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
