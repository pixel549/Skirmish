// The screens and the finger: choose a squad, fight, carry on to the next fight.
import * as R from './rules.js';
import { LESSONS, HAND, PUZZLES, SQUAD, dealHand, mark, range, tell, without, yard } from './learn.js';
import { View, HATCH } from './view.js';
import { sfx, muted, setMuted } from './sfx.js';
import { Match, RULES, other, readPlayer, writePlayer } from './match.js';
import { NOW, cleanCode, cleanDb, findCode, newCode, peek } from './net.js';

const $ = (s) => document.querySelector(s);
let view; try { view = new View($('#board'), $('#marks')); } catch (e) {
  $('#sheet').innerHTML = `<h1>No 3D here</h1><p>This browser can\u2019t draw the game. Try Chrome, Edge, Firefox or Safari with hardware (graphics) acceleration switched on.</p><a class="big" href="plain.html${location.hash}">Play in plain text</a>`; $('#sheet').hidden = false; throw e;
}
const store = { get() { try { return JSON.parse(localStorage.getItem('skirmish') || '{}'); } catch (e) { return {}; } }, set(v) { try { localStorage.setItem('skirmish', JSON.stringify(Object.assign(this.get(), v))); } catch (e) { /* fine */ } } };
// portraits are drawn the first time they're wanted
const FACES = new Proxy({}, { get: (o, k) => (typeof k !== 'string' ? undefined : o[k] ||= view.portraits([R.LOADOUTS[k] ? k + ':' + R.LOADOUTS[k][0].id : k])[R.LOADOUTS[k] ? k + ':' + R.LOADOUTS[k][0].id : k]) });
let S = null, party = [], form = {}, depth = 1, seed = 1, busy = false, mode = null, sel = null, auto = false, gen = 0;
// online: the match being played, which side we are ('hero' starts at the bottom), and who's picked to act
let match = null, side = 'hero', active = null, sure = false;
// a lesson or the practice yard, when one is open: any of your people in any order, and every action can be taken back
let lesson = null;
const cur = () => (match || lesson ? S && R.byId(S, active) : R.current(S)), theirs = () => other(side);

const BLURB = { vanguard: 'Tough. Shoves people off ledges.', reaver: 'Big axe, big hits.', rogue: 'Fast, cheap stabs, leaps about.', ranger: 'Bow. Pins runners down.', gunslinger: 'Six-shooter. Fans the hammer.', marksman: 'Long rifle. Hopeless up close.', sapper: 'Scattergun and grenades.', mage: 'Bolts and fireballs.', cleric: 'Keeps the others upright.' };

