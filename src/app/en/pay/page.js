"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

const PLAN_MAP = {
  "7days": { id: "7days", title: "7 Days", plan: "Free", price: 5.99 },
  "30days": { id: "30days", title: "30 Days", plan: "Pro", price: 12.99 },
  lifetime: { id: "lifetime", title: "Lifetime", plan: "Lifetime", price: 22.99 },
};

const COINS = [
  { id: "btc", name: "BTC", label: "Bitcoin", rate: 0.0000105, address: "bc1qexample000000000000000000000000000000", decimals: 6 },
  { id: "eth", name: "ETH", label: "Ethereum", rate: 0.00031, address: "0x0000000000000000000000000000000000000000", decimals: 5 },
  { id: "ltc", name: "LTC", label: "Litecoin", rate: 0.0112, address: "ltc1qexample000000000000000000000000000000", decimals: 4 },
  { id: "sol", name: "SOL", label: "Solana", rate: 0.0062, address: "11111111111111111111111111111111", decimals: 4 },
];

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
    <section className="pay-shell">
      <div className="pay-top-meta">
        <h1 className="pay-heading">{order ? "Order complete" : "Payment"}</h1>
        <span className="pay-plan-badge">{item.title}</span>
      </div>

      {!order ? (
        <div className="pay-card">
          <div className="pay-price-row">
            <span className="pay-price-big">${item.price.toFixed(2)}</span>
            <span className="pay-timer-txt">Expires {formatTimer(secondsLeft)}</span>
          </div>

          <div className="pay-coin-seg">
            {COINS.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`pay-coin-btn ${coinId === c.id ? "pay-coin-btn-on" : ""}`}
                onClick={() => setCoinId(c.id)}
              >
                <img src={`/assets/${c.id}.svg`} alt={c.name} className="pay-coin-sm" />
                <span>{c.name}</span>
              </button>
            ))}
          </div>

          <div className="pay-field-label">Amount</div>
          <div className="pay-copy-box">
            <span className="pay-mono">
              {cryptoAmount} {coin.name}
            </span>
            <button type="button" className="pay-copy-btn" onClick={() => copyValue(cryptoAmount, "amount")}>
              {copiedField === "amount" ? "Copied" : "Copy"}
            </button>
          </div>

          <div className="pay-field-label">{coin.label} address</div>
          <div className="pay-copy-box">
            <span className="pay-mono">{coin.address}</span>
            <button type="button" className="pay-copy-btn" onClick={() => copyValue(coin.address, "address")}>
              {copiedField === "address" ? "Copied" : "Copy"}
            </button>
          </div>

          {error && <p className="co-error" style={{ marginBottom: 10 }}>{error}</p>}

          <button type="button" className="pay-confirm-btn" onClick={confirmPayment} disabled={confirming}>
            {confirming ? "Checking..." : "I have sent the payment"}
          </button>

          {email && <div className="pay-email-note">{email}</div>}
        </div>
      ) : (
        <div className="pay-card">
          <div className="pay-field-label">Your license key</div>
          <div className="pay-copy-box">
            <span className="pay-mono">{order.key}</span>
            <button type="button" className="pay-copy-btn" onClick={() => copyValue(order.key, "key")}>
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