import React, { useEffect, useRef, useState } from 'react';

// SECTION 07 — THE DIGITAL DEVELOPMENT PROCESS. A continuous line through
// seven stages; selecting a stage reveals what happens, the decisions made and
// what the customer can expect. No timelines or outcomes are promised.

export const STAGES = [
  { t: 'Discovery', s: 'Understand the business, users, goals, challenges and requirements.',
    happens: 'Conversations about how the business works today, who the users are and what needs to change. Existing tools, content and constraints are reviewed.',
    decides: 'What problem is being solved, for whom, and what success looks like.',
    expect: 'Questions — many of them about your business rather than technology. A shared understanding written down.' },
  { t: 'Strategy & architecture', s: 'Define the solution, architecture, integrations, scope and delivery approach.',
    happens: 'The right type of solution is chosen, the technical architecture and integrations are planned, and the scope is defined.',
    decides: 'What will be built, which technologies and services it relies on, and what is deliberately left out.',
    expect: 'A written proposal: scope, deliverables, milestones, once-off and recurring costs.' },
  { t: 'Experience & interface design', s: 'Design the user journeys, information architecture, interfaces and interactions.',
    happens: 'User journeys and page or screen structures are mapped, then designed as interfaces you can review.',
    decides: 'How people move through the solution, what they see and how it feels to use.',
    expect: 'Designs to review and comment on before development begins.' },
  { t: 'Engineering', s: 'Develop the actual website, application, system or integration.',
    happens: 'The solution is developed, connected to its data and services, and reviewed against the agreed scope.',
    decides: 'Implementation details within the agreed architecture; any scope change is discussed, not assumed.',
    expect: 'Progress updates and working previews at agreed points.' },
  { t: 'Quality assurance', s: 'Test functionality, usability, responsiveness, performance, accessibility and relevant security.',
    happens: 'Features are tested on real devices and browsers; forms, payments and integrations are checked end to end.',
    decides: 'Whether the solution is ready to release, and what must be fixed first.',
    expect: 'A chance to test it yourself before it goes live.' },
  { t: 'Deployment & handover', s: 'Configure production, deploy, verify operation and provide agreed handover documentation.',
    happens: 'The production environment is configured, the solution is deployed and its operation is verified live.',
    decides: 'Launch timing, access and who manages what afterwards.',
    expect: 'A live solution, the agreed documentation and an explanation of how to request help.' },
  { t: 'Evolution & care', s: 'Maintain, monitor and improve the product under the agreed service arrangement.',
    happens: 'Updates, monitoring, support and improvements continue under the agreed arrangement.',
    decides: 'What to improve next, based on how the solution is actually used.',
    expect: 'A reliable product that keeps pace with the business.' },
];

export default function ProcessJourney() {
  const [active, setActive] = useState(0);
  const [seen, setSeen] = useState(false);
  const ref = useRef(null);
  const st = STAGES[active];

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section className="story process-journey" ref={ref} aria-labelledby="process-title">
      <div className="story-inner">
        <div className="opp-head">
          <div>
            <p className="story-eyebrow">Our process</p>
            <h2 id="process-title" className="story-title">Good infrastructure is engineered, <span>not improvised.</span></h2>
          </div>
          <p className="story-lead">Every engagement moves through the same deliberate stages. Select a stage to see what happens, what gets decided and what you can expect.</p>
        </div>

        <div className={'pj-line' + (seen ? ' is-seen' : '')} style={{ '--progress': active / (STAGES.length - 1) }}>
          <i className="pj-fill" aria-hidden="true" />
          <ol>
            {STAGES.map((x, i) => (
              <li key={x.t}>
                <button type="button" aria-pressed={i === active} className={(i === active ? 'on ' : '') + (i < active ? 'done' : '')} onClick={() => setActive(i)} style={{ '--i': i }}>
                  <span className="pj-dot" aria-hidden="true" />
                  <span className="pj-name">{x.t}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>

        <div className="pj-detail" aria-live="polite" key={active}>
          <div className="pj-detail-head">
            <h3>{st.t}</h3>
            <p>{st.s}</p>
          </div>
          <dl>
            <div><dt>What happens</dt><dd>{st.happens}</dd></div>
            <div><dt>Decisions made</dt><dd>{st.decides}</dd></div>
            <div><dt>What you can expect</dt><dd>{st.expect}</dd></div>
          </dl>
          <div className="pj-nav">
            <button type="button" className="round-btn" onClick={() => setActive(a => Math.max(0, a - 1))} disabled={active === 0} aria-label="Previous stage"><i className="chev chev-left" /></button>
            <button type="button" className="round-btn" onClick={() => setActive(a => Math.min(STAGES.length - 1, a + 1))} disabled={active === STAGES.length - 1} aria-label="Next stage"><i className="chev" /></button>
          </div>
        </div>
      </div>
    </section>
  );
}