const FOURSOME = ['vanguard', 'ranger', 'gunslinger', 'mage'];
// How to play, opened from the hub and from squad picking. back: where the button returns to
function howTo(back) {
  const chips = (l) => l.map(([i, n, w, g]) => `<li><span class="chip${g ? ' good' : ''}">${i} ${n}</span>${w}</li>`).join('');
  $('#sheet').innerHTML = `<h1>How to play</h1><div class="how">
  <h2>The aim</h2><p>Knock out the other squad before they knock out yours.</p>
  <h2>Your turn</h2><p>Everyone gets about ${R.AP} action points (AP) a turn. Walking, attacking and special moves all cost AP.</p>
  <p><b>Move:</b> tap a coloured tile, then press <b>Move</b> underneath. Tapping the board never moves or attacks by itself. Solid blue leaves enough AP to attack afterwards; striped doesn\u2019t.</p>
  <p><b>Attack:</b> anyone you can hit has a red marker with your chance to hit. Tap them, then tap Attack. A white marker means you\u2019d have to walk or reload first.</p>
  <p><b>Special moves:</b> tap the button, then an orange tile.</p>
  <p><b>Done?</b> Use your last AP on a stance like Watch or Defend, then End turn.</p><p><b>Spare AP:</b> up to ${R.TUNE.spareMax} left at the end of a turn isn\u2019t wasted. Vanguards take less damage, Rogues and Clerics get harder to hit, Reavers, Rangers and Gunslingers hit better next turn, Marksmen and Sappers carry up to 2 AP over, and Mages get MP. The End turn button says what you\u2019d get.</p>
  <h2>Kits and passives</h2><p>Every kit has its own special moves, plus a passive that\u2019s always on. You\u2019ll see it when you pick the kit, or by tapping the fighter.</p>
  <h2>Traits</h2><p>Each class also has a trait with an upside and a catch. It switches on mid-fight (a \u2728 badge shows when it has), and some change with who else is in your squad.</p>
  <h2>Not sure what something is?</h2><p>Tap it. Any fighter, crate, tree or fire will tell you about itself, even when it\u2019s not your turn.</p>
  <h2>Staying alive</h2><ul><li><b>Cover:</b> stand behind things. A half shield makes you ${R.COVER[1]}% harder to shoot, a full one ${R.COVER[2]}%.</li><li><b>Height:</b> each level above your target adds 8% to hit and 1 damage. Anything you shoot or throw also goes ${R.TUNE.high[1]}, ${R.TUNE.high[2]} or ${R.TUNE.high[3]} tiles further from 1, 2 or 3 levels up.</li><li><b>Hand weapons</b> work one level up or down. Each level past that takes a tile off their reach, so a sword can\u2019t touch someone two up, and a spear only can from right beside them.</li><li><b>Falls:</b> get shoved, dragged or blown off something and you\u2019re <b>winded</b>: ${R.TUNE.wind[0]} AP to get up, or ${R.TUNE.wind[1]} from two levels or more, carried over turns if need be. Anyone beside you gets +${R.TUNE.downHit}% to hit meanwhile. Climbing down yourself is safe.</li><li><b>Towers</b> burn, and anyone can chop one down with someone on it.</li><li><b>Fire</b> spreads through grass and timber. Water or a roll puts you out.</li><li><b>Shoving</b> people off ledges or into spikes works beautifully.</li></ul>
  <h2>Reloading</h2><p>Guns run out. Reloading costs 2 AP (1 with twin pistols) and only happens when you tap Reload, or a button that says it will reload.</p>
  <h2>Turn order online</h2><p>You\u2019re each dealt five numbers from 1 to 20. Bin one and give the rest to your squad, in secret.</p>
  <ul><li>The <b>split</b> is the average of all eight numbers in play.</li><li>The higher total goes first.</li><li>Each round has up to four turns: first player\u2019s fighters under the split, second player\u2019s, then the first player\u2019s on or over it, then the second player\u2019s.</li><li>The first player\u2019s lowest number always goes in the opening turn.</li></ul><p>The order never changes after that. It\u2019s along the top of the screen. Within a turn, use your people in any order.</p>
  <h2>Playing a mate</h2><p>Start a match and send them the code. Take your turns whenever you like, and if you\u2019re both there it plays live.</p>
  <h2>Badges over people</h2><ul>${chips([['\u{1F525}', 'On fire', '3 damage a turn'], ['\u2620\uFE0F', 'Poisoned', '3 damage a turn'], ['\u{1F4CC}', 'Pinned', 'can\u2019t move'], ['\u{1F4A2}', 'Taunted', 'starts their turn attacking the Vanguard'], ['\u{1FAAB}', 'Empty', 'needs to reload'], ['\u{1F6E1}\uFE0F', 'Defending', 'braced for a hit', 1], ['\u{1F441}\uFE0F', 'Watching', 'attacks if you move into reach', 1]])}</ul><p>Red is bad for them, blue is good. Tap the person for the full story.</p>
  <h2>Getting around</h2><p>Drag to look about, pinch to zoom, twist or use the arrows to turn.</p></div><button class="big" id="back">Got it</button>`;
  $('#sheet').hidden = false; $('#sheet').scrollTop = 0; $('#sheet').onclick = (e) => { if (e.target.id === 'back') back(); };
}
function setup(goal = null) {
  gen++; leave(); auto = false; eyed = null; document.body.classList.remove('scouting'); $('#prep').innerHTML = ''; $('#auto').classList.remove('on'); S = S || R.newFight(Date.now() >>> 0, FOURSOME, 1);
  view.seat('hero'); view.load(S); view.dist = 24; $('#hud').hidden = true;
  const chosen = new Set(store.get().party || FOURSOME);
  const draw = () => {
    $('#sheet').innerHTML = `<h1>${goal ? 'Your squad' : 'Skirmish'}</h1>${goal ? `<p>${goal.foe ? `${goal.foe.name} wants a fight. ` : ''}Pick four. They won\u2019t see who until you\u2019re both in.</p>` : `<button class="big blue" id="online">Play a mate online</button> <button class="big" id="learn">Learn the ropes</button><p>Or fight the computer: pick four.${store.get().best ? ` Best run: ${store.get().best} fights.` : ''}</p>`}<div class="grid">${Object.entries(R.CLASSES).map(([k, c]) => `<button class="card${chosen.has(k) ? ' on' : ''}" data-c="${k}"><img src="${FACES[k]}" alt=""><b>${c.name}</b><small>${BLURB[k]}</small></button>`).join('')}</div>
    <button class="big" id="go" ${chosen.size === 4 ? '' : 'disabled'}>Line up (${chosen.size}/4)</button><button id="how">How to play</button>${goal ? ' <button id="quit">Back</button>' : ''}`;
  };
  draw(); $('#sheet').hidden = false; $('#sheet').scrollTop = 0;
  $('#sheet').onclick = (e) => {
    const c = e.target.closest('[data-c]');
    if (c) { const k = c.dataset.c; if (chosen.has(k)) chosen.delete(k); else if (chosen.size < 4) chosen.add(k); draw(); return; }
    if (e.target.id === 'go') { party = Object.keys(R.CLASSES).filter((k) => chosen.has(k)); store.set({ party }); depth = 1; arrange(goal); }
    if (e.target.id === 'learn') return school(() => setup(goal));
    if (e.target.id === 'how') return howTo(() => setup(goal)); if (e.target.id === 'online' || e.target.id === 'quit') lobby();
  };
}
// where everyone stands in the starting grid. It's kept for every fight until changed.
function arrange(goal = null) {
  const old = store.get().form || {}, ok = party.every((k) => old[k]) && new Set(party.map((k) => String(old[k]))).size === party.length;
  form = ok ? Object.fromEntries(party.map((k) => [k, old[k]])) : R.defaultForm(party); let held = null;
  const at = (x, y) => party.find((k) => form[k][0] === x && form[k][1] === y);
  const draw = () => {
    let cells = ''; for (let y = 0; y < R.FORM; y++) for (let x = 0; x < R.FORM; x++) { const k = at(x, y); cells += `<button data-x="${x}" data-y="${y}" class="${k && k === held ? 'on' : ''}" aria-label="${k ? R.CLASSES[k].name : 'Empty'}">${k ? `<img src="${FACES[k]}" alt=""><small>${R.CLASSES[k].name}</small>` : ''}</button>`; }
    $('#sheet').innerHTML = `<h1>Line up</h1><p>${held ? `Where should the ${R.CLASSES[held].name} stand?` : 'Tap someone, then tap where they should stand.'}</p><div class="side">▲ Enemy</div><div class="form">${cells}</div>
      <p>You always start like this. Where along your edge is down to luck.</p><button class="big" id="fight">${goal ? goal.code ? 'Join the match' : 'Make the match' : 'Fight ' + depth}</button><button id="back">Change squad</button>`;
  };
  draw(); $('#sheet').hidden = false; $('#sheet').scrollTop = 0;
  $('#sheet').onclick = (e) => {
    const b = e.target.closest('[data-x]');
    if (b) { const x = +b.dataset.x, y = +b.dataset.y, k = at(x, y); if (held) { if (k && k !== held) form[k] = form[held]; form[held] = [x, y]; held = null; store.set({ form }); } else held = k || null; draw(); }
    else if (e.target.id === 'fight') { store.set({ form }); if (goal) enter(goal, e.target); else start(); } else if (e.target.id === 'back') { S = null; setup(goal); }
  };
}
function start() {
  gen++; seed = (Math.random() * 2 ** 31) | 0;
  S = R.newFight(seed, party, depth, form); sel = null; mode = null; busy = false;
  view.load(S); $('#sheet').hidden = true; $('#hud').hidden = false;
  log(`${depth}. ${S.band}`);
  const kept = store.get().kits || {}; for (const u of heroes()) if (kept[u.kind] && R.LOADOUTS[u.kind]) { R.equip(S, u, kept[u.kind]); view.swap(u); } view.sync();
  scouting = heroes()[0]; const boss = R.alive(S, theirs()).find((u) => u.boss); if (boss) card(boss); scout();
}
// ---------- before the fight: look the place over, then pick everyone's kit ----------
const heroes = () => S.units.filter((u) => u.side === side && !u.pet);
let scouting = null, eyed = null;
const cost = (k) => `${k.ap} AP${k.mp ? ` · ${k.mp} MP` : ''}`;
function scout() {
  const u = scouting, L = R.loadoutsOf(u.kind), l = L.find((q) => q.id === u.loadout) || L[0];
  document.body.classList.add('scouting'); const seen = new Map(); R.alive(S, theirs()).forEach((f) => { const k = f.name + (f.title || ''); seen.set(k, seen.get(k) || []); seen.get(k).push(f); });
  $('#order').innerHTML = [...seen.values()].map((a) => `<button data-foe="${a[0].id}" aria-label="${a[0].name}"><img class="foe" src="${FACES[a[0].look]}" alt="">${a.length > 1 ? `<b>×${a.length}</b>` : ''}</button>`).join('');
  view.activeId = eyed ? eyed.id : u.id; const m = new Map(); if (eyed) m.set(R.key(eyed.x, eyed.y), 0xe2281c); else m.set(R.key(u.x, u.y), 0xffffff); view.paint(m); view.cover(null);
  const c = (q) => q.map((id) => R.SKILLS[id].name).join(', ');
  if (match && match.chosen) { $('#prep').innerHTML = `<div class="kit"><b>You\u2019re set.</b> The match starts once ${match.them} has picked kits. You can close this and come back.</div>${invite('Your kit pick')}`; return; }
  $('#prep').innerHTML = `<div class="squad">${heroes().map((h) => `<button data-h="${h.id}" class="${h === u && !eyed ? 'on' : ''}" aria-label="${h.name}"><img src="${FACES[h.look]}" alt=""></button>`).join('')}<button id="begin">${match ? 'Next' : 'Fight!'}</button></div>` + (eyed
    ? match ? `<div class="kit"><b>${eyed.name}.</b> ${BLURB[eyed.kind]} You\u2019ll see which kit ${match.them} picked when the match starts.</div>` : `<div class="kit"><b>${eyed.name}</b> ${eyed.hp} HP<br>${R.traits(eyed).join('. ')}.${eyed.skills.length ? ` <b>${c(eyed.skills)}.</b>` : ''}</div>`
    : `<div class="kits">${L.map((q) => `<button data-kit="${q.id}" class="${q === l ? 'on' : ''}">${q.name}</button>`).join('')}</div><div class="kit"><small><b>Trait: ${R.TRAITS[u.kind].name}.</b> ${R.TRAITS[u.kind].tip}</small><br><b>${u.max} HP · ${u.apMax} AP${u.mpMax ? ` · ${u.mpMax} MP` : ''}${u.armour ? ` · armour ${u.armour}` : ''}${u.block ? ' · blocks' : ''}</b> ${R.WEAPONS[u.weapon].none ? '' : R.traits(u)[0] + '.'} ${l.tip}<br><b>Passive: ${l.pas.name}.</b> ${l.pas.tip}<br>${l.skills.map((id) => `<b>${R.SKILLS[id].name}</b> <i>${cost(R.SKILLS[id])}</i> ${R.SKILLS[id].tip}`).join('<br>')}<br>${u.stance ? `<b>${R.STANCES[u.stance].name}</b> <i>ends turn</i> ${R.STANCES[u.stance].tip}` : ''}</div>`);
}
$('#prep').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.net) return nudge(b);
  if (b.id === 'begin' && match) { eyed = null; return numbers(); }
  if (b.id === 'begin') { eyed = null; document.body.classList.remove('scouting'); $('#prep').innerHTML = ''; return advance(); }
  if (b.dataset.h) { eyed = null; scouting = R.byId(S, +b.dataset.h); view.lookAt(scouting); }
  if (b.dataset.kit) { R.equip(S, scouting, b.dataset.kit); view.swap(scouting); view.sync(); store.set({ kits: { ...(store.get().kits || {}), [scouting.kind]: b.dataset.kit } }); }
  scout();
};
// online: bin one of your five numbers and hand out the rest. See sequence() in rules.js
let picks = null;
function numbers() {
  const m = match, l = R.rolls(S, side), H = heroes();
  if (!picks || picks.code !== m.code) { const kept = saved()[m.code]?.picks; if (kept && H.every((h) => kept[h.kind] >= 0)) picks = { code: m.code, at: kept }; else { const d = R.dealt(S, side), used = new Set(); picks = { code: m.code, at: Object.fromEntries(H.map((h) => { const i = l.findIndex((n, j) => n === d[h.kind] && !used.has(j)); used.add(i); return [h.kind, i]; })) }; } }
  const draw = () => {
    const at = picks.at, bin = [0, 1, 2, 3, 4].find((i) => !Object.values(at).includes(i)), avg = H.reduce((n, h) => n + l[at[h.kind]], 0) / 4;
    $('#sheet').innerHTML = `<h1>Turn order</h1><p>Low numbers act early in the round, high ones late. The split is the average of both squads, so you\u2019re guessing at theirs.</p><div class="nums">${H.map((h) => `<img src="${FACES[h.look]}" alt="${h.name}">${l.map((n, i) => `<button data-k="${h.kind}" data-i="${i}" class="${at[h.kind] === i ? 'on' : Object.values(at).includes(i) ? 'taken' : ''}" aria-label="${h.name} ${n}">${n}</button>`).join('')}`).join('')}</div>
      <p>Binned: <b>${l[bin]}</b> \u00B7 Your average: <b>${avg}</b><br>The higher average goes first. This order lasts the whole match.</p><button class="big" id="lock">Lock it in</button><button id="kits">Back to kits</button> <button id="how">How it works</button>`;
  };
  draw(); $('#sheet').hidden = false; $('#sheet').scrollTop = 0;
  $('#sheet').onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k) { const at = picks.at, i = +b.dataset.i, had = Object.keys(at).find((k) => at[k] === i); if (had) at[had] = at[b.dataset.k]; at[b.dataset.k] = i; keep(m.code, { picks: at }); return draw(); }
    if (b.id === 'kits') $('#sheet').hidden = true; else if (b.id === 'how') howTo(() => { if (match === m && m.at === 'kits') numbers(); });
    else if (b.id === 'lock') { $('#sheet').hidden = true; $('#prep').innerHTML = '<div class="kit">Sending\u2026</div>'; m.ready({ ...Object.fromEntries(H.map((h) => [h.kind, h.loadout])), n: Object.fromEntries(H.map((h) => [h.kind, l[picks.at[h.kind]]])) }).then(() => { if (match === m && m.at === 'kits') scout(); }); }
  };
}
const spy = (u) => { eyed = u; view.lookAt(u); if (u.boss) card(u); scout(); };
$('#order').onclick = (e) => { const p = !scoutingNow() && e.target.closest('[data-id]'); if (p) { const u = R.byId(S, +p.dataset.id); view.lookAt(u); tap(u.x, u.y); return; } const b = e.target.closest('[data-foe]'); if (b && scoutingNow()) spy(R.byId(S, +b.dataset.foe)); };
const scoutingNow = () => document.body.classList.contains('scouting');
// who you're up against
function card(u) {
  $('#sheet').innerHTML = `<div class="boss"><img src="${view.portraits([u.look], 640)[u.look]}" alt=""><h2>${u.name}</h2><h3>${u.title}</h3><div class="stats"><span><b>${u.hp}</b>HP</span><span><b>${u.apMax}</b>AP</span><span><b>${u.armour}</b>Armour</span></div>
    <ul>${R.traits(u).filter((t) => !t.startsWith('Armour')).map((t) => `<li>${t}</li>`).join('')}${u.skills.map((id) => `<li><b>${R.SKILLS[id].name}.</b> ${R.SKILLS[id].tip}</li>`).join('')}</ul></div><button class="big" id="seen">Size up the map</button>`;
  $('#sheet').hidden = false; $('#sheet').scrollTop = 0; $('#sheet').onclick = (e) => { if (e.target.id === 'seen') $('#sheet').hidden = true; };
}
const log = (t) => { $('#title').textContent = t; };

async function act(events) {
  const g = gen; busy = true; ui();
  await view.play(events, sfx);
  if (g !== gen) return false;
  busy = false; return true;
}
async function advance() {
  const g = gen; if (S.over) return finish();
  const u = R.nextTurn(S), ev = S.ev; sel = null; mode = null;
  if (ev.length) { view.paint(new Map()); view.cover(null); if (!(await act(ev))) return; }   // fires spreading, people burning
  if (g !== gen) return; if (!u || S.over) return finish();
  view.activeId = u.id; view.lookAt(u);
  if (u.side !== side || auto) return computer(u);
  ui();
}
async function computer(u) {
  const g = gen; busy = true; ui();
  await new Promise((r) => setTimeout(r, 260 / view.speed));
  for (let i = 0; i < 20; i++) {
    if (g !== gen) return;
    const ev = R.aiStep(S, u); if (!ev.length) break;
    if (!(await act(ev))) return;
    busy = true;
  }
  if (g !== gen) return;
  busy = false; advance();
}
// a move: { k: 'move' | 'engage' | 'skill' ..., u: who }. See act() in rules.js
async function doit(op) {
  const u = cur(); if (!u) return; op = { u: u.id, ...op };
  noted = null; if (lesson) return tryIt(op);
  if (match) { sel = null; mode = null; sure = false; match.send(op); return; }
  const events = R.act(S, op); if (!events.length && op.k !== 'stance') return;
  sel = null; mode = null;
  if (!(await act(events))) return;
  if (S.over) return finish();
  if (u.hp <= 0 || op.k === 'stance') return advance();
  view.lookAt(u); ui();
}
function finish() {
  const g = gen; if (match) return result();
  view.paint(new Map()); view.cover(null); view.aim(null); noted = null; $('#note').hidden = true; $('#actions').innerHTML = '';
  setTimeout(() => {
    if (g !== gen) return;
    const win = S.over === 'win';
    if (win) store.set({ best: Math.max(store.get().best || 0, depth) });
    $('#sheet').innerHTML = `<h1>${win ? 'Victory' : 'Wiped out'}</h1><p>${win ? `${S.band} beaten in ${S.round} rounds. Everyone gets back up, a bit tougher.${(depth + 1) % 3 === 0 ? ' Something big is waiting next.' : ''}` : `You made it to fight ${depth}.`}</p>
      <button class="big" id="next">${win ? 'Next fight' : 'New squad'}</button>`;
    $('#sheet').hidden = false;
    $('#sheet').onclick = (e) => { if (e.target.id === 'next') { if (win) { depth++; arrange(); } else { S = null; setup(); } } };
  }, 900);
}

