import { NextResponse } from "next/server";
import {
  COOKIE_NAME,
  createSessionToken,
  getTotpSecret,
  verifySessionToken,
  verifyTotpCode,
} from "@/lib/totp";

export async function GET(req) {
  const secret = getTotpSecret();
  if (!secret) {
    return NextResponse.json({ authenticated: false, configured: false });
  }
  const token = req.cookies.get(COOKIE_NAME)?.value || "";
  const authenticated = verifySessionToken(token, secret);
  return NextResponse.json({ authenticated, configured: true });
}

export async function POST(req) {
  const secret = getTotpSecret();
  if (!secret) {
    return NextResponse.json(
      { ok: false, error: "TOTP_SECRET is not configured on the server." },
      { status: 500 }
    );
  }

  let body = {};
  try {
    body = await req.json();
  } catch {}

  const code = String(body?.code || "").replace(/\s+/g, "");
  if (!/^\d{6}$/.test(code)) {
    return NextResponse.json(
      { ok: false, error: "Enter the 6-digit code from Google Authenticator." },
      { status: 400 }
    );
  }

  if (!verifyTotpCode(secret, code)) {
    return NextResponse.json(
      { ok: false, error: "Invalid authenticator code." },
      { status: 401 }
    );
  }

  const token = createSessionToken(secret);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 12 * 60 * 60,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}