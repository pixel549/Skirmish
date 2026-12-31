// Two phones play a whole match through the real screens against the stand-in database.
const { chromium } = require('/opt/npm-tools/node_modules/playwright'), { start } = require('./mockdb.cjs'), assert = require('assert');
(async () => {
  const db = await start(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errs = [];
  const phone = async (hash = '') => { const c = await b.newContext({ viewport: { width: 390, height: 800 }, permissions: ['clipboard-read', 'clipboard-write'] }); const p = await tab(c, hash); p.c = c; return p; };
  const tab = async (c, hash) => { const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400))); p.on('console', (m) => m.type() === 'error' && !/Failed to load|ERR_/.test(m.text()) && errs.push(m.text())); await p.goto(db.url + '/' + hash); return p; };
  const shot = (p, n) => p.screenshot({ path: `/tmp/o_${n}.png` });
  let A = await phone(); await A.click('#online'); await A.fill('#db', db.url); await A.click('#setdb'); await A.click('#new'); console.log('no name:', await A.textContent('.warn'));
  await A.fill('#name', 'Ann'); await shot(A, 'lobby'); await A.click('#new'); await A.click('#go'); await A.click('#fight'); await A.waitForSelector('[data-net=join]'); await shot(A, 'wait'); const code = (await A.textContent('#sheet h1')).trim();
  await A.click('[data-net=join]'); const text = await A.evaluate(() => navigator.clipboard.readText()); console.log(text);
  let B = await phone('#' + text.split('#')[1]); await B.fill('#name', '<b>Dave</b>'); await shot(B, 'ask'); await B.click('#ok'); await B.click('[data-c=vanguard]'); await B.click('[data-c=rogue]'); await B.click('#go'); await B.click('#fight');
  await B.waitForSelector('#begin'); await A.waitForSelector('#begin'); await A.waitForTimeout(800); await shot(A, 'kitsA'); await shot(B, 'kitsB'); await A.click('[data-foe]'); await A.waitForTimeout(300); await shot(A, 'spy');
  await B.click('[data-kit]:nth-child(2)'); await A.click('#begin'); await A.click('[data-i="2"]'); await shot(A, 'numbers'); await A.click('#lock'); await A.waitForTimeout(500); await shot(A, 'ready'); await B.click('#begin'); await B.click('#lock');
  for (const p of [A, B]) { await p.waitForFunction(() => GAME.match?.at === 'play' && !GAME.match.pumping); await p.evaluate(() => { GAME.view.speed = 12; }); }
  const first = await A.evaluate(() => GAME.S.side); console.log('first:', first); await A.waitForTimeout(500); await shot(A, 'startA'); await shot(B, 'startB');
  const same = async () => { const [x, y] = await Promise.all([A, B].map((p) => p.evaluate(() => GAME.R.pack(GAME.S)))); return x === y; };
  // the computer decides, but every move goes through the same send() a finger uses
  const turn = (p, stop = 99) => p.evaluate(async (stop) => {
    const { R, match: m } = GAME, S = () => GAME.S, idle = async () => { for (let i = 0; i < 2000 && !(m.mine || S().over); i++) await new Promise((r) => setTimeout(r, 10)); }; let done = 0; await idle();
    for (const id of S().units.filter((u) => u.side === m.side && u.hp > 0 && R.isUp(S(), u)).map((u) => u.id)) for (let k = 0; k < 9 && done < stop; k++) {
      await idle(); if (S().over) return done; const u = R.byId(S(), id); if (!u || u.hp <= 0) break; let op = null; const foes = R.alive(S(), m.side === 'hero' ? 'foe' : 'hero');
      if (k === 0) for (const sk of u.skills) { const t = R.skillTargets(S(), u, sk); if (t.length) { op = { k: 'skill', id: sk, x: t[0].x, y: t[0].y }; break; } }
      if (!op) { const v = foes.find((q) => !R.plan(S(), u, q).why); if (v) op = { k: 'engage', v: v.id }; }
      if (!op) { const near = foes.sort((a, b) => R.dist(a, u) - R.dist(b, u))[0], t = !u.rooted && [...R.paths(S(), u).values()].filter((n) => n.from && !R.unitAt(S(), n.x, n.y)).sort((a, b) => R.dist(a, near) - R.dist(b, near))[0]; if (t && R.dist(t, near) < R.dist(u, near)) op = { k: 'move', x: t.x, y: t.y }; }
      if (!op || !m.send({ u: id, ...op })) break; done++;
    }
    await idle(); if (stop === 99 && !S().over) m.send({ k: 'end' }); return done;
  }, stop);
  const settle = async (p) => { await p.waitForFunction(() => { const m = GAME.match; return m && m.at === 'play' && !m.pumping && !m.behind && !m.room.out.length; }, null, { timeout: 60000 }).catch(async (e) => { console.log('stuck:', await p.evaluate(() => { const m = GAME.match; return JSON.stringify({ at: m?.at, n: m?.n, pumping: m?.pumping, playing: !!m?.playing, behind: m?.behind, out: m?.room.out.length, side: m?.S?.side, slot: m?.S?.slot, over: m?.S?.over, board: m?.room.data?.board?.slice(0, 5), logs: Object.keys(m?.room.data?.log || {}).length, run: m?.run, live: m?.room.live }); })); throw e; }); };
  let t = 0, over = false, resync = 0, moves = 0;
  for (; t < 60 && !over; t++) {
    const mover = (await A.evaluate(() => GAME.S.side)) === 'hero' ? 'A' : 'B', M = () => (mover === 'A' ? A : B);
    if (t === 2) { await turn(M(), 2); await settle(M()); const c = M().c; await M().close(); const p = await tab(c, '#m=' + code); p.c = c; if (mover === 'A') A = p; else B = p; await settle(p); assert(await same(), 'came back mid-turn'); console.log('closed mid-turn and came back: same board, still my turn:', await p.evaluate(() => GAME.match.mine)); await p.evaluate(() => { GAME.view.speed = 12; }); }
    if (t === 3) { db.down = true; db.cut(); await turn(M(), 1); await M().waitForTimeout(1500); console.log('offline title:', await M().textContent('#title')); await shot(M(), 'offline'); db.down = false; await settle(M()); await A.waitForFunction(() => GAME.match.room.live); await B.waitForFunction(() => GAME.match.room.live); await A.waitForTimeout(3000); console.log('back online, same board:', await same()); }
    if (t === 4) { // the other one is away for this whole turn, then watches it back
      const away = mover === 'A' ? B : A, c = away.c; await away.close(); moves += await turn(M()); await settle(M()); await shot(M(), 'sent'); const p = await tab(c, ''); p.c = c; if (mover === 'A') B = p; else A = p; await p.click('#online'); await p.waitForFunction(() => /turn/.test(document.querySelector('[data-open] small')?.textContent)); await shot(p, 'list'); console.log('list says:', await p.textContent('[data-open]')); await p.click('[data-open]'); await p.waitForFunction(() => GAME.match?.at === 'play'); await p.waitForTimeout(700); console.log('watching it back:', await p.evaluate(() => GAME.match.pumping), await p.textContent('#actions')); await shot(p, 'replay'); await p.evaluate(() => { GAME.view.speed = 12; }); if (await p.$('[data-net=skip]')) await p.evaluate(() => document.querySelector('[data-net=skip]')?.click()); await settle(p); assert(await same()); await shot(p, 'myturn'); continue; }
    moves += await turn(M()); await settle(A); await settle(B); if (!(await same())) { await A.waitForTimeout(2500); assert(await same(), 'boards differ at turn ' + t); }
    if (t === 1) { await shot(A, 'midA'); await shot(B, 'midB'); } over = await A.evaluate(() => GAME.S.over);
  }
  for (const p of [A, B]) resync += await p.evaluate(() => GAME.match.resyncs);
  console.log(`${t} turns, ${moves}+ moves, result ${over}, boards that needed putting right: ${resync}, refused writes: ${JSON.stringify(db.refused.slice(0, 3))}, streamed ${(db.bytes / 1e6).toFixed(2)} MB`);
  await A.waitForTimeout(2500); await shot(A, 'endA'); await shot(B, 'endB'); console.log(await A.textContent('#sheet h1'), '/', await B.textContent('#sheet h1'));
  const C = await phone('#m=' + code + '&db=' + encodeURIComponent(db.url)); await C.waitForSelector('[data-as]'); await shot(C, 'third'); console.log('third phone asked:', await C.textContent('#sheet h1'));
  console.log('errors:', errs.slice(0, 6)); await b.close(); db.srv.closeAllConnections(); db.srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
