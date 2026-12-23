"use client";

import { useState } from "react";

const PLANS = [
  {
    name: "Free",
    price: "$0",
    period: "/ 24h",
    desc: "Quick daily access with instant key renewal.",
    features: ["24-hour license", "Instant key generation", "Live API validation"],
  },
  {
    name: "Pro",
    price: "$9",
    period: "/ month",
    desc: "Longer uninterrupted access with no daily reset.",
    features: ["30-day license", "Priority key resets", "Live API validation"],
    featured: true,
  },
  {
    name: "Lifetime",
    price: "$24",
    period: "once",
    desc: "Permanent license key with future updates.",
    features: ["Never expires", "Instant activation", "Priority support"],
  },
];

export default function PurchasePage() {
  const [issued, setIssued] = useState(null);
  const [copied, setCopied] = useState(false);
  const [busyPlan, setBusyPlan] = useState("");

  async function claimDemo(plan) {
    setBusyPlan(plan);
    setCopied(false);
    try {
      const res = await fetch("/api/key/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json();
      setIssued(data);
    } finally {
      setBusyPlan("");
    }
  }

  async function copyKey() {
    if (!issued?.key) return;
    await navigator.clipboard.writeText(issued.key);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="sub-shell">
      <div className="page-head">
        <div className="pr-eyebrow">PURCHASE</div>
        <h1 className="page-title">Pick your plan.</h1>
        <p className="page-sub">Choose a license tier below.</p>
      </div>

      <div className="plans-grid">
        {PLANS.map((p) => (
          <div key={p.name} className={`card plan-card ${p.featured ? "plan-featured" : ""}`}>
            <div>
              <div className="card-label">{p.name}</div>
              <div className="price">
                {p.price} <span>{p.period}</span>
              </div>
              <div className="card-desc">{p.desc}</div>
              <ul className="list">
                {p.features.map((f) => (
                  <li key={f}>• {f}</li>
                ))}
              </ul>
            </div>
            <button
              className={`btn btn-lg ${p.featured ? "btn-primary" : "btn-glass"}`}
              style={{ width: "100%" }}
              onClick={() => claimDemo(p.name)}
              disabled={busyPlan === p.name}
            >
              {busyPlan === p.name ? "Creating..." : `Get ${p.name}`}
            </button>
          </div>
        ))}
      </div>

      {issued?.key && (
        <div className="key-card" style={{ margin: "24px auto 0" }}>
          <div className="card-label" style={{ marginBottom: 10 }}>{issued.plan} Key Issued</div>
          <div className="key-row">
            <span className="key-value">{issued.key}</span>
            <button className="btn btn-primary btn-sm" onClick={copyKey}>
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}