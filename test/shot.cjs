// Loads the built game in a phone-sized browser, plays a bit, saves pictures, reports page errors.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2 });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto('file://' + path.resolve(__dirname, '../dist/Skirmish_v0.8.html') + ('#hq'));
  await p.waitForTimeout(1500); await p.screenshot({ path: '/tmp/s0.png' });
  await p.click('#go'); await p.click('#fight'); await p.click('#begin'); await p.waitForTimeout(9000); await p.screenshot({ path: '/tmp/s1.png' });
  await p.click('#fast'); await p.click('#auto');
  await p.waitForTimeout(12000); await p.screenshot({ path: '/tmp/s2.png' });
  await p.waitForTimeout(70000); await p.screenshot({ path: '/tmp/s3.png' });
  console.log(await p.evaluate(() => JSON.stringify({ over: GAME.S.over, round: GAME.S.round })));
  console.log('errors:', errs.slice(0, 8));
  await b.close();
})();
