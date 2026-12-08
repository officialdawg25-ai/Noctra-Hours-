import React from 'react';

// SECTION 09 — ENGINEERING PRINCIPLES, plus a plain-language glossary of what
// sits behind an interface. No certifications or guarantees are claimed.

const PRINCIPLES = [
  ['Architecture before unnecessary complexity', 'We choose the simplest structure that genuinely meets the requirement — complexity is added only when it earns its place.'],
  ['Performance and efficient infrastructure', 'Fast pages and responsive applications respect your customers\' time and data, especially on mobile networks.'],
  ['Security and responsible data handling', 'Access is limited to the people who need it, secrets stay on the server, and we collect only the information a process requires.'],
  ['Accessibility and responsive experiences', 'Interfaces work with keyboards, screen readers and every screen size, because customers use all of them.'],
  ['Maintainability and scalable foundations', 'Code and content are organised so the solution can be understood, maintained and extended — not rebuilt.'],
  ['Integrations that serve real needs', 'We connect tools when it removes real work or risk, not because an integration is available.'],
  ['Testing and quality assurance', 'Features are tested on real devices and browsers, end to end, before anything reaches your customers.'],
  ['Responsible technology selection', 'Tools are chosen for fit, cost of ownership and longevity — with the trade-offs explained to you.'],
];

const CONCEPTS = [
  ['Hosting & deployment', 'Hosting is where your website or application runs. Deployment is the controlled process of publishing a new version there, ideally with a way to roll back if something goes wrong.'],
  ['Databases', 'A database stores structured information — customers, orders, bookings — so it can be searched, updated and reported on reliably, instead of living in separate files.'],
  ['Authentication', 'Authentication confirms who someone is when they sign in. Authorisation then decides what they are allowed to see and do once they are inside.'],
  ['APIs', 'An API is a defined way for two systems to exchange information — for example, your store asking a payment provider whether a payment succeeded.'],
  ['Cloud infrastructure', 'Computing, storage and networking rented from providers rather than owned servers. It scales with demand, but usage-based costs need to be planned.'],
  ['Content delivery', 'A content delivery network keeps copies of your site\'s files in locations closer to visitors, so pages load faster wherever people are.'],
  ['Backups', 'Copies of data and configuration kept separately, so information can be restored after a mistake or failure. A backup is only useful if restoring it has been tested.'],
  ['Monitoring', 'Automated checks that notice when something is slow, failing or unavailable — ideally before customers do.'],
  ['Data protection', 'Handling personal information lawfully and carefully: collecting only what is needed, storing it securely and controlling who can access it. In South Africa, POPIA sets the obligations.'],
];

export default function Principles() {
  return (
    <section className="story principles" aria-labelledby="principles-title">
      <div className="story-inner">
        <div className="opp-head">
          <div>
            <p className="story-eyebrow">Engineering principles</p>
            <h2 id="principles-title" className="story-title">Built for the real world. <span>Designed for what comes next.</span></h2>
          </div>
          <p className="story-lead">What customers see is the interface. What keeps it fast, secure and dependable is the engineering behind it. These principles guide every decision we make there.</p>
        </div>

        <ul className="pr-list">
          {PRINCIPLES.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}
        </ul>

        <div className="pr-glossary">
          <div className="pr-glossary-head">
            <h3>Behind the interface</h3>
            <p>Plain-language explanations of the parts of digital infrastructure you do not see — but rely on.</p>
          </div>
          <div className="pr-concepts">
            {CONCEPTS.map(([t, d]) => (
              <details key={t}>
                <summary><span>{t}</span><i aria-hidden="true" /></summary>
                <p>{d}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
