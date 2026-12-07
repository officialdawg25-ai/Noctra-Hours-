import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import CapVisual from './CapVisual.jsx';
import { useReducedMotion, useScrollScene, span, loadGsap } from './useScrollScene.js';
import './journey.css';
import './capVisual.css';

// Typical needs per industry, shown as concept demonstrations — not client work.
const INDUSTRIES = [
  { name: 'Professional services', challenge: 'Clients judge your credibility online before they ever call.', solution: 'A clear, authoritative website with services, credentials and a simple enquiry path.', visual: 'web', value: 'More qualified enquiries, less explaining.' },
  { name: 'Construction & engineering', challenge: 'Project information lives in site notes, spreadsheets and phone calls.', solution: 'A job-tracking system that keeps site, office and clients working from the same information.', visual: 'systems', value: 'Fewer surprises between site and office.' },
  { name: 'Hospitality & tourism', challenge: 'Guests want to see, compare and book without waiting for a reply.', solution: 'A booking-ready experience that works beautifully on a phone and installs like an app.', visual: 'pwa', value: 'Bookings that do not depend on office hours.' },
  { name: 'Retail & e-commerce', challenge: 'Sales stop when the shop closes or the chat goes quiet.', solution: 'An online store with catalogue, cart, checkout and order management.', visual: 'commerce', value: 'A storefront that is open all the time.' },
  { name: 'Automotive', challenge: 'Service bookings, quotes and vehicle history are scattered.', solution: 'A customer portal for bookings, quotes and service records.', visual: 'apps', value: 'Customers see where their vehicle stands.' },
  { name: 'Food & hospitality', challenge: 'Orders pile up across calls and messages at peak times.', solution: 'A mobile ordering experience, packaged for Android where it fits.', visual: 'native', value: 'Orders arrive complete and in one place.' },
  { name: 'Local & growing businesses', challenge: 'A website was launched once and never looked after.', solution: 'A considered website with ongoing care, so it stays current and secure.', visual: 'care', value: 'A presence that keeps up with the business.' },
];
const PHASES = ['Understand', 'Plan', 'Design', 'Build', 'Launch', 'Evolve'];

// Trail across a 2400 x 900 landscape: rises to a summit, then a gentle descent.
const TRAIL = 'M80,820 C260,800 330,700 460,660 S700,600 800,520 S1000,420 1120,380 S1330,250 1460,190 S1600,120 1690,110 S1830,170 1930,240 S2160,300 2330,300';
const RIDGES = [
  { d: 'M0,640 C220,560 420,600 640,470 S1020,380 1240,300 S1560,90 1700,70 S1980,180 2200,240 S2400,260 2400,260 L2400,900 L0,900Z', speed: 0.35, cls: 'r1' },
  { d: 'M0,760 C300,700 520,720 760,620 S1120,520 1380,440 S1680,300 1860,330 S2200,420 2400,380 L2400,900 L0,900Z', speed: 0.6, cls: 'r2' },
  { d: 'M0,860 C320,820 560,850 900,780 S1400,700 1700,690 S2200,720 2400,700 L2400,900 L0,900Z', speed: 0.85, cls: 'r3' },
];

