// Stacker, Dealer, Dicer, Eye in the sky
import { PAL } from '../config.js';
import * as K from './kit.js';
const { FRONT, SHELL, bbox, ball, blob, lathe, cyl, torus, tube, plate, rrect, disc, suit, cap, chip, chipPaint, eyes, crosses, clamp, lerp, smooth, ramp, strike, outBack, outCubic, inCubic, bounceOut, spring, newSpring, TAU } = K;
const { sin, cos, abs, max, min, PI, floor } = Math;

export const RED = '#ea3a24', INK = '#2a1613', CREAM = PAL.cream, TEAL = '#12b8b0', GOLD = '#ffc43d', PINK = '#ff7fa5', GREEN = '#12936f';

// playing card facing +Z, centred
export function card(b, bone, { p, r = [0, 0, 0], w = 0.2, kind = 'heart', c, glow = 0.25, dyn = 0, pip = 0.6, back = true }) {
  const col = c || (kind === 'spade' ? INK : '#e0261f'), h = w * 1.42, m = new K.THREE.Matrix4().makeRotationFromEuler(new K.THREE.Euler(...r));
  const off = (x, y, z) => { const v = new K.THREE.Vector3(x, y, z).applyMatrix4(m); return [p[0] + v.x, p[1] + v.y, p[2] + v.z]; };
  b.add(plate(rrect(w, h, w * 0.14), 0.012, 0, 1), bone, { c: '#fffaf0', c2: '#f4d9b0', p, r, glow, dyn });
  b.add(plate(suit(kind, w * pip), 0.006, 0, 3), bone, { cull: FRONT, c: col, flat: true, p: off(0, 0, 0.009), r, glow: glow * 0.7 });
  if (back) b.add(plate(rrect(w * 0.82, h * 0.86, w * 0.1), 0.004, 0, 1), bone, { cull: [0, 0, -1, 0.05], c: '#e0261f', p: off(0, 0, -0.008), r, glow: 0.1 });
}
export const arm = (r, s, fwd, out, twist, bend) => { const d = s === 'L' ? 1 : -1; r.R('sh' + s, -fwd, twist * d, out * d); r.R('el' + s, -bend, 0, 0); };
export const step = (r, s, ph, y0, A, H, L1, L2, z0 = 0, splay = 0.06, drop = 0) => { // gait: returns foot lift
  const q = s === 'L' ? ph : ph + PI, l = max(0, sin(q)), z = -cos(q) * A;
  r.leg('th' + s, 'sn' + s, 'ft' + s, L1, L2, -(y0 - drop) + l * H, z0 + z, l * (z < 0 ? 0.7 : -0.35) * min(1, A * 4), (s === 'L' ? 1 : -1) * splay); return l;
};

