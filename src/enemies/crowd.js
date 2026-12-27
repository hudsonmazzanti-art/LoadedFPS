// Stacker, Dealer, Dicer, Eye in the sky
import { PAL } from '../config.js';
import * as K from './kit.js';
const { FRONT, SHELL, bbox, ball, blob, lathe, cyl, torus, tube, plate, rrect, disc, suit, cap, chip, chipPaint, eyes, crosses, grin, glove, shoe, clamp, lerp, smooth, ramp, strike, outBack, outCubic, inCubic, bounceOut, spring, newSpring, TAU } = K;
const { sin, cos, abs, max, min, PI, floor } = Math;

export const RED = '#dc3d2a', BLACK = '#170f0d', INK = BLACK, CREAM = PAL.cream, TEAL = '#1fae9f', GOLD = '#f5bb3d', PINK = '#f27f9c', GREEN = '#1c8a62', SIDES = ['L', 'R'];

// playing card facing +Z, centred
export function card(b, bone, { p, r = [0, 0, 0], w = 0.2, kind = 'heart', c, glow = 0.25, dyn = 0, pip = 0.6, back = true }) {
  const col = c || (kind === 'spade' ? INK : '#e0261f'), h = w * 1.42, m = new K.THREE.Matrix4().makeRotationFromEuler(new K.THREE.Euler(...r));
  const off = (x, y, z) => { const v = new K.THREE.Vector3(x, y, z).applyMatrix4(m); return [p[0] + v.x, p[1] + v.y, p[2] + v.z]; };
  b.add(plate(rrect(w, h, w * 0.14), 0.012, 0, 1), bone, { c: '#fffaf0', c2: '#f4d9b0', p, r, glow, dyn });
  b.add(plate(suit(kind, w * pip), 0.006, 0, 3), bone, { cull: FRONT, c: col, flat: true, p: off(0, 0, 0.009), r, glow: glow * 0.7 });
  if (back) b.add(plate(rrect(w * 0.82, h * 0.86, w * 0.1), 0.004, 0, 1), bone, { cull: [0, 0, -1, 0.05], c: '#e0261f', p: off(0, 0, -0.008), r, glow: 0.1 });
}
export const arm = (r, s, fwd, out, twist, bend) => r.hoseArm(s, fwd, out, twist, bend);
// one foot of a walk cycle. r.sink is the knee dip the whole body takes on the beat
export const step = (r, s, ph, L, A, H, z0 = 0, splay = 0.06, drop = 0, bow = 0.75) => {
  const q = s === 'L' ? ph : ph + PI, l = max(0, sin(q)), z = -cos(q) * A, d = drop + r.sink; if (r.freeHips) r.P(s === 'L' ? 'thL' : 'thR', 0, -d, 0);
  r.hoseLeg(s, L, -(L - d) + l * H, z0 + z, l * (z < 0 ? 0.8 : -0.5) * min(1, A * 4), splay, bow); return l;
};

