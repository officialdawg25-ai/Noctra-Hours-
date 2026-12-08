# Experience overhaul: audit and implementation record

Labels: **VERIFIED** (built and checked in a browser) · **PARTIALLY VERIFIED** (built, with a limitation noted) · **PROPOSED** (needs a decision or input) · **BLOCKED** (cannot be done without information or assets the repository does not contain).

## Phase 1: audit of the previous home page
| Finding (from the supplied phone screenshots and the code) | Action |
|---|---|
| Hand asset carried the source photo's backlight haze plus a blurred silhouette alpha, which read as "steam" | Rebuilt the asset by background subtraction (`tools/hand-trace/export_clean.py`) |
| Torch-lit wordmark layer clipped its own glow into a rectangle | Padded the mask layer |
| Scroll-hint button and decorative ↗ arrows without a destination | Removed |
| "Thinking" section was static text | Replaced by the ocean section |
| Capabilities had numbered labels and no detail view | Replaced by a rail plus full-screen detail screens |
| "Different digital products" duplicated the services content | Replaced by Problem → Solution |
| Square buttons; footer cramped | Rounded button system; footer rebuilt |

## Phases 2–11
| Phase | Status | Notes |
|---|---|---|
| 2 Hero: remove steam, keep original hand | VERIFIED | Same source graphic, haze removed; glow box fixed; scroll hint removed |
| 3 Ocean + sinking letters | VERIFIED | Raw WebGL1 shader (`src/home/ocean/`), not Three.js: one full-screen shader is far lighter than shipping Three.js for a single plane. Three letters of "Engineered to perform." fall, splash and sink, scrubbed by ScrollTrigger and working on touch. Low-power mode (30fps, half resolution); pauses offscreen and in background tabs; CSS fallback without WebGL; static layout for reduced motion |
| 4 Capability rail + screens | VERIFIED | 7 capabilities, a continuous rail (drag/swipe, prev/next, pauses on hover/focus), and `<dialog>` screens with deep links (`#capability-<id>`), Back and Escape to close, and scroll lock. Visuals are original CSS interfaces captioned "Illustrative interface — not client work." |
| 4 Pricing | PARTIALLY VERIFIED | Only the prices the site already states: websites from R3,500 and care from R250/month, with the existing fine print. All other capabilities say "Custom quotation". See blockers |
| 4 Native apps | PARTIALLY VERIFIED | Shown as "Android apps (APK packaging)", matching the existing offering; iOS/native store builds are not claimed |
| 5 Companies & ventures with real brand assets | BLOCKED | Only numbering and arrows removed. Label changed to "Companies & ventures" |
| 6 Problem → Solution | VERIFIED | 5 stages; includes the required message; CTAs to /contact and /services |
| 7 Industry journey | VERIFIED | 7 industries along a landscape trail through Understand → Evolve. Each is labelled "Concept demonstration — not client work" |
| 8 Process (7 stages) | VERIFIED | Discovery → Evolution & Care on the home page track |
| 9 "Have an idea worth building?" | VERIFIED | Sequential scroll lines, then the CTA to `/contact` (WhatsApp/email shown only when site config provides them). Contact form preselects `?service=` |
| 10 Footer | VERIFIED | Signature above the quick links; restrained filament animation |
| 11 Buttons and arrows | VERIFIED | Rounded tactile buttons (`src/ui/system.css`); no non-functional buttons added |

## Verification (Playwright, local production build)
- Viewports: desktop 1440×900, tablet 820×1180 (touch), iPhone 13, and desktop with `prefers-reduced-motion`.
- Routes: `/`, `/services`, `/process`, `/work`, `/contact`, `/about`. All load, with no horizontal overflow before or after a full scroll.
- Home:
  - capability screen opens by click or tap;
  - Back closes it and releases the scroll lock;
  - the `#capability-website-care` deep link opens the right screen;
  - Escape closes it and clears the hash.
