// Small building blocks: coloured shapes, and merging them into one mesh per moving part.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export { THREE };
export const hex = (c, k = 1) => { const f = (s) => Math.max(0, Math.min(255, Math.round(((c >> s) & 255) * k))); return (f(16) << 16) | (f(8) << 8) | f(0); };
const E = new THREE.Euler(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), V = new THREE.Vector3(), K = new THREE.Vector3();

export class Part {
  constructor() { this.l = []; }
  // glow > 1 makes a colour ignore shadow
  add(g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, glow = 1) {
    g = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), K.set(sx, sy, sz)));
    const col = new THREE.Color(c).multiplyScalar(glow), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.l.push(g); return this;
  }
  ball(r, c, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) { return this.add(new THREE.SphereGeometry(r, 16, 12), c, x, y, z, rx, ry, rz, sx, sy, sz); }
  // y is the middle for everything below
  cyl(rt, rb, h, c, x, y, z, rx = 0, ry = 0, rz = 0, seg = 12) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), c, x, y, z, rx, ry, rz); }
  cone(r, h, c, x, y, z, rx = 0, ry = 0, rz = 0, seg = 10) { return this.add(new THREE.ConeGeometry(r, h, seg), c, x, y, z, rx, ry, rz); }
  box(w, h, d, c, x, y, z, rx = 0, ry = 0, rz = 0) { const r = Math.min(w, h, d) * 0.28; return this.add(new RoundedBoxGeometry(w, h, d, 2, r), c, x, y, z, rx, ry, rz); }
  ring(r, t, c, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { return this.add(new THREE.TorusGeometry(r, t, 8, 20), c, x, y, z, rx, ry, rz, sx, sy, sz); }
  // a shape spun round y: [[radius, height], ...]
  lathe(p, c, x = 0, y = 0, z = 0, sx = 1, sz = 1, rx = 0, rz = 0) { return this.add(new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(Math.max(0.0001, q[0]), q[1])), 20), c, x, y, z, rx, 0, rz, sx, 1, sz); }
  // a flat cut-out with some thickness, in x and y, middle at z
  plate(p, d, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const s = new THREE.Shape(p.map((q) => new THREE.Vector2(q[0], q[1]))), g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return this.add(g, c, x, y, z, rx, ry, rz); }
  // a bent tapering tube through points
  horn(p, r0, r1, c) { const cv = new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), n = 8; for (let i = 0; i < n; i++) { const a = cv.getPoint(i / n), b = cv.getPoint((i + 1) / n), d = b.clone().sub(a), h = d.length(); const g = new THREE.CylinderGeometry(r0 + (r1 - r0) * (i + 1) / n, r0 + (r1 - r0) * i / n, h * 1.08, 9); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); this.add(g, c, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); } return this; }
  mesh(m) { if (!this.l.length) return new THREE.Group(); const g = mergeGeometries(this.l); this.l.forEach((q) => q.dispose()); return new THREE.Mesh(g, m); }
}
export const free = (root) => root.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
