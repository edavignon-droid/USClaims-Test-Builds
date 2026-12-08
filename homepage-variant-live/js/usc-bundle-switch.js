/* Bundle test switch (BUILD-SPEC section 7.1).
   Bundle variant = comparison + Do I Qualify + FAQ shown together. Control hides all three
   ([data-usc-test-section] elements) via CSS on html[data-usc-bundle="control"].
   Resolution order: ?usc_bundle=control|bundle (QA override) -> window.USC_BUNDLE_VARIANT (set by the
   A/B tool) -> data-usc-bundle already on <html> -> "bundle" (this page is the variant build).
   This file never decides which variant is live in production; the A/B tool does. */
(function () {
  'use strict';
  var VALID = { control: 1, bundle: 1 };
  var root = document.documentElement;
  var qa = null;
  try { qa = new URLSearchParams(window.location.search).get('usc_bundle'); } catch (e) {}
  var variant = (qa && VALID[qa] && qa) ||
    (VALID[window.USC_BUNDLE_VARIANT] && window.USC_BUNDLE_VARIANT) ||
    (VALID[root.getAttribute('data-usc-bundle')] && root.getAttribute('data-usc-bundle')) ||
    'bundle';
  root.setAttribute('data-usc-bundle', variant);
  window.USC_BUNDLE_VARIANT_RESOLVED = variant;

  if (qa) {
    // Visible QA pill only when the override is in the URL.
    document.addEventListener('DOMContentLoaded', function () {
      var other = variant === 'bundle' ? 'control' : 'bundle';
      var pill = document.createElement('div');
      pill.className = 'usc-qa-pill';
      pill.textContent = 'QA: ' + variant;
      var a = document.createElement('a');
      a.href = '?usc_bundle=' + other;
      a.textContent = 'switch to ' + other;
      pill.appendChild(a);
      document.body.appendChild(pill);
    });
  }
})();
