// Local web server (only on this computer: 127.0.0.1) for OBS overlays and the control panel.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const PUBLIC = path.resolve('public');
const PAGES = { '/overlay': 'overlay.html', '/menu': 'menu.html', '/panel': 'panel.html', '/': 'panel.html' };

export function startServer({ port, getState, api }) {
  const clients = new Set();
  const history = [];

  function broadcast(type, data) {
    const payload = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
    if (type === 'log') { history.push(payload); if (history.length > 200) history.shift(); }
    for (const res of clients) res.write(payload);
  }

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'GET' && PAGES[url.pathname]) {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      return fs.createReadStream(path.join(PUBLIC, PAGES[url.pathname])).pipe(res);
    }
    if (req.method === 'GET' && url.pathname === '/events') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
      res.write(`event: state\ndata: ${JSON.stringify(getState())}\n\n`);
      for (const h of history) res.write(h);
      clients.add(res);
      req.on('close', () => clients.delete(res));
      return;
    }
    if (req.method === 'GET' && url.pathname === '/api/state') {
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify(getState()));
    }
    if (req.method === 'POST' && url.pathname.startsWith('/api/')) {
      const name = url.pathname.slice(5);
      let body = '';
      for await (const chunk of req) { body += chunk; if (body.length > 5000) break; }
      let data = {};
      try { data = body ? JSON.parse(body) : {}; } catch {}
      const fn = api[name];
      if (!fn) { res.writeHead(404); return res.end('not found'); }
      const out = await fn(data);
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify(out ?? { ok: true }));
    }
    res.writeHead(404); res.end('not found');
  });

  server.listen(port, '127.0.0.1');
  return { broadcast, close: () => server.close() };
}
