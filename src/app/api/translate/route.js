import { NextResponse } from "next/server";
import { getLang } from "@/lib/i18n";
import { getDict } from "@/lib/i18n-server";

// GET /api/translate/?lang=xx -> full UI dictionary for any language tag.
export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const lang = getLang(searchParams.get("lang") || "en");
  const dict = await getDict(lang);
  return NextResponse.json(dict);
}
