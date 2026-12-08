// Builds the accessible US map markup from source/us-map-paths.svg.txt (copy of the handoff asset).
// Funded states (data-link) become SVG <a> links (keyboard focusable); inactive states stay plain paths.
// Output: SVG + state list, inlined into index.html between the build:map markers by build.mjs.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const SITE = 'https://usclaims.com';

export function parseStates() {
  const src = readFileSync(join(root, 'source/us-map-paths.svg.txt'), 'utf8');
  const re = /<path\b([^>]*)>\s*<title>([^<]*)<\/title>\s*<\/path>/g;
  const states = [];
  let m;
  while ((m = re.exec(src))) {
    const attrs = m[1];
    const get = (n) => (attrs.match(new RegExp(`\\b${n}="([^"]*)"`)) || [])[1];
    states.push({ id: get('id'), d: get('d'), link: get('data-link'), inactive: /class="inactive"/.test(attrs), title: m[2] });
  }
  return states;
}

export function mapMarkup() {
  const states = parseStates();
  const funded = states.filter((s) => s.link && !s.inactive).sort((a, b) => a.title.localeCompare(b.title));
  const notFunded = states.filter((s) => s.inactive);
  const shapes = states.map((s) => s.link && !s.inactive
    ? `<a href="${SITE}${s.link}" aria-label="${s.title}"><path id="usc-map-${s.id}" d="${s.d}"><title>${s.title}</title></path></a>`
    : `<path id="usc-map-${s.id}" class="inactive" d="${s.d}"><title>${s.title}</title></path>`).join('\n');
  const list = funded.map((s) => `<li><a href="${SITE}${s.link}">${s.title}</a></li>`).join('');
  return { states, funded, notFunded, html:
`<svg class="usc-map" viewBox="0 0 1000 589" role="group" aria-label="Map of states where USClaims provides pre-settlement funding. Select a state to learn more.">
${shapes}
</svg>
<details class="usc-map-list">
<summary>List of states we fund</summary>
<ul>${list}</ul>
</details>` };
}
