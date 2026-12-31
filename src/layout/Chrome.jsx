import React, { useEffect, useRef, useState } from 'react';
import NoctraMark, { NoctraWordmark } from '../brand/NoctraMark.jsx';
import { CAPABILITIES } from '../home/capabilities.js';
import './chrome.css';

export const NAV = [
  ['Studio', '/about'],
  ['Capabilities', '/services'],
  ['Industries', '/industries'],
  ['Work', '/work'],
  ['Insights', '/insights'],
];

const isCurrent = (href, path) => path === href || (href !== '/' && path.startsWith(href + '/'));

// CMS navigation, when published, replaces the default links (same-site paths only).
export function navFromCms(cms) {
  const items = cms && cms.cms_available === true && Array.isArray(cms.navigation) ? cms.navigation : [];
  const links = items.map((item) => [item.label || item.title, item.href || '/']).filter(([n, h]) => n && typeof h === 'string' && h.startsWith('/') && !h.startsWith('//'));
  return links.length ? links : NAV;
}

export function SiteHeader({ path = '/', overlay = false, nav = NAV }) {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(!overlay);
  const toggleRef = useRef(null);
  const firstLinkRef = useRef(null);

  useEffect(() => {
    if (!overlay) { setSolid(true); return undefined; }
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [overlay]);

  useEffect(() => {
    if (!open) return undefined;
    document.documentElement.classList.add('menu-lock');
    const t = window.setTimeout(() => firstLinkRef.current && firstLinkRef.current.focus(), 60);
    const onKey = (e) => {
      if (e.key === 'Escape') { setOpen(false); toggleRef.current && toggleRef.current.focus(); }
      if (e.key === 'Tab') {
        const menu = document.getElementById('site-menu');
        const items = menu ? [toggleRef.current, ...menu.querySelectorAll('a,button')].filter(Boolean) : [];
        if (!items.length) return;
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => { window.clearTimeout(t); document.removeEventListener('keydown', onKey); document.documentElement.classList.remove('menu-lock'); };
  }, [open]);

  // In-page anchors inside the menu should close it.
  const close = () => setOpen(false);

  return (
    <header className={'site-header' + (solid || open ? ' is-solid' : '') + (open ? ' is-open' : '')}>
      <a href="/" className="sh-brand" aria-label="Noctra Hours — home">
        <NoctraMark className="sh-mark" />
        <NoctraWordmark className="sh-word" />
      </a>
      <nav className="sh-nav" aria-label="Primary">
        {nav.map(([n, h]) => <a key={h} href={h} aria-current={isCurrent(h, path) ? 'page' : undefined}>{n}</a>)}
      </nav>
      <div className="sh-actions">
        <a className="nav-cta sh-cta" href="/contact">Start a project <span aria-hidden="true" /></a>
        <button ref={toggleRef} type="button" className="sh-toggle" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(o => !o)}>
          <span className="sh-toggle-label">{open ? 'Close' : 'Menu'}</span>
          <span className="sh-burger" aria-hidden="true"><i /><i /></span>
        </button>
      </div>

      <div id="site-menu" className="sh-menu" hidden={!open} data-lenis-prevent>
        <div className="sh-menu-inner">
          <nav className="sh-menu-main" aria-label="Menu">
            <a href="/" ref={firstLinkRef} onClick={close} aria-current={path === '/' ? 'page' : undefined}><span>00</span>Home</a>
            {nav.map(([n, h], i) => <a key={h} href={h} onClick={close} aria-current={isCurrent(h, path) ? 'page' : undefined} style={{ '--i': i + 1 }}><span>{String(i + 1).padStart(2, '0')}</span>{n}</a>)}
            <a href="/process" onClick={close} style={{ '--i': 6 }}><span>06</span>Process</a>
          </nav>
          <div className="sh-menu-side">
            <p className="sh-menu-label">Capabilities</p>
            <ul>{CAPABILITIES.map(c => <li key={c.id}><a href={'/services#capability-' + c.id} onClick={close}>{c.title}</a></li>)}</ul>
            <a className="button" href="/contact" onClick={close}>Start a project <span aria-hidden="true" /></a>
            <p className="sh-menu-loc">Giyani, Limpopo, South Africa</p>
          </div>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter({ config = {} }) {
  const year = new Date().getFullYear();
  const socials = Array.isArray(config.socialLinks) ? config.socialLinks.filter(s => s && s.url && s.label) : [];
  return (
    <footer className="site-footer">
      <div className="sf-top">
        <div className="sf-brand">
          <a href="/" className="sf-logo" aria-label="Noctra Hours — home">
            <NoctraMark className="sf-mark" />
            <NoctraWordmark className="sf-word" />
          </a>
          <p>Digital infrastructure for ambitious businesses.</p>
        </div>
        <a className="button sf-start" href="/contact">Start a project <span aria-hidden="true" /></a>
      </div>
      <nav className="sf-cols" aria-label="Footer">
        <div>
          <p className="sf-h">Explore</p>
          <a href="/about">Studio</a><a href="/services">Capabilities</a><a href="/industries">Industries</a>
          <a href="/work">Work</a><a href="/process">Process</a><a href="/insights">Insights</a>
        </div>
        <div>
          <p className="sf-h">Services</p>
          {CAPABILITIES.map(c => <a key={c.id} href={'/services#capability-' + c.id}>{c.title}</a>)}
        </div>
        <div>
          <p className="sf-h">Connect</p>
          <a href="/contact">Start a project</a>
          {config.contactEmail && <a href={'mailto:' + config.contactEmail}>{config.contactEmail}</a>}
          {config.whatsappUrl && <a href={config.whatsappUrl} target="_blank" rel="noreferrer">WhatsApp</a>}
          {socials.map(s => <a key={s.url} href={s.url} target="_blank" rel="noreferrer">{s.label}</a>)}
        </div>
        <div>
          <p className="sf-h">Studio</p>
          <span>Giyani</span><span>Limpopo</span><span>South Africa</span>
        </div>
        <div>
          <p className="sf-h">Legal</p>
          <a href="/privacy-policy">Privacy</a><a href="/terms-of-service">Terms</a>
        </div>
      </nav>
      <div className="sf-bottom">
        <span>© {year} Noctra Hours</span>
        <span>Strategy · Design · Engineering</span>
      </div>
    </footer>
  );
}
