// Drives the game with real taps: pick an enemy, read the odds, move, and every biome draws.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 390, height: 800 }, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto('file://' + path.resolve(__dirname, '../dist/Skirmish_v0.8.html') + ('#hq'));
  await p.waitForTimeout(800); await p.screenshot({ path: '/tmp/menu.png' });
  await p.click('#go'); await p.click('#fight'); await p.click('#begin');
  const ready = () => p.waitForFunction(() => document.querySelector('#actions button[data-a=end]'), null, { timeout: 90000 });
  await ready(); await p.waitForTimeout(1500);
  const at = (side) => p.evaluate((side) => { const v = GAME.view; for (const [, m] of v.actors) if (m.u.side === side && m.u.hp > 0) { const s = v.screen(m.a.position.clone().setY(m.a.position.y + 0.7)), r = v.renderer.domElement.getBoundingClientRect(); return { x: s.x + r.left, y: s.y + r.top, sh: s }; } }, side);
  await p.evaluate(() => { GAME.view.dist = 24; }); await p.waitForTimeout(1500); const f = await at('foe'); console.log(f, await p.evaluate((f) => ({ pick: GAME.view.pick(f.x, f.y), el: document.elementFromPoint(f.x, f.y).tagName, foe: GAME.S.units.filter((u) => u.side === 'foe').map((u) => [u.x, u.y]) }), f)); await p.touchscreen.tap(f.x, f.y); await p.waitForTimeout(700); await p.screenshot({ path: '/tmp/target.png' });
  console.log('info:', await p.textContent('#info'));
  await p.click('#actions button[data-a=back]');
  const dest = await p.evaluate(() => { const g = GAME, u = g.S.units.find((u) => u.id === g.S.order[g.S.turn]); const v = g.view; for (let y = u.y - 1; y >= 0; y--) { const s = v.screen(v.top(u.x, y)), r = v.renderer.domElement.getBoundingClientRect(); g.tap(u.x, y); if (document.querySelector('#actions button[data-a=move]')) return { x: u.x, y }; } });
  if (dest) { await p.click('#actions button[data-a=move]'); await p.waitForTimeout(2500); console.log('moved', await p.textContent('#who')); }
  // one picture of each kind of map
  const seen = new Set();
  for (let i = 0; i < 30 && seen.size < 4; i++) {
    await p.click('#menu'); await p.click('#go'); await p.click('#fight'); await p.click('#begin'); await p.waitForTimeout(100);
    const b2 = await p.evaluate(() => GAME.S.biome);
    if (!seen.has(b2)) { seen.add(b2); await p.waitForTimeout(2500); await p.screenshot({ path: `/tmp/map_${b2}.png` }); }
  }
  console.log([...seen], 'errors:', errs.slice(0, 6));
  await b.close();
})();
