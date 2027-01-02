// The lessons, the target range and the practice yard: words, board layouts and what counts as done.
// main.js runs them on the real rules, and every figure the coach says is worked out from those rules, never typed in.
import * as R from './rules.js';

const rock = { o: 'rock' }, grass = { g: true }, tree = { o: 'tree' }, tower = { o: 'tower' };
const box = (x0, y0, x1, y1, q) => { const l = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) l.push([x, y, q]); return l; };
const me = (S) => S.units[0], foe = (S, n = 0) => S.units.filter((u) => u.side === 'foe')[n], here = (S, u) => R.tileAt(S, u.x, u.y), up = (S, u) => R.stand(here(S, u));
const s_ = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const fires = (S) => S.map.filter((t) => t.fire > 0).length, burnt = (S) => S.map.filter((t) => t.ash).length;
// chance for u to hit v from where it stands, or null if it can't
const aim = (S, u, v) => (u.hp > 0 && v.hp > 0 && R.canHit(S, u, v) ? R.odds(S, u, v).hit : null);
const pct = (n) => (n == null ? 'can\u2019t hit you' : `${n}%`);
// the same spot on bare ground: what the numbers would be without whatever is helping or hurting
const bare = (S, u, v, at = {}) => { const c = R.clone(S); c.map.forEach((t) => Object.assign(t, { o: null, g: false, h: 0, smoke: 0 })); const a = c.units.find((q) => q.id === u.id), b = c.units.find((q) => q.id === v.id); return R.odds(c, { ...a, ...at }, b, { nocover: true }); };