// ================================================================== STACKER
const SR = 0.43, SH = 0.13;
export const stacker = {
  build(b) {
    for (const s of ['L', 'R']) { const x = s === 'L' ? 0.18 : -0.18; b.bone('th' + s, 'base', [x, 0.38, 0]); b.bone('sn' + s, 'th' + s, [x, 0.23, 0]); b.bone('ft' + s, 'sn' + s, [x, 0.08, 0]); }
    for (let i = 0; i < 6; i++) b.bone('c' + i, 'base', [0, 0.40 + i * SH, 0]);
    b.bone('neck', 'base', [0, 1.115, 0]); b.bone('head', 'neck', [0, 1.115, 0]); b.bone('jaw', 'head', [0, 1.17, -0.25]); b.bone('top', 'head', [0, 1.29, -0.28]);
    b.bone('eyes', 'top', [0, 1.50, 0.34]); b.bone('pupils', 'eyes', [0, 1.50, 0.34]); b.bone('dead', 'top', [0, 1.50, 0.44]); b.bone('browL', 'top', [0.17, 1.64, 0.42]); b.bone('browR', 'top', [-0.17, 1.64, 0.42]); b.bone('tongue', 'jaw', [0, 1.24, 0]);
    for (const s of ['L', 'R']) { const x = s === 'L' ? 0.18 : -0.18; b.limb('th' + s, 'sn' + s, [x, 0.40, 0], [x, 0.23, 0], [x, 0.09, 0], [0.085, 0.075, 0.07], { c: '#5b2a22', c2: INK, seg: 7 }); }
    b.pair(blob(0.13, 0.085, 0.19, 0.75, 10, 6), 'ft$', { c: '#ff5a36', c2: '#b3241a', p: [0.18, 0.097, 0.05], gloss: 0.35 });
    b.pair(bbox(0.25, 0.045, 0.37, 0.02), 'ft$', { c: CREAM, p: [0.18, 0.024, 0.05] });
    const cols = [[TEAL, CREAM], [CREAM, RED], [TEAL, CREAM], ['#ff9a3d', CREAM], [TEAL, CREAM], [CREAM, RED]];
    for (let i = 0; i < 6; i++) { const [a, c] = cols[i], r = SR * (i === 0 ? 0.94 : 1); b.add(chip(r, SH - 0.008), 'c' + i, { fc: chipPaint(r, a, c, 6), local: true, r: [0, i * 0.4, 0], gloss: 0.18 }); }
    // head: jaw chip, mouth, three chips
    b.add(chip(SR * 1.03, 0.11), 'jaw', { fc: chipPaint(SR, TEAL, CREAM, 6, '#7d1420'), p: [0, 1.175, 0], r: [0, 0.26, 0], gloss: 0.18 });
    b.add(cyl(0.33, 0.33, 0.09, 12, 0.01), 'jaw', { cull: [0, 1, 0, 0.1], c: '#8f1524', c2: '#4a0a12', p: [0, 1.25, -0.02] });
    b.add(blob(0.16, 0.035, 0.2, 0.9, 10, 6), 'tongue', { c: '#ff7f8f', c2: '#d63a4c', p: [0, 1.285, 0.14] });
    const T = [[TEAL, CREAM], [TEAL, CREAM], [TEAL, CREAM]];
    for (let i = 0; i < 3; i++) b.add(chip(SR * [1.03, 1.05, 1.02][i], SH - 0.006), 'top', { fc: chipPaint(SR, T[i][0], T[i][1], 6, i === 2 ? GOLD : '#7d1420'), p: [0, 1.365 + i * SH, 0], r: [0, 0.26 + i * 0.0, 0], gloss: 0.18 });
    b.add(plate(suit('spade', 0.36), 0.014, 0, 3), 'top', { cull: SHELL, c: INK, flat: true, p: [0, 1.70, 0], r: [-PI / 2, 0, 0] });
    for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.36, big = i === 1 || i === 4; b.add(bbox(0.105, big ? 0.125 : 0.085, 0.05, 0.018, 0.75), 'top', { cull: SHELL, c: '#e8c795', c2: '#fffdf4', p: [sin(a) * 0.39, 1.30 - (big ? 0.03 : 0.01), cos(a) * 0.39], r: [PI, a, 0], order: 'YXZ', glow: 0.25 }); }
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.36; b.add(bbox(0.10, 0.085, 0.05, 0.018, 0.75), 'jaw', { cull: SHELL, c: '#fffdf4', c2: '#e8c795', p: [sin(a) * 0.38, 1.245, cos(a) * 0.38], r: [0, a, 0], glow: 0.25 }); }
    eyes(b, { x: 0.165, y: 1.50, z: 0.36, r: 0.158, d: 0.6, irisR: 0.4, tilt: 0.28, look: 0.0, asym: 0.92 });
    for (const s of ['L', 'R']) { const d = s === 'L' ? 1 : -1; b.add(bbox(0.33, 0.10, 0.13, 0.035), 'brow' + s, { c: '#4a221c', c2: INK, p: [0.17 * d, 1.635, 0.43], r: [0, 0.28 * d, 0.36 * d] }); }
    crosses(b, 'dead', { x: 0.165, y: 1.50, z: 0.45, r: 0.12 });
  },
  muzzle: ['top', 0, 1.3, 0.5],
  init(st) { st.c = new Float32Array(6).fill(1); st.lag = newSpring(); st.lagz = newSpring(); },
  reset(st) { st.c.fill(1); st.lag.fill(0); st.lagz.fill(0); },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, ph = st.ph, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn;
    const hit = strike(A, 0.18, 0.4), bob = abs(sin(ph)) * m, sway = sin(ph) * 0.13 * m;
    const lx = spring(st.lag, sway + sin(t * 1.7) * 0.03 * (1 - m), 160, 9, dt), lz = spring(st.lagz, m * 0.16 - W * 0.22 + hit * 0.42 - st.hurt * 0.3, 150, 10, dt);
    const squash = 1 + bob * 0.05 - 0.02 - W * 0.17 + hit * 0.10 + sin(t * 3.1) * 0.012 * (1 - m);
    let y = 0.36 * (1 - D) + bob * 0.05 - W * 0.05;
    for (let i = 0; i < 6; i++) {
      const alive = i < 4 ? 1 : (s.hp ?? 1) > (i === 5 ? 0.66 : 0.33) ? 1 : 0;
      st.c[i] += (alive - st.c[i]) * (1 - Math.exp(-9 * dt)); if (st.snap) st.c[i] = alive;
      const v = st.c[i], k = (i + 1) / 6, h = SH * v * squash, nm = 'c' + i, gone = 1 - v, a = i * 2.4;
      const cy = y + h / 2, fall = ramp(D, 0.02 * (5 - i), 0.5 + 0.03 * i);
      const fy = lerp(cy, 0.06 + (i % 2) * 0.1, bounceOut(fall));
      // spawn: chips rain in one by one
      const drop = 1 - clamp((sp * 1.9 - i * 0.12)); const dy = inCubic(drop) * 2.2;
      r.P(nm, lx * k * k + sin(a) * (outCubic(D * 1.6) * 0.62 + gone * 0.7) + sin(t * 40 + i) * 0.012 * W, fy + dy - (0.40 + i * SH), lz * k * k + cos(a) * outCubic(D * 1.6) * 0.55 + W * 0.05 * sin(k * PI));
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
    const xx = D > 0.02 ? 1 : 0; r.hide('dead', xx); if (xx) r.hide('eyes', 0); else r.S('eyes', 1 + W * 0.12, st.blink * (1 + W * 0.1), 1);
    r.P('pupils', sin(t * 0.9) * 0.03 * (1 - m) * (1 - W), W * -0.01, 0); r.S('pupils', 1 - W * 0.1, 1 - W * 0.1, 1);
    const br = W * 0.03 - st.hurt * 0.06 + sin(ph * 2) * 0.012 * m; for (const q of SIDES) { const d = q === 'L' ? 1 : -1; r.P('brow' + q, 0, -br - 0.012 + D * 0.08, 0); r.R('brow' + q, 0, 0, d * (W * 0.12 - D * 0.7 - st.hurt * 0.3)); }
    const sw = 0.17 * m; for (const q of SIDES) step(r, q, ph, 0.30, sw, 0.12 * m, 0.17, 0.17, hit * (q === 'L' ? 0.1 : -0.12), 0.10 + D * 0.9, W * 0.07 + D * 0.2);
    if (D) { r.P('thL', 0.1 * D, -0.28 * D, 0); r.P('thR', -0.1 * D, -0.28 * D, 0); }
    r.P('base', 0, 0, hit * 0.16 - W * 0.06);
  },
};
export const SIDES = ['L', 'R'];

