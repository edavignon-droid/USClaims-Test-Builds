/* Awards carousel (live homepage behavior): arrows move one badge, autoplay every 5 s, pauses while hovered
   or focused, stops for good after the visitor uses it, loops at either end. Native scroll-snap, so it swipes
   on touch. No autoplay with prefers-reduced-motion or while off screen. No dependencies, no storage. */
(function () {
  'use strict';
  var root = document.querySelector('[data-usc-awards]');
  if (!root) return;
  var track = root.querySelector('[data-usc-awards-track]');
  var prev = root.querySelector('[data-usc-awards-prev]');
  var next = root.querySelector('[data-usc-awards-next]');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var step = function () { var s = track.querySelector('.usc-awards__slide'); return s ? s.getBoundingClientRect().width : track.clientWidth; };
  var atEnd = function () { return track.scrollLeft + track.clientWidth >= track.scrollWidth - 2; };
  var go = function (dir) {
    if (dir > 0 && atEnd()) track.scrollTo({ left: 0, behavior: 'instant' });
    else if (dir < 0 && track.scrollLeft <= 1) track.scrollTo({ left: track.scrollWidth, behavior: 'instant' });
    else track.scrollBy({ left: dir * step(), behavior: reduce ? 'auto' : 'smooth' });
  };
  var stopped = reduce, paused = false, visible = false, timer = null;
  var tick = function () { if (!stopped && !paused && visible) go(1); };
  var stop = function () { stopped = true; clearInterval(timer); };
  prev.addEventListener('click', function () { stop(); go(-1); });
  next.addEventListener('click', function () { stop(); go(1); });
  track.addEventListener('pointerdown', stop);
  track.addEventListener('wheel', function (e) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) stop(); }, { passive: true });
  track.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); stop(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); stop(); go(-1); }
  });
  root.addEventListener('mouseenter', function () { paused = true; });
  root.addEventListener('mouseleave', function () { paused = false; });
  root.addEventListener('focusin', function () { paused = true; });
  root.addEventListener('focusout', function () { paused = false; });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: 0.3 }).observe(root);
  } else visible = true;
  if (!stopped) timer = setInterval(tick, 5000);
})();
