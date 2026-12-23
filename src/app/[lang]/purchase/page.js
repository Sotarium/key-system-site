import { getLang } from "@/lib/i18n";
import { getDict } from "@/lib/i18n-server";
import { getVisitorMoney } from "@/lib/money";
import PurchaseView from "./PurchaseView";

export default async function PurchasePage({ params }) {
  const lang = getLang((await params).lang);
  const [tr, money] = await Promise.all([getDict(lang), getVisitorMoney(lang)]);
  return <PurchaseView lang={lang} tr={tr} money={money} />;
}