// ================================================================== DEALER
const BLUE = '#8ad2ff', BLUE2 = '#3f8fd0', IVORY = '#ffeccb';
export const dealer = {
  build(b) {
    b.bone('stand', 'base', [0, 0.06, 0]); b.bone('torso', 'base', [0, 0.86, 0]); b.bone('chest', 'torso', [0, 1.05, 0]); b.bone('tails', 'torso', [0, 0.98, -0.12]);
    b.bone('neck', 'chest', [0, 1.52, 0]); b.bone('head', 'neck', [0, 1.52, 0]); b.bone('skull', 'head', [0, 1.62, 0]); b.bone('visor', 'skull', [0, 1.86, 0.08]);
    for (const s of ['L', 'R']) { const x = s === 'L' ? 0.33 : -0.33; b.bone('sh' + s, 'chest', [x, 1.40, 0]); b.bone('el' + s, 'sh' + s, [x, 1.09, 0]); b.bone('ha' + s, 'el' + s, [x, 0.80, 0]); b.bone('fa' + s, 'ha' + s, [x, 0.72, 0]); b.bone('fb' + s, 'ha' + s, [x, 0.72, 0]); }
    b.bone('fan', 'haL', [0.33, 0.66, 0.04]); b.bone('ace', 'haR', [-0.33, 0.60, 0.05]);
    // mannequin stand on casters
    b.add(lathe([[0, 0.07], [0.30, 0.07, 1], [0.33, 0.09], [0.33, 0.12], [0.26, 0.155], [0.08, 0.19], [0.045, 0.26], [0.04, 0.9]], 14), 'stand', { c: '#ffd772', c2: '#a8651d', gloss: 0.9 });
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; b.add(ball(0.05, 6, 5), 'stand', { c: INK, flat: true, p: [sin(a) * 0.25, 0.05, cos(a) * 0.25] }); }
    b.add(lathe([[0.075, 0.55], [0.075, 0.62], [0.05, 0.64]], 10), 'stand', { c: RED, gloss: 0.4 });
    // body
    b.add(lathe([[0, 0.76], [0.13, 0.76], [0.245, 0.82], [0.235, 0.93], [0.205, 1.03], [0.245, 1.18], [0.30, 1.33], [0.295, 1.42], [0.20, 1.49], [0.08, 1.52]], 16, 1.12, 0.74), 'chest', { c: BLUE, c2: BLUE2 });
    b.pair(blob(0.115, 0.10, 0.12, 0.8, 10, 6), 'chest', { c: BLUE, c2: BLUE2, p: [0.32, 1.42, 0] });
    // ruffled shirt bib
    b.add(blob(0.135, 0.25, 0.085, 0.9, 10, 6), 'chest', { cull: FRONT, c: '#fff6e2', c2: '#f0cfa0', p: [0, 1.27, 0.165], r: [-0.12, 0, 0], glow: 0.15 });
    for (const d of [1, -1]) { const g = []; for (let i = 0; i <= 8; i++) g.push([d * (0.058 - i * 0.003 + (i % 2 ? 0.020 : -0.008)), 1.43 - i * 0.043, 0.232 + sin(i / 8 * PI) * 0.024 - i * 0.004]); b.add(tube(g, g.map(() => 0.024), 5, false), 'chest', { cull: SHELL, c: '#ffffff', c2: '#ffe6c4', glow: 0.2 }); }
    for (let i = 0; i < 3; i++) b.add(ball(0.017, 6, 4), 'chest', { cull: FRONT, c: INK, flat: true, p: [0, 1.37 - i * 0.085, 0.258 - i * 0.004] });
    // lapels, bow tie, flower
    b.pair(plate([[0.09, 1.47], [0.21, 1.43], [0.225, 1.31], [0.175, 1.32], [0.04, 1.02], [0.02, 1.02], [0.12, 1.28]], 0.02, 0.012), 'chest', { cull: SHELL, c: '#3a2140', c2: INK, p: [0, 0, 0.225], r: [0, 0.22, 0], mirror: true, gloss: 0.5 });
    b.pair(blob(0.085, 0.062, 0.04, 0.6, 8, 5), 'chest', { cull: SHELL, c: '#4a2030', c2: INK, p: [0.075, 1.475, 0.215], r: [0, 0.2, 0.1], gloss: 0.4 });
    b.add(ball(0.035, 8, 6), 'chest', { c: PINK, p: [0, 1.475, 0.245] });
    for (let i = 0; i < 5; i++) b.add(ball(0.032, 6, 4), 'chest', { cull: FRONT, c: '#ff4a5e', p: [0.20 + cos(i * TAU / 5) * 0.03, 1.33 + sin(i * TAU / 5) * 0.03, 0.225], glow: 0.2 });
    b.pair(plate([[0.01, 1.0], [0.20, 0.98], [0.15, 0.52], [0.09, 0.44], [0.03, 0.56]], 0.025, 0.012), 'tails', { c: BLUE, c2: '#1f5c97', p: [0, 0, -0.165], r: [0.12, -0.35, 0], mirror: true });
    b.add(cyl(0.065, 0.06, 0.14, 8), 'neck', { c: IVORY, c2: '#b98a5a', p: [0, 1.545, 0] });
    b.add(torus(0.066, 0.012, 4, 10), 'neck', { c: GOLD, p: [0, 1.56, 0], r: [PI / 2, 0, 0], gloss: 0.8 });
    // blank mannequin head: seam lines, no face. Slick side parting
    b.add(lathe([[0, 1.55], [0.07, 1.56], [0.135, 1.62], [0.178, 1.74], [0.195, 1.86], [0.172, 1.97], [0, 2.06]], 14, 0.96, 1.05), 'skull', { c: '#fff3dc', c2: '#eec498', gloss: 0.3, glow: 0.16 });
    b.add(torus(0.19, 0.007, 3, 18), 'skull', { c: '#b07b4e', flat: true, p: [0, 1.81, 0], r: [0, PI / 2, 0], s: [1.05, 1.32, 1] });
    b.add(torus(0.187, 0.007, 3, 18), 'skull', { c: '#b07b4e', flat: true, p: [0, 1.80, 0], r: [PI / 2, 0, 0], s: [0.97, 1.06, 1] });
    b.add(cap(0.208, 1.25, 12, 4), 'skull', { c: '#5a3020', c2: INK, p: [0, 1.875, -0.02], r: [-0.42, 0, 0], s: [0.97, 0.98, 1.03], gloss: 0.6 });
    // green visor: band + translucent-looking peak
    b.add(torus(0.203, 0.026, 5, 16), 'visor', { c: '#17a35f', c2: '#0a5a3a', p: [0, 1.90, 0], r: [PI / 2 - 0.05, 0, 0], s: [0.97, 1.06, 1.3] });
    const peak = new K.THREE.Shape(); peak.moveTo(-0.215, 0); peak.bezierCurveTo(-0.25, 0.30, 0.25, 0.30, 0.215, 0); peak.quadraticCurveTo(0, 0.14, -0.215, 0);
    b.add(plate(peak, 0.02, 0.008, 5), 'visor', { c: '#5dffa0', c2: '#0fbf66', axis: 'y', p: [0, 1.905, 0.08], r: [PI / 2 + 0.32, 0, 0], s: [1.08, 1.25, 1], glow: 0.7 });
    for (const s of ['L', 'R']) {
      const x = s === 'L' ? 0.33 : -0.33;
      b.limb('sh' + s, 'el' + s, [x, 1.42, 0], [x, 1.09, 0], [x, 0.88, 0], [0.082, 0.066, 0.075], { c: BLUE, c2: BLUE2 });
      b.add(cyl(0.085, 0.078, 0.07, 9, 0.012), 'el' + s, { c: '#fffaf0', p: [x, 0.865, 0], glow: 0.2 });
      b.add(ball(0.02, 5, 3), 'el' + s, { c: GOLD, p: [x + 0.08 * (x > 0 ? 1 : -1), 0.865, 0], gloss: 0.8 });
      b.add(blob(0.06, 0.065, 0.04, 0.8, 8, 5), 'ha' + s, { c: IVORY, c2: '#d9a878', p: [x, 0.785, 0], glow: 0.12 });
      for (let i = 0; i < 7; i++) { // seven fingers. nobody at the table mentions it
        const u = (i - 3) / 3, fx = x + u * 0.056, L = 0.21 - abs(u) * 0.05, sp = u * 0.075;
        b.add(tube([[fx, 0.745, 0], [fx + sp * 0.5, 0.745 - L * 0.5, 0.012], [fx + sp, 0.745 - L, 0.045]], [0.0155, 0.016, 0.009], 4, 'tip'), (i % 2 ? 'fa' : 'fb') + s, { c: IVORY, c2: '#e5a27c', glow: 0.12 });
      }
    }
    const kinds = ['spade', 'heart', 'diamond', 'spade', 'heart'];
    for (let i = 0; i < 5; i++) { const a = (i - 2) * -0.34; card(b, 'fan', { p: [0.33 + sin(-a) * 0.19, 0.60 + cos(a) * 0.19 - 0.14, 0.07 + i * 0.007], r: [0, PI, -a], w: 0.18, kind: kinds[i], pip: 0.62 }); }
    card(b, 'ace', { p: [-0.33, 0.50, 0.05], r: [0, PI, 0], w: 0.23, kind: 'heart', glow: 0.35, pip: 0.7 });
  },
  muzzle: ['ace', -0.33, 0.45, 0.1],
  init(st) { st.a = newSpring(); st.b = newSpring(); st.hd = 0; st.hz = 0; }, reset(st) { st.a.fill(0); st.b.fill(0); st.hd = st.hz = 0; },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn, h = strike(A, 0.16, 0.5);
    const lean = spring(st.a, m * 0.2, 60, 7, dt), sway = spring(st.b, sin(t * 1.3) * 0.06 + st.hurt * 0.2, 60, 6, dt);
    const fl = sin(t * 2.2) * 0.03 + 0.03, limp = ramp(D, 0, 0.35);
    // glide: the pole trails, the body leads
    r.P('base', sway * 0.4, fl * (1 - D) + (1 - outBack(sp, 1.2)) * -1.9, 0); r.R('base', lean * 0.55, (1 - outCubic(sp)) * -9, -sway * 0.5);
    r.R('stand', -lean * 0.4 + sin(t * 2.2 - 1) * 0.03, 0, sway * 0.6 + sin(t * 5) * 0.02 * m); r.setRate('stand', 8);
    r.R('torso', lean * 0.2 - W * 0.18 + h * 0.4, -W * 0.45 + h * 0.45 + sin(t * 1.1) * 0.08, 0); r.Q('torso', 1 + sin(t * 2.2 + 0.6) * 0.012 - W * 0.05 + h * 0.06);
    r.R('tails', -m * 0.55 - sin(t * 3) * 0.06 * (1 + m) - h * 0.4 + W * 0.2, 0, sin(t * 2.3) * 0.05); r.setRate('tails', 7);
    // head turns in clicks, like something counting
    const cl = floor(t * 1.4); const tick = t * 1.4 - cl; const h1 = ((cl * 7) % 5 - 2) * 0.16, h2 = ((cl * 3) % 5 - 2) * 0.09; const keep = 1 - max(W, h);
    st.hd = h1 * keep; st.hz = (h2 + (tick < 0.12 ? 0.05 : 0)) * keep; r.setRate('neck', 34);
    const pop = ramp(D, 0.02, 0.45);
    r.R('neck', -lean * 0.4 + W * 0.22 - h * 0.1 + D * 1.2, st.hd + W * 0.4 - h * 0.5 + D * 5, st.hz + W * 0.3 + st.hurt * 0.4 + D * 0.7);
    r.P('neck', D * 0.5, sin(pop * PI) * 0.75 - bounceOut(ramp(D, 0.35, 0.9)) * 1.15, D * 0.25);
    r.R('visor', D * -0.5 + st.hurt * -0.25, 0, 0);
    // left: fan. right: throwing hand, raised behind the ear in the windup then whipped
    const riff = sin(t * 2.4) * 0.05;
    arm(r, 'L', 0.62 + riff + W * 0.25 - limp * 0.5, 0.28 + W * 0.2 + h * 0.5, 0.0, 1.45 - limp * 1.3 - h * 0.5);
    r.R('haL', -0.80 + W * 0.2 + limp * 0.7, 0, 0); r.S('fan', 1 + W * 0.18, 1 + W * 0.18, 1); r.R('fan', 0, 0, sin(t * 3.4) * 0.05);
    const up = max(W, A > 0 && A < 0.1 ? 1 : 0);
    arm(r, 'R', 0.45 - riff + up * 2.0 + h * 1.05 - limp * 0.45, 0.32 + up * 0.45 - h * 0.1, up * -0.2, 1.35 + up * 0.35 - h * 1.25 - limp * 1.25);
    r.R('haR', -0.85 + up * 1.9 + h * 0.9, 0, 0); r.setRate('haR', 18); r.setRate('elR', 30); r.setRate('shR', 34);
    r.R('ace', -PI * 0 - 0.1 + sin(t * 40) * 0.05 * W, W * 0.0, 0); r.Q('ace', 1); r.S('ace', 1 + W * 0.55, 1 + W * 0.55, 1); if (A > 0.13 && A < 0.8) r.hide('ace', 0); r.setRate('ace', 40);
    for (const q of SIDES) { const o = q === 'L' ? 0 : 1.6; r.R('fa' + q, sin(t * 6 + o) * 0.22 - 0.15 + W * 0.1, 0, 0); r.R('fb' + q, sin(t * 6 + o + 2.1) * 0.22 - 0.15 + W * 0.1 + h * 0.4, 0, 0); }
    if (D) { const f = bounceOut(ramp(D, 0.2, 0.75)); r.R('base', -f * 1.45, 0, f * 0.15); r.P('base', 0, f * 0.2, 0); r.R('shL', f * -0.5, 0, f * 1.1); r.R('shR', f * -0.5, 0, f * -1.2); }
  },
};

