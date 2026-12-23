import { getLang } from "@/lib/i18n";
import { getDict } from "@/lib/i18n-server";
import PayView from "./PayView";

export default async function PayPage({ params }) {
  const lang = getLang((await params).lang);
  const tr = await getDict(lang);
  return <PayView lang={lang} tr={tr} />;
}
