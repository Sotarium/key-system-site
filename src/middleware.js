import { NextResponse } from "next/server";
import { LANG_RE } from "./lib/i18n";
import { LANG_INDEX, pickLangFromHeader } from "./lib/languages";

const COOKIE = "ks_lang";
const YEAR = 60 * 60 * 24 * 365;

function cookieLang(req) {
  const raw = String(req.cookies.get(COOKIE)?.value || "").toLowerCase();
  return raw ? LANG_INDEX[raw] || null : null;
}

export function middleware(req) {
  const { pathname, search } = req.nextUrl;
  const first = pathname.split("/").filter(Boolean)[0] || "";

  // URL already carries a language: remember it so "/" returns here next time.
  if (first) {
    let seg = first;
    try {
      seg = decodeURIComponent(first);
    } catch {}
    if (LANG_RE.test(seg)) {
      const res = NextResponse.next();
      const code = LANG_INDEX[seg.toLowerCase()] || seg;
      if (req.cookies.get(COOKIE)?.value !== code) {
        res.cookies.set(COOKIE, code, { path: "/", maxAge: YEAR, sameSite: "lax" });
      }
      return res;
    }
  }

  // No language in the URL: send visitors to their saved or browser language.
  const lang = cookieLang(req) || pickLangFromHeader(req.headers.get("accept-language")) || "en";
  const url = req.nextUrl.clone();
  url.pathname = `/${lang}${pathname === "/" ? "/" : pathname}`;
  if (!url.pathname.endsWith("/")) url.pathname += "/";
  url.search = search;
  return NextResponse.redirect(url, 307);
}

export const config = {
  matcher: ["/((?!_next/|api/|assets/|banners/|.*\\.[^/]+$).*)"],
};
