/* USClaims homepage calculator: CONTROL variant + Phase 0 fixes (calculator SPEC CF-01..CF-12).
   All math comes from window.USCCalcCore (generated from calc-core.mjs + rates.json). No rates,
   tiers, limits or defaults are written here. No storage. Analytics only via window.dataLayer.
   v2 is out of scope for this build: a v2 request falls back to control (console note). */
(function () {
  'use strict';
  var core = window.USCCalcCore;
  var root = document.querySelector('.usc-calc');
  if (!core || !root) return;
  var cfg = core.cfg, L = cfg.limits, D = cfg.defaults;
  var FIELDS = ['worth', 'settlement', 'months', 'attorneyPercent', 'need'];
  var LABEL = { worth: 'Case value', settlement: 'Settlement offer', months: 'Months until settlement', attorneyPercent: 'Attorney fee', need: 'Cash you need now' };
  var DEBOUNCE_MS = 250;

  /* ---- Variant resolution (SPEC section 2) ---- */
  function resolveVariant() {
    var q = null;
    try { q = new URLSearchParams(location.search).get('usc_calc'); } catch (e) {}
    var v = q || window.USC_CALC_VARIANT || root.getAttribute('data-calc-variant') || 'control';
    if (v !== 'control') {
      if (window.console) console.info('[usc-calc] variant "' + v + '" is not in this build; rendering control.');
      v = 'control';
    }
    return v;
  }
  var variant = resolveVariant();
  root.setAttribute('data-calc-variant', variant);

  /* ---- Formatting ---- */
  var fmt = core.formatUSD;
  function fmtNum(n) { return Math.round(n).toLocaleString('en-US'); }
  function isMoney(f) { return f !== 'months' && f !== 'attorneyPercent'; }
  function display(f, n) { return isMoney(f) ? fmtNum(n) : String(n); }
  function unit(f, n) { return isMoney(f) ? fmt(n) : f === 'months' ? n + ' month' + (n === 1 ? '' : 's') : n + '%'; }

  /* ---- Analytics (SPEC section 7) ---- */
  function push(event, params) {
    window.dataLayer = window.dataLayer || [];
    var o = { event: event, calc_variant: variant, calc_version: cfg.version };
    if (params) for (var k in params) o[k] = params[k];
    window.dataLayer.push(o);
  }
  function bucket(f, n) {
    if (f === 'months') return n <= 6 ? '1-6' : n <= 12 ? '7-12' : n <= 24 ? '13-24' : '25-48';
    if (f === 'attorneyPercent') return n <= 25 ? '1-25' : n <= 33 ? '26-33' : n <= 40 ? '34-40' : '41-45';
    return n < 5000 ? '<5k' : n < 25000 ? '5k-25k' : n < 100000 ? '25k-100k' : n < 500000 ? '100k-500k' : '500k+';
  }

  /* ---- DOM ---- */
  var inputs = {}, errors = {}, wraps = {};
  FIELDS.forEach(function (f) {
    wraps[f] = root.querySelector('[data-field="' + f + '"]');
    inputs[f] = wraps[f].querySelector('input');
    errors[f] = wraps[f].querySelector('.usc-calc-error');
  });
  var badge = root.querySelector('[data-calc-badge]');
  var resetBtn = root.querySelector('[data-calc-reset]');
  var notice = root.querySelector('[data-calc-notice]');
  var negnote = root.querySelector('[data-calc-negnote]');
  var live = root.querySelector('[data-calc-live]');
  var results = root.querySelector('.usc-calc-results');
  var disclosure = root.querySelector('[data-calc-disclosure]');
  var cta = root.querySelector('[data-calc-cta]');
  var states = root.querySelector('[data-calc-states]');

  // Hints and state line from config (CF-04, CF-11). Static HTML carries the same text for no-JS.
  function setHint(f, text) {
    var hint = wraps[f].querySelector('.usc-calc-hint');
    var c = hint.innerHTML.match(/<!--[\s\S]*?-->/); // keep TODO(compliance) markers
    hint.textContent = text + ' ';
    if (c) hint.insertAdjacentHTML('beforeend', c[0]);
  }
  setHint('worth', 'Between ' + fmt(L.worth.min) + ' and ' + fmt(L.worth.max));
  setHint('settlement', 'From ' + fmt(L.settlement.min) + ' up to ' + (L.settlement.maxPercentOfWorth === 100 ? 'your case value' : L.settlement.maxPercentOfWorth + '% of case value'));
  setHint('months', 'Between ' + L.months.min + ' and ' + L.months.max + ' months');
  setHint('attorneyPercent', 'Between ' + L.attorneyPercent.min + '% and ' + L.attorneyPercent.max + '%');
  setHint('need', 'From ' + fmt(L.need.min) + ' up to ' + L.need.maxPercentOfWorth + '% of case value');
  if (states) states.textContent = 'Not available in: ' + cfg.stateExclusions.join(', ') + '.';

  /* ---- State ---- */
  var edited = false, started = false, lastResult = null, lastValues = null;
  var focusValue = {}, lastChangeAt = {}, debounceT = null, liveT = null;

  function parseField(f) {
    var raw = inputs[f].value.replace(/[$,%\s]/g, '').replace(/months?/i, '');
    if (raw === '') return { code: 'empty' };
    if (!/^\d+(\.\d+)?$/.test(raw)) return { code: 'invalid' };
    return { value: parseFloat(raw) };
  }
  function setError(f, code) {
    var msg = code === 'empty' ? 'Enter a number.' : code === 'invalid' ? 'Use numbers only.' : '';
    errors[f].textContent = msg;
    wraps[f].classList.toggle('is-invalid', !!msg);
    if (msg) inputs[f].setAttribute('aria-invalid', 'true'); else inputs[f].removeAttribute('aria-invalid');
  }

  var REASON = {
    max: function (f, to) { return 'Maximum is ' + unit(f, to); },
    min: function (f, to) { return 'Minimum is ' + unit(f, to); },
    'max-of-worth': function (f, to) {
      return f === 'need'
        ? 'Maximum is ' + L.need.maxPercentOfWorth + '% of your case value (' + fmt(to) + ')'
        : 'Maximum is your case value (' + fmt(to) + ')';
    }
  };

  /* Recalculate. Returns false (and keeps the last valid result) if any field is empty/invalid. */
  function recalc(opts) {
    opts = opts || {};
    var raw = {}, bad = false;
    FIELDS.forEach(function (f) {
      var p = parseField(f);
      if (p.code) {
        bad = true;
        if (opts.showErrors !== false) {
          if (errors[f].textContent === '') push('calc_error', { field: f, code: p.code });
          setError(f, p.code);
        }
      } else { setError(f, ''); raw[f] = p.value; }
    });
    if (bad) return false;
    var n = core.normalizeInputs(raw, cfg);
    var r = core.compute(n.values, cfg);
    lastValues = n.values;
    render(r, n.adjustments);
    if (opts.clamp) FIELDS.forEach(function (f) { inputs[f].value = display(f, n.values[f]); });
    return true;
  }

  function render(r, adjustments) {
    var cells = root.querySelectorAll('[data-k]');
    for (var i = 0; i < cells.length; i++) {
      var k = cells[i].getAttribute('data-k');
      cells[i].textContent = typeof r[k] === 'number' && isFinite(r[k]) ? fmt(r[k]) : '$0'; // never NaN/blank
    }
    // CF-04: persistent notice until the next edit
    notice.innerHTML = '';
    adjustments.forEach(function (a) {
      var p = document.createElement('p');
      p.textContent = REASON[a.reason](a.field, a.to) + '. We used ' + unit(a.field, a.to) + '.';
      notice.appendChild(p);
    });
    // CF-10
    negnote.hidden = !(r.flags.negativeUsc || r.flags.negativeCompetitor);
    // CF-07: polite, debounced screen-reader summary
    clearTimeout(liveT);
    liveT = setTimeout(function () {
      live.textContent = 'With USClaims you keep ' + fmt(r.uscNet) + '. Competitor model: ' + fmt(r.competitorNet) +
        '. Settle today: ' + fmt(r.settleNet) + '.';
    }, 700);
    lastResult = r;
  }

  /* ---- Events ---- */
  FIELDS.forEach(function (f) {
    var el = inputs[f];
    el.addEventListener('focus', function () { focusValue[f] = el.value; });
    el.addEventListener('input', function () {
      if (!edited) { edited = true; badge.hidden = true; }
      if (!started) { started = true; push('calc_start', { field: f }); }
      notice.innerHTML = '';
      clearTimeout(debounceT);
      debounceT = setTimeout(function () { recalc(); scheduleResultView(); }, DEBOUNCE_MS); // CF-01
    });
    el.addEventListener('blur', function () {
      clearTimeout(debounceT);
      var ok = recalc({ clamp: true }); // clamp on blur only
      if (ok && el.value !== focusValue[f]) {
        var now = Date.now();
        if (!lastChangeAt[f] || now - lastChangeAt[f] > 1000) {
          lastChangeAt[f] = now;
          push('calc_field_change', { field: f, value_bucket: bucket(f, lastValues[f]) });
        }
      }
    });
  });

  resetBtn.addEventListener('click', function () {
    FIELDS.forEach(function (f) { inputs[f].value = display(f, D[f]); setError(f, ''); });
    edited = false; badge.hidden = false;
    recalc();
    push('calc_reset');
  });

  disclosure.addEventListener('toggle', function () { if (disclosure.open) push('calc_disclosure_open'); });

  cta.addEventListener('click', function () {
    push('calc_cta_click', { cta: 'request', amount: lastValues ? lastValues.need : D.need });
  });

  /* calc_exposed: >= 50% visible, once per page view. calc_result_view: results visible >= 2 s after an edit, max once / 10 s. */
  var resultsVisible = false, resultViewT = null, lastResultView = 0;
  function scheduleResultView() {
    clearTimeout(resultViewT);
    resultViewT = setTimeout(function () {
      if (!resultsVisible || !lastResult) return;
      var now = Date.now();
      if (now - lastResultView < 10000) return;
      lastResultView = now;
      push('calc_result_view', { headline_kind: lastResult.headlineKind, months: lastResult.inputs.months });
    }, 2000);
  }
  if ('IntersectionObserver' in window) {
    var exposed = false;
    var section = root.closest('section') || root;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        // A tall section (mobile) can never reach a 0.5 ratio, so also accept half the viewport covered.
        var half = e.intersectionRatio >= 0.5 || e.intersectionRect.height >= window.innerHeight * 0.5;
        if (e.target === section && !exposed && e.isIntersecting && half) {
          exposed = true;
          push('calc_exposed');
          document.dispatchEvent(new CustomEvent('calc:exposed', { detail: { variant: variant } }));
        }
        if (e.target === results) resultsVisible = e.isIntersecting;
      });
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5] });
    io.observe(section);
    io.observe(results);
  }

  // Initial render from config (static HTML already shows the same defaults: CF-03)
  FIELDS.forEach(function (f) { inputs[f].value = display(f, D[f]); });
  recalc({ showErrors: false });
})();
