import React, { useState } from 'react';
import { NoctraWordmark } from '../../brand/NoctraMark.jsx';

// SECTION 08 — THE ECOSYSTEM. Only ventures whose relationship to Noctra Hours
// and public presentation material are confirmed get a profile. The remaining
// names are listed as part of the ecosystem (as stated by the owner) without
// any classification, description or status claims.

const PROFILES = [
  {
    id: 'noctra-hours',
    name: 'Noctra Hours',
    relationship: 'The studio',
    status: 'Operating — Giyani, Limpopo, South Africa',
    what: 'An independent digital development studio: strategy, design, engineering and care for websites, e-commerce, digital systems and applications.',
    problem: 'Growing businesses often run on disconnected tools and manual processes that hold them back.',
    solution: 'Understanding the business first, then designing and engineering the infrastructure it needs — and supporting it after launch.',
    tech: 'This website: React and Vite, a Three.js scene, Cloudflare Pages with serverless functions, and an enquiry pipeline built with spam protection and rate limiting.',
  },
];

const NAMES = ['VYBE', 'The CozyWash', 'DAWG Clothing', 'Ocean Breeze', 'AI Pulse Grow', 'Learnora'];

export default function Ecosystem() {
  const [open, setOpen] = useState(null);
  const p = PROFILES.find(x => x.id === open);
  return (
    <section className="story ecosystem" aria-labelledby="eco-title">
      <div className="story-inner">
        <div className="opp-head">
          <div>
            <p className="story-eyebrow">The ecosystem</p>
            <h2 id="eco-title" className="story-title">Ideas take shape. <span>Businesses move forward.</span></h2>
          </div>
          <p className="story-lead">A growing digital ecosystem connected by technology, experimentation and entrepreneurial thinking.</p>
        </div>

        <div className="eco-grid">
          {PROFILES.map(x => (
            <button key={x.id} type="button" className={'eco-card is-profile' + (open === x.id ? ' on' : '')} aria-expanded={open === x.id} aria-controls="eco-detail" onClick={() => setOpen(o => (o === x.id ? null : x.id))}>
              <NoctraWordmark className="eco-logo" />
              <span className="eco-rel">{x.relationship}</span>
              <span className="eco-more">{open === x.id ? 'Close profile' : 'View profile'}</span>
            </button>
          ))}
          {NAMES.map(n => (
            <div key={n} className="eco-card is-name"><span className="eco-name">{n}</span></div>
          ))}
        </div>

        {p && (
          <div className="eco-detail" id="eco-detail">
            <dl>
              <div><dt>Relationship</dt><dd>{p.relationship}</dd></div>
              <div><dt>Status</dt><dd>{p.status}</dd></div>
              <div><dt>What it is</dt><dd>{p.what}</dd></div>
              <div><dt>The problem it addresses</dt><dd>{p.problem}</dd></div>
              <div><dt>The digital solution</dt><dd>{p.solution}</dd></div>
              <div><dt>Technology</dt><dd>{p.tech}</dd></div>
            </dl>
          </div>
        )}
        <p className="eco-note">Each venture's profile — its relationship to the studio, what it does and its current status — is published once that information is confirmed and its public material is ready.</p>
      </div>
    </section>
  );
}