// ---------- the running commentary ----------
// What one action did, in plain words. B is the board before it, S after; hits come from lessonRound.
export function tell(B, S, op, hits = []) {
  const winded = S.units.filter((q) => q.hp > 0 && q.down && !(R.byId(B, q.id)?.down >= q.down)), spare = op.k === 'end' ? S.units.filter((q) => q.side === 'hero') : [];
  const out = spare.map((q) => [q, R.spareTip(R.byId(B, q.id) || q)]).filter(([, t]) => t).slice(0, 1).map(([q, t]) => `${q.name} ended with AP to spare: <b>${t}</b>.`), u = R.byId(S, op.u), b = R.byId(B, op.u), live = R.alive(S, 'foe').filter((f) => f.apMax);
  const lost = S.units.filter((q) => q.side === 'foe' && R.byId(B, q.id) && q.hp < R.byId(B, q.id).hp).map((q) => [q, R.byId(B, q.id).hp - q.hp]);
  if (op.k === 'end') {
    if (hits.length > 2) out.push(`${hits.length} attacks landed for ${hits.slice(0, -1).map((h) => h.n).join(', ')} and ${hits[hits.length - 1].n}: <b>${hits.reduce((n, h) => n + h.n, 0)} damage</b>.`);
    else for (const h of hits) { const f = R.byId(S, h.by), v = R.byId(S, h.to); out.push(`The ${f.kind === 'turret' ? 'turret' : 'enemy ' + f.name} attacked your ${v.name} at <b>${h.chance}%</b>${h.why.length ? ` (${h.why.join(', ')})` : ''}: ${h.n ? `<b>${h.n} damage</b>` : '<b>missed</b>'}.`); }
    if (!hits.length && live.length) out.push('Nobody over there could reach you.');
    const a = fires(B), z = fires(S); if (a || z) out.push(`Burning tiles: ${a} \u2192 <b>${z}</b>.`);
    for (const [q, n] of lost) if (b && R.byId(B, q.id).burn) out.push(`${q.name} burned for ${n}.`);
    out.push('New turn: your AP is back.');
  } else if (op.k === 'move' || (b && u && (b.x !== u.x || b.y !== u.y) && op.k !== 'skill')) {
    const t = here(S, u), o = R.obj(t), gap = up(S, u) - up(B, b);
    if (op.k === 'move') out.push(`${u.name} moved for <b>${b.ap - u.ap} AP</b>${u.ap ? `, ${u.ap} left` : ', none left'}.`);
    if (o && o.slow) out.push(`${o.name}: it costs <b>${o.slow} extra AP</b> to step onto.`);
    if (gap > 0) out.push(`You\u2019re <b>${s_(up(S, u), 'level')}</b> up.`); else if (gap < 0) out.push(`You came down ${s_(-gap, 'level')}.`);
    for (const f of live) { const w = R.WEAPONS[f.weapon]; if (!w.shot) continue; const a = aim(B, R.byId(B, f.id), b), z = aim(S, f, u); if (a !== z) out.push(`The ${f.name.toLowerCase()}\u2019s chance to hit you: ${pct(a)} \u2192 <b>${pct(z)}</b>.`); }
  }
  if (op.k === 'engage' || op.k === 'gun') {
    const v = R.byId(S, op.v), was = R.byId(B, op.v), p = op.k === 'engage' ? R.plan(B, b, was, op.aim) : {}, o = R.odds(B, op.k === 'gun' ? R.gunner(b) : b, was, { aim: op.aim }, p.node || b), n = was.hp - v.hp;
    out.push(`${u.name} attacked ${v.name} at <b>${o.hit}%</b>${o.why.length ? ` (${o.why.join(', ')})` : ''}: ${n ? `<b>${n} damage</b>` : '<b>missed</b>'}.`);
  } else if (op.k === 'skill') {
    const hit = lost.map(([q, n]) => `${q.name} ${n}`), moved = S.units.filter((q) => q.id !== op.u && R.byId(B, q.id) && (R.byId(B, q.id).x !== q.x || R.byId(B, q.id).y !== q.y)).length, f = fires(S) - fires(B);
    out.push(`<b>${R.SKILLS[op.id].name}</b>${hit.length ? `: ${hit.slice(0, 4).join(', ')} damage` : ''}${moved ? `${hit.length ? ', and' : ':'} moved ${moved}` : ''}${f > 0 ? `${hit.length || moved ? ', and' : ':'} set ${s_(f, 'tile')} alight` : ''}.`);
  } else if (op.k === 'stance') out.push(`<b>${R.STANCES[u.stance].name}:</b> ${R.STANCES[u.stance].tip}`);
  else if (op.k === 'break') { const t = R.tileAt(S, op.x, op.y), a = R.tileAt(B, op.x, op.y); out.push(t.o === a.o ? `${R.obj(a).name}: ${t.hp}/${R.obj(a).hp} HP left.` : `The ${R.obj(a).name.toLowerCase()} is gone.`); }
  else if (op.k === 'douse') out.push('Out you go. That cost 2 AP.');
  else if (op.k === 'reload') out.push('Loaded.');
  for (const q of winded) out.push(`${q.name} is <b>winded</b>: ${q.down} AP to get up.`);
  return out;
}

// ---------- the surrounded drill ----------
const crowd = (kit) => R.stage([{ kind: 'vanguard', kit, x: 0, y: 0 }], [[0, -1], [1, 0], [0, 1], [-1, 0], [2, -2]].map(([x, y]) => ({ q: 'bandit', x, y, live: true })), [[-2, 1, { o: 'wall' }], [-2, 2, { o: 'wall' }], [-1, 2, { o: 'wall' }], [2, 1, rock]], 3);
const sumOf = (hits) => hits.reduce((n, h) => n + h.n, 0);
const IDLE = (() => { const o = {}; for (const l of R.loadoutsOf('vanguard')) o[l.id] = sumOf(R.lessonRound(crowd(l.id), true).hits); return o; })();
const verdict = (S, c) => { const got = sumOf(c.hits), all = IDLE[me(S).loadout]; return `You avoided <b>${Math.max(0, all - got)} of ${all}</b> damage (standing still costs ${all}). ${got >= all ? 'That didn\u2019t help.' : got > all / 2 ? 'Not bad.' : 'Great stuff.'}`; };

