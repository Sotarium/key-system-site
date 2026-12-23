"use client";
import { useParams } from "next/navigation";
import { useState } from "react";
import { getLang, t } from "@/lib/i18n";

export default function BoosterPage() {
  const lang = getLang(useParams()?.lang);
  const tr = t(lang);
  const [issued, setIssued] = useState(null);
  const [copied, setCopied] = useState(false);
  const [busyPlan, setBusyPlan] = useState("");
  const plans = [
    { name: "Free", title: tr.days7, price: "$5.99", featured: false },
    { name: "Pro", title: tr.days30, price: "$12.99", featured: true },
    { name: "Lifetime", title: tr.lifetime, price: "$22.99", featured: false },
  ];
  async function claim(plan) {
    setBusyPlan(plan); setCopied(false);
    try {
      const res = await fetch("/api/key/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan }) });
      setIssued(await res.json());
    } finally { setBusyPlan(""); }
  }
  return (
    <div className="sub-shell">
      <div className="page-head">
        <div className="pr-eyebrow">{tr.purchase}</div>
        <h1 className="page-title">{tr.pickPlan}</h1>
        <p className="page-sub">{tr.chooseTier}</p>
      </div>
      <div className="plans-grid">
        {plans.map((p) => (
          <div key={p.name} className={`card plan-card ${p.featured ? "plan-featured" : ""}`}>
            <div><div className="card-label">{p.title}</div><div className="price">{p.price}</div></div>
            <button className={`btn btn-lg ${p.featured ? "btn-primary" : "btn-glass"}`} style={{ width: "100%" }} onClick={() => claim(p.name)} disabled={busyPlan === p.name}>
              {busyPlan === p.name ? tr.creating : `${tr.get} ${p.title}`}
            </button>
          </div>
        ))}
      </div>
      {issued?.key && (
        <div className="key-card" style={{ margin: "24px auto 0" }}>
          <div className="card-label" style={{ marginBottom: 10 }}>{tr.yourKey}</div>
          <div className="key-row">
            <span className="key-value">{issued.key}</span>
            <button className="btn btn-primary btn-sm" onClick={() => { navigator.clipboard.writeText(issued.key); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? tr.copied : tr.copy}</button>
          </div>
        </div>
      )}
    </div>
  );
}