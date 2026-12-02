// Longtail Watch — anomaly detection + scoring (0–100).
// Signals (each contributes weighted points; a pool needs >= 40 to alert):
//   volumeSpike   h1 volume vs baseline median h1 volume (or vs h24/24 when no baseline)
//   priceMove     |h24 %| or |h6 %| move
//   traderSurge   h1 unique traders vs baseline median (or vs h24/24)
//   liquidityJump reserve vs baseline median reserve
//   newPoolRamp   pool < 24h old with high h1 volume / trader counts
//   buyPressure   h1 buys dominate sells (supporting signal, not an alert alone)
// Every score records which signals fired and the numbers behind them, so a
// brief can be generated from real values only. No invented thresholds are
// hidden: weights and cutoffs live in WEIGHTS / THRESHOLDS below.
export const THRESHOLDS = {
  volumeSpikeRatio: 2.0, // h1 volume >= 2x baseline median h1 volume
  volumeSpikeMinH1Usd: 500, // ignore dust-volume "spikes"
  priceMovePct: 20, // |h24| >= 20%
  priceMoveH6Pct: 15, // |h6| >= 15%
  traderSurgeRatio: 2.0,
  liquidityChangeRatio: 1.5, // reserve moved >= 50% vs baseline median
  newPoolMaxAgeH: 24,
  newPoolMinH1VolumeUsd: 5_000,
  newPoolMinH1Traders: 25,
  alertMinScore: 40,
};

export const WEIGHTS = {
  volumeSpike: 35,
  priceMove: 25,
  traderSurge: 15,
  liquidityJump: 10,
  newPoolRamp: 15,
  buyPressure: 5,
};

function ratio(now, base) {
  if (typeof now !== 'number' || typeof base !== 'number' || base <= 0) return null;
  return now / base;
}

function ageHours(poolCreatedAt, nowMs) {
  if (!poolCreatedAt) return null;
  const t = Date.parse(poolCreatedAt);
  if (!Number.isFinite(t)) return null;
  return (nowMs - t) / 3_600_000;
}

