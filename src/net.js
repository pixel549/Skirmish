// A room in a Firebase Realtime Database, over plain web requests: no login, no library.
// Room.data mirrors rooms/<CODE> and stays current while open. patch() queues a change and keeps trying until it's in.
const HOST = /^https:\/\/[a-z0-9-]+\.(firebaseio\.com|[a-z0-9-]+\.firebasedatabase\.app)$/, LOCAL = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/;
export function cleanDb(text) { const t = String(text || '').trim().replace(/\/+$/, ''); return HOST.test(t) || LOCAL.test(t) ? t : null; }
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // no 0/O, 1/I/L
export const cleanCode = (t) => { const c = String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === 6 && [...c].every((q) => LETTERS.includes(q)) ? c : null; };
// the code in whatever someone pasted: the code itself, a link, or the whole message
export const findCode = (t) => { const s = String(t || ''), m = s.match(/[#&]m=([A-Za-z0-9]{6})\b/) || s.match(/code\s+([A-Za-z0-9]{6})\b/i); return cleanCode(m ? m[1] : s); };
export const newCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map((n) => LETTERS[n % LETTERS.length]).join('');
export const NOW = { '.sv': 'timestamp' };
export async function peek(db, code, path) { const r = await fetch(`${db}/rooms/${code}/${path}.json`); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }

export class Room {
  // onChange(): data has moved on. onClash(): something we sent was turned down, so our copy is wrong. onState(text)
  constructor(db, code, { onChange, onClash, onState }) {
    Object.assign(this, { url: `${db}/rooms/${code}.json`, code, data: undefined, onChange, onClash, onState, out: [], busy: false, shut: false, tries: 0 });
    this.wake = () => { if (document.visibilityState === 'visible' && !this.shut) { this.listen(); this.flush(); } };
    document.addEventListener('visibilitychange', this.wake); window.addEventListener('online', this.wake); this.listen();
  }
  close() { this.shut = true; this.es?.close(); clearTimeout(this.again); clearTimeout(this.retry); document.removeEventListener('visibilitychange', this.wake); window.removeEventListener('online', this.wake); }
  // the first message is the whole room, so listening again is also how to catch up
  listen() {
    this.es?.close(); clearTimeout(this.again); const es = this.es = new EventSource(this.url);
    const put = (merge) => (e) => { if (es !== this.es || this.shut) return; const m = JSON.parse(e.data); if (!m) return; this.tries = 0; this.write(m.path, m.data, merge); this.live = true; this.tell(); this.onChange(); };
    es.addEventListener('put', put(false)); es.addEventListener('patch', put(true));
    const lost = () => { if (es !== this.es || this.shut) return; es.close(); this.live = false; this.tell(); this.again = setTimeout(() => this.listen(), Math.min(20000, 1000 * 2 ** this.tries++)); };
    es.addEventListener('cancel', lost); es.addEventListener('auth_revoked', lost); es.onerror = lost;
  }
  write(path, value, merge) {
    const at = path.split('/').filter(Boolean);
    if (merge) { for (const k in value) this.write(path + '/' + k, value[k], false); return; }
    if (!at.length) { this.data = value; return; }
    let o = this.data ||= {}; for (const k of at.slice(0, -1)) o = o[k] && typeof o[k] === 'object' ? o[k] : (o[k] = {});
    if (value === null) delete o[at[at.length - 1]]; else o[at[at.length - 1]] = value;
  }
  // changes: { 'path/inside/room': value }, all or nothing
  patch(changes) { return new Promise((done) => { this.out.push({ changes, done }); this.flush(); }); }
  async flush() {
    if (this.busy || this.shut || !this.out.length) return; this.busy = true; clearTimeout(this.retry); const { changes, done } = this.out[0]; let ok = false, no = false;
    try { const r = await fetch(this.url, { method: 'PATCH', body: JSON.stringify(changes), keepalive: true }); ok = r.ok; no = r.status === 401 || r.status === 403 || r.status === 400; } catch (e) { /* offline: try again */ }
    this.busy = false; if (this.shut) return;
    if (ok) { this.out.shift(); this.fails = 0; done(true); this.tell(); this.flush(); }
    else if (no) { const all = this.out; this.out = []; this.fails = 0; all.forEach((q) => q.done(false)); this.tell(); this.onClash(changes); }
    else { this.fails = (this.fails || 0) + 1; this.tell(); this.retry = setTimeout(() => this.flush(), Math.min(15000, 800 * 2 ** this.fails)); }
  }
  tell() { this.onState(this.fails ? 'Not sent yet, trying again' : this.live === false ? 'Reconnecting' : ''); }
}
