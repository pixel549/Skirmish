// Scouting screen, each Vanguard kit, a boss card, and the kits' moves in action.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 1.5 }); const errs = []; p.on('pageerror', (e) => errs.push(e.stack.slice(0, 500)));
  const f = fs.readdirSync(path.resolve(__dirname, '../dist')).filter((x) => /^Skirmish/.test(x)).sort().pop(), snap = (n) => p.screenshot({ path: `/tmp/l_${n}.png` });
  await p.goto('file://' + path.resolve(__dirname, '../dist', f) + '#hq'); await p.waitForTimeout(2500); await p.click('#go'); await p.evaluate(() => { GAME.depth = 3; }); await p.click('#fight'); await p.waitForTimeout(1200); await snap('p0');
  await p.click('#seen'); await p.click('.squad button'); await p.click('[data-kit=shields]'); await p.waitForTimeout(1200); await snap('p1'); await p.click('#order button:nth-child(2)'); await p.waitForTimeout(1200); await snap('p2');
  const stage = (kit) => p.evaluate((kit) => { const S = GAME.fixed(1, 1, true), v = GAME.view; S.map.forEach((t) => Object.assign(t, { h: 0, o: null, g: false, fire: 0 })); let i = 0; const at = { vanguard: [5, 7], mage: [2, 10], ranger: [4, 11], gunslinger: [7, 11] }, F = [[4, 6], [5, 6], [6, 6], [5, 4], [2, 3], [8, 3], [1, 1]];
    S.units.forEach((u) => { const q = at[u.kind] || F[i++]; u.x = q[0]; u.y = q[1]; }); const u = S.units.find((q) => q.kind === 'vanguard'); GAME.R.equip(S, u, kit); v.load(S); v.dist = 17; S.turn = S.order.indexOf(u.id) - 1; GAME.next(); }, kit);
  const ready = () => p.waitForFunction(() => document.querySelector('#actions button[data-a=end]'), null, { timeout: 60000 }), use = async (id, x, y) => { await ready(); await p.click(`#actions button[data-s=${id}]`); if (x != null) await p.evaluate(([x, y]) => GAME.tap(x, y), [x, y]); await p.waitForTimeout(400); };
  await stage('shields'); await use('slam'); await snap('p3'); await p.click('#actions button[data-a=cast]'); await ready(); await p.waitForTimeout(900); await snap('p4');
  await stage('spear'); await use('throw', 5, 4); await p.click('#actions button[data-a=cast]'); await ready(); await p.waitForTimeout(900); await snap('p5');
  await stage('sword'); await use('swipe', 5, 6); await snap('p6'); await p.click('#actions button[data-a=cast]'); await ready(); await p.click('#actions button[data-a=watch]'); await p.click('#fast'); await ready().catch(() => {}); await p.waitForTimeout(500); await snap('p7');
  console.log('errors', errs); await b.close();
})();
