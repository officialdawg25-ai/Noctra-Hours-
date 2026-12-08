import { useEffect, useState } from 'react';

// Shared helpers for the homepage's scroll-driven scenes.

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// Reduced-motion preference as React state (updates if the user changes it).
export function useReducedMotion() {
  const [reduced, setReduced] = useState(prefersReducedMotion);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

let gsapPromise = null;
export function loadGsap() {
  if (!gsapPromise) {
    gsapPromise = Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([g, st]) => {
      g.gsap.registerPlugin(st.ScrollTrigger);
      return { gsap: g.gsap, ScrollTrigger: st.ScrollTrigger };
    });
  }
  return gsapPromise;
}

// Scrubs `onProgress(p)` (0..1) while `track` scrolls past the viewport:
// from the track's top reaching the viewport top, to its bottom reaching the
// viewport bottom. The page scrolls natively; nothing is pinned by script.
export function useScrollScene(trackRef, onProgress, { enabled = true, scrub = 0.5 } = {}) {
  useEffect(() => {
    const track = trackRef.current;
    if (!track || !enabled) return undefined;
    let tween = null;
    let cancelled = false;
    loadGsap().then(({ gsap }) => {
      if (cancelled) return;
      const state = { p: 0 };
      tween = gsap.to(state, {
        p: 1,
        ease: 'none',
        onUpdate: () => onProgress(state.p),
        scrollTrigger: { trigger: track, start: 'top top', end: 'bottom bottom', scrub },
      });
      // Start from wherever the page already is (refresh mid-page, direct link).
      const st = tween.scrollTrigger;
      const p0 = st ? st.progress : 0;
      state.p = p0;
      tween.progress(p0);
      onProgress(p0);
    }).catch(() => {});
    return () => {
      cancelled = true;
      if (tween) { tween.scrollTrigger && tween.scrollTrigger.kill(); tween.kill(); }
    };
    // onProgress is expected to be stable (it writes to refs/DOM).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackRef, enabled, scrub]);
}

export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
// Local progress of `p` within [a, b].
export const span = (p, a, b) => clamp01((p - a) / (b - a));
export const easeOut = (t) => 1 - (1 - t) ** 3;
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
