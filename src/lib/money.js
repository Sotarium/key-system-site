import { headers } from "next/headers";
import COUNTRY_CURRENCY from "./country-currency.json";

// Local pricing: detect the visitor's country, map it to a currency and convert
// the USD base prices with daily exchange rates (cached for 1 hour).
// Vercel provides x-vercel-ip-country; elsewhere we ask ipwho.is for the caller's IP.

const RATES_URL = "https://open.er-api.com/v6/latest/USD";
const USD = Object.freeze({ currency: "USD", rate: 1 });

async function getRates() {
  try {
    const res = await fetch(RATES_URL, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.result !== "success" || !data?.rates?.USD) return null;
    return data.rates;
  } catch {
    return null;
  }
}

async function lookupByIp() {
  try {
    const res = await fetch("https://ipwho.is/?fields=success,currency,country_code", {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.success ? { country: data.country_code || null, currency: data.currency || null } : null;
  } catch {
    return null;
  }
}

export async function getVisitorMoney(lang = "en") {
  let country = null;
  let currency = null;
  try {
    const h = await headers();
    country = (h.get("x-vercel-ip-country") || "").toUpperCase() || null;
    currency = (h.get("x-ks-currency") || "").toUpperCase() || null; // optional override header, e.g. x-ks-currency: EUR
  } catch {}

  if (!country && !currency) {
    const ip = await lookupByIp();
    country = ip?.country || null;
    currency = ip?.currency || null;
  }

  currency = currency || COUNTRY_CURRENCY[country] || "USD";
  const rates = await getRates();
  const rate = rates?.[currency];

  if (!rate || !Number.isFinite(rate) || rate <= 0) {
    return { ...USD, country, locale: lang };
  }
  return { currency, rate, country, locale: lang };
}
