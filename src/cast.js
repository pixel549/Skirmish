// The cast. Every figure is built here from simple shapes and moved by a handful of joints; nothing is loaded.
// Facing +z. The right hand is at -x. In a hand, a weapon points up (+y) and `tilt` leans it forwards.
import { THREE, Part, hex } from './kit.js';
const INK = 0x241a35, STEEL = 0xcfdbe8, GOLD = 0xffc02e, WOOD = 0x9a5c30, BONE = 0xf6ecd2, WHITE = 0xfffaf0;
const pick = (n, a) => a[Math.abs(n) % a.length];

// ---------- weapons ----------
const blade = (w, h) => [[-w, 0], [w, 0], [w * 1.12, h * 0.7], [0, h], [-w * 1.12, h * 0.7]];
const ARMS = {
  sword(p, c = STEEL) { p.cyl(0.03, 0.03, 0.2, WOOD, 0, 0, 0).ball(0.045, GOLD, 0, -0.12, 0).box(0.09, 0.06, 0.32, GOLD, 0, 0.11, 0).plate(blade(0.085, 0.66), 0.045, c, 0, 0.13, 0, 0, Math.PI / 2); },
  cutlass(p, c = STEEL) { p.cyl(0.03, 0.03, 0.18, INK, 0, 0, 0).ring(0.08, 0.02, GOLD, 0, 0.01, 0.05, 0, Math.PI / 2).plate([[-0.05, 0], [0.05, 0], [0.12, 0.25], [0.13, 0.42], [0.04, 0.62], [0, 0.42], [-0.03, 0.25]], 0.04, c, 0, 0.1, 0, 0, -Math.PI / 2); },
  dagger(p, c = STEEL) { p.cyl(0.028, 0.028, 0.14, INK, 0, 0, 0).box(0.06, 0.04, 0.16, GOLD, 0, 0.08, 0).plate([[-0.05, 0], [0.06, 0], [0.1, 0.18], [0.02, 0.38], [0.01, 0.2]], 0.035, c, 0, 0.09, 0, 0, -Math.PI / 2); },
  axe(p, c = STEEL) { p.cyl(0.035, 0.035, 1.05, WOOD, 0, 0.2, 0); for (const s of [1, -1]) p.plate([[0, -0.09], [0.13, -0.13], [0.3, -0.27], [0.36, 0], [0.3, 0.27], [0.13, 0.13], [0, 0.09]], 0.06, c, 0, 0.6, 0, 0, s * Math.PI / 2); p.box(0.11, 0.2, 0.11, INK, 0, 0.6, 0).cone(0.05, 0.16, c, 0, 0.8, 0); },
  cleaver(p) { p.cyl(0.04, 0.04, 0.75, WOOD, 0, 0.1, 0).plate([[0, 0], [0.34, -0.06], [0.36, 0.22], [0.3, 0.46], [0, 0.42]], 0.07, 0xa7b2ba, 0, 0.26, 0, 0, -Math.PI / 2).box(0.09, 0.09, 0.09, GOLD, 0, 0.72, 0); },
  mace(p) { p.cyl(0.035, 0.035, 0.6, WOOD, 0, 0.12, 0).ball(0.14, GOLD, 0, 0.5, 0); for (let i = 0; i < 6; i++) p.box(0.04, 0.24, 0.1, 0xffe08a, Math.sin(i * 1.047) * 0.13, 0.5, Math.cos(i * 1.047) * 0.13, 0, i * 1.047); },
  plank(p) { p.box(0.13, 0.7, 0.07, WOOD, 0, 0.22, 0); for (const y of [0.36, 0.48]) p.cone(0.022, 0.16, STEEL, 0, y, 0.09, 1.57); },
  hatchet(p) { p.cyl(0.028, 0.028, 0.46, WOOD, 0, 0.08, 0).plate([[0, -0.07], [0.12, -0.12], [0.2, 0], [0.12, 0.13], [0, 0.07]], 0.05, STEEL, 0, 0.27, 0, 0, -Math.PI / 2).box(0.06, 0.12, 0.06, INK, 0, 0.27, 0); },
  maul(p) { p.cyl(0.038, 0.038, 1.0, WOOD, 0, 0.2, 0).box(0.24, 0.26, 0.46, 0x7d86a3, 0, 0.7, 0).box(0.27, 0.29, 0.08, GOLD, 0, 0.7, 0.17).box(0.27, 0.29, 0.08, GOLD, 0, 0.7, -0.17); },
  sickle(p) { p.cyl(0.03, 0.03, 0.22, INK, 0, 0, 0).horn([[0, 0.1, 0], [0, 0.3, 0.12], [0, 0.42, 0.02], [0, 0.4, -0.16], [0, 0.28, -0.24]], 0.045, 0.012, STEEL); for (let i = 0; i < 5; i++) p.ring(0.035, 0.012, 0x59607a, 0, -0.16 - i * 0.055, 0, 0, i % 2 ? 1.57 : 0); },
  shortbow(p) { p.horn([[0, -0.34, -0.17], [0, -0.2, 0.05], [0, 0, 0.0], [0, 0.2, 0.05], [0, 0.34, -0.17]], 0.036, 0.03, 0xd98a45).box(0.07, 0.14, 0.08, INK, 0, 0, 0.01).cyl(0.008, 0.008, 0.68, WHITE, 0, 0, -0.17); },
  firebow(p) { ARMS.bow(p, 0x8a2a20); p.add(new THREE.SphereGeometry(0.07, 8, 6), 0xff7a1a, 0, 0.0, 0.16, 0, 0, 0, 1, 1.5, 1, 1.6); },
  sawnoff(p) { p.box(0.08, 0.14, 0.12, WOOD, 0, -0.05, 0.03, 0.3).box(0.15, 0.3, 0.09, 0x59607a, 0, 0.18, -0.01).cyl(0.045, 0.045, 0.3, 0x7d86a3, 0.04, 0.2, -0.04).cyl(0.045, 0.045, 0.3, 0x7d86a3, -0.04, 0.2, -0.04); },
  carbine(p) { p.box(0.08, 0.3, 0.13, WOOD, 0, -0.13, 0.02, 0.12).box(0.08, 0.34, 0.09, 0x59607a, 0, 0.14, 0).cyl(0.03, 0.03, 0.4, 0x59607a, 0, 0.45, -0.02).box(0.07, 0.1, 0.16, INK, 0, 0.12, 0.1); },
  flamer(p) { p.box(0.09, 0.16, 0.12, INK, 0, -0.04, 0.04).cyl(0.06, 0.06, 0.5, 0x59607a, 0, 0.26, 0).cyl(0.1, 0.06, 0.14, GOLD, 0, 0.55, 0).add(new THREE.SphereGeometry(0.06, 8, 6), 0xff7a1a, 0, 0.67, 0, 0, 0, 0, 1, 1.6, 1, 1.6); },
  boulder(p) { p.add(new THREE.DodecahedronGeometry(0.24, 0), 0xb9b2a8, 0, 0.12, 0.08, 1, 2, 3); },
  trunk(p) { p.cyl(0.17, 0.06, 0.95, 0x7a4a34, 0, 0.32, 0, 0, 0, 0, 9).cyl(0.13, 0.15, 0.04, 0xe8b878, 0, 0.81, 0); p.cone(0.05, 0.2, 0x7a4a34, 0.17, 0.5, 0, 0, 0, -1.1).cone(0.05, 0.18, 0x7a4a34, -0.12, 0.65, 0.08, 0.6, 0, 1); },
  spear(p) { p.cyl(0.028, 0.028, 1.5, WOOD, 0, 0.2, 0).plate([[-0.09, 0], [0, -0.08], [0.09, 0], [0, 0.34]], 0.045, STEEL, 0, 0.98, 0, 0, Math.PI / 2).ball(0.06, 0xe2392b, 0, 0.88, 0).cone(0.06, 0.18, 0xe2392b, 0, 0.77, 0, Math.PI); },
  bow(p, c = WOOD) { p.horn([[0, -0.52, -0.2], [0, -0.3, 0.05], [0, 0, 0.02], [0, 0.3, 0.05], [0, 0.52, -0.2]], 0.034, 0.034, c).box(0.07, 0.16, 0.08, INK, 0, 0, 0.02).cyl(0.008, 0.008, 1.03, WHITE, 0, 0, -0.2); },
  crossbow(p) { p.box(0.08, 0.56, 0.09, WOOD, 0, 0.1, 0).horn([[-0.32, 0.24, 0], [-0.2, 0.36, 0], [0, 0.38, 0], [0.2, 0.36, 0], [0.32, 0.24, 0]], 0.03, 0.03, 0x59607a).cyl(0.008, 0.008, 0.63, WHITE, 0, 0.24, 0, 0, 0, 1.57).cone(0.04, 0.12, STEEL, 0, 0.46, -0.05); },
  pistol(p) { p.box(0.07, 0.09, 0.17, WOOD, 0, -0.02, 0.04, 0.3).cyl(0.075, 0.075, 0.13, 0x59607a, 0, 0.09, -0.02).cyl(0.036, 0.036, 0.36, 0x7d86a3, 0, 0.3, -0.05).box(0.02, 0.05, 0.05, GOLD, 0, 0.45, -0.1); },
  rifle(p) { p.box(0.08, 0.4, 0.14, WOOD, 0, -0.18, 0.02, 0.12).box(0.08, 0.5, 0.09, WOOD, 0, 0.16, 0).cyl(0.03, 0.03, 0.8, 0x59607a, 0, 0.6, -0.03).cyl(0.045, 0.045, 0.34, INK, 0, 0.16, -0.12).cyl(0.065, 0.05, 0.05, GOLD, 0, 0.34, -0.12).cyl(0.045, 0.045, 0.09, GOLD, 0, 0.98, -0.03); },
  blunder(p) { p.box(0.1, 0.32, 0.15, WOOD, 0, -0.12, 0.03, 0.2).box(0.12, 0.22, 0.12, WOOD, 0, 0.1, 0).cyl(0.06, 0.06, 0.32, 0xc98a3a, 0, 0.3, -0.02).cyl(0.16, 0.06, 0.18, GOLD, 0, 0.54, -0.02).cyl(0.13, 0.13, 0.02, INK, 0, 0.63, -0.02); },
  staff(p, gem = 0x5ff0e0) { p.cyl(0.03, 0.035, 1.2, WOOD, 0, 0.15, 0).horn([[0, 0.7, 0], [0.13, 0.82, 0], [0.1, 1.0, 0]], 0.035, 0.02, WOOD).horn([[0, 0.7, 0], [-0.13, 0.82, 0], [-0.1, 1.0, 0]], 0.035, 0.02, WOOD).add(new THREE.OctahedronGeometry(0.115, 0), gem, 0, 0.93, 0, 0, 0, 0, 1, 1.35, 1, 1.6); },
  lantern(p) { p.horn([[0, -0.4, 0], [0.04, 0, 0], [-0.03, 0.5, 0], [0.02, 0.85, 0], [0.02, 0.98, 0.16], [0.02, 0.9, 0.28]], 0.045, 0.03, 0x6b4030).ball(0.13, BONE, 0.02, 0.72, 0.28, 1, 0.95, 1).box(0.13, 0.08, 0.1, BONE, 0.02, 0.62, 0.32).add(new THREE.SphereGeometry(0.04, 8, 6), 0x9dff4a, -0.04, 0.72, 0.38, 0, 0, 0, 1, 1, 1, 1.6).add(new THREE.SphereGeometry(0.04, 8, 6), 0x9dff4a, 0.08, 0.72, 0.38, 0, 0, 0, 1, 1, 1, 1.6); },
  kite(p, a = 0x2c6fd1, b = GOLD) { const s = (k) => [[-0.25 * k, 0.26 * k], [0, 0.31 * k], [0.25 * k, 0.26 * k], [0.24 * k, -0.06 * k], [0, -0.42 * k], [-0.24 * k, -0.06 * k]]; p.plate(s(1.12), 0.06, b, 0, 0.02, 0.1).plate(s(0.93), 0.09, a, 0, 0.02, 0.11).plate([[-0.18, 0.02], [0, 0.17], [0.18, 0.02], [0.18, -0.09], [0, 0.06], [-0.18, -0.09]], 0.12, WHITE, 0, -0.02, 0.11); },
  round(p, a = WOOD, b = STEEL) { p.cyl(0.26, 0.26, 0.06, b, 0, 0, 0.1, 1.57, 0, 0, 18).cyl(0.21, 0.21, 0.09, a, 0, 0, 0.11, 1.57, 0, 0, 18).ball(0.08, b, 0, 0, 0.15); },
};
// how a weapon is carried and used: resting arm angle and tilt, one or two hands, which move
const HOLD = { hatchet: [-0.9, 0.55, 1, 'swing'], maul: [-0.7, 0.2, 2, 'swing'], sickle: [-0.9, 0.5, 1, 'swing'], shortbow: [-0.85, 0.12, 1, 'shoot'], firebow: [-0.85, 0.12, 1, 'shoot'], sawnoff: [-0.95, 1.25, 1, 'shoot'], carbine: [-0.8, 0.95, 2, 'shoot'], flamer: [-0.8, 1.2, 2, 'shoot'], sword: [-0.75, 0.25, 1, 'swing'], cutlass: [-0.75, 0.3, 1, 'swing'], dagger: [-0.95, 0.7, 1, 'swing'], axe: [-0.75, 0.15, 2, 'swing'], cleaver: [-0.6, 0.35, 1, 'swing'], mace: [-0.75, 0.2, 1, 'swing'], plank: [-0.9, 0.3, 1, 'swing'], trunk: [-0.45, 0.45, 1, 'swing'], spear: [-0.8, 0.1, 1, 'stab'], kite: [-0.85, 0, 1, 'bash'], boulder: [-1.1, 0.3, 1, 'swing'], bow: [-0.85, 0.12, 1, 'shoot'], crossbow: [-0.9, 1.25, 2, 'shoot'], pistol: [-0.95, 1.2, 1, 'shoot'], rifle: [-0.7, 0.75, 2, 'shoot'], blunder: [-0.8, 1.1, 2, 'shoot'], staff: [-0.85, 0.08, 1, 'cast'], lantern: [-0.85, 0.05, 1, 'cast'] };

