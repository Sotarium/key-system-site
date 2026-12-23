import { getLang } from "@/lib/i18n";
import { getDict } from "@/lib/i18n-server";
import FreeKeyModal from "./FreeKeyModal";

export default async function LangHomePage({ params }) {
  const lang = getLang((await params).lang);
  const tr = await getDict(lang);
  return (
    <section className="home-wrap">
      <div className="home-simple">
        <h1 className="home-brand">Sotarix</h1>
        <div className="pr-hero-actions revealed" data-reveal="">
          <FreeKeyModal lang={lang} label={tr.freeKey} />
          <a className="btn btn-glass btn-lg" href={`/${lang}/purchase/`}>{tr.purchase}</a>
        </div>
      </div>
    </section>
  );
}
