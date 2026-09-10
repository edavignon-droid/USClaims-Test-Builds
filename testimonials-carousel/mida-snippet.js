/* =============================================================================
 * USClaims — "What Our Customers Are Saying" video testimonials redesign
 * Mida.so A/B test — Variant B (custom code injection)
 *
 * Self-contained: injects its own CSS, builds its own markup, and manages its
 * own video lightbox. No external libraries (no jQuery/Slick/Swiper needed).
 *
 * What it does on the page:
 *   1. Waits for the existing "What Our Customers Are Saying..." block to exist
 *      (the site lazy-loads sections via Elementor + NitroPack, so we watch for
 *      it instead of assuming it is present at DOMContentLoaded).
 *   2. Hides the original cramped jet-carousel.
 *   3. Renders a modern, roomy card carousel in its place with a proper
 *      centered play button, tidy side-gutter arrows, dots, and a click-to-play
 *      YouTube lightbox.
 *
 * Paste the contents of this file into the Variant's "Custom JavaScript" box in
 * the Mida.so editor (see README.md). It is safe to run more than once.
 * ===========================================================================*/
(function () {
  'use strict';

  // Guard against double-execution (Mida can inject on soft navigations).
  if (window.__uscTestimonialsV2) return;
  window.__uscTestimonialsV2 = true;

  var NS = 'usc-tv2'; // namespace/prefix for every class + the style tag id

  /* --- Testimonial data (pulled from the customer-testimonials page) ------- */
  var TESTIMONIALS = [
    {
      id: 'yxVID5fxrzE',
      name: 'Wayne Lynch',
      role: 'USClaims Claimant',
      caseType: 'Wrongful Death Case',
      fallback: 'https://usclaims.com/wp-content/uploads/2024/11/usclaims_testimonial_thumbnail-wayne_lynch-scaled-1.jpg'
    },
    {
      id: 'W7ahBbbrVVM',
      name: 'Amber Belcher',
      role: 'USClaims Claimant',
      caseType: 'Motor Vehicle Accident Case',
      fallback: 'https://usclaims.com/wp-content/uploads/2023/08/thumb-3.jpg'
    },
    {
      id: '1eWH_dDfAz0',
      name: 'Gary McNair',
      role: 'USClaims Claimant',
      caseType: 'Motor Vehicle Accident Case',
      fallback: 'https://usclaims.com/wp-content/uploads/2023/08/VideoThumbnail-GaryMcNair@2x.png'
    },
    {
      id: 'dBY940vc8gQ',
      name: 'Tosha Everett',
      role: 'USClaims Claimant',
      caseType: 'Wrongful Death Case',
      fallback: 'https://usclaims.com/wp-content/uploads/2023/08/VideoThumbnail-ToshaEverett@2x.png'
    },
    {
      id: '-yACiGwNMCs',
      name: 'Floren Shkolnik',
      role: 'USClaims Claimant',
      caseType: 'Premises Case',
      fallback: 'https://usclaims.com/wp-content/uploads/2024/01/Screenshot-2024-01-08-at-10.22.09-AM.png'
    },
    {
      id: 'TkM6ytF9SXo',
      name: 'Neomy-Miny Kwipu',
      role: 'USClaims Claimant',
      caseType: 'Motor Vehicle Accident Case',
      fallback: 'https://usclaims.com/wp-content/uploads/2024/01/Screenshot-2024-01-08-at-10.17.17-AM.png'
    }
  ];

  var HEADING_TEXT = 'What Our Customers Are Saying';

  /* --- Styles -------------------------------------------------------------- */
  var CSS = [
    ':root{--' + NS + '-navy:#182b57;--' + NS + '-orange:#f77b00;--' + NS + '-blue:#3f94ea;--' + NS + '-ink:#31394d;--' + NS + '-muted:#6f7787;--' + NS + '-line:#e7ebf2;}',

    // Section shell
    '.' + NS + '{font-family:"Open Sans",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;box-sizing:border-box;width:100%;max-width:1240px;margin:0 auto;padding:8px 12px 12px;}',
    '.' + NS + ' *,.' + NS + ' *::before,.' + NS + ' *::after{box-sizing:border-box;}',

    // (Top clearance from the overflowing funding-form card above is applied
    // dynamically in JS — see clearOverlap() — so it adapts to hero copy
    // changes instead of relying on a fixed margin.)

    // Carousel frame: arrows live in the side gutters, never over the cards
    '.' + NS + '__frame{position:relative;padding:6px 60px;}',
    '@media (max-width:900px){.' + NS + '__frame{padding:6px 44px;}}',
    '@media (max-width:600px){.' + NS + '__frame{padding:2px 0;}}',

    // Track
    '.' + NS + '__track{display:flex;gap:24px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-behavior:smooth;padding:10px 4px 24px;margin:0 -4px;-webkit-overflow-scrolling:touch;scrollbar-width:none;}',
    '.' + NS + '__track::-webkit-scrollbar{display:none;}',

    // Card
    '.' + NS + '__card{flex:0 0 calc((100% - 48px) / 3);scroll-snap-align:start;background:#fff;border:1px solid var(--' + NS + '-line);border-radius:16px;overflow:hidden;box-shadow:0 1px 2px rgba(24,43,87,.06);transition:transform .25s ease,box-shadow .25s ease,border-color .25s ease;display:flex;flex-direction:column;}',
    '@media (max-width:900px){.' + NS + '__card{flex-basis:calc((100% - 24px) / 2);}}',
    '@media (max-width:600px){.' + NS + '__card{flex-basis:84%;}.' + NS + '__track{gap:16px;}}',
    '.' + NS + '__card:hover,.' + NS + '__card:focus-within{transform:translateY(-4px);box-shadow:0 14px 30px rgba(24,43,87,.14);border-color:#d6def0;}',

    // Thumb (16:9) + play button
    '.' + NS + '__thumb{position:relative;display:block;width:100%;aspect-ratio:16/9;border:0;padding:0;margin:0;cursor:pointer;background:#0c1732;overflow:hidden;}',
    '.' + NS + '__thumb img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .5s ease;}',
    '.' + NS + '__card:hover .' + NS + '__thumb img{transform:scale(1.05);}',
    '.' + NS + '__thumb::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(12,23,50,0) 40%,rgba(12,23,50,.7) 100%);pointer-events:none;}',
    '.' + NS + '__thumb:focus-visible{outline:3px solid var(--' + NS + '-blue);outline-offset:-3px;}',
    // Bottom-left CTA: compact play circle + label, off the subject\'s face.
    '.' + NS + '__cta{position:absolute;left:14px;bottom:14px;z-index:2;display:inline-flex;align-items:center;gap:11px;}',
    '.' + NS + '__cta-btn{flex:0 0 auto;width:46px;height:46px;border-radius:50%;background:var(--' + NS + '-orange);display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(12,23,50,.4);transition:transform .2s ease,background .2s ease;}',
    '.' + NS + '__cta-btn svg{width:18px;height:18px;margin-left:2px;fill:#fff;}',
    '.' + NS + '__cta-txt{color:#fff;font-size:14px;font-weight:700;letter-spacing:.01em;text-shadow:0 1px 3px rgba(0,0,0,.55);}',
    '.' + NS + '__thumb:hover .' + NS + '__cta-btn,.' + NS + '__thumb:focus-visible .' + NS + '__cta-btn{transform:scale(1.08);background:#ff8c1a;}',

    // Card body
    '.' + NS + '__body{padding:18px 20px 22px;text-align:left;}',
    '.' + NS + '__name{margin:0 0 4px;font-size:20px;line-height:1.25;font-weight:700;color:var(--' + NS + '-navy);}',
    '.' + NS + '__role{margin:0 0 12px;font-size:14px;font-weight:600;color:var(--' + NS + '-muted);}',
    '.' + NS + '__pill{display:inline-flex;align-items:center;gap:7px;padding:6px 12px;border-radius:999px;background:#eef4fd;color:#1f5fa8;font-size:12.5px;font-weight:700;letter-spacing:.01em;}',
    '.' + NS + '__pill svg{width:14px;height:14px;fill:currentColor;}',

    // Arrows (side gutters). Scoped + !important on box geometry so the host
    // theme's global `button{padding;border-radius;...}` rules can't reshape them.
    '.' + NS + ' .' + NS + '__nav{position:absolute;top:calc(50% - 40px);transform:translateY(-50%);z-index:5;width:46px!important;height:46px!important;min-width:0!important;min-height:0!important;max-width:none!important;padding:0!important;margin:0!important;border:1px solid var(--' + NS + '-line)!important;border-radius:50%!important;background:#fff!important;color:var(--' + NS + '-navy)!important;display:flex!important;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 6px 16px rgba(24,43,87,.14);line-height:1!important;font-size:0!important;-webkit-appearance:none;appearance:none;transition:background .2s ease,color .2s ease,opacity .2s ease,transform .2s ease;}',
    '.' + NS + ' .' + NS + '__nav:hover{background:var(--' + NS + '-navy)!important;color:#fff!important;}',
    '.' + NS + ' .' + NS + '__nav svg{width:18px!important;height:18px!important;fill:currentColor;display:block;}',
    '.' + NS + ' .' + NS + '__nav--prev{left:6px;}',
    '.' + NS + ' .' + NS + '__nav--next{right:6px;}',
    '.' + NS + ' .' + NS + '__nav[disabled]{opacity:.35;cursor:default;pointer-events:none;}',
    // Hidden on mobile (swipe + dots). Scoped + !important so it beats the
    // base rule\'s display:flex!important above.
    '@media (max-width:600px){.' + NS + ' .' + NS + '__nav{display:none!important;}}',

    // Dots
    '.' + NS + '__dots{display:flex;justify-content:center;align-items:center;gap:9px;margin-top:6px;}',
    '.' + NS + ' .' + NS + '__dot{width:9px!important;height:9px!important;min-width:0!important;min-height:0!important;max-width:none!important;padding:0!important;margin:0!important;border:0!important;border-radius:50%!important;background:#cdd6e6!important;cursor:pointer;-webkit-appearance:none;appearance:none;line-height:1!important;font-size:0!important;flex:0 0 auto;transition:background .2s ease,transform .2s ease;}',
    '.' + NS + ' .' + NS + '__dot[aria-current="true"]{background:var(--' + NS + '-orange)!important;transform:scale(1.25);}',

    // Lightbox
    '.' + NS + '__lb{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(8,15,33,.82);opacity:0;visibility:hidden;transition:opacity .2s ease,visibility .2s ease;}',
    '.' + NS + '__lb.is-open{opacity:1;visibility:visible;}',
    '.' + NS + '__lb-stage{position:relative;width:100%;max-width:960px;aspect-ratio:16/9;background:#000;border-radius:14px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.5);transform:scale(.96);transition:transform .2s ease;}',
    '.' + NS + '__lb.is-open .' + NS + '__lb-stage{transform:scale(1);}',
    '.' + NS + '__lb-stage iframe{position:absolute;inset:0;width:100%;height:100%;border:0;}',
    // Anchored to the overlay (top-right of the screen), so the stage's
    // overflow:hidden can never clip it. Geometry forced past host theme CSS.
    '.' + NS + '__lb .' + NS + '__lb-close{position:absolute;top:20px;right:20px;z-index:10;width:46px!important;height:46px!important;min-width:0!important;min-height:0!important;max-width:none!important;padding:0!important;margin:0!important;border:0!important;border-radius:50%!important;background:#fff!important;color:var(--' + NS + '-navy)!important;cursor:pointer;display:flex!important;align-items:center;justify-content:center;box-shadow:0 6px 18px rgba(0,0,0,.35);line-height:1!important;font-size:0!important;-webkit-appearance:none;appearance:none;transition:background .2s ease,color .2s ease,transform .2s ease;}',
    '.' + NS + '__lb .' + NS + '__lb-close:hover{background:var(--' + NS + '-navy)!important;color:#fff!important;transform:scale(1.06);}',
    '.' + NS + '__lb .' + NS + '__lb-close svg{width:20px!important;height:20px!important;fill:currentColor;display:block;}',
    '@media (max-width:600px){.' + NS + '__lb .' + NS + '__lb-close{top:12px;right:12px;}}'
  ].join('\n');

  /* --- Tiny DOM helpers ---------------------------------------------------- */
  function h(tag, cls, attrs) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (attrs) for (var k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }
  function svgPlay() { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>'; }
  function svgArrow(dir) {
    return dir === 'prev'
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.4 7.4 14 6l-6 6 6 6 1.4-1.4L10.8 12z"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 16.6 10 18l6-6-6-6-1.4 1.4L13.2 12z"/></svg>';
  }
  function svgClose() { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.3 5.7 12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3 9.2 12 2.9 5.7 4.3 4.3l6.3 6.3 6.3-6.3z"/></svg>'; }
  function svgTag() { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.4 11.6 12.4 2.6A2 2 0 0 0 11 2H4a2 2 0 0 0-2 2v7a2 2 0 0 0 .6 1.4l9 9a2 2 0 0 0 2.8 0l7-7a2 2 0 0 0 0-2.8ZM6.5 8A1.5 1.5 0 1 1 8 6.5 1.5 1.5 0 0 1 6.5 8Z"/></svg>'; }

  /* --- Lightbox ------------------------------------------------------------ */
  var lb, lbStage, lastFocus;
  function buildLightbox() {
    lb = h('div', NS + '__lb', { 'aria-hidden': 'true' });
    lbStage = h('div', NS + '__lb-stage');
    var close = h('button', NS + '__lb-close', { type: 'button', 'aria-label': 'Close video' });
    close.innerHTML = svgClose();
    close.addEventListener('click', closeLightbox);
    lb.appendChild(lbStage);
    // Close lives on the overlay, not inside the stage — the stage clips
    // (overflow:hidden for rounded corners) and would eat the button.
    lb.appendChild(close);
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLightbox(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lb.classList.contains('is-open')) closeLightbox(); });
    document.body.appendChild(lb);
  }
  function openLightbox(videoId, trigger) {
    lastFocus = trigger || document.activeElement;
    var frame = h('iframe', null, {
      src: 'https://www.youtube.com/embed/' + videoId + '?autoplay=1&rel=0&modestbranding=1',
      title: 'Customer testimonial video',
      allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
      allowfullscreen: 'true'
    });
    var old = lbStage.querySelector('iframe');
    if (old) old.remove();
    lbStage.appendChild(frame);
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
    var closeBtn = lb.querySelector('.' + NS + '__lb-close');
    if (closeBtn) closeBtn.focus();
  }
  function closeLightbox() {
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    document.documentElement.style.overflow = '';
    var frame = lbStage.querySelector('iframe');
    if (frame) frame.remove(); // stops playback
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* --- Build the section --------------------------------------------------- */
  function buildSection() {
    var section = h('div', NS, { role: 'region', 'aria-label': 'Customer video testimonials' });
    var frame = h('div', NS + '__frame');
    var track = h('div', NS + '__track', { role: 'list' });

    TESTIMONIALS.forEach(function (t) {
      var card = h('div', NS + '__card', { role: 'listitem' });

      var thumb = h('button', NS + '__thumb', {
        type: 'button',
        'aria-label': 'Play video testimonial from ' + t.name
      });
      var img = h('img', null, {
        src: 'https://i.ytimg.com/vi/' + t.id + '/maxresdefault.jpg',
        alt: t.name + ' — ' + t.caseType,
        loading: 'lazy',
        decoding: 'async'
      });
      // maxresdefault is missing for some videos — fall back to the curated thumb.
      img.addEventListener('error', function () {
        if (img.getAttribute('data-fb')) return;
        img.setAttribute('data-fb', '1');
        img.src = t.fallback;
      });
      // Bottom-left play affordance — kept clear of the subject's face
      // (center of frame) so the person reads as social proof.
      var cta = h('span', NS + '__cta', { 'aria-hidden': 'true' });
      cta.innerHTML = '<span class="' + NS + '__cta-btn">' + svgPlay() +
        '</span><span class="' + NS + '__cta-txt">Watch story</span>';

      thumb.appendChild(img);
      thumb.appendChild(cta);
      thumb.addEventListener('click', function () { openLightbox(t.id, thumb); });

      var body = h('div', NS + '__body');
      var name = h('p', NS + '__name'); name.textContent = t.name;
      var role = h('p', NS + '__role'); role.textContent = t.role;
      var pill = h('span', NS + '__pill');
      pill.innerHTML = svgTag() + '<span>' + t.caseType + '</span>';
      body.appendChild(name);
      body.appendChild(role);
      body.appendChild(pill);

      card.appendChild(thumb);
      card.appendChild(body);
      track.appendChild(card);
    });

    var prev = h('button', NS + '__nav ' + NS + '__nav--prev', { type: 'button', 'aria-label': 'Previous testimonials' });
    prev.innerHTML = svgArrow('prev');
    var next = h('button', NS + '__nav ' + NS + '__nav--next', { type: 'button', 'aria-label': 'Next testimonials' });
    next.innerHTML = svgArrow('next');

    frame.appendChild(prev);
    frame.appendChild(track);
    frame.appendChild(next);
    section.appendChild(frame);

    var dots = h('div', NS + '__dots', { role: 'tablist', 'aria-label': 'Testimonial slides' });
    section.appendChild(dots);

    wireControls(track, prev, next, dots);
    return section;
  }

  /* --- Carousel controls (scroll-snap based) ------------------------------- */
  function wireControls(track, prev, next, dots) {
    var cards = track.children;

    function step() {
      if (!cards.length) return track.clientWidth;
      var gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 24;
      return cards[0].getBoundingClientRect().width + gap;
    }
    function nearestIndex() {
      var best = 0, min = Infinity;
      for (var i = 0; i < cards.length; i++) {
        var d = Math.abs(cards[i].offsetLeft - track.scrollLeft);
        if (d < min) { min = d; best = i; }
      }
      return best;
    }
    function update() {
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= (track.scrollWidth - track.clientWidth - 2);
      var active = nearestIndex();
      for (var i = 0; i < dots.children.length; i++) {
        dots.children[i].setAttribute('aria-current', i === active ? 'true' : 'false');
      }
    }

    // one dot per card
    for (var i = 0; i < cards.length; i++) {
      (function (idx) {
        var dot = h('button', NS + '__dot', { type: 'button', role: 'tab', 'aria-label': 'Go to testimonial ' + (idx + 1) });
        dot.addEventListener('click', function () {
          track.scrollTo({ left: cards[idx].offsetLeft, behavior: 'smooth' });
        });
        dots.appendChild(dot);
      })(i);
    }

    prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: 'smooth' }); });
    next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: 'smooth' }); });

    var raf;
    track.addEventListener('scroll', function () {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* --- Locate + replace the original block --------------------------------- */
  function findOriginal() {
    // Match the heading by its text, then climb to the enclosing section.
    var heads = document.querySelectorAll('h1,h2,h3,h4,.elementor-heading-title');
    for (var i = 0; i < heads.length; i++) {
      var txt = (heads[i].textContent || '').trim();
      if (txt.toLowerCase().indexOf(HEADING_TEXT.toLowerCase()) === 0) {
        var section = heads[i].closest('.elementor-section, section, .elementor-widget-wrap');
        var carousel = null;
        if (section) {
          carousel = section.querySelector('.elementor-widget-jet-carousel, .jet-carousel-wrap, .jet-carousel');
        }
        return { heading: heads[i], section: section, carousel: carousel };
      }
    }
    return null;
  }

  function inject(target) {
    if (document.querySelector('.' + NS)) return; // already injected
    var section = buildSection();

    if (target.carousel) {
      // Replace the widget that contains the carousel (keep the heading intact).
      var widget = target.carousel.closest('.elementor-widget-jet-carousel') || target.carousel;
      widget.parentNode.insertBefore(section, widget);
      widget.style.display = 'none';
    } else if (target.heading) {
      // No carousel found — drop the new block right after the heading widget.
      var anchor = target.heading.closest('.elementor-widget') || target.heading;
      anchor.parentNode.insertBefore(section, anchor.nextSibling);
    } else {
      return;
    }

    // Drop the whole testimonials section clear of the overflowing funding
    // card above it. Prefer the top-level Elementor section.
    var host = (target.heading && target.heading.closest('.elementor-top-section')) ||
               target.section;
    if (host) {
      host.classList.add(NS + '-host');
      clearOverlap(host, target.heading);
    }

    buildLightbox();
  }

  /* --- Dynamic top clearance ----------------------------------------------
   * The funding-form card in the section ABOVE this one overflows its own
   * section box and spills onto the heading. How far it overflows depends on
   * the hero copy, which changes over time — so measure the real visual bottom
   * of the section above and add only as much top margin as needed to leave a
   * clean gap above the heading. Re-runs after fonts/images settle and on
   * resize. */
  function clearOverlap(host, heading) {
    var prev = host.previousElementSibling;
    if (!prev) return;
    var ref = heading || host;
    var GAP = 30;      // desired clear gap above the heading
    var MAX = 300;     // safety clamp

    function visualBottom(el) {
      var max = el.getBoundingClientRect().bottom;
      var nodes = el.querySelectorAll('*');
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i], cs = getComputedStyle(n);
        if (cs.position === 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') continue;
        var b = n.getBoundingClientRect().bottom;
        if (b > max) max = b;
      }
      return max;
    }

    function apply() {
      // Corrective: measure the ACTUAL gap above the heading with the current
      // margin, then adjust by the difference. Self-compensates for margin
      // collapse and converges in one pass. Only ever adds space (never pulls
      // the block up past its natural position).
      var cur = parseFloat(host.style.marginTop) || 0;
      var gapNow = ref.getBoundingClientRect().top - visualBottom(prev);
      var next = Math.round(cur + (GAP - gapNow));
      next = Math.max(0, Math.min(next, MAX));
      host.style.setProperty('margin-top', next + 'px', 'important');
    }

    apply();
    setTimeout(apply, 400);   // after lazy images/fonts settle
    setTimeout(apply, 1200);
    var rz;
    window.addEventListener('resize', function () {
      clearTimeout(rz);
      rz = setTimeout(apply, 150);
    });
  }

  /* --- Boot: wait for the lazy-loaded block, then inject once -------------- */
  function boot() {
    var found = findOriginal();
    if (found && (found.carousel || found.heading)) {
      inject(found);
      return true;
    }
    return false;
  }

  function start() {
    if (boot()) return;
    var attempts = 0;
    var obs = new MutationObserver(function () {
      if (boot() || ++attempts > 200) obs.disconnect();
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
    // Safety timeout so the observer never lingers forever.
    setTimeout(function () { obs.disconnect(); }, 15000);
  }

  // Inject styles up front so there's no flash while we wait for the block.
  if (!document.getElementById(NS + '-style')) {
    var style = h('style', null, { id: NS + '-style' });
    style.appendChild(document.createTextNode(CSS));
    (document.head || document.documentElement).appendChild(style);
  }

  // Mida injects the variant after the DOM is ready, so start immediately.
  // (The MutationObserver in start() still covers the lazy-loaded block.)
  start();
})();
