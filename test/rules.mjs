// One small scene per rule. Fails loudly.
import assert from 'node:assert';
import * as R from '../src/rules.js';
const T = (s, x, y) => R.tileAt(s, x, y);
function scene(set = {}) {   // a bare 10x13 board; units moved out of the way unless placed
  const s = R.newFight(5, ['vanguard', 'ranger', 'mage', 'marksman'], 1, undefined, 1); s.map.forEach((t) => Object.assign(t, { h: 0, o: null, g: false, fire: 0 }));
  s.units.forEach((u, i) => { u.x = i % s.W; u.y = i < s.W ? s.D - 1 : s.D - 2; u.ap = 6; u.armour = 0; u.dm = 0; u.block = u.guard = u.heavy = false; u.move = 1; u.hp = u.max = 200; }); for (const k in set) { const [x, y] = k.split(',').map(Number); Object.assign(T(s, x, y), set[k]); } return s;
}
const who = (s, k) => s.units.find((u) => u.kind === k), foe = (s) => s.units.find((u) => u.side === 'foe'), put = (u, x, y) => { u.x = x; u.y = y; return u; };
const tests = {
  'climbing costs more, and some things cannot be climbed'() {
    const cost = (o) => { const s = scene({ '5,4': { o } }), u = put(who(s, 'vanguard'), 5, 5); return R.stepCost(s, u, 5, 5, 5, 4); };
    assert.deepEqual(['crate', 'rock', 'wall', 'tower', 'rubble', 'water'].map(cost), [2, 3, 4, 3, 2, 2]); for (const o of ['tree', 'barrel', 'pillar']) assert.equal(cost(o), Infinity);
  },
  'cover: half, full, none from behind, none from well above'() {
    const s = scene({ '5,4': { o: 'crate' } }), f = { x: 5, y: 0 }, me = { x: 5, y: 5 }; assert.equal(R.cover(s, f, me), 1); assert.equal(R.cover(s, { x: 5, y: 10 }, me), 0);
    T(s, 5, 4).o = 'wall'; assert.equal(R.cover(s, f, me), 2); T(s, 5, 4).o = 'crate'; T(s, 5, 0).h = 2; assert.equal(R.cover(s, f, me), 0); T(s, 5, 0).h = 0; T(s, 5, 4).o = null; T(s, 5, 5).g = true; assert.equal(R.cover(s, f, me), 1);
  },
  'height helps accuracy, damage and range'() {
    const s = scene(), u = put(who(s, 'ranger'), 5, 9), v = put(foe(s), 5, 5); u.weapon = 'bow'; const a = R.odds(s, u, v); T(s, 5, 9).h = 2; const b = R.odds(s, u, v); assert(b.hit > a.hit && b.hi === a.hi + 2); put(v, 5, 0); assert(R.canHit(s, u, v)); T(s, 5, 9).h = 0; assert(!R.canHit(s, u, v));
  },
  'grass burns over several rounds, spreads, and leaves ash'() {
    const set = {}; for (let x = 0; x < 9; x++) set[x + ',4'] = { g: true }; const s = scene(set), ev = []; R.ignite(s, 0, 4, ev); let most = 0, rounds = 0;
    while (s.map.some((t) => t.fire) && rounds < 60) { s.turn = s.order.length - 1; s.round = 2; R.nextTurn(s); rounds++; most = Math.max(most, s.map.filter((t) => t.fire).length); } assert(rounds >= 3 && most >= 2 && s.map.filter((t) => t.ash).length >= 3, `${rounds} ${most}`);
  },
  'burning hurts each turn; water puts it out; no attacking from water'() {
    const s = scene({ '5,4': { o: 'water' } }), u = put(who(s, 'ranger'), 5, 5), v = put(foe(s), 5, 2); u.burn = 3; R.move(s, u, 5, 4); assert.equal(u.burn, 0); u.ap = 6; assert(!R.canHit(s, u, v)); assert.deepEqual(R.attack(s, u, v), []); assert.deepEqual(R.overwatch(s, u), []);
    u.burn = 3; T(s, 5, 4).o = null; const hp = u.hp; s.turn = s.order.indexOf(u.id) - 1; s.round = 2; R.nextTurn(s); assert.equal(u.hp, hp - 3); assert(R.douse(s, u).length && !u.burn);
  },
  'running through grass while alight sets it off'() { const s = scene({ '5,4': { g: true } }), u = put(who(s, 'vanguard'), 5, 5); u.burn = 3; R.move(s, u, 5, 3); assert(T(s, 5, 4).fire > 0); },
  'a boulder breaks into rubble on its tile and one or two beside it'() { for (let i = 0; i < 40; i++) { const s = scene({ '5,4': { o: 'rock' } }); for (let k = 0; k < i; k++) s.r(); R.smash(s, 5, 4, []); const n = s.map.filter((t) => t.o === 'rubble').length; assert(T(s, 5, 4).o === 'rubble' && (n === 2 || n === 3)); assert.equal(R.cover(s, { x: 5, y: 0 }, { x: 5, y: 5 }), 0); } },
  'shoving into pits, spikes, water and fire'() {
    const go = (t) => { const s = scene({ '5,3': t }), u = put(who(s, 'vanguard'), 5, 5), v = put(foe(s), 5, 4); R.useSkill(s, u, 'shove', 5, 4); return { s, v, lost: 200 - v.hp }; };
    let q = go({ o: 'pit' }); assert.equal(q.lost, 10); assert.equal(R.stepCost(q.s, null, 5, 3, 5, 2), 4); assert.equal(go({ o: 'spikes' }).lost, 8); assert.equal(go({ o: 'water' }).lost, 0); assert.equal(go({ g: true, fire: 2 }).v.burn, 3); assert.equal(go({ o: 'wall' }).lost, 5);
  },
  'nobody walks through a hazard, but can choose to stop on one'() { const s = scene({ '5,4': { o: 'spikes' } }), u = put(who(s, 'vanguard'), 5, 5), P = R.paths(s, u); assert(P.has(R.key(5, 4))); let n = P.get(R.key(5, 3)); assert(R.routeTo(n).every((q) => !(q.x === 5 && q.y === 4))); R.move(s, u, 5, 4); assert.equal(u.hp, 194); },
  'a blast brings a tower down with whoever is on it'() { const s = scene({ '5,4': { o: 'tower', hp: 5 }, '5,3': { o: 'barrel' } }), v = put(foe(s), 5, 4); assert.equal(R.stand(T(s, 5, 4)), 3); R.smash(s, 5, 3, []); assert.equal(T(s, 5, 4).o, 'rubble'); assert(v.hp <= 200 - 8 - 9); },
  'blasts wear scenery down by its HP'() { const s = scene({ '5,4': { o: 'wall' }, '5,3': { o: 'barrel' }, '4,3': { o: 'crate' } }); R.smash(s, 5, 3, []); assert(T(s, 5, 4).o === 'wall' && T(s, 5, 4).hp >= 8 && T(s, 5, 4).hp <= 14); assert.equal(T(s, 4, 3).o, null); for (let i = 0; i < 2 && T(s, 5, 4).o === 'wall'; i++) { T(s, 5, 3).o = 'barrel'; R.smash(s, 5, 3, []); } assert.equal(T(s, 5, 4).o, 'rubble'); },
  'Defend: runs in and takes the blow, once, within half the spare AP'() {
    const go = (ap, x) => { const s = scene(), d = put(who(s, 'vanguard'), x, 9), m = put(who(s, 'mage'), 5, 5), f = put(foe(s), 5, 4); f.weapon = 'sword'; d.ap = ap; R.defend(s, d); for (let i = 0; i < 12; i++) { f.ap = 6; R.attack(s, f, m); } return { s, d, m }; };
    let q = go(6, 5); assert(q.d.hp < 200 || q.d.y < 9); assert(q.m.hp < 200 && q.d.defend === null); q = go(1, 5); assert(q.d.y === 9 && q.d.hp === 200);
  },
  'Taunt makes them come for you, for one turn'() { let n = 0; for (let i = 0; i < 60; i++) { const s = scene(); for (let k = 0; k < i; k++) s.r(); const d = put(who(s, 'vanguard'), 5, 5), f = put(foe(s), 5, 3); f.boss = false; put(who(s, 'mage'), 4, 3).hp = 1; R.useSkill(s, d, 'taunt', 5, 5); if (f.taunt) { n++; f.weapon = 'sword'; f.skills = []; f.ap = 6; for (let k = 0; k < 6 && R.aiStep(s, f).length; k++); assert.equal(who(s, 'mage').hp, 1); s.turn = s.order.indexOf(f.id); R.nextTurn(s); assert.equal(f.taunt, null); } } assert(n > 20 && n < 52, String(n)); },
  'a taunted turn opens with one attack on the taunter, paid for, then it is over'() {
    let n = 0; for (const [at, near] of [[[5, 3], true], [[5, 12], false]]) for (const cls of ['sword']) { const s = scene(), d = put(who(s, 'vanguard'), 5, 5), f = put(foe(s), at[0], at[1] < s.D ? at[1] : s.D - 1); if (!near) put(d, 5, 0); f.weapon = cls; f.regen = 0; f.taunt = d.id; s.turn = s.order.indexOf(f.id) - 1; s.round = 2; R.nextTurn(s); assert.equal(R.current(s), f);
      if (near) { assert(R.dist(f, d) === 1 && f.ap === f.apMax - 4 && !f.taunt, `${f.ap}`); n++; } else assert(f.taunt === d.id && f.ap === f.apMax); } assert(n);
  },
  'Clerics can heal everyone but themselves'() {
    const s = R.newFight(5, ['vanguard', 'ranger', 'mage', 'cleric'], 1, undefined, 1); s.map.forEach((t) => Object.assign(t, { h: 0, o: null, g: false, fire: 0 })); const c = put(who(s, 'cleric'), 5, 5), v = put(who(s, 'vanguard'), 5, 6); R.equip(s, c, 'life'); assert.equal(c.mpMax, 4); c.ap = 8; c.hp = 5; v.hp = 5;
    assert.deepEqual(R.skillTargets(s, c, 'mend'), [{ x: 5, y: 6 }]); R.useSkill(s, c, 'massheal', 5, 5); assert(c.hp === 5 && v.hp === 13); R.equip(s, c, 'mace'); assert.equal(c.mpMax, 3);
  },
  'online order: the split, who goes first, and the opener'() {
    const squad = ['vanguard', 'rogue', 'ranger', 'cleric'], go = (a, b) => { const s = R.newMatch(9, { squad, form: R.defaultForm(squad) }, { squad, form: R.defaultForm(squad) }), n = (l) => Object.fromEntries(squad.map((k, i) => [k, l[i]])); s.fake = { hero: a, foe: b }; const U = (q) => s.units.filter((u) => u.side === q); const real = R.rolls(s, 'hero'); assert(real.length === 5 && real.every((x) => x >= 1 && x <= 20));
      return { s, n, U }; };
    const { s, n } = go(); const l = R.rolls(s, 'hero'), m = R.rolls(s, 'foe'); R.openMatch(s, { hero: { n: n(l.slice(1)) }, foe: { n: n(m.slice(0, 4)) } }); const sum = (q) => q.reduce((a, b) => a + b, 0), A = sum(l.slice(1)), B = sum(m.slice(0, 4)); assert.equal(s.cut, (A + B) / 8); if (A !== B) assert.equal(s.first, A > B ? 'hero' : 'foe'); assert(R.slotUnits(s, 0).length && s.slot === 0);
    for (const u of s.units) if (R.isUp(s, u)) assert(u.side === s.first && !u.late); else assert.deepEqual(R.act(s, { k: 'move', u: u.id, x: u.x, y: u.y + 1 }), []);
    const t = R.newMatch(9, { squad, form: R.defaultForm(squad) }, { squad, form: R.defaultForm(squad) }); R.openMatch(t, { hero: { n: n([20, 20, 20, 21]) }, foe: {} }); assert.equal(t.units.filter((u) => u.side === 'hero').reduce((q, u) => q + u.num, 0), sum(Object.values(R.dealt(t, 'hero'))));   // made-up numbers are ignored
  },
  'Swipe hits three tiles, Thrust two in a line'() { const s = scene(), u = put(who(s, 'vanguard'), 5, 5), F = R.alive(s, 'foe'); [[4, 4], [5, 4], [6, 4], [5, 3]].forEach(([x, y], i) => put(F[i], x, y)); const area = (id) => R.skillArea(s, u, id, 5, 4).map((t) => t.x + ',' + t.y).sort().join(' '); assert.equal(area('swipe'), '4,4 5,4 6,4'); assert.equal(area('thrust'), '5,3 5,4'); const hit = R.useSkill(s, u, 'swipe', 5, 4).filter((e) => e.t === 'hurt' || (e.t === 'say' && e.text === 'Miss')); assert.equal(hit.length, 3); },
  'the spear: throw it, +2 AP, no attacks, fetch it'() { const s = scene(), u = put(who(s, 'vanguard'), 5, 7), v = put(foe(s), 5, 3); R.equip(s, u, 'spear'); u.ap = 6; assert(R.canHit(s, u, put(v, 5, 5))); put(v, 5, 3); R.useSkill(s, u, 'throw', 5, 3); assert(u.unarmed && s.drops.length === 1 && !R.canHit(s, u, put(v, 5, 6))); s.turn = s.order.indexOf(u.id) - 1; s.round = 2; put(v, 0, 0); R.nextTurn(s); assert.equal(u.ap, 8); const d = s.drops[0]; R.move(s, u, d.x, d.y); assert(!u.unarmed && !s.drops.length); },
  'twin shields: shove 1 or 2, slam, bunker'() {
    const mk = () => { const s = scene(), u = put(who(s, 'vanguard'), 5, 7), v = put(foe(s), 5, 6); R.equip(s, u, 'shields'); assert(u.max === 52 && u.apMax === 6); u.ap = 5; return { s, u, v }; }; let q = mk(); assert(!R.canHit(q.s, q.u, q.v)); R.useSkill(q.s, q.u, 'shove', 5, 6); assert.equal(q.v.y, 5); q = mk(); R.useSkill(q.s, q.u, 'heave', 5, 6); assert.equal(q.v.y, 4);
    q = mk(); const m = put(who(q.s, 'mage'), 6, 7); R.useSkill(q.s, q.u, 'slam', 5, 7); assert(q.v.y === 4 && m.x === 8); q = mk(); put(q.v, 5, 6); R.useSkill(q.s, q.u, 'bunker', 6, 6); q.v.weapon = 'sword'; for (const [x, y, safe] of [[5, 6, true], [6, 7, true], [6, 6, true], [4, 7, false], [5, 8, false]]) assert.equal(R.odds(q.s, put(q.v, x, y), q.u).hit === 0, safe, `${x},${y}`);
  },
  'a block halves the first hit each round'() { const s = scene(), u = put(who(s, 'ranger'), 5, 5), v = put(foe(s), 5, 2); v.block = v.guard = true; let ok = 0; for (let i = 0; i < 60; i++) { v.guard = true; v.hp = 200; u.ap = 6; u.weapon = 'bow'; const e = R.attack(s, u, v).find((q) => q.t === 'hurt'); if (!e) continue; assert(!v.guard && (e.crit || e.n <= 5), String(e.n)); ok++; } assert(ok > 10); },
  'enemy builds differ, one alpha at most, every look exists'() { const seen = new Set(); for (let i = 0; i < 900; i++) { const s = R.newFight(i, ['vanguard', 'ranger', 'mage', 'marksman'], 1 + i % 9), F = R.alive(s, 'foe'); F.forEach((u) => { seen.add(u.look); assert(R.LOOKS.includes(u.look), u.look); assert(u.hp > 0); }); assert(F.filter((u) => u.look === 'wolf:alpha').length <= 1); } for (const k of ['soldier:sword', 'soldier:spear', 'soldier:shield', 'soldier:spearshield', 'wolf:young', 'wolf:alpha', 'warlord:shield', 'troll:boulder', 'captain:orders']) assert(seen.has(k), k); },
  'heading somewhere far goes as far as it can along the quickest way'() { const s = scene({ '5,6': { o: 'spikes' }, '4,8': { o: 'tree' } }), u = put(who(s, 'ranger'), 5, 11), q = R.trek(s, u, 5, 0); assert(q.stop.cost <= 6 && q.stop.cost > 4 && q.turns >= 2 && q.path.every((n) => !R.bad(T(s, n.x, n.y)))); const c = Math.ceil(q.stop.cost); R.move(s, u, q.stop.x, q.stop.y); assert(u.x === q.stop.x && u.y === q.stop.y && u.ap === 6 - c); u.rooted = true; assert.equal(R.trek(s, u, 5, 0), null); },
  'every kit can be worn, and every special move does something'() {
    const quiet = new Set(['guardian']); for (const kind in R.CLASSES) for (const l of R.loadoutsOf(kind)) for (const id of l.skills) {
      const s = R.newDuel(3, [{ kind, id: l.id }, { kind: 'vanguard' === kind ? 'rogue' : 'vanguard', id: null }, { kind: kind === 'mage' ? 'cleric' : 'mage', id: null }, { kind: kind === 'ranger' ? 'sapper' : 'ranger', id: null }], [{ kind: 'reaver', id: 'axe' }, { kind: 'rogue', id: 'daggers' }, { kind: 'ranger', id: 'shortbow' }, { kind: 'cleric', id: 'mace' }], { flat: true, size: 1 });
      const u = s.units.find((q) => q.side === 'hero' && q.kind === kind), F = s.units.filter((q) => q.side === 'foe'), M = s.units.filter((q) => q.side === 'hero' && q !== u); M.forEach((q, i) => put(q, i, 12)); put(u, 5, 6); F.forEach((q, i) => put(q, 1 + i * 2, 0)); put(F[0], 5, 5); put(M[0], 3, 8).hp = 5; put(M[1], 9, 12).hp = id === 'revive' ? 0 : 9; if (id === 'revive') put(M[1], 4, 7); u.ap = 6; u.hp -= 5; if (id === 'roll') T(s, 6, 6).o = 'barrel'; if (['toss', 'throw', 'drag', 'chain', 'smite', 'spot', 'duel', 'pierce', 'steady', 'pin', 'fan', 'ricochet', 'leap'].includes(id)) put(F[0], 5, 4); if (u.weapon === 'sawnoff') put(F[0], 5, 5); if (id === 'lower') T(s, 5, 5).h = 2;
      const t = R.skillTargets(s, u, id); assert(t.length, `${kind} ${l.id} ${id}: nothing to aim at`); const aim = t.find((q) => q.x === F[0].x && q.y === F[0].y) || t[0], before = JSON.stringify([s.map, s.units.map((q) => ({ ...q, ap: 0, mp: 0, cds: 0, face: 0 })), s.traps, s.charges]); const ev = R.useSkill(s, u, id, aim.x, aim.y); assert(ev.length, id); const after = JSON.stringify([s.map, s.units.map((q) => ({ ...q, ap: 0, mp: 0, cds: 0, face: 0 })), s.traps, s.charges]); assert(before !== after || ev.some((e) => e.t === 'attack' || e.t === 'say' && /Miss|free/.test(e.text)), `${id} did nothing`);
    }
  },
  'stances: slip, retaliate, quick draw, ward, guardian, dig in'() {
    const go = (kind, fn, weapon = 'sword') => { const s = scene(), u = put(who(s, 'vanguard'), 5, 5), f = put(foe(s), 5, 4); f.weapon = weapon; u.kind = kind; R.equip(s, u, R.loadoutsOf(kind)[0].id); u.hp = u.max = 200; u.armour = 0; u.block = u.guard = false; u.ap = 6; u.stance = R.CLASSES[kind].stance; assert(R.overwatch(s, u).length && u.ap === 0, kind); f.ap = 6; fn(s, u, f); };
    go('rogue', (s, u, f) => { R.attack(s, f, u); assert(u.hp === 200 && !u.slip && u.y !== 5); }); go('mage', (s, u, f) => { for (let i = 0; i < 9 && u.ward === 8; i++) { f.ap = 6; R.attack(s, f, u); } assert(u.ward < 8); });
    go('reaver', (s, u, f) => { let n = 0; for (let i = 0; i < 12 && u.retal; i++) { f.ap = 6; R.attack(s, f, u); n++; } assert(!u.retal); }); go('gunslinger', (s, u, f) => { const ev = R.attack(s, f, u); assert(ev.findIndex((e) => e.t === 'attack' && e.id === u.id) < ev.findIndex((e) => e.t === 'attack' && e.id === f.id) && !u.quick); });
    go('sapper', (s, u) => { assert.equal(R.cover(s, { x: 5, y: 0 }, u), 1); u.ap = 6; R.move(s, u, 5, 6); assert(!u.dug); }); go('cleric', (s, u, f) => { const m = put(who(s, 'ranger'), 4, 4); m.hp = 50; for (let i = 0; i < 12 && u.guardian; i++) { f.ap = 6; R.attack(s, f, m); } assert(!u.guardian); });
  },
  'the mace heals whoever swings it, and only on a hit'() { const s = scene(), u = put(who(s, 'vanguard'), 5, 5), v = put(foe(s), 5, 4); u.kind = 'cleric'; R.equip(s, u, 'mace'); v.hp = v.max = 99; v.stance = 'watch'; u.ap = 9; u.hp = 10; s.r = () => 0.1; R.attack(s, u, v); assert.equal(u.hp, 13); s.r = () => 0.99; R.attack(s, u, v); assert.equal(u.hp, 13); u.hp = u.max - 1; s.r = () => 0.1; R.attack(s, u, v); assert.equal(u.hp, u.max); },
  'daggers still do double from behind'() { const s = scene(), u = put(who(s, 'vanguard'), 5, 5), v = put(foe(s), 5, 4); u.kind = 'rogue'; R.equip(s, u, 'daggers'); v.face = { dx: 0, dy: 1 }; const a = R.odds(s, u, v).hi; v.face = { dx: 0, dy: -1 }; assert.equal(R.odds(s, u, v).hi, a * 2); },
  'hidden traps, wet lightning, ice, smoke, charges, hound'() {
    let s = scene(), u, v; u = put(who(s, 'vanguard'), 5, 9); u.kind = 'rogue'; R.equip(s, u, 'trapper'); u.ap = 6; R.useSkill(s, u, 'trap', 5, 7); v = put(foe(s), 5, 3); v.ap = 6; R.move(s, v, 5, 8); assert(v.y === 7 && v.hp === 191 && !s.traps.length);
    s = scene({ '4,3': { o: 'water' }, '5,3': { o: 'water' }, '6,3': { o: 'water' }, '7,3': { o: 'water' }, '8,3': { o: 'water' } }); u = put(who(s, 'mage'), 5, 7); R.equip(s, u, 'storm'); u.ap = 6; const F = R.alive(s, 'foe'); F.forEach((q, i) => put(q, i, 0)); put(F[0], 4, 3); put(F[1], 8, 3); R.useSkill(s, u, 'chain', 4, 3); assert(F[0].hp < 200 && F[1].hp < 200);
    R.equip(s, u, 'frost'); u.ap = 6; R.useSkill(s, u, 'freeze', 7, 3); assert(T(s, 7, 3).o === 'ice' && R.canAct(s, F[1]) && F[1].slow); const c = put(F[2], 5, 0); assert(R.sight(s, u, c)); T(s, 5, 4).smoke = 2; assert(!R.sight(s, u, c));
    s = scene(); u = put(who(s, 'vanguard'), 5, 9); u.kind = 'sapper'; R.equip(s, u, 'demo'); u.ap = 6; R.useSkill(s, u, 'charge', 5, 7); v = put(foe(s), 5, 6); s.round = 2; s.turn = s.order.indexOf(u.id) - 1; R.nextTurn(s); assert(v.hp < 190 && !s.charges.length);
    u = who(s, 'ranger'); const n = s.units.length; R.equip(s, u, 'hound'); assert(s.units.length === n + 1 && s.order[s.order.indexOf(u.id) + 1] === s.units[n].id); R.equip(s, u, 'longbow'); assert(s.units.length === n && s.order.length === n);
  },
  'every class has a trait, and each does what it says'() {
    assert.deepEqual(Object.keys(R.TRAITS).sort(), Object.keys(R.CLASSES).sort());
    const make = (k, mate = 'vanguard') => { const four = [...new Set([k, mate, 'mage', 'rogue', 'ranger'])].slice(0, 4), s = R.newFight(5, four, 1, undefined, 1); s.map.forEach((t) => Object.assign(t, { h: 0, o: null, g: false, fire: 0 })); s.units.forEach((u, i) => { u.x = i % s.W; u.y = i < s.W ? s.D - 1 : s.D - 2; u.ap = 6; u.armour = 0; u.dm = 0; u.block = u.guard = u.heavy = false; u.move = 1; u.hp = u.max = 200; }); return s; };
    let s = make('vanguard'), v = put(who(s, 'vanguard'), 5, 5); assert.equal(R.tauntOdds(s, v), 0.6); for (const u of s.units) if (u.side === 'hero') u.hp = 60; assert.equal(R.tauntOdds(s, v), 0.9);
    s = make('reaver'); let u = put(who(s, 'reaver'), 5, 5), f = put(foe(s), 5, 4); u.weapon = 'axe'; const a = R.odds(s, u, f); u.hp = 90; assert.equal(R.odds(s, u, f).hi, a.hi + 3);
    s = make('rogue'); u = put(who(s, 'rogue'), 5, 5); f = put(foe(s), 5, 4); u.weapon = 'sword'; const b = R.odds(s, u, f); put(who(s, 'vanguard'), 6, 5); assert.equal(R.odds(s, u, f).crit, b.crit - 20);
    s = make('ranger'); u = put(who(s, 'ranger'), 5, 9); f = put(foe(s), 5, 5); u.weapon = 'bow'; const c = R.odds(s, u, f).hit; u.still = true; assert.equal(R.odds(s, u, f).hit, Math.min(99, c + R.TUNE.patience)); assert.equal(R.stepCost(s, u, 5, 9, 5, 8), 2);
    s = make('gunslinger'); u = put(who(s, 'gunslinger'), 5, 9); const ap = R.attackCost(u); u.show = 1; assert.equal(R.attackCost(u), ap - 1);
    s = make('marksman'); u = put(who(s, 'marksman'), 5, 9); f = put(foe(s), 5, 5); u.weapon = 'bow'; s.round = 2; const d = R.odds(s, u, f); u.stung = true; const e = R.odds(s, u, f); assert(e.crit === d.crit - R.TUNE.nerves && e.hit === d.hit - 15);
    s = make('sapper'); u = put(who(s, 'sapper'), 5, 5); R.equip(s, u, 'scatter'); u.ap = 2; u.cds = {}; assert(!R.skillReady(u, 'grenade')); u.fuse = true; assert(R.skillReady(u, 'grenade'));
    s = make('mage'); u = put(who(s, 'mage'), 5, 9); R.equip(s, u, 'fire'); u.ap = 6; assert.equal(R.skillArea(s, u, 'fireball', 5, 5).length, 9); u.storm = 2; assert.equal(R.skillArea(s, u, 'fireball', 5, 5).length, 25);
    for (let i = 0; i < 30; i++) { const q = make('mage'), m = put(who(q, 'mage'), 5, 9), tank = put(who(q, 'vanguard'), 5, 5); for (let k = 0; k < i; k++) q.r(); R.equip(q, m, 'fire'); m.ap = 6; m.storm = 2; tank.hp = tank.max = 200; R.useSkill(q, m, 'fireball', 5, 5); assert.equal(tank.hp, 200); }
    s = make('cleric'); u = put(who(s, 'cleric'), 0, 12); R.equip(s, u, 'mace'); u.ap = 6; u.hp = 20; v = put(who(s, 'vanguard'), 0, 2); v.hp = 150; assert(!R.skillTargets(s, u, 'mend').some((q) => q.y === 2)); v.hp = 50; R.useSkill(s, u, 'mend', 0, 2); assert(v.hp >= 62 && u.hp === 17 && u.gave); assert(!R.skillTargets(s, u, 'mend').some((q) => q.y === 2), 'only once a turn');
  },
  'every kit has a passive, and each does what it says'() {
    for (const k in R.CLASSES) for (const l of R.loadoutsOf(k)) assert(l.pas && l.pas.name && l.pas.tip.endsWith('.'), k + l.id);
    // two spare heroes and two foes on a bare board, dressed as whatever's wanted
    const as = (s, u, kit) => { const [k, l] = kit.split(':'); u.kind = k; R.equip(s, u, l); u.hp = u.max = 200; u.ap = 8; return u; };
    const set = (A, B, tiles) => { const s = scene(tiles); s.units = s.units.filter((u) => u.side === 'hero').slice(0, 2).concat(s.units.filter((u) => u.side === 'foe').slice(0, 2)); s.order = s.units.map((u) => u.id); s.round = 2; const [u, m, v, w] = s.units; put(m, 0, 12); put(w, 9, 0); if (A) as(s, u, A); if (B) as(s, v, B); for (const q of [m, w]) { q.weapon = 'sword'; q.stance = 'watch'; } s.r = () => 0.5; return { s, u, m, v, w }; };
    const turn = (s, u) => { s.turn = (s.order.indexOf(u.id) + s.order.length - 1) % s.order.length; if (s.turn === s.order.length - 1) s.round--; return R.nextTurn(s); }, said = (ev, x) => ev.some((e) => e.t === 'say' && e.text === x);
    const did = {
      'vanguard:sword'() { const { s, u, m, v } = set('ranger:longbow'); as(s, v, 'vanguard:sword'); const w = s.units[3]; put(u, 5, 9); put(v, 5, 4); put(w, 6, 4); const a = R.odds(s, u, w).hit; put(v, 1, 1); assert.equal(R.odds(s, u, w).hit - a, 20); },
      'vanguard:spear'() { const { s, u, v } = set('vanguard:spear'); put(u, 5, 8); turn(s, u); put(v, 5, 3); v.ap = 6; const e = R.move(s, v, 5, 7); assert(said(e, 'Keep off!') && !u.poke); v.ap = 6; put(v, 5, 3); assert(!said(R.move(s, v, 5, 7), 'Keep off!')); },
      'vanguard:shields'() { const { s, u, v } = set('vanguard:sword', 'vanguard:shields'); put(u, 5, 5); put(v, 5, 4); R.useSkill(s, u, 'shove', 5, 4); assert(v.y === 4); },
      'reaver:axe'() { const { s, u, v } = set('reaver:axe'); put(u, 5, 5); put(v, 5, 4); v.hp = 1; R.attack(s, u, v); assert(v.hp === 0 && u.ap === 6); },
      'reaver:hatchets'() { const { s, u, v, w } = set('reaver:hatchets'); put(u, 5, 5); put(v, 5, 4); put(w, 6, 5); const a = R.odds(s, u, v).hi; R.attack(s, u, v); R.attack(s, u, v); assert.equal(R.odds(s, u, v).hi, a + 2); assert.equal(R.odds(s, u, w).why.length, 0); R.attack(s, u, w); assert.equal(R.odds(s, u, v).hi, a); },
      'reaver:maul'() { const { s, u, v } = set('reaver:maul'); put(u, 5, 5); put(v, 5, 4); const a = R.odds(s, u, v).hi; v.armour = 3; assert.equal(R.odds(s, u, v).hi, a); },
      'reaver:hook'() { const { s, u, v } = set('reaver:hook'); put(u, 5, 5); put(v, 5, 2); const a = R.odds(s, u, v).hi; R.useSkill(s, u, 'drag', 5, 2); assert(v.y === 4 && R.odds(s, u, v).hi === a + 3); turn(s, u); assert.equal(R.odds(s, u, v).hi, a); },
      'rogue:daggers'() { const { s, u, v } = set('rogue:daggers', 'ranger:longbow'); put(u, 5, 9); put(v, 5, 4); v.watch = true; assert(!said(R.move(s, u, 5, 8), 'Overwatch!') && v.watch); },
      'rogue:poison'() { const { s, u, m, v } = set('rogue:poison', 'cleric:mace'); put(u, 5, 5); const w = s.units[3]; put(w, 5, 4); put(v, 6, 4); R.attack(s, u, w); assert.equal(w.poison, 2); const h = w.hp; v.mp = 3; v.ap = 6; R.useSkill(s, v, 'mend', 5, 4); assert.equal(w.hp - h, 6); },
      'rogue:trapper'() { const { s, u, v } = set('rogue:trapper', null, { '5,8': { o: 'spikes' } }); put(u, 5, 9); s.traps = [{ x: 4, y: 9, side: 'foe', kind: 'trap' }]; assert(R.knows(s, 'hero', s.traps[0]) && !R.knows(s, 'hero', { x: 1, y: 1, side: 'foe' })); R.move(s, u, 5, 8); R.move(s, u, 5, 9); R.move(s, u, 4, 9); assert(u.hp === 200 && s.traps.length === 1); },
      'rogue:garrotte'() { const { s, u, v } = set('ranger:longbow', 'rogue:garrotte', { '5,2': { g: true } }); put(u, 5, 9); put(v, 5, 2); assert(!R.canHit(s, u, v)); put(u, 5, 7); assert(R.canHit(s, u, v)); T(s, 5, 2).g = false; put(u, 5, 9); assert(R.canHit(s, u, v)); },
      'ranger:longbow'() { const { s, u, v } = set('ranger:longbow'); put(u, 5, 10); put(v, 5, 9); const a = R.odds(s, u, v).hi; put(v, 5, 6); assert.equal(R.odds(s, u, v).hi, a + 1); put(v, 5, 1); assert.equal(R.odds(s, u, v).hi, a + 2); },
      'ranger:fire'() { const { s, u } = set('ranger:fire', null, { '5,8': { fire: 2 } }); put(u, 5, 9); R.move(s, u, 5, 8); assert(!u.burn && u.hp === 200); },
      'ranger:shortbow'() { const { s, u, v } = set('ranger:shortbow'); put(u, 5, 9); put(v, 5, 5); R.attack(s, u, v); const ap = u.ap; assert(u.free); R.move(s, u, 5, 8); assert(u.ap === ap && !u.free); R.move(s, u, 5, 9); assert.equal(u.ap, ap - 1); },
      'ranger:hound'() { const { s, u, v } = set('ranger:hound'), d = s.units.find((q) => q.pet); put(u, 5, 9); put(v, 5, 5); put(d, 0, 9); const a = R.odds(s, u, v).hit; put(d, 6, 5); assert.equal(R.odds(s, u, v).hit, Math.min(95, a + 10)); },
      'gunslinger:six'() { const { s, u, v } = set('gunslinger:six'); put(u, 5, 9); put(v, 5, 6); assert(R.odds(s, u, v).crit < 50); u.ammo = 1; assert.equal(R.odds(s, u, v).crit, 100); },
      'gunslinger:twin'() { const { s, u } = set('gunslinger:twin'); u.ammo = 0; R.reload(s, u); assert(u.ap === 7 && u.ammo === 5); },
      'gunslinger:sawnoff'() { const { s, u, v } = set('gunslinger:sawnoff'); put(u, 5, 5); put(v, 5, 4); v.hp = 1; R.attack(s, u, v); assert.equal(u.ammo, 3); },
      'gunslinger:duellist'() { const { s, u, v, w } = set('gunslinger:duellist'); put(u, 5, 11); put(v, 5, 6); const a = R.odds(s, u, v).hit; put(w, 7, 6); assert.equal(a - R.odds(s, u, v).hit, 15); },
      'marksman:rifle'() { const { s, u, v } = set('marksman:rifle'); put(u, 5, 10); put(v, 5, 1); const a = R.odds(s, u, v).hit; s.r = () => 0.99; R.attack(s, u, v); assert.equal(R.odds(s, u, v).hit, a + 20); u.ap = 6; s.r = () => 0.5; R.attack(s, u, v); assert.equal(R.odds(s, u, v).hit, a); },
      'marksman:pierce'() { const { s, u } = set('marksman:pierce', null, { '5,5': { o: 'wall' } }); put(u, 5, 9); u.dm = 0; R.breakIt(s, u, 5, 5); assert.equal(T(s, 5, 5).hp, 22 - 21); },
      'marksman:spotter'() { const { s, u, m, v } = set('marksman:spotter', null, { '5,3': { o: 'crate' } }); put(u, 5, 10); put(v, 5, 2); as(s, m, 'ranger:longbow'); put(m, 5, 8); const a = R.odds(s, m, v).hit; s.r = () => 0.1; R.attack(s, u, v); assert(v.mark && R.odds(s, m, v).hit === a + 20); R.attack(s, m, v); assert(!v.mark); },
      'marksman:carbine'() { const { s, u, v } = set('marksman:carbine'); put(u, 5, 9); put(v, 5, 6); u.weapon = 'carbine'; const a = R.odds(s, u, v); put(v, 5, 7); assert(R.odds(s, u, v).why.includes('close quarters') && !a.why.includes('close quarters')); },
      'sapper:scatter'() { const { s, u, v } = set('sapper:scatter', null, { '5,8': { o: 'crate', hp: 1 } }); put(u, 5, 9); put(v, 5, 7); R.breakIt(s, u, 5, 8); assert(v.hp === 196 && u.hp === 200); },
      'sapper:demo'() { const lost = (k) => { const { s, u } = set(k, null, { '5,8': { o: 'barrel' } }); u.armour = 0; put(u, 5, 9); R.smash(s, 5, 8, []); return 200 - u.hp; }; const a = lost('sapper:scatter'), b = lost('sapper:demo'); assert(b === Math.round(a / 2) || b === Math.floor(a / 2), a + ' ' + b); },
      'sapper:engineer'() { const { s, u } = set('sapper:engineer', null, { '5,8': { o: 'wall', hp: 3 } }); put(u, 5, 9); turn(s, u); assert.equal(T(s, 5, 8).hp, 8); },
      'sapper:flamer'() { const { s, u, v } = set('sapper:flamer'); put(u, 5, 9); put(v, 5, 6); v.burn = 2; turn(s, v); assert.equal(v.ap, v.apMax - 1); put(v, 5, 1); v.burn = 2; turn(s, v); assert.equal(v.ap, v.apMax); },
      'mage:fire'() { const { s, u, v } = set('mage:fire'); put(u, 5, 9); put(v, 5, 6); u.mp = 2; R.useSkill(s, u, 'flamewall', 5, 6); assert(v.burn && u.mp === 1); },
      'mage:frost'() { const { s, u, v } = set('vanguard:sword', 'mage:frost'); put(u, 5, 5); put(v, 5, 4); R.attack(s, u, v); assert(u.slow); },
      'mage:storm'() { const { s, u, v } = set('mage:storm'); put(u, 5, 9); put(v, 5, 6); const a = R.odds(s, u, v).hi; T(s, 5, 6).o = 'water'; assert.equal(R.odds(s, u, v).hi, a + 1); },
      'mage:earth'() { const { s, u } = set('mage:earth', null, { '5,8': { h: 2 } }); put(u, 5, 9); assert.equal(R.stepCost(s, u, 5, 9, 5, 8), 1); },
      'cleric:mace'() { const { s, u, v, w } = set('vanguard:spear', 'cleric:mace'); put(u, 5, 5); put(v, 5, 4); w.hp = 100; u.weapon = 'sword'; R.attack(s, u, v); assert.equal(w.hp, 102); },
      'cleric:life'() { const { s, u, v, w } = set('reaver:axe', 'cleric:life'); put(u, 5, 5); put(w, 5, 4); put(v, 6, 3); w.hp = 2; R.attack(s, u, w); assert(w.hp === 1 && v.saved); R.attack(s, u, w); assert.equal(w.hp, 0); },
      'cleric:zealot'() { const { s, u, m, v } = set('cleric:zealot'); put(u, 5, 5); put(v, 5, 4); const a = R.odds(s, u, v).hi; m.hp = 0; assert.equal(R.odds(s, u, v).hi, a + 1); },
      'cleric:exorcist'() { const { s, u, v, w } = set('vanguard:sword', 'cleric:exorcist'); put(u, 5, 5); put(v, 5, 3); put(w, 6, 3); R.useSkill(s, u, 'taunt', 5, 5); assert(v.taunt && !w.taunt); w.held = 1; turn(s, w); assert(!w.silenced); },
    };
    const all = Object.keys(R.LOADOUTS).flatMap((k) => R.LOADOUTS[k].map((l) => k + ':' + l.id)); assert.deepEqual(Object.keys(did).sort(), all.sort());
    const bad = []; for (const k of all) try { did[k](); } catch (e) { bad.push(k + ' ' + (e.stack.split('\n').slice(0, 1).join('') + ' ' + e.message).slice(0, 160)); } assert.equal(bad.join('\n'), '');
  },
  'a hand weapon loses a tile of reach for each level past the first'() {
    const at = (h, weapon, d) => { const s = scene({ '5,5': { h } }), u = put(who(s, 'vanguard'), 5, 5 + d), v = put(foe(s), 5, 5); u.weapon = weapon; u.ammo = 9; v.weapon = weapon; return [R.canHit(s, u, v), R.canHit(s, v, u)]; };
    for (const [h, w, d, ok] of [[0, 'sword', 1, 1], [1, 'sword', 1, 1], [2, 'sword', 1, 0], [3, 'sword', 1, 0], [1, 'spear', 2, 1], [2, 'spear', 2, 0], [2, 'spear', 1, 1], [3, 'spear', 1, 0]]) assert.deepEqual(at(h, w, d), [!!ok, !!ok], `${w} ${h} up, ${d} away`);
    const s = scene({ '5,4': { o: 'pit' } }), u = put(who(s, 'vanguard'), 5, 5), v = put(foe(s), 5, 4); u.weapon = 'sword'; assert(R.canHit(s, u, v), 'into a pit');
  },
  'bows reach 1, 3 and 5 tiles further from 1, 2 and 3 up'() {
    for (const [h, n] of [[0, 0], [1, 1], [2, 3], [3, 5]]) { const s = scene({ '5,12': { h } }), u = put(who(s, 'vanguard'), 5, 12), v = put(foe(s), 5, 0); u.weapon = 'shortbow'; v.y = 12 - 5 - n; assert(R.canHit(s, u, v), h + ' up'); v.y--; assert(!R.canHit(s, u, v), h + ' up, one too far'); }
  },
  'a forced fall leaves you winded, paid off over turns'() {
    const drop = (h, more = {}) => { const s = scene({ '5,5': { h }, '4,5': { h } }), u = put(who(s, 'vanguard'), 4, 5), v = put(foe(s), 5, 5); Object.assign(v, { hp: 99, max: 99, apMax: 5, ap: 0 }, more); R.equip(s, u, 'sword'); u.ap = 6; R.useSkill(s, u, 'shove', 5, 5); return { s, u, v }; };
    const turn = (s, u) => { s.turn = (s.order.indexOf(u.id) + s.order.length - 1) % s.order.length; R.nextTurn(s); };
    assert.equal(drop(0).v.down, 0); assert.equal(drop(1).v.down, 3); const { s, v } = drop(2); assert.equal(v.down, 6); assert.equal(R.unpack(R.pack(s)).units.find((q) => q.id === v.id).down, 6);
    turn(s, v); assert(v.down === 1 && v.ap === 0 && !R.move(s, v, v.x + 1, v.y).length); turn(s, v); assert(v.down === 0 && v.ap === 4);
    const own = drop(1, { ap: 5 }).v; assert(own.down === 0 && own.ap === 2, 'paid at once out of AP in hand');
    const q = scene({ '5,5': { h: 1 } }), w = put(who(q, 'vanguard'), 5, 5); w.ap = 6; R.move(q, w, 5, 6); assert.equal(w.down, 0, 'stepping down is free');
    const t = scene({ '5,5': { o: 'tower' } }), x = put(foe(t), 5, 5); x.ap = 0; R.smash(t, 5, 5, []); assert.equal(x.down, 6);
  },
  'AP left over turns into something'() {
    const end = (kind, kit, ap) => { const s = scene(), u = put(who(s, 'vanguard'), 5, 9), f = put(foe(s), 5, 5); u.kind = kind; R.equip(s, u, kit); s.round = 2; u.ap = ap; s.turn = s.order.indexOf(u.id); f.weapon = 'longbow'; const b = R.odds(s, f, u); R.nextTurn(s); assert.equal(u.ap, 0); const a = R.odds(s, f, u); s.turn = (s.order.indexOf(u.id) + s.order.length - 1) % s.order.length; return { s, u, f, b, a }; }, again = (o) => { R.nextTurn(o.s); return o.u; };
    let o = end('rogue', 'daggers', 6); assert.equal(o.b.hit - o.a.hit, 24); again(o); assert.equal(o.u.spare, 0);
    o = end('vanguard', 'spear', 2); assert.equal(o.b.hi - o.a.hi, 1); assert.equal(end('vanguard', 'spear', 1).u.spare, 1); o = end('marksman', 'rifle', 3); assert.equal(again(o).ap, 8); o = end('marksman', 'rifle', 0); assert.equal(again(o).ap, 6);
    o = end('mage', 'fire', 2); o.u.mp = 1; assert.equal(again(o).mp, 3); o = end('ranger', 'longbow', 3); again(o); o.u.still = false; const e = R.odds(o.s, o.u, o.f).hit; o.u.edge = 0; assert.equal(e - R.odds(o.s, o.u, o.f).hit, 15);
  },
  'a pillar topples away from the blast'() { const s = scene({ '5,4': { o: 'pillar' } }), v = put(foe(s), 5, 2); R.smash(s, 5, 4, [], { x: 5, y: 5 }); assert(T(s, 5, 3).o === 'rubble' && T(s, 5, 2).o === 'rubble' && v.hp === 191); },
  'supplies and ballista'() { const s = scene({ '5,4': { o: 'cache' }, '7,9': { o: 'ballista' } }), u = put(who(s, 'marksman'), 5, 5); u.hp = 100; u.ammo = 0; u.cds = { steady: 3 }; R.move(s, u, 5, 4); assert(u.hp === 112 && u.ammo === 3 && !u.cds.steady && !T(s, 5, 4).o); put(u, 7, 9); u.ap = 6; const v = put(foe(s), 7, 0); assert(R.canGun(s, u, v)); assert(R.fireGun(s, u, v).length && u.weapon === 'rifle' && u.ap === 2); },
  'scenery can be broken by hand'() { const s = scene({ '5,4': { o: 'crate' } }), u = put(who(s, 'vanguard'), 5, 5); for (let i = 0; i < 6 && T(s, 5, 4).o; i++) { u.ap = 6; R.breakIt(s, u, 5, 4); } assert.equal(T(s, 5, 4).o, null); },
  'your formation is kept, enemies stay in their rows, maps vary in size'() {
    const form = { vanguard: [2, 0], ranger: [0, 1], mage: [1, 2], marksman: [2, 2] }, areas = [], starts = new Set();
    for (let i = 0; i < 400; i++) { const s = R.newFight(i, Object.keys(form), 1 + i % 5, form); areas.push(s.W * s.D); starts.add(s.start.x); for (const k in form) { const u = who(s, k); assert(u.x === s.start.x + form[k][0] && u.y === s.D - 3 + form[k][1]); } for (const f of R.alive(s, 'foe')) assert(f.y < s.rows && R.walkable(T(s, f.x, f.y)) && !R.bad(T(s, f.x, f.y))); assert(s.bonus >= 0 && (s.D > 20) === (s.bonus >= 5)); }
    assert(Math.min(...areas) <= 143 && Math.max(...areas) >= 360 && starts.size > 6);
  },
  'soldiers form ranks and wolves split'() {
    let ranks = 0, rn = 0, split = 0, wn = 0; for (let i = 0; i < 600; i++) { const s = R.newFight(i, ['vanguard', 'ranger', 'mage', 'marksman'], 2), F = R.alive(s, 'foe'), y = (q) => q.reduce((a, u) => a + u.y, 0) / q.length; if (s.style === 'ranks') { rn++; const m = F.filter((u) => !R.WEAPONS[u.weapon].shot), a = F.filter((u) => R.WEAPONS[u.weapon].shot); if (y(m) > y(a)) ranks++; } if (s.style === 'flank') { const w = F.filter((u) => u.kind === 'wolf'); if (w.length > 1) { wn++; if (Math.max(...w.map((u) => u.x)) - Math.min(...w.map((u) => u.x)) > s.W * 0.55) split++; } } }
    assert(ranks / rn > 0.85, `ranks ${ranks}/${rn}`); assert(split / wn > 0.85, `split ${split}/${wn}`);
  },
};
let bad = 0; for (const [n, f] of Object.entries(tests)) { try { f(); console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + e.stack.split('\n').slice(0, 6).join('\n     ')); } }
process.exit(bad ? 1 : 0);
