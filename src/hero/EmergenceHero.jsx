import React, { useEffect, useRef } from 'react';
import { EmergenceRenderer, detectTier } from './emergence/renderer.js';
import { T, lerp } from './emergence/timeline.js';
import './emergence.css';

// SECTION 01 — THE EMERGENCE
// Strands enter from the right, construct a filament hand, the palm opens, a light
// forms, and a controlled flash reveals the NOCTRA HOURS identity.
export default function EmergenceHero() {
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const brandRef = useRef(null);
  const engineRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    const brand = brandRef.current;
    if (!section || !canvas || !brand) return undefined;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const setPhase = (phase) => { section.dataset.phase = phase; };
    let center = null;
    let brandDone = false;

    const measure = () => {
      const prev = brand.style.transform;
      brand.style.transform = 'none';
      const r = brand.getBoundingClientRect();
      const s = section.getBoundingClientRect();
      brand.style.transform = prev;
      center = { x: r.left + r.width / 2 - s.left, y: r.top + r.height / 2 - s.top, w: r.width };
    };

    // Brand lockup: emerges at the palm light, then glides into the hero composition.
    const onFrame = ({ light, reveal, mobile }) => {
      if (reveal.glide >= 1) {
        if (!brandDone) {
          brand.style.transform = '';
          brand.style.opacity = '1';
          brand.style.filter = '';
          brand.style.willChange = 'auto';
          brandDone = true;
        }
        return;
      }
      brandDone = false;
      if (reveal.brand <= 0) {
        brand.style.opacity = '0';
        return;
      }
      if (!center) measure();
      const maxScale = mobile ? Math.min(1.15, (section.clientWidth * 0.92) / center.w) : 1.45;
      const scale = lerp(maxScale * lerp(0.86, 1, reveal.brand), 1, reveal.glide);
      const k = 1 - reveal.glide;
      // keep the brand just above the light so the palm stays visible beneath it
      const tx = (light.x - center.x) * k;
      const ty = (light.y - center.y - (mobile ? 0 : 6)) * k;
      brand.style.willChange = 'transform, opacity, filter';
      brand.style.opacity = String(reveal.brand);
      brand.style.filter = reveal.brand < 1 ? `blur(${((1 - reveal.brand) * 9).toFixed(2)}px)` : '';
      brand.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
    };

    let engine;
    try {
      engine = new EmergenceRenderer(canvas, { reduced, onFrame, onPhase: setPhase });
      engine.tierName = detectTier(section.clientWidth);
      engineRef.current = engine;
    } catch (err) {
      // Animation unavailable: present the final composition immediately.
      section.dataset.mode = 'static';
      setPhase('settled');
      return undefined;
    }
    if (reduced) section.dataset.mode = 'static';

    const resize = () => {
      center = null;
      engine.resize(section.clientWidth, section.clientHeight);
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(section);
    else window.addEventListener('resize', resize);

    // Pause entirely when the hero is off-screen.
    let io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(([entry]) => engine.setVisible(entry.isIntersecting), { threshold: 0.02 });
      io.observe(section);
    } else {
      engine.start();
    }
    return () => {
      if (io) io.disconnect();
      if (ro) ro.disconnect();
      else window.removeEventListener('resize', resize);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const skip = () => {
    if (engineRef.current) engineRef.current.seek(T.settle + 0.6);
  };
  const scrollOn = () => {
    const s = sectionRef.current;
    if (!s) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: s.offsetTop + s.offsetHeight, behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <section ref={sectionRef} className="emergence" data-phase="dark" aria-labelledby="emergence-title">
      <div className="emergence-atmosphere" aria-hidden="true"><div className="emergence-grid" /></div>
      <canvas ref={canvasRef} className="emergence-canvas" aria-hidden="true" />
      <div className="emergence-copy">
        <div ref={brandRef} className="emergence-brand" role="img" aria-label="Noctra Hours — Digital Development Studio">
          <span className="emergence-mark" aria-hidden="true">N<span>·</span>H</span>
          <span className="emergence-wordmark" aria-hidden="true">NOCTRA HOURS<small>DIGITAL DEVELOPMENT STUDIO</small></span>
        </div>
        <h1 id="emergence-title" className="emergence-title">
          <span className="emergence-line"><span>Digital infrastructure</span></span>{' '}
          <span className="emergence-line"><span>for <em>ambitious businesses.</em></span></span>
        </h1>
        <p className="emergence-sub">Strategy, design and engineering for digital experiences built to move your business forward.</p>
        <div className="emergence-actions">
          <a href="/contact" className="button">Start a project <span>↗</span></a>
          <a href="/services" className="text-link">Explore our capabilities <span>↗</span></a>
        </div>
      </div>
      <button type="button" className="emergence-skip" onClick={skip}>Skip intro</button>
      <button type="button" className="emergence-scroll" onClick={scrollOn} aria-label="Scroll to continue">
        <span>SCROLL</span><i aria-hidden="true" />
      </button>
    </section>
  );
}
