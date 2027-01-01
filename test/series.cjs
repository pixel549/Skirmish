// Two text pages share one code and play three games in a row, including a reload part way through.
const { chromium } = require('/opt/npm-tools/node_modules/playwright'), { start } = require('./mockdb.cjs'), fs = require('fs'), assert = require('assert');
(async () => {
  const db = await start(), page = fs.readFileSync('plain.html', 'utf8').replace(/https:\/\/skirmish-134eb[a-z0-9.-]+app/g, db.url), b = await chromium.launch(), errs = [];
  const open = async () => { const c = await b.newContext(), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.route('**/plain.html*', (r) => r.fulfill({ body: page, contentType: 'text/html' })); await p.goto(db.url + '/plain.html'); return p; };
  const A = await open(), B = await open(); await A.click('#start'); await A.waitForFunction(() => /Match code/.test(document.querySelector('#say').textContent)); const first = await A.inputValue('#code'); await B.fill('#code', first); await B.click('#join');
  for (let game = 1; game <= 3; game++) {
    for (const p of [A, B]) { await p.waitForFunction((g) => new RegExp(`game ${g}\\.[^]*speed numbers`).test(document.querySelector('#say').textContent), game); const t = await p.textContent('#say'); await p.fill('#orders', t.slice(t.indexOf('numbers ', t.indexOf('e.g.')))); await p.click('#go'); }
    for (const p of [A, B]) await p.waitForFunction(() => /Round/.test(document.querySelector('#say').textContent));
    if (game === 2) { await B.reload(); await B.waitForFunction(() => /game 2\.[^]*Round/.test(document.querySelector('#say').textContent)); }
    if (game === 2) { await A.fill('#squad', 'reaver:maul, cleric, mage:frost, sapper'); await B.fill('#squad', 'nonsense'); }
    if (game === 3) { assert.deepStrictEqual(await A.evaluate(() => PLAIN.S.units.filter((u) => u.side === PLAIN.m.side).map((u) => u.kind).sort()), ['cleric', 'mage', 'reaver', 'sapper']); assert.deepStrictEqual(await B.evaluate(() => PLAIN.S.units.filter((u) => u.side === PLAIN.m.side).map((u) => u.kind).sort()), ['mage', 'ranger', 'rogue', 'vanguard']); }
    await (game === 2 ? A : B).evaluate(() => PLAIN.m.resign());
  }
  for (const p of [A, B]) await p.waitForFunction(() => /game 4\./.test(document.querySelector('#say').textContent));
  const a = await A.textContent('#say'), bb = await B.textContent('#say'); console.log(a.split('\n')[0], '|', bb.split('\n')[0]);
  assert(a.includes(`Series ${first}, game 4. Won 2, lost 1.`)); assert(bb.includes(`Series ${first}, game 4. Won 1, lost 2.`)); assert.strictEqual(await A.inputValue('#code'), await B.inputValue('#code'));
  console.log('errors', errs, 'refused', db.refused); await b.close(); db.srv.closeAllConnections(); db.srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
