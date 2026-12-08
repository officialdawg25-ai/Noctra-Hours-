import React, { useEffect, useRef, useState } from 'react';
import { BIRD, BIRD_ORDER, BIRD_VIEWBOX } from './logoData.js';
import { NoctraWordmark } from './NoctraMark.jsx';
import './splash.css';

// Cinematic opening: the origami bird folds itself together from scattered
// pieces, takes a few wing beats, then lifts away and reveals the hero.
// The wings rotate in 3D about the shoulder line and are perspective-projected
// every frame. Shown once per browser session; always skippable; reduced
// motion gets a short still version.

const KEY = 'nh-splash-seen';
const HINGE_Y = 97;          // shoulder line in bird coordinates
const CX = 139, CY = 131;    // projection centre
const FOCAL = 520;
const WINGS = { wingFront: 1, wingTip: 1, wingBack: -1 }; // +1 swings toward the viewer
const SCATTER = {
  beak: [-150, -60, -40], head: [-120, 40, 25], wingBack: [-60, -150, -35], wingFront: [130, -130, 40],
  wingTip: [190, -40, 70], body: [-40, 150, -20], tail: [90, 170, 30],
};
const T_ASSEMBLE = 0.75, T_FLAP_END = 2.45, T_EXIT = 3.05;

const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = t => Math.max(0, Math.min(1, t));

export function shouldShowSplash() {
  if (typeof window === 'undefined') return false;
  if (window.location.pathname !== '/' || window.location.hash) return false;
  if (/[?&]nosplash\b/.test(window.location.search)) return false;
  try { return !sessionStorage.getItem(KEY); } catch { return true; }
}

function flapAngle(t, period) {
  // Fast downstroke, slower recovery — reads as effort, like a real wing beat.
  const ph = ((t % period) + period) % period / period;
  const max = 112 * Math.PI / 180;
  return ph < 0.42 ? max * easeInOut(ph / 0.42) : max * (1 - easeInOut((ph - 0.42) / 0.58));
}

function project(x, y, z) {
  const s = FOCAL / (FOCAL - z);
  return [CX + (x - CX) * s, CY + (y - CY) * s];
}

function piecePoints(name, theta) {
  const side = WINGS[name];
  return BIRD[name].map(([x, y]) => {
    if (!side) return [x, y];
    const dy = y - HINGE_Y;
    return project(x, HINGE_Y + dy * Math.cos(theta), dy * Math.sin(theta) * side);
  });
}

export default function Splash({ onDone }) {
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [leaving, setLeaving] = useState(false);
  const rootRef = useRef(null);
  const groupRef = useRef(null);
  const polyRefs = useRef({});
  const doneRef = useRef(false);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    try { sessionStorage.setItem(KEY, '1'); } catch { /* private mode */ }
    document.documentElement.classList.remove('splash-lock');
    onDone && onDone();
  };
  const skip = () => { if (!leaving) setLeaving(true); };

  useEffect(() => {
    document.documentElement.classList.add('splash-lock');
    const onKey = e => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') skip(); };
    window.addEventListener('keydown', onKey);
    // Hard ceiling so the site can never be held behind the intro.
    const ceiling = window.setTimeout(() => setLeaving(true), reduce ? 1100 : 4200);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(ceiling);
      document.documentElement.classList.remove('splash-lock');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (reduce) return undefined;
    let raf = 0;
    const t0 = performance.now();
    let exitFrom = null;
    const frame = now => {
      const t = (now - t0) / 1000;
      const g = groupRef.current;
      if (!g) return;
      // Wing beats: start gently as the pieces land, then settle into rhythm.
      const flapping = t > T_ASSEMBLE - 0.25;
      const period = t > T_FLAP_END ? 0.36 : 0.56;
      const theta = flapping ? flapAngle(t - (T_ASSEMBLE - 0.25), period) * clamp((t - (T_ASSEMBLE - 0.25)) / 0.35) : 0;
      for (const name of BIRD_ORDER) {
        const el = polyRefs.current[name];
        if (!el) continue;
        const i = BIRD_ORDER.indexOf(name);
        const a = easeOut(clamp((t - i * 0.055) / (T_ASSEMBLE - 0.2)));
        const [sx, sy, sr] = SCATTER[name];
        const pts = piecePoints(name, theta);
        el.setAttribute('points', pts.map(([x, y]) => x.toFixed(2) + ',' + y.toFixed(2)).join(' '));
        el.setAttribute('transform', a >= 1 ? '' : `translate(${(sx * (1 - a)).toFixed(2)} ${(sy * (1 - a)).toFixed(2)}) rotate(${(sr * (1 - a)).toFixed(2)} ${CX} ${CY})`);
        el.style.opacity = String(Math.min(1, a * 1.6));
      }
      // Body lifts on each downstroke.
      const lift = flapping ? -Math.sin(theta * 0.9) * 7 : 0;
      let tx = 0, ty = lift, sc = 1;
      if (t > T_FLAP_END) {
        if (exitFrom === null) exitFrom = t;
        const e = easeInOut(clamp((t - exitFrom) / (T_EXIT - T_FLAP_END)));
        tx = e * 300; ty = lift - e * 360; sc = 1 - e * 0.62;
        if (e > 0.25 && !rootRef.current.classList.contains('is-leaving')) setLeaving(true);
      }
      // Scale about the bird's centre (SVG transforms scale from the origin).
      g.setAttribute('transform', `translate(${(tx + CX * (1 - sc)).toFixed(1)} ${(ty + CY * (1 - sc)).toFixed(1)}) scale(${sc.toFixed(3)})`);
      if (t < T_EXIT + 0.2) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [reduce]);

  useEffect(() => {
    if (!leaving) return undefined;
    const id = window.setTimeout(finish, reduce ? 450 : 700);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);

  return (
    <div ref={rootRef} className={'splash' + (leaving ? ' is-leaving' : '') + (reduce ? ' is-still' : '')} onClick={skip} aria-label="Noctra Hours introduction">
      <div className="splash-stage" aria-hidden="true">
        <svg className="splash-bird" viewBox={BIRD_VIEWBOX} overflow="visible">
          <g ref={groupRef}>
            {BIRD_ORDER.map(k => (
              <polygon key={k} ref={el => { polyRefs.current[k] = el; }} className={'splash-piece splash-' + k}
                points={BIRD[k].map(p => p.join(',')).join(' ')} style={reduce ? undefined : { opacity: 0 }} />
            ))}
          </g>
        </svg>
        <NoctraWordmark className="splash-word" />
        <p className="splash-line">Digital infrastructure for ambitious businesses.</p>
      </div>
      <button type="button" className="splash-skip" onClick={e => { e.stopPropagation(); skip(); }}>Skip intro</button>
    </div>
  );
}
