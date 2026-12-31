// One picture of each kind of map, plus a blast and a close-up. Prints shader and page errors.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2 });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => (m.type() === 'error' || /shader|THREE/i.test(m.text())) && errs.push(m.text().slice(0, 600)));
  const f = fs.readdirSync(path.resolve(__dirname, '../dist')).filter((x) => /^Skirmish/.test(x)).sort().pop();
  await p.goto('file://' + path.resolve(__dirname, '../dist', f) + '#hq'); await p.waitForTimeout(1500); await p.screenshot({ path: '/tmp/l_menu.png' });
  const seen = new Set();
  for (let i = 0; i < 40 && seen.size < 4 && !errs.length; i++) {
    if (i) await p.click('#menu'); await p.click('#go'); await p.click('#fight'); await p.click('#begin'); await p.waitForTimeout(100);
    const k = await p.evaluate(() => GAME.S.biome); if (seen.has(k)) continue; seen.add(k);
    await p.waitForFunction(() => document.querySelector('#actions button[data-a=end]'), null, { timeout: 90000 }); await p.waitForTimeout(1200);
    await p.screenshot({ path: `/tmp/l_${k}.png` });
  }
  if (!errs.length) {
    await p.evaluate(() => { GAME.view.dist = 11; }); await p.waitForTimeout(2500); await p.screenshot({ path: '/tmp/l_close.png' });
    await p.evaluate(() => { const v = GAME.view; v.speed = 0.3; v.play([{ t: 'boom', x: 5, y: 9 }], () => {}); }); await p.waitForTimeout(350); await p.screenshot({ path: '/tmp/l_boom.png' });
  }
  console.log([...seen], 'errors:', errs.slice(0, 3)); await b.close();
})();
