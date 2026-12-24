"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { bannerTracking } from "@/lib/i18n";
import { fmtMoney } from "@/lib/format";
import QRCode from "qrcode";

const COINS = [
  { id: "btc", name: "BTC" },
  { id: "eth", name: "ETH" },
  { id: "ltc", name: "LTC" },
  { id: "sol", name: "SOL" },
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

function fmtT(sec) {
  return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
}

function fmtR(sec, isLifetime) {
  if (isLifetime || sec < 0) return "Lifetime";
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${m}m`;
}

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
    "7days": { id: "7days", title: tr.days7, plan: "7 Days", price: 5.99, fontSize: 130 },
    "30days": { id: "30days", title: tr.days30, plan: "Pro", price: 12.99, fontSize: 118 },
    lifetime: { id: "lifetime", title: tr.lifetime, plan: "Lifetime", price: 22.99, fontSize: 112 },
  };
  const item = planMap[(sp.get("plan") || "lifetime").toLowerCase()] || planMap.lifetime;
  const email = sp.get("email") || "";
  const [coinId, setCoinId] = useState("btc");
  const [secs, setSecs] = useState(900);
  const [copied, setCopied] = useState("");
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [invoice, setInvoice] = useState(null);
  const [payStatus, setPayStatus] = useState("waiting");
  const [order, setOrder] = useState(null);
  const coin = COINS.find((c) => c.id === coinId) || COINS[0];

  const createInvoice = useCallback(async (selectedCoin) => {
    setCreating(true);
    setError("");
    setInvoice(null);
    setPayStatus("waiting");
    try {
      const r = await fetch("/api/nowpayments/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: item.id, payCurrency: selectedCoin, email }),
      });
      const d = await r.json();
      if (!r.ok || !d.ok) {
        setError(d.error || "Failed to create crypto payment.");
        return;
      }
      setInvoice(d);
      setPayStatus(d.status || "waiting");
      if (d.expirationEstimateDate) {
        const left = Math.max(0, Math.floor((new Date(d.expirationEstimateDate).getTime() - Date.now()) / 1000));
        if (left > 0) setSecs(left);
      } else {
        setSecs(900);
      }
    } catch {
      setError("Network error while creating payment.");
    } finally {
      setCreating(false);
    }
  }, [item.id, email]);

  useEffect(() => {
    if (!order) createInvoice(coinId);
  }, [coinId, createInvoice, order]);

  useEffect(() => {
    if (order) return;
    const i = setInterval(() => setSecs((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(i);
  }, [order]);

  const checkStatus = useCallback(async (manual = false) => {
    if (!invoice?.paymentId || !invoice?.checkoutToken || order) return;
    if (manual) setBusy(true);
    try {
      const r = await fetch(`/api/nowpayments/status?paymentId=${encodeURIComponent(invoice.paymentId)}`, {
        headers: { "x-checkout-token": invoice.checkoutToken },
        cache: "no-store",
      });
      const d = await r.json();
      if (!r.ok || !d.ok) {
        if (manual) setError(d.error || "Failed to check payment status.");
        return;
      }
      setPayStatus(d.status || "waiting");
      if (d.paid && d.key) {
        setOrder(d);
        setError("");
      } else if (manual) {
        setError(`Payment status: ${d.status || "waiting"}`);
      }
    } catch {
      if (manual) setError("Could not check payment status.");
    } finally {
      if (manual) setBusy(false);
    }
  }, [invoice, order]);

  useEffect(() => {
    if (!invoice?.paymentId || !invoice?.checkoutToken || order) return;
    const i = setInterval(() => checkStatus(false), 10000);
    return () => clearInterval(i);
  }, [invoice, order, checkStatus]);

  const [qr, setQr] = useState("");
  useEffect(() => {
    setQr("");
    if (!invoice?.payAddress) return;
    let live = true;
    QRCode.toDataURL(invoice.payAddress, { margin: 1, width: 320 })
      .then((url) => {
        if (live) setQr(url);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [invoice]);

  async function cp(v, f) {
    if (!v) return;
    await navigator.clipboard.writeText(String(v));
    setCopied(f);
    setTimeout(() => setCopied(""), 1500);
  }

  return (
    <section className="co-shell">
      <h1 className="co-heading">{order ? tr.orderComplete : tr.payment}</h1>
      <div className="co-grid">
        <div className="co-left">
          {!order ? (
            <div className="co-card pv">
              <div className="pv-coins" role="group" aria-label={tr.currency}>
                {COINS.map((c) => (
                  <button key={c.id} type="button" aria-pressed={coinId === c.id} className="pv-coin" onClick={() => setCoinId(c.id)} disabled={creating}>
                    <img src={`/assets/${c.id}.svg`} alt="" className="co-coin-img" /><span>{c.name}</span>
                  </button>
                ))}
              </div>
              {!creating && !invoice && error ? (
                <div className="pv-fail">
                  <p className="co-error">{error}</p>
                  <button type="button" className="pv-copy" onClick={() => createInvoice(coinId)}>Try again</button>
                </div>
              ) : (
                <div className="pv-body">
                  <div className="pv-qr">{qr && <img src={qr} alt={`${coin.name} ${tr.address}`} />}</div>
                  <div className="pv-info">
                    <div className="pv-label">{tr.amount}</div>
                    <div className="pv-line">
                      <span className="pv-amount">{invoice ? `${invoice.payAmount} ${String(invoice.payCurrency || coin.name).toUpperCase()}` : tr.creating}</span>
                      <button type="button" className="pv-copy" disabled={!invoice} onClick={() => cp(invoice?.payAmount, "amount")}>{copied === "amount" ? tr.copied : tr.copy}</button>
                    </div>
                    <div className="pv-label">{tr.address}</div>
                    <div className="pv-line">
                      <span className="pv-addr">{invoice?.payAddress || "—"}</span>
                      <button type="button" className="pv-copy" disabled={!invoice?.payAddress} onClick={() => cp(invoice?.payAddress, "addr")}>{copied === "addr" ? tr.copied : tr.copy}</button>
                    </div>
                  </div>
                </div>
              )}
              {invoice && error && <p className="co-error">{error}</p>}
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
                  <div className="lic-small">
                    {order.isLifetime
                      ? "Lifetime Access"
                      : `${tr.validUntil} ${new Date(order.expiresAt).toLocaleDateString(locale, { day: "2-digit", month: "short", year: "numeric" })}`}
                  </div>
                </div>
                <div className="lic-right">
                  <div className="lic-small">{tr.timeRemaining}</div>
                  <div className="lic-big">{fmtR(order.timeLeftSeconds, order.isLifetime)}</div>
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
            <div className="co-row" style={{ marginBottom: 10 }}><span className="co-row-label">{tr.status}</span><span className="co-row-val">{order ? tr.paid : payStatus}</span></div>
            {!order && <div className="co-row"><span className="co-row-label">{tr.timeLeft}</span><span className="co-row-val">{fmtT(secs)}</span></div>}
            <div className="co-row co-row-total"><span className="co-total-label">{tr.total}</span><span className="co-total-val">{fmtMoney(item.price, money)}</span></div>
            {!order && (
              <button type="button" className="co-pay-btn" onClick={() => checkStatus(true)} disabled={busy || creating || !invoice}>
                {busy ? tr.checking : tr.sentPayment}
              </button>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}

export default function PayView({ lang, tr, money }) {
  return <Suspense fallback={null}><PayContent lang={lang} tr={tr} money={money} /></Suspense>;
}
