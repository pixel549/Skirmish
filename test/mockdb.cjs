// Stands in for a Firebase Realtime Database: GET, PUT, PATCH (many paths at once) and streaming, with database.rules.json
// enforced by targaryen (npm i targaryen@3). Also serves the game itself at /. node test/mockdb.cjs [port]
const http = require('http'), fs = require('fs'), path = require('path');
const targaryen = require(process.env.TARGARYEN || '/tmp/targ/node_modules/targaryen');
exports.start = (port = 0) => new Promise((ready) => {
  let db = targaryen.database(JSON.parse(fs.readFileSync(path.join(__dirname, '../database.rules.json'), 'utf8')), {}); const ears = new Set(), S = { refused: [], down: false, bytes: 0 };
  S.get = (p) => (db.as(null).with({ debug: false }).read(p).allowed ? db.snapshot(p).val() : undefined);
  const srv = http.createServer((q, r) => {
    r.setHeader('Access-Control-Allow-Origin', '*'); r.setHeader('Access-Control-Allow-Methods', 'GET,PUT,PATCH,DELETE'); r.setHeader('Access-Control-Allow-Headers', '*');
    if (q.method === 'OPTIONS') return r.end(); const u = q.url.split('?')[0];
    if (!u.endsWith('.json')) { r.setHeader('Content-Type', 'text/html'); return r.end(fs.readFileSync(path.join(__dirname, '../dist/index.html'))); }
    if (S.down) return q.destroy(); const p = decodeURIComponent(u.slice(0, -5));
    if (q.method === 'GET') {
      const v = S.get(p); if (v === undefined) { r.statusCode = 401; return r.end('{"error":"Permission denied"}'); }
      if ((q.headers.accept || '').includes('event-stream')) { r.setHeader('Content-Type', 'text/event-stream'); r.write(`event: put\ndata: ${JSON.stringify({ path: '/', data: v })}\n\n`); const e = { p, r }; ears.add(e); q.on('close', () => ears.delete(e)); return; }
      return r.end(JSON.stringify(v));
    }
    let b = ''; q.on('data', (d) => { b += d; }); q.on('end', () => {
      const v = JSON.parse(b), now = Date.now(), as = db.as(null).with({ debug: true }); let res;
      try { res = q.method === 'PATCH' ? as.update(p, v, now) : as.write(p, v, undefined, now); } catch (e) { r.statusCode = 400; S.refused.push(String(e)); return r.end('{"error":"bad"}'); }
      if (!res.allowed) { r.statusCode = 401; S.refused.push(p + ' ' + b.slice(0, 90)); return r.end('{"error":"Permission denied"}'); }
      db = res.newDatabase; const fill = (o) => (o && o['.sv'] ? now : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, w]) => [k, fill(w)])) : o);
      for (const e of ears) if (p === e.p || p.startsWith(e.p + '/')) { const t = `event: ${q.method === 'PATCH' ? 'patch' : 'put'}\ndata: ${JSON.stringify({ path: p.slice(e.p.length) || '/', data: fill(v) })}\n\n`; S.bytes += t.length; e.r.write(t); }
      r.end(b);
    });
  });
  S.cut = () => { for (const e of ears) e.r.destroy(); ears.clear(); };
  srv.listen(port, '127.0.0.1', () => { S.port = srv.address().port; S.url = 'http://127.0.0.1:' + S.port; S.srv = srv; ready(S); });
});
if (require.main === module) exports.start(+process.argv[2] || 9000).then((s) => console.log(s.url));
