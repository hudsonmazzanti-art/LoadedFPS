// The Pit Boss, The One-Armed Bandit
import { PAL, SYMBOLS, SYMBOL_IDS } from '../config.js';
import * as K from './kit.js';
import { arm, step, SIDES, RED, INK, CREAM, TEAL, GOLD, PINK, GREEN } from './crowd.js';
const { FRONT, SHELL, bbox, ball, blob, onBlob, lathe, cyl, torus, tube, plate, rrect, disc, suit, cap, eyes, crosses, clamp, lerp, smooth, ramp, strike, outBack, outCubic, inCubic, bounceOut, spring, newSpring, SEVEN, scalePts, TAU, THREE } = K;
const { sin, cos, abs, max, min, PI, floor } = Math;
const SX = { L: 1, R: -1 };

// ================================================================== PIT BOSS
const WH = '#fff4dc', WH2 = '#dd9d74', TAN = '#ffab78', TAN2 = '#cf6242';
export const pitboss = {
  detail: 0.92,
  build(b) {
    b.bone('pelvis', 'base', [0, 1.45, 0]); b.bone('chest', 'pelvis', [0, 1.95, 0]); b.bone('neck', 'chest', [0, 3.2, 0.12]); b.bone('head', 'neck', [0, 3.2, 0.12]); b.bone('jaw', 'head', [0, 3.52, 0.1]); b.bone('cigar', 'jaw', [0.16, 3.50, 0.60]);
    b.bone('eyes', 'head', [0, 3.80, 0.50]); b.bone('pupils', 'eyes', [0, 3.80, 0.50]); b.bone('dead', 'head', [0, 3.80, 0.62]); b.bone('browL', 'head', [0.19, 3.96, 0.55]); b.bone('browR', 'head', [-0.19, 3.96, 0.55]); b.bone('hair', 'head', [0, 4.05, 0.2]);
    b.bone('halo', 'neck', [0, 3.82, -0.42]); b.bone('wheel', 'halo', [0, 3.82, -0.42]); b.bone('rball', 'halo', [0, 3.82, -0.42]); b.bone('tie', 'chest', [0, 3.1, 0.62]);
    for (const s of SIDES) { const x = SX[s]; b.bone('th' + s, 'pelvis', [0.46 * x, 1.40, 0]); b.bone('sn' + s, 'th' + s, [0.46 * x, 0.82, 0]); b.bone('ft' + s, 'sn' + s, [0.46 * x, 0.24, 0]); b.bone('sh' + s, 'chest', [1.10 * x, 2.92, 0]); b.bone('el' + s, 'sh' + s, [1.30 * x, 2.18, 0]); b.bone('ha' + s, 'el' + s, [1.30 * x, 1.58, 0]); }
    const BEL = [0, 2.02, 0.06], BR = [0.94, 0.72, 0.82, 0.85], CHE = [0, 2.70, 0], CR = [1.06, 0.62, 0.70, 0.75];
    for (const s of SIDES) {
      const x = SX[s];
      b.limb('th' + s, 'sn' + s, [0.46 * x, 1.45, 0], [0.46 * x, 0.82, 0], [0.46 * x, 0.32, 0], [0.42, 0.33, 0.29], { c: WH, c2: WH2, seg: 13 });
      for (const a of [-0.5, 0.0, 0.5]) b.add(tube([[0.46 * x + sin(a) * 0.42, 1.40, cos(a) * 0.42], [0.46 * x + sin(a) * 0.38, 1.1, cos(a) * 0.38], [0.46 * x + sin(a) * 0.335, 0.82, cos(a) * 0.335], [0.46 * x + sin(a) * 0.315, 0.58, cos(a) * 0.315], [0.46 * x + sin(a) * 0.295, 0.32, cos(a) * 0.295]], [0.014, 0.014, 0.014, 0.014, 0.014], 3, false), 'th' + s, { c: RED, flat: true, w: (t) => ['th' + s, 'sn' + s, smooth((t - 1.2) / 1.6)] });
      b.add(blob(0.33, 0.19, 0.50, 0.7, 16, 8), 'ft' + s, { c: '#4b221c', c2: INK, p: [0.46 * x, 0.19, 0.14], gloss: 0.9 }); b.add(blob(0.30, 0.18, 0.26, 0.7, 14, 7), 'ft' + s, { c: '#fffaf0', c2: '#e8b98f', p: [0.46 * x, 0.27, 0.06] }); b.add(bbox(0.68, 0.08, 1.02, 0.03), 'ft' + s, { c: '#c9781a', p: [0.46 * x, 0.04, 0.14] });
      for (let i = 0; i < 3; i++) b.add(ball(0.028, 6, 5), 'ft' + s, { c: GOLD, p: [(0.46 + 0.285) * x, 0.22 + i * 0.075, 0.10], gloss: 0.9 });
      b.limb('sh' + s, 'el' + s, [1.10 * x, 2.92, 0], [1.30 * x, 2.18, 0], [1.30 * x, 1.74, 0], [0.42, 0.33, 0.30], { c: WH, c2: WH2, seg: 13 });
      b.add(cyl(0.31, 0.30, 0.15, 16, 0.03), 'el' + s, { c: '#3b2320', c2: INK, p: [1.30 * x, 1.68, 0] }); b.add(ball(0.05, 8, 6), 'el' + s, { c: GOLD, p: [1.61 * x, 1.68, 0], gloss: 1 });
      // fists like hams
      b.add(blob(0.34, 0.31, 0.34, 0.72, 16, 10), 'ha' + s, { c: TAN, c2: TAN2, p: [1.30 * x, 1.33, 0.02] });
      for (let i = 0; i < 4; i++) { const fx = (1.30 + (i - 1.5) * 0.165) * x; b.add(blob(0.092, 0.15, 0.12, 0.8, 9, 6), 'ha' + s, { cull: [0, 0, 1, -0.3], c: '#ffba8c', c2: TAN2, p: [fx, 1.22, 0.29] }); b.add(torus(0.098, 0.028, 5, 12), 'ha' + s, { cull: [0, 1, 0, -0.75], c: '#ffe08a', c2: '#c9781a', p: [fx, 1.29, 0.31], r: [PI / 2, 0, 0], s: [1, 1.3, 1], gloss: 1 }); b.add(blob(0.062, 0.055, 0.05, 0.6, 8, 5), 'ha' + s, { cull: FRONT, c: [RED, '#2fe08a', '#4fd8ff', PINK][i], p: [fx, 1.30, 0.44], glow: 0.55, gloss: 0.8 }); }
      b.add(blob(0.10, 0.17, 0.12, 0.8, 9, 7), 'ha' + s, { c: '#ffba8c', c2: TAN2, p: [0.98 * x, 1.40, 0.16], r: [0.2, 0, 0.35 * x] });
      // shoulder pads
      b.add(blob(0.46, 0.36, 0.46, 0.75, 14, 9), 'chest', { c: '#fffaf0', c2: WH2, p: [1.04 * x, 2.94, 0] });
    }
    b.add(blob(0.86, 0.42, 0.72, 0.75, 20, 8), 'pelvis', { c: WH, c2: WH2, p: [0, 1.55, 0.02] });
    b.add(blob(...BR, 26, 12), 'chest', { c: WH, c2: WH2, p: BEL }); b.add(blob(...CR, 26, 10), 'chest', { c: '#fffaf0', c2: '#f0c79c', p: CHE });
    // pinstripes laid along the bulge
    for (const a of [0.52, 0.80, 1.10, 1.45, 1.85, 2.3, 2.75]) for (const d of [1, -1]) {
      const g = []; for (let i = 0; i <= 6; i++) g.push(onBlob(BEL, ...BR, a * d, lerp(-0.75, 0.55, i / 6), 1.004)); b.add(tube(g, g.map(() => 0.015), 3, false), 'chest', { c: RED, flat: true });
      if (a > 0.7) { const q = []; for (let i = 0; i <= 5; i++) q.push(onBlob(CHE, ...CR, a * d * 0.9, lerp(-0.45, 0.85, i / 5), 1.004)); b.add(tube(q, q.map(() => 0.015), 3, false), 'chest', { c: RED, flat: true }); }
    }
    // ink shirt, shawl lapels, fat tie
    b.add(plate([[-0.36, 3.24], [0.36, 3.24], [0.05, 2.18], [-0.05, 2.18]], 0.34, 0.03), 'chest', { cull: SHELL, c: '#4b221c', c2: INK, p: [0, 0.03, 0.58] });
    b.pair(plate([[0.20, 3.32], [0.48, 3.22], [0.60, 2.86], [0.42, 2.80], [0.44, 2.68], [0.06, 2.02], [0.0, 2.06], [0.30, 2.84]], 0.32, 0.03), 'chest', { cull: SHELL, c: '#ff4b32', c2: '#a81f18', p: [0, 0.02, 0.645], r: [0, 0.14, 0], mirror: true, gloss: 0.35 });
    b.add(blob(0.15, 0.12, 0.10, 0.7, 10, 7), 'tie', { c: GOLD, c2: '#d97a18', p: [0, 3.10, 0.80] }); b.add(plate([[-0.09, 3.04], [0.09, 3.04], [0.21, 2.32], [0, 2.12], [-0.21, 2.32]], 0.05, 0.03), 'tie', { cull: SHELL, c: '#ffce4d', c2: '#ee8a1e', p: [0, 0, 0.84], glow: 0.1 }); b.add(plate(suit('spade', 0.24), 0.02, 0, 3), 'tie', { cull: FRONT, c: INK, flat: true, p: [0, 2.58, 0.90] }); b.add(plate(suit('diamond', 0.16), 0.02, 0, 3), 'tie', { cull: FRONT, c: RED, flat: true, p: [0, 2.84, 0.90] });
    for (let i = 0; i < 2; i++) b.pair(ball(0.07, 10, 6), 'chest', { cull: FRONT, c: GOLD, c2: '#c9781a', p: [0.20, 2.02 - i * 0.28, 0.885 - i * 0.035], s: [1, 1, 0.6], gloss: 1 });
    for (let i = 0; i < 7; i++) b.add(ball(0.065, 7, 5), 'chest', { cull: FRONT, c: '#ff7fa5', c2: '#e0386e', p: [0.63 + cos(i * TAU / 6) * (i ? 0.07 : 0), 2.98 + sin(i * TAU / 6) * (i ? 0.07 : 0), 0.665 + (i ? 0 : 0.04)], glow: 0.15 });
    b.add(torus(0.33, 0.10, 6, 18), 'chest', { c: '#4b221c', c2: INK, p: [0, 3.24, 0.10], r: [PI / 2 + 0.18, 0, 0] });
    // head
    b.add(blob(0.40, 0.46, 0.42, 0.82, 20, 12), 'head', { c: '#ffbb8a', c2: TAN2, p: [0, 3.76, 0.12] });
    b.add(blob(0.49, 0.27, 0.43, 0.75, 20, 9), 'jaw', { c: '#e8946a', c2: '#99432f', p: [0, 3.45, 0.14] }); b.add(blob(0.40, 0.14, 0.34, 0.8, 14, 7), 'jaw', { c: '#dd8360', c2: '#99432f', p: [0, 3.28, 0.16] });
    b.pair(blob(0.15, 0.13, 0.12, 0.9, 10, 7), 'head', { c: '#ffb083', c2: '#d0603f', p: [0.25, 3.60, 0.44] });
    b.pair(blob(0.075, 0.13, 0.09, 1, 9, 7), 'head', { c: TAN, c2: TAN2, p: [0.42, 3.72, 0.10] });
    b.add(blob(0.115, 0.10, 0.13, 0.85, 12, 8), 'head', { c: '#ff8f66', c2: TAN2, p: [0, 3.655, 0.60] }); b.pair(blob(0.055, 0.05, 0.07, 1, 8, 6), 'head', { c: '#ff8f66', c2: TAN2, p: [0.095, 3.63, 0.57] });
    b.pair(tube([[0.02, 3.545, 0.60], [0.13, 3.55, 0.585], [0.27, 3.50, 0.52]], [0.022, 0.030, 0.008], 6), 'head', { c: INK, flat: true });
    b.add(blob(0.23, 0.075, 0.06, 0.7, 14, 7), 'jaw', { c: '#5a1016', flat: true, p: [0, 3.445, 0.555] }); for (let i = -2; i <= 2; i++) b.add(bbox(0.078, 0.075, 0.05, 0.015), 'jaw', { cull: SHELL, c: i === -1 ? '#ffd24a' : '#fffaf0', c2: i === -1 ? '#e8951e' : '#f0cfa0', p: [i * 0.083, 3.475, 0.60 - abs(i) * 0.012], gloss: i === -1 ? 1 : 0.2, glow: 0.35 });
    b.pair(blob(0.17, 0.06, 0.06, 0.9, 10, 6), 'head', { c: '#c9583f', c2: '#8a3222', p: [0.18, 3.695, 0.50] });
    eyes(b, { x: 0.18, y: 3.80, z: 0.445, r: 0.145, d: 0.6, irisR: 0.36, tilt: 0.2, asym: 0.9, glow: 0.75, seg: 16 }); crosses(b, 'dead', { x: 0.18, y: 3.80, z: 0.56, r: 0.12 });
    for (const s of SIDES) { b.add(bbox(0.37, 0.14, 0.17, 0.045), 'brow' + s, { c: '#4b221c', c2: INK, p: [0.19 * SX[s], 3.955, 0.55], r: [0, 0.2 * SX[s], 0.34 * SX[s]] }); }
    b.add(cap(0.43, 1.35, 18, 6), 'hair', { c: '#5a2c22', c2: INK, p: [0, 3.86, 0.08], r: [-0.42, 0, 0], s: [1, 0.98, 1.02], gloss: 0.7 }); b.add(tube([[-0.30, 4.06, 0.30], [-0.12, 4.17, 0.42], [0.10, 4.20, 0.44], [0.30, 4.10, 0.34]], [0.10, 0.15, 0.15, 0.08], 10), 'hair', { c: '#6b362a', c2: INK, gloss: 0.8 });
    // cigar
    b.add(tube([[0.15, 3.47, 0.58], [0.25, 3.49, 0.82], [0.34, 3.52, 1.04]], [0.062, 0.078, 0.066], 10), 'cigar', { c: '#a8582a', c2: '#5a2412' }); b.add(torus(0.080, 0.020, 5, 12), 'cigar', { c: GOLD, p: [0.235, 3.487, 0.79], r: [0, 0.38, 0], gloss: 0.8 }); b.add(ball(0.07, 10, 7), 'cigar', { c: '#ff7a1c', c2: '#ff2a10', p: [0.352, 3.523, 1.075], glow: 1.3, dyn: 1 });
    // roulette halo
    const C = [0, 3.82, -0.42], N = 24, RW = 1.02;
    b.add(lathe([[0.96, 0.12], [0.88, 0.06, 1], [0.60, 0.02, 1], [0.36, 0.12]], N * 2), 'wheel', { fc: (x, y, z) => { const k = floor((Math.atan2(x, z) / TAU + 1) * N) % N, rad = Math.hypot(x, z); return rad < 0.6 ? '#c9853a' : k === 0 || k === 12 ? '#1fd07a' : k % 2 ? '#ff3b26' : INK; }, flat: true, p: C, r: [PI / 2, 0, 0], glow: 0.25, s: [1, 1, 1] });
    b.add(cyl(0.98, 0.98, 0.14, 36, 0.03), 'wheel', { c: '#8a4a1e', c2: '#4a1f10', p: [C[0], C[1], C[2] - 0.08], r: [PI / 2, 0, 0] });
    b.add(torus(RW - 0.02, 0.075, 6, 36), 'halo', { c: '#ffe08a', c2: '#c9781a', p: C, gloss: 1 }); b.add(torus(0.60, 0.028, 4, 26), 'wheel', { c: '#ffe08a', c2: '#c9781a', p: [C[0], C[1], C[2] + 0.03], gloss: 1 });
    for (let i = 0; i < N; i++) { const a = i / N * TAU; b.add(bbox(0.018, 0.27, 0.05, 0.005), 'wheel', { cull: FRONT, c: '#ffe08a', flat: true, p: [C[0] + sin(a) * 0.74, C[1] + cos(a) * 0.74, C[2] + 0.06], r: [0, 0, -a] }); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.add(ball(0.055, 8, 6), 'halo', { cull: FRONT, c: '#fff3b0', p: [C[0] + sin(a) * (RW - 0.02), C[1] + cos(a) * (RW - 0.02), C[2] + 0.07], glow: 1, dyn: 2 + (i % 4) / 4 + 0.001 }); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.add(bbox(0.09, 0.80, 0.05, 0.02, 0.6, 1), 'wheel', { cull: [0, 0, -1, -0.5], c: '#ffd772', flat: true, p: [C[0] + sin(a) * 0.46, C[1] + cos(a) * 0.46, C[2] - 0.17], r: [0, 0, -a], gloss: 0.8 }); } b.add(ball(0.17, 10, 6), 'wheel', { cull: [0, 0, -1, -0.1], c: RED, p: [C[0], C[1], C[2] - 0.17], s: [1, 1, 0.6], gloss: 0.6 });
    b.add(ball(0.06, 10, 7), 'rball', { c: '#ffffff', p: [C[0], C[1] + 0.90, C[2] + 0.12], glow: 0.7 });
  },
  muzzle: ['chest', 0, 2.6, 1.3], stride: 2.2,
  init(st) { st.a = newSpring(); st.b = newSpring(); st.w = 0; st.wv = 1.5; }, reset(st) { st.a.fill(0); st.b.fill(0); st.w = 0; st.wv = 1.5; },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, ph = st.ph, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn, kind = (s.data && s.data.attack) || 'slam';
    const slam = kind === 'slam' ? 1 : 0, spin = kind === 'spin' ? 1 : 0, cards = 1 - slam - spin, h = strike(A, 0.16, 0.5), up = max(smooth(W * 1.5), A > 0 && A < 0.05 ? 1 : 0), br = sin(t * 1.6);
    const imp = A > 0.16 && A < 0.45 ? sin((A - 0.16) / 0.29 * PI) : 0, U = up * slam, H = h * slam, act = max(up, A > 0 ? 1 - ramp(A, 0.8, 1) : 0);
    const bob = -abs(sin(ph)) * 0.12 * m, crouch = up * 0.12 + H * 0.56 + imp * 0.05, ty = bob - crouch + br * 0.012;
    // entrance: rises through the floor, wheel first, turning
    r.P('base', 0, (1 - outBack(sp, 0.9)) * -4.8, 0); r.R('base', 0, (1 - outCubic(sp)) * 6.3, 0);
    r.P('pelvis', sin(ph) * 0.12 * m, ty, 0); r.R('pelvis', 0, sin(ph) * 0.12 * m, -sin(ph) * 0.07 * m); if (spin && A > 0) r.R('pelvis', 0, 0, 0);
    r.R('chest', 0.03 + m * 0.08 - U * 0.32 + H * 0.92 - up * cards * 0.14 + h * cards * 0.16 - st.hurt * 0.10, -sin(ph) * 0.22 * m - up * spin * 0.95 + sin(t * 0.7) * 0.05 * (1 - m), sin(ph) * 0.09 * m); r.setRate('chest', 18);
    if (spin) { r.R('base', 0, smooth(A) * TAU * 3 * (A > 0 ? 1 : 0), 0); r.setRate('base', 400); } else r.setRate('base', 26);
    if (spin && A >= 0.999) r.R('base', 0, -TAU * 3, 0);
    r.S('chest', 1 + br * 0.014 + up * 0.03, 1 + br * 0.012 - imp * 0.07, 1 + br * 0.024 + up * 0.04);
    r.R('neck', -m * 0.05 + U * 0.22 - H * 0.75 + up * cards * 0.1 - D * 0.3, sin(ph) * 0.12 * m + sin(t * 0.6) * 0.16 * (1 - m) * (1 - act), sin(t * 0.43) * 0.06 + D * 0.4);
    const chew = sin(t * 6.5) * (1 - act) * 0.5 + 0.5, laugh = act * (0.5 + 0.5 * sin(t * 24)); r.P('jaw', sin(t * 6.5) * 0.012, -chew * 0.012 - W * 0.05 - h * 0.06 - D * 0.08, 0); r.R('jaw', W * 0.10 + h * 0.14 + laugh * 0.03, 0, 0);
    r.R('cigar', -0.10 + chew * 0.16 - W * 0.3 + D * 0.9, sin(t * 6.5) * 0.07, 0); st.charge = 0.75 + 0.35 * sin(t * 2.4) + W * 0.8;
    if (D > 0.02) r.hide('eyes', 0); else { r.hide('dead', 0); r.S('eyes', 1 + W * 0.06, st.blink * (0.92 + W * 0.2), 1); } r.P('pupils', sin(t * 0.6) * 0.022 * (1 - act), -0.004, 0);
    for (const q of SIDES) { const d = SX[q]; r.P('brow' + q, 0, -W * 0.045 + st.hurt * 0.05 + (q === 'L' ? 0.05 * max(0, sin(t * 0.8)) * (1 - act) : 0) + D * 0.12, 0); r.R('brow' + q, 0, 0, d * (W * 0.10 - D * 0.7)); }
    r.R('hair', spring(st.b, sin(ph * 2) * 0.05 * m + H * 0.18, 120, 8, dt), 0, 0);
    st.wv += ((D ? 0.4 : 1.3 + m * 0.8 + W * 9 + (A > 0 ? 8 * (1 - A) : 0)) - st.wv) * (1 - Math.exp(-3 * dt)); st.w += st.wv * dt; r.R('wheel', 0, 0, -st.w); r.R('rball', 0, 0, st.w * 1.7); r.setRate('wheel', 500); r.setRate('rball', 500);
    r.R('halo', -0.06 + sin(t * 1.6) * 0.02 + H * 0.15 - D * 0.5, 0, D * 0.8); r.P('halo', 0, sin(t * 1.6) * 0.03 + D * 0.3, -D * 0.4); r.setRate('halo', 9);
    r.R('tie', -spring(st.a, H * 0.6 - U * 0.15 + sin(ph * 2) * 0.05 * m, 60, 6, dt), 0, sin(ph) * 0.10 * m);
    for (const q of SIDES) step(r, q, ph, 1.16, 0.42 * m, 0.30 * m, 0.58, 0.58, 0, 0.10 + act * 0.10 + D * 0.1, -ty);
    const limp = ramp(D, 0.05, 0.35), sw = sin(ph) * 0.45 * m;
    for (const q of SIDES) {
      const d = SX[q], beat = sin(A * TAU * 2.5 + (d > 0 ? 0 : PI));  // cards: alternate flicks
      let F = 0.18 - sw * d, O = 0.14 + br * 0.02, T = 0, B = 0.55 + m * 0.25;
      F += U * 2.55 + H * 0.75; O += U * 0.05 - H * 0.02; B += U * 0.35 - H * 0.45; T += -0.25 * (U + H);
      F += spin * (up * 0.35 + (A > 0 ? 0.1 : 0)); O += spin * (up * 0.75 + (A > 0 ? 1.25 * (1 - ramp(A, 0.8, 1)) : 0)); B -= spin * (A > 0 ? 0.55 : 0); if (spin) T += d * -up * 0.4;
      F += cards * (up * 0.75 + (A > 0 ? (0.8 + beat * 0.55) * (1 - ramp(A, 0.85, 1)) : 0)); B += cards * (up * 1.1 + (A > 0 ? (0.35 - beat * 0.8) * (1 - ramp(A, 0.85, 1)) : 0)); O += cards * up * 0.1; T += cards * up * -0.55;
      arm(r, q, lerp(F, 0.1, limp), lerp(O, 0.9, limp), T, max(0.05, lerp(B, 0.2, limp))); r.setRate('sh' + q, 24); r.setRate('el' + q, 24); r.R('ha' + q, -0.1 + H * 0.2, 0, 0); r.S('ha' + q, 1 + U * 0.14 + H * 0.1, 1 + U * 0.14 - imp * 0.2, 1 + U * 0.14 + H * 0.1);
    }
    if (D) { const stag = sin(min(1, D / 0.35) * PI * 3) * 0.10 * (1 - ramp(D, 0.25, 0.4)), f = bounceOut(ramp(D, 0.32, 0.78)); r.R('base', -f * 1.42 + stag * 0.6, 0, stag); r.P('base', 0, f * 0.85, f * 0.8); }
  },
};