// ---------- bits shared by several people ----------
function eyes(H, r, o = {}) {   // on a head of radius r, centred at y = r
  const { y = 1.02, gap = 0.38, c = INK, white = !o.c, size = 0.13, brow = null, angry = 0 } = o;
  for (const s of [-1, 1]) {
    const x = s * gap * r, z = Math.sqrt(Math.max(0.05, 1 - gap * gap - (y - 1) ** 2)) * r;
    if (white) H.ball(size * r * 1.5, white === true ? WHITE : white, x, y * r, z * 0.93, 1, 1.1, 0.6);
    H.ball(size * r, c, x * (white ? 0.9 : 1), y * r, z * (white ? 1.08 : 0.98), 0.9, white ? 1 : 1.5, 0.6);
    if (brow != null) H.box(0.36 * r, 0.12 * r, 0.14 * r, brow, x, (y + 0.36) * r, z * 0.98, 0, s * 0.35, s * angry);
  }
}
function hair(H, r, c, style) {
  if (style === 'bald') return;
  H.ball(r * 1.09, c, 0, r * 1.1, -r * 0.14, 1, 1, 0.98);
  if (style === 'long') H.box(r * 1.9, r * 1.5, r * 0.6, c, 0, r * 0.35, -r * 0.75);
  if (style === 'bun') H.ball(r * 0.5, c, 0, r * 2.05, -r * 0.55);
  if (style === 'spiky') for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4; H.cone(r * 0.3, r * 0.75, c, Math.sin(a) * r * 0.9, r * (1.15 + Math.cos(a) * 0.9), -r * 0.2, -0.3, 0, -a, 6); }
}
const SKIN = [0xf2bd94, 0xd9955f, 0xa8653c, 0x7a4630, 0xffd3ae], HAIR = [0x3a2436, 0xb0482a, 0xf0b840, 0xd8d3dc, 0x5a3424];

