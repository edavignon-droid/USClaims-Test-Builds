// Compliance gate (calculator SPEC section 5). Lists every TODO(compliance) marker in the shipped files.
//   node tools/check-compliance.mjs               -> warns, exit 0 (dev / staging)
//   node tools/check-compliance.mjs --production  -> exit 1 while any marker remains
// Never remove markers to make this pass; they clear only with compliance sign-off.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = ['index.html', 'js/usc-calc.js', 'calculator/rates.json'];
const hits = [];
for (const f of files) {
  readFileSync(join(here, f), 'utf8').split('\n').forEach((line, i) => {
    if (line.includes('TODO(compliance)')) hits.push(`${f}:${i + 1}: ${line.trim().slice(0, 140)}`);
  });
}
const prod = process.argv.includes('--production');
console[prod && hits.length ? 'error' : 'log'](`${hits.length} TODO(compliance) marker(s)${hits.length ? ':\n  ' + hits.join('\n  ') : ''}`);
if (prod && hits.length) { console.error('Production build blocked until compliance clears these.'); process.exit(1); }
