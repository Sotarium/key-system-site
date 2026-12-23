import { getLang } from "@/lib/i18n";
import { getDict } from "@/lib/i18n-server";
import PurchaseView from "./PurchaseView";

export default async function PurchasePage({ params }) {
  const lang = getLang((await params).lang);
  const tr = await getDict(lang);
  return <PurchaseView lang={lang} tr={tr} />;
}
