# Sample scan output

Real output from a Pro-mode scan on 2026-12-13 (47 pools scanned: 20 trending + 20 new + 20 megafilter, deduped; 6 alerts). Included so the output can be reviewed without an API key — public-mode scans are rate-limited by CoinGecko and may need a few minutes of backoff.

Data by CoinGecko API.

## Punch / SOL — anomaly score 75/100

**1h volume $515.7k — 11.9x 24h hourly average**

Punch / SOL (Punch) on pumpswap — price $9.06e-4, 24h volume $1.04M, 1h volume $515.7k, liquidity $70.6k, FDV $881.7k, market cap $0.

- Price: 5m -6.0%, 1h +160.3%, 6h +323.9%, 24h +815.3%.
- Volume: 1h $515.7k vs 6h $821.2k and 24h $1.04M.
- Trades: 7211 in the last hour (3815 buys / 3396 sells), 1506 unique traders in 1h vs 2648 in 24h.

Why it flagged:
- 1h volume $515.7k — 11.9x 24h hourly average
- Price up 815.3% in 24h
- 1506 unique traders in 1h — 13.6x baseline

Risk flags:
- Young pool (created 53h ago) — limited history.

Pool: `FnMRwJWA9N4j4GjdXhvt2DHuS6XC4aCpfubrWbmSHmVT`

## CALYPSO / ANT — anomaly score 42/100

**1h volume $162.6k — 2.0x 24h hourly average**

CALYPSO / ANT (CALYPSO) on pumpswap — price $9.15e-4, 24h volume $1.95M, 1h volume $162.6k, liquidity $102.9k, FDV $895.0k, market cap $0.

- Price: 5m +11.9%, 1h -19.1%, 6h -28.5%, 24h -53.9%.
- Volume: 1h $162.6k vs 6h $405.9k and 24h $1.95M.
- Trades: 1552 in the last hour (871 buys / 681 sells), 585 unique traders in 1h vs 4825 in 24h.

Why it flagged:
- 1h volume $162.6k — 2.0x 24h hourly average
- Price down 53.9% in 24h
- 585 unique traders in 1h — 2.9x baseline

Risk flags:
- Young pool (created 44h ago) — limited history.
- Price is falling while activity spikes — momentum is downward, not upward.

Pool: `5enUU5Q6FZhMa643KRhX2UrXyfs4dtCrvj9S4uSEEGCh`

## PULSE / SOL — anomaly score 41/100

**Price down 83.7% in 6h**

PULSE / SOL (PULSE) on pumpswap — price $3.49e-5, 24h volume $674.4k, 1h volume $45.5k, liquidity $11.5k, FDV $34.8k, market cap $0.

- Price: 5m -16.5%, 1h -52.3%, 6h -83.7%, 24h +44.8%.
- Volume: 1h $45.5k vs 6h $263.5k and 24h $674.4k.
- Trades: 13190 in the last hour (11999 buys / 1191 sells), 3453 unique traders in 1h vs 11929 in 24h.

Why it flagged:
- Price down 83.7% in 6h
- Pool created 7.4h ago, already $45.5k 1h volume / 3453 traders in 1h
- 91% of 1h trades are buys (11999 buys / 1191 sells)

Risk flags:
- Low liquidity ($11.5k in pool) — expect high slippage on larger orders.
- Very new pool (created 7.4h ago) — no track record; new-pool volatility and rug risk are highest here.
- Price is falling while activity spikes — momentum is downward, not upward.

Pool: `27FeGhohz2sDefGK4AHEwhxVGUeBdHjJ64vfmGPDZUXH`

## CONCENTRIC / SOL — anomaly score 40/100

**Price up 342.3% in 24h (pool only 18.1h old — move is since creation)**

CONCENTRIC / SOL (CONCENTRIC) on pumpswap — price $1.13e-4, 24h volume $2.55M, 1h volume $23.8k, liquidity $25.0k, FDV $108.2k, market cap $0.

- Price: 5m -1.5%, 1h -15.9%, 6h -15.0%, 24h +342.3%.
- Volume: 1h $23.8k vs 6h $344.3k and 24h $2.55M.
- Trades: 558 in the last hour (315 buys / 243 sells), 266 unique traders in 1h vs 7732 in 24h.

Why it flagged:
- Price up 342.3% in 24h (pool only 18.1h old — move is since creation)
- Pool created 18.1h ago, already $23.8k 1h volume / 266 traders in 1h

Risk flags:
- Low liquidity ($25.0k in pool) — expect high slippage on larger orders.
- Very new pool (created 18.1h ago) — no track record; new-pool volatility and rug risk are highest here.

Pool: `5YKGbzxj6pu3tvoFXi4hvNfA8hNWKhq7ruFqvsco5kh4`

## FAUCAT / SOL — anomaly score 40/100

**Price up 207.4% in 24h (pool only 23.8h old — move is since creation)**

FAUCAT / SOL (FAUCAT) on pumpswap — price $7.28e-5, 24h volume $2.71M, 1h volume $28.9k, liquidity $20.7k, FDV $68.3k, market cap $0.

- Price: 5m +4.5%, 1h -23.6%, 6h -18.0%, 24h +207.4%.
- Volume: 1h $28.9k vs 6h $141.5k and 24h $2.71M.
- Trades: 1645 in the last hour (868 buys / 777 sells), 242 unique traders in 1h vs 6281 in 24h.

Why it flagged:
- Price up 207.4% in 24h (pool only 23.8h old — move is since creation)
- Pool created 23.8h ago, already $28.9k 1h volume / 242 traders in 1h

Risk flags:
- Low liquidity ($20.7k in pool) — expect high slippage on larger orders.
- Very new pool (created 23.8h ago) — no track record; new-pool volatility and rug risk are highest here.

Pool: `6uqhPBq53KRT2V4BTfTFg39SU8nw26ycEQrv9L7SB1cK`

## BRUME / SOL — anomaly score 40/100

**Price up 519.7% in 24h (pool only 4.7h old — move is since creation)**

BRUME / SOL (BRUME) on pumpswap — price $1.16e-4, 24h volume $1.29M, 1h volume $83.3k, liquidity $23.3k, FDV $115.9k, market cap $0.

- Price: 5m -7.3%, 1h +7.7%, 6h +519.7%, 24h +519.7%.
- Volume: 1h $83.3k vs 6h $1.29M and 24h $1.29M.
- Trades: 2224 in the last hour (1214 buys / 1010 sells), 719 unique traders in 1h vs 4629 in 24h.

Why it flagged:
- Price up 519.7% in 24h (pool only 4.7h old — move is since creation)
- Pool created 4.7h ago, already $83.3k 1h volume / 719 traders in 1h

Risk flags:
- Low liquidity ($23.3k in pool) — expect high slippage on larger orders.
- Very new pool (created 4.7h ago) — no track record; new-pool volatility and rug risk are highest here.

Pool: `A98T6KbEJwYEdeQu9D5xr8nXraRRhR8PrivxSZiTssFm`
