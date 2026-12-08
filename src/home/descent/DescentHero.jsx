import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion, useScrollScene, span } from '../useScrollScene.js';
import './descent.css';

// SECTION 01 — THE ARRIVAL. The visitor starts above the clouds, a Noctra Hours
// aircraft passes through the deck, and the camera falls through the clouds to
// the working world below.
//
// Modes:
//  - "webgl"  : live Three.js scene (lazy-loaded), quality adapts to the device.
//  - "poster" : no WebGL / weak device / data saver — pre-rendered frames of the
//               same scene cross-fade with scroll.
//  - "static" : reduced motion — one still frame, normal page flow.

const POSTERS = ['arrival', 'aircraft', 'ground'];
const LADDER = ['high', 'medium', 'low'];

function pickMode(reduce) {
  if (reduce) return 'static';
  if (typeof window === 'undefined') return 'poster';
  const conn = navigator.connection;
  if (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ''))) return 'poster';
  if (navigator.deviceMemory && navigator.deviceMemory <= 2) return 'poster';
  try {
    const c = document.createElement('canvas');
    if (!(c.getContext('webgl2') || c.getContext('webgl'))) return 'poster';
  } catch {
    return 'poster';
  }
  return 'webgl';
}

function initialQuality() {
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const cores = navigator.hardwareConcurrency || 4;
  if (coarse && small) return cores >= 8 ? 'medium' : 'low';
  return cores >= 6 ? 'high' : 'medium';
}

function Poster({ name, className = '', eager = false }) {
  return (
    <picture className={'descent-poster ' + className}>
      <source media="(max-aspect-ratio: 1/1)" srcSet={`/descent/${name}-p.webp`} type="image/webp" />
      <img src={`/descent/${name}-l.webp`} alt="" width="1600" height="1000" decoding="async"
        loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} />
    </picture>
  );
}

const fmtAlt = m => Math.round(m / 10) * 10;

