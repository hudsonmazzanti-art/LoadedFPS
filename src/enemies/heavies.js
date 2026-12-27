// Bouncer, Joker, Bandit
import { PAL } from '../config.js';
import * as K from './kit.js';
import { card, arm, step, SIDES, RED, INK, BLACK, CREAM, TEAL, GOLD, PINK, GREEN } from './crowd.js';
const { FRONT, SHELL, bbox, ball, blob, onBlob, lathe, cyl, torus, tube, plate, rrect, disc, suit, cap, eyes, crosses, grin, glove, shoe, clamp, lerp, smooth, ramp, strike, outBack, outCubic, inCubic, bounceOut, spring, newSpring, SEVEN, scalePts, TAU } = K;
const { sin, cos, abs, max, min, PI, floor } = Math;
const SX = { L: 1, R: -1 };

// ================================================================== BOUNCER
const SUIT = '#2a9a70', SUIT2 = '#1b6b50', HAM = '#ffc49b', HAM2 = '#e8966e';
export const bouncer = {
  detail: 0.64,
  build(b) {
    b.bone('pelvis', 'base', [0, 1.0, 0]); b.bone('chest', 'pelvis', [0, 1.35, 0]); b.bone('neck', 'chest', [0, 2.12, 0.04]); b.bone('head', 'neck', [0, 2.12, 0.04]); b.bone('jaw', 'head', [0, 2.28, 0.0]);
    b.bone('eyes', 'head', [0, 2.51, 0.25]); b.bone('pupils', 'eyes', [0, 2.51, 0.25]); b.bone('dead', 'head', [0, 2.51, 0.32]); b.bone('tie', 'chest', [0, 1.98, 0.42]);
    for (const s of SIDES) {
      const x = SX[s]; b.hose('th' + s, 'pelvis', 'ft' + s, [0.27 * x, 0.96, 0], 0.74, 0.125, 0.105, { c: SUIT2, seg: 8 }); shoe(b, 'ft' + s, [0.28 * x, 0, 0.02], 0.21);
      b.hose('sh' + s, 'chest', 'ha' + s, [0.80 * x, 1.90, 0], 0.98, 0.135, 0.115, { c: SUIT, seg: 8 }); glove(b, 'ha' + s, [0.80 * x, 0.92, 0], 0.34, x, { pose: 'fist' });
    }
    b.bone('club', 'haR', [-0.80, 0.72, 0.07]); b.bone('rope', 'club', [-0.80, 0.72, 0.80]); b.bone('rope2', 'rope', [-0.80, 0.36, 0.80]);
    b.add(blob(0.50, 0.28, 0.36, 0.7, 14, 7), 'pelvis', { c: SUIT2, p: [0, 1.08, 0] });
    b.add(lathe([[0, 1.06], [0.46, 1.07], [0.56, 1.35], [0.72, 1.70], [0.79, 1.95], [0.70, 2.10], [0.40, 2.19], [0, 2.22]], 18, 1.0, 0.56), 'chest', { c: SUIT });
    b.pair(blob(0.25, 0.23, 0.27, 0.8, 12, 7), 'chest', { c: SUIT, p: [0.76, 1.97, 0] });
    b.add(plate([[-0.22, 2.16], [0.22, 2.16], [0.03, 1.32], [-0.03, 1.32]], 0.16, 0.015), 'chest', { cull: SHELL, c: '#fffaf0', p: [0, 0.04, -0.045], r: [0.213, 0, 0], glow: 0.2 });
    b.pair(plate([[0.15, 2.12], [0.30, 2.08], [0.44, 1.88], [0.30, 1.84], [0.32, 1.74], [0.03, 1.24], [-0.01, 1.28], [0.17, 1.78]], 0.18, 0.02), 'chest', { cull: SHELL, c: BLACK, p: [0.01, 0.04, -0.03], r: [0.213, 0, 0], mirror: true });
    b.add(blob(0.085, 0.075, 0.05, 0.7, 8, 6), 'tie', { c: RED, p: [0, 2.05, 0.475] }); b.add(plate([[-0.05, 2.02], [0.05, 2.02], [0.13, 1.50], [0, 1.38], [-0.13, 1.50]], 0.05, 0.015), 'tie', { cull: SHELL, c: RED, p: [0, 0.04, 0.07], r: [0.213, 0, 0] });
    for (const y of [1.20]) b.add(ball(0.045, 8, 5), 'chest', { cull: FRONT, c: GOLD, p: [0, y, 0.325] });
    // tiny furious head
    b.add(cyl(0.20, 0.18, 0.18, 12, 0.02), 'neck', { c: HAM, p: [0, 2.17, 0.02] }); b.add(torus(0.22, 0.05, 5, 12), 'chest', { c: '#fffaf0', p: [0, 2.16, 0.03], r: [PI / 2 + 0.1, 0, 0], glow: 0.2 });
    b.add(blob(0.235, 0.25, 0.225, 0.85, 14, 9), 'head', { c: HAM, p: [0, 2.48, 0.04] }); b.add(blob(0.285, 0.155, 0.235, 0.72, 14, 8), 'jaw', { c: HAM2, p: [0, 2.275, 0.075] });
    grin(b, 'jaw', { y: 2.315, z: 0.322, w: 0.17, h: 0.085, up: -0.12, wrap: 1.5, teeth: 6 }); b.pair(ball(1, 8, 6), 'head', { c: HAM, p: [0.24, 2.44, 0.03], s: [0.05, 0.075, 0.05] });
    b.add(ball(1, 9, 6), 'head', { c: '#ee8a66', p: [0, 2.415, 0.295], s: [0.06, 0.05, 0.06] }); b.add(cap(0.25, 0.95, 12, 4), 'head', { c: BLACK, p: [0, 2.50, 0.02], r: [-0.25, 0, 0], s: [1, 1.0, 1] });
    eyes(b, { x: 0.085, y: 2.515, z: 0.225, r: 0.078, ry: 1.3, d: 0.55, tilt: 0.15, rim: 0.010, seg: 12 }); b.pair(bbox(0.22, 0.07, 0.09, 0.025), 'head', { c: BLACK, p: [0.095, 2.625, 0.27], r: [0, 0.18, 0.36] }); crosses(b, 'dead', { x: 0.085, y: 2.515, z: 0.285, r: 0.07 });
    b.add(ball(0.05, 8, 6), 'head', { c: '#fff', p: [0.285, 2.44, 0.06], glow: 0.5 }); { const w = []; for (let i = 0; i <= 9; i++) { const u = i / 9; w.push([0.30 + cos(i * 1.6) * 0.03 - u * 0.03, 2.40 - u * 0.24, 0.03 + sin(i * 1.6) * 0.03]); } b.add(tube(w, w.map(() => 0.012), 3, false), 'head', { c: BLACK }); }
    // velvet-rope stanchion, held upside down: the base is the hammer
    const C = [-0.80, 0.72, 0.07], RZ = [PI / 2, 0, 0];
    b.add(tube([[C[0], C[1], -0.32], [C[0], C[1], 1.14]], [0.055, 0.055], 8, false), 'club', { c: GOLD }); b.add(lathe([[0, -0.16], [0.07, -0.16], [0.16, -0.05], [0.34, 0.03], [0.36, 0.07, 1], [0.36, 0.14, 1], [0, 0.16]], 18), 'club', { c: GOLD, p: [C[0], C[1], 1.18], r: RZ, gloss: 0.5 });
    b.add(torus(0.362, 0.034, 5, 18), 'club', { c: BLACK, p: [C[0], C[1], 1.275] }); b.add(ball(0.10, 10, 7), 'club', { c: GOLD, p: [C[0], C[1], -0.34], gloss: 0.6 });
    b.add(tube([0.70, 0.56, 0.42, 0.28, 0.14].map((y) => [C[0], y, 0.80]), [0.055, 0.066, 0.068, 0.066, 0.055], 7, false), 'rope', { c: RED, w: (t) => ['rope', 'rope2', smooth(t / 3 - 0.2)] }); b.add(cyl(0.07, 0.07, 0.11, 8, 0.015), 'rope2', { c: GOLD, p: [C[0], 0.09, 0.80] });
  },
  muzzle: ['club', -0.80, 0.72, 1.25], beats: 0.5, dip: 0.09,
  init(st) { st.a = newSpring(); st.b = newSpring(); st.c = newSpring(); }, reset(st) { st.a.fill(0); st.b.fill(0); st.c.fill(0); },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, ph = st.ph, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn, h = strike(A, 0.2, 0.6), br = sin(t * 1.9);
    const w1 = smooth(W * 1.6), up = max(w1, A > 0 && A < 0.08 ? 1 : 0), imp = A > 0.2 && A < 0.5 ? sin((A - 0.2) / 0.3 * PI) : 0;
    const bob = -abs(sin(ph)) * 0.09 * m, crouch = 0.08 * W + 0.26 * h + imp * 0.06, drop = inCubic(1 - clamp(sp * 1.5));
    const land = sp < 1 ? max(0, sin(clamp((sp - 0.6) / 0.4) * PI)) : 0, ty = bob - crouch - land * 0.22;
    r.P('base', 0, drop * 6, 0); r.P('pelvis', 0, -r.sink, 0); r.P('pelvis', sin(ph) * 0.07 * m, ty, h * 0.12 - W * 0.08); r.R('pelvis', m * 0.05, sin(ph) * 0.14 * m, sin(ph) * -0.06 * m);
    r.R('chest', 0.06 + m * 0.08 - up * 0.34 + h * 0.75 + land * 0.35 - st.hurt * 0.18, -sin(ph) * 0.26 * m - up * 0.38 + h * 0.42 + sin(t * 0.8) * 0.05 * (1 - m), sin(ph) * 0.09 * m + up * 0.12 - h * 0.05); r.setRate('chest', 20);
    r.S('chest', 1 + br * 0.012, 1 + br * 0.014 - imp * 0.08 - land * 0.1 + up * 0.04, 1 + br * 0.025);
    // tiny head: sinks into the shoulders, cracks its neck when idle
    const crack = (1 - m) * (1 - W) * ramp(sin(t * 0.7), 0.6, 0.95) * (sin(t * 0.35) > 0 ? 1 : -1);
    r.P('neck', 0, -0.03 * up - imp * 0.05 + bob * -0.3, 0); r.R('neck', -m * 0.1 + up * 0.25 - h * 0.6 - land * 0.3 - D * 0.3, sin(ph) * 0.12 * m + up * 0.3 - h * 0.2, crack * 0.42 + D * 0.4);
    r.R('jaw', W * 0.12 + h * 0.3 + D * 0.3, 0, 0); r.P('jaw', sin(t * 5.5) * 0.008, -h * 0.03, 0); 
    if (D > 0.02) r.hide('pupils', 0); else { r.hide('dead', 0); r.S('eyes', 1, st.blink, 1); } r.P('pupils', sin(t * 0.8) * 0.012 * (1 - m), -0.006, 0);
    r.R('tie', -spring(st.a, m * 0.12 * sin(ph * 2) + h * 0.7 - up * 0.2, 70, 6, dt), 0, spring(st.b, sin(ph) * 0.2 * m, 60, 5, dt));
    for (const q of SIDES) step(r, q, ph, 0.74, 0.34 * m, 0.26 * m, (q === 'L' ? 0.16 : -0.20) * max(up, h) + (q === 'L' ? 0.03 : -0.03), 0.10 + W * 0.07 + D * 0.12, -ty);
    const sw = sin(ph) * 0.42 * m, limp = ramp(D, 0.1, 0.4);
    // left: clenched, thrown forward for balance
    arm(r, 'L', -sw + 0.12 + up * 0.95 - h * 1.0 - limp * 0.2, 0.26 + br * 0.02 + up * 0.18 + h * 0.4 + limp * 1.0, 0, 0.42 + up * 0.35 + m * 0.2 - limp * 0.3);
    // right: club at the hip -> overhead -> ground
    const F = sw * 0.6 + 0.28 + up * 2.35 + h * 0.85 - limp * 0.3, B = 0.85 + up * 0.75 - h * 0.72 - limp * 0.6;
    arm(r, 'R', F, 0.26 + up * 0.12 - h * 0.1 + limp * 0.8, h * -0.35, B);
    const wr = 0.35 - up * 0.45 + h * 0.5; r.R('haR', wr, -0.35 * (1 - h) * (1 - up), 0); r.R('club', sin(t * 45) * 0.012 * W, 0, 0);
    const sum = -F - B + wr + 0.06 + m * 0.08 - up * 0.34 + h * 0.75; const rp = spring(st.c, -sum * (1 - D * 0.5), 60, 6, dt); r.R('rope', rp, 0, sin(t * 2.1) * 0.08 + sin(ph) * 0.2 * m); r.R('rope2', clamp(st.c[1] * -0.10, -0.9, 0.9), 0, sin(t * 2.1 - 0.7) * 0.12); r.setRate('rope', 60);
    if (D) { // timber
      const tee = sin(min(1, D / 0.3) * PI * 2) * 0.10 * (1 - ramp(D, 0.2, 0.35)), f = bounceOut(ramp(D, 0.24, 0.72)); r.R('base', -f * 1.5 + tee, outCubic(D / 0.45) * TAU * 2, tee * 0.8); r.S('base', 1, 1 + f * 0.05, 1 - f * 0.35); r.P('base', 0, f * 0.40, f * 0.3);
    }
  },
};

