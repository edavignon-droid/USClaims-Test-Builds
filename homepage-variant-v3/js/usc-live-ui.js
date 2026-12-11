/* Live-match UI: header menu (desktop dropdowns + mobile panel), sticky header that hides on
   scroll down and shows on scroll up (as on usclaims.com), Cases We Fund list/accordion with
   "See More Cases", and the mobile "Select Your State" dropdown built from the map links.
   No dependencies, no storage. */
(function () {
  'use strict';
  var mq = window.matchMedia('(max-width: 767px)');
  var header = document.querySelector('[data-usc-header]');

  /* ---- Header menu ---- */
  if (header) {
    var burger = header.querySelector('[data-usc-burger]');
    var toggles = header.querySelectorAll('.usc-menu__toggle');
    var closeSubs = function (except) {
      toggles.forEach(function (t) { if (t !== except) t.setAttribute('aria-expanded', 'false'); });
    };
    toggles.forEach(function (t) {
      t.addEventListener('click', function () {
        var open = t.getAttribute('aria-expanded') === 'true';
        closeSubs(t);
        t.setAttribute('aria-expanded', open ? 'false' : 'true');
      });
    });
    if (burger) burger.addEventListener('click', function () {
      var open = burger.getAttribute('aria-expanded') === 'true';
      burger.setAttribute('aria-expanded', open ? 'false' : 'true');
      header.classList.toggle('is-menu-open', !open);
      if (open) closeSubs();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      closeSubs();
      if (burger && header.classList.contains('is-menu-open')) { burger.click(); burger.focus(); }
    });
    document.addEventListener('click', function (e) { if (!header.contains(e.target)) closeSubs(); });

    /* Sticky: hide on scroll down, show on scroll up. */
    var lastY = window.scrollY, ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var y = window.scrollY;
        var hide = y > lastY && y > header.offsetHeight && !header.classList.contains('is-menu-open') && !header.contains(document.activeElement);
        header.classList.toggle('is-hidden', hide);
        header.classList.toggle('is-scrolled', y > 4);
        lastY = y; ticking = false;
      });
    }, { passive: true });
  }

  /* ---- Cases We Fund ---- */
  var list = document.querySelector('[data-usc-cases]');
  if (list) {
    var cases = Array.prototype.slice.call(list.querySelectorAll('.usc-case'));
    var setOpen = function (c, open) {
      c.classList.toggle('is-open', open);
      c.querySelector('button').setAttribute('aria-expanded', open ? 'true' : 'false');
      c.querySelector('.usc-case__panel').hidden = !open;
    };
    cases.forEach(function (c) {
      c.querySelector('button').addEventListener('click', function () {
        var open = c.classList.contains('is-open');
        if (mq.matches) { setOpen(c, !open); return; }       // mobile: independent accordion
        cases.forEach(function (o) { setOpen(o, o === c); }); // desktop: one selected, detail on the right
      });
    });
    var onMq = function () {
      if (mq.matches) return;
      var opened = cases.filter(function (c) { return c.classList.contains('is-open'); });
      cases.forEach(function (c) { setOpen(c, c === (opened[0] || cases[0])); });
    };
    mq.addEventListener ? mq.addEventListener('change', onMq) : mq.addListener(onMq);

    var more = document.querySelector('[data-usc-cases-more]');
    if (more) more.addEventListener('click', function () {
      var expanded = more.getAttribute('aria-expanded') === 'true';
      more.setAttribute('aria-expanded', expanded ? 'false' : 'true');
      list.classList.toggle('is-expanded', !expanded);
      more.textContent = expanded ? 'See More Cases' : 'See Fewer Cases';
      if (expanded) list.scrollIntoView({ block: 'start' });
    });
  }

  /* ---- Select Your State (all sizes; options come from the map links) ---- */
  var sel = document.querySelector('[data-usc-state-select]');
  if (sel) {
    var seen = {};
    document.querySelectorAll('.usc-map a[href]').forEach(function (a) {
      var href = a.getAttribute('href');
      if (seen[href]) return;
      seen[href] = 1;
      var name = a.getAttribute('aria-label') || (a.querySelector('title') || {}).textContent || '';
      var opt = document.createElement('option');
      opt.value = href; opt.textContent = name.trim();
      sel.appendChild(opt);
    });
    var opts = Array.prototype.slice.call(sel.options, 1).sort(function (a, b) { return a.textContent.localeCompare(b.textContent); });
    opts.forEach(function (o) { sel.appendChild(o); });
    sel.closest('[data-usc-state-select-wrap]').hidden = false;
    sel.addEventListener('change', function () { if (sel.value) window.location.href = sel.value; });
  }
})();
