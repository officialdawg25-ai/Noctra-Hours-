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