- Contact `?service=E-commerce` preselects the field.
- Reduced motion: every scroll scene renders in its static layout.
- Result: 96/100 checks passed. The 4 failures were each a 404 for `/api/site-config`, which is a Cloudflare Pages Function. `vite preview` does not serve it, and it works in production.
- Unit tests: `npm test` passes.

## Blockers needing the owner's input
1. **Venture and client brand assets (Phase 5).** The repository has only the names VUE House, Opulence Cosmetics, Aethon Residence, GreenSpark Energy, Greylin Harvest, Ocean Breeze, Bake My Day and AI Pulse Grow. It has no logos, colours, screenshots or status. To build the section, supply for each: logo files, brand colours, real screenshots or a live URL, and whether it is a paying client, an internal venture, a concept or a prototype.
2. **Package pricing.** The brief lists R3,500 / R5,500 / R8,500 / R12,000+ and R250 / R450 / R750 / R1,200+, but nothing in the site or repository says what each tier includes. Only the two published "from" prices are shown. Supply the tier names and inclusions to add a package table.
3. **Native iOS / store-published apps.** These aren't in the current offering, so they aren't claimed. Confirm if they should be.
4. **Skills.** `brief2motion` and `3D Frontend` could not be installed in this environment. `scroll-experience` was installed and followed.

---

## Digital experience evolution — status (2026-12-08)

Labels: VERIFIED (checked in a browser or test), PARTIAL, PROPOSED, BLOCKED, INFERRED.

| Area | Status | Notes |
|---|---|---|
| Logo from supplied artwork | VERIFIED | Bird and wordmark traced to vector (`src/brand/logoData.js`); used in header, footer, splash, favicon, share image. |
| Splash with flapping bird | VERIFIED | Pieces assemble, about four wing beats, bird lifts away into the hero. Once per session, home only, skippable (button, Esc/Enter/Space), reduced-motion variant, hard time limit. |
| 01 Descent hero | VERIFIED | WebGL clouds, branded aircraft, descent to ground; reversible, scroll-scrubbed. Falls back to poster frames (slow device/network, WebGL loss) or a static hero (reduced motion). |
| 02–11 sections | VERIFIED | Reality, Opportunity, Capabilities (7), Connected infrastructure, Industries (illustrative, labelled), Process (7 stages), Ecosystem, Principles, Beyond launch, Insights preview. |
| 12 Start a project | PARTIAL | New fields, validation, Turnstile, honeypot, rate limiting, real API. Live submission depends on server secrets that are not configured; the form says so and never shows a false success. |
| Ecosystem venture details | BLOCKED | Only Noctra Hours has a profile. VYBE, The CozyWash, DAWG Clothing, Ocean Breeze, AI Pulse Grow and Learnora are listed by name only until their relationship, status and public material are confirmed. |
| Social links, public email | BLOCKED | Not configured; the footer shows them automatically once set as environment variables. |
| Enquiry DB schema | INFERRED | Table schema is not in the repo. New project types map to the existing stored service values server-side; the exact type, unlisted industries and additional information are kept in the description. No schema change. |
| Insights | VERIFIED | 14 articles, 5 categories, filter, article pages, related links, Article JSON-LD, sitemap entries. No statistics were invented. |
| Navigation / footer | VERIFIED | Studio, Capabilities, Industries, Work, Insights plus Start a project; fullscreen menu with focus trap and Esc. |
| SEO | VERIFIED | Unique titles and descriptions, canonical, OG/Twitter, JSON-LD; per-route static heads written at build (`tools/prerender/head.mjs`); sitemap covers 28 routes. |
| Testing | VERIFIED | 236 Playwright checks at 1440/1280/768/390/360: routes, single h1, overflow, alt text, internal links, mobile menu, form validation, splash, anchors, reverse scroll, refresh mid-page, reduced motion, slow network, console errors. 15 unit tests. |
| Competitive research | PARTIAL | Fantasy and IDEO returned no usable results (see COMPETITIVE.md). |
