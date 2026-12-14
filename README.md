# Longtail Watch — Solana long-tail anomaly monitor agent

Entry for the Superteam + CoinGecko Long Tail hackathon (Dec 1–15 2026), **AI agents track**.

Watches Solana long-tail tokens via the CoinGecko Onchain API, detects
volume / price / liquidity anomalies, scores and ranks them, generates a
short research brief per anomaly, and surfaces an alert feed + dashboard.
Automates the alpha-hunting loop: scan → spot the anomaly → brief → alert.

Runs on **live data**. Built first against the public CoinGecko API (no key,
rate-limited); a Pro/Analyst key plugs in via `COINGECKO_API_KEY` when it
arrives. No key is ever committed — see `env.example`.

## Sample output

No API key handy? [SAMPLE_OUTPUT.md](SAMPLE_OUTPUT.md) is the real output of a
Pro-mode scan on 2026-12-13: 47 Solana pools scanned, 6 scored anomaly alerts
with research briefs (top alert: Punch / SOL, score 75 — 1h volume $515.7k,
11.9x its 24h hourly average).

## API notes (verified live 2026-12-02)

- Public host (`api.coingecko.com`): `trending_pools` and `new_pools` work
  without a key, but the free onchain quota is tiny — a couple of calls in a
  short window, then the API answers 401 and recovers after ~60–90s. The
  client handles this: public-mode scans fetch sequentially with a 20s gap
  and retry 401s with a long backoff. Recommended scan interval in public
  mode: every 5+ minutes.
- `megafilter` and `simple/token_price` return 401 without a key — they are
  Pro-only and are skipped in public mode (the client still implements them;
  they were verified working through the Pro API).
- Pro host (`pro-api.coingecko.com` + `x-cg-pro-api-key`): all five endpoints
  verified — trending, new, megafilter (`networks=solana`), pool detail,
  batched token price. Pro mode scans in parallel with the full universe.

## Run

```bash
cp env.example .env   # then fill COINGECKO_API_KEY when you have one (optional)
npm run scan          # one scan cycle: fetch → detect → score → brief → alerts.json
npm start             # dashboard at http://localhost:3000
```

## Layout

- `src/config.js` — env + API base URLs + rate-limit handling
- `src/coingecko.js` — CoinGecko Onchain API client (Solana)
- `src/detect.js` — anomaly detection + scoring
- `src/brief.js` — research brief generation from real numbers
- `src/store.js` — local snapshot store (baselines for comparison)
- `src/scan.js` — one scan cycle
- `src/server.js` — serves the dashboard + JSON API
- `public/index.html` — dashboard
- `data/` — runtime state (gitignored)

Data by CoinGecko API.
