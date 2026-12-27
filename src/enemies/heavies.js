// Bouncer, Joker, Bandit
import { PAL } from '../config.js';
import * as K from './kit.js';
import { card, arm, step, SIDES, RED, INK, CREAM, TEAL, GOLD, PINK, GREEN } from './crowd.js';
const { FRONT, SHELL, bbox, ball, blob, onBlob, lathe, cyl, torus, tube, plate, rrect, disc, suit, cap, eyes, crosses, clamp, lerp, smooth, ramp, strike, outBack, outCubic, inCubic, bounceOut, spring, newSpring, SEVEN, scalePts, TAU } = K;
const { sin, cos, abs, max, min, PI, floor } = Math;
const SX = { L: 1, R: -1 };

// ================================================================== BOUNCER
const SUIT = '#17a37d', SUIT2 = '#0a4f45', HAM = '#ffb48a', HAM2 = '#c9593f';
export const bouncer = {
  detail: 0.64,
  build(b) {
    b.bone('pelvis', 'base', [0, 1.0, 0]); b.bone('chest', 'pelvis', [0, 1.35, 0]); b.bone('neck', 'chest', [0, 2.12, 0.04]); b.bone('head', 'neck', [0, 2.12, 0.04]); b.bone('shades', 'head', [0, 2.46, 0.24]); b.bone('jaw', 'head', [0, 2.28, 0.0]);
    b.bone('eyes', 'head', [0, 2.47, 0.25]); b.bone('pupils', 'eyes', [0, 2.47, 0.25]); b.bone('dead', 'head', [0, 2.47, 0.32]); b.bone('tie', 'chest', [0, 1.98, 0.42]);
    for (const s of SIDES) { const x = SX[s]; b.bone('th' + s, 'pelvis', [0.27 * x, 0.94, 0]); b.bone('sn' + s, 'th' + s, [0.27 * x, 0.53, 0]); b.bone('ft' + s, 'sn' + s, [0.27 * x, 0.13, 0]); b.bone('sh' + s, 'chest', [0.80 * x, 1.93, 0]); b.bone('el' + s, 'sh' + s, [0.88 * x, 1.43, 0]); b.bone('ha' + s, 'el' + s, [0.88 * x, 1.0, 0]); }
    b.bone('club', 'haR', [-0.88, 0.86, 0.05]); b.bone('rope', 'club', [-0.88, 0.86, 0.80]); b.bone('rope2', 'rope', [-0.88, 0.50, 0.80]);
    for (const s of SIDES) {
      const x = SX[s];
      b.limb('th' + s, 'sn' + s, [0.27 * x, 0.98, 0], [0.27 * x, 0.53, 0], [0.27 * x, 0.17, 0], [0.24, 0.19, 0.17], { c: SUIT, c2: SUIT2, seg: 9 });
      b.add(blob(0.19, 0.12, 0.30, 0.7, 12, 7), 'ft' + s, { c: '#5a2c22', c2: INK, p: [0.27 * x, 0.14, 0.09], gloss: 0.7 }); b.add(bbox(0.38, 0.05, 0.60, 0.02), 'ft' + s, { c: CREAM, p: [0.27 * x, 0.026, 0.09] });
      b.limb('sh' + s, 'el' + s, [0.80 * x, 1.93, 0], [0.88 * x, 1.43, 0], [0.88 * x, 1.08, 0], [0.27, 0.215, 0.19], { c: SUIT, c2: SUIT2, seg: 9 });
      b.add(cyl(0.195, 0.19, 0.09, 12, 0.02), 'el' + s, { c: '#fffaf0', c2: '#e8c39a', p: [0.88 * x, 1.045, 0], glow: 0.15 });
      b.add(blob(0.185, 0.17, 0.18, 0.7, 12, 8), 'ha' + s, { c: HAM, c2: HAM2, p: [0.88 * x, 0.86, 0.02] });
      for (let i = 0; i < 4; i++) b.add(blob(0.05, 0.075, 0.055, 0.8, 7, 5), 'ha' + s, { cull: [0, 0, 1, -0.3], c: HAM, c2: HAM2, p: [(0.88 + (i - 1.5) * 0.085) * x, 0.80, 0.165] });
      b.add(blob(0.055, 0.09, 0.06, 0.8, 7, 5), 'ha' + s, { c: HAM, c2: HAM2, p: [0.70 * x, 0.90, 0.12], r: [0, 0, 0.3 * x] });
    }
    // the wall
    b.add(blob(0.50, 0.32, 0.36, 0.7, 16, 8), 'pelvis', { c: SUIT, c2: SUIT2, p: [0, 1.08, 0] });
    b.add(lathe([[0, 1.02], [0.44, 1.03], [0.50, 1.10], [0.56, 1.35], [0.72, 1.70], [0.79, 1.95], [0.70, 2.10], [0.40, 2.19], [0, 2.22]], 22, 1.0, 0.56), 'chest', { c: '#1fb58b', c2: SUIT2 });
    b.pair(blob(0.285, 0.24, 0.29, 0.75, 12, 8), 'chest', { c: '#27c497', c2: SUIT, p: [0.78, 1.97, 0] });
    b.pair(blob(0.36, 0.20, 0.13, 0.75, 12, 8), 'chest', { cull: FRONT, c: '#1fb58b', c2: SUIT, p: [0.35, 1.86, 0.28] });
    // shirt, lapels, tie
    b.add(plate([[-0.21, 2.16], [0.21, 2.16], [0.03, 1.36], [-0.03, 1.36]], 0.16, 0.015), 'chest', { cull: SHELL, c: '#fffaf0', c2: '#f0cfa0', p: [0, 0.04, -0.045], r: [0.213, 0, 0], glow: 0.15 });
    b.pair(plate([[0.15, 2.12], [0.27, 2.08], [0.40, 1.88], [0.28, 1.84], [0.30, 1.76], [0.03, 1.28], [-0.01, 1.32], [0.17, 1.78]], 0.18, 0.02), 'chest', { cull: SHELL, c: '#3a4a3c', c2: INK, p: [0.01, 0.04, -0.03], r: [0.213, 0, 0], mirror: true, gloss: 0.5 });
    b.add(blob(0.075, 0.065, 0.05, 0.7, 8, 6), 'tie', { c: '#ff5f8f', c2: '#c22a5c', p: [0, 2.05, 0.475] });
    b.add(plate([[-0.045, 2.02], [0.045, 2.02], [0.11, 1.50], [0, 1.38], [-0.11, 1.50]], 0.05, 0.015), 'tie', { cull: SHELL, c: '#ff7fa5', c2: '#d92f66', p: [0, 0.04, 0.07], r: [0.213, 0, 0], glow: 0.1 });
    for (const y of [1.24]) b.add(ball(0.035, 8, 5), 'chest', { cull: FRONT, c: GOLD, p: [0.0, y, y < 1.3 ? 0.325 : 0.355], gloss: 0.9 });
    b.add(bbox(0.22, 0.13, 0.03, 0.012), 'chest', { cull: SHELL, c: '#fffaf0', p: [0.47, 1.82, 0.425], r: [-0.05, 0.35, 0], glow: 0.25 }); b.add(bbox(0.16, 0.035, 0.012, 0.004), 'chest', { cull: FRONT, c: RED, flat: true, p: [0.476, 1.825, 0.443], r: [-0.05, 0.35, 0] });
    // tiny furious head
    b.add(cyl(0.21, 0.19, 0.18, 14, 0.02), 'neck', { c: HAM, c2: HAM2, p: [0, 2.17, 0.02] }); b.add(torus(0.20, 0.045, 6, 16), 'chest', { c: '#fffaf0', p: [0, 2.17, 0.03], r: [PI / 2 + 0.1, 0, 0], glow: 0.15 });
    b.add(blob(0.225, 0.27, 0.235, 0.85, 16, 10), 'head', { c: '#ffc49b', c2: HAM2, p: [0, 2.45, 0.04] });
    b.add(blob(0.265, 0.13, 0.225, 0.7, 14, 8), 'jaw', { c: HAM, c2: HAM2, p: [0, 2.265, 0.075] });
    b.add(blob(0.10, 0.016, 0.03, 0.8, 8, 5), 'jaw', { cull: FRONT, c: '#6d1a1a', flat: true, p: [0, 2.315, 0.295] }); b.pair(bbox(0.035, 0.05, 0.025, 0.008, 0.6), 'jaw', { cull: SHELL, c: '#fff', p: [0.06, 2.335, 0.305], glow: 0.3 });
    b.pair(blob(0.045, 0.07, 0.05, 1, 8, 6), 'head', { c: HAM, c2: HAM2, p: [0.235, 2.42, 0.03] });
    b.add(blob(0.05, 0.05, 0.06, 0.9, 8, 6), 'head', { c: '#ff9b78', c2: HAM2, p: [0, 2.395, 0.28] });
    b.add(cap(0.25, 0.95, 14, 4), 'head', { c: '#6b3526', c2: INK, p: [0, 2.475, 0.025], r: [-0.2, 0, 0], s: [0.98, 1.08, 1.0] });
    eyes(b, { x: 0.09, y: 2.475, z: 0.20, r: 0.07, d: 0.7, irisR: 0.45, tilt: 0.1, glow: 0.8, seg: 10 });
    // wrap shades, sitting low so the glare gets over the top
    b.pair(plate([[0.01, 0.045], [0.20, 0.06], [0.215, 0.02], [0.17, -0.055], [0.06, -0.055], [0.01, 0.0]], 0.03, 0.012), 'shades', { cull: SHELL, c: '#54302f', c2: INK, p: [0, 2.44, 0.285], r: [0, 0.28, 0], mirror: true, gloss: 1 });
    b.pair(bbox(0.02, 0.03, 0.26, 0.008), 'shades', { c: INK, flat: true, p: [0.228, 2.47, 0.13] });
    b.pair(bbox(0.20, 0.062, 0.08, 0.022), 'head', { c: '#5a2c1e', c2: INK, p: [0.088, 2.555, 0.255], r: [0, 0.18, 0.34] });
    // earpiece with curly wire
    b.add(ball(0.04, 8, 6), 'head', { c: '#fff', p: [0.27, 2.43, 0.05], glow: 0.5 }); const w = []; for (let i = 0; i <= 16; i++) { const u = i / 16; w.push([0.285 + cos(i * 1.75) * 0.026 - u * 0.03, 2.40 - u * 0.24, 0.02 - u * 0.03 + sin(i * 1.75) * 0.026]); } b.add(tube(w, w.map(() => 0.009), 3, false), 'head', { c: '#fffaf0', flat: true, glow: 0.4 });
    crosses(b, 'dead', { x: 0.095, y: 2.45, z: 0.34, r: 0.075, c: '#fff' });
    // velvet-rope stanchion, held upside down: the base is the hammer
    const C = [-0.88, 0.86, 0.05], RZ = [PI / 2, 0, 0];
    b.add(tube([[C[0], C[1], -0.30], [C[0], C[1], 1.14]], [0.05, 0.05], 8, false), 'club', { c: '#ffd772', c2: '#b06a1e', gloss: 0.9 });
    b.add(lathe([[0, -0.16], [0.07, -0.16], [0.09, -0.12], [0.16, -0.05], [0.33, 0.02], [0.35, 0.06, 1], [0.35, 0.13, 1], [0.31, 0.16], [0, 0.16]], 20), 'club', { c: '#c9781a', c2: '#ffe08a', p: [C[0], C[1], 1.18], r: RZ, gloss: 0.9 });
    b.add(torus(0.352, 0.028, 6, 24), 'club', { c: '#d8321f', c2: '#8a1a14', p: [C[0], C[1], 1.275], gloss: 0.3 });
    b.add(ball(0.10, 12, 8), 'club', { c: '#ffe08a', c2: '#b06a1e', p: [C[0], C[1], -0.34], gloss: 0.9 }); b.add(torus(0.075, 0.022, 6, 14), 'club', { c: '#ffe08a', c2: '#b06a1e', p: [C[0], C[1], 0.80], gloss: 0.9 });
    b.add(tube([[C[0], 0.80, 0.80], [C[0] + 0.03, 0.65, 0.82], [C[0], 0.50, 0.80], [C[0] - 0.02, 0.36, 0.79], [C[0], 0.22, 0.80]], [0.05, 0.062, 0.064, 0.062, 0.05], 7, false), 'rope', { c: '#ff3d3d', c2: '#a01422', glow: 0.12, w: (t) => ['rope', 'rope2', smooth(t - 1.5)] });
    b.add(cyl(0.06, 0.06, 0.09, 10, 0.015), 'rope2', { c: GOLD, p: [C[0], 0.17, 0.80], gloss: 0.9 }); b.add(torus(0.05, 0.016, 5, 10), 'rope2', { c: GOLD, p: [C[0], 0.09, 0.80], gloss: 0.9 });
  },
  muzzle: ['club', -0.88, 0.86, 1.25], stride: 1.5,
  init(st) { st.a = newSpring(); st.b = newSpring(); st.c = newSpring(); }, reset(st) { st.a.fill(0); st.b.fill(0); st.c.fill(0); },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, ph = st.ph, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn, h = strike(A, 0.2, 0.6), br = sin(t * 1.9);
    const w1 = smooth(W * 1.6), up = max(w1, A > 0 && A < 0.08 ? 1 : 0), imp = A > 0.2 && A < 0.5 ? sin((A - 0.2) / 0.3 * PI) : 0;
    const bob = -abs(sin(ph)) * 0.09 * m, crouch = 0.08 * W + 0.26 * h + imp * 0.06, drop = inCubic(1 - clamp(sp * 1.5));
    const land = sp < 1 ? max(0, sin(clamp((sp - 0.6) / 0.4) * PI)) : 0, ty = bob - crouch - land * 0.22;
    r.P('base', 0, drop * 6, 0); r.P('pelvis', sin(ph) * 0.07 * m, ty, h * 0.12 - W * 0.08); r.R('pelvis', m * 0.05, sin(ph) * 0.14 * m, sin(ph) * -0.06 * m);
    r.R('chest', 0.06 + m * 0.08 - up * 0.34 + h * 0.75 + land * 0.35 - st.hurt * 0.18, -sin(ph) * 0.26 * m - up * 0.38 + h * 0.42 + sin(t * 0.8) * 0.05 * (1 - m), sin(ph) * 0.09 * m + up * 0.12 - h * 0.05); r.setRate('chest', 20);
    r.S('chest', 1 + br * 0.012, 1 + br * 0.014 - imp * 0.08 - land * 0.1 + up * 0.04, 1 + br * 0.025);
    // tiny head: sinks into the shoulders, cracks its neck when idle
    const crack = (1 - m) * (1 - W) * ramp(sin(t * 0.7), 0.6, 0.95) * (sin(t * 0.35) > 0 ? 1 : -1);
    r.P('neck', 0, -0.03 * up - imp * 0.05 + bob * -0.3, 0); r.R('neck', -m * 0.1 + up * 0.25 - h * 0.6 - land * 0.3 - D * 0.3, sin(ph) * 0.12 * m + up * 0.3 - h * 0.2, crack * 0.42 + D * 0.4);
    r.R('jaw', W * 0.12 + h * 0.3 + D * 0.3, 0, 0); r.P('jaw', sin(t * 5.5) * 0.008, -h * 0.03, 0); r.P('shades', 0, -0.012 - W * 0.022 + D * 0.0, 0); r.R('shades', W * 0.1, 0, D * 0.3);
    if (D > 0.02) r.hide('eyes', 0); else { r.hide('dead', 0); r.S('eyes', 1, st.blink, 1); } r.P('pupils', sin(t * 0.8) * 0.012 * (1 - m), -0.006, 0);
    r.R('tie', -spring(st.a, m * 0.12 * sin(ph * 2) + h * 0.7 - up * 0.2, 70, 6, dt), 0, spring(st.b, sin(ph) * 0.2 * m, 60, 5, dt));
    for (const q of SIDES) step(r, q, ph, 0.81, 0.30 * m, 0.20 * m, 0.41, 0.40, (q === 'L' ? 0.16 : -0.20) * max(up, h) + (q === 'L' ? 0.03 : -0.03), 0.10 + W * 0.07 + D * 0.12, -ty);
    const sw = sin(ph) * 0.42 * m, limp = ramp(D, 0.1, 0.4);
    // left: clenched, thrown forward for balance
    arm(r, 'L', -sw + 0.12 + up * 0.95 - h * 1.0 - limp * 0.2, 0.26 + br * 0.02 + up * 0.18 + h * 0.4 + limp * 1.0, 0, 0.42 + up * 0.35 + m * 0.2 - limp * 0.3);
    // right: club at the hip -> overhead -> ground
    const F = sw * 0.6 + 0.28 + up * 2.35 + h * 0.85 - limp * 0.3, B = 0.85 + up * 0.75 - h * 0.72 - limp * 0.6;
    arm(r, 'R', F, 0.26 + up * 0.12 - h * 0.1 + limp * 0.8, h * -0.35, B); r.setRate('shR', 28); r.setRate('elR', 26); r.setRate('haR', 24);
    const wr = 0.35 - up * 0.45 + h * 0.5; r.R('haR', wr, -0.35 * (1 - h) * (1 - up), 0); r.R('club', sin(t * 45) * 0.012 * W, 0, 0);
    const sum = -F - B + wr + 0.06 + m * 0.08 - up * 0.34 + h * 0.75; const rp = spring(st.c, -sum * (1 - D * 0.5), 60, 6, dt); r.R('rope', rp, 0, sin(t * 2.1) * 0.08 + sin(ph) * 0.2 * m); r.R('rope2', clamp(st.c[1] * -0.10, -0.9, 0.9), 0, sin(t * 2.1 - 0.7) * 0.12); r.setRate('rope', 60);
    if (D) { // timber
      const tee = sin(min(1, D / 0.3) * PI * 2) * 0.10 * (1 - ramp(D, 0.2, 0.35)), f = bounceOut(ramp(D, 0.24, 0.72)); r.R('base', -f * 1.5 + tee, 0, tee * 0.8); r.P('base', 0, f * 0.40, f * 0.3);
    }
  },
};