// ================================================================== JOKER
const HOT = '#ec5f86';
export const joker = {
  detail: 0.80,
  build(b) {
    b.bone('pelvis', 'base', [0, 0.92, 0]); b.bone('chest', 'pelvis', [0, 0.98, 0]); b.bone('neck', 'chest', [0, 1.56, 0]); b.bone('head', 'neck', [0, 1.56, 0]); b.bone('eyes', 'head', [0, 1.85, 0.17]); b.bone('pupils', 'eyes', [0, 1.85, 0.17]); b.bone('dead', 'head', [0, 1.85, 0.24]); b.bone('jaw', 'head', [0, 1.70, 0.1]);
    for (const s of SIDES) { const x = SX[s]; b.bone('ho' + s, 'head', [0.10 * x, 1.96, -0.02]); b.bone('hp' + s, 'ho' + s, [0.34 * x, 2.10, -0.02]); }
    b.bone('hoB', 'head', [0, 2.0, -0.05]); b.bone('hpB', 'hoB', [0, 2.24, -0.13]);
    const cy = 1.24;
    b.add(plate(rrect(0.56, 0.74, 0.09), 0.09, 0.022, 3), 'chest', { c: '#fffaf0', p: [0, cy, 0], glow: 0.1 });
    const dia = (x, y, w, h, c, z) => b.add(plate([[0, -h / 2], [w / 2, 0], [0, h / 2], [-w / 2, 0]], 0.02), 'chest', { cull: FRONT, c, p: [x, y, z] });
    for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) dia((i - 0.5) * 0.245, cy + (j - 1) * 0.225, 0.235, 0.218, (i + j) % 2 ? BLACK : HOT, 0.068);
    b.add(plate(rrect(0.46, 0.63, 0.06), 0.014, 0, 2), 'chest', { cull: [0, 0, -1, -0.5], c: HOT, p: [0, cy, -0.072] }); b.add(plate(suit('diamond', 0.4), 0.014, 0, 2), 'chest', { cull: [0, 0, -1, 0.05], c: '#fffaf0', p: [0, cy, -0.084] });
    b.add(blob(0.17, 0.09, 0.09, 0.7, 10, 6), 'pelvis', { c: BLACK, p: [0, 0.89, 0] });
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + TAU / 16; b.add(bbox(0.15, 0.20, 0.035, 0.012, 0.75), 'chest', { cull: SHELL, c: i % 2 ? GOLD : '#fffaf0', p: [sin(a) * 0.155, 1.555, cos(a) * 0.14], r: [-0.95, a, 0], order: 'YXZ' }); }
    for (const s of SIDES) {
      const x = SX[s], L = s === 'L', band = (a) => (px, py, pz, nx, ny, nz, t) => (floor(t / 2) % 2 ? '#fff3dc' : a);
      b.hose('th' + s, 'pelvis', 'ft' + s, [0.13 * x, 0.90, 0], 0.80, 0.060, 0.050, { fc: band(L ? HOT : BLACK), seg: 7 }); b.hose('sh' + s, 'chest', 'ha' + s, [0.30 * x, 1.46, 0], 0.68, 0.052, 0.044, { fc: band(L ? BLACK : HOT), seg: 7 });
      b.add(blob(0.115, 0.085, 0.10, 0.8, 9, 6), 'chest', { c: L ? HOT : BLACK, p: [0.30 * x, 1.47, 0] });
      b.add(tube([[0.13 * x, 0.085, -0.10], [0.13 * x, 0.10, 0.05], [0.13 * x, 0.10, 0.20], [0.13 * x, 0.15, 0.32], [0.13 * x, 0.25, 0.31]], [0.078, 0.10, 0.092, 0.05, 0.026], 8), 'ft' + s, { c: BLACK }); b.add(ball(1, 7, 4), 'ft' + s, { c: '#fff', glow: 1, cull: [0, 1, 0, 0], p: [0.13 * x - 0.03, 0.185, 0.16], s: [0.028, 0.016, 0.035] }); b.add(ball(0.042, 8, 6), 'ft' + s, { c: GOLD, p: [0.13 * x, 0.285, 0.295] });
      glove(b, 'ha' + s, [0.30 * x, 0.78, 0], 0.10, x); b.bone('cd' + s, 'ha' + s, [0.30 * x, 0.65, 0.03]);
      for (let i = 0; i < 2; i++) { const a = (i - 0.5) * 0.55; card(b, 'cd' + s, { back: i === 1, p: [0.30 * x + sin(a) * 0.12, 0.665 - cos(a) * 0.12, 0.045 + i * 0.010], r: [0, PI, -a], w: 0.155, kind: ['spade', 'heart'][i], glow: 0.45, pip: 0.7 }); }
    }
    b.add(blob(0.20, 0.235, 0.18, 0.92, 16, 10), 'head', { c: '#fffdf6', p: [0, 1.78, 0], glow: 0.12 }); b.add(tube([[0, 1.62, 0.12], [0, 1.575, 0.17], [0, 1.575, 0.215]], [0.06, 0.04, 0.018], 7, 'tip'), 'jaw', { c: '#fffdf6', glow: 0.12 });
    b.add(tube([[0, 1.785, 0.17], [0, 1.77, 0.24], [0, 1.745, 0.31]], [0.034, 0.036, 0.024], 7, 'tip'), 'head', { c: HOT });
    grin(b, 'jaw', { y: 1.705, z: 0.198, w: 0.175, h: 0.105, up: 0.62, wrap: 3.2, teeth: 8 });
    eyes(b, { x: 0.078, y: 1.855, z: 0.148, r: 0.064, ry: 1.4, d: 0.6, tilt: 0.28, asym: 0.84, rim: 0.009, seg: 12 }); b.pair(tube([[0.03, 1.935, 0.175], [0.085, 1.965, 0.165], [0.155, 1.945, 0.12]], [0.012, 0.022, 0.008], 5, false), 'head', { c: BLACK, mirror: true }); crosses(b, 'dead', { x: 0.078, y: 1.855, z: 0.20, r: 0.058 });
    b.add(torus(0.185, 0.036, 5, 16), 'head', { c: GOLD, p: [0, 1.96, -0.02], r: [PI / 2 - 0.15, 0, 0], s: [1, 0.95, 1] }); b.add(cap(0.195, 1.5, 12, 4), 'head', { fc: (x) => (x > 0 ? HOT : BLACK), p: [0, 1.95, -0.03], s: [1, 0.85, 0.95] });
    const horn = (pts, h, tip, c) => { b.add(tube(pts, [0.125, 0.12, 0.095, 0.065, 0.03], 8, false), h, { c, w: (t) => [h, tip, smooth(t - 1.2)] }); const e = pts[4]; b.add(ball(0.062, 9, 6), tip, { c: GOLD, p: [e[0], e[1] - 0.045, e[2]], gloss: 0.6 }); };
    horn([[0.07, 2.01, -0.02], [0.20, 2.12, -0.02], [0.34, 2.14, -0.02], [0.46, 2.05, -0.01], [0.50, 1.90, 0]], 'hoL', 'hpL', HOT); horn([[-0.07, 2.01, -0.02], [-0.20, 2.12, -0.02], [-0.34, 2.14, -0.02], [-0.46, 2.05, -0.01], [-0.50, 1.90, 0]], 'hoR', 'hpR', BLACK); horn([[0, 2.02, -0.04], [0, 2.16, -0.08], [0, 2.27, -0.16], [0, 2.28, -0.29], [0, 2.19, -0.38]], 'hoB', 'hpB', GOLD);
  },
  muzzle: ['cdR', -0.30, 0.55, 0.1], dip: 0.10,
  init(st) { for (const k of ['a', 'b', 'c', 'd']) st[k] = newSpring(); }, reset(st) { for (const k of ['a', 'b', 'c', 'd']) st[k].fill(0); },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, ph = st.ph, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn, h = strike(A, 0.14, 0.5), id = (1 - m) * (1 - W) * (1 - h), c1 = smooth(W * 1.5), up = max(c1, A > 0 && A < 0.06 ? 1 : 0);
    const hop = abs(sin(ph)) * 0.15 * m, sway = sin(t * 1.9);
    // spawn: dealt from the air edge-on, flips open
    const e = clamp(sp * 1.25), flip = (1 - outCubic(e)) * 14; r.P('base', 0, (1 - outBack(e, 1.2)) * 1.6, 0); r.R('base', 0, flip, 0); if (sp < 1) r.S('base', lerp(0.35, 1, outBack(sp, 3)), 1, 1);
    const ty = hop - 0.02 - up * 0.26 + h * 0.03 - 0.02 * sway * id;
    r.P('pelvis', 0, -r.sink, 0); r.P('pelvis', sway * 0.06 * id, ty, 0); r.R('pelvis', 0, sin(ph) * 0.3 * m, -sway * 0.07 * id + sin(ph) * 0.06 * m);
    r.R('chest', m * 0.2 + up * 0.42 - h * 0.38 - st.hurt * 0.3 + D * -0.3, -sin(ph) * 0.45 * m + up * 0.9 - h * 0.85, sway * 0.17 * id - sin(ph) * 0.10 * m); r.setRate('chest', 22); r.Q('chest', 1 + sin(t * 3.8) * 0.01 - up * 0.08 + h * 0.10 + (hop - 0.08 * m) * 0.4);
    // head lolls right over, then snaps back
    const lol = id * smooth(sin(t * 0.9) * 2.2 - 0.6) * 0.95; r.setRate('neck', 14);
    r.R('neck', -m * 0.15 - up * 0.45 + h * 0.35 + D * 0.5, -up * 0.75 + h * 0.6 + sin(ph) * 0.15 * m, lol - sway * 0.1 * id + sin(ph) * 0.16 * m + st.hurt * 0.4 + D * 1.0);
    const laugh = (id * max(0, sin(t * 0.9 + 0.4)) + W) * sin(t * 22) * 0.012; r.P('jaw', 0, laugh - h * 0.012, 0); r.S('jaw', 1 + W * 0.08 + h * 0.12, 1 + W * 0.12 + h * 0.2 + laugh * 4, 1);
    const sX = spring(st.a, sin(ph * 2) * 0.35 * m + up * 0.3 - h * 0.7 + st.hurt * 0.5, 90, 5, dt), sZ = spring(st.b, lol * -0.8 + sway * 0.12, 90, 5, dt);
    r.R('hoL', sX * 0.25, 0, sX * 0.45 + sZ * 0.3 - D * 0.6); r.R('hpL', sX * 0.3, 0, sX * 0.9 + sZ * 0.6 - D * 0.8); r.R('hoR', sX * 0.25, 0, -sX * 0.45 + sZ * 0.3 + D * 0.6); r.R('hpR', sX * 0.3, 0, -sX * 0.9 + sZ * 0.6 + D * 0.8); r.R('hoB', sX * 0.5, 0, sZ * 0.4); r.R('hpB', sX * 0.8, 0, sZ * 0.6);
    if (D > 0.02) r.hide('pupils', 0); else { r.hide('dead', 0); r.S('eyes', 1 + W * 0.15, st.blink * (1 + W * 0.2), 1); } r.P('pupils', sin(t * 1.1) * 0.016 * id, 0, 0);
    for (const q of SIDES) step(r, q, ph, 0.80, 0.36 * m, 0.38 * m, (q === 'L' ? 0.14 : -0.14) * max(up, h) + (q === 'L' ? 0.05 : -0.03) * id, 0.07 + up * 0.22 + h * 0.10 + id * (q === 'L' ? 0.05 : 0.10), -ty);
    const jug = id * sin(t * 3.8), limp = ramp(D, 0, 0.3), sw = sin(ph) * 0.9 * m;
    // windup: arms crossed over the chest, attack: flung wide
    for (const q of SIDES) { const d = q === 'L' ? 1 : -1; arm(r, q, 0.35 - sw * d + jug * d * 0.18 + up * 0.85 + h * 1.0 - limp * 0.2, 0.42 - up * 0.80 + h * 0.75 + m * 0.35 + limp * 0.8, up * -0.7, 1.25 - jug * d * 0.25 + up * 0.8 - h * 1.2 + m * 0.35 - limp * 1.1); r.R('ha' + q, -0.2 - up * 0.3 + h * 0.1, 0, 0); r.S('cd' + q, 1 + W * 0.4, 1 + W * 0.4, 1); if (A > 0.12 && A < 0.8) r.hide('cd' + q, 0); r.R('cd' + q, -0.5 * (1 - W), 0, sin(t * 6 + d) * 0.06); r.setRate('cd' + q, 40); }
    if (D) { // folded: flutters down like a dropped card
      const f = ramp(D, 0.05, 0.75), fl = (1 - f); r.R('base', -f * PI / 2 + sin(D * 16) * 0.35 * fl, outCubic(D * 1.7) * TAU * 2, sin(D * 12) * 0.5 * fl); r.P('base', sin(D * 10) * 0.25 * fl, sin(min(1, D * 2.2) * PI) * 0.45 + f * 0.13, f * 0.6);
      r.R('thL', f * 0.08, 0, f * 0.35); r.R('thR', f * 0.12, 0, -f * 0.45); r.R('neck', f * -0.3, 0, 0);
    }
  },
};

