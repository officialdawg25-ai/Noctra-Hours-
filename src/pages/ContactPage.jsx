import React, { useEffect, useRef, useState } from 'react';
import { CAPABILITIES } from '../home/capabilities.js';
import { INDUSTRIES } from '../home/story/industries.js';
import './contact.css';

const PROJECT_TYPES = [...CAPABILITIES.map(c => c.contactService), 'Not sure yet'];
const PROJECT_LABEL = Object.fromEntries(CAPABILITIES.map(c => [c.contactService, c.title]));
const BUDGETS = ['Under R3,500', 'R3,500 – R5,500', 'R5,500 – R8,500', 'R8,500 – R12,000', 'R12,000 – R25,000', 'R25,000+', 'Not sure yet'];
const TIMELINES = ['As soon as possible', 'Within 1 month', '1–3 months', '3–6 months', 'Planning / research'];

// Older links used ?service=Web development etc.
const LEGACY = { 'Web development': 'Website development', 'E-commerce': 'E-commerce development', 'Website care': 'Ongoing care' };

function initialFromQuery() {
  if (typeof window === 'undefined') return {};
  const q = new URLSearchParams(window.location.search);
  let service = q.get('service') || '';
  service = LEGACY[service] || service;
  const industry = q.get('industry') || '';
  return {
    project_type: PROJECT_TYPES.includes(service) ? service : '',
    industry: INDUSTRIES.some(i => i.name === industry) ? industry : '',
  };
}

const RULES = {
  full_name: v => (v.trim().length >= 2 ? '' : 'Please enter your name.'),
  email: v => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Please enter a valid email address.'),
  whatsapp: v => (!v.trim() || /^[+()\d\s-]{7,20}$/.test(v.trim()) ? '' : 'Please enter a valid contact number, or leave it blank.'),
  project_type: v => (v ? '' : 'Please choose a project type.'),
  project_description: v => (v.trim().length >= 20 ? '' : 'Please describe your requirements in at least 20 characters.'),
  privacy_consent: v => (v ? '' : 'Please confirm you have read the privacy information.'),
};

