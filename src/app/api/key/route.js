import { NextResponse } from "next/server";
import { generateKey, validateKey } from "@/lib/keys";

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const key = searchParams.get("key");
  if (!key) {
    return NextResponse.json({ valid: false, error: "Provide ?key=..." }, { status: 400 });
  }
  const res = validateKey(key);
  return NextResponse.json(res, { status: res.valid ? 200 : 404 });
}

export async function POST(req) {
  let body = {};
  try {
    body = await req.json();
  } catch {}
  const plan = ["Free", "Pro", "Lifetime"].includes(body.plan) ? body.plan : "Free";
  const hours = plan === "Pro" ? 30 * 24 : 24;
  const record = generateKey(plan, hours);
  return NextResponse.json({
    ok: true,
    key: record.key,
    plan: record.plan,
    expiresAt: record.expiresAt,
    timeLeftSeconds: Math.max(0, Math.floor((record.expiresAt - Date.now()) / 1000)),
  });
}