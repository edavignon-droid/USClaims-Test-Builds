// Static checks on the built page. Run from usclaims-homepage/: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { compute, normalizeInputs, formatUSD } from '../calculator/calc-core.mjs';

const here = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(here, 'index.html'), 'utf8');
const cfg = JSON.parse(readFileSync(join(here, 'calculator/rates.json'), 'utf8'));
const text = (s) => s.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

test('build outputs are up to date (map, JSON-LD, calc core)', () => {
  execFileSync(process.execPath, [join(here, 'tools/build.mjs'), '--check'], { stdio: 'pipe' });
});

test('calculator teaser links to the calculator page (calculator removed from the homepage, AM feedback 2026-12-10)', () => {
  assert.match(html, /<section id="calculator"[^>]*usc-calc-teaser/);
  assert.ok(html.includes('href="https://usclaims.com/calculator/"'));
  assert.ok(!html.includes('js/usc-calc.js') && !html.includes('data-calc-variant'));
});

test('CF-12: no duplicate ids', () => {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert.deepEqual(dup, []);
});

test('every aria-describedby / aria-labelledby / href="#id" target exists', () => {
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  for (const m of html.matchAll(/aria-(?:describedby|labelledby)="([^"]+)"/g))
    for (const id of m[1].split(/\s+/)) assert.ok(ids.has(id), id);
  for (const m of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(m[1]), m[1]);
});

test('CTA copy: "Request Funding" only, never "Apply Now" or the old section labels', () => {
  assert.ok(!/apply now/i.test(text(html)));
  // Exception (Figma header design, approved 2026-12-10/11): the header CTA and the mobile menu's funding link read "Get Started".
  assert.equal((html.match(/>Get Started</g) || []).length, 2);
  assert.match(html, /class="usc-hbtn usc-hbtn--solid"[^>]*>Get Started</);
  assert.match(html, /usc-menu__item--mobile"><a class="usc-menu__link" href="https:\/\/usclaims.com\/how-to-apply\/">Get Started</);
  assert.ok(!/Check My Eligibility/.test(text(html)));
  const ctas = [...html.matchAll(/class="usc-btn[^"]*"[^>]*>([^<]+)</g)].map((m) => m[1]);
  // Non-funding navigation buttons: the states link and the calculator-page link.
  ctas.filter((t) => !['Select State', 'Calculate Savings'].includes(t)).forEach((t) => assert.equal(t, 'Request Funding'));
});

test('compliance markers and footnotes are still present', () => {
  // The calculator's markers (30% rule, competitor assumption, disclosure) moved off the page with the calculator.
  assert.ok(html.includes('TODO(compliance): confirm award wording') && html.includes('TODO(compliance): competitor comparison wording'));
  assert.ok(html.includes('*Funding subject to approval') && html.includes('**2X cap may not be applicable'));
});

test('bundle sections keep their ids and test hooks', () => {
  for (const [id, key] of [['lawsuit-loan-vs-pre-settlement-funding', 'compare'], ['do-i-qualify', 'qualify'], ['faq', 'faq']])
    assert.match(html, new RegExp(`id="${id}"[^>]*data-usc-test-section="${key}"`));
  assert.ok(html.includes('id="calculator"'));
  // Video testimonials section removed (2026-12-11).
  assert.ok(!html.includes('id="testimonials"') && !html.includes('usc-testimonials.js'));
});

test('FAQ: nine <details>, first open, JSON-LD questions match visible questions', () => {
  const faq = html.slice(html.indexOf('id="faq"'), html.indexOf('<!-- 13. CLOSING CTA'));
  const summaries = [...faq.matchAll(/<summary>([^<]+)</g)].map((m) => m[1].trim());
  assert.equal(summaries.length, 9);
  assert.match(faq, /<details open>/);
  const ld = JSON.parse(faq.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.deepEqual(ld.mainEntity.map((q) => q.name), summaries);
  // Every answer's first sentence appears verbatim in the visible answer.
  const bodies = [...faq.matchAll(/<div class="usc-accordion__body">([\s\S]*?)<\/div>/g)].map((m) => text(m[1]));
  ld.mainEntity.forEach((q, i) => assert.ok(bodies[i].startsWith(q.acceptedAnswer.text.split('. ')[0]), q.name));
});

test('map: 45 funded state links, six inactive states not linked', () => {
  const svg = html.slice(html.indexOf('<svg class="usc-map"'), html.indexOf('</svg>', html.indexOf('<svg class="usc-map"')));
  assert.equal((svg.match(/<a href="https:\/\/usclaims\.com\/states\/[a-z-]+-pre-settlement-funding\/"/g) || []).length, 45);
  for (const s of ['MT', 'AR', 'KY', 'WV', 'DC', 'MD']) assert.match(svg, new RegExp(`<path id="usc-map-${s}" class="inactive"`));
});
