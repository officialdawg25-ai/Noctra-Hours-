import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion, useScrollScene, span, easeOut, loadGsap } from './useScrollScene.js';
import './idea.css';

const LINES = [
  'Every digital solution begins somewhere.',
  'An idea.',
  'A challenge worth solving.',
  'A business ready to move forward.',
  'Something that deserves to be built properly.',
];
const FINAL = 0.8;

export default function IdeaCTA({ config = {} }) {
  const reduced = useReducedMotion();
  const [mode, setMode] = useState(reduced ? 'static' : 'scroll');
  const trackRef = useRef(null);
  const stageRef = useRef(null);
  const lineRefs = useRef([]);
  const finalRef = useRef(null);
  const linesRef = useRef(null);

  useEffect(() => { setMode(reduced ? 'static' : 'scroll'); }, [reduced]);
  useEffect(() => { if (mode === 'scroll') loadGsap().catch(() => setMode('static')); }, [mode]);

  const render = useCallback((p) => {
    const per = FINAL / LINES.length;
    lineRefs.current.forEach((el, i) => {
      if (!el) return;
      const a = i * per;
      const write = span(p, a, a + per * 0.7); // light sweeps across the line
      const past = span(p, a + per, a + per * 1.4);
      const leave = span(p, FINAL - 0.02, FINAL + 0.06);
      el.style.setProperty('--write', (write * 100).toFixed(2) + '%');
      el.style.opacity = (write > 0 ? 1 - past * 0.72 : 0) * (1 - leave) + '';
      el.style.transform = `translate3d(0, ${(-(past * 18) - leave * 30).toFixed(1)}px, 0)`;
      el.classList.toggle('is-current', write > 0 && past < 0.5);
    });
    // keep the line being written near the middle of the screen
    const box = linesRef.current;
    if (box && lineRefs.current[1] && lineRefs.current[0]) {
      const stepPx = lineRefs.current[1].offsetTop - lineRefs.current[0].offsetTop;
      const k = Math.min(LINES.length - 1, Math.max(0, p / per - 0.35));
      box.style.transform = `translate3d(0, ${(((LINES.length - 1) / 2 - k) * stepPx).toFixed(1)}px, 0)`;
    }
    const f = easeOut(span(p, FINAL + 0.02, FINAL + 0.12));
    if (finalRef.current) {
      finalRef.current.style.opacity = f.toFixed(3);
      finalRef.current.style.transform = `translate3d(0, ${((1 - f) * 30).toFixed(1)}px, 0)`;
      finalRef.current.style.visibility = f > 0.01 ? 'visible' : 'hidden';
      finalRef.current.classList.toggle('is-live', f > 0.6);
    }
    if (stageRef.current) stageRef.current.style.setProperty('--glow', span(p, 0, 1).toFixed(3));
  }, []);

  useScrollScene(trackRef, render, { enabled: mode === 'scroll', scrub: 0.5 });
  useEffect(() => { if (mode === 'scroll') render(0); }, [mode, render]);

  return (
    <section className="idea" id="start" data-mode={mode} aria-labelledby="idea-title">
      <div className="idea-track" ref={trackRef}>
        <div className="idea-stage" ref={stageRef}>
          <div className="idea-light" aria-hidden="true" />
          <div className="idea-lines" ref={linesRef} aria-hidden={mode === 'scroll' ? 'true' : undefined}>
            {LINES.map((l, i) => (
              <p key={l} className="idea-line" ref={(el) => { lineRefs.current[i] = el; }}>
                <span className="idea-line-base">{l}</span>
                <span className="idea-line-lit">{l}</span>
              </p>
            ))}
          </div>
          <div className="idea-final" ref={finalRef}>
            <p className="idea-kicker">12 — Start a project</p>
            <h2 id="idea-title">Let's build what your business needs next<span>.</span></h2>
            <p>Tell us about your business, what you're trying to achieve and where technology could make a difference.</p>
            <div className="idea-actions">
              <a className="button" href="/contact">Start a project <span>↗</span></a>
              {config.whatsappUrl && <a className="text-link" href={config.whatsappUrl} target="_blank" rel="noreferrer">Message us on WhatsApp</a>}
              {config.contactEmail && <a className="text-link" href={'mailto:' + config.contactEmail}>{config.contactEmail}</a>}
            </div>
            {mode === 'scroll' && <p className="visually-hidden">{LINES.join(' ')}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
