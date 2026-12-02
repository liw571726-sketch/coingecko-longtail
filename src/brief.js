// Longtail Watch — deterministic research briefs from real numbers only.
// No invented facts: every sentence is built from the pool snapshot and the
// signals the detector fired. If a number is missing, the brief says so
// ("n/a") instead of guessing.
import { ATTRIBUTION } from './config.js';

const fmtUsd = (n) => {
  if (typeof n !== 'number' || !Number.isFinite(n)) return 'n/a';
  if (n === 0) return '$0';
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}k`;
  if (n >= 1) return `$${n.toFixed(2)}`;
  return `$${n.toExponential(2)}`;
};

const fmtPct = (n) => (typeof n === 'number' && Number.isFinite(n) ? `${n >= 0 ? '+' : ''}${n.toFixed(1)}%` : 'n/a');

const fmtPrice = (n) => {
  if (typeof n !== 'number' || !Number.isFinite(n)) return 'n/a';
  if (n === 0) return '$0';
  if (n >= 1) return `$${n.toFixed(4)}`;
  return `$${n.toExponential(2)}`;
};

export function riskFlags(pool, detection) {
  const flags = [];
  if (typeof pool.reserveUsd === 'number' && pool.reserveUsd < 10_000) {
    flags.push(`Very low liquidity (${fmtUsd(pool.reserveUsd)} in pool) — a single trade can move the price sharply.`);
  } else if (typeof pool.reserveUsd === 'number' && pool.reserveUsd < 50_000) {
    flags.push(`Low liquidity (${fmtUsd(pool.reserveUsd)} in pool) — expect high slippage on larger orders.`);
  }
  if (detection.ageHours != null && detection.ageHours < 24) {
    flags.push(`Very new pool (created ${detection.ageHours.toFixed(1)}h ago) — no track record; new-pool volatility and rug risk are highest here.`);
  } else if (detection.ageHours != null && detection.ageHours < 168) {
    flags.push(`Young pool (created ${detection.ageHours.toFixed(0)}h ago) — limited history.`);
  }
  if (typeof pool.fdvUsd === 'number' && typeof pool.marketCapUsd === 'number' && pool.marketCapUsd > 0
    && pool.fdvUsd / pool.marketCapUsd > 5) {
    flags.push(`FDV (${fmtUsd(pool.fdvUsd)}) is far above market cap (${fmtUsd(pool.marketCapUsd)}) — most supply is not yet circulating.`);
  }
  const sellSignal = detection.signals.find((s) => s.type === 'buy_pressure' && s.direction === 'sell');
  if (sellSignal) flags.push('Selling dominates the last hour of trades — the move may be distribution, not accumulation.');
  const downSignal = detection.signals.find((s) => s.type === 'price_move' && s.direction === 'down');
  if (downSignal) flags.push('Price is falling while activity spikes — momentum is downward, not upward.');
  if (!pool.reserveUsd) flags.push('Liquidity figure unavailable from the API — treat size and slippage as unknown.');
  return flags;
}

export function buildBrief(detection) {
  const { pool, score, signals } = detection;
  const v = pool.volumeUsd ?? {};
  const pc = pool.priceChangePct ?? {};
  const headline = signals[0]?.label ?? 'Unusual activity detected';
  const what = `${pool.name} (${pool.baseSymbol || 'unknown token'}) on ${pool.dex || 'unknown DEX'} — price ${fmtPrice(pool.priceUsd)}, `
    + `24h volume ${fmtUsd(v.h24)}, 1h volume ${fmtUsd(v.h1)}, liquidity ${fmtUsd(pool.reserveUsd)}, `
    + `FDV ${fmtUsd(pool.fdvUsd)}, market cap ${fmtUsd(pool.marketCapUsd)}.`;
  const moves = [
    `Price: 5m ${fmtPct(pc.m5)}, 1h ${fmtPct(pc.h1)}, 6h ${fmtPct(pc.h6)}, 24h ${fmtPct(pc.h24)}.`,
    `Volume: 1h ${fmtUsd(v.h1)} vs 6h ${fmtUsd(v.h6)} and 24h ${fmtUsd(v.h24)}.`,
    `Trades: ${pool.txns?.h1 ?? 'n/a'} in the last hour (${pool.buysH1 ?? 0} buys / ${pool.sellsH1 ?? 0} sells), `
    + `${pool.tradersH1 ?? 'n/a'} unique traders in 1h vs ${pool.tradersH24 ?? 'n/a'} in 24h.`,
  ];
  const why = signals.map((s) => s.label);
  const flags = riskFlags(pool, detection);
  const context = detection.baselineSamples > 0
    ? `Compared against ${detection.baselineSamples} earlier snapshot(s) of this pool from previous scans.`
    : 'No earlier snapshot of this pool exists yet — signals are measured against the pool\'s own 24h averages, not history. A second scan will sharpen the baseline.';
  return {
    title: `${pool.name} — anomaly score ${score}/100`,
    headline,
    what,
    moves,
    why,
    context,
    riskFlags: flags,
    score,
    signals: signals.map((s) => ({ type: s.type, label: s.label, points: s.points })),
    poolAddress: pool.address,
    baseToken: pool.baseToken,
    attribution: ATTRIBUTION,
  };
}
