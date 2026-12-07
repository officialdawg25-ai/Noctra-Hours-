import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion, useScrollScene, span, easeOut, easeInOut, loadGsap } from './useScrollScene.js';
import './ocean.css';

const SCENES = [
  { eyebrow: 'A digital studio for ambitious businesses', title: 'Digital presence is only the beginning.', body: 'Your business deserves more than a digital storefront.' },
  { eyebrow: 'Our perspective', title: 'More than a storefront.', body: 'It deserves a considered digital experience that communicates value, builds trust, simplifies customer interactions, and strengthens the way your business operates.' },
  { eyebrow: 'Strategy — design — technology', title: 'Purpose. Clarity. Room to evolve.', body: 'At Noctra Hours, strategy, design and technology converge to create digital solutions with purpose — and room to evolve.' },
  { eyebrow: 'Our principles / 01', title: 'Built with intention.', body: 'Every solution begins with a clear purpose, a defined problem, and a considered direction.' },
  { eyebrow: 'Our principles / 02', title: 'Designed around people.', body: 'Interfaces and experiences should feel intuitive, accessible, and natural to use.' },
  { eyebrow: 'Our principles / 03', title: 'Engineered to perform.', body: 'Technology should be reliable, responsive, maintainable, and aligned with real business needs.' },
];
// Letters of the last headline that fall into the sea (index into the title string).
const FALLING = [2, 12, 17]; // "g" in Engineered, "o" in to, "f" in perform
const SCENE_SPAN = 0.125; // share of the scroll track per scene
const FALL_START = 0.78;
const SURFACE = 0.8; // where letters meet the water, as a share of stage height
const HORIZON = 0.4; // horizon height from the bottom of the stage

