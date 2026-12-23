"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

const PLAN_MAP = {
  "7days": { id: "7days", title: "7 Days", plan: "Free", price: 5.99 },
  "30days": { id: "30days", title: "30 Days", plan: "Pro", price: 12.99 },
  lifetime: { id: "lifetime", title: "Lifetime", plan: "Lifetime", price: 22.99 },
};

const COINS = [
  { id: "btc", name: "BTC", network: "Bitcoin", rate: 0.0000105, address: "bc1qexample000000000000000000000000000000", decimals: 6 },
  { id: "eth", name: "ETH", network: "ERC-20", rate: 0.00031, address: "0x0000000000000000000000000000000000000000", decimals: 5 },
  { id: "ltc", name: "LTC", network: "Litecoin", rate: 0.0112, address: "ltc1qexample000000000000000000000000000000", decimals: 4 },
  { id: "sol", name: "SOL", network: "Solana", rate: 0.0062, address: "11111111111111111111111111111111", decimals: 4 },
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
    <section className="inv-wrap">
      {!order ? (
        <div className="inv-modal">
          <div className="inv-bar">
            <div className="inv-bar-left">
              <span className="inv-title">{item.title}</span>
              <span className="inv-sep">·</span>
              <span className="inv-price">${item.price.toFixed(2)}</span>
            </div>
            <span className="inv-timer">{formatTimer(secondsLeft)}</span>
          </div>

          <div className="inv-body">
            <div className="inv-coins">
              {COINS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`inv-coin ${coinId === c.id ? "inv-coin-on" : ""}`}
                  onClick={() => setCoinId(c.id)}
                >
                  <img src={`/assets/${c.id}.svg`} alt={c.name} className="inv-coin-ico" />
                  <span>{c.name}</span>
                </button>
              ))}
            </div>

            <div className="inv-send">
              <div className="inv-send-top">
                <span className="inv-k">Send exact amount</span>
                <span className="inv-net">{coin.network}</span>
              </div>
              <button
                type="button"
                className="inv-amount-row"
                onClick={() => copyValue(cryptoAmount, "amount")}
              >
                <span className="inv-amount">
                  {cryptoAmount} <span className="inv-unit">{coin.name}</span>
                </span>
                <span className="inv-copy-tag">{copiedField === "amount" ? "Copied" : "Copy"}</span>
              </button>
            </div>

            <div className="inv-addr-block">
              <span className="inv-k">Deposit address</span>
              <button
                type="button"
                className="inv-addr-row"
                onClick={() => copyValue(coin.address, "address")}
              >
                <span className="inv-addr-txt">{coin.address}</span>
                <span className="inv-copy-tag">{copiedField === "address" ? "Copied" : "Copy"}</span>
              </button>
            </div>

            {error && <p className="co-error" style={{ marginBottom: 12 }}>{error}</p>}

            <button
              type="button"
              className="inv-cta"
              onClick={confirmPayment}
              disabled={confirming}
            >
              {confirming ? "Verifying transfer..." : "Confirm payment sent"}
            </button>

            {email && <div className="inv-email">Receipt &amp; key → {email}</div>}
          </div>
        </div>
      ) : (
        <div className="inv-modal">
          <div className="inv-bar">
            <span className="inv-title">Order complete</span>
            <span className="inv-ok">Active</span>
          </div>
          <div className="inv-body">
            <div className="inv-addr-block">
              <span className="inv-k">License key</span>
              <button
                type="button"
                className="inv-addr-row"
                onClick={() => copyValue(order.key, "key")}
              >
                <span className="inv-key-txt">{order.key}</span>
                <span className="inv-copy-tag">{copiedField === "key" ? "Copied" : "Copy"}</span>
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