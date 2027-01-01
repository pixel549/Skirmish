// The online game as plain text and typed orders, for browsers without 3D (and for Claude to play in). Same matches, same rules.
import * as R from './rules.js';
import { Match, RULES, other, readPlayer, writePlayer } from './match.js';
import { NOW, findCode, newCode, peek } from './net.js';
const $ = (q) => document.querySelector(q), DB = __DB__, KEY = 'skirmish.plain', saved = () => JSON.parse(localStorage[KEY] || '{}');
const keep = (c, v) => { const m = saved(); m[c] = { ...m[c], ...v }; localStorage[KEY] = JSON.stringify(m); };
let m = null, S = null, notes = [], kits = {};
// A series: one code, played over and over. Each finished match points at its rematch through the room's `next` (the same
// field the 3D game's Rematch button uses), and both pages follow it. The score is kept against the first code.
let moving = false;
const root = (c) => saved()[c]?.root || c;
const series = () => { const games = saved()[root(m.code)]?.games || {}, r = Object.values(games); return `Series ${root(m.code)}, game ${saved()[m.code]?.game || 1}. Won ${r.filter((q) => q === 'W').length}, lost ${r.filter((q) => q === 'L').length}.`; };
const put = (t) => { $('#say').textContent = m ? `${series()}\n${t}` : t; }, note = (t) => { notes.push(t); notes = notes.slice(-30); $('#log').textContent = notes.join('\n'); };
const nm = (u) => `${u.id}:${u.kind}`;
// squad as typed: "vanguard:shield, ranger, ..." (kit optional)
function squad() {
  const l = $('#squad').value.toLowerCase().split(/[\s,]+/).filter(Boolean).map((q) => q.split(':')); kits = {};
  for (const [k, id] of l) { if (!R.CLASSES[k]) throw new Error('No such class: ' + k); const L = R.loadoutsOf(k); if (id && !L.some((q) => q.id === id)) throw new Error(`${k} kits: ${L.map((q) => q.id).join(' ')}`); kits[k] = id || L[0].id; }
  const s = Object.keys(kits); if (s.length !== 4) throw new Error('Pick four different classes.'); return s;
}
async function send(code, body) { const r = await fetch(`${DB}/rooms/${code}.json`, { method: 'PATCH', body: JSON.stringify(body) }); if (!r.ok) throw new Error('The database said no.'); }
async function start() { const s = squad(), code = newCode(); await send(code, { made: NOW, 'p/hero': writePlayer($('#name').value, s, R.defaultForm(s)), turn: 'join' }); keep(code, { side: 'hero', kits }); open(code); }
async function join() {
  const code = findCode($('#code').value); if (!code) throw new Error('Codes are six letters and numbers.'); if (saved()[code]) return open(code);
  const p = await peek(DB, code, 'p'), A = readPlayer(p?.hero); if (!A) throw new Error('No match with that code.'); if (p.foe) throw new Error('That match is full.'); if (A.v !== RULES) throw new Error('That match is from a different version.');
  await seat(code, A, squad()); open(code);
}
// take the second place in a room
async function seat(code, A, s) {
  const form = R.defaultForm(s); await send(code, { 'p/foe': writePlayer($('#name').value, s, form), map: R.pack(R.newMatch(crypto.getRandomValues(new Uint32Array(1))[0] >>> 1, A, { squad: s, form })), turn: 'kits' }); keep(code, { side: 'foe', kits });
}
// the squad box as it stands when a game ends is what we take into the next one; if it won't read, keep the last squad
function pick(old) { try { return squad(); } catch (e) { note(`${e.message} Keeping the last squad.`); kits = old; return Object.keys(old); } }
// a match is over: go on to the rematch, making it first if we're the host and no one has yet
async function onward() {
  const code = m.code, { side, kits: mine, game = 1 } = saved()[code], here = m; if (moving) return;
  let next = findCode(here.room.data?.next || ''); if (!next && (side !== 'hero' || !$('#again').checked)) return;
  moving = true;
  try {
    if (!next) {
      next = saved()[code].made || newCode();
      if (!saved()[code].made) { const s = pick(mine); await send(next, { made: NOW, 'p/hero': writePlayer($('#name').value, s, R.defaultForm(s)), turn: 'join' }); keep(next, { side: 'hero', kits }); keep(code, { made: next }); }
      try { await send(code, { next }); } catch (e) { next = findCode(await peek(DB, code, 'next') || ''); if (!next) throw e; }   // someone else named the rematch first
    }
    if (!saved()[next]) { const p = await peek(DB, next, 'p'), A = readPlayer(p?.hero); if (!A || p.foe || A.v !== RULES) throw new Error('Can\u2019t join the rematch.'); await seat(next, A, pick(mine)); }
    keep(next, { root: root(code), game: game + 1 });
    if (m === here) { note(`=== game ${game + 1}, room ${next} ===`); S = null; open(next); }
  } catch (e) { note(e.message + ' Trying again shortly.'); setTimeout(() => { if (m === here) show(); }, 10000); }
  moving = false;
}
function open(code) {
  if (m) m.close(); const { side, kits: mine, seen } = saved()[code]; location.hash = 'm=' + code; let before = null; $('#code').value = code;
  const snap = () => { before = new Map(S.units.map((u) => [u.id, [u.hp, u.x, u.y]])); };
  m = new Match(DB, code, side, seen ?? 0, {
    seen: (n) => keep(code, { seen: n }), state: () => {}, 
    phase: (name, board) => { S = board || S; if (name === 'wait') put(`Match code ${code}. Waiting for someone to join.`); else if (name === 'kits') put(m.chosen ? 'Kits and numbers sent. Waiting for theirs.' : `${m.them} is in. Your speed numbers: ${R.rolls(S, side).join(' ')}. Low acts early, high acts late, the split is the average of all eight in play, and the higher total goes first. Bin one, give out the rest as an order, e.g.: numbers ${Object.entries(R.dealt(S, side)).map((q) => q.join('=')).join(' ')}`); else if (name === 'play') { snap(); show(); } else put(name === 'old' ? 'That match is from before the rules changed.' : 'No such match.'); },
    play: async (ev, op) => { note(`${op.k === 'end' ? '--- end of turn' : nm(R.byId(S, op.u)) + ' ' + op.k + (op.id ? ' ' + op.id : '') + (op.v != null ? ' ' + op.v : '')}${changes(before)}`); snap(); },
    idle: show,
  });
}
const changes = (b) => S.units.map((u) => { const q = b.get(u.id); if (!q) return ` | new ${nm(u)} at ${u.x},${u.y}`; const o = []; if (q[0] !== u.hp) o.push(`${q[0]}>${u.hp}hp${u.hp <= 0 ? ' DOWN' : ''}`); if (q[1] !== u.x || q[2] !== u.y) o.push(`to ${u.x},${u.y}`); return o.length ? ` | ${nm(u)} ${o.join(' ')}` : ''; }).join('');
const CH = { crate: 'C', rock: 'B', wall: 'W', tower: 'T', barrel: 'X', tree: 't', pillar: 'P', stump: 's', rubble: 'r', water: '~', pit: 'O', spikes: '^', ice: 'i', iceblock: 'I' };
const line = (u) => `${nm(u)} ${u.name} ${u.hp}/${u.max ?? u.hpMax ?? '?'}hp at ${u.x},${u.y} ${R.WEAPONS[u.weapon].name}${u.side === m.side ? ` AP ${u.ap}` : ''}${u.ammo != null && R.WEAPONS[u.weapon].ammo ? ` ammo ${u.ammo}` : ''}${R.statuses(S, u).map((q) => ' [' + q.name + ']').join('')}`;
function show() {
  if (S.over || m.quit) {
    const won = m.quit ? m.quit !== m.side : (S.over === 'win') === (m.side === 'hero'), r = root(m.code), games = saved()[r]?.games || {};
    if (!games[m.code]) { keep(r, { games: { ...games, [m.code]: won ? 'W' : 'L' } }); note(`MATCH OVER: ${won ? 'WON' : 'LOST'}`); }
    put(m.quit ? (won ? `${m.them} gave up. WON` : 'I gave up.') : `MATCH OVER: ${won ? 'WON' : 'LOST'}`); return void onward();
  }
  const mine = R.alive(S, m.side), foes = R.alive(S, other(m.side)), out = [`Round ${S.round}. ${m.mine ? 'MY TURN' : m.them + ' to play'}${m.near() ? ' (they are here)' : ''}. Map ${S.W}x${S.D}. Us:`, ...mine.map(line), 'Them:', ...foes.map(line)];
  if (m.mine) for (const u of mine.filter((q) => R.isUp(S, q))) {
    out.push(`-- ${nm(u)}`); for (const v of foes) { const p = R.plan(S, u, v); if (!p.why) { const o = R.odds(S, u, v, {}, p.node || u); out.push(`  a ${v.id}: ${o.hit ?? o.p}% ${o.lo}-${o.hi}${p.node ? ` from ${p.node.x},${p.node.y}` : ''} (${o.why.join(', ')})`); } }
    for (const k of u.skills) { const t = R.skillTargets(S, u, k); if (t.length) out.push(`  s ${k}: ${t.length > 12 ? t.length + ' tiles' : t.map((q) => q.x + ',' + q.y).join(' ')}`); }
    if (R.stanceReady(S, u)) out.push(`  w: ${u.stance}`);
  }
  if (S.cut != null) out.splice(1, 0, `Split ${S.cut}. Order: ${[0, 1, 2, 3].map((i) => `${i === S.slot ? '>' : ''}${R.slotSide(S, i) === m.side ? 'us' : 'them'}(${R.slotUnits(S, i).filter((u) => u.hp > 0).map((u) => nm(u) + (u.num ? '=' + u.num : '')).join(' ')})`).join(' then ')}`);
  put(out.join('\n'));
  let g = '    ' + Array.from({ length: S.W }, (_, x) => String(x).padStart(3)).join('') + '\n'; for (let y = 0; y < S.D; y++) { g += String(y).padStart(3) + ' '; for (let x = 0; x < S.W; x++) { const t = R.tileAt(S, x, y), u = R.unitAt(S, x, y); g += (u ? String(u.id).padStart(3) : ' ' + (t.h || '.') + (t.fire ? '*' : t.o ? CH[t.o] || '?' : t.g ? '"' : ' ')); } g += '\n'; } $('#map').textContent = g;
}
// orders, one a line: "2 a 101" attack, "2 m 4 5" move, "2 s volley 4 5" special, "2 w" stance, "2 r" reload, "end"
async function go() {
  const lines = $('#orders').value.toLowerCase().split(/[\n;]+/).map((q) => q.trim()).filter(Boolean); $('#orders').value = '';
  if (m && m.at === 'kits' && !m.chosen && /^numbers /.test(lines[0] || '')) {
    const n = Object.fromEntries(lines[0].slice(8).trim().split(/[\s,]+/).map((q) => q.split('=')).map(([k, v]) => [k, +v])), left = R.rolls(S, m.side), ks = Object.keys(R.dealt(S, m.side));
    if (!ks.every((k) => { const i = left.indexOf(n[k]); if (i < 0) return false; left.splice(i, 1); return true; })) note('Give each of ' + ks.join(', ') + ' a different one of your numbers.');
    else { await m.ready({ ...saved()[m.code].kits, n }); if (m.at === 'kits') put('Kits and numbers sent. Waiting for theirs.'); }
    $('#done').textContent = `Orders done (${++count})`; return;
  }
  for (const l of lines) {
    if (!m || !m.mine) { note('Not my turn: ' + l); break; } const [a, b, c, d, e] = l.split(/\s+/), u = +a;
    const op = a === 'end' ? { k: 'end' } : b === 'a' ? { k: 'engage', u, v: +c, ...(d ? { aim: d } : {}) } : b === 'm' ? { k: 'move', u, x: +c, y: +d } : b === 's' ? { k: 'skill', u, id: c, x: +d, y: +e } : b === 'w' ? { k: 'stance', u } : b === 'r' ? { k: 'reload', u } : b === 'b' ? { k: 'break', u, x: +c, y: +d } : null;
    if (!op || !m.send(op)) note('Can\u2019t: ' + l); for (let i = 0; i < 100 && (m.pumping || m.playing); i++) await new Promise((r) => setTimeout(r, 20));
  }
  $('#done').textContent = `Orders done (${++count})`;
}
let count = 0;
const safe = (f) => async () => { try { await f(); } catch (e) { put(e.message); } };
$('#start').onclick = safe(start); $('#join').onclick = safe(join); $('#go').onclick = safe(go); $('#kitlist').textContent = Object.keys(R.CLASSES).map((k) => `${k}: ${R.loadoutsOf(k).map((q) => q.id).join(' ')}`).join(' \u00B7 ');
{ const c = findCode(location.hash.replace('#m=', '')); if (c) { $('#code').value = c; if (saved()[c]) { $('#squad').value = Object.entries(saved()[c].kits).map((q) => q.join(':')).join(', '); open(c); } } }
window.PLAIN = { get m() { return m; }, get S() { return S; } };
