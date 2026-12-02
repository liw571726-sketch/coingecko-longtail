// Longtail Watch — local JSON snapshot store in data/ (gitignored).
// Keeps per-pool baselines so later cycles can compare against history:
// each pool keeps a rolling window (max 48 samples) of h1 volume, h1 txns,
// reserve and price, plus the last-seen timestamp. Writes are atomic
// (tmp file + rename) so a crash never leaves a half-written file.
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync } from 'node:fs';
import { ALERTS_FILE, DATA_DIR, SNAPSHOTS_FILE } from './config.js';

const MAX_SAMPLES = 48;

function ensureDir() {
  mkdirSync(DATA_DIR, { recursive: true });
}

function readJson(path, fallback) {
  try {
    if (!existsSync(path)) return fallback;
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJsonAtomic(path, obj) {
  ensureDir();
  const tmp = `${path}.tmp`;
  writeFileSync(tmp, JSON.stringify(obj, null, 2));
  renameSync(tmp, path);
}

export function loadSnapshots() {
  return readJson(SNAPSHOTS_FILE, { version: 1, pools: {} });
}

export function loadAlerts() {
  return readJson(ALERTS_FILE, { version: 1, generatedAt: null, scan: null, alerts: [] });
}

export function saveAlerts(payload) {
  writeJsonAtomic(ALERTS_FILE, payload);
}

// Record one cycle's pool stats into the rolling baselines.
export function recordSnapshot(pools, scannedAt) {
  const store = loadSnapshots();
  for (const p of pools) {
    if (!p.address) continue;
    const prev = store.pools[p.address] ?? { samples: [], firstSeen: scannedAt };
    const sample = {
      at: scannedAt,
      h1VolumeUsd: p.volumeUsd?.h1 ?? null,
      h1Txns: p.txns?.h1 ?? null,
      h1Traders: p.tradersH1 ?? null,
      reserveUsd: p.reserveUsd ?? null,
      priceUsd: p.priceUsd ?? null,
    };
    prev.samples = [...prev.samples, sample].slice(-MAX_SAMPLES);
    prev.lastSeen = scannedAt;
    prev.name = p.name;
    prev.poolCreatedAt = p.poolCreatedAt;
    store.pools[p.address] = prev;
  }
  store.updatedAt = scannedAt;
  writeJsonAtomic(SNAPSHOTS_FILE, store);
  return store;
}

// Median of a numeric field across a pool's samples (ignores nulls).
export function median(values) {
  const xs = values.filter((v) => typeof v === 'number' && Number.isFinite(v)).sort((a, b) => a - b);
  if (!xs.length) return null;
  const mid = Math.floor(xs.length / 2);
  return xs.length % 2 ? xs[mid] : (xs[mid - 1] + xs[mid]) / 2;
}

export function baselineFor(store, address) {
  const entry = store.pools[address];
  if (!entry || entry.samples.length < 1) return null;
  return {
    samples: entry.samples.length,
    firstSeen: entry.firstSeen,
    medianH1VolumeUsd: median(entry.samples.map((s) => s.h1VolumeUsd)),
    medianH1Txns: median(entry.samples.map((s) => s.h1Txns)),
    medianH1Traders: median(entry.samples.map((s) => s.h1Traders)),
    medianReserveUsd: median(entry.samples.map((s) => s.reserveUsd)),
    lastPriceUsd: entry.samples[entry.samples.length - 1]?.priceUsd ?? null,
  };
}
