"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

const PLAN_MAP = {
  "7days": { id: "7days", title: "7 Days", plan: "Free", price: 5.99, fontSize: 138 },
  "30days": { id: "30days", title: "30 Days", plan: "Pro", price: 12.99, fontSize: 122 },
  lifetime: { id: "lifetime", title: "Lifetime", plan: "Lifetime", price: 22.99, fontSize: 120 },
};

const COINS = [
  { id: "btc", name: "BTC", label: "Bitcoin", uri: "bitcoin", rate: 0.0000105, address: "bc1qexample000000000000000000000000000000", decimals: 6 },
  { id: "eth", name: "ETH", label: "Ethereum", uri: "ethereum", rate: 0.00031, address: "0x0000000000000000000000000000000000000000", decimals: 5 },
  { id: "ltc", name: "LTC", label: "Litecoin", uri: "litecoin", rate: 0.0112, address: "ltc1qexample000000000000000000000000000000", decimals: 4 },
  { id: "sol", name: "SOL", label: "Solana", uri: "solana", rate: 0.0062, address: "11111111111111111111111111111111", decimals: 4 },
];

function MiniBanner({ text, fontSize, id }) {
  return (
    <svg
      className="co-thumb-svg"
      viewBox="0 0 640 400"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={`p-bg-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e1e20" />
          <stop offset="50%" stopColor="#09090a" />
          <stop offset="100%" stopColor="#161618" />
        </linearGradient>
        <radialGradient id={`p-tl-${id}`} cx="0.06" cy="0.06" r="0.58">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
          <stop offset="35%" stopColor="#d4d4d8" stopOpacity="0.55" />
          <stop offset="72%" stopColor="#3f3f46" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`p-br-${id}`} cx="0.95" cy="0.98" r="0.62">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
          <stop offset="35%" stopColor="#d4d4d8" stopOpacity="0.52" />
          <stop offset="72%" stopColor="#3f3f46" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="640" height="400" fill={`url(#p-bg-${id})`} />
      <rect width="640" height="400" fill={`url(#p-tl-${id})`} />
      <rect width="640" height="400" fill={`url(#p-br-${id})`} />
      <path d="M 0 0 L 420 0 C 360 115 215 170 0 185 Z" fill="#ffffff" fillOpacity="0.22" />
      <path d="M 640 400 L 180 400 C 275 305 435 268 640 250 Z" fill="#ffffff" fillOpacity="0.2" />
      <text
        x="320"
        y="206"
        textAnchor="middle"
        dominantBaseline="central"
        fill="#f5f5f7"
        fontFamily="var(--font-inter), Inter, -apple-system, BlinkMacSystemFont, sans-serif"
        fontWeight="800"
        fontSize={fontSize}
        letterSpacing="-5"
      >
        {text}
      </text>
    </svg>
  );
}

function formatTimer(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatRemaining(sec) {
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function PayContent() {
  const searchParams = useSearchParams();
  const planKey = (searchParams.get("plan") || "lifetime").toLowerCase();
  const email = searchParams.get("email") || "";
  const item = PLAN_MAP[planKey] || PLAN_MAP.lifetime;

  const [coinId, setCoinId] = useState("btc");
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);
  const [copiedField, setCopiedField] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");

  const coin = COINS.find((c) => c.id === coinId) || COINS[0];
  const cryptoAmount = (item.price * coin.rate).toFixed(coin.decimals);
  const qrData = `${coin.uri}:${coin.address}?amount=${cryptoAmount}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&bgcolor=ffffff&color=000000&margin=6&data=${encodeURIComponent(qrData)}`;

  useEffect(() => {
    if (order) return;
    const t = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [order]);

  async function copyValue(value, field) {
    await navigator.clipboard.writeText(value);
    setCopiedField(field);
    setTimeout(() => setCopiedField(""), 1500);
  }

  async function confirmPayment() {
    setConfirming(true);
    setError("");
    try {
      const res = await fetch("/api/key/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: item.plan }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Could not verify payment.");
      setOrder(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setConfirming(false);
    }
  }

  return (
    <section className="co-shell">
      <h1 className="co-heading">{order ? "Order complete" : "Payment"}</h1>

      <div className="co-grid">
        <div className="co-left">
          {!order ? (
            <div className="co-card pay-left-card">
              <div className="pay-seg-bar">
                {COINS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`pay-seg-item ${coinId === c.id ? "pay-seg-item-on" : ""}`}
                    onClick={() => setCoinId(c.id)}
                  >
                    <img src={`/assets/${c.id}.svg`} alt={c.name} className="pay-seg-ico" />
                    <span>{c.name}</span>
                  </button>
                ))}
              </div>

              <div className="pay-split">
                <div className="pay-qr-frame">
                  <img src={qrUrl} alt={`${coin.name} QR code`} className="pay-qr-img" />
                </div>

                <div className="pay-details">
                  <div className="pay-detail-group">
                    <div className="pay-detail-label">Amount ({coin.label})</div>
                    <button
                      type="button"
                      className="pay-detail-box"
                      onClick={() => copyValue(cryptoAmount, "amount")}
                    >
                      <span className="pay-detail-amount">
                        {cryptoAmount} {coin.name}
                      </span>
                      <span className="pay-detail-copy">
                        {copiedField === "amount" ? "Copied" : "Copy"}
                      </span>
                    </button>
                  </div>

                  <div className="pay-detail-group">
                    <div className="pay-detail-label">Wallet address</div>
                    <button
                      type="button"
                      className="pay-detail-box"
                      onClick={() => copyValue(coin.address, "address")}
                    >
                      <span className="pay-detail-addr">{coin.address}</span>
                      <span className="pay-detail-copy">
                        {copiedField === "address" ? "Copied" : "Copy"}
                      </span>
                    </button>
                  </div>

                  {error && <p className="co-error">{error}</p>}
                </div>
              </div>
            </div>
          ) : (
            <div className="co-card">
              <h2 className="co-card-title">Your license key</h2>
              <div className="key-row" style={{ marginTop: 16 }}>
                <span className="key-value">{order.key}</span>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => copyValue(order.key, "key")}
                >
                  {copiedField === "key" ? "Copied" : "Copy"}
                </button>
              </div>
              <div className="license-banner">
                <div>
                  <div className="lic-small">License</div>
                  <div className="lic-big">Active License</div>
                  <div className="lic-small">
                    Valid Until{" "}
                    {new Date(order.expiresAt).toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </div>
                </div>
                <div className="lic-right">
                  <div className="lic-small">Time Remaining</div>
                  <div className="lic-big">{formatRemaining(order.timeLeftSeconds)}</div>
                </div>
              </div>
            </div>
          )}
        </div>

        <aside className="co-right">
          <div className="co-card">
            <h2 className="co-card-title">Order summary</h2>

            <div className="co-item">
              <div className="co-thumb">
                <MiniBanner text={item.title} fontSize={item.fontSize} id={item.id} />
              </div>
              <div className="co-item-name">{item.title}</div>
            </div>

            <div className="co-divider" />

            {email && (
              <div className="co-row" style={{ marginBottom: 10 }}>
                <span className="co-row-label">Email</span>
                <span className="co-row-val">{email}</span>
              </div>
            )}

            <div className="co-row">
              <span className="co-row-label">{order ? "Status" : "Time left"}</span>
              <span className="co-row-val">{order ? "Paid" : formatTimer(secondsLeft)}</span>
            </div>

            <div className="co-row co-row-total">
              <span className="co-total-label">Total</span>
              <span className="co-total-val">${item.price.toFixed(2)}</span>
            </div>

            {!order && (
              <button
                type="button"
                className="co-pay-btn"
                onClick={confirmPayment}
                disabled={confirming}
              >
                {confirming ? "Checking..." : "I have sent the payment"}
              </button>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}

export default function PayPage() {
  return (
    <Suspense fallback={null}>
      <PayContent />
    </Suspense>
  );
}