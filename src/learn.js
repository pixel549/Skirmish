// The lessons and the practice yard. Only words and board layouts live here; main.js runs them on the real rules.
import * as R from './rules.js';

const rock = { o: 'rock' };
export const LESSONS = [
  { id: 'ap', name: 'Moving and action points', blurb: 'What one turn buys you.',
    tip: 'Every step and swing costs AP (the dots). Tap a blue tile, then <b>Move</b>: solid blue leaves enough to shoot, striped doesn\u2019t. Try going too far, then <b>Rewind</b>.',
    done: 'Shot fired. Rewind and see how far you could have walked and still shot.', goal: (S) => S.units.some((u) => u.side === 'foe' && u.hp < u.max),
    build: () => R.stage([{ kind: 'ranger', kit: 'longbow', x: 0, y: 5 }], [{ q: 'bandit', x: 0, y: -6 }]) },
  { id: 'cover', name: 'Cover and high ground', blurb: 'Where you stand changes your odds.',
    tip: 'Tap the bandit to see your chance to hit: the boulder is covering him. Now try shooting from the side, or from the raised ground. <b>Rewind</b> to compare.',
    done: 'Compare the chance to hit from each spot: Rewind and try another.', goal: (S) => S.units.some((u) => u.side === 'foe' && u.hp < u.max),
    build: () => R.stage([{ kind: 'ranger', kit: 'longbow', x: 0, y: 3 }], [{ q: 'bandit', x: 0, y: -3 }], [[0, -2, rock], [-3, 2, { h: 1 }], [-2, 2, { h: 1 }], [-3, 3, { h: 1 }], [-2, 3, { h: 1 }]]) },
  { id: 'order', name: 'Order matters', blurb: 'Same two moves, different result.',
    tip: 'The boulder covers him from your Ranger. Try it one way: Ranger shoots, then Vanguard shoves. <b>Rewind</b> and swap: shove him out of cover first, then shoot. Tap your people to switch.',
    done: 'Check the two tries below. Whoever sets up goes first; whoever cashes in goes second.', goal: (S) => S.units.some((u) => u.side === 'foe' && u.hp < u.max),
    build: () => R.stage([{ kind: 'ranger', kit: 'longbow', x: 0, y: 4 }, { kind: 'vanguard', kit: 'sword', x: -1, y: -2 }], [{ q: 'bandit', x: 0, y: -2, hp: 40 }], [[0, -1, rock]]) },
];

// every kit of one class side by side, with some things to hit and hide behind
export function yard(kind) {
  const kits = R.loadoutsOf(kind), S = R.stage(kits.map((k, i) => ({ kind, kit: k.id, x: i * 2 - (kits.length - 1), y: 3 })),
    [{ q: 'bandit', x: -3, y: -1, hp: 60 }, { q: 'bandit', x: 0, y: -1, hp: 60 }, { q: 'bandit', x: 1, y: -1, hp: 60 }, { q: 'skeleton', x: 3, y: -3, hp: 60 }],
    [[-2, 0, rock], [2, 0, { o: 'crate' }], [-1, -2, { o: 'barrel' }], [3, 1, { g: true }], [4, 1, { g: true }], [-4, 1, { h: 1 }], [-4, 2, { h: 1 }]]);
  S.units.filter((u) => u.side === 'hero' && !u.pet).forEach((u, i) => { u.name = kits[i].name; });
  return S;
}
