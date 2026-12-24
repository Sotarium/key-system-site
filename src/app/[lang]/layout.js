import "../globals.css";
import "@fontsource-variable/inter";
import { getLang, isRTL } from "@/lib/i18n";
import { getDict } from "@/lib/i18n-server";


// Render each language page on first visit and cache it (ISR) for 24 hours.
export const revalidate = 86400;

export async function generateMetadata({ params }) {
  const { lang: raw } = await params;
  const tr = await getDict(getLang(raw));
  return {
    title: "Sotarix",
    description: tr.homeSub,
    icons: { icon: [{ url: "/favicon.ico?v=20261223", type: "image/x-icon" }] },
  };
}

export default async function RootLayout({ children, params }) {
  const { lang: raw } = await params;
  const lang = getLang(raw);
  return (
    <html lang={lang} dir={isRTL(lang) ? "rtl" : "ltr"}>
      <body>
        <main>{children}</main>
      </body>
    </html>
  );
}