// ================================================================== STACKER
const SR = 0.43, SH = 0.115;
export const stacker = {
  detail: 0.8334,
  build(b) {
    for (let i = 0; i < 6; i++) b.bone('c' + i, 'base', [0, 0.49 + i * SH, 0]);
    b.bone('neck', 'base', [0, 1.115, 0]); b.bone('head', 'neck', [0, 1.115, 0]); b.bone('jaw', 'head', [0, 1.17, -0.25]); b.bone('top', 'head', [0, 1.29, -0.28]);
    b.bone('eyes', 'top', [0, 1.50, 0.34]); b.bone('pupils', 'eyes', [0, 1.50, 0.34]); b.bone('dead', 'top', [0, 1.50, 0.44]); b.bone('browL', 'top', [0.17, 1.66, 0.42]); b.bone('browR', 'top', [-0.17, 1.66, 0.42]); b.bone('tongue', 'jaw', [0, 1.24, 0]);
    for (const s of SIDES) {
      const d = s === 'L' ? 1 : -1;
      b.hose('th' + s, 'base', 'ft' + s, [0.17 * d, 0.47, 0], 0.34, 0.052, 0.050, { c: BLACK, seg: 6 }); shoe(b, 'ft' + s, [0.18 * d, 0, 0.02], 0.125);
      b.hose('sh' + s, 'c3', 'ha' + s, [0.40 * d, 0.84, 0], 0.42, 0.046, 0.044, { c: BLACK, seg: 6 }); glove(b, 'ha' + s, [0.40 * d, 0.42, 0], 0.125, d);
    }
    const cols = [[TEAL, CREAM], [CREAM, RED], [TEAL, CREAM], [CREAM, RED], [TEAL, CREAM], [CREAM, RED]];
    for (let i = 0; i < 6; i++) { const [a, c] = cols[i], r = SR * (i === 0 ? 0.94 : 1); b.add(chip(r, SH), 'c' + i, { fc: chipPaint(r, a, c, 5), local: true, r: [0, i * TAU / 10, 0] }); }
    b.add(chip(SR * 1.03, 0.11), 'jaw', { fc: chipPaint(SR, TEAL, CREAM, 5, '#7d1420'), p: [0, 1.175, 0], r: [0, 0.21, 0] });
    b.add(cyl(0.34, 0.34, 0.09, 12, 0.01), 'jaw', { cull: [0, 1, 0, 0.1], c: BLACK, p: [0, 1.245, -0.02] });
    b.add(blob(0.18, 0.04, 0.22, 0.9, 10, 5), 'tongue', { cull: [0, 1, 0, 0.05], c: '#ff6a5a', p: [0, 1.275, 0.12] });
    for (let i = 0; i < 3; i++) b.add(chip(SR * [1.03, 1.05, 1.02][i], 0.13), 'top', { fc: chipPaint(SR, TEAL, CREAM, 5, i === 2 ? GOLD : BLACK), p: [0, 1.365 + i * 0.13, 0], r: [0, 0.21, 0] });
    b.add(plate(suit('spade', 0.36), 0.014, 0, 3), 'top', { cull: FRONT, c: BLACK, p: [0, 1.70, 0], r: [-PI / 2, 0, 0] });
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.42; b.add(bbox(0.145, 0.11, 0.05, 0.018, 0.8), 'top', { cull: SHELL, c: '#fffdf4', p: [sin(a) * 0.39, 1.295, cos(a) * 0.39], r: [0, a, PI], order: 'YXZ', glow: 0.8 }); b.add(bbox(0.135, 0.095, 0.05, 0.018, 0.8), 'jaw', { cull: SHELL, c: '#fffdf4', p: [sin(a) * 0.38, 1.245, cos(a) * 0.38], r: [0, a, 0], glow: 0.8 }); }
    eyes(b, { x: 0.142, y: 1.505, z: 0.425, r: 0.13, ry: 1.38, d: 0.55, tilt: 0.24, asym: 0.94, rim: 0.012 });
    for (const s of SIDES) { const d = s === 'L' ? 1 : -1; b.add(bbox(0.32, 0.085, 0.12, 0.035), 'brow' + s, { c: BLACK, p: [0.165 * d, 1.685, 0.47], r: [0, 0.28 * d, 0.36 * d] }); }
    crosses(b, 'dead', { x: 0.142, y: 1.505, z: 0.505, r: 0.12 });
  },
  muzzle: ['top', 0, 1.3, 0.5], dip: 0.055,
  init(st) { st.c = new Float32Array(6).fill(1); st.lag = newSpring(); st.lagz = newSpring(); },
  reset(st) { st.c.fill(1); st.lag.fill(0); st.lagz.fill(0); },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, ph = st.ph, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn;
    const hit = strike(A, 0.18, 0.4), bob = abs(sin(ph)) * m, sway = sin(ph) * 0.13 * m;
    const lx = spring(st.lag, sway + sin(t * 1.7) * 0.03 * (1 - m), 160, 9, dt), lz = spring(st.lagz, m * 0.16 - W * 0.22 + hit * 0.42 - st.hurt * 0.3, 150, 10, dt);
    const squash = 1 + bob * 0.05 - 0.02 - W * 0.17 + hit * 0.10 + sin(t * 3.1) * 0.012 * (1 - m);
    let y = 0.435 * (1 - D) + bob * 0.06 - W * 0.10 - r.sink;
    for (let i = 0; i < 6; i++) {
      const alive = i < 4 ? 1 : (s.hp ?? 1) > (i === 5 ? 0.66 : 0.33) ? 1 : 0;
      st.c[i] += (alive - st.c[i]) * (1 - Math.exp(-9 * dt)); if (st.snap) st.c[i] = alive;
      const v = st.c[i], k = (i + 1) / 6, h = SH * v * squash, nm = 'c' + i, gone = 1 - v, a = i * 2.4;
      const cy = y + h / 2, fall = ramp(D, 0.02 * (5 - i), 0.5 + 0.03 * i);
      const fy = lerp(cy, 0.06 + (i % 2) * 0.1, bounceOut(fall));
      // spawn: chips rain in one by one
      const drop = 1 - clamp((sp * 1.9 - i * 0.12)); const dy = inCubic(drop) * 2.2;
      r.P(nm, lx * k * k + sin(a) * (outCubic(D * 1.6) * 0.62 + gone * 0.7) + sin(t * 40 + i) * 0.012 * W, fy + dy - (0.49 + i * SH), lz * k * k + cos(a) * outCubic(D * 1.6) * 0.55 + W * 0.05 * sin(k * PI));
      r.R(nm, lz * k * 0.45 + D * (i % 2 ? 0.25 : -0.2), sin(ph + i * 0.7) * 0.25 * m + D * a, -lx * k * 0.8 - gone * 2 + D * ((i * 37 % 7) / 7 - 0.5) * 0.6);
      r.S(nm, max(0.001, v) * (1 + W * 0.05), max(0.001, v) * squash, max(0.001, v) * (1 + W * 0.05)); if (drop > 0.98) r.hide(nm, 0);
      y += h;
    }
    const drop = 1 - clamp(sp * 1.9 - 0.8), fall = ramp(D, 0.05, 0.7);
    r.P('neck', lx * 1.25 + sin(D * 5) * 0.1, lerp(y, 0.1, bounceOut(fall)) + inCubic(drop) * 2.4 - 1.115 + bob * 0.02, lz * 1.35 + hit * 0.12 + D * 0.25);
    if (drop > 0.98) r.hide('neck', 0);
    r.R('neck', lz * 0.35 - W * 0.12 - D * 0.35, sin(ph) * 0.12 * m + sin(t * 0.9) * 0.16 * (1 - m) * (1 - W), -lx * 0.9 + D * 0.35);
    const chomp = m * (0.5 + 0.5 * sin(ph * 2)) * 0.18 + (1 - m) * 0.05 * (1 + sin(t * 3)) + W * 0.62 + (A > 0 ? (A < 0.2 ? 0.7 : 0.0) : 0) + D * 0.5 + st.hurt * 0.4;
    r.R('top', -chomp * 0.85, 0, 0); r.R('jaw', chomp * 0.35, 0, 0); r.P('tongue', 0, chomp * 0.05 + D * 0.03, D * 0.2 + chomp * 0.05); r.setRate('top', 40); r.setRate('jaw', 40);
    const xx = D > 0.02 ? 1 : 0; r.hide('dead', xx); if (xx) r.hide('pupils', 0); else r.S('eyes', 1 + W * 0.12, st.blink * (1 + W * 0.1), 1);
    r.P('pupils', sin(t * 0.9) * 0.03 * (1 - m) * (1 - W), W * -0.01, 0); r.S('pupils', 1 - W * 0.1, 1 - W * 0.1, 1);
    const br = W * 0.03 - st.hurt * 0.06 + sin(ph * 2) * 0.012 * m; for (const q of SIDES) { const d = q === 'L' ? 1 : -1; r.P('brow' + q, 0, -br - 0.012 + D * 0.08, 0); r.R('brow' + q, 0, 0, d * (W * 0.12 - D * 0.7 - st.hurt * 0.3)); }
    const sw = 0.22 * m; for (const q of SIDES) {
      const d = q === 'L' ? 1 : -1, g = sin(ph) * d, fl = ramp(D, 0, 0.2); step(r, q, ph, 0.34, sw, 0.15 * m, hit * (d > 0 ? 0.12 : -0.14), 0.08 + D * 1.1, W * 0.10 + D * 0.16);
      arm(r, q, 0.15 - g * 0.9 * m + W * 2.3 + hit * 1.2 + fl * 0.4, 0.42 + W * 0.7 - hit * 0.3 + fl * 1.1 + st.dip * 0.10, 0, 0.75 + g * 0.3 * m - W * 0.5 - hit * 0.4 - fl * 0.6); r.R('ha' + q, 0, 0, sin(t * 26) * 0.25 * W);
    }
    r.P('base', 0, 0, hit * 0.16 - W * 0.06);
  },
};

