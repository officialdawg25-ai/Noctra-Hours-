import React, { useCallback, useMemo, useRef } from 'react';
import { useReducedMotion, useScrollScene, span, easeInOut } from '../useScrollScene.js';

// SECTION 02 — THE REALITY. Picks up where the descent lands: from an aerial
// view of the business district, the camera closes in on one business and the
// visitor watches its information channels appear — each disconnected from
// the others.

const LINES = [
  'A business can have customers, products, people and real momentum — and still run on disconnected systems.',
  'Orders arrive through WhatsApp.',
  'Bookings happen over telephone calls.',
  'Customer information is stored in spreadsheets.',
  'Products are updated in different places.',
  'The team communicates through separate channels.',
  'And the owner struggles to see the complete picture.',
];

// Channel cards (centre x, y) — each lights up with its line.
const CHANNELS = [
  { id: 'web', label: 'Website enquiries', sub: 'Inbox, sometimes', x: 210, y: 140, line: 0 },
  { id: 'wa', label: 'WhatsApp orders', sub: 'Personal phone', x: 790, y: 140, line: 1 },
  { id: 'phone', label: 'Telephone bookings', sub: 'Written in a diary', x: 150, y: 330, line: 2 },
  { id: 'sheet', label: 'Spreadsheet records', sub: 'Three versions', x: 850, y: 330, line: 3 },
  { id: 'stock', label: 'Product updates', sub: 'Changed in four places', x: 230, y: 520, line: 4 },
  { id: 'team', label: 'Team messages', sub: 'Separate groups', x: 770, y: 520, line: 5 },
];
const HUB = [500, 330];

function blocks() {
  // Deterministic aerial street grid around the business.
  const out = [];
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let gx = -15; gx <= 15; gx++) {
    for (let gy = -11; gy <= 11; gy++) {
      if (gx === 0 && gy === 0) continue;
      const n = 1 + Math.floor(rnd() * 3);
      for (let k = 0; k < n; k++) {
        const w = 18 + rnd() * 26, h = 14 + rnd() * 22;
        out.push({ x: 500 + gx * 82 + (rnd() - 0.5) * 30 - w / 2, y: 330 + gy * 72 + (rnd() - 0.5) * 24 - h / 2, w, h, lit: rnd() > 0.55 });
      }
    }
  }
  return out;
}

