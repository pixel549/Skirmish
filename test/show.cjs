// Photographs set pieces: `node test/show.cjs <seed> [size]` draws that fight; with no seed, every kind of thing and effect.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 1.5 }); const errs = []; p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400))); p.on('console', (m) => (m.type() === 'error' || /shader/i.test(m.text())) && errs.push(m.text().slice(0, 500)));
  const f = fs.readdirSync(path.resolve(__dirname, '../dist')).filter((x) => /^Skirmish/.test(x)).sort().pop();
  await p.goto('file://' + path.resolve(__dirname, '../dist', f) + '#hq'); await p.waitForTimeout(1500);
  const snap = async (n, ms = 1500) => { await p.waitForTimeout(ms); await p.screenshot({ path: `/tmp/l_${n}.png` }); };
  await p.click('#go'); await snap('form', 300); await p.click('#fight'); await p.click('#begin'); await p.waitForTimeout(500);
  await p.evaluate(() => { GAME.fixed(3, 2.6); }); await snap('big'); await p.evaluate(() => { GAME.view.dist = 24; }); await snap('wide');
  // a zoo of everything
  await p.evaluate(() => { const S = GAME.fixed(1, 1, true), v = GAME.view; S.map.forEach((t) => Object.assign(t, { h: 0, o: null, g: false, fire: 0 }));
    ['crate', 'rock', 'wall', 'tower', 'barrel', 'tree', 'pillar', 'stump', 'rubble', 'water', 'pit', 'spikes', 'oil', 'cache', 'ballista'].forEach((o, i) => { S.map[1 + (i % 4) * 2 + (Math.floor(i / 4) * 2 + 3) * S.W].o = o; });
    for (const [x, y] of [[7, 9], [8, 9], [8, 10], [7, 10]]) S.map[x + y * S.W].g = true; for (const [x, y] of [[8, 11], [7, 11]]) Object.assign(S.map[x + y * S.W], { g: true, fire: 2 });
    const on = [[1, 3], [3, 3], [5, 3], [7, 3], [3, 7], [5, 7], [1, 9], [5, 9], [7, 9]]; S.units.forEach((u, i) => { if (on[i]) { u.x = on[i][0]; u.y = on[i][1]; } }); v.load(S); v.dist = 21; });
  await snap('zoo'); console.log(errs.slice(0, 3)); await b.close();
})();
