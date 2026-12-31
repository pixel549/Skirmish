// Two text pages play each other, and the no-3D message shows.
const { chromium } = require('/opt/npm-tools/node_modules/playwright'), { start } = require('./mockdb.cjs'), fs = require('fs');
(async () => {
  const db = await start(), page = fs.readFileSync('plain.html', 'utf8').replace(/https:\/\/skirmish-134eb[a-z0-9.-]+app/g, db.url), b = await chromium.launch({ args: ['--disable-gpu', '--disable-3d-apis'] }), errs = [];
  const open = async () => { const c = await b.newContext(), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.route('**/plain.html*', (r) => r.fulfill({ body: page, contentType: 'text/html' })); await p.goto(db.url + '/plain.html'); return p; };
  const A = await open(), B = await open(); await A.fill('#name', 'Ann'); await A.click('#start'); await A.waitForFunction(() => /code/.test(document.querySelector('#say').textContent)); const code = await A.inputValue('#code'); await B.fill('#code', code); await B.click('#join');
  for (const p of [A, B]) { await p.waitForFunction(() => /speed numbers/.test(document.querySelector('#say').textContent)); const t = await p.textContent('#say'); console.log(t); await p.fill('#orders', t.slice(t.indexOf('numbers ', t.indexOf('e.g.')))); await p.click('#go'); }
  for (const p of [A, B]) await p.waitForFunction(() => /Round/.test(document.querySelector('#say').textContent));
  let over = false, t = 0; for (; t < 60 && !over; t++) { const M = (await A.evaluate(() => PLAIN.m.mine)) ? A : B, O = M === A ? B : A;
    const say = await M.textContent('#say'); if (t < 1) { console.log(say); console.log(await M.textContent('#map')); }
    const n = await M.textContent('#done'), orders = await M.evaluate(() => { const { m, S } = PLAIN, me = S.units.filter((u) => u.side === m.side && u.hp > 0), foe = S.units.filter((u) => u.side !== m.side && u.hp > 0); return me.flatMap((u) => [...foe.sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y)).slice(0, 2).map((v) => `${u.id} a ${v.id}`), `${u.id} m ${u.x + Math.sign(foe[0].x - u.x) * 2} ${u.y + Math.sign(foe[0].y - u.y) * 2}`]).concat('end').join('\n'); });
    await M.fill('#orders', orders); await M.click('#go'); await M.waitForFunction((n) => document.querySelector('#done').textContent !== n, n); const at = await M.evaluate(() => PLAIN.m.n); await O.waitForFunction((n) => PLAIN.m.n === n && !PLAIN.m.pumping, at, { timeout: 20000 }); over = await O.evaluate(() => PLAIN.S.over); }
  console.log(t, over, await A.textContent('#say'), '/', await B.textContent('#say')); console.log((await A.textContent('#log')).split('\n').slice(-6).join('\n')); console.log('errors', errs);
  const N = await b.newPage(); await N.goto('file://' + process.cwd() + '/index.html'); console.log(await N.textContent('#sheet h1'), await N.getAttribute('#sheet a', 'href')); await b.close(); db.srv.closeAllConnections(); db.srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
