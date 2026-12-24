import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { hasKeyStoreConfig, hashCheckoutToken, normalizePlan, saveOrder } from "@/lib/keys";

const PLANS = {
  "7days": { plan: "7 Days", price: 5.99 },
  "30days": { plan: "Pro", price: 12.99 },
  lifetime: { plan: "Lifetime", price: 22.99 },
};

const SUPPORTED_COINS = new Set(["btc", "eth", "ltc", "sol"]);

export async function POST(req) {
  const apiKey = process.env.NOWPAYMENTS_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { ok: false, error: "NOWPayments is not configured on this site." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
  if (!hasKeyStoreConfig()) {
    return NextResponse.json(
      { ok: false, error: "License storage is not configured on this site." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request body." }, { status: 400 });
  }

  const planKey = String(body.planId || body.plan || "lifetime").trim().toLowerCase();
  const planInfo = PLANS[planKey];
  if (!planInfo) {
    return NextResponse.json({ ok: false, error: "Unsupported plan." }, { status: 400 });
  }

  const payCurrency = String(body.payCurrency || "btc").trim().toLowerCase();
  if (!SUPPORTED_COINS.has(payCurrency)) {
    return NextResponse.json({ ok: false, error: "Unsupported currency." }, { status: 400 });
  }

  const email = String(body.email || "").trim().slice(0, 120);
  const orderId = `STX-${planKey.toUpperCase()}-${crypto.randomBytes(8).toString("hex").toUpperCase()}`;
  const checkoutToken = crypto.randomBytes(32).toString("base64url");
  const origin = (process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin).replace(/\/$/, "");
  const payload = {
    price_amount: planInfo.price,
    price_currency: "usd",
    pay_currency: payCurrency,
    order_id: orderId,
    order_description: `Sotarix|${planKey}`,
    ipn_callback_url: `${origin}/api/nowpayments/ipn/`,
  };

  try {
    const response = await fetch("https://api.nowpayments.io/v1/payment", {
      method: "POST",
      headers: { "x-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
    const data = await response.json();
    if (!response.ok || !data.payment_id) {
      return NextResponse.json(
        { ok: false, error: data.message || "Failed to create crypto payment." },
        { status: response.status >= 400 ? response.status : 502, headers: { "Cache-Control": "no-store" } }
      );
    }

    const paymentId = String(data.payment_id);
    await saveOrder(paymentId, {
      orderId,
      planKey,
      plan: normalizePlan(planInfo.plan),
      email,
      status: String(data.payment_status || "waiting").toLowerCase(),
      payAddress: data.pay_address || null,
      payAmount: data.pay_amount == null ? null : String(data.pay_amount),
      payCurrency: String(data.pay_currency || payCurrency).toLowerCase(),
      priceAmount: planInfo.price,
      priceCurrency: "usd",
      checkoutTokenHash: hashCheckoutToken(checkoutToken),
    });

    return NextResponse.json({
      ok: true,
      paymentId,
      orderId,
      checkoutToken,
      status: String(data.payment_status || "waiting").toLowerCase(),
      payAddress: data.pay_address || null,
      payAmount: data.pay_amount == null ? null : String(data.pay_amount),
      payCurrency: String(data.pay_currency || payCurrency).toLowerCase(),
      expirationEstimateDate: data.expiration_estimate_date || null,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[NOWPayments] Create failed", {
      message: error?.message,
      code: error?.code || null,
      supabaseCode: error?.supabaseCode || null,
      supabaseMessage: error?.supabaseMessage || null,
    });
    return NextResponse.json(
      { ok: false, error: "Pay: " + String(error?.supabaseMessage || error?.message).replace(/(sb_|eyJ)[\w.-]+/g, "***").slice(0, 200) },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
