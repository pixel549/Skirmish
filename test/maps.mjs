// Prints a few maps as text, and checks a few thousand for how full they are.
import * as R from '../src/rules.js';
const CH = { crate: 'c', rock: 'o', wall: '#', tower: 'T', barrel: '*', tree: 'Y', pillar: 'I', stump: 'u', rubble: ',', water: '~', pit: 'V', spikes: '^', oil: '%', cache: '$', ballista: 'B' };
const party = ['vanguard', 'ranger', 'gunslinger', 'mage'];
for (const seed of (process.argv[2] || '1,2,3,4').split(',')) {
  const s = R.newFight(+seed, party, 2); console.log(`\n#${seed} ${s.band} (${s.style}) ${s.biome}/${s.theme} ${s.W}x${s.D} bonus ${s.bonus}`);
  for (let y = 0; y < s.D; y++) { let l = ''; for (let x = 0; x < s.W; x++) { const u = R.unitAt(s, x, y), t = R.tileAt(s, x, y); l += (u ? (u.side === 'hero' ? '@' : R.WEAPONS[u.weapon].shot ? 'a' : 'M') : CH[t.o] || (t.g ? '"' : t.h ? String(t.h) : '.')) + ' '; } console.log(l); }
}
const sum = {}, hi = {}, themes = {}; const N = 2000;
for (let i = 0; i < N; i++) { const s = R.newFight(i, party, 1 + i % 6), c = R.census(s); themes[s.theme] = (themes[s.theme] || 0) + 1; for (const k in c) { sum[k] = (sum[k] || 0) + c[k]; (hi[k] ||= []).push(c[k]); } }
for (const k in sum) { const a = hi[k].sort((p, q) => p - q); console.log(k, 'avg', (sum[k] / N * 100).toFixed(1) + '%', 'low', (a[N * 0.05 | 0] * 100).toFixed(0), 'high', (a[N * 0.95 | 0] * 100).toFixed(0)); }
console.log(themes);
