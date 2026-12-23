"use client";

import Link from "next/link";

const SUBSCRIPTIONS = [
  {
    id: "7days",
    title: "7 Days",
    price: "$5.99",
    fontSize: 138,
  },
  {
    id: "30days",
    title: "30 Days",
    price: "$12.99",
    fontSize: 122,
  },
  {
    id: "lifetime",
    title: "Lifetime",
    price: "$22.99",
    fontSize: 120,
  },
];

function GlossBanner({ text, fontSize, id }) {
  return (
    <svg
      className="sub-banner-svg"
      viewBox="0 0 640 400"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={`bg-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e1e20" />
          <stop offset="50%" stopColor="#09090a" />
          <stop offset="100%" stopColor="#161618" />
        </linearGradient>
        <radialGradient id={`tl-${id}`} cx="0.06" cy="0.06" r="0.58">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
          <stop offset="35%" stopColor="#d4d4d8" stopOpacity="0.55" />
          <stop offset="72%" stopColor="#3f3f46" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`br-${id}`} cx="0.95" cy="0.98" r="0.62">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
          <stop offset="35%" stopColor="#d4d4d8" stopOpacity="0.52" />
          <stop offset="72%" stopColor="#3f3f46" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`arcTop-${id}`} x1="0" y1="0" x2="0.8" y2="0.8">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="55%" stopColor="#a1a1aa" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.02" />
        </linearGradient>
        <linearGradient id={`arcBot-${id}`} x1="1" y1="1" x2="0.2" y2="0.2">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.6" />
          <stop offset="55%" stopColor="#a1a1aa" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      <rect width="640" height="400" fill={`url(#bg-${id})`} />
      <rect width="640" height="400" fill={`url(#tl-${id})`} />
      <rect width="640" height="400" fill={`url(#br-${id})`} />
      <path d="M 0 0 L 420 0 C 360 115 215 170 0 185 Z" fill={`url(#arcTop-${id})`} />
      <path d="M 0 0 L 290 0 C 235 80 125 118 0 125 Z" fill="#ffffff" fillOpacity="0.24" />
      <path d="M 640 400 L 180 400 C 275 305 435 268 640 250 Z" fill={`url(#arcBot-${id})`} />
      <path d="M 640 400 L 340 400 C 425 340 530 315 640 305 Z" fill="#ffffff" fillOpacity="0.2" />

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

export default function ResellersPage() {
  return (
    <section className="subs-shell">
      <h1 className="subs-heading">All Subscriptions</h1>

      <div className="subs-grid">
        {SUBSCRIPTIONS.map((sub) => (
          <Link key={sub.id} href={`/en/checkout/?plan=${sub.id}`} className="sub-card">
            <div className="sub-banner">
              <GlossBanner text={sub.title} fontSize={sub.fontSize} id={sub.id} />
            </div>
            <div className="sub-footer">
              <div className="sub-title">{sub.title}</div>
              <div className="sub-price">
                From <span>{sub.price}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}