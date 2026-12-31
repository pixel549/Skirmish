// The hub as the Android app shows it (with a stand-in for the app's side), and what a match link does in an Android browser.
// Needs DB= SITE=http://x/ node build.mjs, copied to dist/index.html
const { chromium } = require('/opt/npm-tools/node_modules/playwright'), { start } = require('./mockdb.cjs'), assert = require('assert');
(async () => {
  const db = await start(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errs = [];
  const phone = async (app, name, hash = '', ua) => { const c = await b.newContext({ viewport: { width: 390, height: 800 }, userAgent: ua }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 300))); await p.addInitScript(([u, n, a]) => { if (!localStorage.skirmish) localStorage.skirmish = JSON.stringify({ db: u, name: n }); if (a != null) window.SkirmishApp = { said: [], share(t) { this.said.push(t); }, copy(t) { this.said.push('copy ' + t); }, code() { const c = a; a = ''; return c; } }; }, [db.url, name, app]); await p.goto(db.url + '/' + hash); return p; };
  const A = await phone('', 'Ann'); await A.waitForSelector('#new'); await A.waitForTimeout(400); await A.screenshot({ path: '/tmp/a_hub.png' });
  await A.click('#spread'); await A.click('#new'); await A.click('#go'); await A.click('#fight'); await A.waitForSelector('#copy'); const code = (await A.textContent('#sheet h1')).trim(); await A.click('#copy'); await A.click('[data-net=join]'); await A.screenshot({ path: '/tmp/a_code.png' }); const said = await A.evaluate(() => SkirmishApp.said); console.log(said);
  // the app's own code box takes the whole message
  const B = await phone('', 'Bob'); await B.fill('#code', said[2]); await B.click('#join'); await B.click('#go'); await B.click('#fight'); await B.waitForSelector('#begin'); await A.waitForSelector('#begin'); console.log('joined from a pasted message');
  assert.equal(await B.evaluate(() => goBack()), true); await B.waitForSelector('#new'); assert.equal(await B.evaluate(() => goBack()), false); console.log('back button: match -> hub -> out');
  await B.evaluate((c) => openCode(c), code); await B.waitForSelector('#begin'); console.log('a link while the app is open goes to the match');
  const C = await phone(code, 'Cat'); await C.waitForSelector('[data-as]'); console.log('a link that starts the app goes to the match');
  const D = await phone(null, 'Dan', '#m=' + code, 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36'); await D.waitForSelector('a.big'); console.log(await D.getAttribute('a.big', 'href')); await D.screenshot({ path: '/tmp/a_either.png' }); await D.click('#get'); await D.screenshot({ path: '/tmp/a_get.png' }); console.log(await D.getAttribute('a.big', 'href')); await D.click('#web'); await D.waitForSelector('[data-as]');
  for (const p of [A, B, C, D]) await p.close();   // five of these at once is too much for a software renderer
  const E = await phone(null, 'Eve', '#get'); await E.waitForSelector('a.big'); const F = await phone(null, 'Fay'); await F.click('#online'); await F.fill('#code', 'nope'); await F.click('#join'); console.log(await F.textContent('.warn'));
  console.log('errors:', errs); await b.close(); db.srv.closeAllConnections(); db.srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
