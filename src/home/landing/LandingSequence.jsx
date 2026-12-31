import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion, useScrollScene, span } from '../useScrollScene.js';
import './landing.css';

// THE LANDING. After the ocean chapter, the aircraft makes a night approach
// to a coastal runway and touches down, scrubbed by scroll.
//
// Modes: "webgl" (live scene, lazy-loaded), "poster" (no WebGL2 / weak device /
// data saver: two pre-rendered frames cross-fade) and "static" (reduced motion:
// one still and the captions in normal flow).

function pickMode(reduce) {
  if (reduce) return 'static';
  if (typeof window === 'undefined') return 'poster';
  const conn = navigator.connection;
  if (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ''))) return 'poster';
  if (navigator.deviceMemory && navigator.deviceMemory <= 2) return 'poster';
  try { if (!document.createElement('canvas').getContext('webgl2')) return 'poster'; } catch { return 'poster'; }
  return 'webgl';
}

function quality() {
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const cores = navigator.hardwareConcurrency || 4;
  if (coarse && small) return cores >= 8 ? 'medium' : 'low';
  return cores >= 6 ? 'high' : 'medium';
}

function Poster({ name, className = '' }) {
  return (
    <picture className={'landing-poster ' + className}>
      <source media="(max-aspect-ratio: 1/1)" srcSet={`/landing/${name}-p.webp`} type="image/webp" />
      <img src={`/landing/${name}-l.webp`} alt="" width="1600" height="1000" decoding="async" loading="lazy" />
    </picture>
  );
}

export default function LandingSequence() {
  const reduce = useReducedMotion();
  const [mode, setMode] = useState(() => pickMode(reduce));
  const [live, setLive] = useState(false);
  const trackRef = useRef(null);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const pRef = useRef(0);

  useEffect(() => { setMode(pickMode(reduce)); }, [reduce]);

  useEffect(() => {
    if (mode !== 'webgl') return undefined;
    const canvas = canvasRef.current, stage = stageRef.current;
    let scene = null, io = null, ro = null, visible = false, cancelled = false;
    const onVis = () => { if (!scene) return; if (visible && !document.hidden) scene.start(); else scene.stop(); };
    // Build the scene shortly before it scrolls into view.
    const pre = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || scene || cancelled) return;
      pre.disconnect();
      import('./landingScene.js').then(({ createLandingScene }) => {
        if (cancelled) return;
        try { scene = createLandingScene(canvas, { quality: quality() }); } catch { setMode('poster'); return; }
        sceneRef.current = scene;
        scene.setProgress(pRef.current);
        scene.renderStill(pRef.current, 12);
        setLive(true);
        ro = new ResizeObserver(() => scene.resize());
        ro.observe(canvas);
        io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; onVis(); });
        io.observe(stage);
        document.addEventListener('visibilitychange', onVis);
        canvas.addEventListener('webglcontextlost', () => { scene && scene.stop(); setMode('poster'); }, { once: true });
      }).catch(() => setMode('poster'));
    }, { rootMargin: '150% 0px' });
    pre.observe(stage);
    return () => {
      cancelled = true;
      pre.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      if (io) io.disconnect();
      if (ro) ro.disconnect();
      if (scene) scene.destroy();
      sceneRef.current = null;
      setLive(false);
    };
  }, [mode]);

  const onProgress = useCallback((p) => {
    pRef.current = p;
    if (sceneRef.current) sceneRef.current.setProgress(p);
    const st = stageRef.current;
    if (!st) return;
    st.style.setProperty('--enter', String(1 - span(p, 0, 0.06)));
    st.style.setProperty('--c1', String(Math.min(span(p, 0.03, 0.08), 1 - span(p, 0.2, 0.26))));
    st.style.setProperty('--c2', String(Math.min(span(p, 0.8, 0.86), 1 - span(p, 0.96, 1))));
    st.style.setProperty('--td', String(span(p, 0.45, 0.62)));
    st.style.setProperty('--exit', String(span(p, 0.94, 1)));
  }, []);

  useScrollScene(trackRef, onProgress, { enabled: mode !== 'static', scrub: 0.6 });

  return (
    <section className={'landing' + (live ? ' is-live' : '')} data-mode={mode} aria-labelledby="landing-title">
      <div className="landing-track" ref={trackRef}>
        <div className="landing-stage" ref={stageRef}>
          <div className="landing-media" aria-hidden="true">
            <Poster name="approach" className="is-approach" />
            <Poster name="touchdown" className="is-touchdown" />
            {mode === 'webgl' && <canvas ref={canvasRef} className="landing-canvas" />}
          </div>
          <div className="landing-shade" aria-hidden="true" />
          <h2 id="landing-title" className="visually-hidden">The landing</h2>
          <div className="landing-caption is-first">
            <p className="landing-eyebrow">Final approach</p>
            <p className="landing-line">Every idea eventually has to land somewhere real.</p>
          </div>
          <div className="landing-caption is-second">
            <p className="landing-eyebrow">Touchdown</p>
            <p className="landing-line">This is where strategy meets real operations, real customers and real constraints.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
