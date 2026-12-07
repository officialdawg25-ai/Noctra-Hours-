import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion, useScrollScene, span, easeInOut, loadGsap } from './useScrollScene.js';
import './problem.css';

const STAGES = [
  { tag: 'Stage 1 — The problem', title: 'Most businesses run on disconnected tools.', body: 'Orders arrive in chats, bookings by phone, records live in spreadsheets and on paper. Information is re-typed, things slip through, and nobody has the full picture.' },
  { tag: 'Stage 2 — The opportunity', title: 'Find where the friction is.', body: 'Before any technology is chosen, we look for where time is lost, where customers wait, and where errors creep in.' },
  { tag: 'Stage 3 — The architecture', title: 'Plan the right infrastructure.', body: 'Each problem gets the right kind of solution, and every part is planned to work together around one source of truth.' },
  { tag: 'Stage 4 — The engineering', title: 'Design, build, integrate, test.', body: 'Interfaces are designed, systems are developed and connected, and everything is tested before it reaches your customers.' },
  { tag: 'Stage 5 — The outcome', title: 'A connected digital environment.', body: 'The business runs on infrastructure that supports how it operates today, with room to grow tomorrow.' },
];

// Each fragment of a disconnected business becomes one layer of its infrastructure.
// from: scattered position; to: structured position (viewBox 1000 x 640).
const NODES = [
  { from: [150, 120], to: [500, 92], problem: 'Phone bookings', layer: 'Website', role: 'How customers find you and understand what you do.' },
  { from: [820, 150], to: [842, 262], problem: 'Chat orders', layer: 'E-commerce', role: 'How customers buy from you, at any hour.' },
  { from: [610, 540], to: [712, 520], problem: 'Spreadsheets', layer: 'Digital system', role: 'How your team runs operations from one place.' },
  { from: [120, 470], to: [288, 520], problem: 'Paper forms', layer: 'Application', role: 'How customers and staff work with you through accounts and portals.' },
  { from: [420, 300], to: [158, 262], problem: 'Ad-hoc fixes', layer: 'Ongoing care', role: 'How everything stays secure, current and reliable.' },
];
const HUB = [500, 330];
const FRICTION = [
  { at: [300, 215], label: 'Information re-typed' },
  { at: [720, 360], label: 'Orders missed' },
  { at: [330, 520], label: 'No single view' },
];
const lerp = (a, b, t) => a + (b - a) * t;