// ================================================================== DEALER
const BLUE = '#74c2ee', BLUE2 = '#3f86b8', IVORY = '#ffeccb';
export const dealer = {
  build(b) {
    b.bone('stand', 'base', [0, 0.06, 0]); b.bone('torso', 'base', [0, 0.86, 0]); b.bone('chest', 'torso', [0, 1.05, 0]); b.bone('tails', 'torso', [0, 0.98, -0.12]);
    b.bone('neck', 'chest', [0, 1.52, 0]); b.bone('head', 'neck', [0, 1.52, 0]); b.bone('skull', 'head', [0, 1.62, 0]); b.bone('visor', 'skull', [0, 1.86, 0.08]); b.bone('eyes', 'skull', [0, 1.795, 0.17]); b.bone('pupils', 'eyes', [0, 1.795, 0.17]); b.bone('dead', 'skull', [0, 1.795, 0.2]);
    for (const s of SIDES) { const x = s === 'L' ? 0.31 : -0.31; b.hose('sh' + s, 'chest', 'ha' + s, [x, 1.41, 0], 0.60, 0.056, 0.050, { c: BLUE }); glove(b, 'ha' + s, [x, 0.81, 0], 0.115, s === 'L' ? 1 : -1, { back: 1 }); }
    b.bone('fan', 'haL', [0.31, 0.66, 0.04]); b.bone('ace', 'haR', [-0.31, 0.62, 0.05]);
    // a dress form on casters, on a pole that bends like everything else here
    b.add(lathe([[0, 0.07], [0.30, 0.07, 1], [0.33, 0.10], [0.28, 0.155], [0.06, 0.21]], 14), 'stand', { c: GOLD, gloss: 0.5 }); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; b.add(ball(0.055, 6, 5), 'stand', { c: BLACK, p: [sin(a) * 0.25, 0.055, cos(a) * 0.25] }); }
    b.add(tube([0.17, 0.3, 0.43, 0.56, 0.69, 0.82].map((y) => [0, y, 0]), [0.04, 0.04, 0.04, 0.04, 0.04, 0.04], 7, false), 'stand', { c: BLACK, w: (t) => ['stand', 'torso', smooth(t / 5)] });
    b.add(lathe([[0, 0.76], [0.13, 0.76], [0.245, 0.82], [0.235, 0.93], [0.205, 1.03], [0.245, 1.18], [0.30, 1.33], [0.295, 1.42], [0.20, 1.49], [0.08, 1.52]], 16, 1.12, 0.74), 'chest', { c: BLUE });
    b.pair(blob(0.105, 0.10, 0.11, 0.8, 10, 6), 'chest', { c: BLUE, p: [0.30, 1.42, 0] });
    b.add(blob(0.135, 0.25, 0.085, 0.9, 10, 6), 'chest', { cull: FRONT, c: '#fff6e2', p: [0, 1.27, 0.165], r: [-0.12, 0, 0], glow: 0.3 }); for (let i = 0; i < 3; i++) b.add(ball(0.02, 6, 4), 'chest', { cull: FRONT, c: BLACK, p: [0, 1.36 - i * 0.09, 0.253 - i * 0.003] });
    b.pair(plate([[0.09, 1.47], [0.21, 1.43], [0.225, 1.31], [0.175, 1.32], [0.04, 1.02], [0.02, 1.02], [0.12, 1.28]], 0.05, 0.012), 'chest', { cull: SHELL, c: BLACK, p: [0, 0, 0.215], r: [0, 0.22, 0], mirror: true });
    b.pair(blob(0.105, 0.072, 0.045, 0.6, 8, 5), 'chest', { cull: SHELL, c: BLACK, p: [0.085, 1.475, 0.22], r: [0, 0.2, 0.1] }); b.add(ball(0.04, 8, 6), 'chest', { c: RED, p: [0, 1.475, 0.25] });
    b.add(ball(0.05, 7, 5), 'chest', { cull: FRONT, c: RED, p: [0.21, 1.34, 0.23] });
    b.pair(plate([[0.01, 1.0], [0.20, 0.98], [0.15, 0.52], [0.09, 0.44], [0.03, 0.56]], 0.025, 0.012), 'tails', { c: BLUE2, p: [0, 0, -0.165], r: [0.12, -0.35, 0], mirror: true });
    b.add(cyl(0.065, 0.06, 0.14, 8), 'neck', { c: IVORY, p: [0, 1.545, 0] });
    // blank head: nothing but two lit eyes in the shade of the visor
    b.add(lathe([[0, 1.55], [0.07, 1.56], [0.14, 1.62], [0.185, 1.74], [0.20, 1.86], [0.172, 1.97], [0, 2.06]], 14, 0.98, 1.05), 'skull', { c: '#fff3dc' });
    b.add(blob(0.172, 0.095, 0.165, 0.85, 14, 7), 'skull', { cull: [0, 0, 1, -0.1], c: BLACK, p: [0, 1.80, 0.055] });
    eyes(b, { x: 0.080, y: 1.795, z: 0.188, r: 0.056, ry: 1.3, d: 0.5, tilt: 0.28, c: '#f4ffb0', glow: 1.15, seg: 10 }); crosses(b, 'dead', { x: 0.080, y: 1.795, z: 0.225, r: 0.05, c: '#f4ffb0' });
    b.add(cap(0.208, 1.25, 12, 4), 'skull', { c: BLACK, p: [0, 1.875, -0.02], r: [-0.42, 0, 0], s: [0.99, 0.98, 1.03], gloss: 0.6 });
    b.add(torus(0.207, 0.030, 5, 16), 'visor', { c: GREEN, p: [0, 1.905, 0], r: [PI / 2 - 0.05, 0, 0], s: [0.97, 1.06, 1.2] });
    const peak = new K.THREE.Shape(); peak.moveTo(-0.215, 0); peak.bezierCurveTo(-0.25, 0.30, 0.25, 0.30, 0.215, 0); peak.quadraticCurveTo(0, 0.14, -0.215, 0);
    b.add(plate(peak, 0.022, 0.008, 5), 'visor', { c: '#4fd98a', p: [0, 1.915, 0.08], r: [PI / 2 + 0.22, 0, 0], s: [1.08, 1.25, 1], glow: 0.5 });
    const kinds = ['spade', 'heart', 'spade', 'heart']; for (let i = 0; i < 4; i++) { const a = (i - 1.5) * -0.40; card(b, 'fan', { p: [0.31 - sin(a) * 0.19, 0.66 + 0.14 - cos(a) * 0.19 - 0.14, 0.07 + i * 0.009], r: [0, PI, a], w: 0.20, kind: kinds[i], pip: 0.66, back: i > 1 }); }
    card(b, 'ace', { p: [-0.31, 0.53, 0.06], r: [0, PI, 0], w: 0.25, kind: 'heart', glow: 0.5, pip: 0.75 });
  },
  muzzle: ['ace', -0.31, 0.50, 0.1], dip: 0.03,
  init(st) { st.a = newSpring(); st.b = newSpring(); st.hd = 0; st.hz = 0; }, reset(st) { st.a.fill(0); st.b.fill(0); st.hd = st.hz = 0; },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn, h = strike(A, 0.16, 0.5);
    const lean = spring(st.a, m * 0.2, 60, 7, dt), sway = spring(st.b, sin(t * 1.3) * 0.06 + st.hurt * 0.2, 60, 6, dt);
    const fl = sin(t * 2.2) * 0.03 + 0.03, limp = ramp(D, 0, 0.35);
    // glide: the pole trails, the body leads
    r.P('base', sway * 0.4, fl * (1 - D) + (1 - outBack(sp, 1.2)) * -1.9, 0); r.R('base', lean * 0.55, (1 - outCubic(sp)) * -9, -sway * 0.5);
    r.P('torso', 0, -r.sink * 1.5, 0); r.R('stand', -lean * 0.4 + sin(t * 2.2 - 1) * 0.03, 0, sway * 0.6 + sin(t * 5) * 0.02 * m); r.setRate('stand', 8);
    r.R('torso', lean * 0.2 - W * 0.18 + h * 0.4, -W * 0.65 + h * 0.45 + sin(t * 1.1) * 0.08, 0); r.Q('torso', 1.02 - st.dip * 0.05 + sin(t * 2.2 + 0.6) * 0.012 - W * 0.05 + h * 0.06);
    r.R('tails', -m * 0.55 - sin(t * 3) * 0.06 * (1 + m) - h * 0.4 + W * 0.2, 0, sin(t * 2.3) * 0.05); r.setRate('tails', 7);
    // head turns in clicks, like something counting
    const cl = floor(t * 1.4); const tick = t * 1.4 - cl; const h1 = ((cl * 7) % 5 - 2) * 0.16, h2 = ((cl * 3) % 5 - 2) * 0.09; const keep = 1 - max(W, h);
    st.hd = h1 * keep; st.hz = (h2 + (tick < 0.12 ? 0.05 : 0)) * keep; r.setRate('neck', 34);
    const pop = ramp(D, 0.02, 0.45);
    r.R('neck', -lean * 0.4 + W * 0.22 - h * 0.1 + D * 1.2, st.hd + W * 0.4 - h * 0.5 + D * 5, st.hz + W * 0.3 + st.hurt * 0.4 + D * 0.7);
    r.P('neck', D * 0.5, sin(pop * PI) * 0.75 - bounceOut(ramp(D, 0.35, 0.9)) * 1.15, D * 0.25);
    r.S('eyes', 1 + W * 0.15, st.blink * (1 + W * 0.2), 1); r.P('pupils', st.hd * 0.05, 0, 0); if (D > 0.02) r.hide('eyes', 0); else r.hide('dead', 0);
    r.R('visor', D * -0.5 + st.hurt * -0.25, 0, 0);
    // left: fan. right: throwing hand, raised behind the ear in the windup then whipped
    const riff = sin(t * 2.4) * 0.05;
    arm(r, 'L', 0.62 + riff + W * 0.25 - limp * 0.5, 0.28 + W * 0.2 + h * 0.5, 0.0, 1.45 - limp * 1.3 - h * 0.5);
    r.R('haL', -0.80 + W * 0.2 + limp * 0.7, 0, 0); r.S('fan', 1 + W * 0.18, 1 + W * 0.18, 1); r.R('fan', 0, 0, sin(t * 3.4) * 0.05);
    const up = max(W, A > 0 && A < 0.1 ? 1 : 0);
    arm(r, 'R', 0.45 - riff + up * 2.0 + h * 1.05 - limp * 0.45, 0.32 + up * 0.45 - h * 0.1, up * -0.2, 1.35 + up * 0.35 - h * 1.25 - limp * 1.25);
    r.R('haR', -0.85 + up * 1.9 + h * 0.9, 0, 0);
    r.R('ace', -PI * 0 - 0.1 + sin(t * 40) * 0.05 * W, W * 0.0, 0); r.Q('ace', 1); r.S('ace', 1 + W * 0.55, 1 + W * 0.55, 1); if (A > 0.13 && A < 0.8) r.hide('ace', 0); r.setRate('ace', 40);
    if (D) { const f = bounceOut(ramp(D, 0.2, 0.75)); r.R('base', -f * 1.45, outCubic(D * 2.2) * TAU * 2, f * 0.15); r.P('base', 0, f * 0.2, 0); r.R('shL', f * -0.5, 0, f * 1.1); r.R('shR', f * -0.5, 0, f * -1.2); }
  },
};

