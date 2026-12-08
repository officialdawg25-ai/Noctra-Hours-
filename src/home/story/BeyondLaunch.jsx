import React from 'react';

// SECTION 10 — BEYOND LAUNCH. The lifecycle after go-live, what ongoing care
// means, and how the costs are structured. Only the published care starting
// price is stated.

const NEEDS = ['Content updates', 'New functionality', 'Performance improvements', 'Security maintenance', 'Infrastructure adjustments', 'Additional integrations', 'Operational improvements', 'Technical support'];

const COSTS = [
  ['Project development', 'Once-off, per project', 'Quoted on scope. Website projects may start from R3,500.'],
  ['Ongoing care', 'Monthly', 'Care plans may start from R250 per month, depending on what is maintained and the support required.'],
  ['Hosting & infrastructure', 'Recurring', 'Depends on the provider, traffic and services used. Listed separately in your proposal.'],
  ['Domain registration', 'Annual', 'Charged by the domain registrar.'],
  ['Third-party subscriptions', 'As billed by the provider', 'For example payment processing fees, email services or software licences.'],
];

export default function BeyondLaunch() {
  return (
    <section className="story beyond" aria-labelledby="beyond-title">
      <div className="story-inner">
        <div className="opp-head">
          <div>
            <p className="story-eyebrow">Beyond launch</p>
            <h2 id="beyond-title" className="story-title">Launch is a milestone. <span>Not the finish line.</span></h2>
          </div>
          <p className="story-lead">A digital product starts learning the day people use it. After deployment, businesses change, software ages and new opportunities appear — so the product needs to keep pace.</p>
        </div>

        <div className="bl-layout">
          <figure className="bl-cycle" aria-hidden="true">
            <svg viewBox="0 0 320 320">
              <circle cx="160" cy="160" r="118" className="bl-orbit" />
              <circle cx="160" cy="160" r="118" className="bl-orbit-run" />
              {['Launch', 'Use', 'Learn', 'Improve'].map((t, i) => {
                const a = -Math.PI / 2 + (i * Math.PI) / 2;
                const x = 160 + Math.cos(a) * 118, y = 160 + Math.sin(a) * 118;
                return (
                  <g key={t}>
                    <circle cx={x} cy={y} r="7" className="bl-dot" />
                    <text x={x + (i === 1 ? 16 : i === 3 ? -16 : 0)} y={y + (i === 0 ? -18 : i === 2 ? 28 : 4)} textAnchor={i === 1 ? 'start' : i === 3 ? 'end' : 'middle'}>{t}</text>
                  </g>
                );
              })}
              <text x="160" y="156" textAnchor="middle" className="bl-centre">Your product</text>
              <text x="160" y="176" textAnchor="middle" className="bl-centre-sub">keeps evolving</text>
            </svg>
          </figure>
          <div>
            <h3 className="bl-h3">After deployment, a business may need</h3>
            <ul className="bl-needs">{NEEDS.map(n => <li key={n}>{n}</li>)}</ul>
            <p className="bl-care">That is what <strong>ongoing care</strong> is for: an agreed monthly arrangement that defines what is maintained, how support is requested and how improvements are planned — so nothing depends on goodwill or memory.</p>
          </div>
        </div>

        <div className="bl-costs">
          <h3>How the costs are structured</h3>
          <div className="bl-table" role="table" aria-label="Cost structure">
            <div role="row" className="bl-row bl-th"><span role="columnheader">Cost</span><span role="columnheader">When</span><span role="columnheader">How it is priced</span></div>
            {COSTS.map(([a, b, c]) => (
              <div role="row" className="bl-row" key={a}><span role="cell">{a}</span><span role="cell">{b}</span><span role="cell">{c}</span></div>
            ))}
          </div>
          <p className="bl-fine">Starting prices are indicative, not binding offers. Every proposal separates once-off development fees from recurring costs, so you know what you are paying for and when.</p>
          <a className="button" href="/contact?service=Ongoing%20care">Discuss ongoing care <span aria-hidden="true" /></a>
        </div>
      </div>
    </section>
  );
}