// ================================================================== ONE-ARMED BANDIT
const T1 = '#19c7bd', T2 = '#0a6b72', G1 = '#ffd95c', G2 = '#c9781a';
let reelTex, reelGeo;
// boss reels: six big symbols, one full turn
function drawSym(g, id, x, y, s) {
  const c = SYMBOLS[id].color; g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 0.07; g.lineJoin = 'round'; g.strokeStyle = INK; g.fillStyle = c;
  const P = (f, fill = c, st = true) => { g.beginPath(); f(); g.fillStyle = fill; g.fill(); if (st) g.stroke(); };
  if (id === 'cherry') { g.strokeStyle = '#1b7a45'; g.lineWidth = 0.09; g.beginPath(); g.moveTo(-0.22, 0.12); g.quadraticCurveTo(-0.1, -0.3, 0.2, -0.42); g.quadraticCurveTo(0.12, -0.1, 0.24, 0.12); g.stroke(); g.strokeStyle = INK; g.lineWidth = 0.07; P(() => g.arc(-0.23, 0.2, 0.22, 0, TAU)); P(() => g.arc(0.24, 0.22, 0.22, 0, TAU)); P(() => g.arc(-0.30, 0.13, 0.05, 0, TAU), '#fff', false); P(() => g.arc(0.17, 0.15, 0.05, 0, TAU), '#fff', false); }
  else if (id === 'bell') { P(() => g.arc(0, 0.32, 0.12, 0, TAU), '#f2762e'); P(() => { g.moveTo(-0.42, 0.28); g.quadraticCurveTo(-0.27, 0.15, -0.27, -0.1); g.quadraticCurveTo(-0.25, -0.42, 0, -0.42); g.quadraticCurveTo(0.25, -0.42, 0.27, -0.1); g.quadraticCurveTo(0.27, 0.15, 0.42, 0.28); g.closePath(); }); }
  else if (id === 'clover') { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0.04, 0.3, 0.16, 0.44); g.lineWidth = 0.11; g.strokeStyle = '#0c6b52'; g.stroke(); g.strokeStyle = INK; g.lineWidth = 0.07; for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * PI / 2 + PI / 4); P(() => { g.moveTo(0, 0); g.bezierCurveTo(-0.34, -0.14, -0.24, -0.46, 0, -0.34); g.bezierCurveTo(0.24, -0.46, 0.34, -0.14, 0, 0); }); g.restore(); } }
  else if (id === 'bar') { P(() => g.roundRect(-0.46, -0.24, 0.92, 0.48, 0.1), INK, false); P(() => g.roundRect(-0.41, -0.19, 0.82, 0.38, 0.07), c, false); g.fillStyle = '#fff0d2'; g.font = '900 0.38px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BAR', 0, 0.02, 0.74); }
  else if (id === 'gem') { P(() => { g.moveTo(-0.25, -0.32); g.lineTo(0.25, -0.32); g.lineTo(0.45, -0.08); g.lineTo(0, 0.42); g.lineTo(-0.45, -0.08); g.closePath(); }); P(() => { g.moveTo(-0.25, -0.32); g.lineTo(0.02, -0.32); g.lineTo(-0.17, -0.08); g.lineTo(-0.45, -0.08); g.closePath(); }, '#c9f4ff', false); P(() => { g.moveTo(-0.17, -0.08); g.lineTo(0.17, -0.08); g.lineTo(0, 0.42); g.closePath(); }, '#8fe4f7', false); }
  else { P(() => { g.moveTo(-0.38, -0.42); g.lineTo(0.40, -0.42); g.lineTo(0.40, -0.18); g.quadraticCurveTo(0.08, 0.1, 0.06, 0.44); g.lineTo(-0.24, 0.44); g.quadraticCurveTo(-0.2, 0.1, 0.06, -0.16); g.lineTo(-0.38, -0.14); g.closePath(); }); }
  g.restore();
}
function reelAssets() {
  if (reelGeo) return;
  const R = 0.56, W = 0.56; reelGeo = new THREE.CylinderGeometry(R, R, W, 36, 1, true); reelGeo.rotateZ(PI / 2); reelGeo.rotateX(0); // axis X
  // uv: u around -> v of strip. rebuild explicitly so cell i is centred on +Z at rotation.x = i * 60deg
  const p = reelGeo.attributes.position, uv = reelGeo.attributes.uv, n = p.count, col = new Float32Array(n * 3).fill(1), fx = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const seg = i % 37, a = seg / 36; uv.setXY(i, p.getX(i) / W + 0.5, a); fx[i * 3] = 0.42; const th = a * TAU; p.setY(i, sin(th) * R); p.setZ(i, cos(th) * R); reelGeo.attributes.normal.setXYZ(i, 0, sin(th), cos(th)); }
  // a increases upward from +Z, so v=0 is the front; winding flips with it
  const ix = reelGeo.index.array, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(); A.fromBufferAttribute(p, ix[0]); B.fromBufferAttribute(p, ix[1]); C.fromBufferAttribute(p, ix[2]); const nn = B.clone().sub(A).cross(C.clone().sub(A)); if (nn.dot(new THREE.Vector3(0, A.y + B.y + C.y, A.z + B.z + C.z)) < 0) for (let i = 0; i < ix.length; i += 3) { const q = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = q; }
  reelGeo.setAttribute('color', new THREE.BufferAttribute(col, 3)); reelGeo.setAttribute('aFx', new THREE.BufferAttribute(fx, 3));
  if (typeof document === 'undefined') return;
  const S = 192, cv = document.createElement('canvas'); cv.width = S; cv.height = S * 6; const g = cv.getContext('2d');
  for (let i = 0; i < 6; i++) { // cell i centred at v = i/6 (canvas y flipped)
    const y = ((6 - i) % 6) * S; for (const yy of i === 0 ? [0, S * 6] : [y]) { const gr = g.createLinearGradient(0, yy - S / 2, 0, yy + S / 2); gr.addColorStop(0, '#ffe3b8'); gr.addColorStop(0.5, '#fffaf0'); gr.addColorStop(1, '#ffe3b8'); g.fillStyle = gr; g.fillRect(0, yy - S / 2, S, S); g.fillStyle = '#c9853a'; g.fillRect(0, yy - S / 2 - 3, S, 6); drawSym(g, SYMBOL_IDS[i], S / 2, yy, S * 0.88); }
  }
  g.fillStyle = 'rgba(60,20,10,.35)'; g.fillRect(0, 0, 7, S * 6); g.fillRect(S - 7, 0, 7, S * 6);
  reelTex = new THREE.CanvasTexture(cv); reelTex.colorSpace = THREE.SRGBColorSpace; reelTex.wrapT = THREE.RepeatWrapping; reelTex.anisotropy = 4;
}
const CELL = TAU / 6, WY = 2.80;
export const onearm = {
  build(b) {
    b.bone('pelvis', 'base', [0, 1.35, 0]); b.bone('torso', 'pelvis', [0, 1.5, 0]); b.bone('neck', 'torso', [0, 3.62, 0]); b.bone('head', 'neck', [0, 3.72, 0]); b.bone('jaw', 'torso', [0, 2.0, 0.6]); b.bone('eyes', 'head', [0, 4.32, 0.50]); b.bone('pupils', 'eyes', [0, 4.32, 0.50]); b.bone('dead', 'head', [0, 4.32, 0.62]); b.bone('browL', 'head', [0.40, 4.60, 0.62]); b.bone('browR', 'head', [-0.40, 4.60, 0.62]); b.bone('crown', 'head', [0, 4.75, 0]);
    b.bone('lever', 'torso', [-1.55, 2.75, 0]); b.bone('lev2', 'lever', [-1.62, 3.55, 0]);
    for (const s of SIDES) { const x = SX[s]; b.bone('th' + s, 'pelvis', [0.68 * x, 1.32, 0]); b.bone('sn' + s, 'th' + s, [0.68 * x, 0.80, 0]); b.bone('ft' + s, 'sn' + s, [0.68 * x, 0.28, 0]); }
    for (const s of SIDES) {
      const x = 0.68 * SX[s];
      b.add(ball(0.30, 14, 9), 'th' + s, { c: G1, c2: G2, p: [x, 1.32, 0], gloss: 0.9 }); b.add(bbox(0.44, 0.52, 0.50, 0.10, 1.1), 'th' + s, { c: T1, c2: T2, p: [x, 1.08, 0], gloss: 0.3 });
      b.add(cyl(0.20, 0.20, 0.54, 14, 0.04), 'sn' + s, { c: '#ffe08a', c2: G2, p: [x, 0.80, 0], r: [0, 0, PI / 2], gloss: 0.9 }); b.add(bbox(0.52, 0.44, 0.56, 0.10, 0.82), 'sn' + s, { c: '#ff5236', c2: '#9c1b14', p: [x, 0.52, 0], gloss: 0.4 }); b.add(tube([[x, 1.05, -0.32], [x, 0.45, -0.32]], [0.055, 0.055], 8), 'sn' + s, { c: '#fff2c9', c2: '#a8763a', gloss: 0.9 });
      b.add(blob(0.44, 0.24, 0.66, 0.6, 18, 8), 'ft' + s, { c: T1, c2: T2, p: [x, 0.24, 0.16], gloss: 0.4 }); b.add(bbox(0.94, 0.13, 1.36, 0.05), 'ft' + s, { c: G1, c2: G2, p: [x, 0.065, 0.16], gloss: 0.8 }); for (let i = -1; i <= 1; i++) b.add(ball(0.085, 9, 6), 'ft' + s, { c: '#fffaf0', c2: '#e8b98f', p: [x + i * 0.24, 0.20, 0.76 - abs(i) * 0.04], glow: 0.2 });
    }
    b.add(bbox(1.9, 0.34, 1.0, 0.10), 'pelvis', { c: '#7a2a1c', c2: INK, p: [0, 1.42, 0] });
    // cabinet with a real recess for the drums
    const F = 0.76; b.add(bbox(2.56, 2.14, 1.10, 0.14), 'torso', { c: T1, c2: T2, p: [0, 2.56, -0.25], gloss: 0.3 });
    b.add(bbox(2.56, 0.40, 1.10, 0.12), 'torso', { c: '#22d8cc', c2: T1, p: [0, 3.44, F - 0.55], gloss: 0.3 }); b.add(bbox(2.56, 0.84, 1.10, 0.14), 'torso', { c: '#17b5ad', c2: T2, p: [0, 1.92, F - 0.55], gloss: 0.3 });
    b.pair(bbox(0.36, 1.2, 1.10, 0.10), 'torso', { c: T1, c2: '#12908f', p: [1.10, 2.80, F - 0.55], gloss: 0.3 }); b.add(bbox(1.95, 0.98, 0.04, 0.01), 'torso', { c: INK, flat: true, p: [0, WY, 0.30] });
    // window frame, dividers, payline
    for (const y of [-1, 1]) b.add(bbox(2.10, 0.12, 0.16, 0.045), 'torso', { c: '#ffe58f', c2: G2, p: [0, WY + y * 0.49, F + 0.03], gloss: 1 }); b.pair(bbox(0.12, 1.08, 0.16, 0.045), 'torso', { c: '#ffe58f', c2: G2, p: [0.99, WY, F + 0.03], gloss: 1 }); b.pair(bbox(0.075, 0.98, 0.10, 0.03), 'torso', { c: '#ffe58f', c2: G2, p: [0.315, WY, F + 0.03], gloss: 1 });
    b.pair(plate([[0.96, 0], [1.16, 0.11], [1.16, -0.11]], 0.08, 0.02), 'torso', { c: '#ff4030', c2: '#c21a14', p: [0, WY, F + 0.10], mirror: true, glow: 0.5 });
    b.pair(bbox(0.13, 2.10, 0.13, 0.05), 'torso', { c: '#ffe58f', c2: G2, p: [1.235, 2.56, F - 0.06], gloss: 1 }); b.add(bbox(2.72, 0.14, 1.60, 0.05), 'torso', { c: '#ffe58f', c2: G2, p: [0, 3.63, -0.02], gloss: 1 }); b.add(bbox(2.72, 0.14, 1.60, 0.05), 'torso', { c: '#ffe58f', c2: G2, p: [0, 1.52, -0.02], gloss: 1 });
    // sunburst on the sides and back
    for (const d of [1, -1]) for (let i = 0; i < 9; i++) { const a = i * TAU / 9; if (d < 0) continue; b.add(plate([[0, 0.15], [0.14, 0.62], [-0.14, 0.62]], 0.03), 'torso', { c: i % 2 ? GOLD : '#ff8a3a', flat: true, p: [1.29, 2.45, -0.1], r: [0, PI / 2, a], glow: 0.1 }); }
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12; b.add(plate([[0, 0.2], [0.13, 0.82], [-0.13, 0.82]], 0.03), 'torso', { c: i % 2 ? GOLD : '#ff6a3a', flat: true, p: [0, 2.6, -0.81], r: [0, PI, a], glow: 0.1 }); }
    b.add(ball(0.17, 14, 8), 'torso', { c: G1, c2: G2, p: [1.28, 2.45, -0.1], s: [0.4, 1.2, 1.2], gloss: 1 }); b.add(ball(0.26, 14, 8), 'torso', { c: RED, p: [0, 2.6, -0.80], s: [1, 1, 0.4], gloss: 0.6 });
    // coin-tray mouth
    b.add(bbox(1.72, 0.52, 0.10, 0.04), 'torso', { c: '#8f1524', c2: '#3a0a10', p: [0, 1.98, F + 0.0] }); b.add(bbox(1.86, 0.10, 0.22, 0.04), 'torso', { c: '#ffe58f', c2: G2, p: [0, 2.255, F + 0.05], gloss: 1 });
    for (let i = 0; i < 6; i++) b.add(bbox(0.24, 0.20, 0.10, 0.035, 0.7), 'torso', { c: '#f0cfa0', c2: '#fffdf4', p: [(i - 2.5) * 0.27, 2.13, F + 0.08], r: [PI, 0, 0], glow: 0.3 });
    b.add(bbox(1.92, 0.30, 0.66, 0.09), 'jaw', { c: '#ffe58f', c2: G2, p: [0, 1.72, F + 0.22], gloss: 1 }); b.add(bbox(1.62, 0.06, 0.42, 0.02), 'jaw', { c: '#5a1218', flat: true, p: [0, 1.86, F + 0.20] });
    for (let i = 0; i < 7; i++) b.add(bbox(0.20, 0.17, 0.09, 0.03, 0.7), 'jaw', { c: '#fffdf4', c2: '#f0cfa0', p: [(i - 3) * 0.24, 1.93, F + 0.46], glow: 0.3 });
    for (let i = 0; i < 9; i++) b.add(cyl(0.13, 0.13, 0.045, 12, 0.01), 'jaw', { c: ['#ffe58f', '#ffe58f', PINK, '#ffe58f', TEAL][i % 5], c2: G2, p: [(i - 4) * 0.165, 1.91 + (i % 3) * 0.03, F + 0.20 + (i % 2) * 0.10], r: [0.5 - (i % 4) * 0.3, 0, 0.35 * (i % 3 - 1)], gloss: 0.8 });
    // marquee head
    b.add(cyl(0.42, 0.36, 0.22, 18, 0.03), 'neck', { c: INK, flat: true, p: [0, 3.72, 0] }); b.add(torus(0.42, 0.06, 6, 22), 'neck', { c: G1, c2: G2, p: [0, 3.75, 0], r: [PI / 2, 0, 0], gloss: 1 });
    const arch = new THREE.Shape(); arch.moveTo(-0.86, -0.42); arch.lineTo(0.86, -0.42); arch.lineTo(0.90, 0.18); arch.quadraticCurveTo(0.55, 0.42, 0, 0.44); arch.quadraticCurveTo(-0.55, 0.42, -0.90, 0.18); arch.lineTo(-0.86, -0.42);
    b.add(plate(arch, 0.84, 0.08, 8), 'head', { c: '#ff5236', c2: '#a51c14', p: [0, 4.30, 0], gloss: 0.4 }); b.add(plate(arch, 0.05, 0.01, 8), 'head', { c: '#fff3d0', c2: '#ffcf8a', p: [0, 4.31, 0.51], s: [0.86, 0.80, 1], glow: 0.45 });
    { const pts = arch.getSpacedPoints(26); pts.pop(); pts.forEach((p, i) => b.add(ball(0.062, 8, 6), 'head', { c: '#fff0a0', c2: '#ffc43d', p: [p.x * 0.965, 4.30 + p.y * 0.955, 0.515], glow: 1.1, dyn: 2 + (i % 4) / 4 + 0.001 })); }
    b.pair(ball(1, 18, 9), 'head', { c: '#5a2018', c2: INK, p: [0.36, 4.31, 0.535], s: [0.30, 0.27, 0.05] });
    eyes(b, { x: 0.35, y: 4.31, z: 0.545, r: 0.225, d: 0.42, irisR: 0.4, iris: '#e8261c', tilt: 0.05, asym: 0.92, glow: 0.8, seg: 18 }); b.pair(ball(1, 8, 5), 'pupils', { c: INK, flat: true, p: [0.32, 4.30, 0.68], s: [0.04, 0.055, 0.015] }); crosses(b, 'dead', { x: 0.36, y: 4.31, z: 0.62, r: 0.19, c: '#fff4da' });
    for (const s of SIDES) b.add(bbox(0.68, 0.20, 0.26, 0.07), 'brow' + s, { c: '#ffe58f', c2: G2, p: [0.38 * SX[s], 4.55, 0.60], r: [0, 0, 0.34 * SX[s]], gloss: 1 });
    // bulb crown
    for (let i = 0; i < 5; i++) { const k = i - 2, x = k * 0.36, y = 4.80 - k * k * 0.055; b.add(cyl(0.15, 0.085, 0.13, 12, 0.02), 'crown', { c: '#ffe58f', c2: G2, p: [x, y, 0.05], r: [0, 0, -k * 0.16], gloss: 1 }); b.add(blob(0.125, 0.15, 0.125, 0.9, 12, 8), 'crown', { c: '#fff3b0', c2: '#ff9a2a', p: [x + k * 0.03, y + 0.17 + (k ? 0 : 0.03), 0.05], glow: 1.1, dyn: 2 + i / 5 + 0.001 }); }
    // the arm
    b.add(cyl(0.44, 0.44, 0.30, 22, 0.05), 'torso', { c: '#ffe58f', c2: G2, p: [-1.40, 2.75, 0], r: [0, 0, PI / 2], gloss: 1 }); b.add(cyl(0.30, 0.30, 0.32, 18, 0.05), 'lever', { c: '#ff5236', c2: '#a51c14', p: [-1.58, 2.75, 0], r: [0, 0, PI / 2], gloss: 0.5 });
    b.add(tube([[-1.62, 2.75, 0], [-1.62, 3.05, 0], [-1.62, 3.35, 0], [-1.62, 3.62, 0], [-1.62, 3.9, 0], [-1.62, 4.25, 0]], [0.17, 0.15, 0.14, 0.135, 0.13, 0.13], 12), 'lever', { c: '#fff6dc', c2: '#b8803a', axis: 'x', gloss: 1, w: (t) => ['lever', 'lev2', smooth(t - 1.8)] }); b.add(torus(0.16, 0.05, 6, 14), 'lev2', { c: G1, p: [-1.62, 3.95, 0], r: [PI / 2, 0, 0], gloss: 1 });
    b.add(ball(0.46, 20, 14), 'lev2', { c: '#ff4a36', c2: '#8f0f14', p: [-1.62, 4.42, 0], gloss: 0.9, glow: 0.12 });
    // where the other arm is not: bolted plate
    b.add(cyl(0.30, 0.26, 0.10, 18, 0.03), 'torso', { c: '#ff5236', c2: '#a51c14', p: [1.30, 3.34, -0.1], r: [0, 0, -PI / 2], gloss: 0.4 });
  },
  muzzle: ['jaw', 0, 2.0, 1.35], stride: 2.4,
  init(st, model) {
    st.a = newSpring(); st.b = newSpring(); st.pos = new Float32Array(3); st.to = new Float32Array(3).fill(5); st.stop = new Float32Array(3); st.set = false; st.reels = [];
    reelAssets(); st.reelMat = K.makeMaterial(reelTex ? { map: reelTex } : {}); st.reelMat.name = 'reel';
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(reelGeo, st.reelMat); m.frustumCulled = false; m.scale.set(1.05, 1, 1); model.rig.get('torso').add(m); m.position.set((i - 1) * 0.63, WY - 1.5, 0.27); st.reels.push(m); st.pos[i] = 5; }
    model.materials.push(st.reelMat);
    model.setReels = (ids) => { st.set = !!ids; for (let i = 0; i < 3; i++) { const k = ids ? SYMBOL_IDS.indexOf(ids[i]) : -1; if (k >= 0) { st.to[i] = k; st.stop[i] = 1; } else if (!ids) st.stop[i] = 0; } };
  },
  reset(st) { st.a.fill(0); st.b.fill(0); st.pos.fill(5); st.to.fill(5); st.stop.fill(0); st.set = false; },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, ph = st.ph, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn, sd = s.data ? s.data.spin : 0, spinning = !!sd;
    const h = strike(A, 0.18, 0.55), up = max(smooth(W * 1.5), A > 0 && A < 0.06 ? 1 : 0), sl = spinning ? 0 : 1, imp = A > 0.18 && A < 0.45 ? sin((A - 0.18) / 0.27 * PI) : 0, sh = spinning ? 1 : 0;
    // reels
    for (let i = 0; i < 3; i++) {
      if (spinning && !(st.set && st.stop[i])) st.pos[i] = (st.pos[i] + dt * (13 + i * 1.7)) % 6;
      else { let d = (st.to[i] - st.pos[i]) % 6; if (d > 3) d -= 6; if (d < -3) d += 6; st.pos[i] = (st.pos[i] + d * (1 - Math.exp(-14 * dt)) + 6) % 6; if (abs(d) < 0.002 && !st.snap) st.pos[i] = st.to[i]; }
      if (st.snap && !spinning) st.pos[i] = st.to[i];
      st.reels[i].rotation.x = st.pos[i] * CELL + (D ? D * 9 * (i + 1) : 0);
    }
    const bob = -abs(sin(ph)) * 0.13 * m, crouch = up * 0.16 + h * 0.42 * sl + imp * 0.12, drop = inCubic(1 - clamp(sp * 1.6)), land = sp < 1 ? max(0, sin(clamp((sp - 0.62) / 0.38) * PI)) : 0, ty = bob - crouch - land * 0.4;
    r.P('base', 0, drop * 11, 0); r.P('pelvis', sin(ph) * 0.16 * m, ty, 0); r.R('pelvis', 0, sin(ph) * 0.10 * m, -sin(ph) * 0.09 * m);
    const rat = sh * 0.02; // money shot: whole cabinet rattles while the reels run
    r.P('torso', sin(t * 47) * rat, sin(t * 39) * rat, 0); r.R('torso', m * 0.05 - up * sl * 0.22 + h * sl * 0.42 - sh * 0.08 - st.hurt * 0.05 + land * 0.15, -sin(ph) * 0.13 * m - up * sl * 0.30 + h * sl * 0.42 + sin(t * 0.7) * 0.05 * (1 - m), sin(ph) * 0.07 * m); r.Q('torso', 1 + sin(t * 1.8) * 0.008 - imp * 0.06 - land * 0.10 + up * 0.03); r.setRate('torso', 18);
    r.R('neck', spring(st.a, up * 0.10 - h * 0.35 * sl - land * 0.3 + sin(ph * 2) * 0.03 * m, 90, 7, dt), sin(t * 0.6) * 0.20 * (1 - m) * (1 - up) + sin(ph) * 0.08 * m, sin(ph) * 0.06 * m + D * 0.5); r.P('neck', 0, sh * abs(sin(t * 14)) * 0.05 + D * 0.12, D * 0.3);
    r.S('crown', 1, 1 + st.a[1] * 0.08, 1);
    const gn = max(W, sh, h); r.R('jaw', 0, 0, 0); r.P('jaw', 0, -(0.03 + 0.03 * sin(t * 2.2)) * (1 - gn) - gn * (0.16 + 0.05 * sin(t * 30)) - D * 0.25, 0); r.setRate('jaw', 40);
    const lv = spring(st.b, 0.10 * sin(t * 1.1) + m * 0.16 * sin(ph * 2) - up * sl * 0.85 + h * sl * 2.25 + sh * 0.9 + st.hurt * 0.2, 260, 17, dt);
    r.R('lever', lv + D * 1.8, 0, 0.05); r.R('lev2', clamp(-st.b[1] * 0.045, -0.6, 0.6) - up * sl * 0.35 + h * sl * 0.35, 0, 0); r.setRate('lever', 60); r.setRate('lev2', 30); r.S('lev2', 1 + up * 0.10 * sl, 1 + up * 0.05 * sl - imp * 0.06, 1 + up * 0.10 * sl);
    if (D > 0.02) r.hide('eyes', 0); else { r.hide('dead', 0); r.S('eyes', 1 + W * 0.06, st.blink * (1 + W * 0.08), 1); } r.P('pupils', sin(t * 0.6 + 0.3) * 0.045 * (1 - up), sh ? -0.05 : 0, 0);
    for (const q of SIDES) { const d = SX[q]; r.P('brow' + q, 0, -W * 0.05 + st.hurt * 0.05 + D * 0.15 + sin(t * 14) * 0.02 * sh, 0); r.R('brow' + q, 0, 0, d * (W * 0.08 - D * 0.65)); }
    for (const q of SIDES) step(r, q, ph, 1.04, 0.42 * m, 0.34 * m, 0.52, 0.52, (q === 'R' ? 0.18 : -0.18) * max(up, h) * sl, 0.05 + D * 0.12, -ty);
    st.chase = (s.mode === 'windup' ? 2.2 : 0.8) + sh * 1.6 + D * 3;
    if (D) { const sk = 1 - ramp(D, 0.35, 0.45), f = bounceOut(ramp(D, 0.4, 0.82)); r.P('base', sin(D * 90) * 0.06 * sk, f * 0.75, -f * 0.2); r.R('base', -f * 1.45, 0, sin(D * 40) * 0.05 * sk); }
  },
};
