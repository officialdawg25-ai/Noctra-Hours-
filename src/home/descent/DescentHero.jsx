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

const LADDER = ['high', 'medium', 'low'];

function pickMode(reduce) {
  if (reduce) return 'static';
  if (typeof window === 'undefined') return 'poster';
  const conn = navigator.connection;
  if (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ''))) return 'poster';
  if (navigator.deviceMemory && navigator.deviceMemory <= 2) return 'poster';
  try {
    const c = document.createElement('canvas');
    if (!c.getContext('webgl2')) return 'poster';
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
    import('./descentScene.js').then(async mod => {
      if (disposed || !canvasRef.current) return;
      cameraAtRef.current = mod.cameraAt;
      let quality = initialQuality();
      const build = async q => {
        const s = await mod.createDescentScene(canvasRef.current, { quality: q });
        if (disposed) { s.destroy(); return null; }
        s.setProgress(progressRef.current);
        s.onSlow = (name) => {
          const next = LADDER[LADDER.indexOf(name) + 1];
          s.destroy();
          sceneRef.current = null;
          if (!next) { setMode('poster'); return; }
          quality = next;
          build(next).then(n => {
            if (!n) return;
            sceneRef.current = n;
            if (visible && !document.hidden) n.start();
          }).catch(() => setMode('poster'));
        };
        return s;
      };
      let visible = true;
      try {
        sceneRef.current = await build(quality);
      } catch {
        setMode('poster');
        return;
      }
      if (!sceneRef.current) return;
      setSceneReady(true);
      if (visible && !document.hidden) sceneRef.current.start();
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
    st.style.setProperty('--arrive', String(1 - span(p, 0.07, 0.12)));
    st.style.setProperty('--lift', String(span(p, 0.07, 0.12)));
    st.style.setProperty('--transit', String(span(p, 0.46, 0.5) * (1 - span(p, 0.57, 0.61))));
    st.style.setProperty('--below', String(span(p, 0.86, 0.9) * (1 - span(p, 0.95, 0.98))));
    st.style.setProperty('--exit', String(span(p, 0.93, 1)));
    // Poster mode: cross-fade the pre-rendered frames.
    st.style.setProperty('--pa', String(span(p, 0.2, 0.26) * (1 - span(p, 0.44, 0.5))));
    st.style.setProperty('--pg', String(span(p, 0.72, 0.86)));
    if (altRef.current) {
      const alt = cameraAtRef.current ? cameraAtRef.current(p).alt : 3900 - span(p, 0.48, 0.9) * 3480;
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
            {mode !== 'static' && <Poster name="sea" className="is-ground" />}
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
                The work begins where ideas meet the real world.
              </p>
              <div className="descent-altitude" aria-hidden="true">
                <span>Altitude</span><b ref={altRef}>3 900</b><span>m</span>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