// ---------- what's lit up, and the buttons ----------
const mine = () => { const u = S && cur(); return u && u.hp > 0 && u.side === side && !auto && !(lesson && S.over) && (!match || (match.mine && R.isUp(S, u))) ? u : null; };
function lit(u) {
  const m = new Map();
  if (mode) { if (!sel) for (const t of R.skillTargets(S, u, mode)) m.set(R.key(t.x, t.y), 0xff8a00); }
  else if (!(sel && sel.kind === 'trek')) {
    if (!u.rooted) for (const n of R.paths(S, u).values()) if (n.from && !R.unitAt(S, n.x, n.y)) m.set(R.key(n.x, n.y), u.ap - R.moveCost(n) >= R.WEAPONS[u.weapon].ap ? 0x1f7ae0 : HATCH);
    for (const v of R.alive(S, theirs())) if (R.canHit(S, u, v)) m.set(R.key(v.x, v.y), 0xe2281c);
  }
  if (sel) {
    if (sel.kind === 'trek') { for (const p of sel.path) m.set(R.key(p.x, p.y), p.cost <= sel.stop.cost + 0.01 ? 0xffffff : HATCH); m.set(R.key(sel.x, sel.y), 0xff8a00); }
    else if (sel.kind === 'move') for (const p of sel.path) m.set(R.key(p.x, p.y), 0xffffff);
    else if (sel.kind === 'skill') for (const t of R.skillArea(S, u, mode, sel.x, sel.y)) m.set(R.key(t.x, t.y), 0xff5a10);
    else m.set(R.key(sel.x, sel.y), 0xffffff);
    if (sel.kind === 'foe') { const p = R.plan(S, u, R.unitAt(S, sel.x, sel.y)); if (p.node) m.set(R.key(p.node.x, p.node.y), 0xffffff); }
  }
  return m;
}
function ui() {
  if (!S) return;
  if (match && scoutingNow()) return;
  let order = [];
  for (let i = 0; i < S.order.length && order.length < 12; i++) { const u = R.byId(S, S.order[(Math.max(0, S.turn) + i) % S.order.length]); if (u.hp > 0) order.push(u); }
  if (match || lesson) order = [...R.alive(S, side), ...R.alive(S, theirs())];
  if (match && S.slot != null) $('#order').innerHTML = [0, 1, 2, 3].map((i) => { const l = R.slotUnits(S, i).filter((u) => u.hp > 0), foe = R.slotSide(S, i) !== side; return l.length ? `<div class="grp${i === S.slot ? ' now' : i < S.slot ? ' gone' : ''}">${l.map((u) => `<span><img data-id="${u.id}" class="${foe ? 'foe' : 'hero'}${u.id === view.activeId ? ' now' : ''}${!foe && i === S.slot && !u.ap ? ' done' : ''}" src="${FACES[u.look]}" alt="${u.name}">${u.num ? `<b>${u.num}</b>` : ''}</span>`).join('')}</div>` : ''; }).join('');
  else $('#order').innerHTML = order.map((u, i) => `<img data-id="${u.id}" class="${u.side === side ? 'hero' : 'foe'}${(match || lesson ? u.id === view.activeId : !i) ? ' now' : ''}${match && u.side === side && !u.ap && S.side === side ? ' done' : ''}" src="${FACES[u.look]}" alt="${u.name}">`).join('');
  const u = match || lesson ? R.byId(S, view.activeId) || S.units[0] : R.current(S), human = mine() && !busy;
  if (!u) return; if (match) title();
  const w = R.WEAPONS[u.weapon];
  $('#who').innerHTML = `<b>${u.name}</b> ${u.hp}/${u.max} hp · ${w.name}${w.ammo && u.ammo ? ` ${u.ammo}/${w.ammo}` : ''}${u.mpMax ? ` · ${u.mp}/${u.mpMax} MP` : ''}${w.ammo && !u.ammo ? ' <span class="chip">EMPTY</span>' : ''} <span class="pips${Math.max(u.ap, R.AP) > 8 ? ' many' : ''}">${'●'.repeat(u.ap)}${'○'.repeat(Math.max(0, u.apMax - u.ap))}</span>`;
  view.spy(); view.paint(human ? lit(u) : new Map()); view.aim(human ? targets(u) : null); showNote();
  let info = '', btn = [];
  view.cover(human ? (sel && sel.kind === 'move' ? sel : sel ? null : u) : null);
  if (human) {
    const v = sel && R.unitAt(S, sel.x, sel.y);
    if (sel && sel.kind === 'foe') {
      const base = R.plan(S, u, v), re = base.reload ? 'Reload + ' : '';
      for (const [aim, label] of [[undefined, 'Attack'], ['head', 'Head'], ['legs', 'Legs']]) {
        const p = R.plan(S, u, v, aim); if (re && aim && p.why) continue; const o = p.why ? null : R.odds(S, u, v, { aim }, p.node || u);
        btn.push(`<button data-a="atk" data-aim="${aim || ''}" ${p.why ? 'disabled' : ''}>${re}${re ? label.toLowerCase() : label}<small>${p.why ? '—' : o.hit + '% · ' + p.cost + ' AP'}</small></button>`);
      }
      if (R.canBreak(S, u, v.x, v.y)) { const t = R.tileAt(S, v.x, v.y); btn.push(`<button data-a="break">${w.shot ? 'Shoot' : 'Chop'} ${R.obj(t).name.toLowerCase()}<small>${t.hp ?? R.obj(t).hp} HP \u00b7 ${w.ap} AP</small></button>`); }
      if (R.atGun(S, u)) { const can = R.canGun(S, u, v) && u.ap >= R.WEAPONS.ballista.ap; btn.push(`<button data-a="gun" ${can ? '' : 'disabled'}>Ballista<small>${can ? R.odds(S, R.gunner(u), v).hit + '% · 4 AP' : '—'}</small></button>`); }
      const o = base.why ? null : R.odds(S, u, v, {}, base.node || u);
      info = `<b>${v.name}</b> ${v.hp}/${v.max} hp${base.reload ? ' \u00B7 <b>your gun\u2019s empty</b>' : ''}. ` + (base.why || `${o.lo}–${o.hi} damage${base.reload ? ' · reloading adds ' + R.reloadCost(u) + ' AP' : ''}${base.node ? ' · walks into range' : ''}${o.why.length ? ' · ' + o.why.join(', ') : ''}`);
    } else if (sel && sel.kind === 'friend') info = `<b>${v.name}</b> ${v.hp}/${v.max} hp · ${R.WEAPONS[v.weapon].name}`;
    else if (sel && (sel.kind === 'move' || sel.kind === 'look')) {
      const t = R.tileAt(S, sel.x, sel.y), up = R.stand(t) - R.stand(R.tileAt(S, u.x, u.y)), bits = [];
      if (sel.kind === 'move') {
        const shots = R.alive(S, theirs()).filter((f) => R.WEAPONS[f.weapon].shot), safe = shots.filter((f) => R.cover(S, f, sel)).length;
        bits.push(`Move for ${sel.cost} AP`); if (up) bits.push(up > 0 ? `${up} level${up > 1 ? 's' : ''} up` : `${-up} down`); if (shots.length) bits.push(`cover from ${safe} of ${shots.length} shooters`);
        btn.push(`<button data-a="move">Move<small>${sel.cost} AP</small></button>`);
      }
      info = bits.join(' · ') + (bits.length ? '.<br>' : '') + describe(t);
      if (R.canBreak(S, u, sel.x, sel.y)) btn.push(`<button data-a="break">${w.shot ? 'Shoot' : 'Smash'} it<small>${w.ap} AP</small></button>`);
      if (!btn.length && !match) btn.push('<button data-a="end">End turn</button>');
    }
    else if (sel && sel.kind === 'trek') { info = `<b>${sel.turns} turns away.</b> Go as far as you can along this path for ${R.moveCost(sel.stop)} AP?<br>${describe(R.tileAt(S, sel.x, sel.y))}`; btn.push(`<button data-a="trek">Head there<small>${R.moveCost(sel.stop)} AP now</small></button>`); }
    else if (mode) { const k = R.SKILLS[mode]; info = `<b>${k.name}.</b> ${k.tip}${sel ? '' : ' Tap an orange tile.'}`; if (sel) btn.push(`<button data-a="cast">Do it<small>${cost(k)}</small></button>`); }
    else if (u.unarmed) info = 'Your spear\u2019s on the ground. Walk over it to pick it up. You get +2 AP each turn until then.';
    else if (match && S.round === 1) info = side === S.first ? `You\u2019re first.${S.bonus ? ` ${S.bonus} extra AP each this round to get into position.` : ''}` : `You\u2019re second, which is a small edge, so you get 3 less AP each this round.`;
    else if (S.round === 1 && S.bonus) info = `Big map: everyone gets ${S.bonus} extra AP this round to get into position.`;
    else if (R.atGun(S, u)) info = 'You\u2019re on the ballista. Tap an enemy to fire it.';
    else if (!R.canAct(S, u)) info = 'In the water: you can\u2019t attack from here.';
    // what's up with whoever is picked, and a way to the full notes
    { const q = v || u, l = R.statuses(S, q); if (!mode && (!sel || v)) info = (info ? info + '<br>' : '') + l.map(chip).join('') + (v || l.length ? `<button class="more" data-more="${q.id}">Info</button>` : ''); }
    if (!btn.length) {
      const t = best(u);
      if (!w.none) btn.push(`<button data-a="pick" ${t ? '' : 'disabled'}>Attack<small>${t ? w.name : u.ap < w.ap ? 'need ' + w.ap + ' AP' : 'no target'}</small></button>`);
      for (const id of u.skills) { const k = R.SKILLS[id]; btn.push(`<button data-a="skill" data-s="${id}" ${R.skillTargets(S, u, id).length ? '' : 'disabled'}>${k.name}<small>${u.cds[id] > 0 ? 'in ' + u.cds[id] : cost(k)}</small></button>`); }
      if (w.ammo) btn.push(`<button data-a="reload" ${u.ammo < w.ammo && u.ap >= R.reloadCost(u) ? '' : 'disabled'}>Reload<small>${R.reloadCost(u)} AP</small></button>`);
      if (u.burn) btn.push(`<button data-a="douse" ${u.ap >= 2 ? '' : 'disabled'}>Roll<small>fire out · 2 AP</small></button>`);
      else if (u.stance) btn.push(`<button data-a="watch" ${R.stanceReady(S, u) ? '' : 'disabled'}>${R.STANCES[u.stance].name}<small>${u.stance === 'defend' ? 'reach ' + R.defendSteps(u) : 'ends turn'}</small></button>`);
      btn.push(match ? `<button data-a="end" class="${sure ? 'on' : ''}">${sure ? 'Really end?' : 'End turn'}<small>${spare().length ? spare().length + ' with AP left' : 'everyone up now'}</small></button>` : `<button data-a="end">${lesson && lesson.step?.ends ? lesson.step.ends : 'End turn'}${R.spareTip(u) ? `<small>${R.spareTip(u)}</small>` : ''}</button>`);
    } else btn.push('<button data-a="back">Back</button>');
  }
  if (match && !human && !S.over && !match.quit) {
    if (match.mine || match.pumping) { if (S.side !== side || match.behind) btn.push('<button data-net="skip">Skip to now</button>'); }
    else { info = `<b>${match.them}\u2019s turn.</b> Tap anyone or anything to read about it. You can close this and come back whenever. If they play now you\u2019ll see it happen.`; btn.push(invite('Your turn', true)); }
  }
  $('#info').innerHTML = info;
  $('#actions').style.gridTemplateColumns = `repeat(${btn.length > 4 ? Math.ceil(btn.length / 2) : btn.length || 1}, 1fr)`; { const h = btn.join(''); if (h !== shownBtns || !$('#actions').firstChild) $('#actions').innerHTML = shownBtns = h; }   // leave unchanged buttons be: a finger may be on one
}
let shownBtns = '';
// red markers over everyone this one could go for: chance to hit now, or white if it takes a walk or a reload
function targets(u) {
  const m = new Map();
  if (mode) { if (R.SKILLS[mode].on === 'self') return m; const T = R.skillTargets(S, u, mode); for (const v of R.alive(S, theirs())) if (T.some((t) => t.x === v.x && t.y === v.y)) m.set(v.id, { text: '\u25CE', near: true }); return m; }
  for (const v of R.alive(S, theirs())) { const p = R.plan(S, u, v); if (!p.why) m.set(v.id, { text: R.odds(S, u, v, {}, p.node || u).hit + '%', near: !p.node && !p.reload }); }
  return m;
}
// ---------- notes on whoever or whatever was tapped ----------
let noted = null;   // { id } for someone, { x, y } for a tile, { text }
const chip = (q) => `<span class="chip${q.good ? ' good' : ''}">${q.icon} ${q.name}</span>`;
function aboutUnit(u) {
  const l = R.statuses(S, u), out = [`<b>${u.name}</b> ${u.hp}/${u.max} HP${u.armour ? ` \u00B7 armour ${u.armour}` : ''}${u.mpMax ? ` \u00B7 ${u.mp}/${u.mpMax} MP` : ''} \u00B7 ${u.side === side ? 'yours' : match ? match.them + '\u2019s' : 'enemy'}`];
  for (const q of l) out.push(`<p>${chip(q)}${q.tip}</p>`);
  const pas = R.passive(u); if (pas) out.push(`<p><b>Passive: ${pas.name}.</b> ${pas.tip}</p>`);
  const trait = !u.pet && R.TRAITS[u.kind]; if (trait) out.push(`<p><b>Trait: ${trait.name}.</b> ${trait.tip}</p>`);
  const t = R.traits(u).filter((q) => !pas || !q.startsWith(pas.name + ':')); if (t.length) out.push(`<p>${t.join('. ')}.</p>`);
  if (u.skills.length) out.push(`<p><b>Moves:</b> ${u.skills.map((k) => R.SKILLS[k].name + (u.cds[k] > 0 ? ` (in ${u.cds[k]})` : '')).join(', ')}${u.stance ? ', ' + R.STANCES[u.stance].name : ''}</p>`);
  if (match && S.cut != null) out.push(`<p><b>Turn order:</b> ${u.num ? `number ${u.num}, ` : ''}acts in turn ${[0, 1, 2, 3].find((i) => R.slotSide(S, i) === u.side && !!u.late === i > 1) + 1} of the round.</p>`);
  const d = describe(R.tileAt(S, u.x, u.y)); if (d) out.push(`<p><b>Standing on:</b> ${d}</p>`); return out.join('');
}
function aboutOrder() {
  const go = (i) => R.slotUnits(S, i).filter((u) => u.num).map((u) => `${u.name} ${u.num}`).join(', ');
  return `<b>Turn order</b><p>The split is <b>${+S.cut.toFixed(2)}</b>. ${S.first === side ? 'You go' : match.them + ' goes'} first.</p>${[0, 1, 2, 3].filter(go).map((i) => `<p><b>${R.slotSide(S, i) === side ? 'You' : match.them}:</b> ${go(i)}</p>`).join('')}`;
}
function showNote() {
  const u = noted && noted.id != null && R.byId(S, noted.id); if (noted && ((noted.id != null && (!u || u.hp <= 0)) || scoutingNow() || S.over)) noted = null;
  const h = !noted ? '' : noted.text || (u ? aboutUnit(u) : describe(R.tileAt(S, noted.x, noted.y))); $('#note').hidden = !h; if (h) { const n = h + '<button class="x" aria-label="Close">\u2715</button>'; if ($('#note').dataset.h !== n) { $('#note').innerHTML = n; $('#note').dataset.h = n; } }
}
$('#info').onclick = (e) => { const b = e.target.closest('[data-more]'); if (b) { const id = +b.dataset.more; noted = noted && noted.id === id ? null : { id }; showNote(); } };
$('#note').onclick = (e) => { if (e.target.closest('.x')) { noted = null; showNote(); } };
// who the Attack button goes for: someone already in reach before anyone needing a walk, weakest first
function best(u) {
  return R.alive(S, theirs()).map((v) => ({ v, p: R.plan(S, u, v) })).filter((o) => !o.p.why).sort((a, b) => !!a.p.node - !!b.p.node || a.v.hp - b.v.hp)[0]?.v;
}
// a tile as stats, worked out from the same numbers the rules use. Costs are from level ground.
const EXTRA = { barrel: 'Hit or burnt: 8\u201314 damage, 3\u00d73', spikes: '6 damage if you end on it', water: 'No attacking from it \u00b7 puts out fire', pit: 'Shoved in: takes fall damage', pillar: 'A blast topples it: 9 damage, 2 tiles', cache: 'First there: heal 12, reload, specials ready', ballista: 'Fire from it: 12\u201318 dmg, 92%, range 13, 4 AP', tower: 'Ladder \u00b7 anyone can chop it down' };
function describe(t) {
  const o = R.obj(t), out = [], high = R.stand(t), pct = (n) => `\u2212${R.COVER[n]}% enemy shot accuracy`;
  if (t.fire) out.push(`On fire ${t.fire} more round${t.fire > 1 ? 's' : ''}: sets you alight, 3 dmg a turn`);
  if (o) {
    if (!o.stand) out.push('Can\u2019t enter'); else { const up = o.top || 0; out.push(`${1 + (o === R.OBJ.tower ? 2 : up === 2 ? 3 : Math.abs(up) && 1) + (o.slow || 0)} AP to enter`); }
    if (o.block) out.push(`Cover beside it: ${pct(Math.min(2, o.block))}`);
    if (o.block >= 2) out.push('Blocks sight');
    if (o.rail) out.push(`Cover on it: ${pct(1)}`);
    if (EXTRA[t.o]) out.push(EXTRA[t.o]);
    if (o.burn) out.push(`Burns ${o.burn} round${o.burn > 1 ? 's' : ''}`);
    if (o.hp) out.push(`${t.hp ?? o.hp}/${o.hp} HP`);
  }
  if (t.g) out.push(`Cover on it: ${pct(1)} \u00b7 burns 3 rounds`);
  if (t.smoke) out.push('Smoke: no shots in, out or through');
  if (high) out.push(`Height ${high > 0 ? '+' : ''}${high}${high > 0 ? ' (each level over target: +8% hit, +1 dmg, more range)' : ' (attacking uphill: \u22128% hit a level)'}`);
  if (!out.length) return '';
  const name = o ? o.name : t.g ? 'Long grass' : t.fire ? 'Fire' : t.smoke ? 'Smoke' : high > 0 ? 'High ground' : 'Low ground';
  return `<b>${name}.</b> ${out.join(' \u00b7 ')}.`;
}
function tap(x, y) {
  if (match && scoutingNow() && match.chosen) return;
  if (scoutingNow()) { const q = R.unitAt(S, x, y); if (q && q.side !== side) return spy(q); if (q) { eyed = null; scouting = q.pet ? R.byId(S, q.owner) : q; return scout(); } const d = describe(R.tileAt(S, x, y)); if (d) $('#prep .kit').innerHTML = d; return; }
  const u = mine(), v = R.unitAt(S, x, y), same = v && noted && noted.id === v.id;
  // it's always fine to look: tapping the board only ever picks, and the buttons underneath do the doing
  if (!u || busy) { if (!S || S.over) return; noted = same ? null : v ? { id: v.id } : describe(R.tileAt(S, x, y)) ? { x, y } : null; return showNote(); }
  noted = null;
  if (mode) {
    if (R.SKILLS[mode].on === 'self' || R.skillTargets(S, u, mode).some((t) => t.x === x && t.y === y)) { if (R.SKILLS[mode].on === 'self') return; sel = { kind: 'skill', x, y }; return ui(); }
    mode = null;
  }
  if (v && v.side !== u.side) {
    sel = { kind: 'foe', x, y };
  }
  else if (v && (match || lesson) && v !== u && R.isUp(S, v)) { sel = null; pickUnit(v); }
  else if (v) { sel = v === u || match ? null : { kind: 'friend', x, y }; noted = same ? null : { id: v.id }; }
  else {
    const n = !u.rooted && R.paths(S, u).get(R.key(x, y));
    if (n && n.from) { sel = { kind: 'move', x, y, cost: R.moveCost(n), path: R.routeTo(n) }; }
    else { const far = R.trek(S, u, x, y); if (far && far.stop && !R.canBreak(S, u, x, y)) sel = { kind: 'trek', x, y, ...far }; else sel = describe(R.tileAt(S, x, y)) ? { kind: 'look', x, y } : null; }
  }
  ui();
}
$('#actions').onclick = (e) => {
  const b = e.target.closest('button'), u = mine(); if (b && b.dataset.net) return b.dataset.net === 'skip' ? match.skip() : nudge(b);
  if (!b || !u || busy) return; if (b.dataset.a !== 'end') sure = false;
  const a = b.dataset.a; noted = null;
  if (a === 'atk') doit({ k: 'engage', v: R.unitAt(S, sel.x, sel.y).id, ...(b.dataset.aim ? { aim: b.dataset.aim } : {}) });
  else if (a === 'pick') { const v = best(u); if (v) { mode = null; sel = { kind: 'foe', x: v.x, y: v.y }; view.lookAt(v); ui(); } }
  else if (a === 'break') doit({ k: 'break', x: sel.x, y: sel.y });
  else if (a === 'gun') doit({ k: 'gun', v: R.unitAt(S, sel.x, sel.y).id });
  else if (a === 'douse') doit({ k: 'douse' });
  else if (a === 'trek') doit({ k: 'move', x: sel.stop.x, y: sel.stop.y });
  else if (a === 'move') doit({ k: 'move', x: sel.x, y: sel.y });
  else if (a === 'cast') doit({ k: 'skill', id: mode, x: sel.x, y: sel.y });
  else if (a === 'skill') { mode = b.dataset.s; sel = R.SKILLS[mode].on === 'self' ? { kind: 'skill', x: u.x, y: u.y } : null; ui(); }
  else if (a === 'reload') doit({ k: 'reload' });
  else if (a === 'watch') doit({ k: 'stance' });
  else if (a === 'end') { if (lesson) tryIt({ k: 'end' }); else if (!match) advance(); else if (spare().length && !sure) { sure = true; ui(); } else doit({ k: 'end' }); }
  else if (a === 'back') { sel = null; mode = null; ui(); }
};
$('#auto').onclick = () => { auto = !auto; $('#auto').classList.toggle('on', auto); const u = S && R.current(S); if (!match && auto && u && u.side === 'hero' && !busy && !scoutingNow()) computer(u); };
$('#fast').onclick = () => { view.speed = view.speed === 1 ? 2.5 : 1; $('#fast').classList.toggle('on', view.speed > 1); };
$('#mute').onclick = () => { setMuted(!muted); $('#mute').textContent = muted ? '🔇' : '🔊'; };
$('#turnL').onclick = () => { view.yaw -= Math.PI / 4; };
$('#turnR').onclick = () => { view.yaw += Math.PI / 4; };
// normal, close up, whole map, and round again
$('#wide').onclick = () => { const mid = Math.min(view.home, 17), at = view.dist; view.dist = at > 20 ? mid : at > 10 ? 7 : 24; const u = S && cur(); if (view.dist < 20 && u) view.lookAt(sel || (scoutingNow() ? eyed || scouting : u)); };
$('#menu').onclick = () => { if (match) return lobby(); if (lesson) return school(lesson.home); S = null; setup(); };

