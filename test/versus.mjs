// Online turn order: is going first worth anything, does a way of dealing out numbers win more, and does a packed board play on the same?
import assert from 'node:assert';
import * as R from '../src/rules.js';
const N = +process.argv[2] || 600, K = Object.keys(R.CLASSES), only = Object.keys({ any: 1, middle: 1, low: 1, high: 1, bunch: 1 }).find((k) => process.argv.includes(k)), SEED = +(process.argv.find((a) => a.startsWith('seed=')) || 'seed=0').slice(5); let first = 0, turns = 0, rounds = 0, big = 0, left = 0, same = 0, late = 0; const kit = {};
// ways to use five sorted numbers: which to bin, then the rest go to the squad quickest first
const C = (l) => l.map((_, i) => l.filter((_, j) => j !== i));
const PLANS = { any: (l, r) => C(l)[Math.floor(r() * 5)], middle: (l) => C(l)[2], low: (l) => l.slice(0, 4), high: (l) => l.slice(1), bunch: (l) => C(l).sort((a, b) => a[3] - a[0] - b[3] + b[0])[0] }, won = {}, shapes = {};
for (let i = 0; i < N; i++) {
  const r = R.rng((i + SEED) * 31 + 7), side = () => { const squad = K.map((k) => [r(), k]).sort((a, b) => a[0] - b[0]).slice(0, 4).map((q) => q[1]); return { squad, form: R.defaultForm(squad), kits: Object.fromEntries(squad.map((k) => [k, R.loadoutsOf(k)[Math.floor(r() * R.loadoutsOf(k).length)].id])), plan: only || Object.keys(PLANS)[Math.floor(r() * 5)] }; };
  const A = side(), B = side(); let s = R.newMatch(i + 1 + SEED, A, B); s = R.unpack(R.pack(s));
  for (const [q, name] of [[A, 'hero'], [B, 'foe']]) { const l = PLANS[q.plan](R.rolls(s, name), r), who = q.squad.map((k) => [r(), k]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); q.kits.n = Object.fromEntries(who.map((k, j) => [k, l[j]])); }
  R.openMatch(s, { hero: A.kits, foe: B.kits }); for (const [q, name] of [[A, 'hero'], [B, 'foe']]) for (const u of s.units.filter((x) => x.side === name && !x.pet)) assert.equal(u.num, q.kits.n[u.kind]);
  const shape = [0, 1, 2, 3].map((q) => R.slotUnits(s, q).filter((u) => !u.pet).length); assert(shape[0] > 0 && s.slot === 0 && s.side === s.first); shapes[shape.join('/')] = (shapes[shape.join('/')] || 0) + 1;
  while (!s.over && s.turns < 260) {
    if (i % 5 === 0) { const t = R.pack(s), c = R.unpack(t); assert.equal(R.pack(c), t); big = Math.max(big, t.length); if (s.turns % 3 === 0) s = c; }
    const slot = s.slot, round = s.round, was = s.side;
    for (const u of R.slotUnits(s, slot).filter((q) => q.hp > 0).sort((a, b) => b.init - a.init)) for (let k = 0; k < 25 && !s.over && u.hp > 0; k++) if (!R.aiStep(s, u).length) break;
    if (!s.over) { R.act(s, { k: 'end' }); assert(s.over || (R.slotUnits(s, s.slot).some((u) => u.hp > 0) && (s.slot !== slot || s.round !== round)), 'stuck'); if (s.side === was) same++; }
  }
  rounds += s.round; if (!s.over) { left++; continue; } const w = s.over === 'win' ? 'hero' : 'foe'; if (w === s.first) first++; turns += s.turns; for (const [q, name] of [[A, 'hero'], [B, 'foe']]) { const o = won[q.plan] ||= [0, 0]; o[1]++; if (w === name) o[0]++; for (const k of q.squad) for (const id of [k, k + ':' + q.kits[k]]) { const z = kit[id] ||= [0, 0]; z[1]++; if (w === name) z[0]++; } }
}
console.log(`${N} matches: whoever goes first wins ${(first / (N - left) * 100).toFixed(1)}% (give or take ${(98 / Math.sqrt(N)).toFixed(1)}), ${(rounds / N).toFixed(1)} rounds, ${(turns / N).toFixed(1)} handovers, ${(same / N).toFixed(1)} double turns, unfinished ${left}, biggest board ${big} bytes`);
console.log(Object.entries(won).map(([k, [a, b]]) => `${k} ${(a / b * 100).toFixed(0)}% of ${b}`).join(', ')); console.log(Object.entries(shapes).sort((a, b) => b[1] - a[1]).slice(0, 8).map((q) => q.join(' x')).join(', '));
if (process.argv.includes('kits')) console.log('KITS ' + JSON.stringify(kit));
