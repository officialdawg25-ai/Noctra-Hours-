import React from 'react';
import './cmsServices.css';

// Services published in the admin CMS (admin_content, resource "services").
// Renders nothing until the CMS is available and has published services, so
// the page never shows placeholder entries.
const text = (v, max = 400) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const list = (v) => (Array.isArray(v) ? v.map((x) => text(x, 160)).filter(Boolean).slice(0, 12) : []);
const safeHref = (h) => (typeof h === 'string' && ((h.startsWith('/') && !h.startsWith('//')) || /^https:\/\//i.test(h)) ? h : '');

export default function CmsServices({ items }) {
  const services = (Array.isArray(items) ? items : []).filter((s) => s && text(s.title));
  if (!services.length) return null;
  return (
    <section className="cms-services" aria-labelledby="cms-services-title">
      <div className="cms-services-head">
        <p className="story-eyebrow">Services</p>
        <h2 id="cms-services-title" className="cms-services-title">What you can engage us for</h2>
      </div>
      <ol className="cms-services-list">
        {services.map((s, i) => {
          const d = s.data || {};
          const num = text(d.display_number, 6) || String(i + 1).padStart(2, '0');
          const deliverables = list(d.deliverables);
          const scope = list(d.scope);
          const price = d.show_pricing === true ? text(d.pricing, 120) : '';
          const delivery = text(d.estimated_delivery, 80);
          const href = safeHref(d.href);
          const external = /^https:/i.test(href);
          const enquire = '/contact' + (s.slug ? '?service=' + encodeURIComponent(String(s.slug).slice(0, 80)) : '');
          return (
            <li key={s.id || s.slug || i} className="cms-service">
              <span className="cms-service-num">{num}</span>
              <div className="cms-service-main">
                {text(d.tag, 60) && <span className="cms-service-tag">{text(d.tag, 60)}</span>}
                <h3>{text(s.title, 120)}</h3>
                {(text(s.summary) || text(d.description, 900)) && <p>{text(s.summary) || text(d.description, 900)}</p>}
                {(scope.length > 0 || deliverables.length > 0) && (
                  <div className="cms-service-lists">
                    {scope.length > 0 && <div><small>Scope</small><ul>{scope.map((x) => <li key={x}>{x}</li>)}</ul></div>}
                    {deliverables.length > 0 && <div><small>Deliverables</small><ul>{deliverables.map((x) => <li key={x}>{x}</li>)}</ul></div>}
                  </div>
                )}
              </div>
              <div className="cms-service-side">
                {price && <p><small>Pricing</small>{price}</p>}
                {delivery && <p><small>Estimated delivery</small>{delivery}</p>}
                <div className="cms-service-links">
                  {href && <a className="text-link" href={href} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>Learn more</a>}
                  <a className="text-link" href={enquire}>Enquire</a>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
