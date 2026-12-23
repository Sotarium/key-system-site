import { NextResponse } from "next/server";
import { validateKey } from "@/lib/keys";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const key = searchParams.get("key");
  if (!key) {
    return NextResponse.json(
      { valid: false, error: "Provide ?key=..." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const result = await validateKey(key);
    return NextResponse.json(result, {
      status: result.valid ? 200 : 404,
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch {
    return NextResponse.json(
      { valid: false, error: "Key verification is temporarily unavailable." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function POST() {
  return NextResponse.json(
    { ok: false, error: "Keys are issued only after verified payment." },
    { status: 405, headers: { Allow: "GET", "Cache-Control": "no-store" } }
  );
}
