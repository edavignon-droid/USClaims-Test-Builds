/* Client drop-in (usc-tv2), copied verbatim from docs/usclaims-homepage-handoff/assets/usc-testimonials-embed.html. */
(function () {
  'use strict';
  if (window.__uscTestimonialsEmbed) return;   // render once per page
  window.__uscTestimonialsEmbed = true;

  var NS = 'usc-tv2';
  var DEFAULT_HEADING = 'What Our Customers Are Saying…';

  /* --- Which videos to show (edit / reorder here) ------------------------- */
  var TESTIMONIALS = [
    { id: 'yxVID5fxrzE', name: 'Wayne Lynch',       role: 'USClaims Claimant', caseType: 'Wrongful Death Case',
      fallback: 'https://usclaims.com/wp-content/uploads/2024/11/usclaims_testimonial_thumbnail-wayne_lynch-scaled-1.jpg' },
    { id: 'W7ahBbbrVVM', name: 'Amber Belcher',     role: 'USClaims Claimant', caseType: 'Motor Vehicle Accident Case',
      fallback: 'https://usclaims.com/wp-content/uploads/2023/08/thumb-3.jpg' },
    { id: '1eWH_dDfAz0', name: 'Gary McNair',       role: 'USClaims Claimant', caseType: 'Motor Vehicle Accident Case',
      fallback: 'https://usclaims.com/wp-content/uploads/2023/08/VideoThumbnail-GaryMcNair@2x.png' },
    { id: 'dBY940vc8gQ', name: 'Tosha Everett',     role: 'USClaims Claimant', caseType: 'Wrongful Death Case',
      fallback: 'https://usclaims.com/wp-content/uploads/2023/08/VideoThumbnail-ToshaEverett@2x.png' },
    { id: '-yACiGwNMCs', name: 'Floren Shkolnik',   role: 'USClaims Claimant', caseType: 'Premises Case',
      fallback: 'https://usclaims.com/wp-content/uploads/2024/01/Screenshot-2024-01-08-at-10.22.09-AM.png' },
    { id: 'TkM6ytF9SXo', name: 'Neomy-Miny Kwipu',  role: 'USClaims Claimant', caseType: 'Motor Vehicle Accident Case',
      fallback: 'https://usclaims.com/wp-content/uploads/2024/01/Screenshot-2024-01-08-at-10.17.17-AM.png' }
  ];

  /* --- Tiny DOM helpers -------------------------------------------------- */
  function h(tag, cls, attrs) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (attrs) for (var k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }
  function svgPlay() { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>'; }
  function svgArrow(d) {
    return d === 'prev'
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.4 7.4 14 6l-6 6 6 6 1.4-1.4L10.8 12z"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 16.6 10 18l6-6-6-6-1.4 1.4L13.2 12z"/></svg>';
  }
  function svgClose() { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.3 5.7 12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3 9.2 12 2.9 5.7 4.3 4.3l6.3 6.3 6.3-6.3z"/></svg>'; }
  function svgTag() { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.4 11.6 12.4 2.6A2 2 0 0 0 11 2H4a2 2 0 0 0-2 2v7a2 2 0 0 0 .6 1.4l9 9a2 2 0 0 0 2.8 0l7-7a2 2 0 0 0 0-2.8ZM6.5 8A1.5 1.5 0 1 1 8 6.5 1.5 1.5 0 0 1 6.5 8Z"/></svg>'; }

  /* --- Shared lightbox (one per page) ------------------------------------ */
  var lb, lbStage, lastFocus;
  function buildLightbox() {
    if (lb) return;
    lb = h('div', NS + '__lb', { 'aria-hidden': 'true' });
    lbStage = h('div', NS + '__lb-stage');
    var close = h('button', NS + '__lb-close', { type: 'button', 'aria-label': 'Close video' });
    close.innerHTML = svgClose();
    close.addEventListener('click', closeLightbox);
    lb.appendChild(lbStage);
    lb.appendChild(close); // on the overlay, not the stage (stage clips)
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

  /* --- Build one section ------------------------------------------------- */
  function buildSection(headingText) {
    var section = h('div', NS, { role: 'region', 'aria-label': 'Customer video testimonials' });

    if (headingText) {
      var head = h('h2', NS + '__head');
      head.textContent = headingText;
      section.appendChild(head);
    }

    var frame = h('div', NS + '__frame');
    var track = h('div', NS + '__track', { role: 'list' });

    TESTIMONIALS.forEach(function (t) {
      var card = h('div', NS + '__card', { role: 'listitem' });
      var thumb = h('button', NS + '__thumb', { type: 'button', 'aria-label': 'Play video testimonial from ' + t.name });
      var img = h('img', null, {
        src: 'https://i.ytimg.com/vi/' + t.id + '/maxresdefault.jpg',
        alt: t.name + ' — ' + t.caseType, loading: 'lazy', decoding: 'async'
      });
      img.addEventListener('error', function () {
        if (img.getAttribute('data-fb')) return;
        img.setAttribute('data-fb', '1');
        img.src = t.fallback;
      });
      var cta = h('span', NS + '__cta', { 'aria-hidden': 'true' });
      cta.innerHTML = '<span class="' + NS + '__cta-btn">' + svgPlay() + '</span><span class="' + NS + '__cta-txt">Watch story</span>';
      thumb.appendChild(img);
      thumb.appendChild(cta);
      thumb.addEventListener('click', function () { openLightbox(t.id, thumb); });

      var body = h('div', NS + '__body');
      var name = h('p', NS + '__name'); name.textContent = t.name;
      var role = h('p', NS + '__role'); role.textContent = t.role;
      var pill = h('span', NS + '__pill');
      pill.innerHTML = svgTag() + '<span>' + t.caseType + '</span>';
      body.appendChild(name); body.appendChild(role); body.appendChild(pill);

      card.appendChild(thumb); card.appendChild(body);
      track.appendChild(card);
    });

    var prev = h('button', NS + '__nav ' + NS + '__nav--prev', { type: 'button', 'aria-label': 'Previous testimonials' });
    prev.innerHTML = svgArrow('prev');
    var next = h('button', NS + '__nav ' + NS + '__nav--next', { type: 'button', 'aria-label': 'Next testimonials' });
    next.innerHTML = svgArrow('next');

    frame.appendChild(prev); frame.appendChild(track); frame.appendChild(next);
    section.appendChild(frame);

    var dots = h('div', NS + '__dots', { role: 'tablist', 'aria-label': 'Testimonial slides' });
    section.appendChild(dots);

    wireControls(track, prev, next, dots);
    return section;
  }

  /* --- Carousel controls (scroll-snap based) ----------------------------- */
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
    for (var i = 0; i < cards.length; i++) {
      (function (idx) {
        var dot = h('button', NS + '__dot', { type: 'button', role: 'tab', 'aria-label': 'Go to testimonial ' + (idx + 1) });
        dot.addEventListener('click', function () { track.scrollTo({ left: cards[idx].offsetLeft, behavior: 'smooth' }); });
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

  /* --- Render into each placeholder -------------------------------------- */
  function render() {
    var mounts = document.querySelectorAll('[data-usc-testimonials]');
    if (!mounts.length) return;
    buildLightbox();
    for (var i = 0; i < mounts.length; i++) {
      var m = mounts[i];
      if (m.getAttribute('data-usc-rendered')) continue;
      m.setAttribute('data-usc-rendered', '1');
      var hAttr = m.getAttribute('data-heading');
      var headingText = (hAttr === 'false' || hAttr === 'none') ? ''
                       : (hAttr && hAttr.trim() ? hAttr : DEFAULT_HEADING);
      m.appendChild(buildSection(headingText));
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render);
  } else {
    render();
  }
})();