export default function IndustryJourney() {
  const reduced = useReducedMotion();
  const [mode, setMode] = useState(reduced ? 'static' : 'scroll');
  const [active, setActive] = useState(0);
  const trackRef = useRef(null);
  const worldRef = useRef(null);
  const ridgeRefs = useRef([]);
  const trailRef = useRef(null);
  const doneRef = useRef(null);
  const walkerRef = useRef(null);
  const phaseRef = useRef(null);
  const geo = useRef(null);
  const activeRef = useRef(0);

  useEffect(() => { setMode(reduced ? 'static' : 'scroll'); }, [reduced]);
  useEffect(() => { if (mode === 'scroll') loadGsap().catch(() => setMode('static')); }, [mode]);

  const stations = useMemo(() => INDUSTRIES.map((_, i) => 0.06 + (i / (INDUSTRIES.length - 1)) * 0.86), []);

  const render = useCallback((p) => {
    const trail = trailRef.current;
    const world = worldRef.current;
    if (!trail || !world) return;
    if (!geo.current) {
      const len = trail.getTotalLength();
      geo.current = { len };
      if (doneRef.current) doneRef.current.style.strokeDasharray = `${len} ${len}`;
    }
    const { len } = geo.current;
    const t = span(p, 0.02, 0.98);
    const pt = trail.getPointAtLength(len * t);
    // camera follows the walker; layers drift at different speeds for depth
    const vw = world.parentElement.clientWidth;
    const scale = world.parentElement.clientHeight / 1160;
    const camX = Math.max(0, Math.min(2400 * scale - vw, pt.x * scale - vw * 0.42));
    world.style.transform = `translate3d(${(-camX).toFixed(1)}px,0,0)`;
    ridgeRefs.current.forEach((el, i) => {
      if (el) el.setAttribute('transform', `translate(${(camX / scale * (1 - RIDGES[i].speed)).toFixed(1)} 0)`);
    });
    if (doneRef.current) doneRef.current.style.strokeDashoffset = String(len * (1 - t));
    if (walkerRef.current) walkerRef.current.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
    let idx = 0;
    stations.forEach((s, i) => { if (t >= s - 0.04) idx = i; });
    if (idx !== activeRef.current) { activeRef.current = idx; setActive(idx); }
    if (phaseRef.current) phaseRef.current.textContent = PHASES[Math.min(PHASES.length - 1, Math.floor(t * PHASES.length * 0.999))];
  }, [stations]);

  useScrollScene(trackRef, render, { enabled: mode === 'scroll', scrub: 0.6 });
  useEffect(() => {
    if (mode !== 'scroll') return undefined;
    render(0);
    const onResize = () => { geo.current = null; };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [mode, render]);

  const stationPoints = useMemo(() => {
    if (typeof document === 'undefined') return [];
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', TRAIL);
    const len = path.getTotalLength ? path.getTotalLength() : 0;
    return stations.map((s) => { const q = path.getPointAtLength(len * s); return [q.x, q.y]; });
  }, [stations]);

  const ind = INDUSTRIES[active];

  if (mode === 'static') {
    return (
      <section className="journey journey-static" aria-labelledby="journey-title">
        <div className="journey-head">
          <div className="eyebrow"><span />INDUSTRIES</div>
          <h2 id="journey-title">Different industries.<br />Different digital needs<span>.</span></h2>
        </div>
        <ol className="journey-list">
          {INDUSTRIES.map((x) => (
            <li key={x.name}>
              <h3>{x.name}</h3>
              <p><b>Challenge</b>{x.challenge}</p>
              <p><b>Solution</b>{x.solution}</p>
              <p><b>Value</b>{x.value}</p>
            </li>
          ))}
        </ol>
        <p className="journey-note">Concept demonstrations of typical needs, not client work.</p>
      </section>
    );
  }

  return (
    <section className="journey" aria-labelledby="journey-title">
      <div className="journey-track" ref={trackRef}>
        <div className="journey-stage">
          <div className="journey-land" aria-hidden="true">
            <div className="journey-world" ref={worldRef}>
              <svg viewBox="0 -260 2400 1160" preserveAspectRatio="xMinYMid meet">
                <defs>
                  <linearGradient id="jr-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b0f18" /><stop offset="1" stopColor="#0e1420" /></linearGradient>
                  <linearGradient id="jr-r1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a2436" /><stop offset="1" stopColor="#0e131d" /></linearGradient>
                  <linearGradient id="jr-r2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#151d2b" /><stop offset="1" stopColor="#0c1018" /></linearGradient>
                  <linearGradient id="jr-r3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#111722" /><stop offset="1" stopColor="#0a0d13" /></linearGradient>
                </defs>
                <rect y="-260" width="2400" height="1160" fill="url(#jr-sky)" />
                {RIDGES.map((r, i) => (
                  <g key={r.cls} ref={(el) => { ridgeRefs.current[i] = el; }}>
                    <path d={r.d} fill={`url(#jr-${r.cls})`} className={'jr-ridge jr-' + r.cls} />
                  </g>
                ))}
                {/* contour lines on the near slope */}
                {[0, 1, 2, 3, 4].map((k) => <path key={k} className="jr-contour" d={TRAIL} transform={`translate(0 ${40 + k * 34})`} />)}
                <path className="jr-trail" d={TRAIL} ref={trailRef} />
                <path className="jr-trail-done" d={TRAIL} ref={doneRef} />
                {stationPoints.map(([x, y], i) => (
                  <g key={i} className={'jr-station' + (i <= active ? ' is-on' : '')} transform={`translate(${x} ${y})`}>
                    <circle r="9" /><line y1="-14" y2="-70" /><text y="-82" textAnchor="middle">{String(i + 1).padStart(2, '0')}</text>
                  </g>
                ))}
                <g className="jr-summit" transform="translate(1690 110)"><text y="-24" textAnchor="middle">Launch</text></g>
                <g ref={walkerRef} className="jr-walker"><circle r="22" className="halo" /><circle r="8" /></g>
              </svg>
            </div>
          </div>

          <div className="journey-head">
            <div className="eyebrow"><span />INDUSTRIES</div>
            <h2 id="journey-title">Different industries.<br />Different digital needs<span>.</span></h2>
            <div className="journey-phase"><span>Phase</span><b ref={phaseRef}>Understand</b></div>
          </div>

          <article className="journey-card" key={ind.name} aria-live="polite">
            <div className="journey-card-top">
              <span className="journey-count">{String(active + 1).padStart(2, '0')} / {String(INDUSTRIES.length).padStart(2, '0')}</span>
              <h3>{ind.name}</h3>
            </div>
            <dl>
              <div><dt>Challenge</dt><dd>{ind.challenge}</dd></div>
              <div><dt>Digital solution</dt><dd>{ind.solution}</dd></div>
              <div><dt>Value</dt><dd>{ind.value}</dd></div>
            </dl>
            <figure>
              <CapVisual kind={ind.visual} />
              <figcaption>Concept demonstration — not client work</figcaption>
            </figure>
          </article>
        </div>
      </div>
    </section>
  );
}