// ---------- the course ----------
// A chapter is a list of steps. In a step: build() lays the board (left out: carry on with the one that's there); enter(S) changes it
// and returns events to play; say is the coach's line; want(S, c) is when it's done and good what he says then. miss: if a turn goes by
// without it. c is { op, B, hits, ends } for the action just taken. Words can be functions of (S, c).
export const LESSONS = [
  { id: 'basics', name: 'Moving and attacking', blurb: 'What one turn buys you.', steps: [
    { build: () => R.stage([{ kind: 'ranger', kit: 'longbow', x: 0, y: 5 }], [{ q: 'bandit', x: 0, y: -5 }]),
      say: (S) => `This is your Ranger, with <b>${me(S).apMax} AP</b> a turn, shown as red dots, and a step on flat ground costs 1. Tap a blue tile, then press <b>Move</b>.`,
      want: (S, c) => c.op.k === 'move',
      good: (S) => { const n = R.attackCost(me(S)), a = me(S).ap; return a >= n ? `Good. An attack costs ${n}, so you can still shoot. That\u2019s what solid blue tiles mean.` : `An attack costs ${n}, so you can\u2019t shoot now. Striped tiles warn you about that. <b>Rewind</b> and try a solid one, or carry on.`; } },
    { say: (S) => `Now shoot the target. Tap him, then <b>Attack</b>. The number over his head is your chance to hit.${me(S).ap < R.attackCost(me(S)) ? ' You\u2019re short on AP, so press <b>End turn</b> first.' : ''}`,
      want: (S, c) => c.op.k === 'engage',
      good: 'Bows lose 4% for every tile past the third, so closer is usually better. Just not right next to him.' },
    { say: 'When you\u2019ve nothing left to do, press <b>End turn</b>. Up to 3 unused AP turn into a small bonus, different for each class. The button tells you what you\u2019d get.', want: (S, c) => c.op.k === 'end', good: 'That\u2019s a turn: move, attack, end. Nothing on this range hits back. That changes now.' } ] },

  { id: 'cover', name: 'Taking cover', blurb: 'Boulders, rubble, grass and trees, with a turret shooting at you.', steps: [
    { build: () => R.stage([{ kind: 'ranger', kit: 'longbow', x: -1, y: 4 }], [{ q: 'turret', x: 0, y: -1, live: true, hp: 60 }], [[1, 2, rock]], 5),
      say: (S) => `That turret is live. Out in the open it has a <b>${pct(aim(S, foe(S), me(S)))}</b> chance to hit you. Get right behind the boulder.`,
      want: (S) => R.cover(S, foe(S), me(S)) > 0 && R.reach(foe(S), me(S)) <= 6.5,
      good: (S) => `Good work. Behind the boulder, attacks from the other side get <b>\u2212${R.COVER[1]}%</b> to hit. Be careful: it only covers that side, and it can be destroyed.` },
    { say: 'Press <b>End turn</b> and let it shoot.', want: (S, c) => c.op.k === 'end', good: 'You can <b>Rewind</b>, step out of cover and compare. The dice stay the same, so only your choice changes.' },
    { enter: (S) => { const ev = [], i = S.map.findIndex((t) => t.o === 'rock'); if (i >= 0) R.smash(S, i % S.W, Math.floor(i / S.W), ev); return ev; },
      say: (S) => `The boulder is destroyed and there\u2019s rubble on the ground. Rubble is no cover: the turret ${aim(S, foe(S), me(S)) == null ? '' : 'is back to '}<b>${pct(aim(S, foe(S), me(S)))}</b>. Walk onto the rubble and see what it costs.`,
      want: (S, c) => c.op.k === 'move' && here(S, me(S)).o === 'rubble', good: 'Broken cover hurts twice: no protection, and it slows you down getting out.' },
    { build: () => R.stage([{ kind: 'ranger', kit: 'longbow', x: 0, y: 4 }], [{ q: 'turret', x: -4, y: -1, live: true, hp: 60 }, { q: 'turret', x: 4, y: -1, live: true, hp: 60 }], box(-1, 1, 1, 2, grass), 9),
      say: 'Two turrets now, one on each side. One boulder couldn\u2019t stop both. Get into the long grass.',
      want: (S) => !!here(S, me(S)).g, good: () => `Long grass is partial cover from <b>every side</b>: ${R.COVER[1]}% off every shot, from both turrets. The catch is that it burns. More on that later.` },
    { build: () => R.stage([{ kind: 'ranger', kit: 'longbow', x: -1, y: 4 }], [{ q: 'turret', x: 0, y: -1, live: true, hp: 60 }], [[1, 1, tree], [-3, 2, rock]], 5),
      say: 'Some things are tall enough to hide behind completely. Use the tree so the turret <b>can\u2019t shoot you at all</b>.',
      want: (S) => R.reach(foe(S), me(S)) <= 6.5 && aim(S, foe(S), me(S)) == null,
      good: () => `It can\u2019t see you, so it can\u2019t shoot. Trees, walls and pillars block sight, and if someone finds an angle they\u2019re still full cover: <b>${R.COVER[2]}%</b> off. But you can\u2019t shoot through them either.` } ] },

  { id: 'height', name: 'High ground', blurb: 'Towers, cliffs, and how far a sword reaches.', steps: [
    { build: () => R.stage([{ kind: 'ranger', kit: 'longbow', x: 0, y: 5 }], [{ q: 'turret', x: 0, y: -3, live: true, hp: 60 }], [[0, -3, tower], [2, 2, rock], [-3, 2, tree]], 4),
      say: (S) => `That turret is on a watchtower, <b>${up(S, foe(S))} levels up</b>. Each level adds 8% to hit and 1 damage, and from up there it reaches ${R.WEAPONS.turretgun.range + R.TUNE.high[3]} tiles instead of ${R.WEAPONS.turretgun.range}. Find something that will protect you.`,
      want: (S) => { const a = me(S), f = foe(S); return R.reach(f, a) <= 11.5 && (R.cover(S, f, a) > 0 || !R.canHit(S, f, a)); },
      good: 'Nice. The tree is tall enough. The boulder isn\u2019t: from up there the turret shoots straight over it.' },
    { build: () => R.stage([{ kind: 'ranger', kit: 'longbow', x: 1, y: 5 }], [{ q: 'bandit', x: 0, y: -4, hp: 60 }], [[0, 3, tower]], 6),
      say: 'Your turn to have the tower. Climb it, then shoot the target. The climb costs extra, so you\u2019ll need to <b>End turn</b> in between.',
      want: (S, c) => c.op.k === 'engage' && up(S, me(S)) === 3,
      good: (S, c) => { const a = R.odds(c.B, me(c.B), foe(c.B)), z = bare(c.B, me(c.B), foe(c.B)); return `From up there: <b>${a.hit}%</b> for ${a.lo}\u2013${a.hi}. From the ground on the same spot: ${z.hit}% for ${z.lo}\u2013${z.hi}. The railing gives you some cover too, but anyone can chop a tower down.`; } },
    { build: () => R.stage([{ kind: 'vanguard', kit: 'sword', x: 0, y: 3 }], [{ q: 'vanguard', kit: 'sword', x: 0, y: -1, live: true, hp: 60 }], box(-1, -2, 1, -1, { h: 2 }), 2),
      say: 'An enemy Vanguard on a ledge <b>2 levels up</b>. He won\u2019t move, but he\u2019ll swing at anyone he can reach. Stand right under him and press <b>End turn</b>.',
      want: (S, c) => c.op.k === 'end' && R.dist(me(S), foe(S)) === 1,
      good: 'Nothing. Past one level up or down, each extra level takes <b>1 tile</b> off a hand weapon\u2019s reach. A sword only has 1 to start with, so his is too short. So is yours.', miss: 'Too far away to prove anything. Get right up against the ledge, under him.' },
    { build: () => R.stage([{ kind: 'vanguard', kit: 'sword', x: 0, y: 0 }], [{ q: 'vanguard', kit: 'sword', x: 0, y: -1, live: true, hp: 60 }], box(-1, -2, 1, -1, { h: 1 }), 3),
      say: 'Same again, but this ledge is only <b>1 level</b> up. Press <b>End turn</b>.', want: (S, c) => c.op.k === 'end' && c.hits.length > 0,
      good: 'Now he can reach you, and he gets the height bonus too. One level up is an edge anyone can use. Any higher takes the right kit.', miss: 'You got clear of him. Stand beside the ledge to see what he can do.' },
    { build: () => R.stage([{ kind: 'vanguard', kit: 'sword', x: 0, y: 0 }], [{ q: 'vanguard', kit: 'spear', x: 0, y: -1, live: true, hp: 60 }], box(-1, -2, 1, -1, { h: 2 }), 3),
      say: 'This is a <b>spear Vanguard</b>, 2 levels up. A spear reaches <b>2 tiles</b>, and the height only takes one off, so he can hit you right under him. Find somewhere he can\u2019t, then <b>End turn</b>.',
      want: (S, c) => c.op.k === 'end' && !c.hits.length, miss: 'He got you. Diagonals count as one tile, so you need a clear tile between you and the ledge. <b>Rewind</b> and try again.',
      good: 'Out of reach. In a real fight he\u2019d also jab the first person to step into that reach each round, so don\u2019t wander back in.' },
    { build: () => R.stage([{ kind: 'vanguard', kit: 'sword', x: 0, y: -1 }], [{ q: 'bandit', x: 1, y: -1, hp: 60 }], box(-1, -2, 1, 0, { h: 2 }), 4),
      say: 'High ground is a risk too. You\u2019re both 2 levels up, and he\u2019s near the edge. <b>Shove</b> him off.', want: (S) => foe(S).down > 0,
      good: (S) => `That hurt, and he\u2019s <b>winded</b>: ${foe(S).down} AP before he can do anything else, even if it takes him two turns. Anyone beside him gets +${R.TUNE.downHit}% to hit meanwhile. A one-level fall costs ${R.TUNE.wind[0]}. Mind your own edges.` },
    { build: () => R.stage([{ kind: 'vanguard', kit: 'sword', x: 0, y: 1 }], [{ q: 'deadeye', x: 0, y: -1, hp: 60 }], [[0, -1, tower]], 4),
      say: (S) => `He\u2019s on a watchtower, out of reach of your sword. So take the <b>tower</b>: it has ${here(S, foe(S)).hp} HP. Stand beside it, tap him, and press <b>Chop watchtower</b> until it falls.`, want: (S) => here(S, foe(S)).o !== 'tower',
      good: 'Down it comes, and him with it. Fire works too: towers are wooden, and burn for 4 rounds before they collapse. So a tower is worth fighting for, but not somewhere to settle in.' } ] },

  { id: 'fire', name: 'Fire', blurb: 'Start one, watch it spread, put yourself out.', steps: [
    { build: () => R.stage([{ kind: 'mage', kit: 'fire', x: 0, y: 4 }], [{ q: 'bandit', x: 0, y: -1, hp: 60 }], [...box(-2, -3, 1, 0, grass), [2, -2, tree], [2, -1, grass], [3, -1, grass]], 8),
      say: 'Your Mage has <b>Fireball</b>, and that target is standing in dry grass. Tap Fireball, pick an orange tile on the grass, then <b>Do it</b>.',
      want: (S) => fires(S) > 0, good: (S) => `<b>${s_(fires(S), 'tile')}</b> burning. Grass burns for 3 rounds.${foe(S).burn ? ' He\u2019s on fire too: 3 damage at the start of each of his turns.' : ''}` },
    { say: 'Fire spreads by itself. Press <b>End turn</b> twice and watch.', want: (S, c) => c.ends >= 2,
      good: (S) => `Each round, every burning tile has a 60% chance to light each thing beside it that burns: grass, trees, crates, oil. Not diagonally. ${burnt(S) ? `${s_(burnt(S), 'tile')} burnt out so far, and there\u2019s no cover left there.` : 'When it burns out, the cover goes with it.'}` },
    { build: () => { const S = R.stage([{ kind: 'ranger', kit: 'longbow', x: 0, y: 2 }], [{ q: 'bandit', x: 0, y: -4, hp: 60 }], [...box(2, 1, 3, 3, { o: 'water' }), ...box(-3, 0, -2, 4, grass)], 2); me(S).burn = 3; return S; },
      say: 'Now <b>you\u2019re</b> on fire: 3 damage at the start of your turn, for 3 turns. Put it out. The pond does it for free, or <b>Roll</b> costs 2 AP.',
      want: (S) => !me(S).burn, good: (S) => `Out. ${here(S, me(S)).o === 'water' ? 'Water is slow to wade through and you can\u2019t attack from it, so don\u2019t stay in.' : 'Rolling is handy when there\u2019s no water about.'} And never run through grass while you\u2019re burning: it goes up with you.` } ] },

  { id: 'crowd', name: 'Surrounded', blurb: 'Five on one. How little damage can you take?', crowd: true, kitsOf: 'vanguard', steps: [
    { build: () => crowd('sword'), ends: 'Take the hits', say: 'You\u2019re surrounded, but Vanguards are built for this. For this drill every enemy <b>always hits</b>, never crits, walks up to 3 tiles and swings once. Spend your AP to soften it, then press <b>Take the hits</b>. Leaving 2 AP spare takes 1 off every hit.',
      want: (S, c) => c.op.k === 'end', good: (S, c) => `${verdict(S, c)} <b>Rewind</b> or <b>Start over</b> and try something else. ${c.hits.some((h) => h.why.includes('flanked')) ? 'Someone stood directly opposite a mate: that\u2019s <b>flanking</b>, and your shield can\u2019t block it. Put your back to something.' : 'Nobody could flank you there, so your shield halved the first hit.'}` },
    { build: (kit) => crowd(kit || 'spear'), kits: true, ends: 'Take the hits', say: 'Vanguard is a <b>class</b>, but each class has <b>kits</b> that play differently. Pick another one below and see how well you can defend with it.',
      want: (S, c) => c.op.k === 'end', good: (S, c) => `${verdict(S, c)} Try another kit, or the same one a different way. Taunt and Defend won\u2019t help here: they\u2019re for protecting friends.` } ] },

  { id: 'order', name: 'Who goes first?', blurb: 'Same two moves, different result.', steps: [
    { build: () => R.stage([{ kind: 'ranger', kit: 'longbow', x: 0, y: 4 }, { kind: 'vanguard', kit: 'sword', x: -1, y: -2 }], [{ q: 'bandit', x: 0, y: -2, hp: 60 }], [[0, -1, rock]], 1),
      say: 'In your turn you can use your people in <b>any order</b>. The boulder is between this target and your Ranger. Shoot him now.',
      want: (S, c) => c.op.k === 'engage' && c.op.u === 1, good: (S, c) => `That was a ${R.odds(c.B, me(c.B), foe(c.B)).hit}% shot. Now let\u2019s do it the other way round.` },
    { build: () => R.stage([{ kind: 'ranger', kit: 'longbow', x: 0, y: 4 }, { kind: 'vanguard', kit: 'sword', x: -1, y: -2 }], [{ q: 'bandit', x: 0, y: -2, hp: 60 }], [[0, -1, rock]], 1), first: 1,
      say: 'This time, use the Vanguard\u2019s <b>Shove</b> to knock him out from behind the boulder first. Then tap your Ranger and shoot.',
      want: (S, c) => c.op.k === 'engage' && c.op.u === 1, good: (S, c) => `<b>${R.odds(c.B, me(c.B), foe(c.B)).hit}%</b> this time. Whoever sets things up goes first; whoever cashes in goes second.` } ] },
];

