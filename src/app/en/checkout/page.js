"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

const PLAN_MAP = {
  "7days": {
    id: "7days",
    title: "7 Days",
    plan: "Free",
    price: "$5.99",
    fontSize: 138,
  },
  "30days": {
    id: "30days",
    title: "30 Days",
    plan: "Pro",
    price: "$12.99",
    fontSize: 122,
  },
  lifetime: {
    id: "lifetime",
    title: "Lifetime",
    plan: "Lifetime",
    price: "$22.99",
    fontSize: 120,
  },
};

function MiniBanner({ text, fontSize, id }) {
  return (
    <svg
      className="co-thumb-svg"
      viewBox="0 0 640 400"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={`co-bg-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e1e20" />
          <stop offset="50%" stopColor="#09090a" />
          <stop offset="100%" stopColor="#161618" />
        </linearGradient>
        <radialGradient id={`co-tl-${id}`} cx="0.06" cy="0.06" r="0.58">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
          <stop offset="35%" stopColor="#d4d4d8" stopOpacity="0.55" />
          <stop offset="72%" stopColor="#3f3f46" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`co-br-${id}`} cx="0.95" cy="0.98" r="0.62">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
          <stop offset="35%" stopColor="#d4d4d8" stopOpacity="0.52" />
          <stop offset="72%" stopColor="#3f3f46" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="640" height="400" fill={`url(#co-bg-${id})`} />
      <rect width="640" height="400" fill={`url(#co-tl-${id})`} />
      <rect width="640" height="400" fill={`url(#co-br-${id})`} />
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

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const planKey = (searchParams.get("plan") || "lifetime").toLowerCase();
  const item = PLAN_MAP[planKey] || PLAN_MAP.lifetime;

  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  function handlePay() {
    const clean = email.trim();
    if (!clean || !clean.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    setError("");
    router.push(`/en/pay/?plan=${encodeURIComponent(item.id)}&email=${encodeURIComponent(clean)}`);
  }

  return (
    <section className="co-shell">
      <h1 className="co-heading">Checkout</h1>

      <div className="co-grid">
        <div className="co-left">
          <div className="co-card">
            <h2 className="co-card-title">Where should we send your key?</h2>
            <label className="co-label" htmlFor="checkout-email">
              Email
            </label>
            <input
              id="checkout-email"
              type="email"
              className="co-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError("");
              }}
            />
            {error && <p className="co-error">{error}</p>}
          </div>

          <div className="co-card">
            <h2 className="co-card-title">Payment method</h2>
            <div className="co-method co-method-active">
              <span className="co-method-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5" />
                  <path d="M16 13h.01" />
                </svg>
              </span>
              <div className="co-method-text">
                <div className="co-method-name">Crypto</div>
              </div>
              <div className="co-coins" aria-hidden="true">
                <img className="co-coin-img" src="/assets/btc.svg" alt="BTC" />
                <img className="co-coin-img" src="/assets/eth.svg" alt="ETH" />
                <img className="co-coin-img" src="/assets/ltc.svg" alt="LTC" />
                <img className="co-coin-img" src="/assets/sol.svg" alt="SOL" />
              </div>
            </div>
          </div>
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

            <div className="co-row">
              <span className="co-row-label">Subtotal</span>
              <span className="co-row-val">{item.price}</span>
            </div>

            <div className="co-row co-row-total">
              <span className="co-total-label">Total</span>
              <span className="co-total-val">{item.price}</span>
            </div>

            <button type="button" className="co-pay-btn" onClick={handlePay}>
              Pay {item.price}
            </button>
          </div>
        </aside>
      </div>
    </section>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={null}>
      <CheckoutContent />
    </Suspense>
  );
}