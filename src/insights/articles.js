import { ARTICLES_A } from './articles-a.js';
import { ARTICLES_B } from './articles-b.js';

import { ARTICLE_SLUGS as ORDER } from './slugs.js';
const all = [...ARTICLES_A, ...ARTICLES_B];
export const ARTICLES = ORDER.map(slug => all.find(a => a.slug === slug)).map(a => ({
  ...a,
  minutes: Math.max(2, Math.round(a.body.split(/\s+/).length / 220)),
}));
export const CATEGORIES = [...new Set(ARTICLES.map(a => a.category))];
export const articleBySlug = slug => ARTICLES.find(a => a.slug === slug);
export const PUBLISHED = '2026-12-08';
