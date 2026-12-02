// Minimal MCP streamable-HTTP client: initialize -> tools/list -> tools/call
const url = process.argv[2];
const toolName = process.argv[3];
const toolArgs = JSON.parse(process.argv[4] || '{}');
const headers = { 'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream' };
let sessionId = null;
async function rpc(body, label) {
  const h = { ...headers };
  if (sessionId) h['mcp-session-id'] = sessionId;
  const res = await fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) });
  sessionId = res.headers.get('mcp-session-id') || sessionId;
  const text = await res.text();
  console.log(`--- ${label} (HTTP ${res.status}) ---`);
  // SSE: extract data: lines; JSON: print raw
  const datas = [...text.matchAll(/^data: (.*)$/gm)].map(m => m[1]);
  const payload = datas.length ? datas.join('\n') : text;
  console.log(payload.slice(0, 3000));
  return payload ? JSON.parse(payload) : {};
}
const init = await rpc({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'mcp-check', version: '1.0' } } }, 'initialize');
await rpc({ jsonrpc: '2.0', method: 'notifications/initialized' }, 'initialized-notify');
const list = await rpc({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }, 'tools/list');
const tools = list?.result?.tools || [];
console.log('TOOL NAMES:', tools.map(t => t.name).join(', '));
if (toolName) {
  await rpc({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: toolName, arguments: toolArgs } }, `tools/call ${toolName}`);
}
