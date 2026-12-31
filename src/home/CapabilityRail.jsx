import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CAPABILITIES, ENGAGEMENT, PRICE_NOTE, QUOTE_STEPS } from './capabilities.js';
import CapVisual from './CapVisual.jsx';
import { useReducedMotion } from './useScrollScene.js';
import './capabilities.css';
import './capVisual.css';

const SPEED = 34; // px per second
const HASH = '#capability-';

export default function CapabilityRail() {
  const reduced = useReducedMotion();
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const setRef = useRef(null);
  const offset = useRef(0);
  const paused = useRef(false);
  const dragging = useRef(null);
  const nudge = useRef(null);
  const resumeTimer = useRef(0);
  const [open, setOpen] = useState(null); // { cap, from: DOMRect }

  const setWidth = () => (setRef.current ? setRef.current.offsetWidth : 0);
  const apply = () => {
    const w = setWidth();
    if (!w || !trackRef.current) return;
    offset.current = ((offset.current % w) + w) % w;
    trackRef.current.style.transform = `translate3d(${-offset.current}px,0,0)`;
  };

  // continuous motion
  useEffect(() => {
    let raf = 0;
    let last = 0;
    let inView = true;
    const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (viewportRef.current) viewportRef.current.classList.toggle('is-idle', !inView); });
    if (viewportRef.current) io.observe(viewportRef.current);
    const tick = (now) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (nudge.current) {
        const n = nudge.current;
        const t = Math.min(1, (now - n.start) / 520);
        const e = 1 - (1 - t) ** 3;
        offset.current = n.from + n.by * e;
        if (t >= 1) nudge.current = null;
        apply();
      } else if (inView && !document.hidden && !paused.current && !dragging.current && !reduced) {
        offset.current += SPEED * dt;
        apply();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const ro = new ResizeObserver(apply);
    if (setRef.current) ro.observe(setRef.current);
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); };
  }, [reduced]);

  const pauseFor = (ms) => {
    paused.current = true;
    window.clearTimeout(resumeTimer.current);
    if (ms) resumeTimer.current = window.setTimeout(() => { paused.current = false; }, ms);
  };

  const step = (dir) => {
    const card = setRef.current && setRef.current.firstElementChild;
    if (!card) return;
    const gap = parseFloat(getComputedStyle(setRef.current).columnGap) || 0;
    nudge.current = { from: offset.current, by: dir * (card.offsetWidth + gap), start: performance.now() };
    pauseFor(4000);
  };

  // drag / swipe
  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    if (e.pointerType !== 'mouse') paused.current = true;
    dragging.current = { x: e.clientX, y: e.clientY, start: offset.current, moved: false, id: e.pointerId, axis: null };
  };
  const onPointerMove = (e) => {
    const d = dragging.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.axis && Math.hypot(dx, dy) > 6) {
      d.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (d.axis === 'x') viewportRef.current.setPointerCapture(e.pointerId);
    }
    if (d.axis === 'y') { dragging.current = null; return; }
    if (d.axis === 'x') {
      d.moved = true;
      offset.current = d.start - dx;
      apply();
    }
  };
  const onPointerUp = (e) => {
    const d = dragging.current;
    const swallowClick = () => {
      const stop = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
      window.addEventListener('click', stop, { capture: true, once: true });
      window.setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 350);
    };
    if (d && d.moved) swallowClick(); // the click that ends a drag is not a selection
    else if (d && e.type === 'pointerup' && e.pointerType !== 'mouse') {
      // A tap on a moving rail: open the card under the finger directly, since
      // the browser's synthesised click can land on the track instead.
      const btn = e.target.closest && e.target.closest('.cap-card');
      if (btn && !btn.closest('[inert]')) {
        swallowClick();
        const cap = CAPABILITIES.find((c) => btn.getAttribute('data-cap') === c.id);
        if (cap) openCap(cap, btn.getBoundingClientRect());
      }
    }
    dragging.current = null;
    if (e.pointerType !== 'mouse') pauseFor(3000);
  };

  // keep a focused card inside the viewport
  const onFocusCard = (e) => {
    paused.current = true;
    const vp = viewportRef.current;
    const card = e.currentTarget;
    if (!vp) return;
    const v = vp.getBoundingClientRect();
    const r = card.getBoundingClientRect();
    if (r.left < v.left || r.right > v.right) {
      offset.current += r.left - v.left - 24;
      apply();
    }
  };

  // detail screen + history
  const openCap = useCallback((cap, from, push = true) => {
    setOpen({ cap, from });
    if (push) window.history.pushState({ capability: cap.id }, '', HASH + cap.id);
  }, []);
  const closeCap = useCallback(() => {
    if (window.history.state && window.history.state.capability) window.history.back();
    else { setOpen(null); if (window.location.hash.startsWith(HASH)) window.history.replaceState(null, '', window.location.pathname + window.location.search); }
  }, []);
  useEffect(() => {
    const fromHash = () => {
      const id = window.location.hash.startsWith(HASH) ? window.location.hash.slice(HASH.length) : '';
      const cap = CAPABILITIES.find((c) => c.id === id);
      setOpen(cap ? { cap, from: null } : null);
    };
    fromHash();
    window.addEventListener('popstate', fromHash);
    return () => window.removeEventListener('popstate', fromHash);
  }, []);

  const card = (cap, i, clone) => (
    <button
      key={cap.id}
      type="button"
      data-cap={cap.id}
      className="cap-card"
      tabIndex={clone ? -1 : 0}
      onFocus={clone ? undefined : onFocusCard}
      onBlur={() => { paused.current = false; }}
      onClick={(e) => openCap(cap, e.currentTarget.getBoundingClientRect())}
      aria-label={clone ? undefined : `${cap.title}: ${cap.summary} Open details`}
    >
      <CapVisual kind={cap.visual} />
      <span className="cap-card-kicker">{cap.kicker}</span>
      <span className="cap-card-title">{cap.title}</span>
      <span className="cap-card-problem">{cap.problem}</span>
      <span className="cap-card-open">Explore <i aria-hidden="true" /></span>
    </button>
  );

  return (
    <section className="cap-rail-section" id="capabilities" aria-labelledby="cap-rail-title">
      <div className="cap-rail-head">
        <div>
          <div className="eyebrow"><span />CAPABILITIES</div>
          <h2 id="cap-rail-title">Technology, applied<br />with purpose<span>.</span></h2>
        </div>
        <div className="cap-rail-aside">
          <p>From customer-facing digital experiences to the systems behind everyday operations, we design and engineer technology around the way your business works.</p>
          <div className="cap-rail-controls">
            <button type="button" className="round-btn" onClick={() => step(-1)} aria-label="Previous capability"><i className="chev chev-left" /></button>
            <button type="button" className="round-btn" onClick={() => step(1)} aria-label="Next capability"><i className="chev" /></button>
          </div>
        </div>
      </div>
      <div
        className="cap-rail-viewport"
        ref={viewportRef}
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') paused.current = true; }}
        onPointerLeave={(e) => { if (e.pointerType === 'mouse') paused.current = false; }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div className="cap-rail-track" ref={trackRef}>
          <div className="cap-rail-set" ref={setRef} role="list" aria-label="Capabilities">
            {CAPABILITIES.map((c, i) => <div role="listitem" key={c.id} className="cap-item">{card(c, i, false)}</div>)}
          </div>
          <div className="cap-rail-set" aria-hidden="true" inert>
            {CAPABILITIES.map((c, i) => <div key={c.id} className="cap-item">{card(c, i, true)}</div>)}
          </div>
        </div>
      </div>
      {open && <CapabilityScreen cap={open.cap} from={open.from} onClose={closeCap} onSwitch={(c) => { window.history.replaceState({ capability: c.id }, '', HASH + c.id); setOpen({ cap: c, from: null }); }} />}
    </section>
  );
}

