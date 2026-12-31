// While aiming a swipe, a real tap on each of the eight neighbours must land on it, at three zooms.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 390, height: 800 }, hasTouch: true }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const f = fs.readdirSync(path.resolve(__dirname, '../dist')).filter((x) => /^Skirmish/.test(x)).sort().pop();
  await p.goto('file://' + path.resolve(__dirname, '../dist', f) + '#hq'); await p.waitForTimeout(2500); await p.click('#go'); await p.click('#fight'); await p.click('#begin');
  await p.evaluate(() => { const S = GAME.fixed(1, 1, true), v = GAME.view; S.map.forEach((t) => Object.assign(t, { h: 0, o: null, g: false, fire: 0 })); let i = 0; const u = S.units.find((q) => q.kind === 'vanguard'); S.units.forEach((q) => { if (q === u) { q.x = 5; q.y = 6; } else { q.x = i++; q.y = 0; } }); GAME.R.equip(S, u, 'sword'); v.load(S); S.turn = S.order.indexOf(u.id) - 1; GAME.next(); });
  await p.waitForFunction(() => document.querySelector('#actions button[data-s=swipe]'), null, { timeout: 60000 }); let ok = 0, n = 0;
  for (const d of [20, 14, 7, 4.5]) { await p.evaluate((d) => { GAME.view.dist = d; }, d); await p.waitForTimeout(2500);
    for (const [dx, dy] of [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]]) {
      await p.click('#actions button[data-s=swipe]'); const at = await p.evaluate(([x, y]) => { const v = GAME.view, q = v.screen(v.top(x, y)), r = v.renderer.domElement.getBoundingClientRect(); return { x: q.x + r.left, y: q.y + r.top }; }, [5 + dx, 6 + dy]);
      await p.touchscreen.tap(at.x, at.y); await p.waitForTimeout(150); const s = await p.evaluate(() => GAME.sel); n++; if (s && s.x === 5 + dx && s.y === 6 + dy) ok++; else console.log('missed', d, dx, dy, s); await p.click('#actions button[data-a=back]').catch(() => {});
    } }
  console.log(`${ok}/${n} aimed taps landed`, errs); await b.close(); process.exit(ok === n ? 0 : 1);
})();