// ---------- open practice ----------
// live turrets and still targets at different ranges, heights and cover, for any one fighter
export const range = (kind, kit) => R.stage([{ kind, kit, x: 0, y: 5 }],
  [{ q: 'turret', x: -3, y: -3, live: true, hp: 60 }, { q: 'turret', x: 4, y: -3, live: true, hp: 60 }, { q: 'bandit', x: 0, y: 1, hp: 60 }, { q: 'bandit', x: 2, y: -2, hp: 60 }, { q: 'bandit', x: -1, y: -6, hp: 60 }, { q: 'skeleton', x: -5, y: 0, hp: 60 }],
  [[4, -3, tower], [2, -1, rock], [-2, 2, rock], [2, 3, { o: 'crate' }], [-4, 2, tree], [4, 1, tower], ...box(-1, 2, 1, 3, grass), ...box(-6, -1, -5, 0, { h: 1 }), [1, -3, { o: 'barrel' }], ...box(5, 2, 6, 3, { o: 'water' })], 11);
// every kit of one class side by side, with some things to hit and hide behind
export function yard(kind) {
  const kits = R.loadoutsOf(kind), S = R.stage(kits.map((k, i) => ({ kind, kit: k.id, x: i * 2 - (kits.length - 1), y: 3 })),
    [{ q: 'bandit', x: -3, y: -1, hp: 60 }, { q: 'bandit', x: 0, y: -1, hp: 60 }, { q: 'bandit', x: 1, y: -1, hp: 60 }, { q: 'skeleton', x: 3, y: -3, hp: 60 }],
    [[-2, 0, rock], [2, 0, { o: 'crate' }], [-1, -2, { o: 'barrel' }], [3, 1, grass], [4, 1, grass], [-4, 1, { h: 1 }], [-4, 2, { h: 1 }]]);
  S.units.filter((u) => u.side === 'hero' && !u.pet).forEach((u, i) => { u.name = kits[i].name; });
  return S;
}

