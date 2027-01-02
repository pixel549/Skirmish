// Plays the whole course by touch: every step is finished the way the coach asks, then the range, the yards and the turn-order screens.
const { chromium } = require('/opt/npm-tools/node_modules/playwright'), assert = require('assert'), path = require('path'), fs = require('fs'), SHOT = process.env.SHOT;
const errs = [];
(async () => {
  const v = /VERSION = '([^']+)'/.exec(fs.readFileSync(path.resolve(__dirname, '../build.mjs'), 'utf8'))[1];
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 390, height: 800 }, hasTouch: true }); p.on('pageerror', (e) => { errs.push(e.message); console.log('PAGE', e.stack); }); p.setDefaultTimeout(60000);
  await p.goto(`file://${path.resolve(__dirname, '../dist')}/Skirmish_v${v}.html#hq`);
  let n = 0; const shot = async (k) => { if (SHOT) { await p.waitForTimeout(700); await p.screenshot({ path: `${SHOT}/${String(++n).padStart(2, '0')}_${k}.png` }); } };
  const idle = async () => { await p.waitForFunction(() => document.querySelector('#actions button'), null, { timeout: 120000 }); await p.waitForTimeout(150); };
  const text = () => p.textContent('#coach'), at = (dx, dy) => p.evaluate(([x, y]) => { const S = GAME.S; GAME.tap((S.W >> 1) + x, (S.D >> 1) + y); }, [dx, dy]);
  const press = async (a) => { await p.click(`#actions [data-a=${a}]:not([disabled])`); await idle(); }, go = async (x, y) => { await at(x, y); await press('move'); }, end = () => press('end');
  const hit = async (i) => { await p.evaluate((i) => { const f = GAME.S.units.filter((u) => u.side === 'foe')[i]; GAME.tap(f.x, f.y); }, i || 0); await press('atk'); }, hero = (i) => p.evaluate((i) => { const u = GAME.S.units[i]; GAME.tap(u.x, u.y); }, i), skill = async (s, x, y) => { await p.click(`[data-s=${s}]`); if (x != null) await at(x, y); await press('cast'); };
  const done = async (k) => { const t = await text(); console.log(`- ${k}: ${t.replace(/\s+/g, ' ').slice(0, 420)}`); assert(!/undefined|NaN|null/.test(t), t); assert(/Next|Finish/.test(t), k + ' not finished'); await shot(k); await p.click('#next'); await p.waitForTimeout(300); };
  const open = async (id) => { await p.click(`[data-l=${id}]`); await idle(); };
  await p.evaluate(() => { GAME.view.speed = 4; }); await p.click('#learn'); await shot('menu');
  await open('basics'); await go(0, 3); await done('move'); await idle(); await end(); await hit(); await done('shoot'); await idle(); await end(); await done('end');
  await open('cover'); await shot('cover_open'); const was = await p.evaluate(() => GAME.R.pack(GAME.S)); await go(1, 3); await p.click('#rewind'); await p.waitForTimeout(200); assert.strictEqual(await p.evaluate(() => GAME.R.pack(GAME.S)), was, 'rewind'); await go(1, 3); await done('boulder'); await idle(); await end(); await done('shot_at');
  await idle(); await go(1, 2); await done('rubble'); await idle(); await go(0, 2); await done('grass'); await idle(); await go(0, 3).catch(() => {}); await at(1, 2); await press('move'); await done('tree');
  await open('height'); await shot('tower'); await go(-3, 3); await done('tall_cover'); await idle(); await go(0, 3); if (!(await p.evaluate(() => { const S = GAME.S, u = S.units[0]; return u.ap >= 3; }))) await end(); await hit(); await done('climb');
  await idle(); await go(0, 0); await end(); await done('cliff3'); await idle(); await end(); await done('cliff2'); await idle(); await end(); assert(/He got you/.test(await text())); await go(0, 2); await end(); await done('spear');
  await open('fire'); await skill('fireball', 0, -1); await done('fireball'); await idle(); await end(); await end(); await done('spread'); await idle(); await press('douse'); await done('roll');
  await open('crowd'); await end(); await shot('crowd_idle'); assert(/0 of 30/.test(await text()), await text()); await p.click('#rewind'); await idle(); await skill('shove', 0, 1); await go(0, 1); await go(1, 3); await end(); await done('crowd'); await idle();
  await p.click('#coach [data-kit=shields]'); await idle(); await skill('slam'); await end(); await done('crowd_shields');
  await open('order'); await hit(); await done('order1'); await idle(); await skill('shove', 0, -2); await hero(0); await hit(); await done('order2'); assert.strictEqual(await p.evaluate(() => [...document.querySelectorAll('[data-l]')].filter((q) => q.textContent.startsWith('\u2713')).length), 6);
  for (const k of ['ranger', 'mage', 'vanguard']) { await p.click(`[data-range=${k}]`); await idle(); await shot('range_' + k); await end(); console.log('range', k, (await p.textContent('.did')).slice(0, 200)); const kits = await p.$$('#coach [data-kit]'); await kits[1].click(); await idle(); await p.click('#menu'); }
  for (const k of ['vanguard', 'reaver', 'rogue', 'ranger', 'gunslinger', 'marksman', 'sapper', 'mage', 'cleric']) { await p.click(`[data-yard=${k}]`); await idle(); assert(await p.evaluate(() => GAME.S.units.filter((u) => u.side === 'hero' && !u.pet).length) >= 3, k); await end(); await p.click('#rewind'); await p.waitForTimeout(200); await p.click('#menu'); }
  const set = async (o) => { for (const [k, i] of Object.entries(o)) await p.click(`[data-k=${k}][data-i="${i}"]`); };
  await p.click('[data-l=round]'); await shot('round1'); await p.click('#on'); await shot('round2'); await p.click('#on');
  for (const o of [{ vanguard: 1, ranger: 2, mage: 3, rogue: 4 }, { vanguard: 0, mage: 1, ranger: 3, rogue: 4 }, { vanguard: 0, ranger: 1, mage: 2, rogue: 4 }]) { await set(o); await p.click('#try'); const t = await p.textContent('#sheet p.win'); console.log('puzzle', t.slice(0, 120)); await shot('puzzle'); await p.click('#on'); }
  await p.click('[data-l=deal]'); await shot('deal'); for (let i = 0; i < 2; i++) { await p.click('#lock'); const w = p.locator('[data-who=hero]'); await Promise.race([w.click().catch(() => {}), p.waitForSelector('#again')]); await p.waitForSelector('#again'); assert((await p.$$('.turns li')).length === 4); if (!i) { await p.evaluate(() => { document.querySelector('#sheet').scrollTop = 0; }); await shot('dealt'); } await p.click('#again'); } await p.click('#back');
  await p.click('[data-l=turns]'); const t0 = await p.textContent('#now'); for (let i = 0; i < 6; i++) await p.click('[data-s=hero][data-k=vanguard][data-d="1"]'); assert.notStrictEqual(await p.textContent('#now'), t0); await shot('numbers'); await p.click('#back');
  await p.click('#back'); await p.click('#go'); await p.click('#fight'); await p.click('#begin'); await p.waitForTimeout(1500); assert(await p.isHidden('#coach'));
  console.log('errors', errs); assert(!errs.length); await b.close();
})().catch((e) => { console.error(e.stack, errs); process.exit(1); });