// ---------- who's who ----------
// S size, leg leg length, w half the shoulder width, th torso height, hr head radius, al arm length, at arm thickness, hunch
// deco(T torso, H head, L left arm, R right arm, C cape or tail joint, o) adds what makes them them
const CAST = {
  'vanguard:spear': (n) => ({ ...CAST['vanguard:sword'](n), wpn: 'spear', off: null, cape: 0xe0a020 }),
  'vanguard:shields': (n) => ({ ...CAST['vanguard:sword'](n), wpn: 'kite', off: 'kite', w: 0.32, cape: null }),
  'vanguard:sword': (n) => ({ w: 0.29, th: 0.42, leg: 0.27, hr: 0.21, at: 0.095, top: STEEL, sleeve: 0x2c6fd1, hand: STEEL, boot: STEEL, leg_c: 0x274a94, wpn: 'sword', off: 'kite', cape: 0x2c6fd1,
    deco(T, H, L, R) {
      T.box(0.5, 0.12, 0.38, GOLD, 0, 0.05, 0).plate([[-0.1, 0.05], [0, 0.16], [0.1, 0.05], [0, -0.12]], 0.05, GOLD, 0, 0.24, 0.23);
      for (const A of [L, R]) A.ball(0.175, STEEL, 0, 0.03, 0, 1.05, 0.9, 1.05).ring(0.15, 0.028, GOLD, 0, -0.04, 0, 1.57);
      H.lathe([[0.23, 0], [0.25, 0.1], [0.245, 0.3], [0.17, 0.43], [0, 0.47]], STEEL).box(0.36, 0.055, 0.1, INK, 0, 0.24, 0.2).box(0.06, 0.3, 0.08, GOLD, 0, 0.16, 0.23).ring(0.245, 0.025, GOLD, 0, 0.03, 0, 1.57);
      for (let i = 0; i < 6; i++) H.ball(0.105 - i * 0.006, 0xe2392b, 0, 0.5 - i * i * 0.012, 0.12 - i * 0.09, 0.6, 1.1, 1);
    } }),
  reaver: (n) => ({ w: 0.33, th: 0.42, leg: 0.27, hr: 0.2, at: 0.11, top: pick(n, SKIN), sleeve: pick(n, SKIN), hand: 0x7c4326, boot: 0x7c4326, leg_c: 0x8f2f2a, wpn: 'axe',
    deco(T, H, L, R, C, o) {
      const f = 0xd9b98c; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; T.ball(0.12, i % 2 ? f : hex(f, 0.85), Math.sin(a) * 0.23, 0.4, Math.cos(a) * 0.17); }
      T.box(0.5, 0.1, 0.36, 0x7c4326, 0, 0.05, 0).cyl(0.08, 0.08, 0.06, GOLD, 0, 0.05, 0.19, 1.57).box(0.09, 0.42, 0.05, 0x7c4326, 0, 0.22, 0.225, -0.1, 0, 0.75);
      const c = 0xe0501f; eyes(H, 0.2, { brow: c, angry: 0.3 }); H.ball(0.17, c, 0, 0.09, 0.09, 1.15, 1.1, 0.9).cone(0.13, 0.26, c, 0, -0.06, 0.13, Math.PI - 0.2).ball(0.05, o.skin, 0, 0.18, 0.21);
      for (let i = 0; i < 7; i++) H.cone(0.075, 0.27, c, 0, 0.36 + Math.sin(i * 0.5 + 0.4) * 0.07 - (i > 4 ? (i - 4) * 0.08 : 0), 0.15 - i * 0.065, 0.45 - i * 0.32, 0, 0, 6);
      for (const A of [L, R]) A.cyl(0.115, 0.1, 0.09, GOLD, 0, -0.17, 0);
    } }),
  rogue: (n) => ({ w: 0.2, th: 0.36, leg: 0.3, hr: 0.2, at: 0.065, top: 0x1f7f7a, sleeve: 0x2a4a58, hand: 0x2b2440, boot: 0x2b2440, leg_c: 0x2a3a50, wpn: 'dagger', offw: 'dagger', skin: pick(n, SKIN), scarf: 0xf0397d,
    deco(T, H, L, R, C) {
      T.box(0.36, 0.07, 0.29, 0x2b2440, 0, 0.05, 0).box(0.07, 0.4, 0.04, 0x2b2440, 0, 0.19, 0.15, 0, 0, -0.7).ring(0.15, 0.06, 0xf0397d, 0, 0.36, 0.01, 1.57);
      eyes(H, 0.2, { c: WHITE, size: 0.17 }); H.ball(0.205, 0xf0397d, 0, 0.13, 0.03, 1, 0.55, 1);
      H.lathe([[0.2, -0.02], [0.25, 0.14], [0.235, 0.3], [0.13, 0.44], [0, 0.5]], 0x1f7f7a, 0, 0, -0.06).cone(0.13, 0.36, 0x1f7f7a, 0, 0.42, -0.2, -1.1).ring(0.2, 0.04, 0x17605f, 0, 0.21, 0.09, 0.1, 0, 0, 1, 1.1, 1);
      for (const s of [1, -1]) C.plate([[-0.05, 0], [0.05, 0], [0.08, -0.4], [0.02, -0.36], [-0.05, -0.46]], 0.035, 0xf0397d, s * 0.07, 0, -0.03, 0, 0, s * 0.22);
    } }),
  ranger: (n) => ({ w: 0.22, th: 0.38, leg: 0.3, hr: 0.2, at: 0.07, top: 0x3fa04c, sleeve: 0xf4e3b8, hand: 0x8a4e2a, boot: 0x8a4e2a, leg_c: 0x9a6a44, wpn: 'bow', skin: pick(n, SKIN), cape: 0x2c7a44, capeLen: 0.34,
    deco(T, H, L, R, C, o) {
      T.box(0.4, 0.08, 0.3, 0x8a4e2a, 0, 0.05, 0).box(0.07, 0.45, 0.04, 0x8a4e2a, 0, 0.21, 0.165, 0, 0, 0.75);
      T.cyl(0.1, 0.085, 0.44, 0xb0602c, -0.1, 0.32, -0.27, 0, 0, 0.35).cyl(0.105, 0.105, 0.05, GOLD, -0.175, 0.51, -0.27, 0, 0, 0.35);
      for (const [x, z] of [[-0.05, 0], [0.03, 0.04], [0, -0.05]]) T.box(0.1, 0.15, 0.03, x < 0 ? 0xe2392b : WHITE, -0.235 + x, 0.66 + z, -0.27 + z, 0, x * 9, 0.35);
      eyes(H, 0.2, { brow: o.hc }); hair(H, 0.2, o.hc, 'plain'); H.horn([[0.02, 0.2, -0.2], [0.05, 0.02, -0.28], [0.03, -0.2, -0.26]], 0.085, 0.03, o.hc).ball(0.045, 0xe2392b, 0.035, -0.12, -0.27);
      H.lathe([[0.26, 0], [0.25, 0.05], [0.2, 0.16], [0, 0.22]], 0x3fa04c, 0, 0.27, -0.02, 1, 1.1).cone(0.15, 0.34, 0x3fa04c, 0, 0.35, 0.22, 1.5).plate([[0, 0], [0.09, 0.15], [0.06, 0.42], [-0.03, 0.2]], 0.03, 0xe2392b, 0.18, 0.33, -0.05, -0.7, 1.57);
    } }),
  gunslinger: (n) => ({ w: 0.22, th: 0.4, leg: 0.32, hr: 0.19, at: 0.075, top: 0xb5672e, sleeve: 0xb5672e, hand: 0x5a3426, boot: 0x5a3426, leg_c: 0x3f4f78, wpn: 'pistol', skin: pick(n, SKIN), cape: 0xb5672e, capeLen: 0.44, split: true,
    deco(T, H, L, R, C, o) {
      T.box(0.2, 0.34, 0.08, 0xf4e3b8, 0, 0.21, 0.13).box(0.42, 0.08, 0.32, 0x5a3426, 0, 0.03, 0, 0, 0, 0.12).box(0.1, 0.08, 0.05, GOLD, 0, 0.03, 0.17).box(0.09, 0.2, 0.12, 0x5a3426, 0.22, -0.06, 0.02);
      T.cone(0.2, 0.2, 0xe2392b, 0, 0.32, 0.1, Math.PI - 0.35).ring(0.13, 0.055, 0xe2392b, 0, 0.38, 0, 1.57);
      eyes(H, 0.19, { brow: o.hc, angry: 0.2 }); hair(H, 0.19, o.hc, 'plain'); H.box(0.2, 0.05, 0.06, o.hc, 0, 0.1, 0.18);
      H.lathe([[0.2, 0.03], [0.33, 0], [0.44, 0.07], [0.43, 0.09], [0.3, 0.04], [0, 0.05]], 0xe0a35a, 0, 0.27, 0, 1.08, 0.95).lathe([[0.21, 0], [0.19, 0.17], [0.13, 0.24], [0, 0.18]], 0xe0a35a, 0, 0.28, 0).cyl(0.216, 0.222, 0.06, 0x5a3426, 0, 0.34, 0);
    } }),
  marksman: (n) => ({ w: 0.2, th: 0.42, leg: 0.34, hr: 0.185, at: 0.065, top: 0x5a5f86, sleeve: 0x5a5f86, hand: 0x3a3454, boot: 0x3a3454, leg_c: 0x474b6e, wpn: 'rifle', skin: pick(n, SKIN),
    deco(T, H, L, R, C, o) {
      T.lathe([[0.4, 0.02], [0.39, 0.05], [0.24, 0.3], [0.13, 0.43], [0, 0.44]], 0xf0a818, 0, 0, 0, 1, 0.85).lathe([[0.355, 0.115], [0.36, 0.118], [0.315, 0.185], [0.3, 0.185]], 0x7a3b6a, 0, 0, 0, 1.02, 0.87).lathe([[0.28, 0.23], [0.285, 0.235], [0.255, 0.285], [0.24, 0.28]], 0xfff0d0, 0, 0, 0, 1.03, 0.88).ring(0.13, 0.06, 0x7a3b6a, 0, 0.43, 0, 1.57);
      eyes(H, 0.185, {}); hair(H, 0.185, o.hc, 'bun'); H.ring(0.185, 0.03, 0x3a3454, 0, 0.27, 0, 1.45);
      for (const s of [-1, 1]) H.cyl(0.07, 0.07, 0.07, 0x3a3454, s * 0.075, 0.28, 0.18, 1.57).cyl(0.052, 0.052, 0.08, 0x5ff0e0, s * 0.075, 0.28, 0.185, 1.57);
    } }),
  sapper: (n) => ({ S: 0.95, w: 0.32, th: 0.4, leg: 0.2, hr: 0.22, at: 0.1, top: 0xf0a818, sleeve: 0xe8dcc0, hand: 0x7c4326, boot: 0x4a3040, leg_c: 0x6a4a3a, wpn: 'blunder', skin: pick(n, SKIN),
    deco(T, H, L, R) {
      T.box(0.4, 0.42, 0.26, 0x7c4326, 0, 0.22, -0.3).box(0.44, 0.12, 0.3, hex(0x7c4326, 0.75), 0, 0.41, -0.3).box(0.56, 0.1, 0.44, 0x4a3040, 0, 0.04, 0);
      for (let i = 0; i < 4; i++) T.cyl(0.048, 0.048, 0.34, 0xe2392b, -0.15 + i * 0.1, 0.56, -0.3, 0.1 * (i % 2), 0, (i - 1.5) * 0.08).cyl(0.01, 0.01, 0.12, WHITE, -0.16 + i * 0.105, 0.77, -0.3);
      const b = 0xd4581e; eyes(H, 0.22, { brow: b }); H.ball(0.21, b, 0, 0.09, 0.09, 1.15, 1, 0.85).cone(0.18, 0.34, b, 0, -0.1, 0.17, Math.PI - 0.15).ball(0.07, 0xef9a78, 0, 0.18, 0.23).ring(0.05, 0.025, GOLD, 0, -0.16, 0.2, 1.4);
      H.lathe([[0.3, 0], [0.31, 0.03], [0.24, 0.05], [0.23, 0.16], [0.12, 0.25], [0, 0.27]], 0xffd23a, 0, 0.27, 0).box(0.07, 0.25, 0.44, 0xf0a818, 0, 0.42, 0).cyl(0.075, 0.06, 0.08, STEEL, 0, 0.39, 0.25, 1.57).add(new THREE.SphereGeometry(0.058, 10, 8), 0xfff6b0, 0, 0.39, 0.28, 0, 0, 0, 1, 1, 0.6, 1.4);
    } }),
  mage: (n) => ({ w: 0.2, th: 0.4, leg: 0.3, hr: 0.2, at: 0.07, top: 0x7a3fd0, sleeve: 0x7a3fd0, hand: pick(n, SKIN), robe: 0x7a3fd0, trim: GOLD, wpn: 'staff', skin: pick(n, SKIN),
    deco(T, H, L, R, C, o) {
      T.box(0.4, 0.07, 0.31, GOLD, 0, 0.03, 0).ring(0.16, 0.045, GOLD, 0, 0.36, 0, 1.57);
      for (const A of [L, R]) A.cyl(0.075, 0.15, 0.2, o.robe, 0, -0.17, 0).cyl(0.155, 0.155, 0.035, GOLD, 0, -0.27, 0);
      const w = 0xf4f0ff; eyes(H, 0.2, { brow: w }); hair(H, 0.2, w, 'long'); H.ball(0.06, 0xef9a78, 0, 0.18, 0.21).lathe([[0, -0.44], [0.07, -0.3], [0.16, -0.05], [0.17, 0.12], [0, 0.14]], w, 0, 0, 0.12, 1, 0.6);
      const h = o.robe; H.lathe([[0.2, 0.03], [0.46, -0.04], [0.47, -0.015], [0.24, 0.08], [0, 0.08]], h, 0, 0.27, 0, 1, 1, -0.08).cyl(0.225, 0.245, 0.08, GOLD, 0, 0.34, 0).horn([[0, 0.34, 0], [0, 0.52, -0.02], [0.03, 0.7, -0.09], [0.1, 0.8, -0.23], [0.13, 0.76, -0.36]], 0.225, 0.02, h).ball(0.055, GOLD, 0.13, 0.74, -0.38);
      const st = []; for (let i = 0; i < 10; i++) { const a = i * 0.628, q = i % 2 ? 0.034 : 0.078; st.push([Math.sin(a) * q, Math.cos(a) * q]); }
      H.plate(st, 0.05, GOLD, 0, 0.5, 0.18, -0.3).plate(st, 0.05, GOLD, 0.1, 0.5, -0.19, 0.3).plate(st, 0.05, GOLD, -0.09, 0.62, -0.18, 0.4);
    } }),
  cleric: (n) => ({ w: 0.24, th: 0.4, leg: 0.3, hr: 0.2, at: 0.08, top: 0xfff3dc, sleeve: 0xfff3dc, hand: pick(n, SKIN), robe: 0xfff3dc, trim: 0xe2392b, wpn: 'mace', off: 'round', offc: [0xe2392b, GOLD], skin: pick(n, SKIN), cape: 0xe2392b,
    deco(T, H, L, R, C, o) {
      T.box(0.13, 0.42, 0.06, 0xe2392b, 0, 0.18, 0.17).box(0.46, 0.07, 0.34, GOLD, 0, 0.03, 0); for (const A of [L, R]) A.ball(0.125, GOLD, 0, 0.03, 0, 1, 0.8, 1);
      eyes(H, 0.2, { brow: o.hc }); hair(H, 0.2, o.hc, pick(n >> 1, ['long', 'plain', 'bun']));
      H.cyl(0.27, 0.27, 0.035, GOLD, 0, 0.3, -0.24, 1.57, 0, 0, 24).cyl(0.2, 0.2, 0.05, 0xfff0a0, 0, 0.3, -0.24, 1.57, 0, 0, 24); for (let i = 0; i < 12; i++) { const a = i * 0.5236; H.cone(0.055, 0.15, GOLD, Math.sin(a) * 0.32, 0.3 + Math.cos(a) * 0.32, -0.24, 0, 0, -a, 4); }
    } }),

  'goblin:knives': (n) => goblin(n, 'dagger', 0xb0482a),
  'goblin:spear': (n) => goblin(n, 'spear', 0x2f6fa0),
  gobarcher: (n) => goblin(n, 'bow', 0x8a3f9a),
  'bandit:buckler': (n) => ({ ...CAST['bandit:cutlass'](n), off: 'round', offc: [0x7a3fa0, STEEL], S: 1.08 }),
  'bandit:knives': (n) => ({ ...CAST['bandit:cutlass'](n), wpn: 'dagger', offw: 'dagger', S: 0.94, leg_c: 0x3a2a3c }),
  'bandit:cutlass': (n) => ({ w: 0.25, th: 0.4, leg: 0.3, hr: 0.2, at: 0.085, top: 0xf4e3c8, sleeve: 0xf4e3c8, hand: pick(n, SKIN), boot: 0x3a2a3c, leg_c: 0x4b5f78, wpn: 'cutlass', skin: pick(n, SKIN),
    deco(T, H, L, R) {
      for (let i = 0; i < 3; i++) T.lathe([[0.205 + i * 0.022, 0], [0.225 + i * 0.022, 0.005], [0.23 + i * 0.022, 0.055], [0.2 + i * 0.022, 0.06]], 0xc8402f, 0, 0.09 + i * 0.11, 0, 1.04, 0.79);
      for (const A of [L, R]) A.cyl(0.098, 0.098, 0.05, 0xc8402f, 0, -0.07, 0).cyl(0.094, 0.094, 0.05, 0xc8402f, 0, -0.18, 0); T.box(0.42, 0.09, 0.33, 0x3a2a3c, 0, 0.03, 0);
      eyes(H, 0.2, { white: true, angry: 0.35, brow: INK }); const c = pick(n, [0x2f8f6b, 0x7a3fa0, 0xe08a1f]); H.ball(0.215, c, 0, 0.27, -0.03, 1, 0.72, 1).cone(0.08, 0.24, c, 0.1, 0.24, -0.27, -2.2, 0, 0.5).cone(0.07, 0.2, c, -0.02, 0.2, -0.28, -2.6).ball(0.21, INK, 0, 0.1, 0.03, 1, 0.52, 1);
    } }),
  gunhand: (n) => ({ w: 0.24, th: 0.4, leg: 0.31, hr: 0.2, at: 0.08, top: 0x4d3a5f, sleeve: 0xf4e3c8, hand: pick(n, SKIN), boot: 0x3a2a3c, leg_c: 0x6a4a50, wpn: 'pistol', skin: pick(n, SKIN),
    deco(T, H) {
      T.box(0.15, 0.32, 0.06, 0xf4e3c8, 0, 0.22, 0.155).box(0.4, 0.08, 0.32, 0x3a2a3c, 0, 0.03, 0).box(0.14, 0.08, 0.05, 0xe2392b, 0, 0.36, 0.17);
      eyes(H, 0.2, { white: true, brow: INK, angry: 0.35 }); H.horn([[-0.2, 0.15, 0.13], [-0.1, 0.09, 0.2], [0, 0.13, 0.21]], 0.02, 0.05, INK).horn([[0.2, 0.15, 0.13], [0.1, 0.09, 0.2], [0, 0.13, 0.21]], 0.02, 0.05, INK).ball(0.05, 0xef9a78, 0, 0.19, 0.21);
      H.lathe([[0.2, 0.02], [0.3, 0.02], [0.32, 0.06], [0.3, 0.06], [0.21, 0.04]], INK, 0, 0.27, 0).ball(0.215, 0x3a2f55, 0, 0.32, 0, 1, 0.95, 1).cyl(0.222, 0.222, 0.06, 0xe2392b, 0, 0.35, 0);
    } }),
  deadeye: (n) => ({ w: 0.23, th: 0.4, leg: 0.31, hr: 0.2, at: 0.08, top: 0x7a8a3a, sleeve: 0x7a8a3a, hand: pick(n, SKIN), boot: 0x4a3040, leg_c: 0x6a5238, wpn: 'rifle', skin: pick(n, SKIN),
    deco(T, H) {
      const f = 0xb5764a; T.lathe([[0.3, 0.08], [0.3, 0.12], [0.22, 0.36], [0.12, 0.42], [0, 0.42]], 0x5a6a30, 0, 0, 0, 1, 0.85).ring(0.16, 0.075, f, 0, 0.4, 0, 1.57);
      eyes(H, 0.2, { white: true, brow: 0x4a3040, angry: 0.3 }); H.ball(0.18, 0x4a3040, 0, 0.09, 0.07, 1.05, 0.75, 0.9).ball(0.05, 0xef9a78, 0, 0.17, 0.21);
      H.cyl(0.21, 0.25, 0.17, f, 0, 0.35, 0).ball(0.21, f, 0, 0.42, 0, 1, 0.5, 1).ball(0.075, f, 0.15, 0.5, 0.05).ball(0.075, f, -0.15, 0.5, 0.05); for (let i = 0; i < 5; i++) H.ball(0.085 - i * 0.006, i % 2 ? WHITE : f, 0.02, 0.3 - i * 0.095, -0.24 - Math.sin(i * 0.7) * 0.07);
    } }),
  'captain:orders': (n) => ({ ...CAST['captain:gun'](n), wpn: 'cutlass', off: 'round', offc: [0xc8281f, GOLD] }),
  'captain:gun': (n) => ({ S: 1.32, w: 0.32, th: 0.44, leg: 0.27, hr: 0.2, at: 0.1, top: 0xc8281f, sleeve: 0xc8281f, hand: 0x3a2a3c, boot: 0x2b2440, leg_c: 0xf4e3c8, wpn: 'blunder', skin: pick(n, SKIN), cape: 0xc8281f, capeLen: 0.46, split: true,
    deco(T, H, L, R) {
      T.box(0.24, 0.38, 0.08, 0xf4e3c8, 0, 0.22, 0.19).box(0.56, 0.1, 0.44, INK, 0, 0.04, 0).box(0.13, 0.11, 0.05, GOLD, 0, 0.04, 0.23); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) T.ball(0.028, GOLD, s * 0.15, 0.13 + i * 0.1, 0.225);
      for (const A of [L, R]) { A.cyl(0.15, 0.13, 0.07, GOLD, 0, 0.09, 0).cyl(0.13, 0.13, 0.09, 0xf4e3c8, 0, -0.2, 0); for (let i = 0; i < 8; i++) A.box(0.035, 0.1, 0.035, GOLD, Math.sin(i * 0.785) * 0.14, 0.03, Math.cos(i * 0.785) * 0.14); }
      eyes(H, 0.2, { white: true, brow: INK, angry: 0.4 }); H.cyl(0.07, 0.07, 0.04, INK, 0.078, 0.205, 0.195, 1.57).box(0.42, 0.03, 0.03, INK, 0, 0.26, 0.17, 0, 0, 0.35).ball(0.2, INK, 0, 0.08, 0.07, 1.1, 0.95, 0.9).cone(0.15, 0.28, INK, 0, -0.1, 0.13, Math.PI - 0.2).ball(0.055, 0xef9a78, 0, 0.17, 0.22);
      H.lathe([[0.22, 0], [0.2, 0.16], [0, 0.22]], INK, 0, 0.3, 0); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 1.047; H.plate([[-0.4, 0], [0.4, 0], [0.3, 0.17], [0, 0.26], [-0.3, 0.17]], 0.05, INK, Math.sin(a) * 0.2, 0.28, Math.cos(a) * 0.2, 0, a).box(0.76, 0.045, 0.07, GOLD, Math.sin(a) * 0.21, 0.29, Math.cos(a) * 0.21, 0, a); }
      H.horn([[-0.2, 0.42, 0], [-0.3, 0.7, -0.05], [-0.2, 0.85, -0.25], [-0.02, 0.8, -0.42]], 0.05, 0.1, WHITE);
    } }),
  'skeleton:sword': (n) => bones(n, 'cutlass'),
  'skeleton:shield': (n) => bones(n, 'cutlass', 'round'),
  'skeleton:spear': (n) => bones(n, 'spear'),
  bonebow: (n) => bones(n, 'crossbow'),
  zombie: (n) => ({ w: 0.25, th: 0.4, leg: 0.28, hr: 0.21, at: 0.08, hunch: 0.35, top: pick(n, [0x8a5a8f, 0xc07a3a, 0x54789a]), sleeve: 0x8fc27a, hand: 0x8fc27a, boot: 0x8fc27a, leg_c: 0x4a4560, wpn: 'plank', skin: 0x8fc27a, reach: true,
    deco(T, H, L, R, C, o) {
      T.ball(0.09, 0x8fc27a, 0.12, 0.15, 0.13).box(0.05, 0.12, 0.05, BONE, 0.09, 0.17, 0.19, 0, 0, 0.4).box(0.05, 0.12, 0.05, BONE, 0.15, 0.13, 0.17, 0, 0, 0.4); L.cyl(0.11, 0.12, 0.12, o.top, 0, 0, 0); R.cyl(0.11, 0.12, 0.09, o.top, 0, 0.02, 0);
      H.ball(0.075, WHITE, -0.08, 0.23, 0.17).ball(0.028, INK, -0.08, 0.23, 0.24).ball(0.055, WHITE, 0.08, 0.2, 0.18).ball(0.022, INK, 0.08, 0.19, 0.235).box(0.21, 0.09, 0.1, INK, 0, 0.07, 0.17, 0.1, 0, -0.12); for (const x of [-0.06, 0.02, 0.07]) H.box(0.035, 0.05, 0.03, BONE, x, 0.1, 0.225);
      H.ball(0.1, 0xf08a9a, 0.09, 0.4, -0.02, 1, 0.6, 1).ring(0.1, 0.022, 0x6a9a5a, 0.09, 0.38, -0.02, 1.4, 0.2); for (const x of [-0.12, -0.05, -0.16]) H.cone(0.04, 0.2, 0x3a3450, x, 0.42, -0.05, -0.3, 0, -x * 3, 5);
    } }),
  'orc:axe': (n) => orc(n, 'axe', 0x5fa03f, 0x8a3a2a),
  'orc:shield': (n) => ({ ...orc(n, 'cleaver', 0x4f8f45, 0x5a3f8f), off: 'round', offc: [0x5a3f8f, 0x7f8aa0] }),
  spear: (n) => orc(n, 'spear', 0x77ab3c, 0x2f6fa0),
  hag: (n) => ({ w: 0.24, th: 0.36, leg: 0.27, hr: 0.2, at: 0.06, hunch: 0.55, top: 0x4b3a72, sleeve: 0x4b3a72, hand: 0x8ac0a0, robe: 0x4b3a72, trim: 0x7f9a3a, wpn: 'lantern', skin: 0x8ac0a0,
    deco(T, H, L, R) {
      T.ball(0.3, 0x5f7a34, 0, 0.27, -0.12, 1.1, 0.85, 0.9); for (let i = 0; i < 9; i++) T.cone(0.075, 0.26, i % 2 ? 0x7f9a3a : 0x5f7a34, Math.sin(i * 0.7 - 2.8) * 0.29, 0.07, Math.cos(i * 0.7 - 2.8) * 0.26 - 0.03, Math.PI, 0, 0, 5);
      T.cyl(0.03, 0.04, 0.1, BONE, 0.12, 0.55, -0.18).ball(0.095, 0xe2392b, 0.12, 0.61, -0.18, 1, 0.65, 1).cyl(0.02, 0.03, 0.08, BONE, -0.08, 0.53, -0.25).ball(0.065, 0xf08a1f, -0.08, 0.58, -0.25, 1, 0.65, 1);
      eyes(H, 0.2, { white: 0xffe84a, brow: 0x4a7a64, angry: 0.4, size: 0.12 }); H.horn([[0, 0.2, 0.17], [0, 0.19, 0.32], [0, 0.1, 0.42]], 0.055, 0.02, 0x8ac0a0).ball(0.025, 0x5a8a6a, 0.02, 0.21, 0.3).box(0.15, 0.03, 0.04, INK, 0, 0.07, 0.185, 0, 0, 0.1);
      const h = 0xe8e2d0; for (let i = 0; i < 11; i++) { const a = -2.3 + i * 0.46; H.horn([[Math.sin(a) * 0.12, 0.36, -Math.cos(a) * 0.1 - 0.03], [Math.sin(a) * 0.3, 0.32 + (i % 2) * 0.07, -Math.cos(a) * 0.23 - 0.05], [Math.sin(a) * 0.36, 0.06 - (i % 3) * 0.06, -Math.cos(a) * 0.3 - 0.05]], 0.085, 0.025, h); }
      H.ball(0.2, h, 0, 0.27, -0.06, 1.02, 0.85, 1); for (const s of [-1, 1]) H.horn([[s * 0.1, 0.4, 0], [s * 0.22, 0.6, 0], [s * 0.2, 0.8, 0.05]], 0.035, 0.012, 0x6b4030).horn([[s * 0.2, 0.58, 0], [s * 0.34, 0.66, 0.03]], 0.028, 0.01, 0x6b4030);
    } }),
  'troll:boulder': (n) => ({ ...CAST['troll:trunk'](n), wpn: 'boulder' }),
  'troll:trunk': (n) => ({ S: 1.5, w: 0.4, th: 0.46, leg: 0.22, hr: 0.2, at: 0.14, al: 0.44, hunch: 0.4, top: 0x4f8f92, sleeve: 0x4f8f92, hand: 0x3f787c, boot: 0x3f787c, leg_c: 0x4f8f92, wpn: 'trunk', skin: 0x5fa3a4,
    deco(T, H, L, R) {
      T.ball(0.3, 0xbfd8b4, 0, 0.19, 0.12, 1, 0.9, 0.75).lathe([[0.36, -0.1], [0.38, 0.02], [0.33, 0.06]], 0xb5764a, 0, 0, 0, 1.05, 0.8);
      for (const [x, y, z, r] of [[0, 0.46, -0.2, 0.26], [0.22, 0.36, -0.2, 0.18], [-0.23, 0.38, -0.18, 0.19], [0, 0.2, -0.3, 0.2]]) T.add(new THREE.DodecahedronGeometry(r, 0), 0xb9b2a8, x, y, z, x * 9, y * 7, 1); T.ball(0.2, 0x7fae3a, 0.02, 0.63, -0.22, 1.2, 0.45, 1).ball(0.12, 0x7fae3a, -0.24, 0.5, -0.2, 1, 0.5, 1);
      T.cyl(0.035, 0.045, 0.15, BONE, 0.08, 0.76, -0.24).ball(0.12, 0xe2392b, 0.08, 0.84, -0.24, 1, 0.6, 1).ball(0.03, WHITE, 0.12, 0.89, -0.17).ball(0.03, WHITE, 0.03, 0.9, -0.2);
      eyes(H, 0.2, { white: 0xffe84a, brow: 0x35666a, angry: 0.35, size: 0.11, y: 1.15 }); H.ball(0.11, 0x79bdbd, 0, 0.17, 0.22, 0.9, 1.2, 1).ball(0.17, 0x5fa3a4, 0, 0.05, 0.09, 1.2, 0.7, 1).box(0.24, 0.035, 0.05, INK, 0, 0.055, 0.235); for (const s of [-1, 1]) H.cone(0.04, 0.17, BONE, s * 0.1, 0.12, 0.24, 0, 0, s * -0.2).cone(0.09, 0.28, 0x5fa3a4, s * 0.27, 0.24, 0, 0, 0, s * -1.2);
      for (const A of [L, R]) A.ball(0.13, 0x3f787c, 0, -0.4, 0.02, 1.15, 0.9, 1.15).ball(0.06, 0x7fae3a, 0.03, 0.12, 0, 2, 0.6, 1.6);
    } }),
  'soldier:sword': (n) => trooper(n, 'sword', {}),
  'soldier:spear': (n) => trooper(n, 'spear', {}),
  'soldier:shield': (n) => trooper(n, 'sword', { off: 'kite', offc: [0x8f2440, STEEL], w: 0.28 }),
  'soldier:spearshield': (n) => trooper(n, 'spear', { off: 'kite', offc: [0x3a2a3c, GOLD], w: 0.28 }),
  crossman: (n) => trooper(n, 'crossbow', { w: 0.22 }),
  'warlord:shield': (n) => ({ ...CAST['warlord:axe'](n), wpn: 'sword', wc: 0xe2392b, off: 'kite', offc: [0x3c3a56, 0xe2392b] }),
  'warlord:axe': (n) => ({ S: 1.32, w: 0.34, th: 0.44, leg: 0.27, hr: 0.2, at: 0.115, top: 0x3c3a56, sleeve: 0x3c3a56, hand: 0x2a2840, boot: 0x2a2840, leg_c: 0x2a2840, wpn: 'axe', wc: 0xe2392b, cape: 0x8f2440, capeLen: 0.56,
    deco(T, H, L, R) {
      T.box(0.58, 0.1, 0.44, 0x8f2440, 0, 0.04, 0).plate([[-0.17, 0.1], [0, 0.2], [0.17, 0.1], [0.06, -0.02], [0, -0.16], [-0.06, -0.02]], 0.05, 0xe2392b, 0, 0.23, 0.265);
      for (const A of [L, R]) { A.ball(0.2, 0x4d4a6e, 0, 0.04, 0, 1.1, 0.85, 1.1); for (const x of [-0.1, 0, 0.1]) A.cone(0.045, 0.2, STEEL, x, 0.22, 0, 0, 0, -x * 4); }
      H.lathe([[0.22, 0], [0.25, 0.12], [0.24, 0.3], [0.14, 0.43], [0, 0.45]], 0x3c3a56).box(0.34, 0.045, 0.1, 0x14101f, 0, 0.25, 0.2); for (const s of [-1, 1]) { H.add(new THREE.SphereGeometry(0.032, 8, 6), 0xff4a2a, s * 0.08, 0.25, 0.245, 0, 0, 0, 1.4, 0.8, 1, 1.6).horn([[s * 0.2, 0.33, 0], [s * 0.4, 0.38, 0], [s * 0.42, 0.66, 0.04]], 0.07, 0.012, STEEL); for (let i = 0; i < 3; i++) H.box(0.02, 0.09, 0.03, 0x14101f, s * (0.03 + i * 0.045), 0.1, 0.235); }
    } }),
  'wolf:grown': () => ({ quad: true }),
  hound: () => ({ quad: true, S: 0.74, fur: 0xb5743a, collar: 0x1668c4 }),
  turret: () => ({ still: true }),
  'wolf:young': () => ({ quad: true, S: 0.8, fur: 0x3a4258 }),
  'wolf:alpha': () => ({ quad: true, S: 1.22, fur: 0xa8452f }),
};
function goblin(n, wpn, cloth) {
  const g = pick(n, [0x86c23a, 0x6fb545, 0xa3c93a]);
  return { S: 0.88, w: 0.17, th: 0.28, leg: 0.19, hr: 0.27, at: 0.06, al: 0.27, hunch: 0.15, top: cloth, sleeve: g, hand: g, boot: g, leg_c: 0x6a4a3a, wpn, offw: wpn === 'dagger' ? 'dagger' : null, skin: g,
    deco(T, H) {
      T.box(0.33, 0.07, 0.27, 0x4a3040, 0, 0.03, 0); if (wpn === 'bow') T.cyl(0.08, 0.07, 0.34, 0x4a3040, 0.06, 0.25, -0.2, 0, 0, -0.35).box(0.08, 0.12, 0.03, WHITE, 0.13, 0.48, -0.2, 0, 0, -0.35).box(0.08, 0.12, 0.03, 0xe2392b, 0.17, 0.46, -0.16, 0, 0.6, -0.35);
      for (const s of [-1, 1]) H.plate([[0, -0.09], [0.36, 0.1], [0.42, 0.2], [0.24, 0.17], [0, 0.12]], 0.06, g, s * 0.2, 0.28, 0, 0, s < 0 ? Math.PI : 0).plate([[0.06, -0.03], [0.28, 0.1], [0.06, 0.07]], 0.075, 0xf08a8a, s * 0.2, 0.28, 0, 0, s < 0 ? Math.PI : 0).ball(0.085, 0xffe84a, s * 0.11, 0.33, 0.215, 1, 0.9, 0.55).ball(0.034, INK, s * 0.1, 0.325, 0.265).box(0.17, 0.05, 0.05, hex(g, 0.6), s * 0.11, 0.41, 0.235, 0, s * 0.3, s * 0.4);
      H.cone(0.055, 0.22, hex(g, 0.9), 0, 0.23, 0.34, 1.75).box(0.29, 0.085, 0.08, INK, 0, 0.115, 0.21, 0.25); for (let i = 0; i < 5; i++) H.cone(0.027, 0.065, WHITE, -0.11 + i * 0.055, i % 2 ? 0.095 : 0.14, 0.26, i % 2 ? 0 : Math.PI, 0, 0, 4);
      if (wpn === 'bow') H.lathe([[0.28, -0.06], [0.285, 0.06], [0.2, 0.2], [0, 0.27]], cloth, 0, 0.36, -0.07).cone(0.12, 0.3, cloth, 0, 0.6, -0.17, -0.8); else { H.lathe([[0.275, 0], [0.26, 0.08], [0.15, 0.18], [0, 0.2]], 0x8a93a8, 0, 0.38, -0.01).cone(0.045, 0.17, 0x8a93a8, 0, 0.64, 0).ring(0.27, 0.025, 0x59607a, 0, 0.39, -0.01, 1.57); }
    } };
}
function trooper(n, wpn, o) {
  const red = 0x8f2440;
  return { w: 0.25, th: 0.4, leg: 0.28, hr: 0.2, at: 0.085, top: red, sleeve: 0x8a93a8, hand: 0x59607a, boot: 0x3a2a3c, leg_c: 0x59607a, wpn, skin: pick(n, SKIN), ...o,
    deco(T, H, L, R) {
      T.box(0.14, 0.4, 0.05, 0xf4e3c8, 0, 0.2, 0.175).box(0.46, 0.08, 0.36, 0x3a2a3c, 0, 0.04, 0).ring(0.14, 0.055, 0x8a93a8, 0, 0.38, 0, 1.57); for (const A of [L, R]) A.ball(0.13, STEEL, 0, 0.03, 0, 1.05, 0.8, 1.05);
      if (wpn === 'crossbow') { T.cyl(0.085, 0.075, 0.32, 0x7c4326, 0.05, 0.22, -0.24, 0, 0, -0.3); for (const x of [0.05, 0.12]) T.cone(0.03, 0.12, 0xf4e3c8, x + 0.03, 0.43, -0.24, 0, 0, -0.3); }
      eyes(H, 0.2, { white: true, brow: 0x3a2a3c, angry: 0.3 }); H.ring(0.2, 0.05, 0x8a93a8, 0, 0.17, -0.02, 0.15, 0, 0, 1, 1.15, 1);
      if (o.off) H.lathe([[0.23, 0], [0.235, 0.08], [0.17, 0.2], [0, 0.26]], STEEL, 0, 0.27, -0.01).box(0.06, 0.2, 0.06, STEEL, 0, 0.21, 0.22).cone(0.05, 0.16, red, 0, 0.58, -0.01);
      else H.lathe([[0.2, 0.05], [0.36, 0], [0.37, 0.02], [0.23, 0.09], [0.19, 0.2], [0, 0.27]], STEEL, 0, 0.26, 0).box(0.03, 0.05, 0.4, 0x8a93a8, 0, 0.5, 0);
    } };
}
function bones(n, wpn, off = null) {
  return { w: 0.2, th: 0.38, leg: 0.32, hr: 0.21, at: 0.042, top: null, sleeve: BONE, hand: BONE, boot: BONE, leg_c: BONE, thin: true, wpn, off, offc: [0x9a5c30, 0x7f8aa0], wc: wpn === 'cutlass' ? 0xb0a48a : undefined, skin: BONE, cape: wpn === 'crossbow' ? 0x5a3f8f : null, capeLen: 0.4,
    deco(T, H, L, R) {
      T.cyl(0.035, 0.035, 0.4, BONE, 0, 0.18, -0.03).ball(0.13, BONE, 0, 0.01, 0, 1.15, 0.55, 0.8).ball(0.15, INK, 0, 0.25, 0, 1.05, 1.05, 0.7); for (let i = 0; i < 3; i++) T.ring(0.165 - i * 0.012, 0.028, BONE, 0, 0.32 - i * 0.085, 0, 1.45, 0, 0, 1.08, 0.8, 1); T.box(0.05, 0.22, 0.05, BONE, 0, 0.25, 0.13).cyl(0.035, 0.035, 0.38, BONE, 0, 0.36, 0, 0, 0, 1.57);
      for (const A of [L, R]) A.ball(0.075, BONE, 0, 0, 0);
      H.ball(0.215, BONE, 0, 0.24, 0).box(0.22, 0.14, 0.2, BONE, 0, 0.055, 0.07).ball(0.068, INK, -0.085, 0.225, 0.17, 1, 1.15, 0.6).ball(0.068, INK, 0.085, 0.225, 0.17, 1, 1.15, 0.6).cone(0.03, 0.06, INK, 0, 0.13, 0.2); for (const s of [-1, 1]) H.add(new THREE.SphereGeometry(0.026, 8, 6), 0xff5a2a, s * 0.08, 0.225, 0.21, 0, 0, 0, 1, 1, 1, 1.6); for (let i = 0; i < 4; i++) H.box(0.014, 0.075, 0.03, INK, -0.06 + i * 0.04, 0.05, 0.165);
      if (wpn === 'crossbow') { H.lathe([[0.235, 0], [0.225, 0.09], [0.13, 0.2], [0, 0.22]], 0x7f8aa0, 0, 0.29, -0.01).ring(0.23, 0.028, GOLD, 0, 0.3, -0.01, 1.57); for (const s of [-1, 1]) H.horn([[s * 0.2, 0.37, 0], [s * 0.36, 0.42, 0], [s * 0.38, 0.6, 0.03]], 0.055, 0.012, 0xe8d6a8); }
      else if (n % 2) H.lathe([[0.235, 0], [0.22, 0.1], [0.1, 0.19], [0, 0.2]], 0xb0703a, 0, 0.3, -0.01).box(0.05, 0.05, 0.46, 0x7a4a34, 0, 0.46, -0.01);
    } };
}
function orc(n, wpn, g, cloth) {
  return { S: 1.12, w: 0.36, th: 0.42, leg: 0.24, hr: 0.18, at: 0.12, al: 0.36, hunch: 0.25, top: g, sleeve: g, hand: hex(g, 0.85), boot: 0x4a3040, leg_c: cloth, wpn, skin: g,
    deco(T, H, L, R) {
      T.box(0.6, 0.1, 0.44, 0x4a3040, 0, 0.03, 0).plate([[-0.14, 0], [0.14, 0], [0.1, -0.24], [0, -0.2], [-0.1, -0.24]], 0.04, cloth, 0, 0, 0.21).box(0.09, 0.52, 0.05, 0x4a3040, 0, 0.23, 0.26, 0, 0, 0.75).cyl(0.075, 0.075, 0.05, GOLD, 0, 0.23, 0.275, 1.57);
      L.ball(0.17, 0x7f8aa0, 0.02, 0.06, 0, 1.1, 0.85, 1.1).cone(0.05, 0.2, BONE, 0.06, 0.25, 0, 0, 0, -0.25).cone(0.045, 0.16, BONE, 0.17, 0.15, 0, 0, 0, -1); for (const A of [L, R]) A.cyl(0.13, 0.12, 0.1, 0x4a3040, 0, -0.22, 0);
      eyes(H, 0.18, { white: 0xffd23a, brow: hex(g, 0.55), angry: 0.45, size: 0.12, y: 1.1 }); H.ball(0.15, g, 0, 0.07, 0.08, 1.25, 0.72, 1).ball(0.045, hex(g, 0.85), 0, 0.16, 0.2, 1.4, 0.9, 1).box(0.2, 0.03, 0.05, INK, 0, 0.09, 0.215); for (const s of [-1, 1]) H.cone(0.038, 0.17, BONE, s * 0.09, 0.14, 0.215, 0.1, 0, s * -0.15).cone(0.065, 0.2, g, s * 0.2, 0.2, 0, 0, 0, s * -1.2);
      if (wpn === 'spear') { H.ball(0.185, 0x3a2436, 0, 0.22, -0.05, 1, 0.9, 1); for (const s of [-1, 1]) H.horn([[s * 0.15, 0.2, -0.05], [s * 0.24, 0, 0], [s * 0.22, -0.2, 0.05]], 0.065, 0.03, 0x3a2436).ball(0.045, 0xe2392b, s * 0.23, -0.12, 0.03); H.box(0.32, 0.04, 0.05, WHITE, 0, 0.14, 0.165); }
      else H.cyl(0.05, 0.07, 0.1, 0xe2392b, 0, 0.38, -0.05).horn([[0, 0.4, -0.05], [0, 0.6, -0.1], [0, 0.55, -0.32]], 0.085, 0.02, 0x3a2436);
    } };
}

