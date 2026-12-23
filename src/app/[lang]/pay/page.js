import { getLang } from "@/lib/i18n";
import { getDict } from "@/lib/i18n-server";
import { getVisitorMoney } from "@/lib/money";
import PayView from "./PayView";

export default async function PayPage({ params }) {
  const lang = getLang((await params).lang);
  const [tr, money] = await Promise.all([getDict(lang), getVisitorMoney(lang)]);
  return <PayView lang={lang} tr={tr} money={money} />;
}
