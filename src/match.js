// One online match: keeps our board in step with the room. No screens here; it calls on:
//   phase(name, S)   'gone' | 'wait' (for someone to join) | 'kits' | 'play' (S is the board to show)
//   play(events, op, theirs)  act this out; resolves when done
//   idle()           nothing left to act out: let the player play, or show the result
//   seen(n), state(text)
// How it's stored: every move is one write of { log/m0007: the move, board: '8|<whole board>' }. Moves are what gets acted
// out; the board is the truth, so if two phones ever disagree the board wins. turns/a and turns/b hold the board as each
// player was last handed the turn, which is where a replay begins (two turns in a row by one player count as one).
import * as R from './rules.js';
import { Room, NOW } from './net.js';
// both phones must play by the same rules: raise this whenever rules.js changes what a move does
export const RULES = 2;
const slot = (n) => 'm' + String(n).padStart(4, '0');
export const other = (side) => (side === 'hero' ? 'foe' : 'hero');
// everything below comes from someone else's phone, so check it before using it
export function readPlayer(text) {
  try {
    const o = JSON.parse(text), K = Object.keys(R.CLASSES), squad = o.s; if (!Array.isArray(squad) || squad.length !== 4 || new Set(squad).size !== 4 || !squad.every((k) => K.includes(k))) return null;
    const form = {}, used = new Set(); for (const k of squad) { const [x, y] = o.f[k]; if (![x, y].every((q) => Number.isInteger(q) && q >= 0 && q < R.FORM) || used.has(x + ',' + y)) return null; used.add(x + ',' + y); form[k] = [x, y]; }
    return { v: o.v || 1, name: String(o.n || 'Someone').replace(/[<>&"'\\]/g, '').slice(0, 14) || 'Someone', squad, form };
  } catch (e) { return null; }
}
export const writePlayer = (name, squad, form) => JSON.stringify({ v: RULES, n: name, s: squad, f: form });
const board = (text) => { if (typeof text !== 'string') return null; const i = text.indexOf('|'), body = text.slice(i + 1); if (i < 1 || /[<>&\\]/.test(body)) return null; try { return { n: +text.slice(0, i), text: body, S: R.unpack(body) }; } catch (e) { return null; } };
const parse = (text) => { try { const o = JSON.parse(text); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };

export class Match {
  constructor(db, code, side, seen, on) {
    Object.assign(this, { code, side, on, seen, S: null, n: 0, at: null, run: 0, pumping: false, playing: null, here: false, resyncs: 0 }); let was;
    this.room = new Room(db, code, {
      onChange: () => { const v = this.room.data?.on?.[other(side)]; if (was !== undefined && v !== was) { const fresh = !this.near(); this.heard = v ? Date.now() : 0; if (v && fresh) this.beat(); on.state(this.note || ''); } was = v ?? null; this.pump(); },
      onClash: () => { this.at = null; this.S = null; this.seen = Infinity; this.run++; this.pumping = false; this.room.data = undefined; this.room.listen(); },
      onState: (t) => { this.note = t; on.state(t); },
    });
    this.url = `${db}/rooms/${code}/on/${side}.json`; this.beat(); this.timer = setInterval(() => { if (document.visibilityState === 'visible') this.beat(); on.state(this.note || ''); }, 20000);
    this.bye = () => fetch(this.url, { method: 'PUT', body: '0', keepalive: true }).catch(() => {}); this.vis = () => (document.visibilityState === 'visible' ? this.beat() : this.bye()); document.addEventListener('visibilitychange', this.vis);
  }
  near() { return !!this.heard && Date.now() - this.heard < 50000; }
  beat() { fetch(this.url, { method: 'PUT', body: JSON.stringify(NOW) }).catch(() => {}); }
  close() { this.shut = true; this.run++; clearInterval(this.timer); document.removeEventListener('visibilitychange', this.vis); this.bye(); this.room.close(); }
  player(side) { return readPlayer(this.room.data?.p?.[side]); }
  get them() { return this.player(other(this.side))?.name || 'Someone'; }
  // made by an earlier version, with other rules: its result can be looked at, but it can't be played on
  get old() { return this.player('hero')?.v !== RULES; }
  get chosen() { return this.sent || !!this.room.data?.kits?.[this.side]; }
  get quit() { return this.room.data?.quit || null; }
  get mine() { return this.at === 'play' && !this.pumping && !this.S.over && !this.quit && this.S.side === this.side; }
  // more of their moves still to watch
  get behind() { return !!this.room.data?.log?.[slot(this.n)]; }
  phase(name, S) { if (this.at === name) return; this.at = name; this.on.phase(name, S); }
  ready(kits) { return this.room.patch({ ['kits/' + this.side]: JSON.stringify(kits) }).then((ok) => { this.sent = ok; }); }
  resign() { return this.room.patch({ quit: this.side, turn: 'over' }); }
  // the board before anyone has moved
  opening() { const d = this.room.data, s = board('0|' + d.map).S; R.openMatch(s, { hero: parse(d.kits.hero), foe: parse(d.kits.foe) }); return s; }
  load(b) { this.run++; this.pumping = false; this.playing = null;   // whatever was being acted out is dropped, and may never finish
    this.S = b.S; this.n = b.n; this.at = null; this.phase('play', this.S); }
  // stop watching and go straight to how things stand
  skip() { const b = board(this.room.data?.board); if (b) { this.load(b); this.saw(); this.pump(); } }
  saw() { if (this.n > this.seen || this.seen === Infinity) { this.seen = this.n; } this.on.seen(this.n); }
  begin() {
    const d = this.room.data, now = board(d.board), marks = [d.turns?.a, d.turns?.b].map(board).filter(Boolean).sort((a, b) => a.n - b.n);
    if (now && (this.seen >= now.n || this.old)) return this.load(now);
    const from = marks.filter((m) => m.n <= this.seen).pop() || marks.find((m) => m.n > 0) || { n: 0, S: this.opening() };
    // catch up quietly to the last thing this phone showed
    while (from.n < this.seen && d.log?.[slot(from.n)]) R.act(from.S, parse(d.log[slot(from.n++)])); this.load(from);
  }
  async pump() {
    if (this.pumping || this.shut) return; const d = this.room.data; if (d === undefined) return;
    if (!d || !d.p?.hero) return this.phase('gone'); if (this.old && d.turn !== 'over') return this.phase('old'); if (!d.p.foe || !d.map) return this.phase('wait');
    if (!d.kits?.hero || !d.kits?.foe) { const b = board('0|' + d.map); return b ? this.phase('kits', b.S) : this.phase('gone'); }
    if (!this.S) { this.begin(); if (d.turn === 'kits') this.room.patch({ turn: this.S.first }); }
    const run = this.run; this.pumping = true;
    if (this.playing) await this.playing;
    while (run === this.run) {
      const text = this.room.data.log?.[slot(this.n)]; if (!text) break;
      const op = parse(text), ev = R.act(this.S, op); this.n++; const p = this.playing = this.on.play(ev, op, (R.byId(this.S, op.u) || {}).side === other(this.side)); await p; if (run !== this.run) return; this.playing = null; this.saw();
    }
    if (run !== this.run) return; const b = board(this.room.data.board);
    if (b && b.n === this.n && b.text !== R.pack(this.S)) { this.resyncs++; this.load(b); return this.pump(); }
    if (b && b.n > this.n) { this.pumping = false; clearTimeout(this.gap); this.gap = setTimeout(() => { const c = board(this.room.data?.board); if (!this.shut && !this.pumping && c && c.n > this.n) { this.resyncs++; this.load(c); this.pump(); } }, 2000); return; }
    this.pumping = false; this.on.idle();
  }
  // our own move
  send(op) {
    if (!this.mine) return false; const was = R.pack(this.S), side = this.S.side, ev = R.act(this.S, op), now = R.pack(this.S); if (now === was) return false;
    const n = this.n++, full = this.n + '|' + now, c = { ['log/' + slot(n)]: JSON.stringify(op), board: full };
    if (this.S.over) c.turn = 'over'; else if (this.S.side !== side) c.turn = this.S.side; if (this.S.side !== side) c['turns/' + (this.S.turns % 2 ? 'a' : 'b')] = full;
    this.room.patch(c); this.saw(); const run = this.run, p = this.playing = this.on.play(ev, op, false); this.pumping = true;
    p.then(() => { if (run !== this.run) return; this.playing = null; this.pumping = false; this.pump(); }); return true;
  }
}