// ================================================================== JOKER
const HOT = '#ff5c93', HOT2 = '#b81f56', PLUM = '#4a1a35';
const stripes = (a, c) => (x, y, z, nx, ny, nz, t) => (t % 2 ? c : a);
export const joker = {
  detail: 0.80,
  build(b) {
    b.bone('pelvis', 'base', [0, 0.92, 0]); b.bone('chest', 'pelvis', [0, 0.98, 0]); b.bone('neck', 'chest', [0, 1.56, 0]); b.bone('head', 'neck', [0, 1.56, 0]); b.bone('eyes', 'head', [0, 1.83, 0.17]); b.bone('pupils', 'eyes', [0, 1.83, 0.17]); b.bone('dead', 'head', [0, 1.83, 0.24]); b.bone('jaw', 'head', [0, 1.70, 0.1]);
    for (const s of SIDES) { const x = SX[s]; b.bone('th' + s, 'pelvis', [0.15 * x, 0.90, 0]); b.bone('sn' + s, 'th' + s, [0.15 * x, 0.48, 0]); b.bone('ft' + s, 'sn' + s, [0.15 * x, 0.08, 0]); b.bone('sh' + s, 'chest', [0.31 * x, 1.45, 0]); b.bone('el' + s, 'sh' + s, [0.36 * x, 1.12, 0]); b.bone('ha' + s, 'el' + s, [0.36 * x, 0.80, 0]); b.bone('cd' + s, 'ha' + s, [0.36 * x, 0.68, 0.03]); b.bone('ho' + s, 'head', [0.10 * x, 1.96, -0.02]); b.bone('hp' + s, 'ho' + s, [0.34 * x, 2.10, -0.02]); }
    b.bone('hoB', 'head', [0, 2.0, -0.05]); b.bone('hpB', 'hoB', [0, 2.24, -0.13]);
    // playing-card body: harlequin front, card back behind
    const cy = 1.24;
    b.add(plate(rrect(0.56, 0.74, 0.09), 0.09, 0.022, 3), 'chest', { c: '#fffaf0', c2: '#ffd9b0', p: [0, cy, 0], glow: 0.12 });
    const dia = (x, y, w, h, c, z, ry = 0) => b.add(plate([[0, -h / 2], [w / 2, 0], [0, h / 2], [-w / 2, 0]], 0.014), 'chest', { cull: FRONT, c, c2: c === PLUM ? INK : HOT2, p: [x, y, z], r: [0, ry, 0], glow: c === PLUM ? 0 : 0.15 });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) dia((i - 1) * 0.165, cy + (j - 1.5) * 0.165, 0.155, 0.158, (i + j) % 2 ? PLUM : HOT, 0.072);
    b.add(plate(rrect(0.46, 0.63, 0.06), 0.014, 0, 2), 'chest', { cull: [0, 0, -1, -0.5], c: HOT, c2: HOT2, p: [0, cy, -0.072] }); b.add(plate(suit('diamond', 0.4), 0.014, 0, 2), 'chest', { c: '#fffaf0', p: [0, cy, -0.084] });
    b.add(blob(0.17, 0.09, 0.09, 0.7, 12, 6), 'pelvis', { c: PLUM, c2: INK, p: [0, 0.89, 0] });
    for (let i = 0; i < 10; i++) { const a = i * TAU / 10; b.add(bbox(0.125, 0.19, 0.035, 0.012, 0.75), 'chest', { cull: SHELL, c: i % 2 ? GOLD : '#fffaf0', c2: i % 2 ? '#e88a1e' : '#f0b98a', p: [sin(a) * 0.155, 1.555, cos(a) * 0.14], r: [-0.95, a, 0], order: 'YXZ', glow: 0.12 }); if (i % 2) b.add(ball(0.028, 5, 4), 'chest', { c: '#ffe08a', p: [sin(a) * 0.235, 1.50, cos(a) * 0.22], gloss: 0.9 }); }
    for (const s of SIDES) {
      const x = SX[s], L = s === 'L';
      b.limb('th' + s, 'sn' + s, [0.15 * x, 0.92, 0], [0.15 * x, 0.48, 0], [0.15 * x, 0.12, 0], [0.078, 0.06, 0.05], { fc: stripes(L ? HOT : PLUM, L ? '#fff3dc' : '#fff3dc', 6.2), c: HOT, seg: 8 });
      b.limb('sh' + s, 'el' + s, [0.31 * x, 1.45, 0], [0.36 * x, 1.12, 0], [0.36 * x, 0.86, 0], [0.066, 0.05, 0.05], { fc: stripes(L ? PLUM : HOT, '#fff3dc', 6.8), c: HOT, seg: 8 });
      b.add(blob(0.115, 0.085, 0.10, 0.8, 10, 6), 'chest', { c: L ? HOT : '#7a2f58', c2: L ? HOT2 : PLUM, p: [0.31 * x, 1.47, 0] });
      b.add(tube([[0.15 * x, 0.075, -0.09], [0.15 * x, 0.075, 0.05], [0.15 * x, 0.075, 0.19], [0.15 * x, 0.13, 0.29], [0.15 * x, 0.21, 0.29]], [0.06, 0.078, 0.062, 0.04, 0.022], 8), 'ft' + s, { c: L ? '#7a2f58' : HOT, c2: L ? PLUM : HOT2, gloss: 0.4 }); b.add(ball(0.038, 8, 6), 'ft' + s, { c: '#ffe08a', c2: '#c9781a', p: [0.15 * x, 0.245, 0.275], gloss: 0.9 });
      b.add(cyl(0.085, 0.06, 0.06, 10, 0.015), 'el' + s, { c: GOLD, c2: '#e88a1e', p: [0.36 * x, 0.86, 0] });
      b.add(blob(0.062, 0.07, 0.05, 0.8, 9, 6), 'ha' + s, { c: '#fffaf0', c2: '#e8b98f', p: [0.36 * x, 0.785, 0], glow: 0.15 }); for (let i = 0; i < 4; i++) b.add(tube([[(0.36 + (i - 1.5) * 0.028) * x, 0.745, 0.01], [(0.36 + (i - 1.5) * 0.034) * x, 0.665, 0.03]], [0.0165, 0.014], 4, 'tip'), 'ha' + s, { c: '#fffaf0', c2: '#e8b98f', glow: 0.15 });
      for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.42; card(b, 'cd' + s, { back: i === 2, p: [0.36 * x + sin(a) * 0.12, 0.70 - cos(a) * 0.12, 0.035 + i * 0.008], r: [0, PI, -a], w: 0.135, kind: ['spade', 'diamond', 'heart'][i], glow: 0.35, pip: 0.62 }); }
    }
    // head
    b.add(blob(0.195, 0.235, 0.18, 0.92, 18, 11), 'head', { c: '#fffdf6', c2: '#f3c69c', p: [0, 1.78, 0], glow: 0.16 });
    b.add(tube([[0, 1.62, 0.13], [0, 1.575, 0.18], [0, 1.575, 0.235]], [0.055, 0.035, 0.014], 7), 'jaw', { c: '#fffdf6', c2: '#f3c69c', glow: 0.16 });
    b.add(tube([[0, 1.79, 0.17], [0, 1.765, 0.24], [0, 1.735, 0.30]], [0.032, 0.034, 0.022], 7), 'head', { c: '#ff6a8f', c2: '#d92f5c', glow: 0.1 });
    // grin: wraps the face, wider than the head
    const arcs = (y0, y1, z, w, c, o) => { const u = [], l = []; for (let i = 0; i <= 12; i++) { const k = (i / 12 - 0.5) * 2, up = 0.105 * k * k; u.push([k * w, y0 + up]); l.push([k * w, y0 + up - y1 * (1 - k * k * k * k)]); } const g = plate([...l, ...u.reverse()], 0.02, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.21; p.setZ(i, p.getZ(i) + z - x * x * 0.115); } b.add(g, 'jaw', { cull: FRONT, c, flat: true, ...o }); };
    arcs(1.705, 0.115, 0.182, 0.200, '#5c0f1e', {}); arcs(1.698, 0.092, 0.192, 0.182, '#fffdf0', { glow: 0.6 }); 
    for (let i = -3; i <= 3; i++) { const k = i / 4; b.add(bbox(0.008, 0.094 * (1 - k ** 4), 0.012, 0.002), 'jaw', { cull: FRONT, c: '#5c0f1e', flat: true, p: [k * 0.182, 1.653 + 0.105 * k * k, 0.206 - (k * 0.182 / 0.21) ** 2 * 0.115] }); } { const g = []; for (let i = -4; i <= 4; i++) { const k = i / 4.5; g.push([k * 0.182, 1.652 + 0.105 * k * k, 0.206 - (k * 0.182 / 0.21) ** 2 * 0.115]); } b.add(tube(g, g.map(() => 0.005), 3, false), 'jaw', { c: '#5c0f1e', flat: true }); }
    b.pair(blob(0.04, 0.035, 0.025, 1, 8, 5), 'head', { cull: FRONT, c: '#ff8fb0', flat: true, p: [0.155, 1.765, 0.115], glow: 0.2 });
    b.add(plate([[0, -0.115], [0.05, 0], [0, 0.115], [-0.05, 0]], 0.012), 'head', { cull: FRONT, c: HOT, flat: true, p: [0.082, 1.83, 0.168], r: [0, 0.3, 0] }); b.add(plate([[0, -0.115], [0.05, 0], [0, 0.115], [-0.05, 0]], 0.012), 'head', { cull: FRONT, c: PLUM, flat: true, p: [-0.082, 1.83, 0.168], r: [0, -0.3, 0] });
    eyes(b, { x: 0.082, y: 1.835, z: 0.148, r: 0.066, d: 0.55, irisR: 0.36, white: '#fff36b', tilt: 0.28, asym: 0.78, glow: 0.9, seg: 12 });
    b.pair(tube([[0.03, 1.895, 0.175], [0.08, 1.94, 0.165], [0.145, 1.945, 0.115]], [0.010, 0.017, 0.006], 5), 'head', { c: INK, flat: true });
    crosses(b, 'dead', { x: 0.082, y: 1.835, z: 0.195, r: 0.06 });
    // three-horned cap with bells
    b.add(torus(0.185, 0.034, 6, 18), 'head', { c: GOLD, c2: '#e88a1e', p: [0, 1.93, -0.01], r: [PI / 2 - 0.15, 0, 0], s: [1, 0.95, 1], gloss: 0.3 });
    b.add(cap(0.195, 1.5, 14, 5), 'head', { fc: (x) => (x > 0 ? HOT : PLUM), p: [0, 1.93, -0.02], s: [1, 0.85, 0.95] });
    const horn = (pts, h, tip, c, c2) => { b.add(tube(pts, [0.125, 0.115, 0.088, 0.06, 0.03], 8, false), h, { c, c2, w: (t) => [h, tip, smooth(t - 1.2)] }); const e = pts[4]; b.add(ball(0.058, 8, 6), tip, { c: '#ffe08a', c2: '#c9781a', p: [e[0], e[1] - 0.045, e[2]], gloss: 0.9 }); b.add(bbox(0.07, 0.012, 0.03, 0.004), tip, { cull: SHELL, c: INK, flat: true, p: [e[0], e[1] - 0.07, e[2] + 0.045] }); };
    horn([[0.07, 1.99, -0.02], [0.20, 2.10, -0.02], [0.34, 2.12, -0.02], [0.46, 2.03, -0.01], [0.50, 1.88, 0]], 'hoL', 'hpL', HOT, HOT2); horn([[-0.07, 1.99, -0.02], [-0.20, 2.10, -0.02], [-0.34, 2.12, -0.02], [-0.46, 2.03, -0.01], [-0.50, 1.88, 0]], 'hoR', 'hpR', '#7a2f58', PLUM);
    horn([[0, 2.0, -0.04], [0, 2.14, -0.08], [0, 2.25, -0.16], [0, 2.26, -0.29], [0, 2.17, -0.38]], 'hoB', 'hpB', GOLD, '#e88a1e');
  },
  muzzle: ['cdR', -0.36, 0.6, 0.1], stride: 1.7,
  init(st) { for (const k of ['a', 'b', 'c', 'd']) st[k] = newSpring(); }, reset(st) { for (const k of ['a', 'b', 'c', 'd']) st[k].fill(0); },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, ph = st.ph, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn, h = strike(A, 0.14, 0.5), id = (1 - m) * (1 - W) * (1 - h), c1 = smooth(W * 1.5), up = max(c1, A > 0 && A < 0.06 ? 1 : 0);
    const hop = abs(sin(ph)) * 0.15 * m, sway = sin(t * 1.9);
    // spawn: dealt from the air edge-on, flips open
    const e = clamp(sp * 1.25), flip = (1 - outCubic(e)) * 14; r.P('base', 0, (1 - outBack(e, 1.2)) * 1.6, 0); r.R('base', 0, flip, 0); if (sp < 1) r.S('base', lerp(0.35, 1, outBack(sp, 3)), 1, 1);
    const ty = hop - 0.02 - up * 0.26 + h * 0.03 - 0.02 * sway * id;
    r.P('pelvis', sway * 0.06 * id, ty, 0); r.R('pelvis', 0, sin(ph) * 0.3 * m, -sway * 0.07 * id + sin(ph) * 0.06 * m);
    r.R('chest', m * 0.2 + up * 0.42 - h * 0.38 - st.hurt * 0.3 + D * -0.3, -sin(ph) * 0.45 * m + up * 0.9 - h * 0.85, sway * 0.17 * id - sin(ph) * 0.10 * m); r.setRate('chest', 22); r.Q('chest', 1 + sin(t * 3.8) * 0.01 - up * 0.08 + h * 0.10 + (hop - 0.08 * m) * 0.4);
    // head lolls right over, then snaps back
    const lol = id * smooth(sin(t * 0.9) * 2.2 - 0.6) * 0.95; r.setRate('neck', 14);
    r.R('neck', -m * 0.15 - up * 0.45 + h * 0.35 + D * 0.5, -up * 0.75 + h * 0.6 + sin(ph) * 0.15 * m, lol - sway * 0.1 * id + sin(ph) * 0.16 * m + st.hurt * 0.4 + D * 1.0);
    const laugh = (id * max(0, sin(t * 0.9 + 0.4)) + W) * sin(t * 22) * 0.012; r.P('jaw', 0, laugh - h * 0.012, 0); r.S('jaw', 1 + W * 0.08 + h * 0.12, 1 + W * 0.12 + h * 0.2 + laugh * 4, 1);
    const sX = spring(st.a, sin(ph * 2) * 0.35 * m + up * 0.3 - h * 0.7 + st.hurt * 0.5, 90, 5, dt), sZ = spring(st.b, lol * -0.8 + sway * 0.12, 90, 5, dt);
    r.R('hoL', sX * 0.25, 0, sX * 0.45 + sZ * 0.3 - D * 0.6); r.R('hpL', sX * 0.3, 0, sX * 0.9 + sZ * 0.6 - D * 0.8); r.R('hoR', sX * 0.25, 0, -sX * 0.45 + sZ * 0.3 + D * 0.6); r.R('hpR', sX * 0.3, 0, -sX * 0.9 + sZ * 0.6 + D * 0.8); r.R('hoB', sX * 0.5, 0, sZ * 0.4); r.R('hpB', sX * 0.8, 0, sZ * 0.6);
    if (D > 0.02) r.hide('eyes', 0); else { r.hide('dead', 0); r.S('eyes', 1 + W * 0.15, st.blink * (1 + W * 0.2), 1); } r.P('pupils', sin(t * 1.1) * 0.016 * id, 0, 0);
    for (const q of SIDES) step(r, q, ph, 0.82, 0.34 * m, 0.34 * m, 0.42, 0.40, (q === 'L' ? 0.14 : -0.14) * max(up, h) + (q === 'L' ? 0.05 : -0.03) * id, 0.07 + up * 0.22 + h * 0.10 + id * (q === 'L' ? 0.05 : 0.10), -ty);
    const jug = id * sin(t * 3.8), limp = ramp(D, 0, 0.3), sw = sin(ph) * 0.9 * m;
    // windup: arms crossed over the chest, attack: flung wide
    for (const q of SIDES) { const d = q === 'L' ? 1 : -1; arm(r, q, 0.35 - sw * d + jug * d * 0.18 + up * 0.85 + h * 1.0 - limp * 0.2, 0.42 - up * 0.80 + h * 0.75 + m * 0.35 + limp * 0.8, up * -0.7, 1.25 - jug * d * 0.25 + up * 0.8 - h * 1.2 + m * 0.35 - limp * 1.1); r.R('ha' + q, -0.2 - up * 0.3 + h * 0.1, 0, 0); r.S('cd' + q, 1 + W * 0.4, 1 + W * 0.4, 1); if (A > 0.12 && A < 0.8) r.hide('cd' + q, 0); r.R('cd' + q, -0.5 * (1 - W), 0, sin(t * 6 + d) * 0.06); r.setRate('sh' + q, 32); r.setRate('cd' + q, 40); }
    if (D) { // folded: flutters down like a dropped card
      const f = ramp(D, 0.05, 0.75), fl = (1 - f); r.R('base', -f * PI / 2 + sin(D * 16) * 0.35 * fl, 0, sin(D * 12) * 0.5 * fl); r.P('base', sin(D * 10) * 0.25 * fl, sin(min(1, D * 2.2) * PI) * 0.45 + f * 0.13, f * 0.6);
      r.R('thL', f * 0.08, 0, f * 0.35); r.R('thR', f * 0.12, 0, -f * 0.45); r.R('neck', f * -0.3, 0, 0);
    }
  },
};

