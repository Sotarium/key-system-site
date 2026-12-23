import { getLang } from "@/lib/i18n";
import { getDict } from "@/lib/i18n-server";
import BoosterView from "./BoosterView";

export default async function BoosterPage({ params }) {
  const lang = getLang((await params).lang);
  const tr = await getDict(lang);
  return <BoosterView lang={lang} tr={tr} />;
}
