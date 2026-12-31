// Whole-squad turns: how much is going first worth? And does a packed board come back the same and play on the same?
import assert from 'node:assert';
import * as R from '../src/rules.js';
const N = +process.argv[2] || 600, K = Object.keys(R.CLASSES); let first = 0, turns = 0, big = 0, left = 0;
for (let i = 0; i < N; i++) {
  const r = R.rng(i * 31 + 7), side = () => { const squad = K.map((k) => [r(), k]).sort((a, b) => a[0] - b[0]).slice(0, 4).map((q) => q[1]); return { squad, form: R.defaultForm(squad), kits: Object.fromEntries(squad.map((k) => [k, R.loadoutsOf(k)[Math.floor(r() * R.loadoutsOf(k).length)].id])) }; };
  const A = side(), B = side(); let s = R.newMatch(i + 1, A, B); s = R.unpack(R.pack(s)); R.openMatch(s, { hero: A.kits, foe: B.kits });
  while (!s.over && s.turns < 160) {
    if (i % 5 === 0) { const t = R.pack(s), c = R.unpack(t); assert.equal(R.pack(c), t); big = Math.max(big, t.length); if (s.turns % 3 === 0) s = c; }
    for (const u of s.units.filter((q) => q.side === s.side && q.hp > 0).sort((a, b) => b.init - a.init)) for (let k = 0; k < 25 && !s.over && u.hp > 0; k++) if (!R.aiStep(s, u).length) break;
    if (!s.over) R.act(s, { k: 'end' });
  }
  if (!s.over) left++; else if ((s.over === 'win') === (s.first === 'hero')) first++; turns += s.turns;
}
console.log(`${N} matches: whoever goes first wins ${(first / (N - left) * 100).toFixed(0)}%, ${(turns / N / 2).toFixed(1)} turns each, unfinished ${left}, biggest board ${big} bytes`);
