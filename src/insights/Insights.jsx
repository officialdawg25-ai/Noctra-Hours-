import React, { useState } from 'react';
import { ARTICLES, CATEGORIES, articleBySlug } from './articles.js';
import './insights.css';

const inline = (text) => text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
  part.startsWith('**') && part.endsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part);

function Body({ text }) {
  const out = [];
  const lines = text.split('\n');
  let list = null;
  let para = [];
  const flushPara = () => { if (para.length) { out.push(<p key={out.length}>{inline(para.join(' '))}</p>); para = []; } };
  const flushList = () => { if (list) { out.push(<ul key={out.length}>{list.map((l, i) => <li key={i}>{inline(l)}</li>)}</ul>); list = null; } };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { flushPara(); flushList(); continue; }
    if (line.startsWith('## ')) { flushPara(); flushList(); out.push(<h2 key={out.length}>{line.slice(3)}</h2>); continue; }
    if (line.startsWith('- ')) { flushPara(); (list = list || []).push(line.slice(2)); continue; }
    flushList(); para.push(line);
  }
  flushPara(); flushList();
  return <div className="art-body">{out}</div>;
}

const slugify = (c) => c.toLowerCase().replace(/&/g, 'and').replace(/[^a-z]+/g, '-');

export function InsightsIndex() {
  const initial = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('topic') : null;
  const match = CATEGORIES.find(c => slugify(c) === initial);
  const [cat, setCat] = useState(match || 'All');
  const list = cat === 'All' ? ARTICLES : ARTICLES.filter(a => a.category === cat);
  const choose = (c) => {
    setCat(c);
    const url = c === 'All' ? '/insights' : '/insights?topic=' + slugify(c);
    window.history.replaceState(null, '', url);
  };
  return (
    <>
      <section className="ins-intro">
        <p className="story-eyebrow">Insights</p>
        <h1>Understanding the technology behind <span>better businesses.</span></h1>
        <p>Plain-language explanations of websites, applications, systems and the infrastructure that connects them — written to help you make better decisions, not to sell you a product.</p>
      </section>
      <section className="ins-index" aria-label="Articles">
        <div className="ins-filter" role="group" aria-label="Filter by topic">
          {['All', ...CATEGORIES].map(c => (
            <button key={c} type="button" aria-pressed={cat === c} className={cat === c ? 'on' : ''} onClick={() => choose(c)}>{c}</button>
          ))}
        </div>
        <ul className="ins-list">
          {list.map(a => (
            <li key={a.slug}>
              <a href={'/insights/' + a.slug}>
                <span className="ins-cat">{a.category}</span>
                <span className="ins-main"><span className="ins-t">{a.title}</span><span className="ins-d">{a.description}</span></span>
                <span className="ins-time">{a.minutes} min read</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

export function ArticlePage({ slug }) {
  const a = articleBySlug(slug);
  if (!a) return null;
  const related = a.related.map(articleBySlug).filter(Boolean);
  return (
    <article className="art">
      <header className="art-head">
        <nav className="art-crumbs" aria-label="Breadcrumb">
          <a href="/insights">Insights</a><span aria-hidden="true">/</span>
          <a href={'/insights?topic=' + slugify(a.category)}>{a.category}</a>
        </nav>
        <h1>{a.title}</h1>
        <p className="art-desc">{a.description}</p>
        <p className="art-meta"><span>Noctra Hours</span><span>{a.minutes} min read</span></p>
      </header>
      <Body text={a.body} />
      <aside className="art-cta">
        <p>Working through a decision like this for your own business?</p>
        <a className="button" href="/contact">Start a project <span aria-hidden="true" /></a>
      </aside>
      <section className="art-related" aria-labelledby="related-title">
        <h2 id="related-title">Related reading</h2>
        <ul className="ins-list">
          {related.map(r => (
            <li key={r.slug}>
              <a href={'/insights/' + r.slug}>
                <span className="ins-cat">{r.category}</span>
                <span className="ins-main"><span className="ins-t">{r.title}</span></span>
                <span className="ins-time">{r.minutes} min read</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}

const FEATURED = ['website-vs-business-system', 'why-business-systems-become-disconnected', 'understanding-digital-infrastructure-costs', 'what-happens-behind-an-online-payment'];

export function InsightsPreview() {
  const items = FEATURED.map(articleBySlug);
  return (
    <section className="story insights-preview" aria-labelledby="insights-title">
      <div className="story-inner">
        <div className="opp-head">
          <div>
            <p className="story-eyebrow">Insights</p>
            <h2 id="insights-title" className="story-title">Understanding the technology behind <span>better businesses.</span></h2>
          </div>
          <p className="story-lead">Educational articles on the decisions business owners face — written in plain language, without the sales pitch.</p>
        </div>
        <ul className="ins-list">
          {items.map(a => (
            <li key={a.slug}>
              <a href={'/insights/' + a.slug}>
                <span className="ins-cat">{a.category}</span>
                <span className="ins-main"><span className="ins-t">{a.title}</span></span>
                <span className="ins-time">{a.minutes} min read</span>
              </a>
            </li>
          ))}
        </ul>
        <div className="ins-foot"><a className="text-link" href="/insights">All {ARTICLES.length} articles</a></div>
      </div>
    </section>
  );
}
