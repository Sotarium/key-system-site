"use client";
import Link from "next/link";
import { bannerTracking } from "@/lib/i18n";
import { fmtMoney } from "@/lib/format";

function GlossBanner({ text, fontSize, id, tracking }) {
  return (
    <svg className="sub-banner-svg" viewBox="0 0 640 400" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`bg-${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#1e1e20" /><stop offset="50%" stopColor="#09090a" /><stop offset="100%" stopColor="#161618" /></linearGradient>
        <radialGradient id={`tl-${id}`} cx="0.06" cy="0.06" r="0.58"><stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" /><stop offset="35%" stopColor="#d4d4d8" stopOpacity="0.55" /><stop offset="100%" stopColor="#000000" stopOpacity="0" /></radialGradient>
        <radialGradient id={`br-${id}`} cx="0.95" cy="0.98" r="0.62"><stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" /><stop offset="35%" stopColor="#d4d4d8" stopOpacity="0.52" /><stop offset="100%" stopColor="#000000" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="640" height="400" fill={`url(#bg-${id})`} />
      <rect width="640" height="400" fill={`url(#tl-${id})`} />
      <rect width="640" height="400" fill={`url(#br-${id})`} />
      <path d="M 0 0 L 420 0 C 360 115 215 170 0 185 Z" fill="#ffffff" fillOpacity="0.22" />
      <path d="M 640 400 L 180 400 C 275 305 435 268 640 250 Z" fill="#ffffff" fillOpacity="0.2" />
      <text x="320" y="206" textAnchor="middle" dominantBaseline="central" fill="#f5f5f7" fontFamily="var(--font-inter), Inter, sans-serif" fontWeight="800" fontSize={fontSize} letterSpacing={tracking}>{text}</text>
    </svg>
  );
}

export default function PurchaseView({ lang, tr, money }) {
  const tracking = bannerTracking(lang);
  const subs = [
    { id: "7days", title: tr.days7, price: 5.99, fontSize: 130 },
    { id: "30days", title: tr.days30, price: 12.99, fontSize: 118 },
    { id: "lifetime", title: tr.lifetime, price: 22.99, fontSize: 112 },
  ];
  return (
    <section className="subs-shell">
      <h1 className="subs-heading">{tr.allSubs}</h1>
      <div className="subs-grid">
        {subs.map((sub) => (
          <Link key={sub.id} href={`/${lang}/checkout/?plan=${sub.id}`} className="sub-card">
            <div className="sub-banner"><GlossBanner text={sub.title} fontSize={sub.fontSize} id={sub.id} tracking={tracking} /></div>
            <div className="sub-footer">
              <div className="sub-title">{sub.title}</div>
              <div className="sub-price">{tr.from} <span>{fmtMoney(sub.price, money)}</span></div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