export default function ContactPage({ config = {} }) {
  const [state, setState] = useState('idle');
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [initial] = useState(initialFromQuery);
  const siteKey = config.turnstileSiteKey || '';
  const formReady = Boolean(config.enquiryFormReady && siteKey);
  const turnstileRef = useRef(null);
  const formRef = useRef(null);

  useEffect(() => {
    if (!formReady) return undefined;
    if (!document.querySelector('script[data-turnstile]')) {
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true; s.defer = true; s.dataset.turnstile = '1';
      document.head.appendChild(s);
    }
    const timer = setInterval(() => {
      if (window.turnstile && turnstileRef.current && !turnstileRef.current.dataset.rendered) {
        window.turnstile.render(turnstileRef.current, { sitekey: siteKey, theme: 'dark' });
        turnstileRef.current.dataset.rendered = 'true';
        clearInterval(timer);
      }
    }, 250);
    return () => clearInterval(timer);
  }, [siteKey, formReady]);

  const validate = (form) => {
    const out = {};
    for (const [k, fn] of Object.entries(RULES)) {
      const el = form.elements[k];
      const v = el ? (el.type === 'checkbox' ? el.checked : el.value) : '';
      const msg = fn(v);
      if (msg) out[k] = msg;
    }
    return out;
  };

  const onBlur = (e) => {
    const k = e.target.name;
    if (!RULES[k] || !errors[k]) return;
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setErrors(prev => ({ ...prev, [k]: RULES[k](v) }));
  };

  async function submit(e) {
    e.preventDefault();
    const formElement = e.currentTarget;
    const found = validate(formElement);
    setErrors(found);
    const firstBad = Object.keys(RULES).find(k => found[k]);
    if (firstBad) { formElement.elements[firstBad]?.focus(); return; }
    if (!formReady) { setState('error'); setError('Your details look complete, but online submission is not available yet — secure submission is still being configured. Nothing has been sent.'); return; }
    const form = new FormData(formElement);
    const payload = Object.fromEntries(form.entries());
    payload.privacy_consent = form.get('privacy_consent') === 'on';
    payload.turnstile_token = form.get('cf-turnstile-response') || '';
    if (!payload.turnstile_token) { setState('error'); setError('Please complete the verification check.'); return; }
    setState('sending'); setError('');
    try {
      const r = await fetch('/api/enquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || !data.ok) throw new Error(data.error || 'Your enquiry could not be submitted. Please try again.');
      setState('success');
      formElement.reset();
      if (window.turnstile && turnstileRef.current) window.turnstile.reset(turnstileRef.current);
    } catch (err) {
      setError(err.message); setState('error');
      if (window.turnstile && turnstileRef.current) window.turnstile.reset(turnstileRef.current);
    }
  }

  const fieldProps = (name) => ({
    name, onBlur,
    'aria-invalid': errors[name] ? 'true' : undefined,
    'aria-describedby': errors[name] ? name + '-err' : undefined,
  });
  const Err = ({ name }) => (errors[name] ? <span className="cf-err" id={name + '-err'}>{errors[name]}</span> : null);

  return (
    <section className="cf" aria-labelledby="contact-title">
      <div className="cf-intro">
        <p className="story-eyebrow">Start a project</p>
        <h1 id="contact-title">Let's build what your business needs <span>next.</span></h1>
        <p>Tell us about your business, what you're trying to achieve and where technology could make a difference. You do not need every detail worked out.</p>
        <dl className="cf-next">
          <div><dt>01</dt><dd>We read your enquiry and review the requirement.</dd></div>
          <div><dt>02</dt><dd>We contact you to clarify scope, timeline and budget.</dd></div>
          <div><dt>03</dt><dd>You receive a recommendation and, where it fits, a quotation.</dd></div>
        </dl>
        <div className="cf-studio">
          <span>Studio</span>
          <strong>Giyani, Limpopo, South Africa</strong>
          {config.contactEmail && <a href={'mailto:' + config.contactEmail}>{config.contactEmail}</a>}
          {config.whatsappUrl && <a href={config.whatsappUrl} target="_blank" rel="noreferrer">WhatsApp</a>}
        </div>
      </div>

      <form className="cf-form" ref={formRef} onSubmit={submit} noValidate>
        <label className="honeypot" aria-hidden="true">Leave this field empty<input name="website" tabIndex="-1" autoComplete="off" /></label>
        {!formReady && (
          <p className="cf-status cf-notice" role="note">
            Online enquiries are not accepting submissions yet: secure submission is still being configured.
            {config.contactEmail ? <> In the meantime, email <a href={'mailto:' + config.contactEmail}>{config.contactEmail}</a>.</> : ' Please check back soon.'}
          </p>
        )}
        <div className="cf-grid">
          <label>Name *<input {...fieldProps('full_name')} required minLength="2" maxLength="120" autoComplete="name" /><Err name="full_name" /></label>
          <label>Business name<input name="business_name" maxLength="160" autoComplete="organization" /></label>
          <label>Email *<input {...fieldProps('email')} type="email" required maxLength="254" autoComplete="email" /><Err name="email" /></label>
          <label>Contact number<input {...fieldProps('whatsapp')} type="tel" maxLength="40" autoComplete="tel" /><Err name="whatsapp" /></label>
          <label>Project type *
            <select {...fieldProps('project_type')} required defaultValue={initial.project_type || ''}>
              <option value="">Choose a project type</option>
              {PROJECT_TYPES.map(x => <option key={x} value={x}>{PROJECT_LABEL[x] || x}</option>)}
            </select>
            <Err name="project_type" />
          </label>
          <label>Industry
            <select name="industry" defaultValue={initial.industry || ''}>
              <option value="">Select an industry</option>
              {INDUSTRIES.map(i => <option key={i.id} value={i.name}>{i.name}</option>)}
              <option value="Other">Other</option>
            </select>
          </label>
          <label className="wide">Business requirements *
            <textarea {...fieldProps('project_description')} required minLength="20" maxLength="5000" rows="5" placeholder="What are you trying to achieve, and what is getting in the way?" />
            <Err name="project_description" />
          </label>
          <label>Approximate budget
            <select name="estimated_budget" defaultValue="">
              <option value="">Select a range</option>
              {BUDGETS.map(x => <option key={x}>{x}</option>)}
            </select>
          </label>
          <label>Desired timeline
            <select name="desired_timeline" defaultValue="">
              <option value="">Flexible</option>
              {TIMELINES.map(x => <option key={x}>{x}</option>)}
            </select>
          </label>
          <label className="wide">Additional information
            <textarea name="additional_information" maxLength="2000" rows="3" placeholder="Existing tools, links, deadlines or anything else useful." />
          </label>
          <label>Preferred contact method
            <select name="preferred_contact_method" defaultValue="Email"><option>Email</option><option>WhatsApp</option><option>Phone</option></select>
          </label>
          <div className="cf-privacy wide">
            <p>We use these details only to review and respond to your enquiry, in line with POPIA. They are stored securely and are not sold or shared for marketing. Please do not include passwords or sensitive personal information. Read the <a href="/privacy-policy">privacy policy</a>.</p>
            <label className="cf-consent">
              <input type="checkbox" {...fieldProps('privacy_consent')} required />
              <span>I have read the privacy information and agree that Noctra Hours may use these details to respond to my enquiry. *</span>
            </label>
            <Err name="privacy_consent" />
          </div>
        </div>
        {formReady && <div className="cf-turnstile"><div className="cf-turnstile-box" ref={turnstileRef} /></div>}
        <div className="cf-submit">
          <button className="button" type="submit" disabled={state === 'sending'}>
            {state === 'sending' ? 'Sending…' : 'Send enquiry'} <span aria-hidden="true" />
          </button>
          <small>Fields marked * are required.</small>
        </div>
        <div aria-live="polite">
          {state === 'success' && <p className="cf-status cf-ok" role="status">Thank you — your enquiry has been received. We will be in touch using your preferred contact method.</p>}
          {state === 'error' && <p className="cf-status cf-bad" role="alert">{error}</p>}
        </div>
      </form>
    </section>
  );
}
