import { DICT, getLang, baseLang } from "./i18n";
import GENERATED from "./dicts.json";

// Server-only dictionary resolver.
// Order: handcrafted dict (exact) -> pre-generated dict (exact) -> handcrafted base language
// -> pre-generated base language -> live machine translation -> English.
// Machine translations are cached in Next's data cache for 30 days per language.

const EN = DICT.en;
const KEYS = Object.keys(EN);
const REVALIDATE = 60 * 60 * 24 * 30;
const memo = new Map();

function resolveStatic(lang) {
  const base = baseLang(lang);
  return DICT[lang] || GENERATED[lang] || DICT[base] || GENERATED[base] || null;
}

export async function getDict(rawLang) {
  const lang = getLang(rawLang);
  if (memo.has(lang)) return memo.get(lang);
  let dict = resolveStatic(lang);
  if (!dict) dict = await machineTranslate(lang);
  // Keep the product name consistent across every localized dictionary.
  dict = { ...dict, brand: "Sotarix" };
  memo.set(lang, dict);
  return dict;
}

function fromLines(lines) {
  if (!Array.isArray(lines) || lines.length !== KEYS.length) return null;
  const out = { ...EN };
  KEYS.forEach((k, i) => {
    const v = String(lines[i] || "").trim();
    if (v) out[k] = v;
  });
  out.brand = EN.brand;
  return out;
}

// Google's Chrome built-in translate endpoint: one request for all strings, lines kept 1:1.
async function viaChromeEndpoint(lang) {
  const text = KEYS.map((k) => EN[k]).join("\n");
  const url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=en&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(text)}`;
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; KeySystem/1.0)" },
    next: { revalidate: REVALIDATE, tags: [`dict:${lang}`] },
  });
  if (!res.ok) return null;
  const data = await res.json();
  const text2 = Array.isArray(data) ? data[0] : typeof data === "string" ? data : null;
  if (typeof text2 !== "string") return null;
  return fromLines(text2.split("\n"));
}

// translate.googleapis.com (gtx) endpoint.
async function viaGtx(lang) {
  const text = KEYS.map((k) => EN[k]).join("\n");
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(lang)}&dt=t&q=${encodeURIComponent(text)}`;
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; KeySystem/1.0)" },
    next: { revalidate: REVALIDATE, tags: [`dict:${lang}`] },
  });
  if (!res.ok) return null;
  const data = await res.json();
  if (!Array.isArray(data?.[0])) return null;
  return fromLines(data[0].map((seg) => (Array.isArray(seg) ? seg[0] : "")).join("").split("\n"));
}

// MyMemory community API, one request per string. Last resort.
async function viaMyMemory(lang) {
  const out = { ...EN };
  let hits = 0;
  for (let i = 0; i < KEYS.length; i += 1) {
    const k = KEYS[i];
    if (k === "brand") continue;
    try {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(EN[k])}&langpair=${encodeURIComponent(`en|${lang}`)}`;
      const res = await fetch(url, { next: { revalidate: REVALIDATE, tags: [`dict:${lang}`] } });
      if (!res.ok) continue;
      const data = await res.json();
      const v = String(data?.responseData?.translatedText || "").trim();
      if (v && !/MYMEMORY WARNING/i.test(v)) {
        out[k] = v;
        hits += 1;
      }
    } catch {}
  }
  return hits > KEYS.length / 2 ? out : null;
}

async function machineTranslate(lang) {
  if (lang === "en") return EN;
  for (const provider of [viaChromeEndpoint, viaGtx, viaMyMemory]) {
    try {
      const dict = await provider(lang);
      if (dict) return dict;
    } catch {}
  }
  return EN;
}
