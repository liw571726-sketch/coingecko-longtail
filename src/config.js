// Longtail Watch — config: env, API base URLs, rate budget, attribution.
// Zero runtime dependencies. Never logs or exposes the API key.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function loadDotEnv() {
  const env = {};
  const p = join(ROOT, '.env');
  if (!existsSync(p)) return env;
  for (const line of readFileSync(p, 'utf8').split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    env[m[1]] = v;
  }
  return env;
}

const fileEnv = loadDotEnv();
const env = (k, d = '') => process.env[k] ?? fileEnv[k] ?? d;

export const COINGECKO_API_KEY = env('COINGECKO_API_KEY', '').trim();
export const API_MODE = COINGECKO_API_KEY ? 'pro' : 'public';
// Pro host takes the key as x-cg-pro-api-key; public host takes no key.
export const API_BASE = COINGECKO_API_KEY
  ? 'https://pro-api.coingecko.com/api/v3'
  : 'https://api.coingecko.com/api/v3';

export const NETWORK = 'solana';
export const PORT = Number(env('PORT', '3000')) || 3000;

// Rate budget: public 30 calls/min, Pro/Analyst 250+/min.
// A scan cycle uses ~4 calls (trending + new + megafilter + 1 batched price).
// Cache TTL keeps repeat reads inside the budget.
export const RATE_LIMIT_PER_MIN = COINGECKO_API_KEY ? 250 : 30;
export const CACHE_TTL_MS = 60_000;
export const SCAN_INTERVAL_MS = 5 * 60_000; // suggested cron interval, not enforced

export const ATTRIBUTION = 'Data by CoinGecko API';
export const DATA_DIR = join(ROOT, 'data');
export const ALERTS_FILE = join(DATA_DIR, 'alerts.json');
export const SNAPSHOTS_FILE = join(DATA_DIR, 'snapshots.json');

export function apiHeaders() {
  const h = { Accept: 'application/json', 'User-Agent': 'longtail-watch/0.1.0' };
  if (COINGECKO_API_KEY) h['x-cg-pro-api-key'] = COINGECKO_API_KEY;
  return h;
}

// Safe status for the dashboard / logs: mode only, never the key.
export function status() {
  return {
    mode: API_MODE,
    base: API_BASE.replace('https://', '').split('/')[0],
    rateLimitPerMin: RATE_LIMIT_PER_MIN,
    attribution: ATTRIBUTION,
    keyPresent: Boolean(COINGECKO_API_KEY),
  };
}
