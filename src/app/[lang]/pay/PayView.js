"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { bannerTracking } from "@/lib/i18n";
import { fmtMoney } from "@/lib/format";

const COINS = [
  { id: "btc", name: "BTC", rate: 0.0000105, address: "bc1qexample000000000000000000000000000000", decimals: 6 },
  { id: "eth", name: "ETH", rate: 0.00031, address: "0x0000000000000000000000000000000000000000", decimals: 5 },
  { id: "ltc", name: "LTC", rate: 0.0112, address: "ltc1qexample000000000000000000000000000000", decimals: 4 },
  { id: "sol", name: "SOL", rate: 0.0062, address: "11111111111111111111111111111111", decimals: 4 },
];

function MiniBanner({ text, fontSize, id, tracking }) {
  return (
    <svg className="co-thumb-svg" viewBox="0 0 640 400" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`p-bg-${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#1e1e20" /><stop offset="50%" stopColor="#09090a" /><stop offset="100%" stopColor="#161618" /></linearGradient>
        <radialGradient id={`p-tl-${id}`} cx="0.06" cy="0.06" r="0.58"><stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" /><stop offset="35%" stopColor="#d4d4d8" stopOpacity="0.55" /><stop offset="100%" stopColor="#000000" stopOpacity="0" /></radialGradient>
        <radialGradient id={`p-br-${id}`} cx="0.95" cy="0.98" r="0.62"><stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" /><stop offset="35%" stopColor="#d4d4d8" stopOpacity="0.52" /><stop offset="100%" stopColor="#000000" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="640" height="400" fill={`url(#p-bg-${id})`} />
      <rect width="640" height="400" fill={`url(#p-tl-${id})`} />
      <rect width="640" height="400" fill={`url(#p-br-${id})`} />
      <path d="M 0 0 L 420 0 C 360 115 215 170 0 185 Z" fill="#ffffff" fillOpacity="0.22" />
      <path d="M 640 400 L 180 400 C 275 305 435 268 640 250 Z" fill="#ffffff" fillOpacity="0.2" />
      <text x="320" y="206" textAnchor="middle" dominantBaseline="central" fill="#f5f5f7" fontFamily="var(--font-inter), Inter, sans-serif" fontWeight="800" fontSize={fontSize} letterSpacing={tracking}>{text}</text>
    </svg>
  );
}

function fmtT(sec) { return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`; }
function fmtR(sec) { const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60); return d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${m}m`; }

function safeLocale(lang) {
  try {
    return Intl.DateTimeFormat.supportedLocalesOf([lang]).length ? lang : "en";
  } catch {
    return "en";
  }
}

function PayContent({ lang, tr, money }) {
  const sp = useSearchParams();
  const tracking = bannerTracking(lang);
  const locale = safeLocale(lang);
  const planMap = {
    "7days": { id: "7days", title: tr.days7, plan: "Free", price: 5.99, fontSize: 130 },
    "30days": { id: "30days", title: tr.days30, plan: "Pro", price: 12.99, fontSize: 118 },
    lifetime: { id: "lifetime", title: tr.lifetime, plan: "Lifetime", price: 22.99, fontSize: 112 },
  };
  const item = planMap[(sp.get("plan") || "lifetime").toLowerCase()] || planMap.lifetime;
  const email = sp.get("email") || "";
  const [coinId, setCoinId] = useState("btc");
  const [secs, setSecs] = useState(900);
  const [copied, setCopied] = useState("");
  const [busy, setBusy] = useState(false);
  const [order, setOrder] = useState(null);
  const coin = COINS.find((c) => c.id === coinId) || COINS[0];
  const amt = (item.price * coin.rate).toFixed(coin.decimals);

  useEffect(() => {
    if (order) return;
    const i = setInterval(() => setSecs((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(i);
  }, [order]);

  async function cp(v, f) { await navigator.clipboard.writeText(v); setCopied(f); setTimeout(() => setCopied(""), 1500); }
  async function confirm() {
    setBusy(true);
    try {
      const r = await fetch("/api/key/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan: item.plan }) });
      const d = await r.json();
      if (d.ok) setOrder(d);
    } finally { setBusy(false); }
  }

  return (
    <section className="co-shell">
      <h1 className="co-heading">{order ? tr.orderComplete : tr.payment}</h1>
      <div className="co-grid">
        <div className="co-left">
          {!order ? (
            <div className="co-card pay-card">
              <div className="co-label" style={{ marginTop: 0 }}>{tr.currency}</div>
              <div className="pay-flat-coins">
                {COINS.map((c) => (
                  <button key={c.id} type="button" className={`pay-flat-coin ${coinId === c.id ? "pay-flat-coin-on" : ""}`} onClick={() => setCoinId(c.id)}>
                    <img src={`/assets/${c.id}.svg`} alt={c.name} className="co-coin-img" /><span>{c.name}</span>
                  </button>
                ))}
              </div>
              <div className="co-label">{tr.amount}</div>
              <input className="co-input pay-readonly" readOnly value={`${amt} ${coin.name}`} onClick={() => cp(amt, "amount")} />
              <div className="co-label">{tr.address}</div>
              <div className="pay-flat-addr">
                <input className="co-input pay-readonly" readOnly value={coin.address} onClick={() => cp(coin.address, "addr")} />
                <button type="button" className="pay-flat-copy" onClick={() => cp(coin.address, "addr")}>{copied === "addr" ? tr.copied : tr.copy}</button>
              </div>
            </div>
          ) : (
            <div className="co-card">
              <h2 className="co-card-title">{tr.yourKey}</h2>
              <div className="key-row" style={{ marginTop: 16 }}>
                <span className="key-value">{order.key}</span>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => cp(order.key, "key")}>{copied === "key" ? tr.copied : tr.copy}</button>
              </div>
              <div className="license-banner">
                <div>
                  <div className="lic-small">{tr.license}</div>
                  <div className="lic-big">{tr.activeLicense}</div>
                  <div className="lic-small">{tr.validUntil} {new Date(order.expiresAt).toLocaleDateString(locale, { day: "2-digit", month: "short", year: "numeric" })}</div>
                </div>
                <div className="lic-right">
                  <div className="lic-small">{tr.timeRemaining}</div>
                  <div className="lic-big">{fmtR(order.timeLeftSeconds)}</div>
                </div>
              </div>
            </div>
          )}
        </div>
        <aside className="co-right">
          <div className="co-card">
            <h2 className="co-card-title">{tr.orderSummary}</h2>
            <div className="co-item">
              <div className="co-thumb"><MiniBanner text={item.title} fontSize={item.fontSize} id={item.id} tracking={tracking} /></div>
              <div className="co-item-name">{item.title}</div>
            </div>
            <div className="co-divider" />
            {email && <div className="co-row" style={{ marginBottom: 10 }}><span className="co-row-label">{tr.email}</span><span className="co-row-val">{email}</span></div>}
            <div className="co-row"><span className="co-row-label">{order ? tr.status : tr.timeLeft}</span><span className="co-row-val">{order ? tr.paid : fmtT(secs)}</span></div>
            <div className="co-row co-row-total"><span className="co-total-label">{tr.total}</span><span className="co-total-val">{fmtMoney(item.price, money)}</span></div>
            {!order && <button type="button" className="co-pay-btn" onClick={confirm} disabled={busy}>{busy ? tr.checking : tr.sentPayment}</button>}
          </div>
        </aside>
      </div>
    </section>
  );
}

export default function PayView({ lang, tr, money }) {
  return <Suspense fallback={null}><PayContent lang={lang} tr={tr} money={money} /></Suspense>;
}
