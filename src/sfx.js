// Tiny synthesised sounds, so there are no files to load.
let ctx = null; export let muted = false;
export const setMuted = (m) => { muted = m; };
function tone(f0, f1, d, type, g, when = 0) { const t = ctx.currentTime + when, o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(a).connect(ctx.destination); o.start(t); o.stop(t + d); }
function noise(d, g, cut) { const n = ctx.sampleRate * d, b = ctx.createBuffer(1, n, ctx.sampleRate), c = b.getChannelData(0); for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), a = ctx.createGain(); f.type = 'lowpass'; f.frequency.value = cut; a.gain.value = g; s.buffer = b; s.connect(f).connect(a).connect(ctx.destination); s.start(); }
export function sfx(name) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume();
    if (name === 'gun') { noise(0.22, 0.5, 3000); tone(160, 50, 0.15, 'square', 0.12); }
    else if (name === 'boom') { noise(0.6, 0.7, 900); tone(90, 30, 0.5, 'sine', 0.4); }
    else if (name === 'arrow') { noise(0.12, 0.2, 5000); tone(400, 200, 0.08, 'triangle', 0.1); }
    else if (name === 'fire') { noise(0.4, 0.22, 1600); tone(240, 120, 0.25, 'triangle', 0.05); }
    else if (name === 'swing') noise(0.14, 0.22, 2200);
    else if (name === 'hit') { noise(0.09, 0.35, 1200); tone(130, 70, 0.09, 'square', 0.1); }
    else if (name === 'fall') tone(220, 50, 0.4, 'sawtooth', 0.09);
    else if (name === 'magic') { tone(500, 900, 0.18, 'sine', 0.12); tone(750, 1300, 0.2, 'sine', 0.08, 0.06); }
  } catch (e) { /* silence is fine */ }
}
