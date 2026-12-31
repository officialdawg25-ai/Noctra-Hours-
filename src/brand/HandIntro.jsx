import React, { useEffect, useRef, useState } from 'react';
import { T } from '../hero/emergence/timeline.js';
import '../hero/emergence.css';
import './handIntro.css';

// Cinematic opening, shown once per browser session before the site opens:
// the filament hand traces itself into existence, a light gathers in its
// palm, flashes, and its beam sweeps across the name. Then the light opens
// onto the site. Always skippable (button, click, Esc/Enter/Space); reduced
// motion gets a short still.

const KEY = 'nh-splash-seen';
const HAND_SRC = '/hero/hand.webp';
const HOLD = 0.9; // seconds the finished name is held before the site opens

export function shouldShowSplash() {
  if (typeof window === 'undefined') return false;
  if (window.location.pathname !== '/' || window.location.hash) return false;
  if (/[?&]nosplash\b/.test(window.location.search)) return false;
  try { return !sessionStorage.getItem(KEY); } catch { return true; }
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export default function HandIntro({ onDone }) {
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [leaving, setLeaving] = useState(false);
  const sceneRef = useRef(null);
  const canvasRef = useRef(null);
  const nameRef = useRef(null);
  const litRef = useRef(null);
  const doneRef = useRef(false);
  const leaveRef = useRef(() => {});

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    try { sessionStorage.setItem(KEY, '1'); } catch { /* private mode */ }
    document.documentElement.classList.remove('splash-lock');
    if (onDone) onDone();
  };
  // A skip (key, click, button) opens quickly; the natural ending takes its time.
  const leaveAs = (kind) => {
    try { sessionStorage.setItem(KEY, '1'); } catch { /* private mode */ }
    setLeaving(l => l || kind);
  };
  const leave = () => leaveAs('skip');
  leaveRef.current = leaveAs;

  useEffect(() => {
    document.documentElement.classList.add('splash-lock');
    const onKey = (e) => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') leaveRef.current('skip'); };
    window.addEventListener('keydown', onKey);
    // Hard ceiling so the site can never be held behind the intro.
    const ceiling = window.setTimeout(() => leaveRef.current('end'), reduce ? 1400 : (T.settle + HOLD + 2.5) * 1000);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(ceiling);
      document.documentElement.classList.remove('splash-lock');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const scene = sceneRef.current, canvas = canvasRef.current, name = nameRef.current, lit = litRef.current;
    if (!scene || !canvas || !name || !lit) return undefined;
    let engine = null, ro = null, cancelled = false, holdTimer = 0;
    const setPhase = (phase) => {
      scene.dataset.phase = phase;
      if (phase === 'settled' && !holdTimer) holdTimer = window.setTimeout(() => leaveRef.current('end'), HOLD * 1000);
    };
    const goStatic = () => { scene.dataset.mode = 'static'; setPhase('settled'); };
    const onFrame = ({ spot }) => {
      if (!spot) { lit.style.opacity = '0'; return; }
      lit.style.opacity = '1';
      lit.style.setProperty('--mx', `${(spot.x + 40).toFixed(1)}px`);
      lit.style.setProperty('--my', `${(spot.y + 40).toFixed(1)}px`);
      lit.style.setProperty('--mr', `${spot.r.toFixed(1)}px`);
    };
    if (reduce) { goStatic(); }
    Promise.all([import('../hero/emergence/renderer.js'), import('../hero/emergence/handTrace.js'), loadImage(HAND_SRC)])
      .then(([{ EmergenceRenderer }, trace, image]) => {
        if (cancelled) return;
        engine = new EmergenceRenderer(canvas, { image, strands: trace.STRANDS, nodes: trace.NODES, Q: trace.Q, aspect: trace.ASPECT, reduced: reduce, onFrame, onPhase: reduce ? undefined : setPhase });
        if (reduce) engine.seek(T.settle + 1);
        const measure = () => {
          const s = scene.getBoundingClientRect(), r = name.getBoundingClientRect();
          engine.setTarget({ x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height });
        };
        const resize = () => { engine.resize(scene.clientWidth, scene.clientHeight); measure(); };
        resize();
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!cancelled) measure(); });
        ro = new ResizeObserver(resize);
        ro.observe(scene);
        engine.start();
      })
      .catch(() => { if (!cancelled) { goStatic(); holdTimer = window.setTimeout(() => leaveRef.current('end'), 1200); } });
    return () => {
      cancelled = true;
      window.clearTimeout(holdTimer);
      if (ro) ro.disconnect();
      if (engine) engine.destroy();
    };
  }, [reduce]);

  useEffect(() => {
    if (!leaving) return undefined;
    const id = window.setTimeout(finish, reduce ? 450 : leaving === 'skip' ? 600 : 1300);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);

  return (
    <div className={'splash hand-intro' + (leaving ? ' is-leaving' + (leaving === 'skip' ? ' is-skip' : '') : '') + (reduce ? ' is-still' : '')} onClick={leave} aria-label="Noctra Hours introduction">
      <div ref={sceneRef} className="emergence hand-intro-scene" data-phase="dark" aria-hidden="true">
        <div className="emergence-atmosphere" />
        <canvas ref={canvasRef} className="emergence-canvas" />
        <div className="emergence-copy">
          <div ref={nameRef} className="emergence-name">
            <div className="emergence-name-ghost">
              <span className="emergence-name-word">NOCTRA HOURS</span>
              <span className="emergence-name-studio">DIGITAL DEVELOPMENT STUDIO</span>
            </div>
            <div ref={litRef} className="emergence-name-lit">
              <span className="emergence-name-word">NOCTRA HOURS</span>
              <span className="emergence-name-studio">DIGITAL DEVELOPMENT STUDIO</span>
            </div>
          </div>
        </div>
      </div>
      <div className="hand-intro-open" aria-hidden="true" />
      <button type="button" className="splash-skip" onClick={(e) => { e.stopPropagation(); leave(); }}>Skip intro</button>
    </div>
  );
}