export default function OceanIntention() {
  const reduced = useReducedMotion();
  const [mode, setMode] = useState(reduced ? 'static' : 'scroll');
  const trackRef = useRef(null);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const sceneRefs = useRef([]);
  const dotRefs = useRef([]);
  const letterRefs = useRef({});
  const oceanRef = useRef(null);
  const fallState = useRef(FALLING.map(() => ({ under: false })));
  const layoutRef = useRef(null);

  useEffect(() => { setMode(reduced ? 'static' : 'scroll'); }, [reduced]);
  // If the animation library cannot load, fall back to the readable layout.
  useEffect(() => { if (mode === 'scroll') loadGsap().catch(() => setMode('static')); }, [mode]);

  // ---- ocean ----
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return undefined;
    let ocean = null;
    let io = null;
    let ro = null;
    let visible = false;
    let cancelled = false;
    const onVis = () => { if (!ocean) return; if (visible && !document.hidden && mode === 'scroll') ocean.start(); else ocean.stop(); };
    import('./ocean/oceanRenderer.js').then(({ OceanRenderer, supportsWebGL }) => {
      if (cancelled || !supportsWebGL()) { stage.dataset.ocean = 'fallback'; return; }
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      const lowPower = (coarse && window.innerWidth < 900) || (navigator.hardwareConcurrency || 8) <= 4;
      try {
        ocean = new OceanRenderer(canvas, { horizon: HORIZON, lowPower });
      } catch {
        stage.dataset.ocean = 'fallback';
        return;
      }
      oceanRef.current = ocean;
      stage.dataset.ocean = 'live';
      ro = new ResizeObserver(() => { ocean.resize(); layoutRef.current = null; });
      ro.observe(canvas);
      io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; onVis(); }, { rootMargin: '100px' });
      io.observe(stage);
      document.addEventListener('visibilitychange', onVis);
    }).catch(() => { stage.dataset.ocean = 'fallback'; });
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVis);
      if (io) io.disconnect();
      if (ro) ro.disconnect();
      if (ocean) ocean.destroy();
      oceanRef.current = null;
    };
  }, [mode]);

  // ---- scroll choreography ----
  const measure = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return null;
    const s = stage.getBoundingClientRect();
    const surfaceY = s.height * SURFACE;
    const letters = FALLING.map((idx) => {
      const slot = letterRefs.current[idx];
      if (!slot) return null;
      const r = slot.getBoundingClientRect();
      return { x: r.left - s.left + r.width / 2, top: r.top - s.top, h: r.height };
    });
    return { surfaceY, letters, h: s.height };
  }, []);

  const render = useCallback((p) => {
    // scenes cross-fade; the last one holds while its letters fall
    SCENES.forEach((_, i) => {
      const el = sceneRefs.current[i];
      if (!el) return;
      const a = i * SCENE_SPAN;
      const inT = i === 0 ? 1 : span(p, a + 0.005, a + 0.04);
      const outT = i === SCENES.length - 1 ? span(p, 0.93, 1.0) : span(p, a + SCENE_SPAN - 0.03, a + SCENE_SPAN + 0.002);
      const o = Math.min(inT, 1 - outT);
      const y = (1 - easeOut(inT)) * 40 - easeInOut(outT) * 40;
      el.style.opacity = o.toFixed(3);
      el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
      el.setAttribute('aria-hidden', o < 0.5 ? 'true' : 'false');
      const dot = dotRefs.current[i];
      if (dot) dot.classList.toggle('active', o >= 0.5);
    });

    if (!layoutRef.current && p >= FALL_START - 0.05) layoutRef.current = measure();
    const L = layoutRef.current;
    FALLING.forEach((idx, k) => {
      const slot = letterRefs.current[idx];
      const inner = slot && slot.firstChild;
      if (!inner) return;
      const t = span(p, FALL_START + k * 0.04, FALL_START + k * 0.04 + 0.13);
      if (t <= 0 || !L || !L.letters[k]) {
        inner.style.transform = '';
        inner.style.opacity = '';
        inner.style.filter = '';
        inner.style.removeProperty('--wl');
        inner.classList.remove('is-falling');
        fallState.current[k].under = false;
        return;
      }
      const info = L.letters[k];
      const drop = L.surfaceY - info.top - info.h * 0.15; // distance to the waterline
      const ta = 0.36; // share of the fall spent in the air
      const dir = k % 2 === 0 ? 1 : -1;
      let y; let rot; let x; let fade = 1; let blur = 0;
      if (t < ta) {
        const s = t / ta;
        y = drop * s * s; // accelerating under gravity
        rot = dir * 26 * s * s;
        x = dir * 18 * s;
      } else {
        const s = (t - ta) / (1 - ta);
        y = drop + info.h * 0.9 * easeOut(s); // water drag slows the sink
        rot = dir * (26 + 14 * easeOut(s));
        x = dir * 18 + Math.sin(s * 6) * 4 * (1 - s);
        fade = 1 - span(s, 0.35, 1);
        blur = 3 * s * s;
      }
      const crossed = t >= ta;
      if (crossed && !fallState.current[k].under) {
        const ocean = oceanRef.current;
        if (ocean) ocean.splash(info.x + x, L.surfaceY, 1.1);
      }
      fallState.current[k].under = crossed;
      // waterline inside the letter's own box: above it stays crisp, below it drowns
      const wl = L.surfaceY - (info.top + y);
      inner.classList.add('is-falling');
      inner.style.setProperty('--wl', `${wl.toFixed(1)}px`);
      inner.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg)`;
      inner.style.opacity = fade.toFixed(3);
      inner.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : '';
    });
  }, [measure]);

  useScrollScene(trackRef, render, { enabled: mode === 'scroll', scrub: 0.4 });

  // Initial state before the first scroll update arrives.
  useEffect(() => { if (mode === 'scroll') render(0); }, [mode, render]);

  const jumpTo = (i) => {
    const track = trackRef.current;
    if (!track) return;
    const top = track.getBoundingClientRect().top + window.scrollY;
    const range = track.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + range * (i * SCENE_SPAN + SCENE_SPAN * 0.45), behavior: reduced ? 'auto' : 'smooth' });
  };

  const lastTitle = useMemo(() => {
    const title = SCENES[SCENES.length - 1].title;
    let index = 0;
    return title.split(' ').map((word, w) => {
      const letters = word.split('').map((ch) => {
        const i = index++;
        return (
          <span key={i} className="ocean-letter" ref={(el) => { if (el) letterRefs.current[i] = el; }}>
            <span>{ch}</span>
          </span>
        );
      });
      index++; // the space
      return <span key={w} className="ocean-word">{letters}</span>;
    });
  }, []);

  return (
    <section className="ocean-intention" data-mode={mode} aria-labelledby="ocean-heading">
      <div className="ocean-track" ref={trackRef}>
        <div className="ocean-stage" ref={stageRef} data-ocean="pending">
          <canvas ref={canvasRef} className="ocean-canvas" aria-hidden="true" />
          <div className="ocean-fallback" aria-hidden="true" />
          <h2 id="ocean-heading" className="visually-hidden">Our thinking and principles</h2>
          <div className="ocean-scenes">
            {SCENES.map((scene, i) => (
              <article key={scene.title} className="ocean-scene" ref={(el) => { sceneRefs.current[i] = el; }}>
                <span className="ocean-eyebrow">{scene.eyebrow}</span>
                <h3 className={'ocean-title' + (i === 0 ? ' ocean-title-opening' : '')} aria-label={i === SCENES.length - 1 ? scene.title : undefined}>
                  {i === SCENES.length - 1 ? <span aria-hidden="true">{lastTitle}</span> : scene.title}
                </h3>
                <p className="ocean-body">{scene.body}</p>
              </article>
            ))}
          </div>
          {mode === 'scroll' && (
            <div className="ocean-dots" role="group" aria-label="Jump to a principle">
              {SCENES.map((scene, i) => (
                <button key={scene.title} type="button" ref={(el) => { dotRefs.current[i] = el; }} onClick={() => jumpTo(i)} aria-label={`Go to: ${scene.title}`}><span /></button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
