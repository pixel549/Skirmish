// The online screens by touch: End turn twice, switching people, a hidden trap, giving up, a rematch.
const { chromium } = require('/opt/npm-tools/node_modules/playwright'), { start } = require('./mockdb.cjs'), assert = require('assert');
(async () => {
  const db = await start(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errs = [];
  const phone = async (hash, name, squad) => { const c = await b.newContext({ viewport: { width: 390, height: 800 } }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 300))); await p.addInitScript(([u, n, s]) => { if (!localStorage.skirmish) localStorage.skirmish = JSON.stringify({ db: u, name: n, party: s, kits: { rogue: 'trapper' } }); }, [db.url, name, squad]); await p.goto(db.url + '/' + hash); return p; };
  const sq = ['vanguard', 'rogue', 'gunslinger', 'mage'], A = await phone('', 'Ann', sq); await A.click('#online'); await A.click('#new'); await A.click('#go'); await A.click('#fight'); await A.waitForSelector('[data-net=join]'); const code = (await A.textContent('#sheet h1')).trim();
  const B = await phone('#m=' + code, 'Dave', sq); await B.click('#go'); await B.click('#fight'); await B.waitForSelector('#begin'); await A.waitForSelector('#begin');
  await A.click('#begin'); await A.click('#lock'); await A.waitForFunction(() => /set\./.test(document.querySelector('#prep').textContent)); console.log('A:', (await A.textContent('#prep')).slice(0, 80)); await A.screenshot({ path: '/tmp/o_ready.png' }); await B.click('#begin'); await B.click('#lock');
  for (const p of [A, B]) { await p.waitForFunction(() => GAME.match?.at === 'play' && !GAME.match.pumping); await p.evaluate(() => { GAME.view.speed = 6; }); }
  const [M, O] = (await A.evaluate(() => GAME.match.mine)) ? [A, B] : [B, A], idle = (p) => p.waitForFunction(() => !GAME.match.pumping && !GAME.match.room.out.length);
  // pick the rogue from the strip, lay a trap by hand
  const id = await M.evaluate(() => GAME.S.units.find((u) => u.kind === 'rogue' && u.side === GAME.match.side).id); await M.click(`#order [data-id="${id}"]`); assert.equal(await M.evaluate(() => GAME.active), id);
  await M.click('[data-s=trap]'); await M.evaluate(() => { const { R, S, view } = GAME, u = R.byId(S, GAME.active), t = R.skillTargets(S, u, 'trap')[0]; GAME.tap(t.x, t.y); }); await M.click('[data-a=cast]'); await idle(M); await O.waitForTimeout(1500); await idle(O);
  console.log('traps drawn: mine', await M.evaluate(() => GAME.view.marks.size), 'theirs', await O.evaluate(() => GAME.view.marks.size), 'in both boards', await O.evaluate(() => GAME.S.traps.length));
  // a move by real taps on the picture: find a blue tile, tap it twice
  const at = await M.evaluate(() => { const { R, S, view } = GAME, u = R.byId(S, GAME.active), r = document.querySelector('#board canvas').getBoundingClientRect(); for (const n of R.paths(S, u).values()) { if (!n.from || R.unitAt(S, n.x, n.y)) continue; const p = view.screen(view.top(n.x, n.y)), x = p.x + r.left, y = p.y + r.top, k = view.pick(x, y, u); if (k && k.x === n.x && k.y === n.y && p.y < r.height - 70) return { x, y, tx: n.x, ty: n.y }; } });
  await M.mouse.click(at.x, at.y); await M.waitForTimeout(150); await M.click('[data-a=move]'); await idle(M); assert(await M.evaluate((t) => { const u = GAME.R.byId(GAME.S, GAME.active); return u.x === t.tx && u.y === t.ty; }, at)); console.log('moved by tapping');
  assert(await O.evaluate(() => !document.querySelector('[data-a]')), 'no buttons for whoever is waiting');
  await M.click('[data-a=end]'); assert(await M.evaluate(() => GAME.match.mine), 'first tap only asks'); await M.screenshot({ path: '/tmp/o_sure.png' }); await M.click('[data-a=end]'); await O.waitForFunction(() => GAME.match.mine); console.log('other phone:', await O.textContent('#title'), '| tab:', await O.title());
  const side = await O.evaluate(() => GAME.match.side), yaw = await O.evaluate(() => GAME.view.yaw.toFixed(2)); console.log('side', side, 'camera', yaw);
  // reload keeps the place; leaving and giving up from the list
  await M.reload(); await M.waitForFunction(() => GAME.match?.at === 'play' && !GAME.match.pumping); console.log('after reload: traps', await M.evaluate(() => GAME.view.marks.size));
  await M.click('#menu'); await M.waitForFunction(() => /Their turn/.test(document.querySelector('[data-open] small').textContent)); await M.click('[data-drop]'); console.log('drop asks:', await M.textContent('[data-drop]')); await M.click('[data-drop]'); await O.waitForSelector('#rematch', { timeout: 8000 }); console.log('other phone:', await O.textContent('#sheet h1'), await O.textContent('#sheet p'));
  await O.click('#rematch'); await O.click('#go'); await O.click('#fight'); await O.waitForSelector('[data-net=join]'); await O.waitForTimeout(300); console.log('rematch', await O.textContent('#sheet h1'), 'linked from the old match:', db.get('/rooms/' + code).next);
  await M.fill('#code', 'ZZZZZZ'); await M.click('#join'); await M.waitForSelector('.warn'); console.log(await M.textContent('.warn'));
  // solo still works after all that
  await M.click('#solo'); await M.click('#go'); await M.click('#fight'); await M.click('#begin'); await M.waitForTimeout(1500); console.log('solo:', await M.textContent('#title'), await M.evaluate(() => !GAME.match && GAME.S.order.length > 4));
  console.log('refused:', db.refused, 'errors:', errs); await b.close(); db.srv.closeAllConnections(); db.srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