// ---------- turn order puzzles ----------
export const SQUAD = ['vanguard', 'ranger', 'mage', 'rogue'], HAND = [1, 2, 10, 19, 20];
const deal = (r) => Array.from({ length: 5 }, () => 1 + Math.floor(r() * 20)).sort((a, b) => a - b);
export const dealHand = () => deal(Math.random);
export const without = (l, i) => l.filter((_, j) => j !== i);
// how often a way of handing out the numbers does what was asked, against 2,000 squads that bin one at random
const RIVALS = (() => { const r = R.rng(7); return Array.from({ length: 2000 }, () => { const l = deal(r); return without(l, Math.floor(r() * 5)); }); })();
const often = (nums, ok) => { const mine4 = SQUAD.map((k) => nums[k]); let n = 0; for (const foe of RIVALS) { const T = R.timeline({ hero: mine4, foe }); if (ok(T, (k) => !T.late('hero', nums[k]))) n++; } return Math.round(n / RIVALS.length * 100); };
export const first = (nums) => often(nums, (T) => T.first === 'hero');
export const PUZZLES = [
  { ask: 'How would you hand these out so your <b>Vanguard</b> acts in the very first turn of the round, as often as possible?', ok: (T, low) => T.first === 'hero' && low('vanguard'), what: 'Vanguard in the opening turn',
    why: 'He needs a low number, <b>and</b> you need to go first. The higher total goes first, so bin your lowest number, give him the next one up, and keep the big ones.' },
  { ask: 'How would you keep your <b>Vanguard and Mage together</b>, in the same turn?', ok: (T, low) => low('vanguard') === low('mage'), what: 'Vanguard and Mage in the same turn',
    why: 'Numbers close together land on the same side of the split. Two very low or two very high ones are safest.' },
  { ask: 'How would you get <b>three</b> of your people into your early turn?', ok: (T, low) => SQUAD.filter(low).length >= 3, what: 'Three people acting early',
    why: 'You need three numbers under the split, so 1, 2 and 10. But the split moves with the other squad, and a low total usually means they go first. Loading up one turn is always a gamble.' },
];
const every = (() => { const l = []; for (let b = 0; b < 5; b++) { const n = without(HAND, b); for (const p of perms(n)) l.push(Object.fromEntries(SQUAD.map((k, i) => [k, p[i]]))); } return l; })();
function perms(l) { return l.length < 2 ? [l] : l.flatMap((x, i) => perms(without(l, i)).map((p) => [x, ...p])); }
const tops = new Map();
export function mark(z, nums) { if (!tops.has(z)) tops.set(z, Math.max(...every.map((n) => often(n, z.ok)))); return { got: often(nums, z.ok), best: tops.get(z), first: first(nums) }; }
