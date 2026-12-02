// Longtail Watch — one scan cycle:
//   fetch universe (trending + new + megafilter) → dedupe → detect + score
//   → brief the top alerts → refresh batched prices for alert tokens
//   → record snapshots → write data/alerts.json → print a summary.
// Run: npm run scan   (or: node src/scan.js)
import { getTrendingPools, getNewPools, getMegafilterPools, getTokenPrices } from './coingecko.js';
import { detectAll } from './detect.js';
import { buildBrief } from './brief.js';
import { loadSnapshots, recordSnapshot, saveAlerts } from './store.js';
import { ATTRIBUTION, status } from './config.js';

const TOP_BRIEFS = 10;

export async function runScan() {
  const scannedAt = new Date().toISOString();
  const api = status();
  console.log(`[scan] ${scannedAt} — mode=${api.mode} (${api.base}), budget ${api.rateLimitPerMin}/min`);

  // Megafilter + batched token price are Pro/Analyst-only endpoints: on the
  // public API they return 401 ("Requests without API key are not allowed").
  // Verified live 2026-12-02. Skip them in public mode instead of burning
  // calls on known-401s; the client functions still work when a key is set.
  // Public mode: the free onchain quota is tiny (a couple of calls per short
  // window, enforced as 401 — observed live). Fetch sequentially with a gap;
  // Pro mode can run the three lists in parallel.
  const isPro = api.mode === 'pro';
  let trending = [], fresh = [], mega = [];
  if (isPro) {
    [trending, fresh, mega] = await Promise.all([
      getTrendingPools().catch((e) => { console.warn('[scan] trending failed:', e.message); return []; }),
      getNewPools().catch((e) => { console.warn('[scan] new pools failed:', e.message); return []; }),
      getMegafilterPools().catch((e) => { console.warn('[scan] megafilter failed:', e.message); return []; }),
    ]);
  } else {
    trending = await getTrendingPools().catch((e) => { console.warn('[scan] trending failed:', e.message); return []; });
    await new Promise((r) => setTimeout(r, 20_000));
    fresh = await getNewPools().catch((e) => { console.warn('[scan] new pools failed:', e.message); return []; });
  }

  // Dedupe by pool address; keep the first source that listed it.
  const byAddress = new Map();
  for (const p of [...trending, ...fresh, ...mega]) {
    if (p?.address && !byAddress.has(p.address)) byAddress.set(p.address, p);
  }
  const universe = [...byAddress.values()];
  console.log(`[scan] universe: ${universe.length} pools (trending ${trending.length}, new ${fresh.length}, megafilter ${mega.length})`);

  const snapshots = loadSnapshots();
  const detections = detectAll(universe, snapshots);
  const alerts = detections
    .filter((d) => d.isAlert)
    .sort((a, b) => b.score - a.score);

  // Independent price check for alert tokens (one batched call, max 100).
  const alertTokens = [...new Set(alerts.slice(0, TOP_BRIEFS).map((d) => d.pool.baseToken).filter(Boolean))];
  let prices = {};
  if (alertTokens.length && api.mode === 'pro') {
    try {
      prices = await getTokenPrices(alertTokens);
    } catch (e) {
      console.warn('[scan] batched token price failed:', e.message);
    }
  }

  const alertPayload = alerts.slice(0, TOP_BRIEFS).map((d) => {
    const brief = buildBrief(d);
    const live = d.pool.baseToken ? prices[d.pool.baseToken] : null;
    return {
      score: d.score,
      pool: {
        address: d.pool.address,
        name: d.pool.name,
        baseSymbol: d.pool.baseSymbol,
        dex: d.pool.dex,
        priceUsd: d.pool.priceUsd,
        livePriceUsd: live?.priceUsd ?? null,
        liveH24ChangePct: live?.h24ChangePct ?? null,
        fdvUsd: d.pool.fdvUsd,
        marketCapUsd: d.pool.marketCapUsd,
        reserveUsd: d.pool.reserveUsd,
        poolCreatedAt: d.pool.poolCreatedAt,
        volumeUsd: d.pool.volumeUsd,
        txnsH1: d.pool.txns?.h1,
        tradersH1: d.pool.tradersH1,
        priceChangePct: d.pool.priceChangePct,
        source: d.pool.source,
      },
      signals: d.signals,
      brief,
      detectedAt: scannedAt,
    };
  });

  recordSnapshot(universe, scannedAt);
  const payload = {
    version: 1,
    generatedAt: scannedAt,
    apiMode: api.mode,
    attribution: ATTRIBUTION,
    universeSize: universe.length,
    counts: { trending: trending.length, new: fresh.length, megafilter: mega.length },
    alerts: alertPayload,
    scanned: detections.length,
  };
  saveAlerts(payload);

  console.log(`[scan] ${alerts.length} alerts (score >= 40), top ${alertPayload.length} briefed.`);
  for (const a of alertPayload) {
    console.log(`  [${a.score}] ${a.pool.name} — ${a.brief.headline}`);
  }
  return payload;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runScan().catch((e) => {
    console.error('[scan] FAILED:', e.message);
    process.exit(1);
  });
}
