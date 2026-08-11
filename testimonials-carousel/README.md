# USClaims — Video Testimonials Redesign (Mida.so A/B test)

A self-contained redesign of the **"What Our Customers Are Saying…"** video
testimonials block, packaged as a Mida.so experiment variant. It pulls the six
customer videos from the
[customer-testimonials page](https://usclaims.com/how-it-works/customer-testimonials/)
and presents them as a modern card carousel with a click-to-play lightbox.

```
usclaims-testimonials/
  mida-snippet.js   ← paste this into the Mida.so variant (the deliverable)
  index.html        ← standalone preview harness (open in a browser)
  README.md
```

## Why

The current block is cramped into a single short row: the play buttons stretch
across the full width of each thumbnail, the thumbnails have almost no height,
and the carousel arrows sit awkwardly on top of the images. This variant fixes
all three:

| Problem (control) | Fix (variant) |
| --- | --- |
| Thumbnails squashed into one thin row | Roomy cards, locked to a clean **16:9** ratio |
| Play button stretched across the whole thumbnail | Fixed **64px circular** play button, centered, brand orange |
| Arrows floating over the thumbnails | Circular arrows moved into the **side gutters**, clear of the cards |
| No context per person | Name, role, and a **case-type pill** under each video |
| Opens/redirects to play | Click opens an in-page **lightbox** (YouTube autoplay, ESC / click-out / × to close) |

Design borrows the site's own palette (navy `#182b57`, orange `#f77b00`,
blue `#3f94ea`) and **Open Sans**, which is already loaded on the page.

## How it works

`mida-snippet.js` is a single IIFE with **no dependencies** (no jQuery, Slick,
or Swiper). On the homepage it:

1. Injects its own namespaced CSS (`usc-tv2` prefix — nothing global is touched).
2. Waits for the testimonials block to appear. The homepage lazy-loads sections
   via **Elementor + NitroPack**, so the snippet uses a `MutationObserver`
   (with a 15s safety cutoff) instead of assuming the block is present at load.
3. Finds the block by its heading text (`"What Our Customers Are Saying"`),
   locates the original `jet-carousel` widget inside the same
   `.elementor-section`, **hides it**, and injects the new carousel in its place.
   If no carousel is found it falls back to inserting right after the heading.
4. Runs a scroll-snap carousel (arrows + dots + swipe) and a shared lightbox.

It guards against double-execution and is safe to run more than once.

Thumbnails use YouTube's `maxresdefault.jpg` (clean 16:9) with an automatic
`onerror` fallback to the original curated thumbnail on `usclaims.com`, so a
video missing a max-res still shows an image.

## Deploy in Mida.so

Mida is already installed on the site (`optimize.js`, key
`5MbwXVxaRjDyZdgD6p1oNq`), so no extra tag is needed.

1. In Mida, create an **A/B experiment** targeting the homepage URL
   (`https://usclaims.com/`).
2. Add a **Variant** (e.g. "Modern testimonials").
3. Open the variant's **Custom Code → JavaScript** box and paste the entire
   contents of `mida-snippet.js`. (Leave the CSS box empty — the snippet injects
   its own styles.)
4. Set your traffic split and goals (recommended: clicks on
   `.usc-tv2__thumb`, i.e. video plays, plus your downstream lead/apply events).
5. **Preview** the variant on the live homepage, confirm the block is replaced
   and videos play, then start the experiment.

To tweak which videos show or their order, edit the `TESTIMONIALS` array at the
top of `mida-snippet.js`.

## Preview locally

Open `index.html` in a browser. It stands up a stand-in of the current
(control) block using the real Elementor class names, then loads the snippet so
you can watch it locate, hide, and replace the original — the same path it takes
on the live homepage.

> Note: only the customer video IDs and public thumbnails are used. Not
> affiliated beyond this build task.
