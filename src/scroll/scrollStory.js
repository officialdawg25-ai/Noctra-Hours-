// Scroll storytelling for the homepage sections below The Emergence hero.
//
// Progressive enhancement: nothing is hidden until GSAP has loaded and the
// `scroll-fx` class is on <html>. With reduced motion, or if anything fails,
// the sections render exactly as before. Native scrolling is never taken over:
// the process sequence uses CSS `position: sticky` inside a taller track, and
// ScrollTrigger only reads scroll position.

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { filamentGeometry, stageForLength } from './filament.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const PIN_QUERY = '(min-width: 1024px) and (min-height: 680px)';

// Elements that reveal once as they enter the viewport. Each entry is a
// selector and the stagger step (seconds) between siblings it matches.
const REVEALS = [
  ['.work-showcase-head .eyebrow, .work-showcase-head h2, .work-showcase-head > p', 0.08],
  ['.industries .section-head .eyebrow, .industries .section-head h2, .industries .section-head > p', 0.08],
  ['.industry-grid > div', 0.05],
  ['.process-preview .section-head .eyebrow, .process-preview .section-head h2, .process-preview .section-head .text-link', 0.08],
  ['.why > .eyebrow, .why > h2', 0.08],
  ['.why-grid > div', 0.09],
  ['.cta > .eyebrow, .cta > h2, .cta > p, .cta > .button, .cta > .hero-actions, .cta > a', 0.08],
];

