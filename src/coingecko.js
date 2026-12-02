// Longtail Watch — CoinGecko Onchain API client (Solana).
// Endpoints verified live via the Pro helper on 2026-12-02:
//   /onchain/networks/solana/trending_pools, /new_pools,
//   /onchain/pools/megafilter?networks=solana,
//   /onchain/networks/solana/pools/{address},
//   /onchain/simple/networks/solana/token_price/{addresses}
// Same paths work on the public host; only the base URL + key header differ.
// Zero deps: global fetch, in-memory cache, 429 backoff with Retry-After.
import { API_BASE, API_MODE, CACHE_TTL_MS, NETWORK, apiHeaders } from './config.js';

const cache = new Map(); // url -> { at, body }

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function getJson(path, { useCache = true } = {}) {
  const url = `${API_BASE}${path}`;
  const hit = cache.get(url);
  if (useCache && hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.body;

  let lastErr;
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, { headers: apiHeaders(), redirect: 'manual' });
    if (res.status === 429) {
      const retryAfter = Number(res.headers.get('retry-after') || 0);
      const wait = (retryAfter > 0 ? retryAfter * 1000 : 2000 * 2 ** attempt);
      console.warn(`[coingecko] 429 on ${path} — backing off ${Math.round(wait / 1000)}s (attempt ${attempt + 1}/4)`);
      await sleep(wait);
      continue;
    }
    // Unauthenticated onchain calls are throttled as 401, not 429: after a
    // couple of calls in a short window the public API answers 401 and
    // recovers after ~60–90s (observed live 2026-12-02). In public mode
    // treat 401 as retryable with a long backoff; in Pro mode a 401 means
    // the key itself is wrong, so fail fast instead of hammering.
    if (res.status === 401 && API_MODE === 'public') {
      const wait = 30_000 * (attempt + 1);
      console.warn(`[coingecko] 401 on ${path} in public mode (free onchain quota) — backing off ${wait / 1000}s (attempt ${attempt + 1}/3)`);
      await sleep(wait);
      if (attempt >= 2) {
        const body = await res.text().catch(() => '');
        throw new Error(`CoinGecko 401 on ${path} after retries: ${body.slice(0, 200)}`);
      }
      continue;
    }
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`CoinGecko ${res.status} on ${path}: ${body.slice(0, 200)}`);
    }
    const body = await res.json();
    cache.set(url, { at: Date.now(), body });
    return body;
  }
  throw lastErr ?? new Error(`CoinGecko request failed after retries: ${path}`);
}

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

// Flatten one GeckoTerminal-style pool object into the shape the detector uses.
export function normalizePool(p) {
  const a = p?.attributes ?? {};
  const vol = a.volume_usd ?? {};
  const tx = a.transactions ?? {};
  const pc = a.price_change_percentage ?? {};
  const name = a.name ?? '';
  const [baseSymbol = '', quoteSymbol = ''] = name.split(' / ');
  return {
    address: a.address ?? p?.id?.replace(/^solana_/, ''),
    name,
    baseSymbol,
    quoteSymbol,
    dex: p?.relationships?.dex?.data?.id ?? null,
    baseToken: p?.relationships?.base_token?.data?.id?.replace(/^solana_/, '') ?? null,
    quoteToken: p?.relationships?.quote_token?.data?.id?.replace(/^solana_/, '') ?? null,
    priceUsd: num(a.base_token_price_usd),
    fdvUsd: num(a.fdv_usd),
    marketCapUsd: num(a.market_cap_usd),
    reserveUsd: num(a.reserve_in_usd),
    poolCreatedAt: a.pool_created_at ?? null,
    volumeUsd: { m5: num(vol.m5), m15: num(vol.m15), m30: num(vol.m30), h1: num(vol.h1), h6: num(vol.h6), h24: num(vol.h24) },
    txns: {
      h1: (num(tx.h1?.buys) ?? 0) + (num(tx.h1?.sells) ?? 0),
      h6: (num(tx.h6?.buys) ?? 0) + (num(tx.h6?.sells) ?? 0),
      h24: (num(tx.h24?.buys) ?? 0) + (num(tx.h24?.sells) ?? 0),
    },
    buysH1: num(tx.h1?.buys) ?? 0,
    sellsH1: num(tx.h1?.sells) ?? 0,
    tradersH1: num(tx.h1?.unique_traders) ?? 0,
    tradersH24: num(tx.h24?.unique_traders) ?? 0,
    priceChangePct: { m5: num(pc.m5), m15: num(pc.m15), m30: num(pc.m30), h1: num(pc.h1), h6: num(pc.h6), h24: num(pc.h24) },
    source: null, // filled in by the caller (trending | new | megafilter)
  };
}

function poolsFrom(body, source) {
  const list = Array.isArray(body?.data) ? body.data : [];
  return list.map((p) => ({ ...normalizePool(p), source }));
}

export async function getTrendingPools() {
  return poolsFrom(await getJson(`/onchain/networks/${NETWORK}/trending_pools`), 'trending');
}

export async function getNewPools() {
  return poolsFrom(await getJson(`/onchain/networks/${NETWORK}/new_pools`), 'new');
}

// Megafilter is a cross-network screener; networks=solana scopes it (verified live).
export async function getMegafilterPools() {
  return poolsFrom(await getJson(`/onchain/pools/megafilter?networks=${NETWORK}`), 'megafilter');
}

export async function getPool(address) {
  const body = await getJson(`/onchain/networks/${NETWORK}/pools/${address}`, { useCache: false });
  return body?.data ? { ...normalizePool(body.data), source: 'detail' } : null;
}

// Batched token price, up to 100 addresses per call (API limit).
// Returns { address: { priceUsd, h24ChangePct } }.
export async function getTokenPrices(addresses) {
  const out = {};
  const uniq = [...new Set(addresses.filter(Boolean))];
  for (let i = 0; i < uniq.length; i += 100) {
    const chunk = uniq.slice(i, i + 100);
    const body = await getJson(
      `/onchain/simple/networks/${NETWORK}/token_price/${chunk.join(',')}?include_24hr_price_change=true`,
      { useCache: false },
    );
    const prices = body?.data?.attributes?.token_prices ?? {};
    const changes = body?.data?.attributes?.h24_price_change_percentage ?? {};
    for (const addr of chunk) {
      if (prices[addr] != null) {
        out[addr] = { priceUsd: num(prices[addr]), h24ChangePct: num(changes[addr]) };
      }
    }
  }
  return out;
}

export { API_MODE };
