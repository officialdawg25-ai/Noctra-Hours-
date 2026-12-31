import { useEffect } from 'react';
import { loadGsap } from '../home/useScrollScene.js';

// Smooth wheel scrolling on desktop (Lenis), driven by GSAP's ticker so the
// scroll-scrubbed scenes update on the same frame. Touch devices, reduced
// motion and keyboard scrolling keep the browser's native behaviour.
const LOCKS = ['splash-lock', 'menu-lock', 'cap-screen-open'];

export function useSmoothScroll() {
  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let lenis = null, tick = null, mo = null, cancelled = false, gsapRef = null;
    Promise.all([import('lenis'), import('lenis/dist/lenis.css'), loadGsap()]).then(([mod, , { gsap, ScrollTrigger }]) => {
      if (cancelled) return;
      const Lenis = mod.default;
      lenis = new Lenis({ autoRaf: false, lerp: 0.11, wheelMultiplier: 1, smoothWheel: true, syncTouch: false, anchors: false });
      lenis.on('scroll', ScrollTrigger.update);
      tick = (time) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      gsapRef = gsap;
      const sync = () => {
        const locked = LOCKS.some((c) => document.documentElement.classList.contains(c));
        if (locked) lenis.stop(); else lenis.start();
      };
      mo = new MutationObserver(sync);
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
      sync();
    }).catch(() => {});
    return () => {
      cancelled = true;
      if (mo) mo.disconnect();
      if (gsapRef && tick) gsapRef.ticker.remove(tick);
      if (lenis) lenis.destroy();
    };
  }, []);
}
