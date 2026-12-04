import React, { useEffect, useRef } from 'react';
import { T } from './emergence/timeline.js';
import './emergence.css';

const HAND_SRC = '/hero/hand.webp';

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

// SECTION 01 — THE EMERGENCE
// The supplied hand graphic is traced into existence strand by strand (right → left),
// a light forms in its palm, flashes, and becomes a torch that reveals NOCTRA HOURS.
export default function EmergenceHero() {
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const nameRef = useRef(null);
  const litRef = useRef(null);
  const engineRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    const name = nameRef.current;
    const lit = litRef.current;
    if (!section || !canvas || !name || !lit) return undefined;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const setPhase = (phase) => { section.dataset.phase = phase; };
    const goStatic = () => {
      section.dataset.mode = 'static';
      setPhase('settled');
    };
    let cancelled = false;
    let cleanup = () => {};

    // The torch: a pool of light that uncovers the brand name as it passes.
    const onFrame = ({ spot }) => {
      if (!spot) {
        lit.style.opacity = '0';
        return;
      }
      lit.style.opacity = '1';
      lit.style.setProperty('--mx', `${spot.x.toFixed(1)}px`);
      lit.style.setProperty('--my', `${spot.y.toFixed(1)}px`);
      lit.style.setProperty('--mr', `${spot.r.toFixed(1)}px`);
    };

    // Give the animation a moment to load its assets; otherwise show the finished hero.
    const timeout = window.setTimeout(() => { if (!engineRef.current) { cancelled = true; goStatic(); } }, 6000);

    Promise.all([import('./emergence/renderer.js'), import('./emergence/handTrace.js'), loadImage(HAND_SRC)])
      .then(([{ EmergenceRenderer }, trace, image]) => {
        if (cancelled) return;
        window.clearTimeout(timeout);
        const engine = new EmergenceRenderer(canvas, {
          image, strands: trace.STRANDS, nodes: trace.NODES, Q: trace.Q, aspect: trace.ASPECT, reduced, onFrame, onPhase: setPhase
        });
        engineRef.current = engine;
        if (reduced) section.dataset.mode = 'static';
        section.dataset.ready = 'true';

        const measure = () => {
          const s = section.getBoundingClientRect();
          const r = name.getBoundingClientRect();
          engine.setTarget({ x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height });
        };
        const resize = () => {
          engine.resize(section.clientWidth, section.clientHeight);
          measure();
        };
        resize();
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (engineRef.current) measure(); });
        const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
        if (ro) ro.observe(section);
        else window.addEventListener('resize', resize);
        let io = null;
        if ('IntersectionObserver' in window) {
          io = new IntersectionObserver(([entry]) => engine.setVisible(entry.isIntersecting), { threshold: 0.02 });
          io.observe(section);
        } else {
          engine.start();
        }
        cleanup = () => {
          if (io) io.disconnect();
          if (ro) ro.disconnect();
          else window.removeEventListener('resize', resize);
          engine.destroy();
          engineRef.current = null;
        };
      })
      .catch(() => { if (!cancelled) { cancelled = true; window.clearTimeout(timeout); goStatic(); } });

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      cleanup();
    };
  }, []);

  const skip = () => {
    if (engineRef.current) engineRef.current.seek(T.settle + 0.6);
    else if (sectionRef.current) { sectionRef.current.dataset.mode = 'static'; sectionRef.current.dataset.phase = 'settled'; }
  };
  const scrollOn = () => {
    const s = sectionRef.current;
    if (!s) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: s.offsetTop + s.offsetHeight, behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <section ref={sectionRef} className="emergence" data-phase="dark" aria-labelledby="emergence-title">
      <div className="emergence-atmosphere" aria-hidden="true" />
      <canvas ref={canvasRef} className="emergence-canvas" aria-hidden="true" />
      <div className="emergence-copy">
        <div ref={nameRef} className="emergence-name" role="img" aria-label="Noctra Hours — Digital Development Studio">
          <div className="emergence-name-ghost" aria-hidden="true">
            <span className="emergence-name-word">NOCTRA HOURS</span>
            <span className="emergence-name-studio">DIGITAL DEVELOPMENT STUDIO</span>
          </div>
          <div ref={litRef} className="emergence-name-lit" aria-hidden="true">
            <span className="emergence-name-word">NOCTRA HOURS</span>
            <span className="emergence-name-studio">DIGITAL DEVELOPMENT STUDIO</span>
          </div>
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
