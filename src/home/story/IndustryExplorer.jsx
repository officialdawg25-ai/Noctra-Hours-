import React, { useRef, useState } from 'react';
import { INDUSTRIES } from './industries.js';

// SECTION 06 — INDUSTRIES. Choosing an industry swaps the accompanying
// infrastructure diagram and explanation. Keyboard: arrow keys move between tabs.

export default function IndustryExplorer({ headingLevel = 2 }) {
  const [active, setActive] = useState(0);
  const tabRefs = useRef([]);
  const ind = INDUSTRIES[active];
  const H = headingLevel === 1 ? 'h1' : 'h2';

  const onKey = e => {
    const k = e.key;
    let next = null;
    if (k === 'ArrowDown' || k === 'ArrowRight') next = (active + 1) % INDUSTRIES.length;
    if (k === 'ArrowUp' || k === 'ArrowLeft') next = (active - 1 + INDUSTRIES.length) % INDUSTRIES.length;
    if (k === 'Home') next = 0;
    if (k === 'End') next = INDUSTRIES.length - 1;
    if (next === null) return;
    e.preventDefault();
    setActive(next);
    tabRefs.current[next] && tabRefs.current[next].focus();
  };

  return (
    <section className="story industries" id="industries" aria-labelledby="industries-title">
      <div className="story-inner">
        <div className="opp-head">
          <div>
            <p className="story-eyebrow">Industries</p>
            <H id="industries-title" className="story-title">Different businesses. <span>Different infrastructure requirements.</span></H>
          </div>
          <p className="story-lead">The same capability serves a restaurant and a clinic very differently. Choose an industry to see the challenges it commonly faces and the infrastructure that can address them.</p>
        </div>

        <div className="ind-layout">
          <div className="ind-tabs" role="tablist" aria-label="Industries" aria-orientation="vertical" onKeyDown={onKey}>
            {INDUSTRIES.map((x, i) => (
              <button
                key={x.id}
                ref={el => { tabRefs.current[i] = el; }}
                role="tab"
                id={'ind-tab-' + x.id}
                aria-selected={i === active}
                aria-controls="ind-panel"
                tabIndex={i === active ? 0 : -1}
                className={i === active ? 'on' : ''}
                onClick={() => setActive(i)}
                type="button"
              >
                {x.name}
              </button>
            ))}
          </div>

          <div className="ind-panel" role="tabpanel" id="ind-panel" aria-labelledby={'ind-tab-' + ind.id} key={ind.id}>
            <div className="ind-stack" aria-label="Possible digital infrastructure">
              <span className="ind-stack-label">Possible digital infrastructure</span>
              <ol>
                {ind.stack.map((s, i) => <li key={s} style={{ '--i': i }}><span>{s}</span></li>)}
              </ol>
            </div>
            <dl className="ind-facts">
              <div><dt>Common challenge</dt><dd>{ind.challenge}</dd></div>
              <div><dt>Customer expectations</dt><dd>{ind.expectations}</dd></div>
              <div><dt>Possible integrations</dt><dd>{ind.integrations}</dd></div>
              <div><dt>Expected benefits</dt><dd>{ind.benefits}</dd></div>
            </dl>
            <p className="ind-note">Illustrative example — not a client case study. Every business is assessed on its own requirements.</p>
            <a className="text-link" href={'/contact?industry=' + encodeURIComponent(ind.name)}>Discuss a {ind.name.toLowerCase()} project</a>
          </div>
        </div>
      </div>
    </section>
  );
}