// ---------- lessons, the target range and the practice yard ----------
const learnt = () => store.get().learnt || {}, pass = (id) => store.set({ learnt: { ...learnt(), [id]: 1 } });
function sheet(html, on) { $('#sheet').innerHTML = html; $('#sheet').hidden = false; $('#sheet').scrollTop = 0; $('#sheet').onclick = (e) => { const b = e.target.closest('button'); if (b && !b.disabled) on(b); }; }
function school(home) {
  leave(); gen++; busy = false; document.body.classList.remove('scouting'); $('#prep').innerHTML = ''; $('#hud').hidden = true;
  const did = learnt(), row = (id, name, blurb, c = '') => `<button class="big ${c}" data-l="${id}">${did[id] ? '\u2713 ' : ''}${name}<small>${blurb}</small></button>`, classes = (k) => `<div class="kits">${Object.keys(R.CLASSES).map((c) => `<button data-${k}="${c}">${R.CLASSES[c].name}</button>`).join('')}</div>`;
  sheet(`<h1>Learn</h1>${LESSONS.map((l, i) => row(l.id, `${i + 1}. ${l.name}`, l.blurb)).join('')}<h2>Turn order</h2>${row('round', 'How a round works', 'Your five numbers, and three puzzles.', 'blue')}${row('deal', 'Round order game', 'Deal, hand out, reveal: who goes when?', 'blue')}${row('turns', 'Play with the numbers', 'Change one and watch the round rearrange.', 'blue')}
    <h2>Target range</h2><p>Live turrets, still targets, cover and towers. Pick who to practise with.</p>${classes('range')}<h2>Try every kit</h2><p>One class, all its kits side by side.</p>${classes('yard')}<button id="back">Back</button>`, (b) => {
    const l = b.dataset.l, again = () => school(home);
    if (b.id === 'back') { S = null; return home(); }
    if (l === 'turns') return turnLesson(again); if (l === 'round') return roundLesson(again); if (l === 'deal') return dealGame(again);
    if (l) return open_(LESSONS.find((q) => q.id === l), home);
    if (b.dataset.range) { const k = b.dataset.range; open_({ id: 'range', kitsOf: k, name: 'Target range', open: true, steps: [{ kits: true, build: (kit) => range(k, kit), say: 'The turrets are live and fire once when you end your turn. The other targets just stand there. Get into cover, climb things, compare your odds.' }] }, home); }
    if (b.dataset.yard) { const k = b.dataset.yard; open_({ id: 'yard', name: R.CLASSES[k].name + ' kits', open: true, fresh: true, steps: [{ build: () => yard(k), say: 'Tap each one to compare their moves. Nothing here hits back, and every move is ready again each turn.' }] }, home); }
  });
}
function open_(what, home) { leave(); gen++; lesson = { ...what, home, at: 0, kit: undefined, shut: false }; $('#sheet').hidden = true; $('#hud').hidden = false; document.body.classList.add('lesson'); begin(0); }
// lay out a step of the lesson and have the coach introduce it
async function begin(n, kit) {
  const l = lesson, p = l.steps[n]; gen++; busy = false; auto = false; sel = null; mode = null; noted = null; Object.assign(l, { at: n, step: p, kit, past: [], now: [], before: [], did: [], done: false, good: '', ends: 0 }); log(l.name);
  if (p.build) { S = p.build(kit); view.seat('hero'); view.load(S); view.dist = 15; }
  const ev = p.enter ? p.enter(S) : []; if (!p.build) for (const u of R.alive(S, side)) u.ap = Math.max(u.ap, u.apMax);
  pickUnit(S.units[p.first || 0]); look(); l.say = ''; coach(); if (ev.length && !(await act(ev))) return; if (lesson !== l || l.step !== p) return;
  l.say = typeof p.say === 'function' ? p.say(S) : p.say; coach(); ui();
}
// keep the one you're using in the part of the board the coach isn't covering
function look() { const u = cur(); if (u && lesson) view.lookAt({ x: u.x, y: Math.max(0, u.y - (lesson.crowd ? 6 : 5)) }); }
function coach() {
  const l = lesson, list = (t, a) => (a.length ? `<p class="try"><b>${t}:</b> ${a.join(' \u2192 ')}</p>` : ''), last = l.at === l.steps.length - 1, back = l.past.length ? '' : 'disabled', on = l.kit || (l.kitsOf && S.units[0].loadout);
  $('#coach').innerHTML = `<details${l.shut ? '' : ' open'}><summary><img src="${FACES.cleric}" alt="">${l.open ? 'Coach' : `Coach \u00B7 ${l.at + 1} of ${l.steps.length}`}${l.done ? ' \u2713' : ''}</summary>${l.did.length ? `<p class="did">${l.did.join(' ')}</p>` : ''}${l.good ? `<p>${l.good}</p>` : `<p>${l.say}</p>`}${list('Last try', l.before)}</details>
    ${l.step.kits ? R.loadoutsOf(l.kitsOf).map((k) => `<button data-kit="${k.id}" class="${k.id === on ? 'on' : ''}">${k.name}</button>`).join('') : ''}<button id="rewind" ${back}>\u21B6 Rewind</button><button id="restart" ${back}>Start over</button>${l.open ? '' : `<button id="next" class="${l.done ? 'go' : ''}">${l.done ? last ? 'Finish' : 'Next' : 'Skip'} \u25B8</button>`}`;
  $('#coach').hidden = false;
}
// one action, or the end of a turn: play it, say what it did, and remember how to take it back
async function tryIt(op) {
  const l = lesson, p = l.step, u = op.u ? R.byId(S, op.u) : cur(), was = R.pack(S), B = R.unpack(was); op = { u: u.id, ...op };
  let events, hits = [];
  if (op.k === 'end') ({ ev: events, hits } = R.lessonRound(S, !!l.crowd)); else { events = R.act(S, op); if (!events.length && op.k !== 'stance') return; }
  l.past.push({ was, active: u.id, now: l.now.slice(), did: l.did, good: l.good, done: l.done, ends: l.ends }); sel = null; mode = null;
  if (op.k === 'end') { l.ends++; if (l.fresh) for (const q of R.alive(S, side)) { q.mp = q.mpMax; q.cds = {}; q.pinned = 0; q.rooted = false; } }
  const said = tell(B, S, op, hits), c = { op, B, hits, ends: l.ends }, short = op.k === 'skill' ? R.SKILLS[op.id].name : op.k === 'engage' ? 'attack' : op.k === 'stance' ? R.STANCES[u.stance].name : op.k === 'end' ? 'end turn' : op.k;
  const dmg = op.k === 'end' ? hits.reduce((n, h) => n + h.n, 0) : S.units.filter((q) => q.side !== side && R.byId(B, q.id)).reduce((n, q) => n + Math.max(0, R.byId(B, q.id).hp - q.hp), 0);
  l.now.push(`${op.k === 'end' ? '' : u.name + ' '}${short}${op.k === 'end' ? hits.length ? ` (took ${dmg})` : '' : dmg ? ` (${dmg} damage)` : op.k === 'engage' ? ' (miss)' : ''}`);
  const ok = p.want && p.want(S, c);
  if (!(await act(events)) || lesson !== l || l.step !== p) return;
  S.over = null; for (const q of S.units) if (q.side === side && !q.pet && op.k === 'end') { if (q.hp <= 0) { q.hp = q.max; q.ap = q.apMax; view.swap(q); } else if (!l.crowd) q.hp = q.max; }   // nobody gets worn down by practice
  l.did = said; if (ok) { l.done = true; l.good = typeof p.good === 'function' ? p.good(S, c) : p.good; } else l.good = !l.done && op.k === 'end' && p.miss ? p.miss : l.done ? l.good : '';
  coach(); const a = cur(); if (!a || a.hp <= 0) pickUnit(R.alive(S, side)[0]); look(); ui();
}
// the board as it was; the dice too, so the same choice gives the same result and only your choices change things
function backTo(q) {
  const l = lesson, order = S.order, dist = view.dist, yaw = view.yaw;
  gen++; busy = false; S = R.unpack(q.was); S.order = order.filter((id) => R.byId(S, id)); S.turn = 0; sel = null; mode = null; noted = null;
  view.load(S); view.dist = dist; view.yaw = yaw; pickUnit(R.byId(S, q.active)); look(); Object.assign(l, { now: q.now, did: q.did, good: q.good, done: l.done, ends: q.ends }); coach(); ui();
}
$('#coach').onclick = (e) => {
  const b = e.target.closest('button'), l = lesson; if (e.target.closest('summary')) { l.shut = e.target.closest('details').open; return; }
  if (!b || b.disabled || !l || busy) return;
  if (b.dataset.kit) return begin(l.at, b.dataset.kit);
  if (b.id === 'next') { if (l.at + 1 < l.steps.length) return begin(l.at + 1); pass(l.id); return school(l.home); }
  if (l.now.length) l.before = l.now.slice();
  if (b.id === 'rewind') backTo(l.past.pop()); else if (b.id === 'restart') { const q = l.past[0]; l.past = []; backTo(q); }
};