// ================================================================== DICER
export const dicer = {
  build(b) {
    b.bone('head', 'base', [0, 0, 0]); b.bone('cube', 'head', [0, 0.55, 0]); b.bone('eyes', 'cube', [0, 0.67, 0.53]); b.bone('pupils', 'eyes', [0, 0.67, 0.53]);
    b.bone('browL', 'cube', [0.22, 0.86, 0.56]); b.bone('browR', 'cube', [-0.22, 0.86, 0.56]); b.bone('mouth', 'cube', [0, 0.27, 0.55]); b.bone('dead', 'cube', [0, 0.67, 0.58]); b.bone('arms', 'head', [0, 0.52, 0]);
    const H = 0.53;
    b.add(bbox(H * 2, H * 2, H * 2, 0.13), 'cube', { c: '#fff0d0', p: [0, 0.55, 0] });
    const pip = (x, y, z, ax, r = 0.115) => { const d = ax === 1 ? Math.sign(y) : Math.sign(ax ? z : x); b.add(cap(1, PI / 2, 12, 2), 'cube', { c: RED, p: [x, 0.55 + y, z], s: [r, 0.022, r], r: ax === 0 ? [0, 0, -d * PI / 2] : ax === 2 ? [d * PI / 2, 0, 0] : [d < 0 ? PI : 0, 0, 0], glow: 0.25 }); };
    const q = 0.25;
    for (const [u, v] of [[-q, -q], [-q, q], [q, -q], [q, q], [0, 0]]) pip(u, H, v, 1); for (const [u, v] of [[-q, -q], [q, q]]) pip(u, -H, v, 1, 0.13);
    for (const [u, v] of [[-q, -q], [-q, q], [q, -q], [q, q]]) pip(H, u, v, 0); for (const [u, v] of [[-q, -q], [0, 0], [q, q]]) pip(-H, u, v, 0, 0.125); for (const u of [-q, 0, q]) for (const v of [-0.17, 0.17]) pip(v, u, -H, 2);
    eyes(b, { x: 0.165, y: 0.665, z: H, r: 0.145, ry: 1.35, d: 0.42, tilt: 0.05, asym: 0.92, rim: 0.016 });
    for (const s of SIDES) { const d = s === 'L' ? 1 : -1; b.add(bbox(0.40, 0.115, 0.16, 0.045), 'brow' + s, { c: BLACK, p: [0.205 * d, 0.875, H + 0.05], r: [0, 0, 0.36 * d] }); }
    grin(b, 'mouth', { y: 0.36, z: H + 0.012, w: 0.27, h: 0.15, up: -0.42, teeth: 6 });
    crosses(b, 'dead', { x: 0.165, y: 0.665, z: H + 0.075, r: 0.12 });
    // arms pop in while the body rolls
    for (const s of SIDES) { const d = s === 'L' ? 1 : -1; b.hose('sh' + s, 'arms', 'ha' + s, [0.50 * d, 0.55, 0], 0.36, 0.046, 0.044, { c: BLACK, seg: 6 }); glove(b, 'ha' + s, [0.50 * d, 0.19, 0], 0.13, d); }
  },
  muzzle: ['head', 0, 0.55, 0.6],
  init(st) { st.roll = 0; st.land = newSpring(); st.pq = 0; }, reset(st) { st.roll = 0; st.land.fill(0); st.pq = 0; },
  animate(r, dt, s, st) {
    const t = st.t, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn, given = s.data && s.data.roll !== undefined && s.data.roll !== null ? +s.data.roll : NaN;
    let a;
    const rolling = s.mode === 'move' || s.mode === 'attack';
    if (rolling && given === given) a = given;
    else if (rolling) a = st.roll + (s.speed || 0) * dt / 0.62 + (s.mode === 'attack' && !(s.speed > 0.1) ? dt * 12 : 0);
    else { const base = given === given && st.fresh ? given : st.roll, near = Math.round(base / TAU) * TAU; a = base + (near - base) * (1 - Math.exp(-12 * dt)); }
    st.roll = a;
    // thump every time a face lands
    const qn = floor(a / (PI / 2) + 0.5); if (qn !== st.pq) { st.pq = qn; if (rolling) st.land[1] -= 2.4; }
    const land = spring(st.land, 0, 420, 17, dt), idle = (1 - st.mv) * (1 - W) * (1 - D) * (rolling ? 0 : 1);
    const rock = idle * (sin(t * 2.1) * 0.06 + max(0, sin(t * 0.8)) ** 8 * sin(t * 16) * 0.07);
    const shk = W * W * 0.03, a2 = a - W * 0.28 + (s.mode === 'windup' ? 0 : 0);
    const hop = D ? sin(min(1, D * 1.7) * PI) * 0.8 : 0, dr = D ? -TAU * outCubic(D * 1.6) - 0.30 * ramp(D, 0.55, 0.7) : 0;
    const roll = a2 + dr, up = 0.40 * (abs(cos(roll)) + abs(sin(roll)) - 1) + 0.41 * (abs(cos(rock)) + abs(sin(rock)) - 1);
    const drop = 1 - clamp(sp * 1.5), sq = 1 + land * 1.2 - W * 0.10 * (1 - W * 0.5) + idle * sin(t * 4.2) * 0.02 - (sp < 1 ? max(0, sin(clamp((sp - 0.62) / 0.38) * PI)) * 0.28 : 0) - st.dip * idle * 0.05 - ramp(D, 0.55, 0.66) * 0.52 + sin(ramp(D, 0.66, 0.95) * PI * 3) * 0.10 * (1 - D);
    r.P('cube', sin(t * 71) * shk + rock * 0.4, up + hop + inCubic(drop) * 4, cos(t * 57) * shk - W * 0.12 + st.hurt * -0.08);
    r.R('cube', roll + drop * 5, 0, rock + sin(t * 63) * W * 0.05 + drop * 3); r.setRate('cube', rolling ? 400 : 60);
    r.Q('base', sq); const g = 1 + W * 0.10; r.S('base', g, g, g); r.setRate('base', 50);
    const x = D > 0.02 ? 1 : 0; r.hide('dead', x); if (x) r.hide('pupils', 0); else r.S('eyes', 1 + W * 0.18, st.blink * (1 - idle * 0.12 + W * 0.12), 1);
    r.P('pupils', idle * sin(t * 0.8) * 0.04, 0, 0);
    for (const q of SIDES) { const d = q === 'L' ? 1 : -1; r.P('brow' + q, 0, -W * 0.03 - idle * 0.01 * sin(t * 2) + st.hurt * 0.08 + D * 0.06, W * 0.02); r.R('brow' + q, 0, 0, d * (W * 0.14 - D * 0.6 - st.hurt * 0.4)); }
    r.S('mouth', 1 + W * 0.15, 1 + W * 0.25 + sin(t * 30) * 0.08 * W, 1);
    // arms: hidden while tumbling, akimbo when idle, shaken like a dice throw in the windup
    r.hide('arms', rolling || st.spawn < 0.97 ? 0 : 1); for (const q of SIDES) { const d = q === 'L' ? 1 : -1; arm(r, q, 0.2 + W * (1.5 + sin(t * 30) * 0.35) + D * 0.5, 0.55 - W * 0.1 + D * 1.2 + st.dip * 0.12, 0, 0.9 + W * 0.5 - D * 0.8); r.P('sh' + q, 0, up * 0.5 + hop, 0); }
    st.glow = W * 0.55; // heat tint handled by the shared emissive
  },
};

