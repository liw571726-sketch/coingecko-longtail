# Longtail Watch — Solana long-tail anomaly monitor agent

Entry for the Superteam + CoinGecko Long Tail hackathon (Dec 1–15 2026), **AI agents track**.

Watches Solana long-tail tokens via the CoinGecko Onchain API, detects
volume / price / liquidity anomalies, scores and ranks them, generates a
short research brief per anomaly, and surfaces an alert feed + dashboard.
Automates the alpha-hunting loop: scan → spot the anomaly → brief → alert.

Runs on **live data**. Built first against the public CoinGecko API (no key,
rate-limited); a Pro/Analyst key plugs in via `COINGECKO_API_KEY` when it
arrives. No key is ever committed — see `env.example`.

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
