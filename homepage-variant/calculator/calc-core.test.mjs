import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  uscRatePercent, competitorRatePercent, normalizeInputs, compute,
  nextBreakEvenMonth, costOverTime, formatUSD
} from './calc-core.mjs';

const cfg = JSON.parse(readFileSync(new URL('./rates.json', import.meta.url)));
const golden = JSON.parse(readFileSync(new URL('./golden-cases.json', import.meta.url)));

test('competitor anchors match the live table', () => {
  for (const [m, v] of Object.entries(golden.competitorAnchors)) {
    assert.equal(competitorRatePercent(Number(m), cfg), v, `month ${m}`);
  }
});

test('USClaims tiers by 6-month band, capped at 100', () => {
  const expected = { 1: 18, 6: 18, 7: 36, 12: 36, 13: 54, 18: 54, 19: 72, 24: 72, 25: 90, 30: 90, 31: 100, 48: 100 };
  for (const [m, v] of Object.entries(expected)) assert.equal(uscRatePercent(Number(m), cfg), v, `month ${m}`);
});

test('cheaper-month pattern: competitor cheaper at 1-4 and 7-8 only', () => {
  const cheaper = costOverTime(cfg).filter((r) => r.competitorCheaper).map((r) => r.month);
  assert.deepEqual(cheaper, [1, 2, 3, 4, 7, 8]);
});

for (const c of golden.cases) {
  test(`golden: ${c.name}`, () => {
    const { values, adjustments } = normalizeInputs(c.input, cfg);
    assert.deepEqual(adjustments, []);
    const r = compute(values, cfg);
    for (const [k, v] of Object.entries(c.expect)) {
      const actual = k === 'negativeCompetitor' ? r.flags.negativeCompetitor : r[k];
      assert.equal(actual, v, k);
    }
  });
}

test('normalizeInputs clamps and records adjustments', () => {
  const { values, adjustments } = normalizeInputs(
    { worth: 5000, settlement: 9000, months: 99, attorneyPercent: 0, need: 5000 }, cfg);
  assert.equal(values.settlement, 5000);
  assert.equal(values.months, 48);
  assert.equal(values.attorneyPercent, 1);
  assert.equal(values.need, 1500);
  assert.deepEqual(adjustments.map((a) => a.field).sort(), ['attorneyPercent', 'months', 'need', 'settlement']);
});

test('normalizeInputs strips formatting and falls back to defaults', () => {
  const { values } = normalizeInputs({ worth: '$250,000', need: '', months: 'abc' }, cfg);
  assert.equal(values.worth, 250000);
  assert.equal(values.need, cfg.defaults.need);
  assert.equal(values.months, cfg.defaults.months);
});

test('nextBreakEvenMonth is null when not costsMore', () => {
  const r = compute(normalizeInputs({}, cfg).values, cfg);
  assert.equal(r.nextBreakEvenMonth, null);
  assert.equal(nextBreakEvenMonth(9, cfg), 9 + 1 <= 48 ? 10 : null);
});

test('segments never negative and bars fit the case value', () => {
  const r = compute(normalizeInputs({ months: 48, need: 30000, attorneyPercent: 45 }, cfg).values, cfg);
  for (const s of [r.segments.usc, r.segments.competitor, r.segments.settle]) {
    assert.ok(s.keep >= 0 && s.fees >= 0 && s.cost >= 0);
    assert.ok(s.keep + s.fees + s.cost <= 100.0001);
  }
});

test('formatUSD', () => {
  assert.equal(formatUSD(56400), '$56,400');
});