// ================================================================== DICER
export const dicer = {
  build(b) {
    b.bone('head', 'base', [0, 0, 0]); b.bone('cube', 'head', [0, 0.55, 0]); b.bone('eyes', 'cube', [0, 0.67, 0.53]); b.bone('pupils', 'eyes', [0, 0.67, 0.53]);
    b.bone('browL', 'cube', [0.22, 0.86, 0.56]); b.bone('browR', 'cube', [-0.22, 0.86, 0.56]); b.bone('mouth', 'cube', [0, 0.30, 0.55]); b.bone('dead', 'cube', [0, 0.67, 0.58]);
    const H = 0.53, R = '#ff4b2e';
    // ivory die, tomato bevels so it reads as a chunky object from any angle
    b.add(bbox(H * 2, H * 2, H * 2, 0.13), 'cube', { c: '#fff4da', c2: '#efb27c', p: [0, 0.55, 0], gloss: 0.22, glow: 0.10 });
    const pip = (x, y, z, ax, r = 0.105) => { const d = ax === 1 ? Math.sign(y) : Math.sign(ax ? z : x); b.add(cap(1, PI / 2, 11, 2), 'cube', { c: '#d42a1c', c2: '#8d1410', flat: ax !== 1, p: [x, 0.55 + y, z], s: [r, 0.022, r], r: ax === 0 ? [0, 0, -d * PI / 2] : ax === 2 ? [d * PI / 2, 0, 0] : [d < 0 ? PI : 0, 0, 0], gloss: 0.4 }); };
    const q = 0.25;
    for (const [u, v] of [[-q, -q], [-q, q], [q, -q], [q, q], [0, 0]]) pip(u, H, v, 1); // top 5
    for (const [u, v] of [[-q, -q], [q, q]]) pip(u, -H, v, 1, 0.12); // bottom 2
    for (const [u, v] of [[-q, -q], [-q, q], [q, -q], [q, q]]) pip(H, u, v, 0); // side 4
    for (const [u, v] of [[-q, -q], [0, 0], [q, q]]) pip(-H, u, v, 0, 0.115); // side 3
    for (const u of [-q, 0, q]) for (const v of [-0.17, 0.17]) pip(v, u, -H, 2); // back 6
    // face: two huge pips are eye sockets, five little pips make the scowl
    b.pair(ball(1, 16, 8), 'cube', { cull: FRONT, c: '#4b1d18', c2: INK, p: [0.225, 0.67, H - 0.005], s: [0.205, 0.215, 0.045] });
    eyes(b, { x: 0.215, y: 0.66, z: H + 0.01, r: 0.15, d: 0.42, irisR: 0.4, iris: '#d42a1c', tilt: 0.05, asym: 0.9, look: 0, glow: 0.7 });
    b.pair(ball(1, 8, 5), 'pupils', { cull: FRONT, c: INK, flat: true, p: [0.197, 0.655, H + 0.095], s: [0.026, 0.035, 0.012] });
    for (const s of ['L', 'R']) { const d = s === 'L' ? 1 : -1; b.add(bbox(0.40, 0.125, 0.16, 0.045), 'brow' + s, { c: '#ff5a36', c2: '#a51c14', p: [0.215 * d, 0.835, H + 0.05], r: [0, 0, 0.38 * d], gloss: 0.3 }); }
    for (let i = 0; i < 5; i++) { const u = (i - 2) / 2; b.add(ball(1, 10, 6), 'mouth', { cull: FRONT, c: '#4b1d18', c2: INK, p: [u * 0.25, 0.325 - u * u * 0.10, H], s: [0.062, 0.062, 0.03] }); }
    b.pair(bbox(0.062, 0.10, 0.04, 0.015, 0.45), 'mouth', { c: '#fff', c2: '#fff', p: [0.125, 0.355, H + 0.025], glow: 0.4 });
    crosses(b, 'dead', { x: 0.22, y: 0.67, z: H + 0.05, r: 0.13, c: '#fff4da' });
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
    const drop = 1 - clamp(sp * 1.5), sq = 1 + land * 1.2 - W * 0.10 * (1 - W * 0.5) + idle * sin(t * 4.2) * 0.02 - (sp < 1 ? max(0, sin(clamp((sp - 0.62) / 0.38) * PI)) * 0.28 : 0) - ramp(D, 0.55, 0.66) * (1 - ramp(D, 0.66, 0.85)) * 0.3;
    r.P('cube', sin(t * 71) * shk + rock * 0.4, up + hop + inCubic(drop) * 4, cos(t * 57) * shk - W * 0.12 + st.hurt * -0.08);
    r.R('cube', roll + drop * 5, 0, rock + sin(t * 63) * W * 0.05 + drop * 3); r.setRate('cube', rolling ? 400 : 60);
    r.Q('base', sq); const g = 1 + W * 0.10; r.S('base', g, g, g); r.setRate('base', 50);
    const x = D > 0.02 ? 1 : 0; r.hide('dead', x); if (x) r.hide('eyes', 0); else r.S('eyes', 1 + W * 0.18, st.blink * (1 - idle * 0.12 + W * 0.12), 1);
    r.P('pupils', idle * sin(t * 0.8) * 0.04, 0, 0);
    for (const q of SIDES) { const d = q === 'L' ? 1 : -1; r.P('brow' + q, 0, -W * 0.03 - idle * 0.01 * sin(t * 2) + st.hurt * 0.08 + D * 0.06, W * 0.02); r.R('brow' + q, 0, 0, d * (W * 0.14 - D * 0.6 - st.hurt * 0.4)); }
    r.S('mouth', 1 + W * 0.15, 1 + W * 0.25 + sin(t * 30) * 0.08 * W, 1);
    st.glow = W * 0.55; // heat tint handled by the shared emissive
  },
};

