// Is a watchtower worth fighting over, or does it win the match? Computer on both sides, a tower near the middle of every map.
// node test/height.mjs [matches] [rules file] [tune=json] [hp=20]
// add `perch` for the fair version: identical squads, but one side starts with a shooter already up a tower near their end
import { pathToFileURL } from 'node:url'; import { resolve } from 'node:path';
const N = +process.argv[2] || 600, R = await import(pathToFileURL(resolve(process.argv[3] || 'src/rules.js'))), K = Object.keys(R.CLASSES);
const tune = process.argv.find((a) => a.startsWith('tune=')); if (tune) Object.assign(R.TUNE, JSON.parse(tune.slice(5)));
let held = 0, won = 0, mm = [0, 0], winded = 0, rounds = 0, fell = 0, left = 0, hp = 0; const kit = {}, perch = process.argv.includes('perch'), flat = process.argv.includes('flat'), HP = process.argv.find((a) => a.startsWith('hp=')); if (HP) R.OBJ.tower.hp = +HP.slice(3); let ahead = 0;
for (let i = 0; i < N; i++) {
  const r = R.rng(i * 31 + 7), side = () => { const squad = K.map((k) => [r(), k]).sort((a, b) => a[0] - b[0]).slice(0, 4).map((q) => q[1]); return { squad, form: R.defaultForm(squad), kits: Object.fromEntries(squad.map((k) => [k, R.loadoutsOf(k)[Math.floor(r() * R.loadoutsOf(k).length)].id])) }; };
  const A = side(); if (perch) { A.squad[0] = ['marksman', 'ranger', 'gunslinger'][i % 3]; A.squad = [...new Set([...A.squad, ...K])].slice(0, 4); A.form = R.defaultForm(A.squad); for (const k of A.squad) A.kits[k] ||= R.loadoutsOf(k)[0].id; } const B = perch ? A : side(), s = R.newMatch(i + 1, A, B), X = s.W >> 1, Y = perch ? (i & 1 ? 5 : s.D - 6) : s.D >> 1; for (const [x, y] of [[X, Y]]) Object.assign(R.tileAt(s, x, y), { o: 'tower', h: 0, g: false }); delete R.tileAt(s, X, Y).hp;
  R.openMatch(s, { hero: A.kits, foe: B.kits }); const top = i & 1 ? 'foe' : 'hero'; if (perch && !flat) { const u = s.units.find((q) => q.side === top && q.kind === A.squad[0]), at = R.unitAt(s, X, Y); if (!at) { u.x = X; u.y = Y; } } const on = { hero: 0, foe: 0 }; let up = true;
  while (!s.over && s.turns < 260) {
    for (const u of R.slotUnits(s, s.slot).filter((q) => q.hp > 0).sort((a, b) => b.init - a.init)) for (let k = 0; k < 25 && !s.over && u.hp > 0; k++) { const ev = R.aiStep(s, u); if (!ev.length) break; winded += ev.filter((e) => e.text === 'Winded!').length; }
    for (const u of R.alive(s)) if (R.tileAt(s, u.x, u.y).o === 'tower') { on[u.side]++; if (u.kind === 'marksman') mm[1]++; }
    if (up && R.tileAt(s, X, Y).o !== 'tower') { up = false; fell++; }
    if (!s.over) R.act(s, { k: 'end' });
  }
  rounds += s.round; if (!s.over) { left++; continue; } const w = s.over === 'win' ? 'hero' : 'foe'; if (w === top) ahead++; if (on.hero !== on.foe) { held++; if ((on.hero > on.foe) === (w === 'hero')) won++; }
  for (const [q, n] of [[A, 'hero'], [B, 'foe']]) for (const k of q.squad) for (const id of [k, k + ':' + q.kits[k]]) { const z = kit[id] ||= [0, 0]; z[1]++; if (w === n) z[0]++; }
}
console.log(`${N} matches, ${(rounds / N).toFixed(1)} rounds, unfinished ${left}. One side held the towers longer in ${held}: they won ${(won / held * 100).toFixed(1)}%. Middle tower destroyed in ${(fell / N * 100).toFixed(0)}%. Winded ${(winded / N).toFixed(2)} a match.`);
if (perch) console.log(`The side with someone up the tower won ${(ahead / (N - left) * 100).toFixed(1)}%.`);
else console.log(K.map((k) => `${k} ${(kit[k][0] / kit[k][1] * 100).toFixed(0)}`).join(', ')); if (process.argv.includes('kits')) console.log(Object.entries(kit).filter(([k]) => k.includes(':')).map(([k, [a, b]]) => `${k} ${(a / b * 100).toFixed(0)}`).join(', '));
