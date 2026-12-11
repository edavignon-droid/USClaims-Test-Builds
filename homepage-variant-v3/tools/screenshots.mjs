// Full-page screenshots at the BUILD-SPEC widths. Offline: hotlinked images and YouTube thumbnails are blocked,
// so the hero photo, badge and video thumbnails show as empty frames. Run: node tools/screenshots.mjs
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = join(dirname(fileURLToPath(import.meta.url)), '..');
const url = pathToFileURL(join(here, 'index.html')).href;
const browser = await chromium.launch();
for (const w of [1440, 1024, 768, 390, 320]) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } });
  await page.route(/^https?:/, (r) => r.abort());
  await page.goto(url);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  console.log(w, 'horizontal overflow px:', overflow);
  if (w === 320) {
    await page.locator('#calculator').screenshot({ path: join(here, 'screenshots/calculator-320.png') });
  } else {
    await page.screenshot({ path: join(here, `screenshots/home-${w}.png`), fullPage: true });
  }
  await page.close();
}
await browser.close();
