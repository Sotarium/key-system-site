import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getOrder, getOrCreateOrderKey, hasKeyStoreConfig, saveOrder } from "@/lib/keys";

const PAID_STATUSES = new Set(["confirmed", "finished"]);

function sortObject(value) {
  if (Array.isArray(value)) return value.map(sortObject);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.keys(value).sort().map((key) => [key, sortObject(value[key])]));
}

function validSignature(body, signature, secret) {
  const expected = crypto.createHmac("sha512", secret).update(JSON.stringify(sortObject(body))).digest("hex");
  const expectedBytes = Buffer.from(expected, "hex");
  const actualBytes = Buffer.from(String(signature || ""), "hex");
  return expectedBytes.length === actualBytes.length && crypto.timingSafeEqual(expectedBytes, actualBytes);
}

function matchesOrder(body, order) {
  if (String(body.order_id || "") !== String(order.order_id || "")) return false;
  const price = Number(body.price_amount);
  if (!Number.isFinite(price) || Math.abs(price - Number(order.price_amount)) > 0.01) return false;
  return String(body.price_currency || "").toLowerCase() === String(order.price_currency || "usd").toLowerCase();
}

export async function POST(req) {
  const ipnSecret = process.env.NOWPAYMENTS_IPN_SECRET;
  if (!ipnSecret) {
    return NextResponse.json({ ok: false, error: "Payment notifications are not configured." }, { status: 503 });
  }
  if (!hasKeyStoreConfig()) {
    return NextResponse.json({ ok: false, error: "License storage is not configured." }, { status: 503 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON." }, { status: 400 });
  }

  const signature = req.headers.get("x-nowpayments-sig") || "";
  if (!validSignature(body, signature, ipnSecret)) {
    return NextResponse.json({ ok: false, error: "Invalid signature." }, { status: 401 });
  }

  const paymentId = String(body.payment_id || "").trim();
  if (!paymentId) return NextResponse.json({ ok: false, error: "Missing payment ID." }, { status: 400 });

  try {
    const order = await getOrder(paymentId);
    if (!order || !matchesOrder(body, order)) {
      return NextResponse.json({ ok: false, error: "Payment does not match an order." }, { status: 404 });
    }

    const status = String(body.payment_status || "").toLowerCase();
    if (!status) return NextResponse.json({ ok: false, error: "Missing payment status." }, { status: 400 });
    await saveOrder(paymentId, { status });
    if (PAID_STATUSES.has(status)) await getOrCreateOrderKey(paymentId);

    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ ok: false, error: "Could not save the payment notification." }, { status: 503 });
  }
}