// ---------- turn order, on paper ----------
const side4 = (s) => (s === 'hero' ? 'You' : 'Them');
// the four turns of a round as rows of faces; n is how many to show
function roundRows(T, nums, n = 4) {
  return `<ol class="turns">${[0, 1, 2, 3].slice(0, n).map((i) => {
    const s = i % 2 ? (T.first === 'hero' ? 'foe' : 'hero') : T.first, l = SQUAD.filter((k) => T.late(s, nums[s][k]) === i > 1).sort((a, b) => nums[s][a] - nums[s][b]);
    return `<li class="${s}"><b>${side4(s)}</b>${l.length ? l.map((k) => `<span><img src="${FACES[k]}" alt="${R.CLASSES[k].name}"><i>${nums[s][k]}</i></span>`).join('') : 'nobody, skipped'}</li>`; }).join('')}</ol>`;
}
const timeOf = (nums) => R.timeline({ hero: SQUAD.map((k) => nums.hero[k]), foe: SQUAD.map((k) => nums.foe[k]) });
// hand out four of five numbers, by position so that doubles work
const grid = (hand, at) => `<div class="nums">${SQUAD.map((k) => `<img src="${FACES[k]}" alt="${R.CLASSES[k].name}">${hand.map((n, i) => `<button data-k="${k}" data-i="${i}" class="${at[k] === i ? 'on' : Object.values(at).includes(i) ? 'taken' : ''}" aria-label="${R.CLASSES[k].name} ${n}">${n}</button>`).join('')}`).join('')}</div>`;
const give = (at, k, i) => { const had = Object.keys(at).find((q) => at[q] === i); if (had) at[had] = at[k]; at[k] = i; };
const given = (hand, at) => Object.fromEntries(SQUAD.map((k) => [k, hand[at[k]]])), binned = (hand, at) => hand[[0, 1, 2, 3, 4].find((i) => !Object.values(at).includes(i))];
const START = () => ({ vanguard: 2, ranger: 0, mage: 3, rogue: 1 });
function roundLesson(back) {
  const ex = { hero: { vanguard: 2, ranger: 10, mage: 19, rogue: 20 }, foe: { vanguard: 5, ranger: 8, mage: 12, rogue: 15 } }, T = timeOf(ex), sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  const pages = [
    `<p>You\u2019re dealt <b>five numbers</b> for your four people. Bin one and hand out the rest, in secret. Low numbers act early in the round, high ones late.</p><p>Say you\u2019re dealt <b>${HAND.join(', ')}</b> and bin the 1. Yours add up to <b>${sum(ex.hero)}</b>, and theirs to <b>${sum(ex.foe)}</b>.</p><p>The <b>higher total goes first</b>. Here that\u2019s ${T.first === 'hero' ? 'you' : 'them'}.</p>`,
    `<p>A round is up to <b>four turns</b>. The average of all eight numbers is the <b>split</b>: here it\u2019s <b>${+T.cut.toFixed(2)}</b>.</p><p>Under the split you act early. On or over it, late. So: first player\u2019s early people, second player\u2019s early, first player\u2019s late, second player\u2019s late.</p>${roundRows(T, ex)}<p>Whoever goes first always opens with their lowest number, even if it\u2019s over the split. You can\u2019t see the other squad\u2019s numbers, so you\u2019re planning, not choosing. Let\u2019s practise.</p>` ];
  let n = 0; const end = () => { pass('round'); back(); };
  const page = () => sheet(`<h1>A round</h1>${pages[n]}<button class="big" id="on">Next</button><button id="back">Back to lessons</button>`, (b) => { if (b.id === 'back') return back(); if (++n < pages.length) page(); else puzzle(0); });
  const puzzle = (i) => {
    const z = PUZZLES[i], at = START(); let said = '', best = 0;
    const draw = () => { const y = $('#sheet').scrollTop; sheet(`<h1>Puzzle ${i + 1}</h1><p>${z.ask}</p>${grid(HAND, at)}<p>Binned: <b>${binned(HAND, at)}</b></p>${said}<button class="big" id="try">Try it against 2,000 squads</button>${said ? `<button class="big blue" id="on">${i + 1 < PUZZLES.length ? 'Next puzzle' : 'Finish'}</button>` : ''}<button id="back">Back to lessons</button>`, (b) => {
      if (b.dataset.k) { give(at, b.dataset.k, +b.dataset.i); said = ''; return draw(); } if (b.id === 'back') return back(); if (b.id === 'on') return i + 1 < PUZZLES.length ? puzzle(i + 1) : end();
      if (b.id === 'try') { const m = mark(z, given(HAND, at)), top = m.got >= m.best - 1; best = Math.max(best, m.got); said = `<p class="${top ? 'win' : ''}">${z.what}: <b>${m.got}%</b> of the time. The best possible is ${m.best}%.<br>You\u2019d go first ${m.first}% of the time.<br>${top ? `<b>That\u2019s as good as it gets.</b> ${z.why}` : m.got >= m.best * 0.7 ? 'Close. There\u2019s a better way: try binning something else.' : 'Not yet. Try swapping numbers, or binning a different one.'}</p>`; draw(); $('#try').scrollIntoView({ block: 'end' }); }
    }); $('#sheet').scrollTop = y; };
    draw();
  };
  page();
}
function dealGame(back) {
  const score = { right: 0, of: 0 };
  const round = () => {
    const hand = dealHand(), at = START(), theirs5 = dealHand(), rest = without(theirs5, 2), mix = SQUAD.slice().sort(() => Math.random() - 0.5), foe = Object.fromEntries(mix.map((k, i) => [k, rest[i]])); let g;
    const pick = () => { const y = $('#sheet').scrollTop; sheet(`<h1>Round order</h1><p>Here are your five. Bin one and hand out the rest, then see what the other squad did.</p>${grid(hand, at)}<p>Binned: <b>${binned(hand, at)}</b></p><button class="big" id="lock">Lock it in</button><button id="back">Back to lessons</button>`, (b) => { if (b.id === 'back') return back(); if (b.dataset.k) { give(at, b.dataset.k, +b.dataset.i); return pick(); } if (b.id === 'lock') reveal(); }); $('#sheet').scrollTop = y; };
    const reveal = async () => {
      const nums = { hero: given(hand, at), foe }, T = timeOf(nums), tie = SQUAD.reduce((n, k) => n + nums.hero[k] - foe[k], 0) === 0; g = ++gen; const wait = async (ms) => { await new Promise((r) => setTimeout(r, ms)); return g === gen; };
      const row = (s, n) => `<div class="eight ${s}"><b>${side4(s)}</b>${SQUAD.map((k, i) => `<span><img src="${FACES[k]}" alt=""><i>${i < n ? nums[s][k] : '?'}</i></span>`).join('')}</div>`;
      const show = (n, more) => sheet(`<h1>Round order</h1>${row('hero', 4)}${row('foe', n)}${more}<button id="back">Back to lessons</button>`, (b) => { if (b.id === 'back') { gen++; return back(); } if (b.dataset.who) guess(b.dataset.who); if (b.id === 'again') { gen++; round(); } });
      for (let i = 0; i <= 4; i++) { show(i, ''); if (!(await wait(420))) return; }
      if (tie) { show(4, '<p>The totals are level. In a match the dice settle that, so call this one yours.</p>'); if (!(await wait(1500))) return; guess(null); }
      else show(4, '<p><b>Who goes first?</b> Higher total.</p><div class="row"><button class="big blue" data-who="hero">You</button><button class="big" data-who="foe">Them</button></div>');
      async function guess(who) {
        if (who) { score.of++; if (who === T.first) score.right++; } const tot = (s) => SQUAD.map((k) => nums[s][k]).join(' + ') + ` = <b>${SQUAD.reduce((n, k) => n + nums[s][k], 0)}</b>`;
        const head = `<p class="${who && who === T.first ? 'win' : ''}">${who ? who === T.first ? '<b>Right!</b> ' : '<b>Not this time.</b> ' : ''}You: ${tot('hero')}<br>Them: ${tot('foe')}<br>Split (the average of all eight): <b>${+T.cut.toFixed(2)}</b></p>`;
        for (let i = 0; i <= 4; i++) { show(4, head + roundRows(T, nums, i)); $('#sheet').scrollTop = 1e5; if (!(await wait(i ? 750 : 1300))) return; }
        pass('deal'); show(4, `${head}${roundRows(T, nums)}<p>${['hero', 'foe'].some((s) => [false, true].some((z) => !SQUAD.some((k) => T.late(s, nums[s][k]) === z))) ? 'An empty turn is skipped, so somebody gets two in a row. ' : ''}${score.of ? `Score: ${score.right} of ${score.of}` : ''}</p><button class="big" id="again">Deal again</button>`); $('#sheet').scrollTop = 1e5;
      }
    };
    pick();
  };
  round();
}
// change a number and watch the round rearrange itself
function turnLesson(back) {
  const nums = { hero: { vanguard: 4, ranger: 8, mage: 12, rogue: 16 }, foe: { vanguard: 6, ranger: 9, mage: 13, rogue: 18 } }; let last = '';
  const table = () => { const T = timeOf(nums); return `<p>Split: <b>${+T.cut.toFixed(2)}</b>. <b>${side4(T.first)}</b> go first (higher total).</p>${roundRows(T, nums)}`; };
  const draw = () => { const y = $('#sheet').scrollTop; sheet(`<h1>Turn order</h1><p>Change anyone\u2019s number and watch the round.</p>${['hero', 'foe'].map((s) => `<h2>${side4(s)}</h2><div class="steps">${SQUAD.map((k) => `<div><button data-s="${s}" data-k="${k}" data-d="1">+</button><img src="${FACES[k]}" alt="${R.CLASSES[k].name}"><b>${nums[s][k]}</b><button data-s="${s}" data-k="${k}" data-d="-1">\u2212</button></div>`).join('')}</div>`).join('')}<h2>The round</h2><div id="now">${table()}</div>${last ? `<details><summary>Before that change</summary>${last}</details>` : ''}<button class="big" id="back">Back to lessons</button>`, (b) => {
    if (b.id === 'back') { pass('turns'); return back(); } const { s, k, d } = b.dataset; if (!s) return; const n = Math.max(1, Math.min(20, nums[s][k] + +d)); if (n !== nums[s][k]) { last = table(); nums[s][k] = n; draw(); }
  }); $('#sheet').scrollTop = y; };
  draw();
}

