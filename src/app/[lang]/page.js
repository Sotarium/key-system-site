import { getLang, t } from "@/lib/i18n";

export default async function LangHomePage({ params }) {
  const { lang: raw } = await params;
  const lang = getLang(raw);
  const tr = t(lang);
  return (
    <section className="home-wrap">
      <div className="home-hero">
        <div className="home-badge"><span className="home-badge-dot" /><span>{tr.brand}</span></div>
        <h1 className="home-title">{tr.pickPlan}</h1>
        <p className="home-sub">{tr.homeSub}</p>
        <div className="pr-hero-actions revealed" data-reveal="" data-astro-cid-lmkygsfs="">
          <a className="btn btn-primary btn-lg" href={`/${lang}/resellers/`} data-astro-cid-lmkygsfs="">{tr.freeKey}</a>
          <a className="btn btn-glass btn-lg" href={`/${lang}/booster/`} data-astro-cid-lmkygsfs="">{tr.purchase}</a>
        </div>
        <div className="home-strip">
          <div className="home-strip-item"><span className="home-strip-val">{tr.instant}</span><span className="home-strip-lbl">{tr.keyDelivery}</span></div>
          <div className="home-strip-div" />
          <div className="home-strip-item"><span className="home-strip-val">{tr.coinsLabel}</span><span className="home-strip-lbl">BTC · ETH · LTC · SOL</span></div>
          <div className="home-strip-div" />
          <div className="home-strip-item"><span className="home-strip-val">{tr.liveApi}</span><span className="home-strip-lbl">{tr.autoVerify}</span></div>
        </div>
      </div>
    </section>
  );
}