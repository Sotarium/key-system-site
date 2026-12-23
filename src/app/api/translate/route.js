import { NextResponse } from "next/server";
import { DICT, getLang } from "@/lib/i18n";

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const lang = getLang(searchParams.get("lang") || "en");
  const baseLang = lang.split("-")[0];
  if (DICT[lang]) return NextResponse.json(DICT[lang]);
  if (DICT[baseLang]) return NextResponse.json(DICT[baseLang]);

  try {
    const entries = Object.entries(DICT.en);
    const joined = entries.map(([, v]) => v).join("\n");
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(lang)}&dt=t&q=${encodeURIComponent(joined)}`;
    const res = await fetch(url);
    const data = await res.json();
    const translatedText = Array.isArray(data?.[0]) ? data[0].map((part) => part[0]).join("") : "";
    const lines = translatedText.split("\n");
    const out = { ...DICT.en };
    entries.forEach(([k], i) => {
      if (lines[i] && lines[i].trim()) out[k] = lines[i].trim();
    });
    return NextResponse.json(out);
  } catch {
    return NextResponse.json(DICT.en);
  }
}