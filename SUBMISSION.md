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
- Last scan on record: 2026-12-04, 40 pools (20 trending + 20 new),
  4 alerts with briefs, public mode. Data by CoinGecko API.

## Run
```bash
cp env.example .env   # fill COINGECKO_API_KEY for Pro mode (optional)
npm run scan          # one scan cycle
npm start             # dashboard at http://localhost:3000
```

## Still to do before submitting (checklist)
- [ ] Push repo to GitHub (currently local only, no remote) — needs owner's OK
- [ ] Set Pro key locally in `.env` (owner does this himself; never in chat)
- [ ] Fresh Pro scan so demo numbers are current (last scan was Dec 4, public mode)
- [ ] Dashboard screenshot(s) for the submission form
- [ ] Submit on Superteam Earn + KYC (owner's steps)