// Detect anomalies for one pool. `baseline` is null on the first cycle, in
// which case intraday ratios (h1 vs h24/24) stand in for history.
export function detectPool(pool, baseline, nowMs = Date.now()) {
  const signals = [];
  let score = 0;
  const v = pool.volumeUsd ?? {};
  const pc = pool.priceChangePct ?? {};
  const ageH = ageHours(pool.poolCreatedAt, nowMs);

  // 1. Volume spike — vs baseline median, else vs the h24 hourly average.
  // Young pools have truncated windows (h24 == h1 for a pool minutes old),
  // so h24/24 is NOT a valid baseline for them: for age < 6h there is no
  // volume-spike signal (new_pool_ramp covers the ramp); for 6–24h use h6/6.
  let volBase = baseline?.medianH1VolumeUsd ?? null;
  let volBaseLabel = 'baseline median';
  if (volBase == null) {
    if (ageH == null || ageH >= 24) {
      volBase = typeof v.h24 === 'number' ? v.h24 / 24 : null;
      volBaseLabel = '24h hourly average';
    } else if (ageH >= 6) {
      volBase = typeof v.h6 === 'number' ? v.h6 / 6 : null;
      volBaseLabel = '6h hourly average';
    }
  }
  const volRatio = ratio(v.h1, volBase);
  if (volRatio != null && volRatio >= THRESHOLDS.volumeSpikeRatio && (v.h1 ?? 0) >= THRESHOLDS.volumeSpikeMinH1Usd) {
    const pts = Math.min(WEIGHTS.volumeSpike, Math.round(WEIGHTS.volumeSpike * Math.min(volRatio / 4, 1.4)));
    score += pts;
    signals.push({
      type: 'volume_spike',
      label: `1h volume $${fmt(v.h1)} — ${volRatio.toFixed(1)}x ${volBaseLabel}`,
      value: volRatio,
      points: pts,
    });
  }

  // 2. Price move — h24 first, h6 as a faster catch.
  const move24 = typeof pc.h24 === 'number' ? Math.abs(pc.h24) : 0;
  const move6 = typeof pc.h6 === 'number' ? Math.abs(pc.h6) : 0;
  const move = Math.max(move24, move6);
  const moveWindow = move24 >= move6 ? '24h' : '6h';
  const moveCutoff = moveWindow === '24h' ? THRESHOLDS.priceMovePct : THRESHOLDS.priceMoveH6Pct;
  if (move >= moveCutoff) {
    const dir = (moveWindow === '24h' ? pc.h24 : pc.h6) >= 0 ? 'up' : 'down';
    const pts = Math.min(WEIGHTS.priceMove, Math.round(WEIGHTS.priceMove * Math.min(move / 100, 1.4)));
    score += pts;
    // For pools younger than the window, the API's % is since creation, not a full window.
    const sinceCreation = moveWindow === '24h' && ageH != null && ageH < 24
      ? ` (pool only ${ageH.toFixed(1)}h old — move is since creation)`
      : '';
    signals.push({
      type: 'price_move',
      label: `Price ${dir} ${move.toFixed(1)}% in ${moveWindow}${sinceCreation}`,
      value: move,
      direction: dir,
      points: pts,
    });
  }

  // 3. Trader surge. Same young-pool caveat as volume: h24 trader counts
  // are truncated for pools < 24h old, so without a baseline only pools
  // >= 24h old can fire this from the h24 average.
  let traderBase = baseline?.medianH1Traders ?? null;
  if (traderBase == null && (ageH == null || ageH >= 24)) {
    traderBase = typeof pool.tradersH24 === 'number' ? pool.tradersH24 / 24 : null;
  }
  const traderRatio = ratio(pool.tradersH1, traderBase);
  if (traderRatio != null && traderRatio >= THRESHOLDS.traderSurgeRatio && pool.tradersH1 >= 10) {
    const pts = Math.min(WEIGHTS.traderSurge, Math.round(WEIGHTS.traderSurge * Math.min(traderRatio / 4, 1)));
    score += pts;
    signals.push({
      type: 'trader_surge',
      label: `${pool.tradersH1} unique traders in 1h — ${traderRatio.toFixed(1)}x baseline`,
      value: traderRatio,
      points: pts,
    });
  }

  // 4. Liquidity change vs baseline (needs history).
  const liqRatio = ratio(pool.reserveUsd, baseline?.medianReserveUsd);
  if (liqRatio != null && (liqRatio >= THRESHOLDS.liquidityChangeRatio || liqRatio <= 1 / THRESHOLDS.liquidityChangeRatio)) {
    const dir = liqRatio >= 1 ? 'rose' : 'fell';
    score += WEIGHTS.liquidityJump;
    signals.push({
      type: 'liquidity_change',
      label: `Liquidity ${dir} to $${fmt(pool.reserveUsd)} (${liqRatio.toFixed(2)}x baseline median)`,
      value: liqRatio,
      points: WEIGHTS.liquidityJump,
    });
  }

  // 5. New-pool fast ramp.
  if (ageH != null && ageH <= THRESHOLDS.newPoolMaxAgeH) {
    const hot = (v.h1 ?? 0) >= THRESHOLDS.newPoolMinH1VolumeUsd || (pool.tradersH1 ?? 0) >= THRESHOLDS.newPoolMinH1Traders;
    if (hot) {
      score += WEIGHTS.newPoolRamp;
      signals.push({
        type: 'new_pool_ramp',
        label: `Pool created ${ageH.toFixed(1)}h ago, already $${fmt(v.h1)} 1h volume / ${pool.tradersH1} traders in 1h`,
        value: ageH,
        points: WEIGHTS.newPoolRamp,
      });
    }
  }

  // 6. Buy pressure (supporting only).
  const totalH1 = (pool.buysH1 ?? 0) + (pool.sellsH1 ?? 0);
  if (totalH1 >= 20) {
    const buyShare = pool.buysH1 / totalH1;
    if (buyShare >= 0.65 || buyShare <= 0.35) {
      const side = buyShare >= 0.65 ? 'buy' : 'sell';
      score += WEIGHTS.buyPressure;
      signals.push({
        type: 'buy_pressure',
        label: `${Math.round(buyShare * 100)}% of 1h trades are ${side}s (${pool.buysH1} buys / ${pool.sellsH1} sells)`,
        value: buyShare,
        direction: side,
        points: WEIGHTS.buyPressure,
      });
    }
  }

  score = Math.max(0, Math.min(100, score));
  return {
    pool,
    score,
    signals,
    isAlert: score >= THRESHOLDS.alertMinScore && signals.length > 0,
    ageHours: ageH,
    volumeRatio: volRatio,
    traderRatio,
    baselineSamples: baseline?.samples ?? 0,
  };
}

import { baselineFor } from './store.js';

export function detectAll(pools, snapshots, nowMs = Date.now()) {
  return pools.map((p) => detectPool(p, baselineFor(snapshots, p.address), nowMs));
}

function fmt(n) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return 'n/a';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return n.toFixed(0);
}
