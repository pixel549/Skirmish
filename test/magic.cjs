// Photographs the newer moves half-way through and afterwards, using the real buttons. `node test/magic.cjs`
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 1 }); const errs = []; p.on('pageerror', (e) => errs.push(e.stack.slice(0, 500)));
  const f = fs.readdirSync(path.resolve(__dirname, '../dist')).filter((x) => /^Skirmish/.test(x)).sort().pop();
  await p.goto('file://' + path.resolve(__dirname, '../dist', f) + '#hq'); await p.waitForTimeout(2500); await p.click('#go'); await p.click('#fight'); await p.waitForTimeout(500);
  await p.click('.squad button:nth-child(3)'); await p.waitForTimeout(700); await p.screenshot({ path: '/tmp/l_kit.png' }); await p.click('#begin');
  const stage = (kind, kit) => p.evaluate(([kind, kit]) => { const R = GAME.R, S = GAME.fixed(1, 1, true), v = GAME.view; S.map.forEach((t) => Object.assign(t, { h: 0, o: null, g: false, fire: 0 })); for (let x = 2; x < 9; x++) { S.map[x + 5 * S.W].o = 'water'; } S.map[2 + 7 * S.W].o = 'barrel';
    const u = S.units.find((q) => q.kind === 'mage') , F = S.units.filter((q) => q.side === 'foe'), P = [[4, 5], [5, 4], [6, 5], [8, 5], [4, 2], [7, 2], [2, 2]]; F.forEach((q, i) => { [q.x, q.y] = P[i]; q.hp = q.max = 60; }); S.units.filter((q) => q.side === 'hero').forEach((q, i) => { q.x = 1 + i * 2; q.y = 10; }); u.x = 5; u.y = 7; if (kind !== 'mage') { S.units.filter((q) => q.kind === kind).forEach((q) => { q.kind = 'mage'; R.equip(S, q, 'fire'); }); u.kind = kind; } R.equip(S, u, kit); v.load(S); v.dist = 16; S.turn = S.order.indexOf(u.id) - 1; GAME.next(); }, [kind, kit]);
  const ready = () => p.waitForFunction(() => document.querySelector('#actions button[data-a=end]'), null, { timeout: 90000 });
  let n = 0; const go = async (kind, kit, id, x, y, wait) => { await stage(kind, kit); await ready(); await p.waitForTimeout(900); await p.click(`#actions button[data-s=${id}]`); await p.evaluate(([x, y]) => GAME.tap(x, y), [x, y]); await p.waitForTimeout(200); await p.click('#actions button[data-a=cast]'); await p.waitForTimeout(wait); await p.screenshot({ path: `/tmp/l_m${n}.png` }); await ready(); await p.waitForTimeout(700); await p.screenshot({ path: `/tmp/l_n${n}.png` }); console.log(n++, kit, id); };
  await go('mage', 'storm', 'chain', 4, 5, 420); await go('mage', 'frost', 'freeze', 5, 5, 700); await go('mage', 'earth', 'raise', 5, 6, 300); await go('rogue', 'poison', 'smoke', 5, 4, 600);
  await go('sapper', 'flamer', 'flame', 5, 6, 420); await go('sapper', 'engineer', 'turret', 6, 7, 300); await go('mage', 'fire', 'flamewall', 5, 4, 500); await go('mage', 'frost', 'icewall', 5, 6, 400); await go('reaver', 'hook', 'drag', 5, 4, 500); await go('sapper', 'demo', 'charge', 6, 6, 300);
  console.log('errors', errs); await b.close();
})();
