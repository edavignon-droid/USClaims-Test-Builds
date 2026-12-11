// calc-core.mjs
// Reference implementation of the USClaims calculator math.
// Pure functions: no DOM, no dependencies, no I/O. Port into the plugin source
// (or import as-is if the build supports ES modules). All rates and limits come
// from rates.json, passed in as `cfg`. Never hard-code a rate in UI code.

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

const clampInt = (n, min, max) => Math.min(Math.max(Math.trunc(n), min), max);

export function uscRatePercent(months, cfg) {
  const { tierMonths, tiers } = cfg.usclaims;
  const m = clampInt(months, cfg.limits.months.min, cfg.limits.months.max);
  const idx = Math.min(Math.ceil(m / tierMonths) - 1, tiers.length - 1);
  return tiers[idx];
}

export function competitorRatePercent(months, cfg) {
  const m = clampInt(months, cfg.limits.months.min, cfg.limits.months.max);
  const r = cfg.competitor.monthlyRatePercent / 100;
  return round2((Math.pow(1 + r, m) - 1) * 100);
}

/**
 * Apply defaults, min/max and cross-field limits.
 * Returns { values, adjustments } where adjustments lists every change made so the
 * UI can say what happened (never rewrite a field silently).
 * adjustment = { field, from, to, reason: 'min' | 'max' | 'max-of-worth' }
 */
export function normalizeInputs(raw, cfg) {
  const L = cfg.limits;
  const adjustments = [];
  const num = (v, fallback) => {
    const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/[^0-9.]/g, ''));
    return Number.isFinite(n) ? n : fallback;
  };
  const clamp = (field, value, min, max, maxReason) => {
    let out = value;
    if (out > max) {
      adjustments.push({ field, from: value, to: max, reason: maxReason });
      out = max;
    } else if (out < min) {
      adjustments.push({ field, from: value, to: min, reason: 'min' });
      out = min;
    }
    return out;
  };

  const worth = clamp('worth', Math.trunc(num(raw.worth, cfg.defaults.worth)), L.worth.min, L.worth.max, 'max');
  const settlement = clamp(
    'settlement',
    Math.trunc(num(raw.settlement, cfg.defaults.settlement)),
    L.settlement.min,
    (worth * L.settlement.maxPercentOfWorth) / 100,
    'max-of-worth'
  );
  const months = clamp('months', Math.trunc(num(raw.months, cfg.defaults.months)), L.months.min, L.months.max, 'max');
  const attorneyPercent = clamp(
    'attorneyPercent',
    Math.trunc(num(raw.attorneyPercent, cfg.defaults.attorneyPercent)),
    L.attorneyPercent.min,
    L.attorneyPercent.max,
    'max'
  );
  const need = clamp(
    'need',
    Math.trunc(num(raw.need, cfg.defaults.need)),
    L.need.min,
    (worth * L.need.maxPercentOfWorth) / 100,
    'max-of-worth'
  );

  return { values: { worth, settlement, months, attorneyPercent, need }, adjustments };
}

function segments(worth, keepRaw, fees, cost) {
  // Percent of case value, for stacked bars on a common scale. Never negative.
  const pct = (v) => Math.max(0, (v / worth) * 100);
  const feesPct = pct(fees);
  const costPct = pct(cost);
  const keepPct = keepRaw > 0 ? pct(keepRaw) : 0;
  return { keep: keepPct, fees: feesPct, cost: Math.min(costPct, Math.max(0, 100 - feesPct)) };
}

/** Next month at which USClaims costs the same as or less than the competitor model, after `months`. */
export function nextBreakEvenMonth(months, cfg) {
  for (let m = months + 1; m <= cfg.limits.months.max; m++) {
    if (uscRatePercent(m, cfg) <= competitorRatePercent(m, cfg)) return m;
  }
  return null;
}

/** Full month-by-month series for the cost-over-time chart. */
export function costOverTime(cfg) {
  const out = [];
  for (let month = cfg.limits.months.min; month <= cfg.limits.months.max; month++) {
    const usc = uscRatePercent(month, cfg);
    const competitor = competitorRatePercent(month, cfg);
    out.push({ month, usc, competitor, competitorCheaper: competitor < usc });
  }
  return out;
}

/** Compute every number the UI shows. `values` must come from normalizeInputs. */
export function compute(values, cfg) {
  const { worth, settlement, months, attorneyPercent, need } = values;
  const uscRate = uscRatePercent(months, cfg);
  const competitorRate = competitorRatePercent(months, cfg);

  const uscCost = round2((uscRate / 100) * need);
  const competitorCost = round2((competitorRate / 100) * need);
  const feesFull = round2((worth * attorneyPercent) / 100);
  const feesAtSettlement = round2((settlement * attorneyPercent) / 100);

  const settleNet = round2(settlement - feesAtSettlement);
  const uscNetRaw = round2(worth - feesFull - uscCost);
  const competitorNetRaw = round2(worth - feesFull - competitorCost);

  const costDifference = round2(competitorCost - uscCost); // > 0 means USClaims is cheaper
  const tie = cfg.headline.tieThresholdDollars;
  const headlineKind = Math.abs(costDifference) <= tie ? 'tie' : costDifference > 0 ? 'saves' : 'costsMore';

  return {
    inputs: { ...values },
    rates: { uscRate, competitorRate },
    cashNow: need,
    uscCost,
    competitorCost,
    uscTotalRepaid: round2(need + uscCost),
    competitorTotalRepaid: round2(need + competitorCost),
    feesFull,
    feesAtSettlement,
    settleNet,
    uscNetRaw,
    competitorNetRaw,
    uscNet: Math.max(0, uscNetRaw),
    competitorNet: Math.max(0, competitorNetRaw),
    keepMoreVsSettle: round2(Math.max(0, uscNetRaw) - settleNet),
    costDifference,
    headlineKind,
    nextBreakEvenMonth: headlineKind === 'costsMore' ? nextBreakEvenMonth(months, cfg) : null,
    flags: {
      negativeUsc: uscNetRaw < 0,
      negativeCompetitor: competitorNetRaw < 0,
      capReached: uscRate === Math.max(...cfg.usclaims.tiers)
    },
    segments: {
      settle: {
        ...segments(worth, settleNet, feesAtSettlement, 0),
        unrealized: Math.max(0, ((worth - settlement) / worth) * 100)
      },
      usc: segments(worth, uscNetRaw, feesFull, uscCost),
      competitor: segments(worth, competitorNetRaw, feesFull, competitorCost)
    }
  };
}

export const formatUSD = (n) =>
  '$' + Math.round(n).toLocaleString('en-US', { maximumFractionDigits: 0 });
