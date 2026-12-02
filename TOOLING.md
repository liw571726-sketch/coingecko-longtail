# Tooling — CoinGecko + Solana (set up 2026-12-02)

Skills: `~/workspace/custom-skills/coingecko/SKILL.md` (adapted from
https://github.com/coingecko/skills) and
`~/workspace/custom-skills/solana-dev/SKILL.md` (adapted from
https://github.com/solana-foundation/solana-dev-skill, v2.8.0). Both are
read-and-rewrite adaptations, not raw clones; upstream `references/` for
solana-dev live in its repo, linked from the skill.

## Keys — hard rule

The Analyst Pro key lives **only** in the registered connection
`custom.coingecko` and is used **only** through:

```bash
python3 ~/workspace/custom-connectors/custom.coingecko/bin/cg.py <path> [key=value ...]
```

Never put the key in any file, config, env var, log or chat message.
`env.example` keeps `COINGECKO_API_KEY=` empty on purpose; `.env` is
gitignored. Key expires 2026-12-31.

## MCP servers (all keyless in this workspace)

| Server | URL / command | Notes |
|---|---|---|
| CoinGecko free (remote) | `https://mcp.api.coingecko.com/mcp` | Streamable HTTP. Tools: `execute`, `search_docs`. **Verified live.** |
| CoinGecko Pro (remote) | `https://mcp.pro-api.coingecko.com/mcp` | Documented only; key via browser auth, never embedded. Use `cg.py` instead. |
| CoinGecko local (stdio) | `npx -y @coingecko/coingecko-mcp` | Starts keyless, but `execute` needs a Pro/Demo key (SDK error otherwise) and local code exec needs Deno (pin 2.0.0; 2.9.6 breaks the worker). **Not used here.** |
| Solana Developer MCP | `https://mcp.solana.com/mcp` | Keyless. Tools: `Solana_Expert__Ask_For_Help`, `Solana_Documentation_Search`, `list_sections`, `get_documentation`, `program_autofixer`. **Verified live.** |

Config template: `mcp-config.example.json` (key slot empty). Verification
scripts: `scripts/mcp-check.mjs` (remote HTTP) and
`scripts/stdio-check.mjs` (local stdio).

```bash
# Keyless remote MCP: SOL price via execute
node scripts/mcp-check.mjs https://mcp.api.coingecko.com/mcp execute \
  '{"code":"async function run(client) { return await client.simple.price.get({ vs_currencies: \"usd\", ids: \"solana\" }); }","intent":"check"}'
# Solana MCP: list tools
node scripts/mcp-check.mjs https://mcp.solana.com/mcp
# Local stdio server smoke test (needs Deno for execute; execute fails keyless — expected)
node scripts/stdio-check.mjs
```

## Live verification results (2026-12-02 ~17:08 CST)

- **Pro via `cg.py`**: `/api/v3/ping` → `{"gecko_says": "(V3) To the Moon!"}`.
  SOL onchain price $72.388, 24h −1.506%. Pro trending pools (24h) works:
  top `CLAUDIA / SOL` ($0.01604, FDV $15.25M, h24 +117.7%).
- **Keyless remote MCP**: `initialize` → server
  `coingecko_coingecko_typescript_api` v8.3.1; `execute` SOL price
  $72.73 (−1.07%); `execute` trending pools returned `CLAUDIA / SOL`
  (FDV $15.15M, 24h vol $10.85M) and `TRUMP / USDC` — matching REST.
- **Keyless REST**: SOL price $72.74 (−0.95%) via
  `api.coingecko.com/api/v3/simple/price`; GeckoTerminal trending/new pools
  and token price all 200. Note: keyless `/onchain` on `api.coingecko.com`
  returned HTTP 200 (upstream skill's 401 claim appears outdated).
- **Solana MCP**: `initialize` + `tools/list` OK, 5 tools listed above.
- **Local MCP**: starts keyless ("MCP Server running on stdio", 2 tools);
  `execute` fails keyless with `Could not resolve authentication method.
  Expected either proAPIKey or demoAPIKey to be set.` Deno 2.0.0 installed
  (`npm install -g deno` then `deno upgrade --version 2.0.0`); Deno 2.9.6
  breaks the worker (unix-socket `--allow-net` error).

## Rate limits

Demo 100 calls/min; keyless IP-based shared; Analyst per-minute limit not
verified — back off on 429. All requests (incl. errors) count.

## Still needs the key (via `cg.py` only)

- Higher-rate / full-tool Pro access: the build's scan loop should call Pro
  endpoints through `cg.py` (or a server-side caller that invokes it), not by
  embedding the key anywhere. The keyed remote MCP (`mcp.pro-api…`) is an
  alternative for interactive clients, via their browser auth flow.
- Analyst plan limits: confirm the exact per-minute/credit budget from
  https://www.coingecko.com/en/api/pricing when tuning scan frequency.