// ---------- playing a mate online ----------
// inside the Android app (android/): { share(text), copy(text), code() }
const App = window.SkirmishApp || null, APK = typeof __APK__ === 'string' ? __APK__ : '', APPBUILD = typeof __APPBUILD__ === 'number' ? __APPBUILD__ : 0;
const DB = typeof __DB__ === 'string' ? __DB__ : '', SITE = typeof __SITE__ === 'string' ? __SITE__ : '';
const db = () => DB || store.get().db || '', saved = () => store.get().matches || {}, keep = (code, v) => { const m = saved(); if (v) m[code] = { ...m[code], ...v }; else delete m[code]; store.set({ matches: m }); tellApp(); };
// the app looks out for these while it's closed (android/.../TurnJob.java). Older apps don't have it, hence the checks.
const can = (f) => !!(App && App[f]), tellApp = () => { if (can('watch') && db()) App.watch(db(), JSON.stringify(Object.entries(saved()).map(([c, v]) => ({ c, s: v.side, n: v.name || '' })))); };
let told = {}, isAwake = false; const showed = (code, turn) => { if (can('saw') && turn && told[code] !== turn) { told[code] = turn; App.saw(code, turn); } };
const awake = (yes) => { if (can('awake') && yes !== isAwake) App.awake(isAwake = yes); };
const link = (code) => `${/^https?:$/.test(location.protocol) && !/claude/.test(location.hostname) ? location.origin + location.pathname : SITE}#m=${code}${DB ? '' : '&db=' + encodeURIComponent(db())}`;
const invite = (why, small) => `<button data-net="${why}" class="${small ? '' : 'big blue'}">Tell ${match.at === 'wait' ? 'a mate' : match.them}${small ? '<small>send a link</small>' : ''}</button>`;
async function nudge(b) {
  const t = match.at === 'wait' ? 'Fancy a Skirmish? Match code ' + match.code : `Skirmish: ${b.dataset.net === 'Your turn' ? 'your turn' : 'pick your kits'} (match ${match.code})`, url = link(match.code);
  try { if (App) return App.share(t + '\n' + url); if (navigator.share) await navigator.share({ text: t, url }); else { await navigator.clipboard.writeText(t + ' ' + url); b.textContent = 'Link copied'; } } catch (e) { if (e.name !== 'AbortError') b.textContent = 'Code: ' + match.code; }
}
function leave() { lesson = null; $('#coach').hidden = true; document.body.classList.remove('lesson'); awake(false); noted = null; $('#note').hidden = true; view.aim(null); if (match) { match.close(); match = null; } side = 'hero'; active = null; sure = false; view.me = 'hero'; document.body.classList.remove('online'); document.title = 'Skirmish'; if (/m=/.test(location.hash)) try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* fine */ } }
const spare = () => R.alive(S, side).filter((u) => R.isUp(S, u) && u.ap > 1);
function pickUnit(u) { active = u.id; view.activeId = u.id; view.lookAt(u); mode = null; sel = null; }
function title() {
  const go = S && !S.over && !match.quit && S.side === side && match.at === 'play';
  log(`${match.them}${match.near() ? ' \u25CF here' : ''}${match.note ? ' \u00B7 ' + match.note : match.at === 'kits' ? ' \u00B7 pick kits' : match.at === 'play' ? ` \u00B7 round ${S.round} \u00B7 ${go ? 'your turn' : 'their turn'}` : ''}`);
  awake(!!(match.near() && !match.quit && !S?.over)); showed(match.code, match.room.data?.turn);
  document.title = (go ? '\u25CF Your turn \u00B7 ' : '') + 'Skirmish';
}
// your matches, start one, join one
function lobby(msg = '') {
  gen++; leave(); S = S || R.newFight(Date.now() >>> 0, FOURSOME, 1); document.body.classList.remove('scouting'); $('#prep').innerHTML = ''; $('#hud').hidden = true; busy = false;
  const g = gen, L = Object.entries(saved()).sort((a, b) => b[1].at - a[1].at), known = {}; let drop = null;
  const draw = () => {
    const held = { name: $('#name')?.value, code: $('#code')?.value };
    $('#sheet').innerHTML = `<h1>${App ? 'Skirmish' : 'Online'}</h1>${msg ? `<p class="warn">${msg}</p>` : ''}${db() ? '' : '<p>First time here: paste the database address.<input id="db" placeholder="https://\u2026firebasedatabase.app" autocapitalize="off" autocomplete="off" spellcheck="false"><button id="setdb">Save</button></p>'}
      <label class="row">Your name <input id="name" maxlength="14" value="" autocomplete="off"></label>
      ${App && APPBUILD && !(can('build') && App.build() >= APPBUILD) ? `<p class="warn">There\u2019s a newer app, with ${can('build') ? 'improvements' : 'alerts when it\u2019s your turn'}. <a class="big" href="${SITE + APK}">Update</a><small>It installs over this one and your matches stay.</small></p>` : ''}
      ${L.length ? `<div class="list">${L.map(([c, m]) => `<div class="row"><button data-open="${c}" class="${known[c] === 'Your turn' || known[c] === 'Pick your kits' ? 'on' : ''}"><b>${m.name || 'No one yet'}</b><small>${c} \u00B7 ${known[c] || '\u2026'}</small></button><button data-drop="${c}">${drop === c ? (/Finished|gone|No one/.test(known[c] || '') ? 'Remove?' : 'Give up?') : '\u2715'}</button></div>`).join('')}</div>` : ''}
      <button class="big" id="new">Start a match<small>get a code to share</small></button>
      <div class="join"><b>Got a code?</b><div class="row">${can('paste') ? '<button id="paste">Paste</button>' : ''}<input id="code" placeholder="${can('paste') ? 'or type it' : 'Type or paste it'}" autocapitalize="characters" autocomplete="off" spellcheck="false"><button id="join">Join</button></div></div>
      ${can('alerts') ? `<button id="alerts" class="${App.alerts() ? 'on' : ''}">Turn alerts: ${App.alerts() ? 'on' : 'off'}</button> ` : ''}${SITE && APK ? `<button id="spread">${App ? 'Send a mate the app' : 'Get the Android app'}</button> ` : ''}<button id="how">How to play</button> <button id="solo">${App ? 'Play the computer' : 'Back'}</button> <button id="learn">Learn the ropes</button>`;
    $('#name').value = held.name ?? store.get().name ?? ''; $('#code').value = held.code || '';
  };
  draw(); $('#sheet').hidden = false; $('#sheet').scrollTop = 0;
  if (db()) L.forEach(async ([c, m]) => {
    let t = 'can\u2019t reach it'; try { const w = await peek(db(), c, 'turn'); if (g === gen) showed(c, w); t = { join: 'No one\u2019s joined yet', kits: (await peek(db(), c, 'kits/' + m.side)) ? 'Waiting for their kits' : 'Pick your kits', over: 'Finished', [m.side]: 'Your turn', [other(m.side)]: 'Their turn' }[w] || 'gone'; if (!m.name && t !== 'gone' && w !== 'join') { const p = readPlayer(await peek(db(), c, 'p/' + other(m.side))); if (p) { m.name = p.name; keep(c, { name: p.name }); } } } catch (e) { /* says so */ }
    known[c] = t; if (g === gen && $('#new') && !/INPUT/.test(document.activeElement?.tagName)) draw(); else if (g === gen) document.querySelector(`[data-open="${c}"] small`)?.replaceChildren(`${c} \u00B7 ${t}`);
  });
  $('#sheet').onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return; const name = $('#name').value.replace(/[<>&"'\\]/g, '').trim();
    if (name) store.set({ name });
    if (b.id === 'how') { gen++; return howTo(() => lobby()); } if (b.id === 'solo') { S = null; return setup(); } if (b.id === 'learn') { gen++; return school(() => lobby()); }
    if (b.id === 'alerts') return App.setAlerts(!App.alerts());
    if (b.id === 'paste') { $('#code').value = findCode(App.paste()) || ''; if (!$('#code').value) { msg = 'There\u2019s no match code in what you last copied.'; return draw(); } if (!name) { msg = 'Put your name in first, then tap Join.'; return draw(); } b.disabled = true; return visit($('#code').value); }
    if (b.id === 'spread') { if (App) return App.share('Get Skirmish and I\u2019ll fight you:\n' + SITE + '#get'); return getApp(); }
    if (b.id === 'setdb') { const a = cleanDb($('#db').value); if (!a) { msg = 'That isn\u2019t a Firebase database address. It starts with https:// and ends in firebaseio.com or firebasedatabase.app.'; return draw(); } store.set({ db: a }); return lobby(); }
    if (b.dataset.drop) { const c = b.dataset.drop; if (drop !== c) { drop = c; return draw(); } if (!/Finished|gone/.test(known[c] || '')) fetch(`${db()}/rooms/${c}.json`, { method: 'PATCH', body: JSON.stringify({ quit: saved()[c].side, turn: 'over' }) }).catch(() => {}); keep(c, null); return lobby(); }
    if (!db()) { msg = 'It needs the database address first.'; return draw(); }
    if (b.dataset.open) return open(b.dataset.open);
    if (b.id === 'new' || b.id === 'join') {
      if (!name) { msg = 'Put your name in first, so they know who it is.'; return draw(); }
      if (b.id === 'new') return setup({}); const c = findCode($('#code').value); if (!c) { msg = 'Codes are six letters and numbers, like K7PQ4M.'; return draw(); } b.disabled = true; visit(c);
    }
  };
}
// following a link or typing a code
async function visit(code) {
  if (saved()[code]) return open(code); let p; const g = gen;
  try { p = await peek(db(), code, 'p'); } catch (e) { return lobby('Couldn\u2019t reach the database. Check your connection and try again.'); }
  if (g !== gen) return; const A = readPlayer(p?.hero), B = readPlayer(p?.foe); if (!A) return lobby(`There\u2019s no match called ${code}.`);
  if (A.v !== RULES) return lobby('That match was made with a different version of the game. Close Skirmish fully and open it again on both phones, then start a new one.');
  if (!B) { if (store.get().name) return setup({ code, foe: A }); return ask(code, A); }
  $('#sheet').innerHTML = `<h1>Who are you?</h1><p>This match already has two players. If you\u2019re one of them, carry on from here.</p><button class="big" data-as="hero">${A.name}</button><button class="big" data-as="foe">${B.name}</button><button id="no">Neither</button>`; $('#sheet').hidden = false;
  $('#sheet').onclick = (e) => { const as = e.target.dataset.as; if (as) { keep(code, { side: as, at: Date.now(), name: (as === 'hero' ? B : A).name }); open(code); } else if (e.target.id === 'no') lobby(); };
}
function ask(code, A) {
  $('#sheet').innerHTML = `<h1>${A.name}</h1><p>wants a fight. What should they call you?</p><div class="row"><input id="name" maxlength="14" autocomplete="off"><button id="ok">Go</button></div>`; $('#sheet').hidden = false;
  $('#sheet').onclick = (e) => { if (e.target.id !== 'ok') return; const n = $('#name').value.replace(/[<>&"'\\]/g, '').trim(); if (n) { store.set({ name: n }); setup({ code, foe: A }); } };
}
// squad and line-up are done: make the room, or take the other place in it
async function enter(goal, b) {
  b.disabled = true; b.textContent = 'Sending\u2026'; const g = gen, me = writePlayer(store.get().name || 'Someone', party, form), code = goal.code || newCode(); let r = null;
  const c = goal.code ? { 'p/foe': me, map: R.pack(R.newMatch(crypto.getRandomValues(new Uint32Array(1))[0] >>> 1, goal.foe, { squad: party, form })), turn: 'kits' } : { made: NOW, 'p/hero': me, turn: 'join' };
  try { r = await fetch(`${db()}/rooms/${code}.json`, { method: 'PATCH', body: JSON.stringify(c) }); } catch (e) { /* below */ }
  if (g !== gen) return; if (r && r.ok) { keep(code, { side: goal.code ? 'foe' : 'hero', at: Date.now(), name: goal.foe?.name || '' }); if (can('setAlerts') && !App.alerts() && !store.get().askedAlerts) { store.set({ askedAlerts: true }); App.setAlerts(true); } if (goal.from) fetch(`${db()}/rooms/${goal.from}.json`, { method: 'PATCH', body: JSON.stringify({ next: code }) }).catch(() => {}); return open(code); }
  if (r && goal.code) return visit(code); lobby(r ? 'The database turned that down. Its rules may not be set up.' : 'Couldn\u2019t reach the database. Check your connection and try again.');
}
function open(code) {
  const m = saved()[code]; gen++; leave(); side = m.side; auto = false; eyed = null; sel = null; mode = null; busy = false; $('#auto').classList.remove('on'); document.body.classList.add('online'); document.body.classList.remove('scouting'); $('#prep').innerHTML = '';
  try { history.replaceState(null, '', '#m=' + code + (location.hash.includes('hq') ? '&hq' : '')); } catch (e) { /* fine */ }
  $('#sheet').innerHTML = '<h1>Skirmish</h1><p>Opening the match\u2026</p><button id="stop">Back</button>'; $('#sheet').hidden = false; $('#sheet').onclick = (e) => { if (e.target.id === 'stop') lobby(); };
  let seated = false, wasMine = null; const here = match = new Match(db(), code, side, m.seen ?? 0, {
    seen: (n) => keep(code, { seen: n }), state: () => { if (match === here && !$('#hud').hidden) title(); },
    phase: (name, board) => {
      if (match !== here) return; if (name === 'gone') return lobby(`Match ${code} isn\u2019t there any more.`); if (name === 'old') return lobby('That match was started before the rules changed, so it can\u2019t carry on. Start a new one.');
      if (name === 'wait') {
        showed(code, 'join');
        $('#sheet').innerHTML = `<h1>${code}</h1><p>Send this to whoever you want to play. It starts when they\u2019ve picked a squad, and you don\u2019t have to wait here.</p>${invite('join')}<button id="copy">Copy code</button> <button id="stop">Back</button>`; $('#sheet').hidden = false;
        $('#sheet').onclick = (e) => { const b = e.target.closest('button'); if (b?.id === 'stop') lobby(); else if (b?.id === 'copy') { if (App) App.copy(code); else navigator.clipboard?.writeText(code).catch(() => {}); b.textContent = 'Copied'; } else if (b) nudge(b); }; return;
      }
      keep(code, { name: match.them }); gen++; S = board; busy = false; sel = null; mode = null; if (seated) { view.me = side; } else { view.seat(side); seated = true; } const d = view.dist, first = $('#hud').hidden; view.load(S); if (!first) view.dist = d; $('#sheet').hidden = true; $('#hud').hidden = false;
      if (name === 'kits') { const kept = store.get().kits || {}; for (const u of heroes()) if (kept[u.kind] && R.LOADOUTS[u.kind]) { R.equip(S, u, kept[u.kind]); view.swap(u); } view.sync(); eyed = null; scouting = heroes()[0]; title(); scout(); }
      else { document.body.classList.remove('scouting'); $('#prep').innerHTML = ''; active = null; view.activeId = null; noted = here.n === 0 && S.cut != null ? { text: aboutOrder() } : null; ui(); }
    },
    play: (ev, op, foreign) => {
      if (op.u != null) view.activeId = op.u; if (foreign && op.k === 'skill' && (op.id === 'trap' || op.id === 'snare')) ev = [{ t: 'say', id: op.u, text: 'Hm hm\u2026' }];   // that's all they get to see
      if (op.k === 'end') { view.paint(new Map()); view.cover(null); view.aim(null); } return act(ev);
    },
    idle: () => {
      if (match !== here) return; busy = false; if (S.over || match.quit) return result();
      if (match.mine) { const u = cur(); if (!u || u.hp <= 0 || !R.isUp(S, u) || (u.ap <= 0 && !u.free)) { const n = R.alive(S, side).filter((q) => R.isUp(S, q)).sort((a, b) => (b.ap > 0) - (a.ap > 0) || b.init - a.init)[0]; if (n) pickUnit(n); } else { view.activeId = u.id; view.lookAt(u); } } else { sel = null; mode = null; }
      if (match.mine && wasMine === false && can('buzz')) App.buzz(); wasMine = match.mine; ui();
    },
  });
}
function result() {
  if ($('#rematch')) return; const g = gen, won = match.quit ? match.quit !== side : (S.over === 'win') === (side === 'hero'), foe = match.them; view.paint(new Map()); view.cover(null); view.aim(null); noted = null; $('#note').hidden = true; $('#actions').innerHTML = ''; $('#info').innerHTML = ''; title();
  setTimeout(() => {
    if (g !== gen || !match) return; const from = match.code;
    $('#sheet').innerHTML = `<h1>${won ? 'Victory' : 'Beaten'}</h1><p>${match.quit ? (won ? `${foe} gave up.` : 'You gave up.') : won ? `${foe}\u2019s squad is down in ${S.round} rounds.` : `${foe} got you in ${S.round} rounds.`}</p><button class="big" id="rematch">Rematch</button><button id="stop">Your matches</button>`; $('#sheet').hidden = false;
    $('#sheet').onclick = (e) => { if (e.target.id === 'stop') lobby(); else if (e.target.id === 'rematch') { const next = cleanCode(match.room.data?.next); if (next) visit(next); else setup({ from }); } };
  }, 900);
}
// how to get the app, and what Android will say about it
function getApp(code) {
  $('#hud').hidden = true; $('#sheet').hidden = false;
  $('#sheet').innerHTML = `<h1>Get the app</h1><p>Android only. On an iPhone or a computer, play in the browser instead: it\u2019s the same game and you can still play each other.</p><a class="big" href="${SITE + APK}" download>Download</a><p>Open the file when it\u2019s done. Android will ask to allow installs from your browser: allow it, go back, and tap Install. If Play Protect says it doesn\u2019t know the app, look for <b>More details</b>, then <b>Install anyway</b>. That\u2019s normal for anything not from the Play Store.</p><button id="web">Play in the browser</button>`;
  $('#sheet').onclick = (e) => { if (e.target.id === 'web') { if (code) visit(code); else lobby(); } };
}
// a link opened in an Android browser could go either way
function either(code) {
  const back = encodeURIComponent(SITE + '#get'); $('#sheet').innerHTML = `<h1>${code}</h1><p>You\u2019ve been sent a match.</p><a class="big blue" href="intent://m/${code}#Intent;scheme=skirmish;package=dev.jake.skirmish;S.browser_fallback_url=${back};end">Open in the app</a><button class="big" id="web">Play in the browser</button><button id="get">Get the app</button>`;
  $('#sheet').onclick = (e) => { if (e.target.id === 'web') visit(code); else if (e.target.id === 'get') getApp(code); };
}
// #m=CODE opens a match
function arrive() { if (location.hash === '#get' && SITE && APK) { S = S || R.newFight(1, FOURSOME, 1); view.load(S); getApp(); return true; } const q = new URLSearchParams(location.hash.slice(1)), code = cleanCode(q.get('m')), a = cleanDb(q.get('db')); if (!code) return false; if (a && !DB) store.set({ db: a }); if (!db()) { lobby('That link is missing the database address.'); return true; } S = S || R.newFight(1, FOURSOME, 1); view.load(S); $('#hud').hidden = true; $('#sheet').hidden = false; if (!App && APK && /Android/.test(navigator.userAgent) && !saved()[code]) either(code); else visit(code); return true; }
if (App) { tellApp(); window.alertsChanged = () => { const b = $('#alerts'), on = can('alerts') && App.alerts(); if (b) { b.textContent = 'Turn alerts: ' + (on ? 'on' : 'off'); b.classList.toggle('on', on); } }; window.openCode = (c) => { const code = cleanCode(c); if (code && !(match && match.code === code)) { if (!db()) lobby(); else visit(code); } }; window.goBack = () => { if (!$('#sheet').hidden && $('#new') && $('#code')) return false; lobby(); return true; }; }
window.addEventListener('hashchange', arrive);

// one finger: tap, or slide the view; two: zoom and turn. A mouse turns with the right button.
const fingers = new Map(); let moved = 0, pinch = null;
const cv = view.renderer.domElement, near = (d) => Math.max(4, Math.min(24, d));
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, turn: e.button === 2 }); if (fingers.size === 1) moved = 0; else { moved = 99; pinch = null; } });
cv.addEventListener('pointermove', (e) => {
  const p = fingers.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
  if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a.x - b.x, a.y - b.y), an = Math.atan2(b.y - a.y, b.x - a.x); if (pinch) { view.dist = near(view.dist * pinch.d / d); let q = an - pinch.an; if (q > Math.PI) q -= 2 * Math.PI; if (q < -Math.PI) q += 2 * Math.PI; view.yaw += q; } pinch = { d, an }; }
  else if (moved > 8) { if (p.turn) { view.yaw -= dx * 0.008; view.pitch = Math.max(0.4, Math.min(1.45, view.pitch + dy * 0.006)); } else view.pan(dx, dy); }
});
const up = (e) => { if (!fingers.delete(e.pointerId)) return; if (e.type === 'pointerup' && moved <= 8 && !fingers.size && S && $('#sheet').hidden) { const u = mine(), aim = u && mode && !scoutingNow() ? R.skillTargets(S, u, mode) : null, t = view.pick(e.clientX, e.clientY, scoutingNow() ? null : u, aim && ((x, y) => aim.some((q) => q.x === x && q.y === y))); if (t) tap(t.x, t.y); } };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', (e) => { view.dist = near(view.dist + e.deltaY * 0.01); e.preventDefault(); }, { passive: false });
window.FACES_ = () => Object.fromEntries(R.LOOKS.map((k) => [k, FACES[k]])); window.GAME = { R, get sel() { return sel; }, view, set depth(d) { depth = d; }, next: advance, get S() { return S; }, get match() { return match; }, get active() { return active; }, tap, fixed(sd, size, quiet) { $('#sheet').hidden = true; document.body.classList.remove('scouting'); $('#prep').innerHTML = ''; gen++; S = R.newFight(sd, party, 1, form, size); view.load(S); busy = false; sel = null; if (!quiet) advance(); return S; } };   // for the tests
if (App) { lobby(); const c = App.code(); if (c) window.openCode(c); } else if (!arrive()) setup();
