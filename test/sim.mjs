// Plays many fights computer against computer: nothing may hang, and the odds should be worth playing.
import * as R from '../src/rules.js';
const all = Object.keys(R.CLASSES);
const tally = {}, bosses = {}; let mine = null;
for (const depth of [1, 2, 3, 5, 8]) {
  let wins = 0, rounds = 0, stuck = 0; const N = 300;
  for (let i = 0; i < N; i++) {
    const r = R.rng(i * 77 + depth), party = all.slice().sort(() => r() - 0.5).slice(0, 4);
    const s = R.newFight(i + depth * 1000, party, depth); const v = s.units.find((u) => u.kind === 'vanguard'); if (v) { const L = R.LOADOUTS.vanguard[i % 3]; R.equip(s, v, L.id); tally[L.id] ||= [0, 0]; tally[L.id][1]++; mine = L.id; } else mine = null; for (const f of R.alive(s, 'foe')) if (f.boss) { bosses[f.title] ||= [0, 0]; bosses[f.title][1]++; }
    let turns = 0;
    while (!s.over && turns++ < 600) {
      const u = R.nextTurn(s); if (!u) break;
      for (let k = 0; k < 20 && R.aiStep(s, u).length; k++);
      if (u.ap < 0) throw new Error('negative AP');
      const seen = new Set();
      for (const m of R.alive(s)) { const k = R.key(m.x, m.y); if (seen.has(k)) throw new Error('two on a tile, seed ' + s.seed); seen.add(k); }
    }
    if (!s.over) stuck++; else if (s.over === 'win') { wins++; if (mine) tally[mine][0]++; } else for (const f of s.units) if (f.boss) bosses[f.title][0]++;
    rounds += s.round;
  }
  console.log(`fight ${depth}: party wins ${Math.round(wins / N * 100)}%, ${(rounds / N).toFixed(1)} rounds, unfinished ${stuck}`);
}

const pc = (o) => Object.entries(o).map(([k, [a, b]]) => `${k} ${Math.round(a / b * 100)}%`).join(', ');
console.log('party wins by Vanguard loadout:', pc(tally)); console.log('fights each boss wins:', pc(bosses));
