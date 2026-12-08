# USClaims homepage variant: static build (live header + typography)

This copy of `../usclaims-homepage/` matches the live usclaims.com homepage in three areas (client request, 2026-12-08):

- **Header:** the live nav (What We Fund mega menu, How it Works and For Attorneys dropdowns, For Brokers), the outlined "Call toll-free (877) USClaims" button and the solid CTA. It is sticky, hiding on scroll down and showing on scroll up. Under 768px it shows the logo, a call button and a hamburger menu. The live CTA reads "Get Started"; it stays "Request Funding" per the project CTA rule.
- **Font weights:** Adobe Caslon Pro at 400 for every heading and menu label. The hero H1 is split into light and dark lines, as on live. Futura PT is 400 for body text and 500 for buttons and emphasis. The live Adobe Fonts kits (`cis6iuz`, `yvu7nno`) are linked. They are domain-locked, so off usclaims.com the system fallbacks render.
- **Mobile layout (live breakpoint 767px):** one centered column and full-width buttons. Cases We Fund is an accordion with "See More Cases". The map is replaced by a "Select Your State" dropdown built from the map links.

The case names and descriptions (30) are copied verbatim from the live homepage, typos included. UI behavior is in `js/usc-live-ui.js`.


A static build of the refreshed USClaims desktop homepage. It includes the bundled SEO/CRO test sections, the video testimonials, the calculator (control variant) and the US map. Inputs are in `../docs/usclaims-homepage-handoff/` (design, specs, sections, calculator math) plus the client's testimonials drop-in.

Open `index.html` in a browser. There are no dependencies and no server is needed.

```
index.html               page (section order per BUILD-SPEC section 2)
css/home.css             refresh tokens, sections, responsive proposal, calculator (scoped .usc-calc)
css/usc-testimonials.css client drop-in styles, verbatim (re-tokened in home.css)
js/usc-testimonials.js   client drop-in script, verbatim
js/usc-bundle-switch.js  bundle test switch (control | bundle)
js/usc-calc-core.js      GENERATED from calculator/calc-core.mjs + rates.json
js/usc-calc.js           calculator UI, control variant (CF-01..CF-12)
calculator/              calc-core.mjs, rates.json, golden tests (unchanged from the handoff)
tools/build.mjs          regenerates calc core, map, FAQ JSON-LD, static calculator defaults
tools/check-compliance.mjs  TODO(compliance) gate (--production fails while markers remain)
tools/screenshots.mjs    screenshots at 1440 / 1024 / 768 / 390 (+ calculator at 320)
tests/                   static checks + Playwright DOM tests
```

## Commands (from this folder)

```bash
npm test                              # 15 math tests + 9 static + 10 browser tests
npm run build                         # after editing rates.json, calc-core.mjs, map paths or FAQ source
npm run check:compliance:production   # fails until compliance clears the markers
```

## Bundle test switch

Bundle variant = comparison + Do I Qualify + FAQ, shown together. The variant is resolved in this order:
1. `?usc_bundle=control|bundle` (QA override; shows a small QA pill)
2. `window.USC_BUNDLE_VARIANT` (set by the A/B tool)
3. `data-usc-bundle` on `<html>`
4. `bundle`

Control hides every `[data-usc-test-section]` element before first paint. The calculator variant follows calculator SPEC section 2 (`?usc_calc=`, `window.USC_CALC_VARIANT`, `data-calc-variant`). Only `control` is built. A `v2` request renders control and logs a console note.

See `DISCOVERY.md` for findings, deviations and open items.

## Review deploy (GitHub Pages)

`.github/workflows/deploy-pages-usclaims.yml` deploys on every push to `claude/relaxed-hawking-4if6js` that touches this folder, and can also be run by hand from the Actions tab. It runs the math and static tests first. It then publishes `<pages-url>/usclaims-homepage/` next to `<pages-url>/cleo/`, with a small index page at the root. The repo has a single Pages site, so a later deploy from the cleo workflow replaces this one.

One-time setup: **Settings → Pages → Source: GitHub Actions**. The workflow token cannot turn Pages on, which is why earlier deploys in this repo failed at "Configure Pages". Private repositories need a paid plan for Pages, and the published site is publicly reachable even though the repo is private.
