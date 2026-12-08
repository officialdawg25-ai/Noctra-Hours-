// After `vite build`: write dist/<route>/index.html for every known route with
// its own <title>, description, canonical URL, Open Graph tags and JSON-LD, so
// crawlers and link previews see correct metadata without running JavaScript.
// The app still renders client-side and keeps these tags in sync.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { routeMeta } from '../../src/seo/meta.js';
import { ARTICLES } from '../../src/insights/articles.js';

const ORIGIN = (process.env.PUBLIC_SITE_URL || 'https://noctra-hours.pages.dev').replace(/\/$/, '');
const template = readFileSync('dist/index.html', 'utf8');
const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const routes = Object.entries(routeMeta).map(([path, [title, description]]) => ({ path, title, description }));
for (const a of ARTICLES) routes.push({ path: '/insights/' + a.slug, title: a.title + ' | Noctra Hours Insights', description: a.description, article: a });

const org = { '@type': 'ProfessionalService', name: 'Noctra Hours', url: ORIGIN, logo: ORIGIN + '/favicon.svg', address: { '@type': 'PostalAddress', addressLocality: 'Giyani', addressRegion: 'Limpopo', addressCountry: 'ZA' }, areaServed: { '@type': 'Country', name: 'South Africa' } };

for (const r of routes) {
  const url = ORIGIN + (r.path === '/' ? '/' : r.path);
  const graph = [org];
  if (r.article) graph.push({ '@type': 'Article', headline: r.article.title, description: r.description, articleSection: r.article.category, mainEntityOfPage: url, author: { '@type': 'Organization', name: 'Noctra Hours' }, publisher: { '@type': 'Organization', name: 'Noctra Hours' } });
  const head = [
    `<title>${esc(r.title)}</title>`,
    `<meta name="description" content="${esc(r.description)}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:type" content="${r.article ? 'article' : 'website'}" />`,
    `<meta property="og:site_name" content="Noctra Hours" />`,
    `<meta property="og:title" content="${esc(r.title)}" />`,
    `<meta property="og:description" content="${esc(r.description)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${ORIGIN}/og-image.jpg" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<script type="application/ld+json" id="noctra-business-schema">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`,
  ].join('\n    ');
  const html = template
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta name="description"[^>]*>/, '')
    .replace('</head>', '    ' + head + '\n  </head>');
  // Pages serves dist/about.html at /about (no trailing-slash redirect).
  const file = r.path === '/' ? 'dist/index.html' : 'dist' + r.path + '.html';
  mkdirSync(file.slice(0, file.lastIndexOf('/')), { recursive: true });
  writeFileSync(file, html);
}
console.log('prerendered heads for', routes.length, 'routes');
