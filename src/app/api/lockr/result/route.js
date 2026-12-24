import { NextResponse } from "next/server";
import {
  consumeLockrSession,
  getLockrFreeKeyBySession,
  getLockrSessionByStateHash,
  hashLockrState,
  hasKeyStoreConfig,
} from "@/lib/keys";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request) {
  const state = new URL(request.url).searchParams.get("state") || "";
  const headers = { "Cache-Control": "no-store, max-age=0", "Referrer-Policy": "no-referrer" };
  if (!/^[A-Za-z0-9_-]{40,50}$/.test(state) || !hasKeyStoreConfig()) {
    return NextResponse.json({ ok: false, error: "Invalid Lockr claim." }, { status: 400, headers });
  }

  try {
    const session = await getLockrSessionByStateHash(hashLockrState(state));
    if (!session || session.status !== "completed") {
      return NextResponse.json({ ok: false, error: "Lockr completion has not been verified." }, { status: 409, headers });
    }
    const key = await getLockrFreeKeyBySession(session.id);
    if (!key || !key.valid) {
      return NextResponse.json({ ok: false, error: "The verified key is unavailable." }, { status: 410, headers });
    }
    if (!(await consumeLockrSession(session.id, hashLockrState(state)))) {
      return NextResponse.json({ ok: false, error: "This link was already used." }, { status: 409, headers });
    }
    return NextResponse.json({ ok: true, ...key }, { headers });
  } catch {
    return NextResponse.json({ ok: false, error: "Could not retrieve the verified key." }, { status: 503, headers });
  }
}
