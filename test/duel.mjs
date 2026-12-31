// Random squads against random squads, computer both sides. `node test/duel.mjs [fights]`
// Win rate of every class and kit, on flat empty boards and on real maps, with the margin of error.
import * as R from '../src/rules.js';
const SEED = +(process.argv.find((a) => a.startsWith('seed=')) || 'seed=0').slice(5);
const N = +process.argv[2] || 1500, K = Object.keys(R.CLASSES), only = process.argv[3];
const all = {}, moves = {};
function fight(seed, opt) {
  const r = R.rng(seed * 7919 + 13), squad = () => K.slice().map((k) => [r(), k]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(([, kind]) => ({ kind, id: R.loadoutsOf(kind)[Math.floor(r() * R.loadoutsOf(kind).length)].id }));
  const A = squad(), B = squad(), s = R.newDuel(seed, A, B, opt); let t = 0;
  while (!s.over && t++ < 500) { const u = R.nextTurn(s); if (!u) break; for (let k = 0; k < 20; k++) { const cd = { ...u.cds }, ev = R.aiStep(s, u); if (!ev.length) break; const say = ev.find((e) => e.t === 'say' && e.id === u.id); if (say) moves[say.text] = (moves[say.text] || 0) + 1; } if (u.ap < 0) throw new Error('AP'); const seen = new Set(); for (const q of R.alive(s)) { const k = R.key(q.x, q.y); if (seen.has(k)) throw new Error(`two on a tile, seed ${seed}`); seen.add(k); } }
  return { A, B, s };
}
for (const [name, opt] of [['flat', { flat: true, size: 1 }], ['varied', {}]]) {
  const T = {}; let first = 0, draws = 0, rounds = 0; const add = (k, w) => { (T[k] ||= [0, 0])[1]++; T[k][0] += w; };
  for (let i = 0; i < N; i++) { const { A, B, s } = fight(i + 1 + SEED, opt), w = s.over === 'win' ? 1 : s.over === 'loss' ? 0 : 0.5; if (w === 0.5) draws++; rounds += s.round; first += w; for (const q of A) { add(q.kind, w); add(q.kind + ':' + q.id, w); } for (const q of B) { add(q.kind, 1 - w); add(q.kind + ':' + q.id, 1 - w); } }
  all[name] = T; console.log(`${name}: ${N} fights, side A ${(first / N * 100).toFixed(0)}%, ${(rounds / N).toFixed(1)} rounds, unfinished ${draws}`);
}
const pc = (t, k) => (t[k][0] / t[k][1] * 100).toFixed(0).padStart(4);
console.log('                      flat varied   n');
for (const k of K) { console.log(k.toUpperCase().padEnd(22) + pc(all.flat, k) + pc(all.varied, k).padStart(7)); for (const l of R.loadoutsOf(k)) { const q = k + ':' + l.id; console.log('  ' + l.name.padEnd(20) + pc(all.flat, q) + pc(all.varied, q).padStart(7) + String(all.varied[q][1]).padStart(6)); } }
if (process.argv.includes('moves')) console.log(Object.entries(moves).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '));
