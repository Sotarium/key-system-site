import { getLang } from "@/lib/i18n";
import { getDict } from "@/lib/i18n-server";

export default async function LangHomePage({ params }) {
  const lang = getLang((await params).lang);
  const tr = await getDict(lang);
  return (
    <section className="home-wrap">
      <div className="home-simple">
        <div className="home-badge"><span className="home-badge-dot" /><span>{tr.brand}</span></div>
        <div className="pr-hero-actions revealed" data-reveal="">
          <a className="btn btn-primary btn-lg" href={`/${lang}/purchase/`}>{tr.freeKey}</a>
          <a className="btn btn-glass btn-lg" href={`/${lang}/purchase/`}>{tr.purchase}</a>
        </div>
      </div>
    </section>
  );
}
