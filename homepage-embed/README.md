# Homepage embed — testimonials section (drop-in)

A portable, self-contained version of the "What Our Customers Are Saying…"
video testimonials section, for pasting into a page **you build/control**
(e.g. a homepage copy).

**File:** [`usc-testimonials-embed.html`](usc-testimonials-embed.html)

## How this differs from the Mida.so snippet

The Mida snippet (`../testimonials-carousel/mida-snippet.js`) is built for the
**live production homepage** as an A/B test: it searches the page for the
existing carousel, hides it, replaces it, and dynamically clears the overflow
from the funding-form hero above it.

This embed version has **none of that**. It doesn't look for or modify anything
on the page — it just renders the section wherever you drop a placeholder. Use
this one for a page you're assembling yourself.

## Use it (copy 3 pieces)

1. The `<style id="usc-tv2-styles">` block → into your `<head>` (or once anywhere).
2. `<div data-usc-testimonials></div>` → where you want the section.
3. The `<script id="usc-tv2-script">` block → once, ideally before `</body>`.

Open the file in a browser to preview it first.

### Placeholder options
```html
<div data-usc-testimonials></div>                                   <!-- default heading -->
<div data-usc-testimonials data-heading="false"></div>             <!-- no heading -->
<div data-usc-testimonials data-heading="Hear from our clients"></div> <!-- custom heading -->
```

- Edit which videos appear (and their order) in the `TESTIMONIALS` array in the script.
- No dependencies, no build step. Thumbnails/videos load from YouTube at runtime;
  everything else is self-contained.
- The heading uses a generic serif stack and a navy color — adjust
  `.usc-tv2__head` (or use `data-heading="false"` and supply your own) to match
  your page's type.