// Kits: what changes from the class's own look. `more` adds to it.
const robe = (r, gem, trim = GOLD) => ({ top: r, sleeve: r, robe: r, trim, wc: gem });
const KITS = {
  'reaver:hatchets': { wpn: 'hatchet', offw: 'hatchet' }, 'reaver:maul': { wpn: 'maul', leg_c: 0x4a5a8a },
  'reaver:hook': { wpn: 'sickle', more(T, H, L) { for (let i = 0; i < 6; i++) T.ring(0.05, 0.017, 0x59607a, -0.2 + i * 0.08, 0.36 - i * 0.055, 0.24, 0, i % 2 ? 1.2 : 0.3, 0.8); L.ring(0.13, 0.03, 0x59607a, 0, -0.12, 0, 1.57); } },
  'rogue:poison': { more(T) { for (const [x, k] of [[-0.12, 0x8df04a], [0, 0xb85af0], [0.12, 0x8df04a]]) T.cyl(0.035, 0.045, 0.12, k, x, 0.0, 0.17).cyl(0.02, 0.02, 0.05, WOOD, x, 0.08, 0.17); } },
  'rogue:trapper': { more(T) { T.ring(0.16, 0.035, 0x7d86a3, 0, 0.2, -0.2, 0, 0, 0); for (let i = 0; i < 8; i++) T.cone(0.03, 0.09, STEEL, Math.sin(i * 0.785) * 0.12, 0.2 + Math.cos(i * 0.785) * 0.12, -0.2, 0, 0, Math.PI - i * 0.785, 4); } },
  'rogue:garrotte': { offw: null, wpn: 'dagger', more(T, H, L) { L.ring(0.1, 0.012, WHITE, 0, -0.33, 0.06, 0.3).ball(0.03, WOOD, 0.1, -0.33, 0.06); T.box(0.42, 0.08, 0.32, 0x14101f, 0, 0.2, 0, 0, 0, 0.3); } },
  'ranger:longbow': {}, 'ranger:fire': { wpn: 'firebow', cape: 0xc8402f }, 'ranger:shortbow': { wpn: 'shortbow', cape: null },
  'ranger:hound': { more(T) { T.ring(0.09, 0.025, 0xc8402f, 0.24, 0.02, 0.05, 0, 1.2); } },
  'gunslinger:twin': { offw: 'pistol' }, 'gunslinger:sawnoff': { wpn: 'sawnoff', top: 0x5a6a48, sleeve: 0x5a6a48, cape: 0x5a6a48 }, 'gunslinger:duellist': { top: 0x3a2f55, sleeve: 0x3a2f55, cape: 0x3a2f55 },
  'marksman:pierce': { more(T) { for (let i = 0; i < 4; i++) T.cyl(0.025, 0.025, 0.12, GOLD, -0.12 + i * 0.08, 0.33 - i * 0.02, 0.2, 0, 0, 0.4); } },
  'marksman:spotter': { more(T, H) { H.cyl(0.012, 0.012, 0.45, INK, 0.17, 0.5, -0.05).box(0.18, 0.12, 0.02, 0xe2392b, 0.26, 0.66, -0.05); } }, 'marksman:carbine': { wpn: 'carbine' },
  'sapper:demo': { wpn: 'pistol' }, 'sapper:engineer': { wpn: 'pistol', more(T) { T.box(0.08, 0.5, 0.05, STEEL, 0.3, 0.3, -0.3, 0, 0, -0.3).ring(0.08, 0.035, STEEL, 0.37, 0.56, -0.3); } },
  'sapper:flamer': { wpn: 'flamer', more(T) { for (const x of [-0.12, 0.12]) T.cyl(0.13, 0.13, 0.46, 0xe2392b, x, 0.3, -0.38).ball(0.13, 0xe2392b, x, 0.53, -0.38).cyl(0.135, 0.135, 0.06, STEEL, x, 0.3, -0.38); } },
  'mage:fire': robe(0xd8431f, 0xff8a1a), 'mage:frost': robe(0x3f8fd8, 0xc4f4ff, WHITE), 'mage:storm': robe(0x4b3a9a, 0xffe84a), 'mage:earth': robe(0x7a6a3a, 0x8df04a),
  'cleric:life': { off: null, trim: 0x5fc46a, cape: 0x5fc46a }, 'cleric:zealot': { off: null, cape: 0xf0a818 }, 'cleric:exorcist': { off: null, top: 0x3a3450, sleeve: 0x3a3450, robe: 0x3a3450, cape: 0xfff3dc },
};
function recipe(kind, seed) {
  if (CAST[kind]) return CAST[kind](seed); const o = CAST[kind.split(':')[0]](seed), k = KITS[kind] || {}, deco = o.deco, all = { ...o, ...k }; if (k.more) all.deco = (T, H, L, R, C, q) => { deco(T, H, L, R, C, q); k.more(T, H, L, R, C, q); }; return all;
}
// ---------- the moving figure ----------
const REST = { leg: 0, lean: 0, twist: 0, aR: 0, wR: 0, zR: 0, aL: 0, wL: 0, zL: 0, head: 0, y: 0, sq: 1, lunge: 0, cape: 0.12, roll: 0 };
export class Figure extends THREE.Group {
  constructor(kind, seed, material) {
    super(); const o = this.o = recipe(kind, seed); this.kind = kind; o.skin ??= pick(seed, SKIN); o.hc = pick(seed >> 2, HAIR);
    const S = (o.S || 1) * 1.24 * (1 + ((seed * 7) % 5 - 2) * 0.012);
    this.rig = new THREE.Group(); this.add(this.rig); this.size = S; this.rig.scale.setScalar(S);
    this.t = seed * 1.7; this.yaw = this.toYaw = 0; this.moving = false; this.act = null; this.dead = 0; this.p = { ...REST };
    if (o.still) this.turret(material); else if (o.quad) this.wolf(material); else this.body(o, material);
    this.p = this.pose({ ...REST }); this.apply();
  }
  joint(to, x, y, z, part, m) { const g = new THREE.Group(); g.position.set(x, y, z); if (part) g.add(part.mesh(m)); to.add(g); return g; }
  body(o, m) {
    const { w, th, leg, hr, at } = o, al = o.al || 0.3, T = new Part(), H = new Part(), L = new Part(), R = new Part(), C = new Part();
    if (o.top) T.lathe([[0, -0.03], [w * 0.7, -0.02], [w * 0.78, 0.05], [w, th * 0.68], [w * 0.86, th * 0.88], [w * 0.42, th], [0, th]], o.top, 0, 0, 0, 1, 0.76);
    H.ball(hr, o.skin, 0, hr, 0); if (!o.thin) T.cyl(hr * 0.5, hr * 0.55, 0.12, o.skin, 0, th, 0);
    for (const A of [L, R]) { A.ball(at * 1.15, o.sleeve, 0, 0, 0).cyl(at, at * 0.95, al * 0.8, o.sleeve, 0, -al * 0.45, 0).ball(at * 1.2, o.hand, 0, -al, 0.01); }
    if (o.cape) { const l = o.capeLen || 0.5, k = w * 1.05; const half = (s) => C.plate(o.split ? [[0, 0], [s * k * 0.8, 0], [s * k * 1.25, -l], [s * 0.05, -l * 0.93]] : [[0, 0], [s * k * 0.75, 0], [s * k * 1.2, -l * 0.95], [s * k * 0.6, -l * 1.03], [0, -l * 0.95]], 0.045, o.cape, 0, 0, 0); half(1); half(-1); }
    o.deco(T, H, L, R, C, o);
    this.hips = this.joint(this.rig, 0, leg, 0); this.trunk = this.joint(this.hips, 0, 0, 0, T, m);
    this.headJ = this.joint(this.trunk, 0, th + 0.01, (o.hunch || 0) * 0.16, H, m);
    this.armR = this.joint(this.trunk, -(w + at * 0.35), th * 0.8, 0, R, m); this.armL = this.joint(this.trunk, w + at * 0.35, th * 0.8, 0, L, m);
    if (C.l.length) this.capeJ = this.joint(this.trunk, 0, o.scarf ? th * 0.95 : (o.split ? 0.12 : th * 0.93), o.split ? -w * 0.62 : -w * 0.68, C, m);
    this.legs = [];
    if (o.robe) { const r = new Part(); r.lathe([[w * 1.5, -leg + 0.02], [w * 1.52, -leg + 0.05], [w * 1.15, -leg * 0.4], [w * 0.78, 0.06]], o.robe, 0, 0, 0, 1, 0.85).lathe([[w * 1.5, -leg + 0.015], [w * 1.56, -leg + 0.02], [w * 1.5, -leg + 0.085], [w * 1.4, -leg + 0.085]], o.trim, 0, 0, 0, 1.01, 0.86).cyl(w * 1.4, w * 1.4, 0.02, INK, 0, -leg + 0.04, 0); this.skirt = this.joint(this.hips, 0, 0, 0, r, m); }
    else for (const s of [-1, 1]) { const p = new Part(), k = o.thin ? 0.042 : Math.max(0.075, w * 0.36); p.cyl(k, k * 0.85, leg * 0.8, o.leg_c, 0, -leg * 0.38, 0); if (o.thin) p.box(0.1, 0.06, 0.2, o.boot, 0, -leg + 0.03, 0.04); else p.cyl(k * 1.12, k * 1.05, leg * 0.42, o.boot, 0, -leg * 0.72, 0).box(k * 2.2, 0.12, k * 3.1, o.boot, 0, -leg + 0.06, k * 0.5); this.legs.push(this.joint(this.hips, s * w * 0.5, 0, 0, p, m)); }
    const W = new Part(); ARMS[o.wpn](W, o.wc); this.handR = this.joint(this.armR, 0, -al, 0.01, W, m);
    if (o.off || o.offw) { const F = new Part(); ARMS[o.off || o.offw](F, ...(o.offc || [])); this.handL = this.joint(this.armL, 0, -al, 0.02, F, m); }
    this.hold = HOLD[o.wpn]; this.tall = (leg + th + hr * 2.1) * this.size * (o.hunch ? 0.95 : 1) + ({ 'vanguard:sword': 0.12, 'vanguard:spear': 0.12, 'vanguard:shields': 0.12, gunslinger: 0.1, mage: 0.4, reaver: 0.12, captain: 0.3, warlord: 0.25 }[this.kind] || { captain: 0.3, warlord: 0.25, gunslinger: 0.1, mage: 0.4, reaver: 0.12 }[this.kind.split(':')[0]] || 0.06);
  }
  turret(m) {
    const B = new Part(), G = new Part(); for (let i = 0; i < 3; i++) { const a = i * 2.094; B.cyl(0.035, 0.045, 0.6, WOOD, Math.sin(a) * 0.17, 0.25, Math.cos(a) * 0.17, Math.cos(a) * -0.6, 0, Math.sin(a) * 0.6); } B.cyl(0.12, 0.12, 0.1, 0x59607a, 0, 0.5, 0);
    G.box(0.3, 0.26, 0.4, 0xf0a818, 0, 0.14, 0).box(0.32, 0.07, 0.42, 0x3a3450, 0, 0.05, 0).cyl(0.05, 0.05, 0.4, 0x59607a, 0.07, 0.16, 0.36, 1.57).cyl(0.05, 0.05, 0.4, 0x59607a, -0.07, 0.16, 0.36, 1.57).ball(0.06, 0x5ff0e0, 0, 0.29, 0.14);
    this.hips = this.joint(this.rig, 0, 0, 0, B, m); this.trunk = this.joint(this.rig, 0, 0.54, 0, G, m); this.headJ = this.trunk; this.legs = []; this.still = true; this.hold = [0, 0, 1, 'shoot']; this.tall = 1.05;
  }
  wolf(m) {
    const f = this.o.fur || pick(Math.floor(this.t), [0x5f6d92, 0x7a6a86, 0x54606e]), d = hex(f, 0.75), b = 0xe6e3ee, T = new Part(), H = new Part(), C = new Part();
    T.ball(0.25, f, 0, 0.03, 0.2, 1, 1, 1.05).ball(0.19, f, 0, 0, -0.2, 0.95, 0.95, 1.2).ball(0.2, b, 0, -0.07, 0.24, 0.9, 0.85, 1); for (let i = 0; i < 8; i++) T.cone(0.1, 0.3, i % 2 ? d : f, ((i * 5) % 3 - 1) * 0.09, 0.22 - i * 0.012, 0.3 - i * 0.085, -0.9, 0, ((i * 5) % 3 - 1) * -0.4, 5);
    H.ball(0.2, f, 0, 0.04, 0.05).box(0.18, 0.12, 0.28, f, 0, 0.0, 0.26, 0.08).box(0.15, 0.06, 0.24, d, 0, -0.11, 0.21, 0.35).box(0.13, 0.05, 0.2, 0xe2392b, 0, -0.065, 0.24, 0.2).ball(0.05, INK, 0, 0.055, 0.4);
    for (const s of [-1, 1]) { H.cone(0.08, 0.24, f, s * 0.12, 0.25, -0.03, -0.15, 0, s * -0.2, 4).ball(0.045, 0xffe84a, s * 0.095, 0.1, 0.205, 1, 0.8, 0.6).ball(0.018, INK, s * 0.09, 0.1, 0.235).box(0.11, 0.035, 0.05, d, s * 0.1, 0.155, 0.2, 0, 0, s * 0.5).ball(0.12, b, s * 0.13, -0.04, 0.07, 0.8, 0.9, 0.9); for (let i = 0; i < 3; i++) H.cone(0.022, i ? 0.06 : 0.1, WHITE, s * 0.065, -0.065, 0.36 - i * 0.07, Math.PI, 0, 0, 4); }
    if (this.o.collar) T.ring(0.17, 0.04, this.o.collar, 0, 0.12, 0.38, -0.5);
    C.horn([[0, 0, 0], [0, 0.1, -0.16], [0, 0.24, -0.3]], 0.06, 0.13, f).cone(0.12, 0.2, b, 0, 0.33, -0.38, -0.7);
    this.hips = this.joint(this.rig, 0, 0.44, 0); this.trunk = this.joint(this.hips, 0, 0, 0, T, m); this.headJ = this.joint(this.trunk, 0, 0.17, 0.42, H, m); this.capeJ = this.joint(this.trunk, 0, 0.08, -0.4, C, m); this.legs = [];
    for (const [x, z] of [[-0.14, 0.24], [0.14, 0.24], [-0.13, -0.26], [0.13, -0.26]]) { const p = new Part(); p.cyl(0.085, 0.055, 0.32, f, 0, -0.16, 0).box(0.13, 0.09, 0.19, b, 0, -0.39, 0.03).cyl(0.05, 0.05, 0.14, b, 0, -0.32, 0); this.legs.push(this.joint(this.hips, x, 0, z, p, m)); }
    this.quad = true; this.hold = [0, 0, 1, 'bite']; this.tall = 0.68 * this.size;
  }
  face(x, z) { const dx = x - this.position.x, dz = z - this.position.z; if (Math.abs(dx) + Math.abs(dz) > 0.001) this.toYaw = Math.atan2(dx, dz); }
  strike() { this.act = { k: this.hold[3], t: 0, d: { bash: 0.5, swing: 0.6, stab: 0.55, bite: 0.55, shoot: 0.5, cast: 0.7 }[this.hold[3]] }; this.yaw = this.near(this.toYaw); }
  once(k) { this.act = { k, t: 0, d: k === 'hit' ? 0.32 : 0.6 }; }
  burn(flame) { if (this.flame) { this.remove(this.flame); this.flame = null; } if (flame) { this.flame = flame; this.add(flame); } }
  die() { this.burn(null); this.dead = 0.001; this.act = null; }
  near(a) { while (a - this.yaw > Math.PI) a -= 6.2832; while (a - this.yaw < -Math.PI) a += 6.2832; return a; }
  pose(q) {
    const o = this.o, [a, w, hands, how] = this.hold, t = this.t, br = Math.sin(t * 2.3);
    q.aR = a; q.wR = w; q.zR = -0.12; q.lean = o.hunch || 0; q.head = -(o.hunch || 0) * 0.85 + br * 0.03; q.sq = 1 + br * 0.018; q.aR += br * 0.05;
    if (this.brace) { q.sq = 0.84; q.aR = Math.min(q.aR, -1.15); q.lean += 0.12; }
    if (o.off) { q.aL = -0.85; q.zL = 0.05; q.wL = 0; } else if (o.offw) { q.aL = -0.95 + br * 0.06; q.wL = 0.7; q.zL = 0.12; } else if (hands === 2) { q.aL = a * 1.1; q.zL = -0.6; q.zR = 0.25; } else { q.aL = 0.1 + br * 0.05; q.zL = 0.2; }
    if (o.reach) { q.aL = -1.35 + br * 0.1; q.zL = 0; }
    q.cape = 0.14 + Math.sin(t * 1.9) * 0.05;
    if (this.moving) { const r = Math.sin(t * 15); q.leg = r; q.y = Math.abs(Math.cos(t * 15)) * 0.09; q.lean += 0.22; q.twist = r * 0.16; q.aR += r * 0.35; if (!o.off && hands === 1) q.aL = -r * 0.9; q.cape = 0.95 + r * 0.12; q.roll = r * 0.05; }
    if (this.act) {
      const p = this.act.t / this.act.d, k = this.act.k;
      if (k === 'swing') { if (p < 0.36) { q.aR = -3.0; q.wR = -0.9; q.twist = -0.6; q.sq = 1.07; q.lean -= 0.18; if (hands === 2) q.aL = -2.7; } else if (p < 0.75) { q.aR = -0.75; q.wR = 2.1; q.twist = 0.6; q.sq = 0.9; q.lean += 0.35; q.lunge = 0.34; q.cape = 0.7; if (hands === 2) q.aL = -0.8; if (o.offw) q.aL = -2.2; } }
      else if (k === 'stab') { if (p < 0.4) { q.aR = -0.1; q.wR = 1.5; q.twist = -0.6; q.lunge = -0.12; q.sq = 0.95; } else if (p < 0.75) { q.aR = -1.4; q.wR = 1.6; q.twist = 0.5; q.lunge = 0.42; q.lean += 0.25; q.sq = 1.03; } }
      else if (k === 'bash') { if (p < 0.35) { q.lunge = -0.16; q.sq = 0.92; q.twist = 0.3; } else if (p < 0.75) { q.aR = q.aL = -1.35; q.wR = q.wL = 0; q.zR = 0.3; q.zL = -0.3; q.lunge = 0.42; q.lean = 0.3; } }
      else if (k === 'quake') { if (p < 0.4) { q.y = 0.45; q.sq = 1.12; q.aR = q.aL = -2.6; } else if (p < 0.8) { q.sq = 0.75; q.aR = q.aL = -0.5; q.zR = -0.7; q.zL = 0.7; } }
      else if (k === 'bite') { if (p < 0.4) { q.lean = -0.25; q.sq = 0.86; q.lunge = -0.16; q.head = -0.3; } else if (p < 0.75) { q.lean = 0.12; q.lunge = 0.5; q.y = 0.16; q.head = 0.25; q.leg = 0.8; } }
      else if (k === 'shoot') { const bow = o.wpn === 'bow'; q.lean = 0; q.head = 0; q.aR = -1.5; q.wR = bow ? 0 : 1.57; q.zR = bow ? 0 : 0.15; if (bow) { q.aL = -1.45; q.zL = -0.25; q.twist = p < 0.4 ? 0.5 : 0.25; } else if (hands === 2) { q.aL = -1.4; q.zL = -0.5; } if (p > 0.4 && p < 0.66 && !bow) { q.aR = -1.95; q.wR = 1.05; q.lunge = -0.13; q.lean = -0.16; q.sq = 0.95; } }
      else if (k === 'cast') { if (p < 0.4) { q.aR = -2.5; q.wR = -0.1; q.aL = -2.3; q.lean = -0.18; q.sq = 1.08; q.y = 0.06; } else if (p < 0.8) { q.aR = -1.35; q.wR = 0.95; q.aL = -1.3; q.lean += 0.25; q.sq = 0.95; q.cape = 0.6; } }
      else if (k === 'hit') { q.lean = -0.4; q.sq = 0.86; q.lunge = -0.16; q.head = 0.3; q.aL = -0.4; q.zL = 0.9; }
    }
    return q;
  }
  apply() {
    const p = this.p, o = this.o, S = this.size, wide = 1 / Math.sqrt(p.sq);
    this.rotation.y = this.yaw; this.rig.scale.set(S * wide, S * p.sq, S * wide); this.rig.position.set(0, p.y * S, p.lunge); this.rig.rotation.z = p.roll;
    if (this.still) { this.trunk.position.z = p.lunge; this.rig.position.z = 0; return; }
    if (this.quad) { this.trunk.rotation.set(p.lean, 0, 0); this.legs.forEach((l, i) => { l.rotation.x = p.leg * (i === 0 || i === 3 ? 0.9 : -0.9); }); this.headJ.rotation.x = p.head; this.capeJ.rotation.set(-p.cape * 0.5, Math.sin(this.t * 5) * 0.25, 0); return; }
    this.trunk.rotation.set(p.lean, p.twist, 0); this.headJ.rotation.set(p.head, -p.twist * 0.8, 0);
    this.armR.rotation.set(p.aR - p.lean, 0, p.zR); this.armL.rotation.set(p.aL - p.lean, 0, p.zL);
    this.handR.rotation.x = p.wR - p.aR; if (this.handL) this.handL.rotation.x = p.wL - p.aL;
    this.rig.rotation.y = this.act && this.act.k === 'spin' ? this.act.t / this.act.d * 12.566 : 0;
    this.legs.forEach((l, i) => { l.rotation.x = p.leg * (i ? -0.85 : 0.85); }); if (this.skirt) this.skirt.rotation.set(-p.lean * 0.15 + Math.abs(p.leg) * 0.12, 0, p.leg * 0.1);
    if (this.capeJ) this.capeJ.rotation.set(p.cape - p.lean * 0.6, 0, o.scarf ? Math.sin(this.t * 4) * 0.12 : 0);
  }
  update(dt) {
    this.t += dt;
    const lay = this.flat || 0; this.flat = Math.max(0, Math.min(1, lay + (this.floored ? dt : -dt) * 4)); if (lay && !this.flat) { this.rig.rotation.z = 0; this.rig.position.y = 0; } if (this.flat && !this.dead) { this.rig.rotation.z = 1.45 * this.flat; this.rig.position.y = 0.2 * this.flat; return; }   // knocked flat, until they can get up
    if (this.dead) {   // spin over backwards, bounce once, and pop out of the picture
      this.dead += dt; const k = Math.min(1, this.dead / 0.38), e = k * k; this.rig.rotation.x = -e * 1.5; this.rig.position.y = Math.sin(k * Math.PI) * 0.35 + 0.1 * e;
      if (this.dead > 0.8) { this.rig.scale.setScalar(Math.max(0.001, this.size * (1 - (this.dead - 0.8) / 0.18))); if (this.dead > 0.98) this.visible = false; } return;
    }
    if (this.act) { this.act.t += dt; if (this.act.t > this.act.d) this.act = null; }
    this.yaw += (this.near(this.toYaw) - this.yaw) * (1 - Math.exp(-dt * 16));
    const q = this.pose({ ...REST }), k = 1 - Math.exp(-dt * (this.act ? 30 : 16)); for (const n in q) this.p[n] += (q[n] - this.p[n]) * (n === 'leg' ? Math.min(1, k * 2) : k);
    this.apply();
  }
}
// a weapon on its own, for one that's been left lying about
export function loose(name, material) { const p = new Part(); ARMS[name](p); return p.mesh(material); }
export const KINDS = Object.keys(CAST);
