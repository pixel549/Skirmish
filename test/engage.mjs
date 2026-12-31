// Every Attack the buttons offer must actually happen, within the AP it quoted.
import * as R from '../src/rules.js';
let offered = 0; const all = Object.keys(R.CLASSES);
for (let i = 0; i < 1500; i++) {
  const s = R.newFight(i, all.slice(i % 5, i % 5 + 4), 1 + (i % 6));
  for (let t = 0; t < 200 && !s.over; t++) {
    const u = R.nextTurn(s); if (!u) break;
    if (u.side === 'hero') {
      const c = R.alive(s, 'foe').map((v) => [v, R.plan(s, u, v)]).find(([, p]) => !p.why);
      if (c) {
        const ap = u.ap, ev = R.engage(s, u, c[0]); offered++;
        if (ap - u.ap > c[1].cost) throw new Error('cost over quote, fight ' + i);
        if (u.hp > 0 && !s.over && !ev.some((e) => e.t === 'attack' && e.id === u.id)) throw new Error('no attack, fight ' + i);
      }
    }
    for (let k = 0; k < 20 && R.aiStep(s, u).length; k++);
  }
}
console.log('attacks offered and carried out:', offered);
