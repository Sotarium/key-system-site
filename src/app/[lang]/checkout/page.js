import { getLang } from "@/lib/i18n";
import { getDict } from "@/lib/i18n-server";
import CheckoutView from "./CheckoutView";

export default async function CheckoutPage({ params }) {
  const lang = getLang((await params).lang);
  const tr = await getDict(lang);
  return <CheckoutView lang={lang} tr={tr} />;
}
