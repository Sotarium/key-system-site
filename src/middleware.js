import { NextResponse } from "next/server";
import { LANG_RE } from "./lib/i18n";
import { pickLangFromHeader } from "./lib/languages";

export function middleware(req) {
  const { pathname, search } = req.nextUrl;
  const first = pathname.split("/").filter(Boolean)[0] || "";

  if (first === "upload" || first === "guiscript") return NextResponse.next();

  // If the URL already carries a language, leave it alone.
  if (first) {
    let seg = first;
    try {
      seg = decodeURIComponent(first);
    } catch {}
    if (LANG_RE.test(seg)) {
      return NextResponse.next();
    }
  }

  // No language in the URL: use the browser's preferred language.
  const lang = pickLangFromHeader(req.headers.get("accept-language")) || "en";
  const url = req.nextUrl.clone();
  url.pathname = `/${lang}${pathname === "/" ? "/" : pathname}`;
  if (!url.pathname.endsWith("/")) url.pathname += "/";
  url.search = search;
  return NextResponse.redirect(url, 307);
}

export const config = {
  matcher: ["/((?!_next/|api/|assets/|banners/|.*\\.[^/]+$).*)"],
};