export function initScrollStory() {
  if (typeof window === 'undefined') return () => {};
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

  gsap.registerPlugin(ScrollTrigger);
  const root = document.documentElement;
  const ctx = gsap.context(() => {});
  const undo = [];

  // 1. One-shot reveals, staggered per group.
  for (const [selector, step] of REVEALS) {
    const els = gsap.utils.toArray(selector);
    els.forEach((el, i) => {
      el.setAttribute('data-story-reveal', '');
      el.style.setProperty('--story-delay', `${(i * step).toFixed(2)}s`);
      undo.push(() => { el.removeAttribute('data-story-reveal'); el.classList.remove('is-in'); el.style.removeProperty('--story-delay'); });
    });
    ctx.add(() => {
      els.forEach((el) => {
        ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => el.classList.add('is-in') });
      });
    });
  }

  // 2. Process: a filament strand draws through the six stages.
  const track = document.querySelector('.process-track');
  const section = track && track.querySelector('.process-preview');
  const svg = track && track.querySelector('.process-filament');
  const strandsGroup = svg && svg.querySelector('.process-filament-strands');
  const head = svg && svg.querySelector('.process-filament-head');
  const cells = track ? Array.from(track.querySelectorAll('.process-grid > div')) : [];
  const counterNum = track && track.querySelector('.process-counter-num');
  const counterName = track && track.querySelector('.process-counter-name');
  const names = cells.map((c) => (c.querySelector('h3') || {}).textContent || '');

  if (track && svg && strandsGroup && cells.length) {
    track.setAttribute('data-story', 'process');
    undo.push(() => {
      track.removeAttribute('data-story');
      track.removeAttribute('data-pinned');
      cells.forEach((c) => c.classList.remove('is-lit', 'is-current'));
      strandsGroup.replaceChildren();
    });

    const mm = gsap.matchMedia();
    ctx.add(() => {
      mm.add(PIN_QUERY, () => {
        track.setAttribute('data-pinned', '');
        let geo = null;
        let paths = [];
        let lastStage = -2;
        const state = { p: 0 };

        const build = () => {
          const grid = track.querySelector('.process-grid');
          const box = svg.getBoundingClientRect();
          const gridBox = grid.getBoundingClientRect();
          const nodes = cells.map((c) => {
            const b = c.getBoundingClientRect();
            return b.left - box.left + 24;
          });
          geo = filamentGeometry({ width: box.width, height: box.height, nodes, gridLeft: gridBox.left - box.left });
          svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
          strandsGroup.replaceChildren();
          paths = geo.strands.map((d, i) => {
            const path = document.createElementNS(SVG_NS, 'path');
            path.setAttribute('d', d);
            path.setAttribute('class', i === 0 ? 'strand strand-main' : 'strand');
            strandsGroup.appendChild(path);
            const len = path.getTotalLength();
            path.style.strokeDasharray = `${len} ${len}`;
            return { path, len };
          });
          geo.nodeLengths = geo.nodeX.map((x) => lengthAtX(paths[0].path, paths[0].len, x));
          geo.nodeX.forEach((x, i) => {
            const dot = document.createElementNS(SVG_NS, 'circle');
            dot.setAttribute('cx', x.toFixed(1));
            dot.setAttribute('cy', geo.nodeY[i].toFixed(1));
            dot.setAttribute('r', '3.2');
            dot.setAttribute('class', 'node');
            strandsGroup.appendChild(dot);
          });
          lastStage = -2;
          render();
        };

        const render = () => {
          if (!geo || !paths.length) return;
          // Hold the finished state over the last 12% of the track.
          const drawn = Math.min(1, state.p / 0.88);
          paths.forEach(({ path, len }, i) => {
            const lag = i === 0 ? 0 : 0.04 * i;
            const t = Math.max(0, Math.min(1, (drawn - lag) / (1 - lag)));
            path.style.strokeDashoffset = String(len * (1 - t));
          });
          const main = paths[0];
          const at = main.len * drawn;
          const pt = main.path.getPointAtLength(Math.max(0.01, at));
          head.setAttribute('cx', pt.x.toFixed(1));
          head.setAttribute('cy', pt.y.toFixed(1));
          head.style.opacity = drawn > 0.002 && drawn < 0.999 ? '1' : '0';

          const stage = stageForLength(geo.nodeLengths, at);
          if (stage !== lastStage) {
            lastStage = stage;
            cells.forEach((c, i) => {
              c.classList.toggle('is-lit', i <= stage);
              c.classList.toggle('is-current', i === stage);
            });
            strandsGroup.querySelectorAll('.node').forEach((n, i) => n.classList.toggle('is-lit', i <= stage));
            const shown = Math.max(0, stage);
            if (counterNum) counterNum.textContent = String(shown + 1).padStart(2, '0');
            if (counterName) counterName.textContent = names[shown] || '';
          }
        };

        build();
        const tween = gsap.to(state, {
          p: 1,
          ease: 'none',
          onUpdate: render,
          scrollTrigger: { trigger: track, start: 'top top', end: 'bottom bottom', scrub: 0.6 },
        });
        ScrollTrigger.addEventListener('refresh', build);

        return () => {
          ScrollTrigger.removeEventListener('refresh', build);
          tween.kill();
          track.removeAttribute('data-pinned');
          cells.forEach((c) => c.classList.remove('is-lit', 'is-current'));
          strandsGroup.replaceChildren();
        };
      });

      // Below the pin breakpoint: stages simply reveal in sequence.
      mm.add(`not all and ${PIN_QUERY}`, () => {
        const triggers = cells.map((c, i) => {
          c.setAttribute('data-story-reveal', '');
          c.style.setProperty('--story-delay', `${((i % 2) * 0.08).toFixed(2)}s`);
          return ScrollTrigger.create({ trigger: c, start: 'top 90%', once: true, onEnter: () => c.classList.add('is-in') });
        });
        return () => {
          triggers.forEach((t) => t.kill());
          cells.forEach((c) => { c.removeAttribute('data-story-reveal'); c.classList.remove('is-in'); c.style.removeProperty('--story-delay'); });
        };
      });
    });
    undo.push(() => mm.revert());
  }

  // 3. Call to action: a soft torch beam sweeps across as it scrolls in.
  const cta = document.querySelector('main .cta');
  if (cta) {
    cta.setAttribute('data-story', 'cta');
    undo.push(() => { cta.removeAttribute('data-story'); cta.style.removeProperty('--torch-x'); cta.style.removeProperty('--torch-o'); });
    ctx.add(() => {
      const torch = { x: 8, o: 0 };
      gsap.to(torch, {
        x: 62,
        o: 1,
        ease: 'none',
        onUpdate: () => {
          cta.style.setProperty('--torch-x', `${torch.x.toFixed(2)}%`);
          cta.style.setProperty('--torch-o', torch.o.toFixed(3));
        },
        scrollTrigger: { trigger: cta, start: 'top 95%', end: 'center 55%', scrub: 0.8 },
      });
    });
  }

  root.classList.add('scroll-fx');
  // Fonts can shift layout after first paint; measure again once they settle.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh()).catch(() => {});

  return () => {
    root.classList.remove('scroll-fx');
    ctx.revert();
    undo.reverse().forEach((fn) => fn());
  };
}

// Length along `path` at which it first reaches horizontal position `x`.
function lengthAtX(path, total, x) {
  let lo = 0;
  let hi = total;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (path.getPointAtLength(mid).x < x) lo = mid;
    else hi = mid;
  }
  return hi;
}