export default function DescentHero({ ready = true }) {
  const reduce = useReducedMotion();
  const [mode, setMode] = useState(() => pickMode(reduce));
  const [sceneReady, setSceneReady] = useState(false);
  const trackRef = useRef(null);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const altRef = useRef(null);
  const sceneRef = useRef(null);
  const progressRef = useRef(0);
  const cameraAtRef = useRef(null);

  useEffect(() => { setMode(pickMode(reduce)); }, [reduce]);

  // Live scene: load after the splash so the intro stays smooth.
  useEffect(() => {
    if (mode !== 'webgl' || !ready) return undefined;
    let disposed = false;
    let io = null;
    let onVis = null;
    let onResize = null;
    let ro = null;
    import('./descentScene.js').then(mod => {
      if (disposed || !canvasRef.current) return;
      cameraAtRef.current = mod.cameraAt;
      let quality = initialQuality();
      const build = q => {
        const s = new mod.DescentScene(canvasRef.current, { quality: q });
        s.setProgress(progressRef.current);
        s.onSlow = (name) => {
          const next = LADDER[LADDER.indexOf(name) + 1];
          s.destroy();
          if (!next) { setMode('poster'); sceneRef.current = null; return; }
          quality = next;
          // A fresh canvas context avoids state left over from the previous renderer.
          sceneRef.current = build(next);
          if (visible && !document.hidden) sceneRef.current.start();
        };
        return s;
      };
      let visible = true;
      try {
        sceneRef.current = build(quality);
      } catch {
        setMode('poster');
        return;
      }
      setSceneReady(true);
      io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        const s = sceneRef.current;
        if (!s) return;
        if (visible && !document.hidden) s.start(); else s.stop();
      }, { rootMargin: '100px 0px' });
      io.observe(trackRef.current);
      onVis = () => { const s = sceneRef.current; if (!s) return; if (document.hidden) s.stop(); else if (visible) s.start(); };
      document.addEventListener('visibilitychange', onVis);
      ro = new ResizeObserver(() => sceneRef.current && sceneRef.current.resize());
      ro.observe(canvasRef.current);
      canvasRef.current.addEventListener('webglcontextlost', e => { e.preventDefault(); setMode('poster'); }, { once: true });
    }).catch(() => setMode('poster'));
    return () => {
      disposed = true;
      io && io.disconnect();
      ro && ro.disconnect();
      onVis && document.removeEventListener('visibilitychange', onVis);
      if (sceneRef.current) { sceneRef.current.destroy(); sceneRef.current = null; }
    };
  }, [mode, ready]);

  const onProgress = useCallback(p => {
    progressRef.current = p;
    const st = stageRef.current;
    if (!st) return;
    if (sceneRef.current) sceneRef.current.setProgress(p);
    // Copy chapters.
    st.style.setProperty('--arrive', String(1 - span(p, 0.1, 0.17)));
    st.style.setProperty('--transit', String(span(p, 0.25, 0.3) * (1 - span(p, 0.45, 0.5))));
    st.style.setProperty('--below', String(span(p, 0.7, 0.75) * (1 - span(p, 0.86, 0.9))));
    st.style.setProperty('--exit', String(span(p, 0.88, 1)));
    st.style.setProperty('--lift', String(span(p, 0.1, 0.17)));
    // Poster mode: cross-fade the three pre-rendered frames.
    st.style.setProperty('--pa', String(span(p, 0.18, 0.26) * (1 - span(p, 0.5, 0.58))));
    st.style.setProperty('--pg', String(span(p, 0.6, 0.78)));
    if (altRef.current) {
      const alt = cameraAtRef.current ? cameraAtRef.current(p).alt : 4300 - p * 4070;
      altRef.current.textContent = fmtAlt(alt).toLocaleString('en-ZA').replace(/,/g, ' ');
    }
  }, []);

  useScrollScene(trackRef, onProgress, { enabled: mode !== 'static', scrub: 0.6 });

  const scrollToCapabilities = e => {
    const target = document.getElementById('capabilities');
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', '#capabilities');
  };

  return (
    <section className={'descent' + (ready ? ' is-in' : '') + (sceneReady ? ' has-scene' : '')} data-mode={mode} aria-labelledby="descent-title">
      <div className="descent-track" ref={trackRef}>
        <div className="descent-stage" ref={stageRef}>
          <div className="descent-media" aria-hidden="true">
            <Poster name="arrival" className="is-arrival" eager />
            {mode !== 'static' && <Poster name="aircraft" className="is-aircraft" />}
            {mode !== 'static' && <Poster name="ground" className="is-ground" />}
            {mode === 'webgl' && <canvas ref={canvasRef} className="descent-canvas" />}
          </div>
          <div className="descent-shade" aria-hidden="true" />

          <div className="descent-copy">
            <p className="descent-eyebrow">Strategy — Design — Engineering — Care</p>
            <h1 id="descent-title" className="descent-title">
              <span>Digital infrastructure</span> <span>for ambitious businesses.</span>
            </h1>
            <p className="descent-statement">We turn business challenges into thoughtfully engineered digital experiences, connected systems and technology that creates room for growth.</p>
            <ul className="descent-disciplines" aria-label="Our disciplines">
              <li><strong>Strategy</strong><span>Understanding what needs to be solved.</span></li>
              <li><strong>Design</strong><span>Shaping how people experience the solution.</span></li>
              <li><strong>Engineering</strong><span>Building the technology that makes it work.</span></li>
            </ul>
            <div className="descent-actions">
              <a className="button" href="/contact">Start a project <span aria-hidden="true" /></a>
              <a className="text-link" href="#capabilities" onClick={scrollToCapabilities}>Explore our capabilities</a>
            </div>
          </div>

          {mode !== 'static' && (
            <>
              <p className="descent-chapter is-transit" aria-hidden="true">
                <small>In transit</small>
                Connecting ideas, people, businesses and technology.
              </p>
              <p className="descent-chapter is-below" aria-hidden="true">
                <small>Below the clouds</small>
                This is where the work happens.
              </p>
              <div className="descent-altitude" aria-hidden="true">
                <span>Altitude</span><b ref={altRef}>4 300</b><span>m</span>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
