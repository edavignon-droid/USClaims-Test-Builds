// Browser tests (Playwright, preinstalled; no project dependency). Run: npm test
// Covers CF-01, CF-03, CF-04, CF-05, CF-08 (subset), CF-10, error state, bundle switch, map keyboard access.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { /* skipped below */ }
const url = pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.html')).href;

const skip = !chromium && 'playwright not available';
let browser;
test.before(async () => { if (!skip) browser = await chromium.launch(); });
test.after(async () => { if (browser) await browser.close(); });

async function open(query = '', opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: opts.js !== false });
  const page = await ctx.newPage();
  await page.route(/^https?:/, (r) => r.abort()); // offline: no hotlinked images or YouTube
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url + query);
  return { page, ctx, errors };
}
const cell = (page, k, n = 0) => page.locator(`.usc-calc [data-k="${k}"]`).nth(n).textContent();

test('CF-03: defaults correct before JS (JS disabled) and after JS', { skip }, async () => {
  for (const js of [false, true]) {
    const { page, ctx } = await open('', { js });
    assert.equal(await cell(page, 'uscCost'), '$3,600');
    assert.equal(await cell(page, 'uscNet'), '$56,400');
    assert.equal(await cell(page, 'competitorNet'), '$54,889');
    assert.equal(await cell(page, 'settleNet'), '$30,000');
    await ctx.close();
  }
});

test('CF-01: typing updates results within 300 ms without blur', { skip }, async () => {
  const { page, ctx, errors } = await open();
  await page.fill('#usc-calc-need', '20000');
  await page.waitForTimeout(300);
  assert.equal(await cell(page, 'uscCost'), '$7,200');
  assert.equal(await page.locator('#usc-calc-need').evaluate((e) => e === document.activeElement), true);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('CF-02/CF-04: 99 months shows a persistent clamp notice; backspace from 40 works', { skip }, async () => {
  const { page, ctx } = await open();
  await page.fill('#usc-calc-months', '99');
  await page.waitForTimeout(350);
  const notice = page.locator('[data-calc-notice]');
  assert.equal((await notice.textContent()).trim(), 'Maximum is 48 months. We used 48 months.');
  await page.locator('#usc-calc-months').blur();
  assert.equal(await page.inputValue('#usc-calc-months'), '48');
  assert.match(await notice.textContent(), /Maximum is 48 months/); // stays until next edit
  await page.click('#usc-calc-fee');
  await page.keyboard.press('End');
  await page.keyboard.press('Backspace');
  assert.equal(await page.inputValue('#usc-calc-fee'), '4');
  assert.equal(await notice.textContent(), ''); // next edit clears it
  await ctx.close();
});

test('CF-10: months 48 / need 30,000 / fee 45 shows $0 and a note, no NaN', { skip }, async () => {
  const { page, ctx } = await open();
  await page.fill('#usc-calc-months', '48');
  await page.fill('#usc-calc-need', '30000');
  await page.fill('#usc-calc-fee', '45');
  await page.locator('#usc-calc-fee').blur();
  assert.equal(await cell(page, 'competitorNet'), '$0');
  assert.equal(await page.locator('[data-calc-negnote]').isVisible(), true);
  assert.ok(!(await page.locator('.usc-calc').textContent()).includes('NaN'));
  await ctx.close();
});

test('empty/invalid input keeps the last valid result and shows an inline message', { skip }, async () => {
  const { page, ctx } = await open();
  await page.fill('#usc-calc-worth', '');
  await page.waitForTimeout(350);
  assert.equal(await page.locator('#usc-calc-worth-error').textContent(), 'Enter a number.');
  assert.equal(await cell(page, 'uscNet'), '$56,400');
  const ev = await page.evaluate(() => window.dataLayer.filter((e) => e.event === 'calc_error'));
  assert.equal(ev.length, 1);
  assert.equal(ev[0].field, 'worth');
  await ctx.close();
});

test('CF-05/CF-08: badge hides on edit; Reset restores defaults and fires events', { skip }, async () => {
  const { page, ctx } = await open();
  const badge = page.locator('[data-calc-badge]');
  assert.equal(await badge.isVisible(), true);
  await page.fill('#usc-calc-need', '12000');
  await page.locator('#usc-calc-need').blur();
  assert.equal(await badge.isVisible(), false);
  await page.click('[data-calc-reset]');
  assert.equal(await badge.isVisible(), true);
  assert.equal(await page.inputValue('#usc-calc-need'), '10,000');
  assert.equal(await cell(page, 'uscNet'), '$56,400');
  await page.click('[data-calc-disclosure] summary');
  await page.waitForTimeout(100); // 'toggle' fires async
  const events = await page.evaluate(() => window.dataLayer.map((e) => e.event));
  for (const e of ['calc_start', 'calc_field_change', 'calc_reset', 'calc_disclosure_open']) assert.ok(events.includes(e), e);
  const all = await page.evaluate(() => window.dataLayer);
  all.forEach((e) => { assert.equal(e.calc_variant, 'control'); assert.equal(e.calc_version, '2026-12-04-draft'); });
  assert.equal(all.find((e) => e.event === 'calc_field_change').value_bucket, '5k-25k');
  await ctx.close();
});

test('calc_exposed fires once when scrolled into view', { skip }, async () => {
  const { page, ctx } = await open();
  await page.locator('#calculator').scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await page.mouse.wheel(0, 200);
  await page.waitForTimeout(200);
  const n = await page.evaluate(() => (window.dataLayer || []).filter((e) => e.event === 'calc_exposed').length);
  assert.equal(n, 1);
  await ctx.close();
});

test('bundle switch: default shows the three sections, ?usc_bundle=control hides them', { skip }, async () => {
  for (const [q, visible] of [['', true], ['?usc_bundle=control', false], ['?usc_bundle=bundle', true]]) {
    const { page, ctx } = await open(q);
    for (const id of ['lawsuit-loan-vs-pre-settlement-funding', 'do-i-qualify', 'faq'])
      assert.equal(await page.locator('#' + id).isVisible(), visible, q + ' ' + id);
    assert.equal(await page.locator('#calculator').isVisible(), true);
    await ctx.close();
  }
});

test('testimonials drop-in renders six cards and a lightbox opens/closes', { skip }, async () => {
  const { page, ctx, errors } = await open();
  assert.equal(await page.locator('#testimonials .usc-tv2__card').count(), 6);
  assert.equal(await page.locator('#testimonials .usc-tv2__head').count(), 0); // page owns the h2
  await page.locator('#testimonials .usc-tv2__thumb').first().click();
  assert.equal(await page.locator('.usc-tv2__lb.is-open iframe').count(), 1);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.usc-tv2__lb iframe').count(), 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('map: funded states are keyboard focusable links', { skip }, async () => {
  const { page, ctx } = await open();
  const link = page.locator('.usc-map a[aria-label="Texas"]');
  await link.focus();
  assert.equal(await link.evaluate((e) => e === document.activeElement), true);
  assert.match(await link.getAttribute('href'), /\/states\/texas-pre-settlement-funding\/$/);
  await ctx.close();
});
