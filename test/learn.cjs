// Every lesson and practice yard opens, actions work, Rewind puts the board back, and you can leave.
const { chromium } = require('/opt/npm-tools/node_modules/playwright'), assert = require('assert'), path = require('path'), fs = require('fs');
(async () => {
  const dir = path.resolve(__dirname, '../dist'), page = /VERSION = '([^']+)'/.exec(fs.readFileSync(path.resolve(__dirname, '../build.mjs'), 'utf8'))[1];
  globalThis.errs = []; const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 390, height: 800 }, hasTouch: true }), errs = globalThis.errs; p.on('pageerror', (e) => { errs.push(e.message); console.log('PAGE', e.message); });
  await p.goto(`file://${dir}/Skirmish_v${page}.html#hq`); await p.click('#learn'); await p.screenshot({ path: '/tmp/le_menu.png' });
  await p.click('[data-l=turns]'); const before = await p.textContent('.turns'); for (let i = 0; i < 12; i++) await p.click('[data-i="0"][data-d="1"]'); assert.notStrictEqual(await p.textContent('.turns'), before); await p.screenshot({ path: '/tmp/le_turns.png' }); await p.click('#back');
  const state = () => p.evaluate(() => JSON.stringify(GAME.S.units.map((u) => [u.id, u.x, u.y, u.hp, u.ap])));
  const idle = () => p.waitForFunction(() => document.querySelector('#actions button'), null, { timeout: 90000 });
  for (const l of ['ap', 'cover', 'order']) {
    await p.click(`[data-l=${l}]`); await idle(); await p.waitForTimeout(1500); await p.screenshot({ path: `/tmp/le_${l}.png` });
    const was = await state(); await p.click('#actions button[data-a=pick]'); await p.click('#actions button[data-a=atk]:not([disabled])'); await idle(); await p.waitForTimeout(500);
    assert.notStrictEqual(await state(), was, l); const tried = await p.textContent('#coach'); assert(/This try/.test(tried), l);
    await p.click('#rewind'); await p.waitForTimeout(500); assert.strictEqual(await state(), was, l + ' rewind'); assert(/Last try/.test(await p.textContent('#coach')));
    if (l === 'order') {   // shove him out of cover, then shoot
      const odds = () => p.evaluate(() => { const { R, S } = GAME; return R.odds(S, S.units[0], S.units[2]).hit; }), a = await odds();
      await p.evaluate(() => { const S = GAME.S, v = S.units[1]; GAME.tap(v.x, v.y); }); await p.click('[data-s=shove]'); await p.evaluate(() => { const f = GAME.S.units[2]; GAME.tap(f.x, f.y); }); await p.click('[data-a=cast]'); await idle(); await p.waitForTimeout(800);
      const z = await odds(); console.log('odds before shove', a, 'after', z); assert(z > a); await p.screenshot({ path: '/tmp/le_shoved.png' });
    }
    await p.click('#menu');
  }
  for (const k of ['vanguard', 'reaver', 'rogue', 'ranger', 'gunslinger', 'marksman', 'sapper', 'mage', 'cleric']) {
    await p.click(`[data-yard=${k}]`); await idle(); const n = await p.evaluate(() => GAME.S.units.filter((u) => u.side === 'hero' && !u.pet).length); assert(n >= 3, k);
    await p.click('#actions button[data-a=end]'); assert(await p.isEnabled('#rewind')); await p.click('#rewind'); await p.waitForTimeout(200);
    if (k === 'ranger') { await p.waitForTimeout(1500); await p.screenshot({ path: '/tmp/le_yard.png' }); }
    await p.click('#menu');
  }
  await p.click('#back'); await p.click('#go'); await p.click('#fight'); await p.click('#begin'); await p.waitForTimeout(1500); assert(await p.isHidden('#coach'));
  console.log('errors', errs); assert(!errs.length); await b.close();
})().catch((e) => { console.error(e.stack, errs); process.exit(1); });