// ================================================================== EYE IN THE SKY
export const eye = {
  build(b) {
    b.bone('body', 'base', [0, 0.45, 0]); b.bone('head', 'body', [0, 0.45, 0]); b.bone('globe', 'head', [0, 0.45, 0]); b.bone('iris', 'globe', [0, 0.45, 0.30]); b.bone('pupil', 'globe', [0, 0.45, 0.33]);
    b.bone('lidU', 'head', [0, 0.45, 0]); b.bone('lidD', 'head', [0, 0.45, 0]); b.bone('fan', 'body', [0, 0.82, 0]); b.bone('chain', 'body', [0, 0.10, -0.05]); b.bone('chain2', 'chain', [0, 0.0, -0.05]); b.bone('dead', 'globe', [0, 0.45, 0.34]);
    const R = 0.33, L = 0.362, BR = GOLD;
    b.add(ball(R, 18, 10), 'globe', { c: '#ffffff', p: [0, 0.45, 0], glow: 0.9 });
    const ring = (sz, c, o, glow, dyn) => { const th = Math.asin(sz), pts = []; for (let i = 0; i <= 2; i++) { const a = lerp(th, 0, i / 2); pts.push([sin(a) * (R + o), cos(a) * (R + o)]); } b.add(lathe(pts, 20), 'iris', { c, p: [0, 0.45, 0], r: [PI / 2, 0, 0], glow, dyn }); };
    ring(0.66, BLACK, 0.004, 0, 0); ring(0.60, '#ff4a26', 0.010, 1, 1);
    b.add(K.pie(0.52, 0.95, 0.75, 20, 3), 'pupil', { c: BLACK, p: [0, 0.45, 0.004], s: [R + 0.015, R + 0.015, R + 0.015] });
    // brass lids and one thick furious brow
    b.add(cap(L + 0.03, PI / 2, 18, 5), 'lidU', { c: BR, p: [0, 0.45, 0], gloss: 0.5 }); b.add(torus(L + 0.022, 0.026, 5, 20), 'lidU', { c: BLACK, p: [0, 0.45, 0], r: [PI / 2, 0, 0] });
    b.add(cap(L + 0.028, 1.12, 16, 3), 'lidD', { c: BR, p: [0, 0.45, 0], r: [PI, 0, 0] }); b.add(torus(0.905 * (L + 0.028), 0.022, 5, 18), 'lidD', { c: BLACK, p: [0, 0.45 - 0.436 * (L + 0.028), 0], r: [PI / 2, 0, 0] });
    b.pair(bbox(0.33, 0.095, 0.10, 0.035), 'lidU', { c: BLACK, p: [0.135, 0.525, L + 0.035], r: [0, 0.32, 0.42] });
    b.add(lathe([[0.20, 0.79], [0.17, 0.83], [0.08, 0.85], [0.055, 0.90]], 12), 'body', { c: RED });
    b.add(lathe([[0, 0.87], [0.12, 0.875], [0.13, 0.90], [0.10, 0.94], [0, 0.965]], 12), 'fan', { c: BLACK, gloss: 0.6 }); b.add(ball(0.04, 8, 5), 'fan', { c: RED, p: [0, 0.98, 0] });
    for (let i = 0; i < 4; i++) { const a = i * PI / 2; b.add(plate(rrect(0.40, 0.15, 0.065), 0.024, 0, 2), 'fan', { c: '#ffedc8', p: [cos(a) * 0.33, 0.905, -sin(a) * 0.33], r: [-PI / 2 + 0.2, 0, a], order: 'YXZ', glow: 0.35 }); }
    b.add(tube([[0, 0.10, -0.05], [0, 0.0, -0.05], [0, -0.09, -0.05]], [0.013, 0.013, 0.013], 4, false), 'chain', { c: BLACK, w: (t) => ['chain', 'chain2', smooth(t - 0.5)] }); b.add(ball(0.05, 8, 6), 'chain2', { c: RED, p: [0, -0.115, -0.05], gloss: 0.6 });
    for (const s of SIDES) { const d = s === 'L' ? 1 : -1; b.hose('sh' + s, 'body', 'ha' + s, [0.37 * d, 0.42, 0], 0.34, 0.034, 0.032, { c: BLACK, seg: 6 }); glove(b, 'ha' + s, [0.37 * d, 0.08, 0], 0.095, d); }
    crosses(b, 'dead', { x: 0, y: 0.45, z: 0.37, r: 0.19, w: 0.22 });
  },
  muzzle: ['globe', 0, 0.45, 0.4],
  init(st) { st.cx = newSpring(); st.cz = newSpring(); st.bk = newSpring(); st.fan = 0; st.fv = 14; st.dl = newSpring(); }, reset(st) { st.cx.fill(0); st.cz.fill(0); st.bk.fill(0); st.dl.fill(0); st.fan = 0; st.fv = 14; },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn, given = s.data && s.data.charge;
    const ch = given != null ? +given || 0 : W, h = strike(A, 0.08, 0.5);
    st.fv += ((D ? 1.5 : 15 + m * 8 + ch * 22) - st.fv) * (1 - Math.exp(-4 * dt)); st.fan += st.fv * dt;
    r.R('fan', D * 0.3, st.fan, 0); r.setRate('fan', 500);
    const bank = spring(st.bk, m * 0.26 + W * -0.12 - h * 0.35, 70, 8, dt);
    r.P('body', sin(t * 1.7) * 0.05 * (1 - ch), sin(t * 2.9) * 0.05 + sin(t * 60) * 0.008 * ch + (1 - outBack(sp, 1.4)) * 2.4 + inCubic(D) * -0.9 + sin(D * 9) * 0.25 * D, -h * 0.16); if (D) r.P('body', sin(D * 22) * 0.45 * D, 0, cos(D * 17) * 0.25 * D);
    r.R('body', bank + D * 0.9, (1 - outCubic(sp)) * 7 + D * 7, sin(t * 1.7) * 0.09 * (1 - ch) + st.hurt * 0.35 + D * 0.7); r.Q('body', 1 + sin(t * 2.9 + 1) * 0.02 + h * 0.08);
    // saccades: the eye darts, then locks when charging
    const k = floor(t * 1.1), sx = (((k * 5) % 7) / 3 - 1) * 0.42, sy = (((k * 3) % 5) / 2 - 1) * 0.2, free = (1 - max(ch, h)) * (1 - m * 0.7);
    r.R('globe', sy * free - bank * 0.8 + D * -0.5, sx * free, 0); r.setRate('globe', 22);
    // dilate: iris swells and the pupil pins as it charges, then blows wide open on the shot
    const dl = spring(st.dl, ch * 0.32 + h * 0.12 + sin(t * 2.3) * 0.03, 240, 12, dt);
    r.S('iris', 1 + dl * 0.3, 1 + dl * 0.3, 1); const pu = 1.0 - ch * 0.55 + h * 0.55 - st.dip * 0.06; r.S('pupil', pu, pu, 1); r.R('pupil', 0, 0, -ch * 5 - h * 3); st.charge = 0.55 + ch * 1.0 + h * 0.8 + sin(t * 45) * 0.15 * ch;
    const bl = 1 - st.blink, open = 0.46 - m * 0.05 - ch * 0.02 + h * 0.3 + st.hurt * -0.25 + D * 0.45;
    r.R('lidU', -open + bl * 0.75, 0, 0); r.R('lidD', 0.16 + ch * -0.24 + h * 0.2 - bl * 0.45 + D * 0.15, 0, 0); r.setRate('lidU', 45); r.setRate('lidD', 45);
    const x = D > 0.02 ? 1 : 0; r.hide('dead', x); if (x) { r.hide('pupil', 0); }
    for (const q of SIDES) { const d = q === 'L' ? 1 : -1; arm(r, q, 0.2 - m * 0.9 + ch * 1.5 - h * 1.9 + D * 1.2, 0.55 + st.dip * 0.35 - ch * 0.35 + h * 0.7 + D * 0.8, 0, 0.8 - m * 0.4 + ch * 0.8 - D * 0.6); r.R('ha' + q, 0, 0, sin(t * 28) * 0.2 * ch); }
    r.R('chain', spring(st.cx, -m * 0.7 - bank * 0.8 - h * 1.1, 46, 3.2, dt), 0, spring(st.cz, -sin(t * 1.7) * 0.25 - st.hurt * 0.8, 46, 3.2, dt)); r.R('chain2', st.cx[1] * 0.05, 0, st.cz[1] * 0.05);
  },
};
