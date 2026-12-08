import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../useScrollScene.js';

// SECTION 05 — CONNECTED INFRASTRUCTURE. An explorable architecture: select a
// component to see its responsibility, the information it handles, what it
// connects to and the outcome it supports — or follow one online order
// through the whole environment.

const NODES = {
  website: { x: 17, y: 26, title: 'Website', short: 'Customer discovery', role: 'Explains the business and helps the right customers find it and take the next step.', info: 'Service and product information, enquiries, search visibility, analytics.', outcome: 'More of the right people understand what you offer and get in touch.' },
  ecommerce: { x: 17, y: 72, title: 'E-commerce', short: 'Online transactions', role: 'Lets customers browse, choose and pay without back-and-forth.', info: 'Products, prices, carts, orders, payment results.', outcome: 'Sales can happen at any hour, with orders arriving complete.' },
  integrations: { x: 50, y: 13, title: 'Integrations', short: 'Platforms talking', role: 'Moves information between your platforms and third-party services.', info: 'Payment confirmations, messages, customer records, accounting entries.', outcome: 'Information is entered once and arrives where it is needed.' },
  systems: { x: 50, y: 50, title: 'Digital systems', short: 'Business operations', role: 'The operational core: where the business records, manages and sees its work.', info: 'Customers, orders, bookings, jobs, stock, staff, reports.', outcome: 'One reliable view of the business instead of scattered records.' },
  automation: { x: 50, y: 87, title: 'Automation', short: 'Repetitive workflows', role: 'Carries out repeatable steps when something happens — reliably, every time.', info: 'Events and rules: new order, form submitted, status changed.', outcome: 'Less manual follow-up; fewer things fall through the cracks.' },
  apps: { x: 83, y: 26, title: 'Applications', short: 'Customer & staff interactions', role: 'Gives customers and staff tools to do things — sign in, request, manage, update.', info: 'Accounts, roles, tasks, statuses, personal history.', outcome: 'People complete work themselves, on the devices they use.' },
  care: { x: 83, y: 87, title: 'Ongoing care', short: 'Reliability & evolution', role: 'Keeps the whole environment maintained, secure, monitored and improving.', info: 'Updates, backups, monitoring alerts, support requests, improvements.', outcome: 'What you rely on stays reliable — and evolves with the business.' },
};

const EDGES = [
  ['website', 'ecommerce'], ['website', 'systems'], ['ecommerce', 'systems'], ['ecommerce', 'integrations'],
  ['integrations', 'systems'], ['systems', 'automation'], ['automation', 'apps'], ['apps', 'systems'], ['integrations', 'automation'],
];
const ekey = (a, b) => [a, b].sort().join('|');
const connectsTo = id => EDGES.filter(e => e.includes(id)).map(e => (e[0] === id ? e[1] : e[0]));

const ORDER = [
  { node: 'website', edges: [], text: 'A customer searches for a product and lands on your website.' },
  { node: 'ecommerce', edges: [['website', 'ecommerce']], text: 'They add it to the cart and check out in the online store.' },
  { node: 'integrations', edges: [['ecommerce', 'integrations']], text: 'A payment gateway processes the payment; the result comes back through an integration.' },
  { node: 'systems', edges: [['integrations', 'systems'], ['ecommerce', 'systems']], text: 'The order is recorded with the customer\'s details, and stock is adjusted.' },
  { node: 'automation', edges: [['systems', 'automation']], text: 'An automation sends the customer a confirmation and notifies the team.' },
  { node: 'apps', edges: [['automation', 'apps'], ['apps', 'systems']], text: 'Staff see the fulfilment task in their app and update its status — the customer is kept informed.' },
  { node: 'care', edges: [], text: 'Behind all of it, ongoing care keeps every part updated, backed up and monitored.' },
];