export default function Reality() {
  const reduce = useReducedMotion();
  const mode = reduce ? 'static' : 'scroll';
  const trackRef = useRef(null);
  const stageRef = useRef(null);
  const worldRef = useRef(null);
  const lineRefs = useRef([]);
  const chanRefs = useRef([]);
  const linkRefs = useRef([]);
  const city = useMemo(blocks, []);

  const onProgress = useCallback(p => {
    const st = stageRef.current;
    if (!st) return;
    const zoom = easeInOut(span(p, 0, 0.16));
    const z = 0.4 + 0.6 * zoom;
    if (worldRef.current) worldRef.current.setAttribute('transform', `translate(500 330) scale(${z.toFixed(4)}) translate(-500 -330)`);
    st.style.setProperty('--aerial', String(1 - zoom));
    const per = 0.095;
    const at = (p - 0.14) / per;
    LINES.forEach((_, i) => {
      const el = lineRefs.current[i];
      if (!el) return;
      const on = span(at, i, i + 0.45);
      const past = i < LINES.length - 1 ? span(at, i + 1, i + 1.4) : 0;
      el.style.opacity = String(on * (1 - past * 0.72));
      el.style.transform = `translate3d(0, ${((1 - on) * 18).toFixed(1)}px, 0)`;
      el.classList.toggle('is-current', on > 0.5 && past < 0.5);
    });
    CHANNELS.forEach((c, i) => {
      const k = span(at, c.line + 0.1, c.line + 0.6);
      const el = chanRefs.current[i];
      if (el) { el.style.opacity = String(k); el.classList.toggle('is-live', at > c.line + 0.2 && at < c.line + 1.2); }
      const ln = linkRefs.current[i];
      if (ln) ln.style.opacity = String(k * 0.9);
    });
    st.style.setProperty('--picture', String(span(at, 6.2, 6.8)));
    st.style.setProperty('--takeaway', String(span(p, 0.86, 0.93)));
  }, []);

  useScrollScene(trackRef, onProgress, { enabled: mode === 'scroll', scrub: 0.5 });

  return (
    <section className="story reality" data-mode={mode} aria-labelledby="reality-title">
      <div className="story-track reality-track" ref={trackRef}>
        <div className="story-stage reality-stage" ref={stageRef}>
          <div className="reality-copy">
            <p className="story-eyebrow">The reality</p>
            <h2 id="reality-title" className="story-title">Your business is moving forward. <span>Is your infrastructure keeping up?</span></h2>
            <ol className="reality-lines">
              {LINES.map((l, i) => <li key={l} ref={el => { lineRefs.current[i] = el; }}>{l}</li>)}
            </ol>
            <p className="reality-takeaway">
              A digital presence helps people discover your business. <strong>Digital infrastructure helps your business operate.</strong>
            </p>
          </div>

          <figure className="reality-visual" aria-hidden="true">
            <svg viewBox="0 0 1000 660" preserveAspectRatio="xMidYMid meet">
              <defs>
                <radialGradient id="rl-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#8bb8ff" stopOpacity=".28" />
                  <stop offset="100%" stopColor="#8bb8ff" stopOpacity="0" />
                </radialGradient>
              </defs>
              <g ref={worldRef} transform={mode === 'static' ? undefined : 'translate(500 330) scale(.4) translate(-500 -330)'}>
                <g className="reality-city">
                  {[...Array(32)].map((_, i) => <line key={'v' + i} x1={500 + (i - 15) * 82 - 41} y1="-560" x2={500 + (i - 15) * 82 - 41} y2="1220" />)}
                  {[...Array(24)].map((_, i) => <line key={'h' + i} x1="-800" y1={330 + (i - 11.5) * 72} x2="1800" y2={330 + (i - 11.5) * 72} />)}
                  {city.map((b, i) => <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} rx="2" className={b.lit ? 'lit' : ''} />)}
                </g>
                {CHANNELS.map((c, i) => {
                  const [hx, hy] = HUB;
                  const mx = (c.x + hx) / 2, my = (c.y + hy) / 2;
                  // Each link stops short of the business: information does not arrive.
                  return (
                    <g key={c.id + 'l'} className="reality-link" ref={el => { linkRefs.current[i] = el; }} style={{ opacity: 0 }}>
                      <path d={`M${c.x} ${c.y} L${mx + (c.x - mx) * 0.1} ${my + (c.y - my) * 0.1}`} />
                      <path className="gap" d={`M${mx - (mx - hx) * 0.25} ${my - (my - hy) * 0.25} L${hx + (c.x - hx) * 0.28} ${hy + (c.y - hy) * 0.28}`} />
                      <circle className="lost" r="4" cx={mx} cy={my} />
                    </g>
                  );
                })}
                <circle cx={HUB[0]} cy={HUB[1]} r="150" fill="url(#rl-glow)" className="reality-hubglow" />
                <g className="reality-hub">
                  <rect x={HUB[0] - 92} y={HUB[1] - 50} width="184" height="100" rx="20" />
                  <text x={HUB[0]} y={HUB[1] - 8} textAnchor="middle" className="t1">Your business</text>
                  <text x={HUB[0]} y={HUB[1] + 18} textAnchor="middle" className="t2 picture">The complete picture?</text>
                </g>
                {CHANNELS.map((c, i) => (
                  <g key={c.id} className="reality-chan" ref={el => { chanRefs.current[i] = el; }} style={{ opacity: 0 }}>
                    <rect x={c.x - 96} y={c.y - 34} width="192" height="68" rx="16" />
                    <circle cx={c.x - 70} cy={c.y} r="5" className="dot" />
                    <text x={c.x - 56} y={c.y - 4} className="t1">{c.label}</text>
                    <text x={c.x - 56} y={c.y + 16} className="t2">{c.sub}</text>
                  </g>
                ))}
              </g>
            </svg>
          </figure>
        </div>
      </div>
    </section>
  );
}
