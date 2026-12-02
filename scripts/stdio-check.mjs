import { spawn } from 'node:child_process';
const child = spawn('npx', ['-y', '@coingecko/coingecko-mcp'], { stdio: ['pipe', 'pipe', 'pipe'] });
let buf = '';
child.stdout.on('data', d => { buf += d; });
child.stderr.on('data', d => process.stderr.write(d));
const send = o => child.stdin.write(JSON.stringify(o) + '\n');
send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'stdio-check', version: '1.0' } } });
send({ jsonrpc: '2.0', method: 'notifications/initialized' });
send({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'execute', arguments: { code: 'async function run(client) { const p = await client.simple.price.get({ vs_currencies: "usd", ids: "solana", include_24hr_change: true }); return p; }', intent: 'local stdio SOL price check' } } });
const deadline = setTimeout(() => { console.log('TIMEOUT — raw buffer:'); console.log(buf.slice(0, 2500)); child.kill(); process.exit(1); }, 45000);
const iv = setInterval(() => {
  for (const line of buf.split('\n')) {
    try { const j = JSON.parse(line); if (j.id === 3) { clearTimeout(deadline); clearInterval(iv); console.log('TOOLS/CALL RESULT:', JSON.stringify(j.result ?? j.error).slice(0, 800)); child.kill(); process.exit(0); } } catch {}
  }
}, 500);
