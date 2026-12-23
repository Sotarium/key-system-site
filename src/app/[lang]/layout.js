import "../globals.css";
import { Inter } from "next/font/google";
import { getLang, isRTL } from "@/lib/i18n";
import { getDict } from "@/lib/i18n-server";

const inter = Inter({
  subsets: ["latin", "latin-ext", "cyrillic", "cyrillic-ext", "greek", "greek-ext", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
  display: "swap",
});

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
    <html lang={lang} dir={isRTL(lang) ? "rtl" : "ltr"} className={inter.variable}>
      <body>
        <main>{children}</main>
      </body>
    </html>
  );
}