export default function ConnectedInfrastructure() {
  const reduce = useReducedMotion();
  const [mode, setMode] = useState('explore');
  const [sel, setSel] = useState('systems');
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timer = useRef(0);

  useEffect(() => {
    if (!playing) return undefined;
    timer.current = window.setTimeout(() => {
      if (step >= ORDER.length - 1) setPlaying(false);
      else setStep(s => s + 1);
    }, 3200);
    return () => window.clearTimeout(timer.current);
  }, [playing, step]);

  const order = mode === 'order';
  const active = order ? ORDER[step].node : sel;
  const activeEdges = new Set(order
    ? ORDER.slice(0, step + 1).flatMap(s => s.edges.map(([a, b]) => ekey(a, b)))
    : connectsTo(sel).map(o => ekey(sel, o)));
  const visited = new Set(order ? ORDER.slice(0, step + 1).map(s => s.node) : []);
  const n = NODES[active];

  const startOrder = () => { setMode('order'); setStep(0); setPlaying(!reduce); };

  return (
    <section className="story connected" id="connected" aria-labelledby="connected-title">
      <div className="story-inner">
        <div className="opp-head">
          <div>
            <p className="story-eyebrow">Connected infrastructure</p>
            <h2 id="connected-title" className="story-title">The real value is in how <span>everything works together.</span></h2>
          </div>
          <p className="story-lead">Each capability does a job on its own. Connected, they become an environment the business can run on. Select a component, or follow a single online order through it.</p>
        </div>

        <div className="ci-tabs" role="group" aria-label="View">
          <button type="button" aria-pressed={!order} className={!order ? 'on' : ''} onClick={() => { setMode('explore'); setPlaying(false); }}>Explore the components</button>
          <button type="button" aria-pressed={order} className={order ? 'on' : ''} onClick={startOrder}>Follow an online order</button>
        </div>

        <div className="ci-layout">
          <div className={'ci-map' + (order ? ' is-order' : '')}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <rect className="ci-ring" x="2" y="3" width="96" height="94" rx="4" />
              {EDGES.map(([a, b]) => {
                const A = NODES[a], B = NODES[b];
                const on = activeEdges.has(ekey(a, b));
                return <line key={a + b} x1={A.x} y1={A.y} x2={B.x} y2={B.y} className={on ? 'on' : ''} />;
              })}
            </svg>
            <span className={'ci-ring-label' + (active === 'care' ? ' on' : '')}>Ongoing care surrounds the environment</span>
            {Object.entries(NODES).map(([id, d]) => (
              <button
                key={id}
                type="button"
                className={'ci-node' + (active === id ? ' is-active' : '') + (visited.has(id) ? ' is-visited' : '')}
                style={{ left: d.x + '%', top: d.y + '%' }}
                aria-pressed={active === id}
                onClick={() => { setMode('explore'); setPlaying(false); setSel(id); }}
              >
                <strong>{d.title}</strong>
                <small>{d.short}</small>
              </button>
            ))}
          </div>

          <div className="ci-panel" aria-live="polite">
            {order ? (
              <>
                <p className="ci-step">Step {step + 1} of {ORDER.length} · {n.title}</p>
                <p className="ci-order-text">{ORDER[step].text}</p>
                <div className="ci-controls">
                  <button type="button" className="round-btn" onClick={() => { setPlaying(false); setStep(s => Math.max(0, s - 1)); }} disabled={step === 0} aria-label="Previous step"><i className="chev chev-left" /></button>
                  <button type="button" className="round-btn" onClick={() => { setPlaying(false); setStep(s => Math.min(ORDER.length - 1, s + 1)); }} disabled={step === ORDER.length - 1} aria-label="Next step"><i className="chev" /></button>
                  <button type="button" className="text-link as-button" onClick={() => { if (step === ORDER.length - 1) setStep(0); setPlaying(p => !p); }}>
                    {playing ? 'Pause' : step === ORDER.length - 1 ? 'Replay' : 'Play'}
                  </button>
                </div>
                <div className="ci-progress" aria-hidden="true"><i style={{ width: ((step + 1) / ORDER.length) * 100 + '%' }} /></div>
              </>
            ) : (
              <>
                <h3>{n.title}</h3>
                <dl>
                  <div><dt>Responsibility</dt><dd>{n.role}</dd></div>
                  <div><dt>Information it handles</dt><dd>{n.info}</dd></div>
                  <div><dt>Connects to</dt><dd>{active === 'care' ? 'Every component' : connectsTo(active).map(o => NODES[o].title).join(', ')}</dd></div>
                  <div><dt>Business outcome</dt><dd>{n.outcome}</dd></div>
                </dl>
              </>
            )}
            <p className="ci-note">Not every business needs every component. The diagram shows how they relate — the right combination depends on the business.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
