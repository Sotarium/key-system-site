import { NextResponse } from "next/server";
import { checkoutTokenMatches, getOrder, getOrCreateOrderKey, hasKeyStoreConfig, saveOrder } from "@/lib/keys";

const PAID_STATUSES = new Set(["confirmed", "finished"]);

function matchesOrder(data, order) {
  if (String(data.order_id || "") !== String(order.order_id || "")) return false;
  const price = Number(data.price_amount);
  if (!Number.isFinite(price) || Math.abs(price - Number(order.price_amount)) > 0.01) return false;
  return String(data.price_currency || "").toLowerCase() === String(order.price_currency || "usd").toLowerCase();
}

export async function GET(req) {
  const apiKey = process.env.NOWPAYMENTS_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ ok: false, error: "NOWPayments is not configured on this site." }, { status: 503 });
  }
  if (!hasKeyStoreConfig()) {
    return NextResponse.json({ ok: false, error: "License storage is not configured on this site." }, { status: 503 });
  }

  const { searchParams } = new URL(req.url);
  const paymentId = String(searchParams.get("paymentId") || "").trim();
  const checkoutToken = req.headers.get("x-checkout-token") || "";
  if (!paymentId || !checkoutToken) {
    return NextResponse.json({ ok: false, error: "Payment ID and checkout token are required." }, { status: 400 });
  }

  try {
    const order = await getOrder(paymentId);
    if (!order || !checkoutTokenMatches(order.checkout_token_hash, checkoutToken)) {
      return NextResponse.json({ ok: false, error: "Payment not found." }, { status: 404 });
    }

    const response = await fetch(`https://api.nowpayments.io/v1/payment/${encodeURIComponent(paymentId)}`, {
      headers: { "x-api-key": apiKey },
      cache: "no-store",
    });
    const data = await response.json();
    if (!response.ok) {
      return NextResponse.json(
        { ok: false, error: data.message || "Failed to fetch payment status." },
        { status: response.status >= 400 ? response.status : 502, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (String(data.payment_id || "") !== paymentId || !matchesOrder(data, order)) {
      return NextResponse.json({ ok: false, error: "Payment does not match this order." }, { status: 409 });
    }

    const status = String(data.payment_status || "waiting").toLowerCase();
    await saveOrder(paymentId, {
      status,
      payAddress: data.pay_address || order.pay_address,
      payAmount: data.pay_amount == null ? order.pay_amount : String(data.pay_amount),
      payCurrency: data.pay_currency ? String(data.pay_currency).toLowerCase() : order.pay_currency,
    });

    if (PAID_STATUSES.has(status)) {
      const record = await getOrCreateOrderKey(paymentId);
      return NextResponse.json({
        ok: true,
        paid: true,
        status,
        key: record.key,
        plan: record.plan,
        isLifetime: record.isLifetime,
        expiresAt: record.expiresAt,
        timeLeftSeconds: record.timeLeftSeconds,
      }, { headers: { "Cache-Control": "no-store, max-age=0" } });
    }

    return NextResponse.json({ ok: true, paid: false, status }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ ok: false, error: "Could not retrieve the payment status." }, { status: 503 });
  }
}
