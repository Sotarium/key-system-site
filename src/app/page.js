export default function HomePage() {
  return (
    <section className="home-wrap">
      <div className="home-hero">
        <div className="home-badge">
          <span className="home-badge-dot" />
          <span>KeySystem</span>
        </div>

        <h1 className="home-title">Pick your plan.</h1>
        <p className="home-sub">
          Claim a free key or upgrade for instant, uninterrupted access.
        </p>

        <div className="pr-hero-actions revealed" data-reveal="" data-astro-cid-lmkygsfs="">
          <a className="btn btn-primary btn-lg" href="/en/resellers/" data-astro-cid-lmkygsfs="">
            Free key
          </a>
          <a className="btn btn-glass btn-lg" href="/en/booster/" data-astro-cid-lmkygsfs="">
            Purchase
          </a>
        </div>

        <div className="home-strip">
          <div className="home-strip-item">
            <span className="home-strip-val">Instant</span>
            <span className="home-strip-lbl">Key delivery</span>
          </div>
          <div className="home-strip-div" />
          <div className="home-strip-item">
            <span className="home-strip-val">4 Coins</span>
            <span className="home-strip-lbl">BTC · ETH · LTC · SOL</span>
          </div>
          <div className="home-strip-div" />
          <div className="home-strip-item">
            <span className="home-strip-val">Live API</span>
            <span className="home-strip-lbl">Auto verification</span>
          </div>
        </div>
      </div>
    </section>
  );
}