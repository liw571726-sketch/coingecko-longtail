# Longtail Watch — submission pack (draft, prepared 2026-12-12)

Hackathon: Superteam + CoinGecko Long Tail (AI agents track)
Deadline: 2026-12-16 07:59 CST · Results: 2026-12-22
Prize pool: $25,000 USDC

## One-liner
An AI agent that watches Solana long-tail tokens via the CoinGecko Onchain
API, detects volume / price / liquidity anomalies, scores and ranks them,
and writes a short research brief per anomaly — automating the
scan → spot → brief → alert alpha-hunting loop.

## What is built (verified in repo)
- `src/coingecko.js` — CoinGecko Onchain API client (Solana): trending pools,
  new pools, megafilter (Pro), pool detail, batched token price.
- `src/detect.js` — anomaly detection + scoring/ranking.
- `src/brief.js` — research brief generated from the real numbers per alert.
- `src/scan.js` — one scan cycle: fetch → detect → score → brief → alerts.json.
- `src/server.js` + `public/index.html` — dashboard + JSON API.
- Public mode works keyless (rate-limited, sequential fetch + 401 backoff);
  Pro mode plugs in via `COINGECKO_API_KEY` in `.env` (never committed).
- Last scan on record: 2026-12-13, 47 pools (20 trending + 20 new +
  20 megafilter, deduped), 6 alerts with briefs, Pro mode. Top alert:
  Punch / SOL, score 75 (1h volume $515.7k, 11.9x 24h hourly average).
  Data by CoinGecko API.
- Repo: https://github.com/liw571726-sketch/coingecko-longtail

## Run
```bash
cp env.example .env   # fill COINGECKO_API_KEY for Pro mode (optional)
npm run scan          # one scan cycle
npm start             # dashboard at http://localhost:3000
```

## Still to do before submitting (checklist)
- [x] Push repo to GitHub — https://github.com/liw571726-sketch/coingecko-longtail
- [x] Pro key used via secure vault connector (never in chat or repo)
- [x] Fresh Pro scan 2026-12-13: 47 pools, 6 alerts
- [x] Demo video (45s) posted on X: https://x.com/weili66688/status/2132143370428686813
- [x] Submitted on Superteam Earn 2026-12-14 00:03 CST (profile weili66688); winners announced 2026-12-22. KYC only if prize won.