function CapabilityScreen({ cap, from, onClose, onSwitch }) {
  const ref = useRef(null);
  const bodyRef = useRef(null);
  const [closing, setClosing] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    const d = ref.current;
    if (!d) return undefined;
    if (from) {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      d.style.setProperty('--from', `inset(${from.top}px ${vw - from.right}px ${vh - from.bottom}px ${from.left}px round 22px)`);
    } else d.style.setProperty('--from', 'inset(8% 8% 8% 8% round 22px)');
    if (!d.open) d.showModal();
    document.documentElement.classList.add('cap-screen-open');
    requestAnimationFrame(() => d.classList.add('is-open'));
    return () => document.documentElement.classList.remove('cap-screen-open');
  }, [from]);

  useEffect(() => { if (bodyRef.current) bodyRef.current.scrollTop = 0; }, [cap]);

  const close = () => {
    if (closing) return;
    setClosing(true);
    const d = ref.current;
    if (d) d.classList.remove('is-open');
    window.setTimeout(onClose, reduced ? 0 : 380);
  };

  const idx = CAPABILITIES.findIndex((c) => c.id === cap.id);
  const next = CAPABILITIES[(idx + 1) % CAPABILITIES.length];
  const contactHref = '/contact?service=' + encodeURIComponent(cap.contactService);

  return (
    <dialog ref={ref} className="cap-screen" aria-labelledby="cap-screen-title" onCancel={(e) => { e.preventDefault(); close(); }}>
      <div className="cap-screen-bar">
        <button type="button" className="round-btn" onClick={close} aria-label="Close and return to capabilities"><i className="chev chev-left" /></button>
        <span className="cap-screen-crumb">Capabilities <b>/</b> {cap.title}</span>
        <button type="button" className="round-btn cap-screen-x" onClick={close} aria-label="Close"><i className="x" /></button>
      </div>
      <div className="cap-screen-body" ref={bodyRef} data-lenis-prevent>
        <header className="cap-screen-hero">
          <div>
            <span className="cap-screen-kicker">{cap.kicker}</span>
            <h2 id="cap-screen-title">{cap.title}</h2>
            <p className="cap-screen-summary">{cap.summary}</p>
            <div className="cap-screen-actions">
              <a className="button" href={contactHref}>Discuss {cap.title.toLowerCase()} <span>↗</span></a>
            </div>
          </div>
          <figure>
            <CapVisual kind={cap.visual} large />
            <figcaption>Illustrative interface — not client work.</figcaption>
          </figure>
        </header>

        <div className="cap-screen-grid">
          <section><h3>The business problem</h3><p>{cap.problem}</p></section>
          <section><h3>Why it matters</h3><p>{cap.why}</p></section>
          <section><h3>Who it is for</h3><p>{cap.who}</p></section>
        </div>

        {cap.example && (
          <section className="cap-screen-example">
            <h3>Website or application?</h3>
            <div>{cap.example.map(([t, d]) => <p key={t}><strong>{t}</strong>{d}</p>)}</div>
          </section>
        )}

        <div className="cap-screen-two">
          <section>
            <h3>What we can build</h3>
            <ul className="cap-list">{cap.builds.map((b) => <li key={b}>{b}</li>)}</ul>
          </section>
          <section>
            <h3>How it works</h3>
            <ol className="cap-how">{cap.how.map((b) => <li key={b}>{b}</li>)}</ol>
          </section>
        </div>

        <section className="cap-screen-engage">
          <h3>How the engagement works</h3>
          <ol>{ENGAGEMENT.map(([t, d], i) => <li key={t}><span>{String(i + 1).padStart(2, '0')}</span><strong>{t}</strong><p>{d}</p></li>)}</ol>
        </section>

        <div className="cap-screen-two">
          <section>
            <h3>What you receive</h3>
            <ul className="cap-list">{cap.receive.map((b) => <li key={b}>{b}</li>)}</ul>
          </section>
          <section>
            <h3>Scope considerations</h3>
            <ul className="cap-list cap-list-muted">{cap.scope.map((b) => <li key={b}>{b}</li>)}</ul>
          </section>
        </div>

        <div className="cap-screen-two">
          <section>
            <h3>How to request a quotation</h3>
            <ol className="cap-how">{QUOTE_STEPS.map((b) => <li key={b}>{b}</li>)}</ol>
          </section>
          <section className="cap-price">
            <h3>Pricing</h3>
            <span className="cap-price-label">{cap.pricing.label}</span>
            <strong className="cap-price-amount">{cap.pricing.amount || 'Quoted on scope'}</strong>
            <p>{cap.pricing.detail}</p>
            <p className="cap-price-note">{PRICE_NOTE}</p>
          </section>
        </div>

        <footer className="cap-screen-foot">
          <div>
            <h3>Ready to talk about {cap.title.toLowerCase()}?</h3>
            <p>Tell us about your business and what you want to build. We reply with next steps, not a sales script.</p>
          </div>
          <div className="cap-screen-actions">
            <a className="button" href={contactHref}>Start a project <span>↗</span></a>
            <button type="button" className="text-link as-button" onClick={() => onSwitch(next)}>Next: {next.title}</button>
          </div>
        </footer>
      </div>
    </dialog>
  );
}
