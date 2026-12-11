// Browser tests (Playwright, preinstalled; no project dependency). Run: npm test
// Covers the bundle switch and map keyboard access. The calculator moved to /calculator/;
// its math tests stay in calculator/*.test.mjs.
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

test('bundle switch: default shows the three sections, ?usc_bundle=control hides them', { skip }, async () => {
  for (const [q, visible] of [['', true], ['?usc_bundle=control', false], ['?usc_bundle=bundle', true]]) {
    const { page, ctx } = await open(q);
    for (const id of ['lawsuit-loan-vs-pre-settlement-funding', 'do-i-qualify', 'faq'])
      assert.equal(await page.locator('#' + id).isVisible(), visible, q + ' ' + id);
    assert.equal(await page.locator('#calculator').isVisible(), true);
    await ctx.close();
  }
});

test('map: funded states are keyboard focusable links', { skip }, async () => {
  const { page, ctx } = await open();
  const link = page.locator('.usc-map a[aria-label="Texas"]');
  await link.focus();
  assert.equal(await link.evaluate((e) => e === document.activeElement), true);
  assert.match(await link.getAttribute('href'), /\/states\/texas-pre-settlement-funding\/$/);
  await ctx.close();
});
