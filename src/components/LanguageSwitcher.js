"use client";

import { useRouter } from "next/navigation";
import { LANG_RE } from "@/lib/i18n";

function label(l) {
  if (!l.native || l.native.toLowerCase() === l.english.toLowerCase()) return l.english;
  return `${l.native} — ${l.english}`;
}

export default function LanguageSwitcher({ current, languages }) {
  const router = useRouter();
  const known = languages.some((l) => l.code === current);

  function go(e) {
    const code = e.target.value;
    if (!code || code === current) return;
    document.cookie = `ks_lang=${encodeURIComponent(code)}; path=/; max-age=31536000; samesite=lax`;
    const parts = window.location.pathname.split("/").filter(Boolean);
    if (parts.length && LANG_RE.test(parts[0])) parts[0] = code;
    else parts.unshift(code);
    router.push(`/${parts.join("/")}/`.replace(/\/+/g, "/") + window.location.search);
  }

  return (
    <div className="lang-switch" dir="ltr">
      <svg className="lang-globe" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <path d="M2 12h20" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
      <select className="lang-select" aria-label="Language" title="Language" value={current} onChange={go}>
        {!known && <option value={current}>{current}</option>}
        {languages.map((l) => (
          <option key={l.code} value={l.code}>{label(l)}</option>
        ))}
      </select>
    </div>
  );
}