// ================================================================== EYE IN THE SKY
export const eye = {
  build(b) {
    b.bone('body', 'base', [0, 0.45, 0]); b.bone('head', 'body', [0, 0.45, 0]); b.bone('globe', 'head', [0, 0.45, 0]); b.bone('iris', 'globe', [0, 0.45, 0.30]); b.bone('pupil', 'iris', [0, 0.45, 0.33]);
    b.bone('lidU', 'head', [0, 0.45, 0]); b.bone('lidD', 'head', [0, 0.45, 0]); b.bone('fan', 'body', [0, 0.82, 0]); b.bone('chain', 'body', [0, 0.10, -0.05]); b.bone('chain2', 'chain', [0, 0.0, -0.05]); b.bone('dead', 'globe', [0, 0.45, 0.34]);
    const R = 0.32, L = 0.352, B1 = '#ffc94f', B2 = '#a55a17';
    b.add(ball(R, 18, 10), 'globe', { c: '#fffdf6', c2: '#ffd9b0', p: [0, 0.45, 0], glow: 0.35, gloss: 0.15 });
    for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + 0.3, P = (th, w) => [sin(th) * cos(a + w) * (R + 0.002), 0.45 + sin(th) * sin(a + w) * (R + 0.002), cos(th) * (R + 0.002)]; b.add(tube([P(0.86, 0), P(1.05, 0.12), P(1.3, -0.05)], [0.003, 0.007, 0.01], 3, false), 'globe', { c: '#e8402e', flat: true, glow: 0.3 }); }
    // iris: ringed dome facing +Z
    const iris = (n, th0, th1, c, c2, glow, dyn, o = 0, fc) => { const pts = []; for (let i = 0; i <= n; i++) { const th = lerp(th1, th0, i / n); pts.push([sin(th) * (R + o), cos(th) * (R + o)]); } return b.add(lathe(pts, 24), 'iris', { fc, c, c2, p: [0, 0.45, 0], r: [PI / 2, 0, 0], glow, dyn, gloss: 0.3 }); };
    iris(1, 0.58, 0.68, '#5c0f0a', '#5c0f0a', 0.2, 0, 0.004); iris(1, 0.42, 0.61, '#ff3a1c', '#ff3a1c', 0.8, 1, 0.009, (x, y, z) => (floor((Math.atan2(x, z) / TAU + 1) * 24) % 2 ? '#ff5424' : '#cf2413')); iris(2, 0.0, 0.46, '#ff9a26', '#ff7a1c', 1.0, 1, 0.013);
    b.add(ball(1, 16, 6), 'pupil', { cull: FRONT, c: INK, flat: true, p: [0, 0.45, R + 0.006], s: [0.088, 0.088, 0.016] });
    b.add(ball(1, 8, 5), 'globe', { cull: FRONT, c: '#fff', flat: true, glow: 1, p: [0.085, 0.545, R - 0.015], s: [0.04, 0.032, 0.012], r: [-0.3, 0.27, 0.5] });
    // brass lids
    b.add(cap(L + 0.035, PI / 2, 18, 5), 'lidU', { c: B1, c2: B2, p: [0, 0.45, 0], gloss: 0.9 }); b.add(cap(L + 0.012, PI / 2, 16, 4), 'lidU', { c: '#5a2414', c2: INK, p: [0, 0.449, 0], s: [-1, 1, 1] });
    b.add(torus(L + 0.028, 0.022, 5, 22), 'lidU', { c: '#ffe08a', c2: B2, p: [0, 0.45, 0], r: [PI / 2, 0, 0], gloss: 0.9 });
    b.add(cap(L + 0.03, 1.12, 18, 4), 'lidD', { c: B2, c2: B1, p: [0, 0.45, 0], r: [PI, 0, 0], gloss: 0.9 }); b.add(torus(0.905 * (L + 0.03), 0.018, 5, 20), 'lidD', { c: '#ffe08a', c2: B2, p: [0, 0.45 - 0.436 * (L + 0.03), 0], r: [PI / 2, 0, 0], gloss: 0.9 });
    b.pair(cyl(0.07, 0.07, 0.07, 9, 0.02), 'body', { c: '#ffe08a', c2: B2, p: [0.385, 0.45, 0], r: [0, 0, PI / 2], gloss: 0.9 });
    // furious brow plate
    b.pair(bbox(0.30, 0.075, 0.09, 0.028), 'lidU', { c: '#ff5a36', c2: '#9c1b12', p: [0.13, 0.50, L + 0.035], r: [0, 0.32, 0.42], gloss: 0.4 });
    // motor + ceiling fan
    b.add(lathe([[0.20, 0.76], [0.17, 0.80], [0.08, 0.83], [0.055, 0.86], [0.055, 0.90]], 12), 'body', { c: B1, c2: B2, gloss: 0.9 });
    b.add(lathe([[0, 0.86], [0.11, 0.865], [0.125, 0.89], [0.11, 0.925], [0.04, 0.95], [0, 0.955]], 12), 'fan', { c: '#ffe08a', c2: B2, gloss: 0.9 });
    b.add(ball(0.035, 8, 6), 'fan', { c: '#ff4030', p: [0, 0.965, 0], glow: 1 });
    for (let i = 0; i < 4; i++) { const a = i * PI / 2; b.add(plate(rrect(0.36, 0.13, 0.055), 0.022, 0, 2), 'fan', { c: '#ffedc8', c2: '#ffc27a', p: [cos(a) * 0.36, 0.895, -sin(a) * 0.36], r: [-PI / 2 + 0.2, 0, a], order: 'YXZ', glow: 0.25 }); }
    for (let i = 0; i < 4; i++) { const a = i * PI / 2; b.add(plate(rrect(0.13, 0.05, 0.01), 0.022, 0, 1), 'fan', { c: '#ffe08a', p: [cos(a) * 0.17, 0.90, -sin(a) * 0.17], r: [-PI / 2, a, 0], order: 'YXZ', gloss: 0.8 }); }
    // pull chain
    for (let i = 0; i < 6; i++) b.add(ball(0.015, 5, 3), i < 3 ? 'chain' : 'chain2', { c: GOLD, p: [0, 0.095 - i * 0.032, -0.05], gloss: 0.8 });
    b.add(ball(0.042, 8, 6), 'chain2', { c: '#ff5a5a', c2: '#a51c14', p: [0, -0.115, -0.05], gloss: 0.5 });
    crosses(b, 'dead', { x: 0, y: 0.45, z: 0.36, r: 0.18, c: INK, w: 0.2 });
  },
  muzzle: ['globe', 0, 0.45, 0.4],
  init(st) { st.cx = newSpring(); st.cz = newSpring(); st.bk = newSpring(); st.fan = 0; st.fv = 14; st.dl = newSpring(); }, reset(st) { st.cx.fill(0); st.cz.fill(0); st.bk.fill(0); st.dl.fill(0); st.fan = 0; st.fv = 14; },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn, given = s.data && s.data.charge;
    const ch = given != null ? +given || 0 : W, h = strike(A, 0.08, 0.5);
    st.fv += ((D ? 1.5 : 15 + m * 8 + ch * 22) - st.fv) * (1 - Math.exp(-4 * dt)); st.fan += st.fv * dt;
    r.R('fan', D * 0.3, st.fan, 0); r.setRate('fan', 500);
    const bank = spring(st.bk, m * 0.26 + W * -0.12 - h * 0.35, 70, 8, dt);
    r.P('body', sin(t * 1.7) * 0.05 * (1 - ch), sin(t * 2.9) * 0.05 + sin(t * 60) * 0.008 * ch + (1 - outBack(sp, 1.4)) * 2.4 + inCubic(D) * -0.6, -h * 0.16);
    r.R('body', bank + D * 0.9, (1 - outCubic(sp)) * 7 + D * 7, sin(t * 1.7) * 0.09 * (1 - ch) + st.hurt * 0.35 + D * 0.7); r.Q('body', 1 + sin(t * 2.9 + 1) * 0.02 + h * 0.08);
    // saccades: the eye darts, then locks when charging
    const k = floor(t * 1.1), sx = (((k * 5) % 7) / 3 - 1) * 0.42, sy = (((k * 3) % 5) / 2 - 1) * 0.2, free = (1 - max(ch, h)) * (1 - m * 0.7);
    r.R('globe', sy * free - bank * 0.8 + D * -0.5, sx * free, 0); r.setRate('globe', 22);
    // dilate: iris swells and the pupil pins as it charges, then blows wide open on the shot
    const dl = spring(st.dl, ch * 0.32 + h * 0.12 + sin(t * 2.3) * 0.03, 240, 12, dt);
    r.S('iris', 1 + dl, 1 + dl, 1 + dl * 0.05); const pu = 1.05 - ch * 0.62 + h * 0.9 + sin(t * 2.3 + 1) * 0.06; r.S('pupil', pu, pu, 1); st.charge = 0.55 + ch * 1.0 + h * 0.8 + sin(t * 45) * 0.15 * ch;
    const bl = 1 - st.blink, open = 0.46 - m * 0.05 - ch * 0.02 + h * 0.3 + st.hurt * -0.25 + D * 0.45;
    r.R('lidU', -open + bl * 0.75, 0, 0); r.R('lidD', 0.16 + ch * -0.24 + h * 0.2 - bl * 0.45 + D * 0.15, 0, 0); r.setRate('lidU', 45); r.setRate('lidD', 45);
    const x = D > 0.02 ? 1 : 0; r.hide('dead', x); if (x) { r.hide('pupil', 0); }
    r.R('chain', spring(st.cx, -m * 0.7 - bank * 0.8 - h * 1.1, 46, 3.2, dt), 0, spring(st.cz, -sin(t * 1.7) * 0.25 - st.hurt * 0.8, 46, 3.2, dt)); r.R('chain2', st.cx[1] * 0.05, 0, st.cz[1] * 0.05);
  },
};
