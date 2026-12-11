# Discovery note and deviations

## Discovery (BUILD-SPEC section 1, calculator SPEC section 1)

This session had no access to the WordPress site or theme. The repos available were this one and `usclaims-test-builds`, which holds only the testimonials Mida snippet. The network also blocks usclaims.com and YouTube. Every item that needs the live stack is therefore **not verified**:

| # | Item | Status |
|---|---|---|
| 1 | How the homepage is built (Elementor / theme / `theme/refresh/build`), mount points | Not verified, no theme source available. This build is a static reference implementation to port. |
| 2 | How the A/B tool injects; bundle switch | The test tool's mechanism was not inspected. A switch is provided (`js/usc-bundle-switch.js`) that the tool can drive through `window.USC_BUNDLE_VARIANT` or `data-usc-bundle`. |
| 3 | Hero photo, badge and thumbnails in the media library | Not verified, the host was blocked. Still hotlinked, marked `TODO(verify)`. Width and height not set (CLS risk until known). |
| 4 | Adobe Fonts kit (Caslon Pro 600/700, Futura PT 400-700) | Not verified. Font stacks name `adobe-caslon-pro` / `futura-pt`. No stand-in Google fonts ship, so system fallbacks render until the kit loads. |
| 5 | Link targets for `href="#"` | Unknown. Each one is tagged `data-link-todo="<slug>"` (14 unique). "Request Funding" uses `https://usclaims.com/how-to-apply/`, taken from the client's section files. |
| C1 | `usclaims-calculator` plugin source | Not available. The control variant is built from `calc-core.mjs` / `rates.json` instead. |
| C2 | Live competitor table, 48 rows | Not diffed, live site unreachable. `rates.json` notes say all 48 match. |
| C5 | Gravity Form 18 `#input_18_6` / `#get-started` | Not verified. This is only needed for v2 (out of scope). |
| C7 | GTM / OneTrust gating | Not verified. Events push only to `window.dataLayer`. |

## Deviations from the spec / design

1. **Links**: the "See where we fund" FAQ link and the footer "Where We Fund" / "FAQs" links point to on-page anchors (`#where-we-fund`, `#faq`). The design had `#`. State links are absolute (`https://usclaims.com/states/...`) so the static preview works. Use the relative `data-link` paths on the site.
2. **Tables are real `<table>`s** (comparison and calculator results), with row headers, in place of the design's div grids. Same look, required by CF-07.
3. **Map**: funded states are SVG `<a>` links (keyboard-focusable, labelled). A "List of states we fund" disclosure under the map is the text alternative. Its summary label is new copy and needs approval.
4. **Testimonials**: the client drop-in is used verbatim, re-tokened through its CSS variables (green play button, navy, refresh pill). The page owns the `<h2>` (`data-heading="false"`). Added a `<noscript>` list of the YouTube links.
5. **Calculator screen-reader announcement** goes through a visually hidden, debounced `aria-live` summary rather than making the whole table live (less noisy). Clamp notice wording follows the CF-04 example ("Maximum is 48 months. We used 48 months.").
6. **Calculator error state** ("Enter a number." / "Use numbers only.") is new microcopy. It comes from the QA checklist requirement, not the copy deck.
7. **Calculator negative-net note** (CF-10): "Costs exceed your case value at these inputs. “You keep” shows $0." The second sentence is added.
8. **Cases We Fund** is static, as designed (first item selected). Only the Animal Bites detail copy exists, so no interaction was built.
9. **Responsive**: only a desktop board existed. Proposal: single column under 768px, smaller H2s, hero photo 4:3 with a smaller badge, nav wraps under the logo, phone label hidden under 420px. Wide tables scroll horizontally inside their box. No page-level horizontal scroll at 320 px.
10. **Added `TODO(compliance)`** on the award badge (BUILD-SPEC: confirm wording and year). Six markers in total. The production gate fails until they clear.

## Open items (unchanged from BUILD-SPEC section 6)

- Featured review headline, text and name are placeholders.
- Review flags F1-F10 in `sections/USClaims-Homepage-Bundle-Test-Draft-Copy.docx`.
- Calculator compliance markers: competitor assumption, disclosure, state exclusions, 30% limit (D3).
- Host the hero and badge images in the media library, with dimensions.
- Map every `data-link-todo` to a live URL.

## QA status

- `npm test`: 34/34 pass. Covers math, build freshness, CF-03 with JS on and off, CF-01, CF-02 backspace, CF-04, CF-05, CF-10, error state, analytics payloads, calc_exposed, bundle switch, testimonials lightbox, map keyboard, no duplicate ids (CF-12), FAQ JSON-LD matching the visible questions.
- Screenshots: `screenshots/` (offline, so photos and video thumbnails are empty frames).
- Not run: axe, real iOS/Android keypads, NitroPack, live theme, consent gating.
