import React, { useEffect, useRef, useState } from 'react';

// SECTION 03 — THE OPPORTUNITY. One customer enquiry, shown twice: as it
// travels through a disconnected business, and through a connected one.

const STEPS = [
  { t: 'Customer discovers the business', before: 'Hears about you by word of mouth, or finds an old social post.', after: 'Finds a clear website that explains what you do and who you help.' },
  { t: 'Submits an enquiry', before: 'Sends a message to whichever number they could find.', after: 'Completes a short, structured enquiry with the details you need.' },
  { t: 'Information enters the right system', before: 'Someone copies it into a notebook or spreadsheet — when they have time.', after: 'The enquiry is saved once, in the system where your team works.' },
  { t: 'The team receives the request', before: 'It is forwarded to whoever might be responsible.', after: 'The right person is notified, with everything in front of them.' },
  { t: 'Progress is tracked', before: 'Status lives in people\'s heads and message threads.', after: 'Everyone can see where the request stands and what happens next.' },
  { t: 'The customer receives an update', before: 'The customer follows up to ask what is happening.', after: 'The customer is kept informed at each agreed step.' },
];

export default function Opportunity() {
  const [state, setState] = useState('before');
  const [played, setPlayed] = useState(false);
  const ref = useRef(null);

  // Start the "travel" animation the first time the section is seen.
  useEffect(() => {
    const el = ref.current;
    if (!el || played) return undefined;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setPlayed(true); io.disconnect(); } }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, [played]);

  const after = state === 'after';
  return (
    <section className="story opportunity" ref={ref} aria-labelledby="opp-title">
      <div className="story-inner">
        <div className="opp-head">
          <div>
            <p className="story-eyebrow">The opportunity</p>
            <h2 id="opp-title" className="story-title">The answer isn't always <span>another tool.</span></h2>
          </div>
          <p className="story-lead">Technology should be introduced with a purpose. Before choosing a platform, application or integration, we examine how your business operates, where friction exists and what should improve.</p>
        </div>

        <div className="opp-switch" role="group" aria-label="Compare the same enquiry">
          <button type="button" aria-pressed={!after} className={!after ? 'on' : ''} onClick={() => setState('before')}>Disconnected operations</button>
          <button type="button" aria-pressed={after} className={after ? 'on' : ''} onClick={() => setState('after')}>A connected environment</button>
          <i aria-hidden="true" style={{ transform: after ? 'translateX(100%)' : 'none' }} />
        </div>

        <ol className={'opp-flow' + (after ? ' is-after' : ' is-before') + (played ? ' is-played' : '')} aria-live="polite">
          {STEPS.map((s, i) => (
            <li key={s.t} style={{ '--i': i }}>
              <span className="opp-node" aria-hidden="true"><b /></span>
              <h3>{s.t}</h3>
              <p>{after ? s.after : s.before}</p>
            </li>
          ))}
          <span className="opp-packet" aria-hidden="true" />
        </ol>

        <div className="opp-foot">
          <p><strong>The correct solution depends on the actual business requirement.</strong> This is one illustrative enquiry — your workflow, tools and priorities will differ, and so will the solution.</p>
          <a className="text-link" href="#connected">See how the pieces fit together</a>
        </div>
      </div>
    </section>
  );
}
