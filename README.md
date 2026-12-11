# USClaims Test Builds

Self-contained A/B test builds and code snippets for
[usclaims.com](https://usclaims.com), designed to be dropped into
**Mida.so** experiments (custom code variants). Each build is a standalone
folder — no build step, no dependencies.

## Builds

| Build | What it is |
| --- | --- |
| [`homepage-variant/`](homepage-variant/) | Static build of the refreshed homepage variant: bundled test sections (comparison, Do I Qualify, FAQ) behind a control/bundle switch, video testimonials, calculator (control), US map. See its README and DISCOVERY notes. |
| [`homepage-variant-live/`](homepage-variant-live/) | The homepage variant with the live usclaims.com header and navigation, Caslon heading weights and mobile layout (cases accordion, state dropdown). |
| [`homepage-variant-v3/`](homepage-variant-v3/) | Copy of `homepage-variant/` (2026-12-11) for a separate round of changes. |
| [`testimonials-carousel/`](testimonials-carousel/) | Redesign of the homepage "What Our Customers Are Saying…" video testimonials block — a modern card carousel with a click-to-play lightbox. Ships as a Mida.so custom-JS variant. |

Each folder has its own README with rationale, a browser preview
(`index.html`), and deployment steps.

## Review site

`.github/workflows/deploy-pages.yml` publishes all builds to GitHub Pages with an index page at the root. One-time setup: Settings → Pages → Source: GitHub Actions.
