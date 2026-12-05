# USClaims homepage variant: static build

A static build of the refreshed USClaims desktop homepage. It includes the bundled SEO/CRO test sections, the video testimonials (using the drop-in from `../homepage-embed/`), the calculator (control variant) and the US map. The build sources it needs from the design handoff are copied into `source/` and `calculator/`.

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

`.github/workflows/deploy-pages.yml` publishes this repo's builds after running this folder's math and static tests:

- `<pages-url>/` is an index page linking every build
- `<pages-url>/homepage-variant/` is this build (`?usc_bundle=control` hides the three test sections)
- `<pages-url>/testimonials-carousel/` and `<pages-url>/homepage-embed/` are the existing previews

It runs on pushes to `main` (and the `claude/homepage-variant` branch) that touch a build folder, and can also be run by hand from the Actions tab. One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
