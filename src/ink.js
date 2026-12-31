// The look: "printed comic". Two halves:
//  paper(): the material for ground and scenery: flat colour, hard shadow, dots printed on the surface (so they don't swim).
//  InkPass: draws the scene to a picture, then adds ink lines, a paper cut-out edge round the figures, background and grain.
// The picture's alpha says what a pixel is: 0 background, 0.5 scenery, 1 figure.
import { THREE } from './kit.js';

export const SUN = new THREE.Vector3(-0.62, 1, 0.62).normalize();
export const MAXU = 16;
export const shared = { uFeet: { value: Array.from({ length: MAXU }, () => new THREE.Vector4(0, -99, 0, 0)) }, uTime: { value: 0 }, uGrid: { value: new THREE.Vector2() }, uInk: { value: new THREE.Color() }, uShade: { value: new THREE.Color() } };

export function paper(opt = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, shared);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vWN;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvW = ${opt.fig ? 'position' : '(modelMatrix * vec4(position, 1.0)).xyz'}; vWN = mat3(modelMatrix) * normal;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; varying vec3 vWN;
      uniform vec2 uGrid; uniform vec4 uFeet[${MAXU}]; uniform float uTime; uniform vec3 uInk; uniform vec3 uShade;`)
      .replace('#include <opaque_fragment>', `
      vec3 wn = normalize(vWN), base = diffuseColor.rgb;
      // how much sun lands here: angle and cast shadow, straight from the light sum
      vec3 dd = reflectedLight.directDiffuse / max(base, vec3(0.004));
      float sun = clamp(max(dd.r, max(dd.g, dd.b)) * PI / ${SUN_POWER.toFixed(2)}, 0.0, 1.0);
      // the figures' shadows are worked out here, not drawn into the shadow map: long soft-ended ovals leaning away from the sun
      ${opt.fig ? '' : `if (vW.y < 0.0 && abs(wn.y) < 0.5) sun = max(0.0, dot(wn, vec3(${SUN.x.toFixed(3)}, ${SUN.y.toFixed(3)}, ${SUN.z.toFixed(3)})));   // the slab's own sides: no patchy self-shadow`}
      ${opt.fig ? '' : `for (int i = 0; i < ${MAXU}; i++) {
        vec4 f = uFeet[i]; if (f.w <= 0.0) continue;
        float up = f.y - vW.y; if (up < -0.12 || up > 2.4) continue;
        vec2 d = vW.xz - f.xz, dir = normalize(vec2(${(-SUN.x).toFixed(3)}, ${(-SUN.z).toFixed(3)}));
        float a = dot(d, dir) - 0.3 * f.w, b = dot(d, vec2(-dir.y, dir.x));
        if (wn.y > 0.5 && a * a / (0.36 * f.w * f.w) + b * b / (0.062 * f.w * f.w) < 1.0) sun = min(sun, 0.12);
      }`}
      float lit = smoothstep(0.3, 0.36, sun);
      ${opt.fig ? 'if (max(base.r, max(base.g, base.b)) > 1.0) { base = min(base, vec3(1.0)); lit = 1.0; }' : ''}
      vec3 col = mix(base * ${opt.fig ? 'mix(uShade, vec3(1.0), 0.25)' : 'uShade'}, base, lit);
      // brightest faces get a clean highlight, the in-between ones a few dots, shadow a lot
      float tone = ${opt.fig ? '(lit < 0.5 && sun < 0.1) ? 0.3 : 0.0' : 'lit < 0.5 ? 0.46 : (wn.y > 0.5 ? 0.0 : 0.2)'};
      vec3 an = abs(wn); vec2 q = an.y > 0.6 ? vW.xz : (an.x > an.z ? vW.zy : vW.xy);
      vec2 g = mat2(0.7071, -0.7071, 0.7071, 0.7071) * q * ${opt.fig ? '14.0' : '8.0'};
      float px = max(fwidth(g.x), fwidth(g.y));
      vec2 c = fract(g) - 0.5; float r = sqrt(tone) * 0.56;
      float dot1 = tone > 0.0 ? 1.0 - smoothstep(r - px * 0.7, r + px * 0.7, length(c)) : 0.0;
      dot1 = mix(dot1, tone, smoothstep(0.45, 0.8, px));      // too far away for dots: an even tint, no shimmer
      col = mix(col, mix(uInk, base * uShade * 0.5, 0.45), dot1 * 0.62);
      ${opt.grid ? `// tile edges, a thin broken pen line on flat ground
      if (wn.y > 0.5) { vec2 e = abs(fract(vW.xz + uGrid) - 0.5); vec2 e2 = 0.5 - e; float w = max(0.012, fwidth(vW.x) * 0.6);
        float ln = 1.0 - smoothstep(w, w * 2.0, min(e2.x, e2.y)); col = mix(col, uInk, ln * 0.38); }` : ''}
      ${opt.water ? `// drifting brush strokes of light
      float wv = sin(vW.z * 9.0 + sin(vW.x * 3.0 + uTime * 0.9) * 1.3 + uTime * 0.7), br = sin(vW.x * 5.0 - uTime * 0.5 + floor(vW.z * 1.43) * 2.4);
      col = mix(col, vec3(1.0, 0.98, 0.9), step(0.86, wv) * step(0.1, br) * 0.85);` : ''}
      outgoingLight = col; diffuseColor.a = ${opt.fig ? '1.0' : '0.5'};
      gl_FragColor = vec4(outgoingLight, ${opt.fig ? '1.0' : '0.5'});`);
  };
  m.customProgramCacheKey = () => 'paper' + JSON.stringify(opt);
  return m;
}
export const SUN_POWER = 2.2;

// flat marks on the ground (tile highlights, rings) that must not count as a figure
export function flat(o) {
  return new THREE.MeshBasicMaterial(Object.assign({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }, o));
}

export class InkPass {
  constructor(renderer) {
    this.r = renderer;
    const depth = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.rt = new THREE.WebGLRenderTarget(4, 4, { samples: 4, depthTexture: depth, colorSpace: THREE.SRGBColorSpace });
    this.u = { tCol: { value: this.rt.texture }, tDep: { value: depth }, uRes: { value: new THREE.Vector2() }, uDpr: { value: 1 }, uNF: { value: new THREE.Vector2(1, 50) }, uPix: { value: 0.03 }, uInk: { value: new THREE.Color() }, uBg: { value: new THREE.Color() }, uBg2: { value: new THREE.Color() }, uFlash: { value: 0 } };
    this.mat = new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `
      precision highp float; varying vec2 vUv;
      uniform sampler2D tCol, tDep; uniform vec2 uRes, uNF; uniform float uDpr, uPix, uFlash; uniform vec3 uInk, uBg, uBg2;
      // one over distance: it changes evenly across any flat face, so only real edges and creases show up
      float inv(vec2 p){ float d = texture2D(tDep, p).x; return mix(1.0 / uNF.x, 1.0 / uNF.y, d); }
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
      void main(){
        vec2 px = 1.0 / uRes, css = vUv * uRes / uDpr;
        vec4 t = texture2D(tCol, vUv); vec3 col = srgb(t.rgb); float a = t.a;
        float fig = smoothstep(0.7, 0.85, a);
        // background: flat colour, a halftone fade rising from the bottom
        vec2 hg = mat2(0.866, -0.5, 0.5, 0.866) * css / 11.0; vec2 hc = fract(hg) - 0.5;
        float hr = 0.62 * smoothstep(0.75, -0.1, vUv.y);
        vec3 bg = mix(uBg, uBg2, 1.0 - smoothstep(hr - 0.09, hr, length(hc) + 0.001));
        col = mix(bg, col, smoothstep(0.1, 0.4, a));
        // ink lines
        vec2 o = px * max(1.0, uDpr * 0.75);
        float c0 = inv(vUv), z = 1.0 / c0;
        float lx = inv(vUv + vec2(o.x, 0.0)) + inv(vUv - vec2(o.x, 0.0)) - 2.0 * c0, ly = inv(vUv + vec2(0.0, o.y)) + inv(vUv - vec2(0.0, o.y)) - 2.0 * c0;
        float edge = max(abs(lx), abs(ly)) * z * z / (uPix * max(1.0, uDpr * 0.75));
        float ink = mix(smoothstep(0.7, 1.5, edge), smoothstep(1.6, 3.6, edge) * 0.92, fig);
        // round the figures: ink, then a rim of bare paper
        float near = 0.0, far = 0.0;
        for (int i = 0; i < 12; i++) { float an = float(i) * 0.5236; vec2 d = vec2(cos(an), sin(an)) * px * uDpr;
          near = max(near, step(0.75, texture2D(tCol, vUv + d * 1.0).a)); far = max(far, step(0.75, texture2D(tCol, vUv + d * 2.3).a)); }
        ink = max(ink * (1.0 - far * (1.0 - fig)), 0.0);
        col = mix(col, vec3(1.0, 0.97, 0.88), far * (1.0 - fig));
        ink = max(ink, near * (1.0 - fig));
        col = mix(col, uInk, clamp(ink, 0.0, 1.0));
        // paper
        float gr = (hash(floor(css * 1.5)) - 0.5) * 0.035 + (noise(css / 3.0) + noise(css / 27.0) - 1.0) * 0.045;
        col = col * (1.0 + gr) ;
        col = mix(col, vec3(1.0, 0.97, 0.88), uFlash);
        gl_FragColor = vec4(col, 1.0);
      }` });
    this.scene = new THREE.Scene(); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); q.frustumCulled = false; this.scene.add(q);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    renderer.setClearColor(0x000000, 0);
  }
  size(w, h, dpr) { this.rt.setSize(Math.round(w * dpr), Math.round(h * dpr)); this.u.uRes.value.set(Math.round(w * dpr), Math.round(h * dpr)); this.u.uDpr.value = dpr; }
  palette(P) { for (const [k, v] of [['uInk', P.ink], ['uBg', P.bg], ['uBg2', P.bg2]]) this.u[k].value.setHex(v).convertLinearToSRGB(); }
  render(scene, cam, focusDist) {
    this.u.uNF.value.set(cam.near, cam.far);
    this.u.uPix.value = 2 * Math.tan(cam.fov * Math.PI / 360) * focusDist / this.u.uRes.value.y;
    this.r.setRenderTarget(this.rt); this.r.clear(); this.r.render(scene, cam);
    this.r.setRenderTarget(null); this.r.render(this.scene, this.cam);
  }
}
