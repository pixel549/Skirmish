// The 3D picture: tiles, scenery, the figures (cast.js), and acting out what rules.js says happened.
import { THREE, Part, hex, free } from './kit.js';
import { Figure, loose } from './cast.js';
import * as R from './rules.js';
import { paper, flat, InkPass, shared, SUN, SUN_POWER, MAXU } from './ink.js';

export const HATCH = 0x2b4fa3;   // tiles in this colour are drawn as pen strokes
export const HS = 0.55;   // height of one level
// each kind of map is printed in its own few inks
const BIOMES = {
  wild: { bg: 0xf3c14f, bg2: 0xf9dc8c, ink: 0x1c2440, shade: 0x6f8fb4, ground: [0x9cc255, 0x8db54b], side: 0xc9703f, deep: 0x9c4c38, leaf: [0x2f8f6b, 0x3fa878], rock: 0xe6dcc0, wood: 0xd98a45, wall: 0xeadfc4, deco: 0xf7e9a0, water: 0x3f9fc4 },
  mire: { bg: 0x4fb0a2, bg2: 0x86cdb8, ink: 0x25153a, shade: 0x8a78b4, ground: [0xb3b65a, 0xa5a950], side: 0x7d5583, deep: 0x573a6b, leaf: [0x8a4f8f, 0xa9639f], rock: 0xd4cfc4, wood: 0xb9774e, wall: 0xcfc6cf, deco: 0xf08a6c, water: 0x2f7f86 },
  ruin: { bg: 0xe8694c, bg2: 0xf4977a, ink: 0x26163c, shade: 0x8b82c4, ground: [0xdccbd6, 0xcdbacb], side: 0x8d6aa3, deep: 0x634a84, leaf: [0x3f8f8a, 0x57a89a], rock: 0xf0e4d2, wood: 0xc9854f, wall: 0xf3e3cc, deco: 0x9d86b8, water: 0x4a86b8 },
  town: { bg: 0x57b3cf, bg2: 0x93d1de, ink: 0x2a1a2c, shade: 0x94809f, ground: [0xf2cf95, 0xe8c086], side: 0xc4593f, deep: 0x8f3c3a, leaf: [0x4f9a5a, 0x68b06a], rock: 0xe4dccb, wood: 0xd17f3f, wall: 0xf8ecd4, deco: 0xd99a5f, water: 0x3f8fb4 },
};
// scenery shapes, standing on y; print() merges them
const cubes = new THREE.BoxGeometry(1, 1, 1), mats = new Map(), shade = hex;
function mat(c) { let m = mats.get(c); if (!m) mats.set(c, m = new THREE.MeshBasicMaterial({ color: c })); return m; }
function put(g, c, x, y, z, to) { const m = new THREE.Mesh(g, mat(c)); m.position.set(x, y, z); to.add(m); return m; }
function blk(w, h, d, c, x, y, z, to) { const m = put(cubes, c, x, y + h / 2, z, to); m.scale.set(w, h, d); return m; }
const cyl = (a, b, h, c, x, y, z, to, n = 10) => put(new THREE.CylinderGeometry(a, b, h, n), c, x, y + h / 2, z, to), cone = (r, h, c, x, y, z, to) => cyl(0.001, r, h, c, x, y, z, to, 5);
function group(to, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); to.add(g); return g; }
function bake(root) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), p = new Part(), old = [];
  root.traverse((m) => { if (m.isMesh) { const g = m.geometry.clone().applyMatrix4(inv.clone().multiply(m.matrixWorld)); p.add(g, m.material.color); g.dispose(); old.push(m); } });
  root.clear(); if (p.l.length) root.add(p.mesh(null));
}
const PAD = new THREE.PlaneGeometry(0.96, 0.96);
// the cover marker: a shield, half filled or full
function badge(full) {
  const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'), sh = () => { g.beginPath(); g.moveTo(14, 14); g.lineTo(82, 14); g.lineTo(82, 48); g.quadraticCurveTo(78, 76, 48, 90); g.quadraticCurveTo(18, 76, 14, 48); g.closePath(); };
  sh(); g.fillStyle = '#fbf0d9'; g.fill(); g.save(); g.clip(); g.fillStyle = '#1f7ae0'; g.fillRect(0, 0, full ? 96 : 48, 96); g.restore(); sh(); g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = '#1f1830'; g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function starShape(n, inner, jag = 0) { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, r = i % 2 ? inner : 1 - jag * ((i * 7) % 5) / 5; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(s); }
// tile highlight: a bold frame with a pale fill, or diagonal pen strokes for "you can get there, but not attack"
function padTexture(hatch) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.beginPath(); g.roundRect(9, 9, 110, 110, 18); g.fillStyle = hatch ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.6)'; g.fill();
  if (hatch) { g.save(); g.clip(); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 8; for (let i = -128; i < 128; i += 25) { g.beginPath(); g.moveTo(i, 128); g.lineTo(i + 128, 0); g.stroke(); } g.restore(); }
  else { g.strokeStyle = '#fff'; g.lineWidth = 10; g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.generateMipmaps = true; return t;
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// how far a thing on a tile lifts (or sinks) whoever stands there, in world units
const LIFT = { ice: -0.02, crate: HS, rock: HS * 0.95, wall: HS * 2, tower: HS * 3, stump: 0.2, rubble: 0.08, water: -0.34, pit: -HS * 2, spikes: 0.04, oil: 0.01, ballista: 0, cache: 0 };
// one flame, shared by every fire
function flameMesh() {
  const p = new Part(); for (const [x, z, h, k] of [[0, 0, 0.8, 1], [0.2, 0.1, 0.5, 0.8], [-0.18, 0.12, 0.56, 0.8], [0.05, -0.2, 0.45, 0.7]]) p.horn([[x, 0, z], [x * 1.2 + 0.03, h * 0.35, z], [x * 0.6 - 0.03, h * 0.75, z], [x * 0.9 + 0.05, h, z]], 0.17 * k, 0.01, 0xff7a1a).ball(0.12 * k, 0xffd23a, x, 0.1, z + 0.09 * k, 1, 1.5, 0.8);
  return p.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }));
}
export class View {
  constructor(host, labels) {
    this.host = host; this.labels = labels; this.targets = new Map();
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    this.dpr = Math.min(2, window.devicePixelRatio || 1); r.setPixelRatio(this.dpr); host.appendChild(r.domElement);
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false;   // scenery only, redrawn when it changes
    this.ink = new InkPass(r); this.look = { fig: paper({ fig: true }), ground: paper({ grid: true }), prop: paper(), water: paper({ water: true }) };
    this.look.scrap = paper(); this.look.scrap.depthWrite = false;   // too small for ink lines
    this.flame = flameMesh(); this.pads = [padTexture(false), padTexture(true)]; this.badge = [badge(false), badge(true)]; this.shake = 0; this.slow = 0; this.quick = 0;
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200);
    this.me = 'hero'; this.loads = 0; this.yaw = 0.32; this.pitch = 0.88; this.dist = 24; this.focus = new THREE.Vector3(); this.want = new THREE.Vector3();
    this.scene = null; this.actors = new Map(); this.tweens = []; this.speed = 1;
    this.clock = new THREE.Clock();
    new ResizeObserver(() => this.resize()).observe(host); this.resize();
    r.setAnimationLoop(() => this.frame());
  }
  resize() {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1;
    this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(w, h, false); this.ink.size(w, h, this.dpr); this.renderer.domElement.style.width = w + 'px'; this.renderer.domElement.style.height = h + 'px';
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  wx(x) { return x - (this.W - 1) / 2; }
  wz(y) { return y - (this.D - 1) / 2; }
  // the picture's own copy of the board: rules.js runs ahead of what has been acted out so far
  tile(x, y) { return this.seen[x + y * this.W]; }
  ground(x, y) { return new THREE.Vector3(this.wx(x), this.tile(x, y).h * HS, this.wz(y)); }
  top(x, y) { const p = this.ground(x, y); p.y += LIFT[this.tile(x, y).o] || 0; return p; }

  // me: whose side the player is on. They're always blue, and nearest the camera.
  seat(me) { this.me = me; this.yaw = 0.32 + (me === 'foe' ? Math.PI : 0); }
  load(state) {
    this.loads++;
    if (this.gauges) this.gauges.forEach((g) => g.tag.remove()); this.gauges = new Map(); this.dropped = new Map(); this.marks = new Map();
    this.state = state; this.W = state.W; this.D = state.D; this.R = Math.hypot(this.W, this.D) / 2; this.seen = state.map.map((t) => ({ ...t })); shared.uGrid.value.set(this.W % 2 ? 0.5 : 0, this.D % 2 ? 0.5 : 0);
    const wx = (x) => this.wx(x), wz = (y) => this.wz(y); this.home = Math.max(13, Math.min(24, 24 * 11 / this.W)); this.dist = this.home;
    if (this.scene) { this.actors.forEach((a) => a.a.burn(null)); this.objects.forEach((g) => { if (g.userData.fire) g.remove(g.userData.fire); }); this.scene.traverse((o) => { if (o.geometry && o.geometry !== PAD) o.geometry.dispose(); }); }
    this.actors.forEach((a) => a.tag.remove()); this.actors.clear(); this.tweens = [];
    const B = BIOMES[state.biome], scene = this.scene = new THREE.Scene();
    this.B = B; this.ink.palette(B); shared.uInk.value.setHex(B.ink); shared.uShade.value.setHex(B.shade);
    document.documentElement.style.setProperty('--bg', '#' + B.bg.toString(16).padStart(6, '0'));
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a90, 1.7));
    const sun = this.sun = new THREE.DirectionalLight(0xffffff, SUN_POWER); sun.position.copy(SUN).multiplyScalar(20); scene.add(sun);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -this.R - 1, right: this.R + 1, top: this.R + 1, bottom: -this.R - 1, near: 2, far: 42 });
    this.objects = new Map(); this.tiles = []; this.slab = null; this.land();
    for (let y = 0; y < this.D; y++) for (let x = 0; x < this.W; x++) {
      this.dress(x, y); const pad = new THREE.Mesh(PAD, flat({ map: this.pads[0] })), t = this.tile(x, y);
      pad.rotation.x = -Math.PI / 2; pad.position.set(wx(x), t.h * HS + Math.max(-0.2, LIFT[t.o] || 0) + 0.02, wz(y)); pad.visible = false; scene.add(pad); this.tiles.push({ x, y, pad });
    }
    this.ring = new THREE.Mesh(starShape(12, 0.8), flat({ color: 0xfff3c8 }));
    this.ring.rotation.x = -Math.PI / 2; this.ring.scale.setScalar(0.56); this.ring.renderOrder = 2; scene.add(this.ring);
    for (const u of state.units) this.addUnit(u);
    this.shields = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), flat({ map: this.badge[0], depthTest: false })); m.renderOrder = 9; m.visible = false; scene.add(m); this.shields.push(m); }
    this.focus.set(0, 0, 0); this.want.copy(this.focus); this.resume(state);
  }
  // a board that's already been fought over: bodies, flames, traps and damage as they were left
  resume(s) {
    for (const m of this.actors.values()) { if (m.u.hp <= 0) { m.a.dead = 9; m.base.visible = false; } else if (m.u.burn) this.alight(m); if (m.u.unarmed && m.a.handR) m.a.handR.visible = false; }
    for (const t of s.traps || []) if (t.side === this.me) this.mark({ k: 't' + t.x + ',' + t.y, x: t.x, y: t.y, kind: t.kind });
    for (const c of s.charges || []) this.mark({ k: 'c' + c.x + ',' + c.y, x: c.x, y: c.y, kind: 'charge' });
    for (const d of s.drops || []) this.spear(d);
    s.map.forEach((t, i) => { if (t.o && t.hp != null && R.OBJ[t.o].hp) this.gauge(i % this.W, Math.floor(i / this.W), t.hp, R.OBJ[t.o].hp); });
  }
  // enemy traps a Trapper has got close enough to notice; once seen, they stay on show
  spy() { if (this.state) for (const t of this.state.traps || []) if (t.side !== this.me && !this.marks.has('t' + t.x + ',' + t.y) && R.knows(this.state, this.me, t)) this.mark({ k: 't' + t.x + ',' + t.y, x: t.x, y: t.y, kind: t.kind }); }
  mark(e) { const g = group(this.scene); g.position.copy(this.top(e.x, e.y)); if (e.kind === 'charge') { for (const x of [-0.12, 0, 0.12]) cyl(0.055, 0.055, 0.34, 0xe2392b, x, 0, 0, g, 8); blk(0.42, 0.08, 0.16, 0x3a3350, 0, 0.12, 0, g); cyl(0.09, 0.09, 0.05, 0xffd23a, 0, 0.34, 0, g, 10); } else { blk(0.6, 0.03, 0.6, 0x3a3350, 0, 0, 0, g); if (e.kind === 'trap') for (const [x, z] of [[-0.15, -0.15], [0.15, 0.15], [-0.15, 0.15], [0.15, -0.15]]) cone(0.07, 0.17, 0xcfdbe8, x, 0.02, z, g); else { blk(0.8, 0.025, 0.04, 0xffd23a, 0, 0.12, 0, g); for (const x of [-0.38, 0.38]) cyl(0.03, 0.03, 0.2, 0xd98a45, x, 0, 0, g, 6); } } this.print(g, this.look.prop); this.marks.set(e.k, g); }
  spear(e) { const w = loose('spear', this.look.fig); w.position.copy(this.top(e.x, e.y)); w.position.y += 0.62; w.rotation.set(Math.PI - 0.28, 0, 0.2); this.scene.add(w); this.dropped.set(e.id, w); }
  alight(m) { const f = this.flame.clone(); f.scale.setScalar(0.75); f.position.set(0, 0.45, -0.12); m.a.burn(f); }
  // merge a group and give it the printed look
  print(g, material) {
    bake(g);
    g.traverse((m) => { if (m.isMesh) { m.material = material; m.castShadow = m.receiveShadow = true; } });
  }
  // a small HP bar over scenery that's been hurt
  gauge(x, y, hp, max) {
    const k = R.key(x, y), old = this.gauges.get(k); if (old) { old.tag.remove(); this.gauges.delete(k); } if (!(hp > 0 && hp < max)) return;
    const tag = document.createElement('div'); tag.className = 'tag thing'; tag.innerHTML = '<i></i>'; tag.firstChild.style.setProperty('--hp', Math.round(hp / max * 100) + '%'); this.labels.appendChild(tag);
    const o = this.tile(x, y).o; this.gauges.set(k, { tag, at: this.ground(x, y).add(new THREE.Vector3(0, { tower: 2.2, tree: 1.9, pillar: 1.9, wall: 1.3 }[o] || 0.75, 0)) });
  }
  // the board itself: ground, water and loose bits. Built again if a spell reshapes it.
  land() {
    if (this.slab) { this.scene.remove(this.slab); free(this.slab); } const B = this.B, slab = this.slab = group(this.scene), ground = group(slab), pond = group(slab), deco = group(slab);
    for (let y = 0; y < this.D; y++) for (let x = 0; x < this.W; x++) {
      const r = R.rng(this.state.seed ^ (x * 7919 + y * 104729)), t = this.tile(x, y), top = t.h * HS, c = B.ground[(x + y) % 2], X = this.wx(x), Z = this.wz(y);
      // a slab torn out of the ground: its rim hangs down unevenly
      const rim = x === 0 || y === 0 || x === this.W - 1 || y === this.D - 1, hang = 0.75 + (rim ? r() * 1.0 : 0.5);
      blk(1, hang, 1, B.deep, X, -0.55 - hang, Z, ground);
      if (t.o === 'pit') blk(1, 0.12, 1, B.ink, X, top - HS * 2 - 0.12, Z, ground);
      else if (t.o === 'water' || t.o === 'ice') blk(1, 0.35, 1, B.water, X, -0.55, Z, pond);
      else { blk(1, 0.55 + top - 0.16, 1, B.side, X, -0.55, Z, ground); blk(1, 0.16, 1, c, X, top - 0.16, Z, ground); if (!t.o && !t.g && r() < 0.16) this.scrap(deco, X + (r() - 0.5) * 0.5, top, Z + (r() - 0.5) * 0.5, r, this.state.biome, B); }
    }
    this.print(ground, this.look.ground); this.print(pond, this.look.water); this.print(deco, this.look.scrap); deco.traverse((m) => { m.castShadow = false; m.renderOrder = 1; }); this.renderer.shadowMap.needsUpdate = true;
  }
  // (re)build whatever is on a tile, from this.seen
  dress(x, y) {
    const k = R.key(x, y), t = this.tile(x, y), old = this.objects.get(k); if (old) { this.scene.remove(old); old.traverse((m) => m.isMesh && !m.userData.shared && m.geometry.dispose()); this.objects.delete(k); }
    if ((!t.o || t.o === 'water' || t.o === 'pit') && !t.g && !t.fire && !t.ash && !t.smoke) return;
    const n = x * 13 + y * 5, g = group(this.scene, this.wx(x), t.h * HS, this.wz(y)), inner = group(g); this.objects.set(k, g);
    if (t.g || (t.ash && !t.o)) {   // blades have no ink of their own: too thin, they'd turn black
      const tufts = group(g), burnt = !t.g; blk(0.94, 0.015, 0.94, burnt ? shade(this.B.side, 0.55) : shade(this.B.leaf[0], 0.95), 0, 0, 0, tufts);
      for (let i = 0; i < (burnt ? 5 : 18); i++) { const a = n + i * 2.4, q = 0.08 + (i % 6) * 0.07, m = cone(burnt ? 0.05 : 0.075, burnt ? 0.12 : 0.42 + (i * 7 % 4) * 0.07, burnt ? this.B.ink : [this.B.leaf[1], shade(this.B.leaf[1], 1.3), this.B.deco][i % 3], Math.sin(a) * q, 0, Math.cos(a) * q, tufts); m.rotation.z = -Math.sin(a) * 0.3; m.rotation.x = Math.cos(a) * 0.3; }
      this.print(tufts, this.look.scrap); tufts.traverse((m) => { m.renderOrder = 1; });
    }
    if (t.o && t.o !== 'water' && t.o !== 'pit') { this.prop(inner, t.o, n, this.B); this.print(inner, t.o === 'oil' ? this.look.scrap : this.look.prop); if (t.o === 'oil') inner.traverse((m) => { m.renderOrder = 1; }); }
    if (t.smoke > 0) { const c = group(g); for (let i = 0; i < 4; i++) { const a = n + i * 1.7; put(new THREE.IcosahedronGeometry(0.34 + (i % 3) * 0.07, 1), i % 2 ? 0xd8d4e4 : 0xb8b2ca, Math.sin(a) * 0.24, 0.35 + (i * 5 % 4) * 0.22, Math.cos(a) * 0.24, c); } this.print(c, this.look.prop); }
    if (t.fire > 0) { const f = this.flame.clone(); f.userData.shared = true; f.userData.fire = n; f.position.y = Math.max(0, t.o && t.o !== 'tower' ? (LIFT[t.o] || 0) * 0.6 : 0); g.add(f); g.userData.fire = f; }
  }
  prop(g, o, n, B) {
    g.rotation.y = ['wall', 'tower', 'spikes', 'ice', 'iceblock'].includes(o) ? 0 : ((n * 37) % 10 - 5) * 0.05;
    if (o === 'crate') { blk(0.76, HS - 0.02, 0.76, B.wood, 0, 0, 0, g); for (const y of [0, HS - 0.13]) blk(0.86, 0.13, 0.86, shade(B.wood, 0.72), 0, y, 0, g); blk(0.13, HS - 0.04, 0.82, shade(B.wood, 0.72), 0, 0, 0, g); blk(0.6, 0.02, 0.6, shade(B.wood, 1.12), 0, HS - 0.01, 0, g); }
    else if (o === 'barrel') { cyl(0.24, 0.24, 0.72, 0xe2392b, 0, 0, 0, g, 12); cyl(0.31, 0.31, 0.42, 0xe2392b, 0, 0.15, 0, g, 12); for (const y of [0.1, 0.52]) cyl(0.325, 0.325, 0.09, 0x3a3350, 0, y, 0, g, 12); for (let i = 0; i < 4; i++) { const h = group(g, 0, 0.36, 0); h.rotation.y = i * Math.PI / 2; const d = blk(0.17, 0.17, 0.04, 0xffd23a, 0, 0, 0.31, h); d.rotation.z = Math.PI / 4; d.position.y = 0; } }
    else if (o === 'rock') { const m = put(new THREE.CylinderGeometry(0.33, 0.47, HS * 0.95, 7, 1), B.rock, 0, HS * 0.475, 0, g); m.rotation.y = n; for (const [r0, x, y, z, k] of [[0.25, 0.32, 0.13, 0.2, 0.9], [0.19, -0.33, 0.1, 0.22, 1.05], [0.17, -0.2, 0.12, -0.34, 0.9]]) { const m = put(new THREE.DodecahedronGeometry(r0, 0), shade(B.rock, k), x, y, z, g); m.rotation.set(n, n * 2, n * 3); } }
    else if (o === 'rubble') { for (let i = 0; i < 7; i++) { const a = n + i * 2.1, q = 0.14 + (i % 3) * 0.12, r0 = 0.09 + (i * 5 % 4) * 0.022, m = put(new THREE.DodecahedronGeometry(r0, 0), shade(B.rock, 0.82 + (i % 3) * 0.1), Math.sin(a) * q, r0 * 0.5, Math.cos(a) * q, g); m.rotation.set(a, i, a * 2); } }
    else if (o === 'ice') { blk(0.98, 0.3, 0.98, 0xc4f0fa, 0, -0.32, 0, g); for (const [x, z, a] of [[-0.2, 0.1, 0.5], [0.22, -0.15, 0.7]]) { const m = blk(0.34, 0.012, 0.035, 0xffffff, x, -0.02, z, g); m.rotation.y = a; } }
    else if (o === 'iceblock') { blk(0.9, 1.0, 0.9, 0x9fe0f4, 0, 0, 0, g); blk(0.72, 0.2, 0.72, 0xd8f8ff, 0.03, 1.0, -0.03, g); const m = blk(0.12, 0.7, 0.92, 0xe8fcff, -0.2, 0.12, 0, g); m.rotation.x = 0; }
    else if (o === 'stump') { cyl(0.2, 0.27, 0.2, shade(B.wood, 0.7), 0, 0, 0, g, 8); cyl(0.16, 0.16, 0.02, shade(B.wood, 1.25), 0, 0.2, 0, g, 8); }
    else if (o === 'spikes') { blk(0.9, 0.04, 0.9, shade(B.side, 0.6), 0, 0, 0, g); for (let i = 0; i < 5; i++) { const q = i === 4 ? 0 : 0.27; cone(0.13, i === 4 ? 0.55 : 0.42, i === 4 ? 0xe2392b : 0xcfdbe8, i % 2 ? q : -q, 0.03, i < 2 ? q : -q, g); } }
    else if (o === 'oil') { for (const [r0, x, z] of [[0.42, 0, 0], [0.24, 0.3, 0.22], [0.2, -0.32, -0.2]]) cyl(r0, r0, 0.012, 0x2b2440, x, 0.005, z, g, 14); cyl(0.12, 0.12, 0.012, 0x8a5fd0, -0.1, 0.012, -0.08, g, 10); cyl(0.06, 0.06, 0.012, 0x5ff0e0, 0.13, 0.012, 0.1, g, 8); }
    else if (o === 'cache') { blk(0.62, 0.3, 0.42, 0xfbf0d9, 0, 0, 0, g); blk(0.66, 0.12, 0.46, 0xe2392b, 0, 0.3, 0, g); blk(0.1, 0.24, 0.03, 0xe2392b, 0, 0.03, 0.215, g); blk(0.24, 0.1, 0.03, 0xe2392b, 0, 0.1, 0.215, g); blk(0.08, 0.02, 0.26, 0xfbf0d9, 0, 0.42, 0, g); blk(0.26, 0.02, 0.08, 0xfbf0d9, 0, 0.42, 0, g); }
    else if (o === 'ballista') { g.rotation.y = 0; const w = shade(B.wood, 0.85), z = -0.3; blk(0.5, 0.1, 0.16, w, 0, 0, z, g); blk(0.12, 0.46, 0.12, w, 0, 0.08, z, g); const a = group(g, 0, 0.56, z); a.rotation.x = 0.12; blk(0.1, 0.09, 0.9, shade(B.wood, 1.1), 0, 0, -0.05, a); for (const q of [-1, 1]) { const l = blk(0.5, 0.07, 0.08, 0x59607a, q * 0.24, 0.02, -0.34, a); l.rotation.y = q * -0.45; } blk(0.035, 0.035, 1.0, 0xffc02e, 0, 0.1, -0.15, a); const tip = cone(0.07, 0.2, 0xcfdbe8, 0, 0.11, -0.65, a); tip.rotation.x = -Math.PI / 2; }
    else if (o === 'tower') { const h = HS * 3, w = B.wood; for (const x of [-0.38, 0.38]) for (const z of [-0.38, 0.38]) { blk(0.12, h, 0.12, shade(w, 0.72), x, 0, z, g); blk(0.1, 0.36, 0.1, shade(w, 0.72), x * 1.1, h, z * 1.1, g); } for (const q of [-1, 1]) { const b = blk(0.07, 1.1, 0.07, shade(w, 0.85), q * 0.38, 0.2, 0, g); b.rotation.x = q * 0.62; } blk(1, 0.1, 1, w, 0, h - 0.1, 0, g); for (const q of [-1, 1]) { blk(1.02, 0.07, 0.07, shade(w, 1.15), 0, h + 0.27, q * 0.43, g); blk(0.07, 0.07, 1.02, shade(w, 1.15), q * 0.43, h + 0.27, 0, g); } for (const x of [-0.16, 0.16]) blk(0.05, h, 0.05, 0xf4e3b8, x, 0, 0.5, g); for (let i = 0; i < 6; i++) blk(0.32, 0.05, 0.05, 0xf4e3b8, 0, 0.18 + i * 0.26, 0.5, g); blk(0.05, 0.5, 0.05, 0x3a2a3c, 0.42, h + 0.36, -0.42, g); blk(0.36, 0.22, 0.03, 0xe2392b, 0.24, h + 0.62, -0.42, g); }
    else if (o === 'tree') {
      cyl(0.08, 0.15, 0.75, shade(B.wood, 0.7), 0, 0, 0, g, 7);
      const a = (n % 3) * 0.05;   // round, stacked, no two quite alike
      for (const [r0, x, y, z, k] of [[0.46 + a, 0, 0.95, 0, 0], [0.33, 0.25, 1.22, 0.12, 1], [0.31, -0.24, 1.28, -0.1, 0], [0.3, 0.02, 1.56, 0, 1]]) put(new THREE.IcosahedronGeometry(r0, 1), B.leaf[k], x, y, z, g).rotation.y = n;
    } else if (o === 'wall') {
      const h = HS * 2 - 0.13; blk(1, h, 1, B.wall, 0, 0, 0, g); blk(1.06, 0.13, 1.06, shade(B.wall, 0.82), 0, h, 0, g); blk(1.05, 0.13, 1.05, shade(B.wall, 0.72), 0, 0, 0, g);
      for (const [x, y] of [[-0.24, 0.34], [0.2, 0.64]]) { blk(0.36, 0.15, 1.05, shade(B.wall, 0.86), x, y, 0, g); blk(1.05, 0.15, 0.36, shade(B.wall, 0.86), 0, y, -x, g); }
    } else if (o === 'pillar') { const h = 1.4; blk(0.72, 0.16, 0.72, shade(B.wall, 0.82), 0, 0, 0, g); cyl(0.23, 0.28, h, B.wall, 0, 0.16, 0, g, 9); cyl(0.34, 0.24, 0.12, shade(B.wall, 0.9), 0, 0.1 + h, 0, g, 9); blk(0.68, 0.15, 0.68, shade(B.wall, 0.82), 0, 0.2 + h, 0, g); }
  }
  // little bits lying about: grass, reeds, paving, planks. Never in the way.
  scrap(g, x, y, z, r, biome, B) {
    if (biome === 'wild' || biome === 'mire') { for (let i = 0; i < 3; i++) { const m = cone(0.035, 0.16 + r() * 0.14, i ? B.leaf[1] : B.deco, x + (i - 1) * 0.07, y, z + (i % 2) * 0.05, g); m.rotation.z = (1 - i) * 0.3; } }
    else { const m = blk(0.16 + r() * 0.16, 0.035, 0.12 + r() * 0.1, B.deco, x, y, z, g); m.rotation.y = r() * 3; if (r() < 0.5) blk(0.08, 0.06, 0.07, B.rock, x + 0.17, y, z + 0.07, g); }
  }
  // ---------- figures ----------
  addUnit(u) {
    const a = new Figure(u.look, (this.state.seed % 9973) + u.id * 31, this.look.fig);
    a.position.copy(this.top(u.x, u.y)); a.yaw = a.toYaw = u.side === 'hero' ? Math.PI : 0;
    a.traverse((o) => { o.castShadow = o.receiveShadow = false; });
    this.scene.add(a);
    const base = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 28), flat({ color: u.side === this.me ? 0x1668c4 : 0xd42a1e }));
    base.rotation.x = -Math.PI / 2; base.renderOrder = 3; this.scene.add(base);
    const tag = document.createElement('div'); tag.className = 'tag ' + (u.side === this.me ? 'hero' : 'foe'); tag.innerHTML = '<i></i><span></span><b></b>'; this.labels.appendChild(tag);
    this.actors.set(u.id, { a, base, tag, u, shown: u.hp, path: null });
  }
  // helpers come and go with their owner's kit
  sync() { for (const u of this.state.units) if (!this.actors.has(u.id)) this.addUnit(u); for (const [id, m] of this.actors) if (!this.state.units.includes(m.u)) { this.scene.remove(m.a, m.base); free(m.a); m.tag.remove(); this.actors.delete(id); } }
  // redraw someone whose kit has changed
  swap(u) { const m = this.actors.get(u.id); this.scene.remove(m.a, m.base); free(m.a); m.tag.remove(); this.actors.delete(u.id); this.addUnit(u); }
  // little pictures of everyone, for the squad cards and the turn order
  portraits(kinds, px = 200) {
    const out = {}, r = this.renderer, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 1, 12), was = this.dpr, W = this.host.clientWidth, H = this.host.clientHeight;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a90, 1.7)); const sun = new THREE.DirectionalLight(0xffffff, SUN_POWER); sun.position.set(-3, 4, 5); scene.add(sun);
    shared.uInk.value.setHex(0x1f1830); shared.uShade.value.setHex(0x8b82b4); r.setPixelRatio(1); r.setSize(px, px, false); this.ink.size(px / 2, px / 2, px > 300 ? 3 : 2); if (px > 300) this.ink.rt.setSize(px, px), this.ink.u.uRes.value.set(px, px);
    const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d');
    for (const k of kinds) {
      const hero = !R.FOES[k.split(':')[0]], f = new Figure(k, 7 + k.length, this.look.fig); scene.add(f); f.yaw = f.toYaw = -0.4; f.apply();
      this.ink.palette(hero ? { ink: 0x1f1830, bg: 0x8cc4ec, bg2: 0xc4e4f6 } : { ink: 0x1f1830, bg: 0xf08a6c, bg2: 0xf9b898 });
      const mid = f.tall * 0.6, d = Math.max(1.05, f.tall) * 2.75 * (f.quad ? 1.55 : /^(troll|orc|spear)/.test(k) ? 1.18 : 1); cam.position.set(0, mid + d * 0.16, d); cam.lookAt(0, mid, 0); cam.updateMatrixWorld();
      this.ink.render(scene, cam, d); g.drawImage(r.domElement, 0, 0, px, px); out[k] = c.toDataURL('image/png'); scene.remove(f); free(f);
    }
    this.dpr = was; r.setPixelRatio(was); r.setSize(W, H, false); this.ink.size(W || 1, H || 1, was); if (this.B) { this.ink.palette(this.B); shared.uInk.value.setHex(this.B.ink); shared.uShade.value.setHex(this.B.shade); }
    return out;
  }
  // ---------- highlights ----------
  // who can be hit: id -> { text, near }. near: from here, without walking or reloading first
  aim(targets) { this.targets = targets || new Map(); }
  paint(map) {   // map: key -> colour
    for (const t of this.tiles) { const c = map.get(R.key(t.x, t.y)); t.pad.visible = c != null; if (c != null) { t.pad.material.color.setHex(c); t.pad.material.map = this.pads[c === HATCH ? 1 : 0]; } }
  }
  // which tile or unit is under the finger
  // skip: someone whose body never counts (whoever's turn it is). valid: while aiming, the tiles that would do; a body on any other tile is ignored
  pick(cx, cy, skip = null, valid = null) {
    const r = this.renderer.domElement.getBoundingClientRect();
    // a figure first: the nearest one whose body is under the finger
    let best = null, bd = 1e9;
    for (const [, m] of this.actors) {
      if (m.u.hp <= 0 || m.u === skip || (valid && !valid(m.u.x, m.u.y)) || m.a.position.clone().applyMatrix4(this.camera.matrixWorldInverse).z > -this.lens * 0.45) continue;   // the last: they're behind the camera, or so close to it they aren't in the picture
      const feet = this.screen(m.a.position), head = this.screen(m.a.position.clone().add(new THREE.Vector3(0, m.a.tall || 1, 0)));
      const h = Math.max(20, feet.y - head.y);
      if (Math.abs(cx - r.left - feet.x) < Math.max(18, h * 0.33) && cy - r.top > head.y - 6 && cy - r.top < feet.y + 8) { const d = this.camera.position.distanceTo(m.a.position); if (d < bd) { bd = d; best = { x: m.u.x, y: m.u.y }; } }
    }
    if (best) return best;
    const ray = new THREE.Raycaster(); ray.setFromCamera({ x: (cx - r.left) / r.width * 2 - 1, y: -(cy - r.top) / r.height * 2 + 1 }, this.camera);
    const out = new THREE.Vector3(); let hit = null, hd = 1e9;
    for (const t of this.tiles) {
      const p = this.top(t.x, t.y), q = this.tile(t.x, t.y).o, h = p.y + (q === 'barrel' ? 0.7 : q === 'tree' || q === 'pillar' ? 1.4 : 0);
      const hits = [new THREE.Box3(new THREE.Vector3(p.x - 0.5, -0.6, p.z - 0.5), new THREE.Vector3(p.x + 0.5, p.y + 0.01, p.z + 0.5))]; if (h > p.y) hits.push(new THREE.Box3(new THREE.Vector3(p.x - 0.3, p.y, p.z - 0.3), new THREE.Vector3(p.x + 0.3, h, p.z + 0.3)));
      for (const box3 of hits) if (ray.ray.intersectBox(box3, out)) { const d = ray.ray.origin.distanceTo(out); if (d < hd) { hd = d; hit = { x: t.x, y: t.y }; } }
    }
    return hit;
  }
  screen(p) { const v = p.clone().project(this.camera); return { x: (v.x + 1) / 2 * this.host.clientWidth, y: (1 - v.y) / 2 * this.host.clientHeight }; }
  lookAt(u) { this.want.copy(this.top(u.x, u.y)); this.want.y = 0; }
  // slide the view by a finger's movement in pixels
  pan(dx, dy) { const k = this.dist / 24 * this.fit24 * 2 * Math.tan(this.camera.fov * Math.PI / 360) / this.host.clientHeight, c = Math.cos(this.yaw), s = Math.sin(this.yaw); dx *= k; dy *= k / Math.sin(this.pitch); const f = this.focus; f.x -= dx * c + dy * s; f.z -= -dx * s + dy * c; f.x = Math.max(-this.W / 2, Math.min(this.W / 2, f.x)); f.z = Math.max(-this.D / 2, Math.min(this.D / 2, f.z)); this.want.copy(f); }
  // which sides of a tile give cover: { x, y } or null to clear
  cover(at) {
    let i = 0; if (at) { const s = this.state, feet = R.stand(R.tileAt(s, at.x, at.y)); for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { if (!R.inside(s, at.x + dx, at.y + dy)) continue; const t = R.tileAt(s, at.x + dx, at.y + dy), up = t.h + ((t.o && R.OBJ[t.o].block) || 0) - feet; if (up < 1) continue; const m = this.shields[i++]; m.material.map = this.badge[up > 1 ? 1 : 0]; m.position.copy(this.top(at.x, at.y)).add(new THREE.Vector3(dx * 0.5, 0.45, dy * 0.5)); m.visible = true; } }
    for (; i < 4; i++) this.shields[i].visible = false;
  }

  // ---------- acting out events ----------
  // a flat jagged burst that always faces you; counts as a figure, so it gets the ink and paper edge
  star(pos, size, colour, ms, nearer = 0) {
    const m = new THREE.Mesh(starShape(11, 0.62, 0.3), new THREE.MeshBasicMaterial({ color: colour, side: THREE.DoubleSide })), scene = this.scene;
    m.quaternion.copy(this.camera.quaternion); m.rotateZ(Math.random() * 3); m.position.copy(pos).addScaledVector(this.camera.position.clone().sub(pos).normalize(), 0.3 + nearer); scene.add(m);
    return this.tween(ms / this.speed, (k) => m.scale.setScalar(Math.max(0.01, size * (k < 0.35 ? 1 - (1 - k / 0.35) ** 3 : 1 - ((k - 0.35) / 0.65) ** 2)))).then(() => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); });
  }
  tween(ms, fn) { return new Promise((res) => this.tweens.push({ t: 0, d: ms / 1000, fn, res })); }
  number(pos, text, cls) {
    const p = this.screen(pos), e = document.createElement('div'); e.className = 'float ' + (cls || ''); e.textContent = text; e.style.left = p.x + 'px'; e.style.top = p.y + 'px';
    this.labels.appendChild(e); setTimeout(() => e.remove(), 1100);
  }
  head(m) { return m.a.position.clone().add(new THREE.Vector3(0, (m.a.tall || 1) + 0.2, 0)); }
  async play(events, sfx) {
    const loads = this.loads;
    for (const e of events) {
      if (loads !== this.loads) return;   // the board's been swapped since
      const m = e.id != null ? this.actors.get(e.id) : null, S = this.speed;
      if (m && this.dist < 20 && (e.t === 'attack' || e.t === 'move')) { const l = e.t === 'move' ? e.path[e.path.length - 1] : m.u; this.want.set(this.wx(l.x), 0, this.wz(l.y)); }   // zoomed in: keep the action on screen
      if (e.t === 'move') {
        let from = m.a.position.clone();
        for (const s of e.path) {
          const to = this.top(s.x, s.y), hop = Math.abs(to.y - from.y) > 0.1, a0 = from;
          m.a.face(to.x, to.z); m.a.moving = true;
          await this.tween(190 / S / Math.max(0.67, m.u.move), (k) => { m.a.position.lerpVectors(a0, to, k); if (hop) m.a.position.y += Math.sin(k * Math.PI) * 0.3; });
          from = to;
        }
        m.a.moving = false;
      } else if (e.t === 'attack') {
        const t = e.to != null ? this.actors.get(e.to) : null, target = t ? t.a.position.clone() : this.top(e.x, e.y);
        m.a.face(target.x, target.z);
        const art = R.WEAPONS[e.weapon].art;
        if (e.spin) m.a.once('spin'); else m.a.strike();
        if (!e.shot) { sfx('swing'); await wait(330 / S); }
        else {
          await wait(200 / S); sfx(e.shot === 'arrow' ? 'arrow' : e.shot === 'bolt' ? 'magic' : 'gun');
          const from = m.a.position.clone().add(new THREE.Vector3(0, 0.9, 0)), to = target.clone().add(new THREE.Vector3(e.hit ? 0 : 0.7, 0.8, 0));
          if (e.shot === 'bullet' || e.shot === 'pellets') this.star(from.clone().lerp(to, 0.55 / Math.max(0.6, from.distanceTo(to))), e.shot === 'pellets' ? 0.55 : 0.36, 0xffc928, 110);
          const n = e.shot === 'pellets' ? 6 : 1, balls = [];
          for (let i = 0; i < n; i++) {
            const col = e.shot === 'bolt' ? 0xb07aff : e.shot === 'arrow' ? 0xc8a878 : 0xffe28a;
            const b = e.shot === 'arrow' ? put(new THREE.BoxGeometry(0.05, 0.05, 0.5), col, 0, 0, 0, this.scene) : put(new THREE.SphereGeometry(e.shot === 'bolt' ? 0.15 : 0.07, 10, 8), col, 0, 0, 0, this.scene);
            b.position.copy(from); b.lookAt(to); balls.push({ b, to: to.clone().add(new THREE.Vector3(n > 1 ? (Math.random() - 0.5) * 0.7 : 0, n > 1 ? (Math.random() - 0.5) * 0.5 : 0, 0)) });
          }
          await this.tween((e.shot === 'arrow' ? 260 : e.shot === 'bolt' ? 300 : 110) / S, (k) => balls.forEach((o) => { o.b.position.lerpVectors(from, o.to, k); if (e.shot === 'arrow') o.b.position.y += Math.sin(k * Math.PI) * 0.35; }));
          balls.forEach((o) => { this.scene.remove(o.b); o.b.geometry.dispose(); });
        }
      } else if (e.t === 'hurt') {
        m.shown = e.hp; if (m.a.once && e.hp > 0) m.a.once('hit');
        this.number(this.head(m), (e.crit ? 'CRIT ' : '') + e.n, e.crit ? 'crit' : 'dmg'); sfx(e.fire ? 'fire' : 'hit'); if (e.crit) this.shake = Math.max(this.shake, 0.5); this.star(m.a.position.clone().setY(m.a.position.y + 0.7), e.crit ? 0.75 : 0.45, e.fire ? 0xff7a1a : e.crit ? 0xffc928 : 0xfff6dc, 200); await wait(260 / S);
      } else if (e.t === 'heal') { m.shown = e.hp; this.number(this.head(m), '+' + e.n, 'heal'); sfx('magic'); await wait(350 / S); }
      else if (e.t === 'die') { m.a.die(); sfx('fall'); m.base.visible = false; await wait(350 / S); }
      else if (e.t === 'say') { if (m) this.number(this.head(m), e.text, 'say'); await wait(280 / S); }
      else if (e.t === 'push' || e.t === 'leap') {
        const from = m.a.position.clone(), to = this.top(e.x, e.y), up = e.t === 'leap' ? 1.4 : 0.25;
        await this.tween((e.t === 'leap' ? 380 : 200) / S, (k) => { m.a.position.lerpVectors(from, to, k); m.a.position.y += Math.sin(k * Math.PI) * up; });
      } else if (e.t === 'lob') {
        const from = m.a.position.clone().add(new THREE.Vector3(0, 1.2, 0)), to = this.top(e.x, e.y);
        m.a.face(to.x, to.z); if (m.a.once) m.a.once(m.u.weapon === 'staff' ? 'cast' : 'swing');
        const b = put(new THREE.SphereGeometry(0.17, 12, 10), e.colour, 0, 0, 0, this.scene);
        await this.tween(420 / S, (k) => { b.position.lerpVectors(from, to, k); b.position.y += Math.sin(k * Math.PI) * 1.6; });
        this.scene.remove(b); b.geometry.dispose();
      } else if (e.t === 'boom') {
        if (e.quiet) { sfx('magic'); const q = this.top(e.x, e.y); q.y += 0.4; this.star(q, 1.9, e.colour, 380); await this.star(q, 1.2, 0xffffff, 320, 0.1); continue; }
        sfx('boom'); this.shake = 1;
        const at = this.top(e.x, e.y); at.y += 0.6;
        this.number(at.clone().setY(at.y + 0.9), 'BOOM!', 'boom');
        this.star(at, 2.1, 0xe2392b, 420); this.star(at, 1.6, 0xff9a1f, 360, 0.1); await this.star(at, 1.0, 0xfff0a0, 300, 0.2);
      } else if (e.t === 'spawn') { this.addUnit(this.state.units.find((q) => q.id === e.id)); sfx('fall'); await wait(200 / S);
      } else if (e.t === 'revive') { this.swap(m.u); const n = this.actors.get(e.id); n.shown = e.hp; this.star(n.a.position.clone().setY(n.a.position.y + 0.6), 1.2, 0xfff0a0, 420); this.number(this.head(n), 'UP YOU GET', 'heal'); sfx('magic'); await wait(500 / S);
      } else if (e.t === 'mark') { if (e.kind === 'charge' || e.side === this.me) this.mark(e);
      } else if (e.t === 'unmark') { const g = this.marks.get(e.k); if (g) { this.scene.remove(g); free(g); this.marks.delete(e.k); }
      } else if (e.t === 'zap') { const a = this.actors.get(e.from), b = this.actors.get(e.to), A = a.a.position.clone().add(new THREE.Vector3(0, 0.9, 0)), Z = b.a.position.clone().add(new THREE.Vector3(0, 0.7, 0)), n = 6, L = []; if (a.u.side !== b.u.side) { a.a.face(Z.x, Z.z); a.a.once('cast'); await wait(160 / S); } sfx(e.colour === 0x8a93a8 ? 'swing' : 'magic'); let from = A; for (let i = 1; i <= n; i++) { const to = A.clone().lerp(Z, i / n); if (i < n) to.add(new THREE.Vector3((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4)); const q = put(new THREE.BoxGeometry(0.08, 0.08, from.distanceTo(to) + 0.05), e.colour, 0, 0, 0, this.scene); q.position.copy(from).lerp(to, 0.5); q.lookAt(to); L.push(q); from = to; } await wait(170 / S); L.forEach((q) => { this.scene.remove(q); q.geometry.dispose(); });
      } else if (e.t === 'spray') { m.a.face(this.wx(e.tiles[0].x), this.wz(e.tiles[0].y)); m.a.strike(); await wait(150 / S); sfx('fire'); e.tiles.forEach((t, i) => this.star(this.top(t.x, t.y).add(new THREE.Vector3(0, 0.5, 0)), i ? 0.85 : 0.6, i % 2 ? 0xffc928 : 0xff7a1a, 340)); await wait(260 / S);
      } else if (e.t === 'roll') { const g = group(this.scene), inner = group(g); this.prop(inner, 'barrel', 0, this.B); this.print(inner, this.look.prop); inner.position.y = -0.36; const a = this.ground(e.from.x, e.from.y), z = this.ground(e.to.x, e.to.y), d = a.distanceTo(z); a.y += 0.32; z.y += 0.32; g.rotation.set(0, Math.atan2(z.x - a.x, z.z - a.z), 0); const tilt = group(g); tilt.add(inner); tilt.rotation.z = Math.PI / 2; await this.tween((120 + d * 110) / S, (k) => { g.position.lerpVectors(a, z, k); tilt.rotation.x = k * d * 3; }); this.scene.remove(g); free(g);
      } else if (e.t === 'quake') { m.a.once('quake'); await wait(300 / S); sfx('boom'); this.shake = Math.max(this.shake, 0.7); this.star(m.a.position.clone().setY(m.a.position.y + 0.2), 1.7, 0xfff6dc, 260);
      } else if (e.t === 'drop') { if (m.a.handR) m.a.handR.visible = false; this.spear(e);
      } else if (e.t === 'pick') { if (m.a.handR) m.a.handR.visible = true; const w = this.dropped.get(e.id); if (w) { this.scene.remove(w); free(w); this.dropped.delete(e.id); } sfx('swing');
      } else if (e.t === 'tile') {
        const was = this.tile(e.x, e.y), lit = !was.fire && e.tile.fire > 0, broke = was.o !== e.tile.o && was.o && was.o !== 'cache'; this.seen[e.x + e.y * this.W] = { ...e.tile }; if (was.o !== e.tile.o) this.gauge(e.x, e.y, 0, 1); { const w = (t) => (t.o === 'water' || t.o === 'ice' ? 1 : t.o === 'pit' ? 2 : 0) + t.h * 3; if (w(was) !== w(e.tile)) { this.land(); this.dress(e.x, e.y); sfx('hit'); this.shake = Math.max(this.shake, 0.35); } } this.dress(e.x, e.y); this.renderer.shadowMap.needsUpdate = true;
        const pad = this.tiles[e.x + e.y * this.W].pad; pad.position.y = this.top(e.x, e.y).y + 0.02;
        if (broke) { sfx('hit'); this.star(this.ground(e.x, e.y).add(new THREE.Vector3(0, 0.5, 0)), 0.8, this.B.rock, 240); }
        if (lit) sfx('fire'); if (broke || lit) await wait(110 / S);
        for (const [, o] of this.actors) if (o.shown > 0 && Math.round(o.a.position.x + (this.W - 1) / 2) === e.x && Math.round(o.a.position.z + (this.D - 1) / 2) === e.y) { const from = o.a.position.clone(), to = this.top(e.x, e.y); if (Math.abs(from.y - to.y) > 0.03) this.tween(200 / S, (k) => o.a.position.lerpVectors(from, to, k * k)); }
      } else if (e.t === 'burn') { if (e.on) { this.alight(m); sfx('fire'); } else m.a.burn(null); }
      else if (e.t === 'chip') { const at = this.top(e.x, e.y); at.y += 0.9; this.number(at, String(e.n), 'say'); this.star(at, 0.45, 0xfff6dc, 200); this.shake = Math.max(this.shake, 0.3); sfx('hit'); this.gauge(e.x, e.y, e.hp, e.max); await wait(120 / S); }
    }
  }
  frame() {
    const dt = Math.min(0.05, this.clock.getDelta());
    if (!this.scene) return;
    for (let i = this.tweens.length - 1; i >= 0; i--) { const t = this.tweens[i]; t.t += dt; const k = Math.min(1, t.t / t.d); t.fn(k); if (k >= 1) { this.tweens.splice(i, 1); t.res(); } }
    this.focus.lerp(this.want, Math.min(1, dt * 3));
    // stand just far enough back that the whole board is on screen; pinching scales from there (dist 24 = whole board)
    const c = this.camera, cp = Math.cos(this.pitch), dir = new THREE.Vector3(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp);
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), upv = new THREE.Vector3().crossVectors(dir, right);
    const tv = Math.tan(c.fov * Math.PI / 360), th = tv * c.aspect, p3 = new THREE.Vector3();
    let fit = 0;
    for (const x of [-this.W / 2, this.W / 2]) for (const z of [-this.D / 2, this.D / 2]) for (const y of [0, 1.6]) {
      p3.set(x, y - 0.4, z); const along = p3.dot(dir);
      fit = Math.max(fit, along + Math.abs(p3.dot(right)) / (th * 0.98), along + Math.abs(p3.dot(upv)) / (tv * 0.98));
    }
    this.fit24 = fit; fit *= this.dist / 24; this.lens = fit;
    // zoomed in, follow whoever is acting; zoomed out, hold the middle of the board
    const f = p3.copy(this.focus).multiplyScalar(Math.max(0, Math.min(1, (23 - this.dist) / 5))); f.y = -0.3;
    c.position.copy(f).addScaledVector(dir, fit); c.lookAt(f);
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 3.2); const k = this.shake * this.shake * 0.16; c.position.addScaledVector(right, (Math.random() - 0.5) * k).addScaledVector(upv, (Math.random() - 0.5) * k); }
    c.near = Math.max(0.5, fit - this.R * 1.6 - 4); c.far = fit + this.R * 1.6 + 4; c.updateProjectionMatrix(); c.updateMatrixWorld();
    shared.uTime.value += dt; for (const m of this.shields) m.quaternion.copy(c.quaternion);
    for (const g of this.objects.values()) { const f = g.userData.fire; if (f) { const q = shared.uTime.value * 9 + f.userData.fire; f.scale.set(1 + Math.sin(q) * 0.1, 1 + Math.sin(q * 1.3) * 0.22, 1); f.rotation.y = Math.sin(q * 0.4) * 0.5; } }
    this.ring.rotation.z += dt * 0.5; this.pace(dt);
    let nf = 0;
    for (const g of this.gauges.values()) { const p = this.screen(g.at); g.tag.style.transform = `translate(${p.x}px,${p.y}px)`; }
    for (const [id, m] of this.actors) {
      m.a.brace = m.u.defend != null || !!(m.u.bunker || m.u.dug || m.u.ward || m.u.slip); m.a.floored = m.u.down > 0 && m.u.hp > 0; m.a.update(dt);
      m.base.position.set(m.a.position.x, m.a.position.y + 0.02, m.a.position.z);
      if (id === this.activeId) this.ring.position.set(m.a.position.x, m.a.position.y + 0.03, m.a.position.z);
      const sh = nf < MAXU ? shared.uFeet.value[nf++] : null, dead = m.shown <= 0, p = this.screen(this.head(m));
      if (sh) sh.set(m.a.position.x, m.a.position.y, m.a.position.z, dead ? 0 : Math.max(0.8, (m.a.tall || 1) * 0.85));
      m.tag.style.display = dead ? 'none' : '';
      m.tag.style.transform = `translate(${p.x}px,${p.y}px)`;
      m.tag.firstChild.style.setProperty('--hp', Math.round(m.shown / m.u.max * 100) + '%');
      const st = R.statuses(this.state, m.u).map((q) => `<em class="${q.good ? 'good' : ''}">${q.icon}</em>`).join(''), aim = this.targets.get(id), aimed = aim ? aim.text + aim.near : '';
      if (m.st !== st) { m.st = st; m.tag.children[1].innerHTML = st; }
      if (m.aimed !== aimed) { m.aimed = aimed; m.tag.classList.toggle('aim', !!aim); m.tag.classList.toggle('walk', !!aim && !aim.near); m.tag.children[2].textContent = aim ? aim.text : ''; }
    }
    while (nf < MAXU) shared.uFeet.value[nf++].w = 0;
    this.ink.render(this.scene, c, fit);
  }
  // on a phone that can't keep up, draw fewer pixels rather than fewer frames
  pace(dt) {
    if (location.hash.includes('hq') || document.hidden) return;
    this.slow = this.slow * 0.98 + dt * 0.02;
    if (++this.quick > 150 && this.slow > 0.030 && this.dpr > 1.05) { this.dpr = Math.max(1, this.dpr - 0.35); this.quick = 0; this.slow = 0; this.resize(); }
  }
}