// ================================================================== BANDIT
const G1 = '#ffd447', G2 = '#e08e1c';
export const bandit = {
  detail: 0.88,
  build(b) {
    b.bone('body', 'base', [0, 0.44, 0]); b.bone('head', 'body', [0, 0.97, 0]); b.bone('eyes', 'head', [0, 1.225, 0.25]); b.bone('pupils', 'eyes', [0, 1.225, 0.25]); b.bone('dead', 'head', [0, 1.225, 0.33]); b.bone('browL', 'head', [0.15, 1.34, 0.31]); b.bone('browR', 'head', [-0.15, 1.34, 0.31]); b.bone('knot', 'head', [0, 1.22, -0.27]);
    b.bone('lever', 'body', [-0.46, 0.72, 0]); b.bone('bag', 'body', [0.40, 1.02, -0.12]); b.bone('tray', 'body', [0, 0.56, 0.27]);
    for (const s of SIDES) { const x = SX[s]; b.bone('th' + s, 'base', [0.20 * x, 0.46, 0]); b.bone('sn' + s, 'th' + s, [0.20 * x, 0.27, 0]); b.bone('ft' + s, 'sn' + s, [0.20 * x, 0.08, 0]); b.limb('th' + s, 'sn' + s, [0.20 * x, 0.48, 0], [0.20 * x, 0.27, 0], [0.20 * x, 0.10, 0], [0.085, 0.07, 0.065], { c: '#fffaf0', c2: '#e2b184', seg: 8 });
      b.add(blob(0.115, 0.085, 0.19, 0.75, 12, 7), 'ft' + s, { c: '#ff4b32', c2: '#a81f18', p: [0.20 * x, 0.095, 0.06], gloss: 0.3 }); b.add(bbox(0.24, 0.05, 0.40, 0.02), 'ft' + s, { c: '#fffaf0', p: [0.20 * x, 0.026, 0.06], glow: 0.1 }); b.add(cyl(0.078, 0.075, 0.05, 10, 0.012), 'sn' + s, { c: '#ff4b32', p: [0.20 * x, 0.19, 0] }); }
    // cabinet
    b.add(bbox(0.82, 0.58, 0.52, 0.075, 0.96), 'body', { c: G1, c2: G2, p: [0, 0.70, 0], gloss: 0.8 }); b.add(bbox(0.90, 0.09, 0.60, 0.035), 'body', { c: '#ff4b32', c2: '#a81f18', p: [0, 0.455, 0], gloss: 0.4 }); b.add(bbox(0.86, 0.065, 0.57, 0.028), 'body', { c: '#ff4b32', c2: '#a81f18', p: [0, 0.965, 0], gloss: 0.4 });
    b.add(bbox(0.66, 0.28, 0.06, 0.028), 'body', { cull: SHELL, c: '#7a2a16', c2: INK, p: [0, 0.80, 0.255] });
    for (let i = -1; i <= 1; i++) { b.add(blob(0.092, 0.115, 0.05, 0.45, 10, 8), 'body', { cull: FRONT, c: '#fffdf6', c2: '#f0c898', p: [i * 0.205, 0.80, 0.27], glow: 0.35 }); b.add(plate(scalePts(SEVEN, 0.12, 0.15), 0.02), 'body', { cull: SHELL, c: '#e8261c', flat: true, p: [i * 0.205, 0.80, 0.325], glow: 0.5 }); }
    b.add(bbox(0.46, 0.07, 0.17, 0.028), 'tray', { c: '#ffe58f', c2: G2, p: [0, 0.545, 0.33], gloss: 0.9 }); for (let i = 0; i < 5; i++) b.add(cyl(0.055, 0.055, 0.022, 8, 0.004), 'tray', { c: ['#fff0a8', TEAL, '#fff0a8', PINK, '#fff0a8'][i], p: [(i - 2) * 0.08, 0.59 + (i % 2) * 0.015, 0.345], r: [0.4 - i * 0.2, 0, 0.3 * (i - 2) * 0.5], gloss: 0.5 });
    // head: arched topper with a bandit mask
    const arch = new K.THREE.Shape(); arch.moveTo(-0.33, 0); arch.lineTo(0.33, 0); arch.lineTo(0.33, 0.20); arch.absarc(0, 0.20, 0.33, 0, PI, false); arch.lineTo(-0.33, 0);
    b.add(plate(arch, 0.40, 0.045, 8), 'head', { c: '#ffdf5e', c2: G2, p: [0, 1.02, 0], s: [1, 0.86, 1], gloss: 0.8 });
    b.add(plate([[-0.385, 0.04], [-0.36, 0.105], [-0.15, 0.115], [0, 0.075], [0.15, 0.115], [0.36, 0.105], [0.385, 0.04], [0.36, -0.07], [0.15, -0.12], [0, -0.055], [-0.15, -0.12], [-0.36, -0.07]], 0.06, 0.012), 'head', { c: '#43201b', c2: INK, p: [0, 1.225, 0.235] });
    b.add(bbox(0.80, 0.12, 0.46, 0.03), 'head', { c: '#43201b', c2: INK, p: [0, 1.225, 0] }); b.pair(plate([[0, 0], [0.10, 0.07], [0.34, 0.12], [0.30, 0.02], [0.36, -0.08], [0.08, -0.06]], 0.025, 0.008), 'knot', { c: '#5a2c25', c2: INK, p: [0.02, 1.22, -0.28], r: [0, 0.6, 0.15], mirror: true });
    eyes(b, { x: 0.145, y: 1.225, z: 0.265, r: 0.118, d: 0.55, irisR: 0.4, tilt: 0.12, asym: 0.94, glow: 0.7 });
    for (const s of SIDES) b.add(bbox(0.25, 0.065, 0.09, 0.024), 'brow' + s, { c: '#ff4b32', c2: '#a81f18', p: [0.15 * SX[s], 1.355, 0.31], r: [0, 0, 0.22 * SX[s]], gloss: 0.3 });
    crosses(b, 'dead', { x: 0.145, y: 1.225, z: 0.30, r: 0.10, c: '#fffaf0' });
    { const g = []; for (let i = 0; i <= 8; i++) { const k = i / 4 - 1; g.push([k * 0.15 + 0.03, 1.045 + 0.05 * k * k + k * 0.02, 0.25]); } b.add(tube(g, g.map((_, i) => 0.034 - abs(i - 4) * 0.005), 6), 'head', { cull: FRONT, c: '#5a1218', flat: true }); for (let i = -1; i <= 1; i++) b.add(bbox(0.062, 0.04, 0.02, 0.008), 'head', { cull: SHELL, c: i === 1 ? '#ffe08a' : '#fffaf0', flat: true, p: [0.03 + i * 0.068, 1.062 + i * 0.012, 0.275], glow: 0.5 }); }
    b.add(cyl(0.085, 0.075, 0.05, 12, 0.012), 'head', { c: '#ffe58f', c2: G2, p: [0, 1.525, 0], gloss: 0.9 }); b.add(blob(0.065, 0.085, 0.065, 0.8, 10, 7), 'head', { c: '#ff5a3a', c2: '#ff2a1c', p: [0, 1.585, 0], glow: 0.9, dyn: 1 });
    // lever arm
    b.add(cyl(0.10, 0.10, 0.10, 14, 0.02), 'body', { c: '#ffe58f', c2: G2, p: [-0.455, 0.72, 0], r: [0, 0, PI / 2], gloss: 0.9 }); b.add(tube([[-0.50, 0.72, 0], [-0.56, 0.86, 0], [-0.565, 1.16, 0]], [0.04, 0.034, 0.03], 8), 'lever', { c: '#fff2c9', c2: '#c9954a', gloss: 0.9 }); b.add(ball(0.10, 12, 8), 'lever', { c: '#ff4030', c2: '#a51414', p: [-0.565, 1.23, 0], gloss: 0.8, glow: 0.15 });
    // arm holding the swag
    b.add(tube([[0.40, 0.84, 0.04], [0.55, 0.74, 0.12], [0.57, 0.80, 0.22], [0.47, 0.98, 0.18]], [0.055, 0.058, 0.055, 0.045], 8), 'body', { c: '#fffaf0', c2: '#e2b184' }); b.add(blob(0.085, 0.08, 0.085, 0.8, 10, 7), 'body', { c: '#fffaf0', c2: '#e2b184', p: [0.45, 1.03, 0.15], glow: 0.15 });
    b.add(tube([[0.45, 1.03, 0.19], [0.43, 1.11, 0.02], [0.44, 1.12, -0.18], [0.46, 1.06, -0.32]], [0.055, 0.05, 0.06, 0.12], 8), 'bag', { c: '#fff3dc', c2: '#d9a878' }); b.add(torus(0.075, 0.024, 5, 12), 'bag', { c: '#e8402e', p: [0.437, 1.135, -0.10], r: [0.1, 0, 0] });
    b.add(lathe([[0, 0.48], [0.18, 0.50], [0.31, 0.62], [0.345, 0.78], [0.29, 0.94], [0.16, 1.05], [0.06, 1.09]], 16), 'bag', { c: '#fff6e4', c2: '#d9a878', p: [0.46, 0.08, -0.46], s: [1.08, 1.04, 1] });
    for (const [ry, x, z] of [[PI / 2, 0.838, -0.46], [PI, 0.46, -0.815]]) { const g = []; for (let i = 0; i <= 8; i++) { const a = i / 8; const y = 0.085 * cos(a * PI); g.push([(a < 0.5 ? 1 : -1) * -0.065 * sin(a * TAU * 1) * (a < 0.5 ? 1 : -1) + (i === 0 ? 0.05 : i === 8 ? -0.05 : 0), y, 0]); } b.add(tube(g, g.map(() => 0.022), 4, false), 'bag', { c: '#1f9c5e', flat: true, p: [x, 0.89, z], r: [0, ry, 0] }); b.add(bbox(0.026, 0.27, 0.03, 0.006), 'bag', { cull: SHELL, c: '#1f9c5e', flat: true, p: [x, 0.89, z], r: [0, ry, 0] }); }
  },
  muzzle: ['tray', 0, 0.58, 0.45], stride: 1.75,
  init(st) { for (const k of ['a', 'b', 'c']) st[k] = newSpring(); }, reset(st) { for (const k of ['a', 'b', 'c']) st[k].fill(0); },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, ph = st.ph, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn, h = strike(A, 0.2, 0.5), id = 1 - m, bob = abs(sin(ph)) * m, gig = id * max(0, sin(t * 1.3)) * sin(t * 26) * 0.5;
    const pop = sp < 1 ? sin(clamp(sp * 1.3) * PI) * 0.8 : 0; r.P('base', 0, pop - (sp < 0.35 ? (0.35 - sp) * 5 : 0), 0); r.R('base', 0, (1 - outCubic(sp)) * 9, 0);
    r.P('body', 0, bob * 0.09 - 0.02 + gig * 0.015 - W * 0.12 + h * 0.10, 0); r.R('body', m * 0.30 - W * 0.2 + h * 0.3 - st.hurt * 0.3, sin(ph) * 0.20 * m, sin(ph) * 0.09 * m + sin(t * 2.1) * 0.05 * id); r.Q('body', 1 + (bob - 0.5 * m) * 0.13 + gig * 0.02 - W * 0.12 + h * 0.12 + sin(t * 4) * 0.012 * id);
    // keeps checking over its shoulder
    const look = smooth(sin(t * 1.15) * 3 - 1.7) * (1 - W) * (1 - D); r.R('head', -m * 0.28 + gig * 0.05 + h * -0.2, look * (0.55 + m * 0.6) + sin(t * 0.8) * 0.15 * id, sin(ph) * -0.08 * m + look * 0.12); r.P('head', 0, (0.03 + 0.04 * sin(ph * 2 - 0.8)) * m + D * 0.0, 0);
    const lv = spring(st.a, m * 0.55 * sin(ph * 2) - m * 0.35 - W * 0.7 + h * 1.5 + st.hurt * 0.8, 150, 6, dt); r.R('lever', lv, 0, 0.16 + 0.04 * sin(t * 3)); if (D) r.R('lever', D * 16, 0, 0); r.setRate('lever', 60);
    r.R('bag', spring(st.b, bob * 0.45 - m * 0.55 + W * 0.2 - h * 0.5, 80, 6, dt), 0, spring(st.c, sin(ph) * 0.3 * m, 80, 6, dt)); r.Q('bag', 1 + st.b[1] * 0.02);
    r.R('knot', -m * 0.2, sin(t * 17) * 0.18 * m, sin(t * 15) * 0.15 * m); r.P('tray', 0, sin(ph * 2) * 0.012 * m + gig * 0.01, 0);
    if (D > 0.02) r.hide('eyes', 0); else { r.hide('dead', 0); r.S('eyes', 1 + st.hurt * 0.2, st.blink, 1); } r.P('pupils', clamp(sin(t * 1.15 + 0.35) * 3, -1, 1) * 0.036, 0, 0);
    for (const q of SIDES) { const d = SX[q]; r.P('brow' + q, 0, 0.008 + gig * 0.02 + st.hurt * 0.05 + sin(ph * 2) * 0.01 * m, 0); r.R('brow' + q, 0, 0, (q === 'L' ? -0.35 * look : 0.1 * look) - d * (st.hurt * 0.5 + D * 0.6)); }
    for (const q of SIDES) step(r, q, ph, 0.375, 0.27 * m, 0.17 * m, 0.19, 0.19, 0, 0.07 + D * 0.7, 0.02 + W * 0.06 - bob * 0.05 + (q === 'R' ? 0 : 0) - (q === 'R' ? id * max(0, sin(t * 9)) * 0.0 : 0));
    r.R('ftR', id * (1 - D) * -max(0, sin(t * 11)) * 0.35, 0, 0); r.P('thL', 0, bob * 0.05 - W * 0.06, 0); r.P('thR', 0, bob * 0.05 - W * 0.06, 0);
    if (D) { const f = bounceOut(ramp(D, 0.18, 0.7)), j = sin(min(1, D * 2) * PI) * 0.5; r.P('base', 0, j + f * 0.30, 0); r.R('base', f * 1.45, 0, sin(D * 20) * 0.12 * (1 - D)); r.R('head', -f * 0.5, 0, f * 0.4); }
    st.charge = 0.7 + 0.5 * (sin(t * 12) > 0 ? 1 : 0);
  },
};
