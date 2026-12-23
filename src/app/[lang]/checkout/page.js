import { getLang } from "@/lib/i18n";
import { getDict } from "@/lib/i18n-server";
import { getVisitorMoney } from "@/lib/money";
import CheckoutView from "./CheckoutView";

export default async function CheckoutPage({ params }) {
  const lang = getLang((await params).lang);
  const [tr, money] = await Promise.all([getDict(lang), getVisitorMoney(lang)]);
  return <CheckoutView lang={lang} tr={tr} money={money} />;
}
