// Longtail Watch — zero-dependency dashboard server.
// Serves public/index.html, /api/alerts (latest scan output) and /api/status
// (API mode + rate budget + attribution; never the key).
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PORT, ATTRIBUTION, status } from './config.js';
import { loadAlerts } from './store.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = join(ROOT, 'public');

function json(res, obj, code = 200) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}

const server = createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname === '/api/alerts') return json(res, loadAlerts());
  if (url.pathname === '/api/status') {
    const alerts = loadAlerts();
    return json(res, { ...status(), attribution: ATTRIBUTION, lastScan: alerts.generatedAt, alertCount: alerts.alerts.length });
  }
  if (url.pathname === '/' || url.pathname === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(readFileSync(join(PUBLIC, 'index.html'), 'utf8'));
  }
  // Static files under public/ only.
  const file = join(PUBLIC, decodeURIComponent(url.pathname));
  if (file.startsWith(PUBLIC) && existsSync(file) && !file.endsWith('/')) {
    const type = file.endsWith('.css') ? 'text/css' : file.endsWith('.js') ? 'text/javascript' : 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type });
    return res.end(readFileSync(file));
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not found');
});

server.listen(PORT, () => {
  console.log(`Longtail Watch dashboard: http://localhost:${PORT} (mode=${status().mode})`);
  console.log('Data by CoinGecko API');
});