// ================================================================== BANDIT
const G1 = '#f7c440';
export const bandit = {
  detail: 0.88,
  build(b) {
    b.bone('body', 'base', [0, 0.46, 0]); b.bone('head', 'body', [0, 0.97, 0]); b.bone('eyes', 'head', [0, 1.225, 0.25]); b.bone('pupils', 'eyes', [0, 1.225, 0.25]); b.bone('dead', 'head', [0, 1.225, 0.33]); b.bone('browL', 'head', [0.15, 1.40, 0.29]); b.bone('browR', 'head', [-0.15, 1.40, 0.29]); b.bone('knot', 'head', [0, 1.25, -0.27]);
    b.bone('lever', 'body', [-0.46, 0.74, 0]); b.bone('bag', 'body', [0.44, 1.10, -0.10]); b.bone('tray', 'body', [0, 0.58, 0.27]);
    for (const s of SIDES) { const x = SX[s]; b.hose('th' + s, 'base', 'ft' + s, [0.20 * x, 0.50, 0], 0.37, 0.058, 0.052, { c: BLACK, seg: 7 }); shoe(b, 'ft' + s, [0.21 * x, 0, 0.02], 0.135); }
    b.add(bbox(0.82, 0.54, 0.52, 0.075, 0.96), 'body', { c: G1, p: [0, 0.73, 0], gloss: 0.4 }); b.add(bbox(0.90, 0.09, 0.60, 0.035), 'body', { c: RED, p: [0, 0.49, 0] }); b.add(bbox(0.86, 0.065, 0.57, 0.028), 'body', { c: RED, p: [0, 0.965, 0] });
    b.add(bbox(0.68, 0.27, 0.06, 0.028), 'body', { cull: SHELL, c: BLACK, p: [0, 0.81, 0.255] }); for (let i = -1; i <= 1; i++) { b.add(blob(0.094, 0.112, 0.05, 0.45, 10, 7), 'body', { cull: FRONT, c: '#fffdf6', p: [i * 0.21, 0.81, 0.27], glow: 0.6 }); b.add(plate(scalePts(SEVEN, 0.125, 0.155), 0.02), 'body', { cull: SHELL, c: RED, p: [i * 0.21, 0.81, 0.325], glow: 0.4 }); }
    b.add(bbox(0.46, 0.075, 0.17, 0.028), 'tray', { c: '#ffe58f', p: [0, 0.565, 0.33] }); for (let i = 0; i < 3; i++) b.add(cyl(0.065, 0.065, 0.03, 9, 0.004), 'tray', { c: ['#fffaf0', TEAL, RED][i], p: [(i - 1) * 0.13, 0.615, 0.345], r: [0.5, 0, 0.3 * (i - 1)] });
    const arch = new K.THREE.Shape(); arch.moveTo(-0.33, 0); arch.lineTo(0.33, 0); arch.lineTo(0.33, 0.20); arch.absarc(0, 0.20, 0.33, 0, PI, false); arch.lineTo(-0.33, 0); b.add(plate(arch, 0.40, 0.045, 7), 'head', { c: G1, p: [0, 1.02, 0], s: [1, 0.90, 1], gloss: 0.4 });
    b.add(plate([[-0.385, 0.04], [-0.36, 0.11], [-0.15, 0.13], [0, 0.085], [0.15, 0.13], [0.36, 0.11], [0.385, 0.04], [0.36, -0.07], [0.15, -0.11], [0, -0.05], [-0.15, -0.11], [-0.36, -0.07]], 0.06, 0.012), 'head', { cull: SHELL, c: BLACK, p: [0, 1.255, 0.235] });
    b.add(bbox(0.80, 0.12, 0.46, 0.03), 'head', { c: BLACK, p: [0, 1.255, 0] }); b.pair(plate([[0, 0], [0.10, 0.07], [0.34, 0.12], [0.30, 0.02], [0.36, -0.08], [0.08, -0.06]], 0.025, 0), 'knot', { c: BLACK, p: [0.02, 1.25, -0.28], r: [0, 0.6, 0.15], mirror: true });
    eyes(b, { x: 0.128, y: 1.255, z: 0.262, r: 0.105, ry: 1.3, d: 0.55, tilt: 0.12, asym: 0.94 }); for (const s of SIDES) b.add(bbox(0.25, 0.075, 0.10, 0.028), 'brow' + s, { c: BLACK, p: [0.145 * SX[s], 1.425, 0.29], r: [0, 0, 0.24 * SX[s]] }); crosses(b, 'dead', { x: 0.128, y: 1.255, z: 0.325, r: 0.10 });
    grin(b, 'head', { y: 1.095, z: 0.252, w: 0.20, h: 0.09, up: 0.30, teeth: 6, gold: 3 });
    b.add(cyl(0.085, 0.075, 0.05, 10, 0.012), 'head', { c: BLACK, p: [0, 1.545, 0] }); b.add(blob(0.068, 0.085, 0.068, 0.8, 9, 6), 'head', { c: RED, p: [0, 1.60, 0], glow: 0.9, dyn: 1 });
    b.add(cyl(0.11, 0.11, 0.10, 12, 0.02), 'body', { c: BLACK, p: [-0.455, 0.74, 0], r: [0, 0, PI / 2] }); b.add(tube([[-0.50, 0.74, 0], [-0.56, 0.88, 0], [-0.565, 1.18, 0]], [0.042, 0.038, 0.036], 6, false), 'lever', { c: '#fff2c9' }); b.add(ball(0.11, 10, 8), 'lever', { c: RED, p: [-0.565, 1.24, 0], gloss: 0.7 });
    // hose arm looped over the shoulder, holding the swag
    b.add(tube([[0.38, 0.80, 0.06], [0.52, 0.72, 0.12], [0.64, 0.84, 0.18], [0.63, 1.05, 0.18], [0.50, 1.19, 0.14]], [0.052, 0.050, 0.050, 0.048, 0.046], 7, false), 'body', { c: BLACK }); glove(b, 'body', [0.47, 1.21, 0.12], 0.115, 1, { pose: 'fist' });
    b.add(tube([[0.46, 1.10, 0.14], [0.45, 1.16, -0.02], [0.45, 1.12, -0.18], [0.46, 1.06, -0.32]], [0.05, 0.05, 0.065, 0.12], 7, false), 'bag', { c: '#fff3dc' }); b.add(torus(0.078, 0.028, 4, 10), 'bag', { c: RED, p: [0.445, 1.14, -0.12], r: [0.1, 0, 0] });
    b.add(lathe([[0, 0.48], [0.18, 0.50], [0.31, 0.62], [0.345, 0.78], [0.29, 0.94], [0.16, 1.05], [0.06, 1.09]], 14), 'bag', { c: '#fff6e4', p: [0.46, 0.08, -0.46], s: [1.08, 1.04, 1] });
    for (const [ry, x, z] of [[PI / 2, 0.838, -0.46], [PI, 0.46, -0.815]]) { b.add(tube([[0.075, 0.075, 0], [0, 0.10, 0], [-0.07, 0.055, 0], [0, 0, 0], [0.07, -0.055, 0], [0, -0.10, 0], [-0.075, -0.075, 0]], [0.024, 0.026, 0.026, 0.026, 0.026, 0.026, 0.024], 4, false), 'bag', { c: BLACK, p: [x, 0.89, z], r: [0, ry, 0], s: [-1, 1, 1] }); b.add(bbox(0.032, 0.29, 0.03, 0.006), 'bag', { cull: SHELL, c: BLACK, p: [x, 0.89, z], r: [0, ry, 0] }); }
  },
  muzzle: ['tray', 0, 0.58, 0.45], beats: 1.35, dip: 0.045,
  init(st) { for (const k of ['a', 'b', 'c']) st[k] = newSpring(); }, reset(st) { for (const k of ['a', 'b', 'c']) st[k].fill(0); },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, ph = st.ph, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn, h = strike(A, 0.2, 0.5), id = 1 - m, bob = abs(sin(ph)) * m, gig = id * max(0, sin(t * 1.3)) * sin(t * 26) * 0.5;
    const pop = sp < 1 ? sin(clamp(sp * 1.3) * PI) * 0.8 : 0; r.P('base', 0, pop - (sp < 0.35 ? (0.35 - sp) * 5 : 0), 0); r.R('base', 0, (1 - outCubic(sp)) * 9, 0);
    r.P('body', 0, -r.sink + bob * 0.09 - 0.02 + gig * 0.015 - W * 0.12 + h * 0.10, 0); r.R('body', m * 0.30 - W * 0.2 + h * 0.3 - st.hurt * 0.3, sin(ph) * 0.20 * m, sin(ph) * 0.09 * m + sin(t * 2.1) * 0.05 * id); r.Q('body', 1 + (bob - 0.5 * m) * 0.13 + gig * 0.02 - W * 0.12 + h * 0.12 + sin(t * 4) * 0.012 * id);
    // keeps checking over its shoulder
    const look = smooth(sin(t * 1.15) * 3 - 1.7) * (1 - W) * (1 - D); r.R('head', -m * 0.28 + gig * 0.05 + h * -0.2, look * (0.55 + m * 0.6) + sin(t * 0.8) * 0.15 * id, sin(ph) * -0.08 * m + look * 0.12); r.P('head', 0, (0.03 + 0.04 * sin(ph * 2 - 0.8)) * m + D * 0.0, 0);
    const lv = spring(st.a, m * 0.55 * sin(ph * 2) - m * 0.35 - W * 0.7 + h * 1.5 + st.hurt * 0.8, 150, 6, dt); r.R('lever', lv, 0, 0.16 + 0.04 * sin(t * 3)); if (D) r.R('lever', D * 16, 0, 0); r.setRate('lever', 60);
    r.R('bag', spring(st.b, bob * 0.45 - m * 0.55 + W * 0.2 - h * 0.5, 80, 6, dt), 0, spring(st.c, sin(ph) * 0.3 * m, 80, 6, dt)); r.Q('bag', 1 + st.b[1] * 0.02);
    r.R('knot', -m * 0.2, sin(t * 17) * 0.18 * m, sin(t * 15) * 0.15 * m); r.P('tray', 0, sin(ph * 2) * 0.012 * m + gig * 0.01, 0);
    if (D > 0.02) r.hide('pupils', 0); else { r.hide('dead', 0); r.S('eyes', 1 + st.hurt * 0.2, st.blink, 1); } r.P('pupils', clamp(sin(t * 1.15 + 0.35) * 3, -1, 1) * 0.036, 0, 0);
    for (const q of SIDES) { const d = SX[q]; r.P('brow' + q, 0, 0.008 + gig * 0.02 + st.hurt * 0.05 + sin(ph * 2) * 0.01 * m, 0); r.R('brow' + q, 0, 0, (q === 'L' ? -0.35 * look : 0.1 * look) - d * (st.hurt * 0.5 + D * 0.6)); }
    for (const q of SIDES) step(r, q, ph, 0.37, 0.30 * m, 0.22 * m, 0, 0.07 + D * 0.8, 0.01 + W * 0.09 - bob * 0.05 + D * 0.1);
    r.R('ftR', id * (1 - D) * -max(0, sin(t * 11)) * 0.35, 0, 0);
    if (D) { const f = bounceOut(ramp(D, 0.18, 0.7)), j = sin(min(1, D * 2) * PI) * 0.5; r.P('base', 0, j + f * 0.30, 0); r.R('base', -f * 1.40, outCubic(D * 2) * TAU * 2, sin(D * 20) * 0.12 * (1 - D)); r.R('head', -f * 0.5, 0, f * 0.4); r.S('base', 1, 1, 1 - f * 0.3); }
    st.charge = 0.7 + 0.5 * (sin(t * 12) > 0 ? 1 : 0);
  },
};