export default function ProblemToSolution() {
  const reduced = useReducedMotion();
  const [mode, setMode] = useState(reduced ? 'static' : 'scroll');
  const trackRef = useRef(null);
  const rootRef = useRef(null);
  const copyRefs = useRef([]);
  const nodeRefs = useRef([]);
  const linkRefs = useRef([]);
  const brokenRefs = useRef([]);
  const frictionRefs = useRef([]);
  const hubRef = useRef(null);
  const gridRef = useRef(null);
  const panelRefs = useRef([]);
  const barRef = useRef(null);
  const lastP = useRef(0);

  useEffect(() => { setMode(reduced ? 'static' : 'scroll'); }, [reduced]);
  useEffect(() => { if (mode === 'scroll') loadGsap().catch(() => setMode('static')); }, [mode]);

  const render = useCallback((p) => {
    lastP.current = p;
    const stage = Math.min(STAGES.length - 1, Math.floor(p * STAGES.length * 0.999));
    copyRefs.current.forEach((el, i) => {
      if (!el) return;
      const on = mode === 'static' ? true : i === stage;
      el.classList.toggle('is-active', on);
      el.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    if (barRef.current) barRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
    if (rootRef.current) rootRef.current.dataset.stage = String(stage + 1);

    const friction = span(p, 0.2, 0.3) * (1 - span(p, 0.4, 0.46));
    const morph = easeInOut(span(p, 0.4, 0.56));
    const grid = span(p, 0.38, 0.5) * (1 - span(p, 0.85, 0.95) * 0.6);
    const built = span(p, 0.6, 0.74);
    const outcome = span(p, 0.8, 0.9);
    const shake = 1 - morph;

    NODES.forEach((n, i) => {
      const g = nodeRefs.current[i];
      if (!g) return;
      const t = performance.now() / 1000;
      const jx = Math.sin(t * 0.7 + i * 1.9) * 6 * shake;
      const jy = Math.cos(t * 0.6 + i * 2.3) * 5 * shake;
      const x = lerp(n.from[0], n.to[0], morph) + jx;
      const y = lerp(n.from[1], n.to[1], morph) + jy;
      g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      g.style.setProperty('--morph', morph.toFixed(3));
      g.style.setProperty('--built', built.toFixed(3));
      g.style.setProperty('--outcome', outcome.toFixed(3));
      const link = linkRefs.current[i];
      if (link) {
        link.setAttribute('d', `M${HUB[0]},${HUB[1]} L${x.toFixed(1)},${y.toFixed(1)}`);
        link.style.opacity = (morph * 0.9).toFixed(3);
        link.style.strokeDasharray = built > 0.02 ? 'none' : '5 7';
        link.style.setProperty('--built', built.toFixed(3));
      }
    });
    brokenRefs.current.forEach((el) => { if (el) el.style.opacity = (0.75 * (1 - morph)).toFixed(3); });
    frictionRefs.current.forEach((el) => { if (el) el.style.opacity = friction.toFixed(3); });
    if (hubRef.current) {
      hubRef.current.style.opacity = morph.toFixed(3);
      hubRef.current.style.setProperty('--built', built.toFixed(3));
      hubRef.current.style.setProperty('--outcome', outcome.toFixed(3));
    }
    if (gridRef.current) gridRef.current.style.opacity = (grid * 0.9).toFixed(3);
    panelRefs.current.forEach((el, i) => {
      if (!el) return;
      const t = span(built, i * 0.2, i * 0.2 + 0.5);
      el.style.opacity = (t * (1 - outcome * 0.35)).toFixed(3);
      el.style.transform = `translateY(${((1 - t) * 14).toFixed(1)}px)`;
    });
    if (rootRef.current) rootRef.current.style.setProperty('--outcome', outcome.toFixed(3));
  }, [mode]);

  useScrollScene(trackRef, render, { enabled: mode === 'scroll', scrub: 0.5 });
  useEffect(() => { render(mode === 'static' ? 1 : 0); }, [mode, render]);

  // keep the scattered fragments gently restless while stage 1–2 is on screen
  useEffect(() => {
    if (mode !== 'scroll') return undefined;
    let raf = 0;
    let visible = false;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    if (rootRef.current) io.observe(rootRef.current);
    const loop = () => {
      const st = rootRef.current && rootRef.current.dataset.stage;
      if (visible && (st === '1' || st === '2')) {
        render(lastP.current);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [mode, render]);

  return (
    <section className="problem" data-mode={mode} ref={rootRef} aria-labelledby="problem-title">
      <div className="problem-track" ref={trackRef}>
        <div className="problem-stage">
          <div className="problem-copy">
            <div className="eyebrow"><span />FROM BUSINESS PROBLEM TO DIGITAL SOLUTION</div>
            <h2 id="problem-title" className="visually-hidden">From business problem to digital solution</h2>
            <ol className="problem-steps">
              {STAGES.map((s, i) => (
                <li key={s.tag} ref={(el) => { copyRefs.current[i] = el; }} className="problem-step">
                  <span className="problem-tag">{s.tag}</span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </li>
              ))}
            </ol>
            <div className="problem-progress" aria-hidden="true"><i ref={barRef} /></div>
          </div>

          <div className="problem-visual">
            <svg viewBox="0 0 1000 640" role="img" aria-label="Disconnected business tools becoming one connected digital environment">
              <defs>
                <pattern id="pg" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="rgba(139,184,255,.16)" strokeWidth="1" /></pattern>
                <radialGradient id="pglow"><stop offset="0" stopColor="rgba(139,184,255,.45)" /><stop offset="1" stopColor="rgba(139,184,255,0)" /></radialGradient>
              </defs>
              <rect ref={gridRef} className="pv-grid" x="0" y="0" width="1000" height="640" fill="url(#pg)" />
              <circle className="pv-glow" cx={HUB[0]} cy={HUB[1]} r="300" fill="url(#pglow)" />
              {/* broken, ad-hoc connections between fragments */}
              {[[0, 4], [4, 1], [3, 2], [4, 3]].map(([a, b], i) => {
                const A = NODES[a].from; const B = NODES[b].from;
                const mx = (A[0] + B[0]) / 2; const my = (A[1] + B[1]) / 2;
                return (
                  <g key={i} ref={(el) => { brokenRefs.current[i] = el; }} className="pv-broken">
                    <path d={`M${A[0]},${A[1]} L${lerp(A[0], mx, 0.82)},${lerp(A[1], my, 0.82)}`} />
                    <path d={`M${B[0]},${B[1]} L${lerp(B[0], mx, 0.82)},${lerp(B[1], my, 0.82)}`} />
                  </g>
                );
              })}
              {NODES.map((n, i) => <path key={n.layer} ref={(el) => { linkRefs.current[i] = el; }} className="pv-link" id={'pv-link-' + i} />)}
              {/* data moving through the finished infrastructure */}
              {NODES.map((n, i) => (
                <circle key={'pulse' + n.layer} className="pv-pulse" r="4">
                  <animateMotion dur={`${2.4 + i * 0.35}s`} repeatCount="indefinite" keyPoints={i % 2 ? '0;1' : '1;0'} keyTimes="0;1" calcMode="linear">
                    <mpath href={'#pv-link-' + i} />
                  </animateMotion>
                </circle>
              ))}
              <g ref={hubRef} className="pv-hub" transform={`translate(${HUB[0]} ${HUB[1]})`}>
                <circle r="62" className="pv-hub-ring" />
                <circle r="48" className="pv-hub-core" />
                <text y="-4" textAnchor="middle" className="pv-hub-t">Your</text>
                <text y="16" textAnchor="middle" className="pv-hub-t">business</text>
              </g>
              {FRICTION.map((f, i) => (
                <g key={f.label} ref={(el) => { frictionRefs.current[i] = el; }} className="pv-friction" transform={`translate(${f.at[0]} ${f.at[1]})`}>
                  <circle r="16" /><circle r="30" className="pv-friction-ring" />
                  <text x="40" y="5">{f.label}</text>
                </g>
              ))}
              {NODES.map((n, i) => (
                <g key={n.layer} ref={(el) => { nodeRefs.current[i] = el; }} className="pv-node" transform={`translate(${n.from[0]} ${n.from[1]})`}>
                  <rect x="-92" y="-30" width="184" height="60" rx="30" className="pv-node-box" />
                  <text y="7" textAnchor="middle" className="pv-node-problem">{n.problem}</text>
                  <text y="7" textAnchor="middle" className="pv-node-layer">{n.layer}</text>
                  <g className="pv-panel" ref={(el) => { panelRefs.current[i] = el; }}>
                    <rect x="-60" y="40" width="120" height="58" rx="8" />
                    <rect x="-48" y="52" width="52" height="6" rx="3" className="pv-ink" />
                    <rect x="-48" y="64" width="90" height="4" rx="2" className="pv-dim" />
                    <rect x="-48" y="73" width="66" height="4" rx="2" className="pv-dim" />
                    <rect x="14" y="82" width="34" height="9" rx="4.5" className="pv-blue" />
                  </g>
                </g>
              ))}
            </svg>
          </div>
        </div>
      </div>

      <div className="problem-outcome">
        <ul className="problem-layers">
          {NODES.map((n) => <li key={n.layer}><strong>{n.layer}</strong><span>{n.role}</span></li>)}
        </ul>
        <p className="problem-message">Technology is not about adding more tools. It is about building the right infrastructure for the way a business needs to operate<span>.</span></p>
        <div className="problem-actions">
          <a className="button" href="/contact">Find the right solution <span>↗</span></a>
          <a className="text-link" href="/services">Compare our services</a>
        </div>
      </div>
    </section>
  );
}
