// The whole cast in a grid, from the game's own portraits, and one of them from behind.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 1 }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => (m.type() === 'error' || /shader|THREE/i.test(m.text())) && errs.push(m.text().slice(0, 700)));
  const f = fs.readdirSync(path.resolve(__dirname, '../dist')).filter((x) => /^Skirmish/.test(x)).sort().pop();
  await p.goto('file://' + path.resolve(__dirname, '../dist', f) + '#hq'); await p.waitForTimeout(3000); console.log('errors', errs.slice(0, 3)); if (errs.length) return b.close();
  await p.evaluate(() => { document.body.innerHTML = '<div style="display:grid;grid-template-columns:repeat(9,166px)">' + Object.entries(FACES_()).map(([k, s]) => `<div style="position:relative"><img src="${s}" width=166><b style="position:absolute;left:6px;top:4px">${k}</b></div>`).join('') + '</div>'; document.body.style.overflow = 'visible'; });
  await p.setViewportSize({ width: 1500, height: 1000 }); await p.waitForTimeout(500); await p.screenshot({ path: '/tmp/cast.png' }); await b.close();
})();
