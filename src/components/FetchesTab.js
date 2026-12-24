"use client";

import { useEffect, useState } from "react";

export default function FetchesTab() {
  const [data, setData] = useState({ fetches: [], blocks: [] });
  const [error, setError] = useState("");

  async function load() {
    try {
      const res = await fetch("/api/fetches/", { cache: "no-store" });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setData(body);
      setError("");
    } catch (e) {
      setError(e.message || "Could not load fetches.");
    }
  }

  useEffect(() => {
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, []);

  async function remove(id) {
    const res = await fetch("/api/fetches/", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    if (!res.ok) setError("Could not delete the entry.");
    else load();
  }

  async function setBlock(value, block) {
    const res = await fetch("/api/fetches/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value, block }),
    });
    if (!res.ok) setError("Could not save the block.");
    else load();
  }

  const button = (value, label) => {
    const blocked = data.blocks.includes(value);
    return (
      <button type="button" className="sc-config-btn" onClick={() => setBlock(value, !blocked)}>
        {blocked ? "Unblock" : "Block"} {label}
      </button>
    );
  };

  return (
    <section style={{ display: "grid", gap: 10 }}>
      {error && <p>{error}</p>}
      {data.blocks.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {data.blocks.map((value) => (
            <button key={value} type="button" className="sc-config-btn" onClick={() => setBlock(value, false)}>
              Unblock {value.replace(/^(ip|net):/, "")}
            </button>
          ))}
        </div>
      )}
      {data.fetches.map((f) => (
        <article key={f.id} className="sc-card">
          <div className="sc-card-top">
            <h3 className="sc-card-name">{f.kind} on /{f.slug}</h3>
            <span style={{ color: f.allowed ? "#4ade80" : "#f87171" }}>{f.allowed ? "Got the script" : "Refused"}</span>
          </div>
          <p style={{ fontSize: 12.5, color: "#a1a1aa", overflowWrap: "anywhere" }}>
            {new Date(f.created_at).toLocaleString()} | {f.ip} | {f.network || "Unknown network"}
            <br />
            {f.user_agent}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {button(`ip:${f.ip}`, "IP")}
            <button type="button" className="sc-trash" title="Remove entry" aria-label="Remove entry" style={{ marginLeft: "auto" }} onClick={() => remove(f.id)}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5" />
              </svg>
            </button>
            {f.network && button(`net:${f.network}`, "whole network")}
          </div>
        </article>
      ))}
      {!error && data.fetches.length === 0 && <p>No fetches yet.</p>}
    </section>
  );
}
