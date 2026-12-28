// The Pit Boss, The One-Armed Bandit
import { PAL, SYMBOLS, SYMBOL_IDS } from '../config.js';
import * as K from './kit.js';
import { feel, face, plaster, crack, sector } from './bosskit.js';
import { arm, step, SIDES, RED, INK, BLACK, CREAM, TEAL, GOLD, PINK, GREEN } from './crowd.js';
const { FRONT, SHELL, bbox, ball, blob, onBlob, lathe, cyl, torus, tube, plate, rrect, disc, suit, cap, eyes, crosses, grin, glove, shoe, clamp, lerp, smooth, ramp, strike, outBack, outCubic, inCubic, bounceOut, spring, newSpring, SEVEN, scalePts, TAU, THREE } = K;
const { sin, cos, abs, max, min, PI, floor } = Math;
const SX = { L: 1, R: -1 };

// ================================================================== PIT BOSS
const WH = '#fff4dc', WH2 = '#dd9d74', TAN = '#ffbd8e', TAN2 = '#d98a62';
export const pitboss = {
  detail: 0.92,
  build(b) {
    b.bone('pelvis', 'base', [0, 1.45, 0]); b.bone('chest', 'pelvis', [0, 1.95, 0]); b.bone('neck', 'chest', [0, 3.2, 0.12]); b.bone('head', 'neck', [0, 3.2, 0.12]); b.bone('jaw', 'head', [0, 3.52, 0.1]); b.bone('cigar', 'jaw', [0.22, 3.50, 0.56]);
    b.bone('eyes', 'head', [0, 3.84, 0.50]); b.bone('pupils', 'eyes', [0, 3.84, 0.50]); b.bone('dead', 'head', [0, 3.84, 0.62]); b.bone('browL', 'head', [0.19, 4.03, 0.55]); b.bone('browR', 'head', [-0.19, 4.03, 0.55]); b.bone('hair', 'head', [0, 4.05, 0.2]);
    b.bone('halo', 'neck', [0, 3.82, -0.42]); b.bone('wheel', 'halo', [0, 3.82, -0.42]); b.bone('rball', 'halo', [0, 3.82, -0.42]); b.bone('tie', 'chest', [0, 3.1, 0.62]); b.bone('cape', 'chest', [0, 3.2, -0.3]); for (const [n, q] of [['z1cape', 'cape'], ['z2cape', 'cape'], ['a1tear', 'cape'], ['z2collar', 'chest'], ['z1rim', 'wheel'], ['z2rim', 'wheel'], ['a1hurt', 'head'], ['a2hurt', 'head'], ['a2tooth', 'jaw'], ['a2hair', 'hair'], ['a2shirt', 'chest'], ['a1shirt', 'chest']]) b.bone(n, q, b.at(q).slice());
    const BEL = [0, 2.02, 0.06], BR = [0.94, 0.72, 0.82, 0.85], CHE = [0, 2.70, 0], CR = [1.06, 0.62, 0.70, 0.75];
    for (const s of SIDES) {
      const x = SX[s];
      b.hose('th' + s, 'pelvis', 'ft' + s, [0.46 * x, 1.42, 0], 1.04, 0.22, 0.18, { c: WH, seg: 10 }); shoe(b, 'ft' + s, [0.48 * x, 0, 0.04], 0.36, { spat: '#fffaf0', sole: GOLD });
      b.hose('sh' + s, 'chest', 'ha' + s, [1.08 * x, 2.90, 0], 1.24, 0.24, 0.20, { c: WH, seg: 10 }); b.add(cyl(0.25, 0.25, 0.16, 14, 0.03), 'ha' + s, { c: BLACK, p: [1.08 * x, 1.76, 0] });
      const gs = 0.56, gp = [1.08 * x, 1.66, 0]; glove(b, 'ha' + s, gp, gs, x, { pose: 'fist' });
      for (let i = -1; i <= 1; i++) { const fx = gp[0] + i * gs * 0.40; b.add(torus(gs * 0.215, 0.034, 5, 10), 'ha' + s, { cull: [0, 0, 1, -0.6], c: GOLD, p: [fx, gp[1] - gs * 0.86, gs * 0.36], r: [PI / 2 - 0.3, 0, 0], s: [1.05, 1.15, 1.3] }); b.add(blob(0.075, 0.065, 0.055, 0.7, 8, 5), 'ha' + s, { cull: FRONT, c: [RED, '#3fc98a', '#ffffff'][i + 1], p: [fx, gp[1] - gs * 0.80, gs * 0.63], glow: 0.7 }); }
      b.add(blob(0.44, 0.35, 0.44, 0.78, 14, 9), 'chest', { c: WH, p: [1.02 * x, 2.94, 0] });
    }
    b.add(blob(0.84, 0.40, 0.70, 0.75, 18, 8), 'pelvis', { c: WH, p: [0, 1.56, 0.02] }); b.add(blob(...BR, 24, 12), 'chest', { c: WH, p: BEL }); b.add(blob(...CR, 24, 10), 'chest', { c: WH, p: CHE });
    for (const a of [0.66, 1.15, 1.75, 2.45]) for (const d of [1, -1]) { const g = []; for (let i = 0; i <= 6; i++) g.push(onBlob(BEL, ...BR, a * d, lerp(-0.75, 0.55, i / 6), 1.0)); b.add(tube(g, g.map(() => 0.024), 4, false), 'chest', { c: RED }); if (a > 0.7) { const q = []; for (let i = 0; i <= 5; i++) q.push(onBlob(CHE, ...CR, a * d * 0.95, lerp(-0.45, 0.85, i / 5), 1.0)); b.add(tube(q, q.map(() => 0.024), 4, false), 'chest', { c: RED }); } }
    b.add(plate([[-0.36, 3.24], [0.36, 3.24], [0.05, 2.18], [-0.05, 2.18]], 0.34, 0.03), 'chest', { cull: SHELL, c: BLACK, p: [0, 0.03, 0.58] });
    b.pair(plate([[0.20, 3.32], [0.48, 3.22], [0.62, 2.86], [0.42, 2.80], [0.44, 2.66], [0.06, 1.98], [0.0, 2.02], [0.30, 2.84]], 0.32, 0.03), 'chest', { cull: SHELL, c: RED, p: [0, 0.02, 0.645], r: [0, 0.14, 0], mirror: true });
    b.add(blob(0.16, 0.13, 0.10, 0.7, 10, 7), 'tie', { c: GOLD, p: [0, 3.10, 0.80] }); b.add(plate([[-0.09, 3.04], [0.09, 3.04], [0.22, 2.32], [0, 2.10], [-0.22, 2.32]], 0.05, 0.03), 'tie', { cull: SHELL, c: GOLD, p: [0, 0, 0.84] }); b.add(plate(suit('spade', 0.28), 0.02, 0, 3), 'tie', { cull: FRONT, c: BLACK, p: [0, 2.56, 0.90] });
    for (let i = 0; i < 2; i++) b.pair(ball(0.085, 10, 6), 'chest', { cull: FRONT, c: BLACK, p: [0.20, 1.98 - i * 0.28, 0.88 - i * 0.035], s: [1, 1, 0.6], gloss: 0.6 }); b.add(ball(0.12, 9, 6), 'chest', { cull: FRONT, c: PINK, p: [0.66, 2.98, 0.65] });
    b.add(torus(0.33, 0.10, 6, 16), 'chest', { c: BLACK, p: [0, 3.24, 0.10], r: [PI / 2 + 0.18, 0, 0] });
    // head
    b.add(blob(0.41, 0.46, 0.42, 0.82, 18, 11), 'head', { c: TAN, p: [0, 3.78, 0.12] }); b.add(blob(0.53, 0.30, 0.45, 0.75, 18, 9), 'jaw', { c: TAN2, p: [0, 3.44, 0.14] }); b.pair(ball(1, 9, 7), 'head', { c: TAN, p: [0.43, 3.74, 0.10], s: [0.08, 0.13, 0.09] });
    b.add(blob(0.15, 0.115, 0.15, 0.9, 12, 8), 'head', { c: '#ee8a66', p: [0, 3.665, 0.60], gloss: 0.6 });
    grin(b, 'jaw', { y: 3.53, z: 0.612, w: 0.33, h: 0.17, up: 0.16, wrap: 0.75, teeth: 7, gold: 2 });
    eyes(b, { x: 0.15, y: 3.85, z: 0.475, r: 0.135, ry: 1.32, d: 0.55, tilt: 0.16, asym: 0.92, rim: 0.016, seg: 16 }); crosses(b, 'dead', { x: 0.15, y: 3.85, z: 0.565, r: 0.12 });
    for (const s of SIDES) b.add(bbox(0.40, 0.14, 0.18, 0.05), 'brow' + s, { c: BLACK, p: [0.195 * SX[s], 4.045, 0.53], r: [0, 0.2 * SX[s], 0.34 * SX[s]] });
    b.add(cap(0.44, 1.35, 16, 5), 'hair', { c: BLACK, p: [0, 3.88, 0.08], r: [-0.50, 0, 0], s: [1, 0.98, 1.02] }); b.add(tube([[-0.30, 4.12, 0.28], [-0.12, 4.22, 0.38], [0.10, 4.25, 0.40], [0.30, 4.15, 0.30]], [0.10, 0.14, 0.14, 0.08], 9), 'hair', { c: BLACK, gloss: 0.7 });
    b.add(tube([[0.20, 3.47, 0.56], [0.33, 3.49, 0.80], [0.45, 3.52, 1.02]], [0.07, 0.088, 0.076], 9), 'cigar', { c: '#9a5a30' }); b.add(torus(0.090, 0.024, 4, 10), 'cigar', { c: GOLD, p: [0.31, 3.487, 0.77], r: [0, 0.5, 0] }); b.add(ball(0.082, 9, 6), 'cigar', { c: '#ff5a1c', p: [0.468, 3.523, 1.055], glow: 1.1, dyn: 1 });
    // roulette halo: three slabs, two of them break off
    const C = [0, 3.82, -0.42], N = 16, RW = 1.36, cut = [[-0.35, 0.83], [2.2, 3.4]].map(([q, w]) => [q, w]), disk = lathe([[RW - 0.05, 0.12], [0.70, 0.06, 1], [0.44, 0.13]], N * 3), board = cyl(RW - 0.05, RW - 0.05, 0.14, 32, 0.03), paint = (x, y, z) => { const k = floor((Math.atan2(x, z) / TAU + 1) * N) % N; return Math.hypot(x, z) < 0.69 ? GOLD : k === 0 ? '#2fb56e' : k % 2 ? RED : BLACK; };
    for (const [bn, q, w] of [['wheel', 0.83, 2.2], ['wheel', 3.4, TAU - 0.35], ['z1rim', ...cut[0]], ['z2rim', ...cut[1]]]) { b.add(sector(disk, q, w), bn, { fc: paint, p: C, r: [PI / 2, 0, 0], glow: 0.3 }); b.add(sector(board, q, w), bn, { c: '#8a4f2a', p: [C[0], C[1], C[2] - 0.08], r: [PI / 2, 0, 0] }); b.add(torus(RW - 0.02, 0.10, 6, 26, w - q), bn, { c: GOLD, p: C, r: [0, 0, q - PI / 2] }); }
    b.add(torus(0.70, 0.032, 4, 24), 'wheel', { c: BLACK, p: [C[0], C[1], C[2] + 0.06] });
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, th = PI - a, w = ((th % TAU) + TAU) % TAU, bn = w < 0.83 || w > TAU - 0.35 ? 'z1rim' : w > 2.2 && w < 3.4 ? 'z2rim' : 'wheel'; b.add(ball(0.078, 8, 6), bn, { cull: FRONT, c: '#fffbe0', p: [C[0] + sin(a) * (RW - 0.02), C[1] + cos(a) * (RW - 0.02), C[2] + 0.08], glow: 1, dyn: 2 + (i % 4) / 4 + 0.001 }); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.add(bbox(0.13, 1.06, 0.05, 0.02, 0.6, 1), 'wheel', { cull: [0, 0, -1, -0.5], c: GOLD, p: [C[0] + sin(a) * 0.58, C[1] + cos(a) * 0.58, C[2] - 0.17], r: [0, 0, -a] }); } b.add(ball(0.20, 10, 6), 'wheel', { cull: [0, 0, -1, -0.1], c: RED, p: [C[0], C[1], C[2] - 0.17], s: [1, 1, 0.6] });
    b.add(ball(0.10, 10, 7), 'rball', { c: '#ffffff', p: [C[0], C[1] + 1.18, C[2] + 0.15], glow: 0.9 });
    // a red cape with a gold hem and a fat fur collar
    const cp = lathe([[1.52, 0.72], [1.44, 1.3], [1.20, 2.2], [1.06, 3.02]], 30, 1, 0.80);
    for (const [bn, q, w] of [['z1cape', PI * 0.38, PI], ['z2cape', PI, PI * 1.62]]) { b.add(sector(cp, q, w), bn, { c: RED, p: [0, 0, -0.08] }); { const h = []; for (let i = 0; i <= 7; i++) { const a = lerp(q, w, i / 7); h.push([sin(a) * 1.52, 0.74, cos(a) * 1.22 - 0.08]); } b.add(tube(h, h.map(() => 0.075), 5), bn, { c: GOLD }); } }
    b.add(sector(lathe([[1.24, 2.0], [1.06, 3.02]], 30, 1, 0.80), PI * 0.38, PI), 'a1tear', { c: RED, p: [0, 0, -0.08] });
    for (let i = 0; i < 9; i++) { const a = PI * 0.34 + i / 8 * PI * 1.32; b.add(blob(0.24, 0.20, 0.22, 0.9, 9, 6), 'z2collar', { c: i % 2 ? '#fff4dc' : GOLD, p: [sin(a) * 1.10, 3.16, cos(a) * 0.74 - 0.05] }); }
    // what a bad night does to him
    plaster(b, 'a1hurt', [0.16, 4.10, 0.50], [-0.35, 0.25]); b.add(blob(0.20, 0.25, 0.07, 0.9, 12, 7), 'a1hurt', { c: '#b061c4', p: [-0.16, 3.82, 0.46], r: [0, -0.16, 0] }); b.add(blob(0.15, 0.17, 0.15, 0.9, 10, 7), 'a2hurt', { c: '#e85a3c', p: [-0.22, 4.30, 0.22], gloss: 0.6 }); plaster(b, 'a2hurt', [-0.22, 4.44, 0.30], [-0.7, 0], 0.7);
    b.add(bbox(0.10, 0.085, 0.03, 0.01), 'a2tooth', { cull: FRONT, c: BLACK, p: [0.07, 3.49, 0.628] }); for (let i = 0; i < 3; i++) b.add(tube([[(i - 1) * 0.12, 4.22, 0.25], [(i - 1) * 0.2, 4.45, 0.2 + i * 0.06], [(i - 1) * 0.34 + 0.05, 4.62, 0.30]], [0.05, 0.045, 0.01], 6), 'a2hair', { c: BLACK });
    b.add(blob(0.95, 0.40, 0.80, 0.80, 20, 8), 'a2shirt', { c: '#fffaf0', p: [0, 1.62, 0.07] }); for (const a of [-1.0, -0.5, 0, 0.5, 1.0]) b.add(plate(suit('heart', 0.24), 0.03, 0, 4), 'a2shirt', { c: RED, p: [sin(a) * 0.95, 1.64 + (abs(a) === 0.5 ? 0.1 : -0.04), 0.08 + cos(a) * 0.81], r: [0, a, 0] });
    b.add(plate([[-0.30, 0.2], [-0.1, 0.12], [0.05, 0.24], [0.32, 0.14], [0.22, -0.2], [0.02, -0.12], [-0.2, -0.26]], 0.03, 0.01), 'a1shirt', { c: '#ffd9ae', p: [-0.52, 2.30, 0.74], r: [0, -0.55, 0] });
    face(b, { x: 0.15, y: 3.85, z: 0.475, r: 0.135, ry: 1.32, d: 0.55, asym: 0.92, c: TAN2, top: 4.3, w: 0.62 });
  },
  muzzle: ['chest', 0, 2.6, 1.3], beats: 0.5, dip: 0.13,
  init(st) { st.a = newSpring(); st.b = newSpring(); st.c = newSpring(); st.w = 0; st.wv = 1.5; }, reset(st) { st.a.fill(0); st.b.fill(0); st.c.fill(0); st.stun = 0; st.w = 0; st.wv = 1.5; },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, ph = st.ph, W = st.windup, A = st.attack, D = st.dead, sp = min(1, st.spawn * 1.9), kind = (s.data && s.data.attack) || 'slam', M = feel(r, dt, s, st), stun = st.stun = st.fresh ? 0 : (st.stun || 0) + ((s.data?.stun || 0) - (st.stun || 0)) * min(1, dt * 8);
    const show = ramp(st.spawn, 0.55, 0.68) * (1 - ramp(st.spawn, 0.94, 1)), tau = max(M.tau, show), slam = kind === 'slam' || kind === 'bars' ? 1 : 0, spin = kind === 'spin' ? 1 : 0, bowl = kind === 'roll' ? 1 : 0, cards = 1 - slam - spin - bowl, h = strike(A, 0.16, 0.5), up = max(smooth(W * 1.5), A > 0 && A < 0.05 ? 1 : 0), br = sin(t * 1.6);
    const imp = A > 0.16 && A < 0.45 ? sin((A - 0.16) / 0.29 * PI) : 0, U = up * slam, H = h * slam, act = max(up, A > 0 ? 1 - ramp(A, 0.8, 1) : 0);
    const bob = -abs(sin(ph)) * 0.12 * m, crouch = up * 0.12 + H * 0.56 + imp * 0.05 + bowl * (up * 0.5 + h * 0.3) + stun * 0.14, ty = bob - crouch + br * 0.012 + tau * abs(sin(t * 7)) * 0.10;
    // entrance: rises through the floor, wheel first, turning, then flexes
    r.P('base', 0, (1 - outBack(sp, 0.9)) * -6.2, 0); r.R('base', 0, (1 - outCubic(sp)) * 9.4, 0);
    r.P('pelvis', 0, -r.sink, 0); r.P('pelvis', sin(ph) * 0.12 * m, ty, 0); r.R('pelvis', 0, sin(ph) * 0.12 * m, -sin(ph) * 0.07 * m);
    r.R('chest', 0.03 + m * 0.08 - U * 0.32 + H * 0.92 - up * cards * 0.14 + h * cards * 0.16 - st.hurt * 0.10 + bowl * (up * 0.25 + h * 0.75) + stun * 0.16 - tau * 0.16, -sin(ph) * 0.22 * m - up * spin * 0.95 + sin(t * 0.7) * 0.05 * (1 - m) - bowl * up * 0.9 + bowl * h * 0.35, sin(ph) * 0.09 * m + stun * sin(t * 4) * 0.14); r.setRate('chest', 18);
    if (spin) { r.R('base', 0, smooth(A) * TAU * 3 * (A > 0 ? 1 : 0), 0); r.setRate('base', 400); } else r.setRate('base', 26);
    if (spin && A >= 0.999) r.R('base', 0, -TAU * 3, 0);
    r.S('chest', 1 + br * 0.014 + up * 0.03 + tau * 0.05, 1 + br * 0.012 - imp * 0.07, 1 + br * 0.024 + up * 0.04 + tau * 0.05);
    r.R('neck', -m * 0.05 + U * 0.22 - H * 0.75 + up * cards * 0.1 - D * 0.3 - bowl * h * 0.5 + stun * 0.2, sin(ph) * 0.12 * m + sin(t * 0.6) * 0.16 * (1 - m) * (1 - act) + bowl * up * 0.8 + stun * sin(t * 3.1) * 0.4, sin(t * 0.43) * 0.06 + D * 0.4 + stun * cos(t * 3.1) * 0.3 + tau * sin(t * 7) * 0.08);
    const chew = sin(t * 6.5) * (1 - act) * 0.5 + 0.5, laugh = max(act, tau) * (0.5 + 0.5 * sin(t * 24)); r.P('jaw', sin(t * 6.5) * 0.012, -chew * 0.012 - W * 0.05 - h * 0.06 - D * 0.08 - tau * laugh * 0.08, 0); r.R('jaw', W * 0.10 + h * 0.14 + laugh * 0.03, 0, 0);
    r.R('cigar', -0.10 + chew * 0.16 - W * 0.3 + D * 0.9 + stun * 0.7 + M.panic * 0.7 - tau * 0.4, sin(t * 6.5) * 0.07, 0); st.charge = 0.75 + 0.35 * sin(t * 2.4) + W * 0.8;
    if (D > 0.02 || stun > 0.4) r.hide('pupils', 0); else { r.hide('dead', 0); r.S('eyes', 1 + W * 0.06, st.blink * (0.92 + W * 0.2), 1); } r.P('pupils', sin(t * 0.6) * 0.022 * (1 - act), -0.004, 0);
    for (const q of SIDES) { const d = SX[q]; r.P('brow' + q, 0, -W * 0.045 + st.hurt * 0.05 + (q === 'L' ? 0.05 * max(0, sin(t * 0.8)) * (1 - act) : 0) + (D + stun) * 0.12, 0); r.R('brow' + q, 0, 0, d * (W * 0.10 - (D + stun) * 0.6)); }
    r.R('hair', spring(st.b, sin(ph * 2) * 0.05 * m + H * 0.18, 120, 8, dt), 0, 0);
    r.R('cape', spring(st.c, 0.06 + m * 0.34 + h * 0.3 + up * 0.12 + tau * 0.2 + sin(t * 1.9) * 0.03, 40, 5, dt), 0, sin(ph) * 0.08 * m); r.setRate('cape', 60);
    st.wv += ((D ? 11 * (1 - D) : 1.3 + m * 0.8 + W * 9 + tau * 5 + (A > 0 ? 8 * (1 - A) : 0)) - st.wv) * (1 - Math.exp(-3 * dt)); st.w += st.wv * dt; r.R('wheel', 0, 0, -st.w); r.R('rball', 0, 0, st.w * 1.7); r.setRate('wheel', 500); r.setRate('rball', 500);
    r.R('halo', -0.06 + sin(t * 1.6) * 0.02 + H * 0.15 - D * 0.3, 0, M.k * 0.09 + D * 0.3); r.P('halo', 0, sin(t * 1.6) * 0.03 + D * 0.2, -D * 0.2); r.setRate('halo', 9);
    r.R('tie', -spring(st.a, H * 0.6 - U * 0.15 + sin(ph * 2) * 0.05 * m, 60, 6, dt), 0, sin(ph) * 0.10 * m);
    for (const q of SIDES) step(r, q, ph, 1.04, 0.46 * m, 0.36 * m, 0, 0.10 + act * 0.10 + D * 0.1 + tau * 0.08, -ty);
    const limp = max(ramp(D, 0.05, 0.3) * (1 - ramp(D, 0.4, 0.5)), stun * 0.8), sw = sin(ph) * 0.45 * m;
    for (const q of SIDES) {
      const d = SX[q], beat = sin(A * TAU * 2.5 + (d > 0 ? 0 : PI));  // cards: alternate flicks
      let F = 0.18 - sw * d, O = 0.14 + br * 0.02, T = 0, B = 0.55 + m * 0.25;
      F += U * 2.55 + H * 0.75; O += U * 0.05 - H * 0.02; B += U * 0.35 - H * 0.45; T += -0.25 * (U + H);
      F += spin * (up * 0.35 + (A > 0 ? 0.1 : 0)); O += spin * (up * 0.75 + (A > 0 ? 1.25 * (1 - ramp(A, 0.8, 1)) : 0)); B -= spin * (A > 0 ? 0.55 : 0); if (spin) T += d * -up * 0.4;
      F += cards * (up * 0.75 + (A > 0 ? (0.8 + beat * 0.55) * (1 - ramp(A, 0.85, 1)) : 0)); B += cards * (up * 1.1 + (A > 0 ? (0.35 - beat * 0.8) * (1 - ramp(A, 0.85, 1)) : 0)); O += cards * up * 0.1; T += cards * up * -0.55;
      if (bowl) { F += d < 0 ? up * -1.5 + h * 2.7 : up * 0.7 - h * 0.4; O += d < 0 ? up * 0.2 : up * 0.7 + h * 0.8; B -= d < 0 ? 0.4 : 0; } // he bowls it, right hand
      if (tau) { F += tau * (d > 0 ? 1.0 : 0.6); O += tau * 1.15; B += tau * (1.5 + sin(t * 7) * 0.25); } if (M.panic > 0.05) { F += M.panic * (1.6 + sin(t * 19 + d) * 0.25); O += M.panic * 0.5; B += M.panic * 0.6; }
      arm(r, q, lerp(F, 0.1, limp), lerp(O, 0.9, limp), T, max(0.05, lerp(B, 0.2, limp))); r.R('ha' + q, -0.1 + H * 0.2, 0, 0); r.S('ha' + q, 1 + U * 0.14 + H * 0.1, 1 + U * 0.14 - imp * 0.2, 1 + U * 0.14 + H * 0.1);
    }
    if (D) { // his own wheel grabs him: spun into a blur, stretched thin and sucked down the hole in the middle (boss-scenes.js moves him there)
      const stag = sin(min(1, D / 0.2) * PI * 3) * 0.12 * (1 - ramp(D, 0.12, 0.22)), k = ramp(D, 0.16, 0.7), g = ramp(D, 0.55, 0.86), sq = 1 - g * 0.82; r.setRate('base', 400);
      r.R('base', stag * 0.6 + k * (1 - g) * 0.35, D * D * TAU * 11, stag); r.S('base', sq, 1 + g * 0.55 * (1 - ramp(D, 0.8, 0.86)), sq); }
  },
};

// ================================================================== ONE-ARMED BANDIT
const T1 = '#1fae9f';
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
export const bossReel = () => { reelAssets(); return { geo: reelGeo, map: reelTex }; };
const CELL = TAU / 6, WY = 2.80;
export const onearm = {
  build(b) {
    b.bone('pelvis', 'base', [0, 1.35, 0]); b.bone('torso', 'pelvis', [0, 1.5, 0]); b.bone('neck', 'torso', [0, 3.62, 0]); b.bone('head', 'neck', [0, 3.72, 0]); b.bone('jaw', 'torso', [0, 2.0, 0.6]); b.bone('eyes', 'head', [0, 4.29, 0.50]); b.bone('pupils', 'eyes', [0, 4.29, 0.50]); b.bone('dead', 'head', [0, 4.29, 0.62]); b.bone('browL', 'head', [0.40, 4.62, 0.62]); b.bone('browR', 'head', [-0.40, 4.62, 0.62]); b.bone('crown', 'head', [0, 4.75, 0]);
    for (const s of SIDES) { const x = 0.66 * SX[s]; b.hose('th' + s, 'pelvis', 'ft' + s, [x, 1.38, 0], 0.98, 0.20, 0.17, { c: BLACK, seg: 10 }); shoe(b, 'ft' + s, [x * 1.04, 0, 0.05], 0.43, { sole: GOLD, spat: RED }); b.add(torus(0.21, 0.07, 5, 12), 'pelvis', { c: GOLD, p: [x, 1.24, 0], r: [PI / 2, 0, 0] }); }
    b.add(bbox(1.9, 0.34, 1.0, 0.10), 'pelvis', { c: BLACK, p: [0, 1.42, 0] });
    // cabinet with a real recess for the drums
    const F = 0.76; b.add(bbox(2.56, 2.14, 1.10, 0.14), 'torso', { c: T1, p: [0, 2.56, -0.25] }); b.add(bbox(2.56, 0.40, 1.10, 0.12), 'torso', { c: T1, p: [0, 3.44, F - 0.55] }); b.add(bbox(2.56, 0.84, 1.10, 0.14), 'torso', { c: T1, p: [0, 1.92, F - 0.55] });
    b.pair(bbox(0.36, 1.2, 1.10, 0.10), 'torso', { c: T1, p: [1.10, 2.80, F - 0.55] }); b.add(bbox(1.95, 0.98, 0.04, 0.01), 'torso', { c: BLACK, p: [0, WY, 0.30] });
    for (const y of [-1, 1]) b.add(bbox(2.12, 0.13, 0.16, 0.045), 'torso', { c: GOLD, p: [0, WY + y * 0.49, F + 0.03] }); b.pair(bbox(0.13, 1.08, 0.16, 0.045), 'torso', { c: GOLD, p: [0.99, WY, F + 0.03] }); b.pair(bbox(0.09, 0.98, 0.10, 0.03), 'torso', { c: BLACK, p: [0.315, WY, F + 0.03] });
    b.pair(plate([[0.96, 0], [1.18, 0.13], [1.18, -0.13]], 0.08, 0.02), 'torso', { c: RED, p: [0, WY, F + 0.10], mirror: true, glow: 0.3 });
    b.add(bbox(2.74, 0.16, 1.60, 0.05), 'torso', { c: GOLD, p: [0, 3.63, -0.02] }); b.add(bbox(2.74, 0.16, 1.60, 0.05), 'torso', { c: GOLD, p: [0, 1.52, -0.02] });
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; b.add(plate([[0, 0.15], [0.17, 0.62], [-0.17, 0.62]], 0.03), 'torso', { c: GOLD, p: [1.29, 2.45, -0.1], r: [0, PI / 2, a] }); b.add(plate([[0, 0.2], [0.20, 0.84], [-0.20, 0.84]], 0.03), 'torso', { c: i % 2 ? GOLD : RED, p: [0, 2.6, -0.81], r: [0, PI, a] }); }
    b.add(ball(0.17, 12, 8), 'torso', { c: RED, p: [1.28, 2.45, -0.1], s: [0.4, 1.2, 1.2] }); b.add(ball(0.26, 12, 8), 'torso', { c: BLACK, p: [0, 2.6, -0.80], s: [1, 1, 0.4] });
    // coin-tray mouth, all teeth, cheek lines either side
    b.add(bbox(1.76, 0.56, 0.10, 0.04), 'torso', { c: BLACK, p: [0, 1.98, F] }); b.add(bbox(1.90, 0.10, 0.22, 0.04), 'torso', { c: GOLD, p: [0, 2.265, F + 0.05] });
    for (let i = 0; i < 6; i++) b.add(bbox(0.265, 0.22, 0.10, 0.035, 0.8), 'torso', { cull: SHELL, c: '#fffdf4', p: [(i - 2.5) * 0.28, 2.12, F + 0.08], r: [0, 0, PI], glow: 0.7 }); b.pair(tube([[1.00, 2.24, F + 0.0], [1.13, 2.10, F + 0.015], [1.14, 1.90, F + 0.015], [1.05, 1.74, F]], [0.02, 0.042, 0.042, 0.02], 5, false), 'torso', { c: BLACK, mirror: true });
    b.add(bbox(1.94, 0.30, 0.66, 0.09), 'jaw', { c: GOLD, p: [0, 1.72, F + 0.22] }); b.add(bbox(1.62, 0.06, 0.42, 0.02), 'jaw', { c: BLACK, p: [0, 1.86, F + 0.20] });
    for (let i = 0; i < 6; i++) b.add(bbox(0.255, 0.20, 0.09, 0.03, 0.8), 'jaw', { cull: SHELL, c: '#fffdf4', p: [(i - 2.5) * 0.275, 1.94, F + 0.46], glow: 0.7 }); for (let i = 0; i < 5; i++) b.add(cyl(0.17, 0.17, 0.06, 12, 0.01), 'jaw', { c: [GOLD, RED, '#fffaf0'][i % 3], p: [(i - 2) * 0.30, 1.92 + (i % 2) * 0.03, F + 0.18], r: [0.4, 0, 0.3 * (i % 3 - 1)] });
    // marquee head
    b.add(cyl(0.40, 0.36, 0.24, 16, 0.03), 'neck', { c: BLACK, p: [0, 3.72, 0] });
    const arch = new THREE.Shape(); arch.moveTo(-0.86, -0.42); arch.lineTo(0.86, -0.42); arch.lineTo(0.90, 0.18); arch.quadraticCurveTo(0.55, 0.42, 0, 0.44); arch.quadraticCurveTo(-0.55, 0.42, -0.90, 0.18); arch.lineTo(-0.86, -0.42);
    b.add(plate(arch, 0.84, 0.08, 7), 'head', { c: RED, p: [0, 4.30, 0] }); b.add(plate(arch, 0.05, 0.01, 7), 'head', { cull: SHELL, c: '#fff0cc', p: [0, 4.31, 0.51], s: [0.84, 0.76, 1], glow: 0.4 });
    { const pts = arch.getSpacedPoints(20); pts.pop(); pts.forEach((p, i) => b.add(ball(0.078, 8, 6), 'head', { cull: [0, 0, 1, -0.2], c: '#fff6c0', p: [p.x * 0.96, 4.30 + p.y * 0.95, 0.515], glow: 1.05, dyn: 2 + (i % 4) / 4 + 0.001 })); }
    eyes(b, { x: 0.27, y: 4.30, z: 0.545, r: 0.215, ry: 1.18, d: 0.40, tilt: 0.05, asym: 0.93, rim: 0.03, seg: 18 }); crosses(b, 'dead', { x: 0.27, y: 4.30, z: 0.62, r: 0.18 }); for (const s of SIDES) b.add(bbox(0.68, 0.19, 0.26, 0.07), 'brow' + s, { c: BLACK, p: [0.36 * SX[s], 4.60, 0.60], r: [0, 0, 0.32 * SX[s]] });
    for (let i = 0; i < 5; i++) { const k = i - 2, x = k * 0.36, y = 4.80 - k * k * 0.055; b.add(cyl(0.16, 0.10, 0.13, 10, 0.02), 'crown', { c: BLACK, p: [x, y, 0.05], r: [0, 0, -k * 0.16] }); b.add(blob(0.135, 0.16, 0.135, 0.9, 11, 8), 'crown', { c: '#fff3b0', p: [x + k * 0.03, y + 0.17 + (k ? 0 : 0.03), 0.05], glow: 1.05, dyn: 2 + i / 5 + 0.001 }); }
    // the arm: one enormous hose with a glove round the lever knob
    b.add(cyl(0.46, 0.46, 0.30, 20, 0.05), 'torso', { c: GOLD, p: [-1.40, 2.75, 0], r: [0, 0, PI / 2] }); b.add(ball(0.30, 12, 8), 'torso', { c: BLACK, p: [-1.58, 2.75, 0] });
    b.hose('shR', 'torso', 'haR', [-1.62, 2.75, 0], 1.35, 0.20, 0.18, { c: BLACK, seg: 10 }); glove(b, 'haR', [-1.62, 1.40, 0], 0.46, -1, { back: -1 }); b.bone('knob', 'haR', [-1.62, 0.62, 0.10]); b.add(ball(0.40, 18, 12), 'knob', { c: RED, p: [-1.62, 0.66, 0.16], gloss: 0.8 });
    // sheriff of the slots: a ten gallon hat, a tin star, spurs. The hat goes first, then the star, then his head comes off its bolts
    b.bone('hat', 'head', [0, 4.95, 0]); for (const [n, q] of [['z1hat', 'hat'], ['z2star', 'torso'], ['a1spr', 'torso'], ['a1hurt', 'head'], ['a2hurt', 'torso'], ['a2teeth', 'jaw'], ['a2coil', 'neck']]) b.bone(n, q, b.at(q).slice());
    { const br = lathe([[0.55, -0.05], [1.28, -0.05], [1.36, 0.10], [1.30, 0.02], [0.70, 0], [0.62, 0.06], [0.58, 0.62], [0.50, 0.80], [0.26, 0.74], [0, 0.66]], 28), P = br.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), q = max(0, abs(x) - 0.6); P.setY(i, y + q * q * 0.75 - (abs(P.getZ(i)) > 0.8 ? 0.10 : 0)); if (y > 0.5) P.setX(i, x * 0.86); } br.computeVertexNormals(); b.add(br, 'z1hat', { c: '#8a4f2a', p: [0, 5.06, 0], r: [-0.06, 0, 0.05], s: [1, 1.12, 0.92] }); b.add(torus(0.62, 0.07, 5, 24), 'z1hat', { c: GOLD, p: [0, 5.17, 0], r: [PI / 2 - 0.06, 0.05, 0], s: [1, 0.92, 1] }); b.add(plate(suit('heart', 0.26), 0.05, 0.01, 4), 'z1hat', { c: RED, p: [0, 5.30, 0.60], glow: 0.4 }); }
    { const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, q = i % 2 ? 0.13 : 0.30; st[i ? 'lineTo' : 'moveTo'](sin(a) * q, cos(a) * q); } b.add(plate(st, 0.05, 0.015), 'z2star', { c: GOLD, p: [1.06, 3.42, F + 0.04], r: [0, 0, 0.12], glow: 0.5 }); b.add(ball(0.09, 8, 6), 'z2star', { c: RED, p: [1.06, 3.42, F + 0.10] }); }
    const coil = (bn, x, y, z, R, n, h, w, tilt) => { const P = []; for (let i = 0; i <= n * 7; i++) { const a = i / 7 * TAU, k = i / (n * 7); P.push([x + cos(a) * R + tilt[0] * k * h, y + (1 - abs(tilt[0])) * k * h, z + sin(a) * R + tilt[1] * k * h]); } b.add(tube(P, P.map(() => w), 4), bn, { c: '#d8cdb8' }); };
    coil('a1spr', 1.30, 2.95, 0.1, 0.13, 4, 0.8, 0.035, [0.75, 0.2]); b.add(ball(0.13, 9, 6), 'a1spr', { c: RED, p: [1.92, 3.17, 0.26] }); coil('a2coil', 0, 3.70, 0, 0.34, 4, 0.72, 0.06, [0, 0]);
    plaster(b, 'a1hurt', [-0.52, 4.52, 0.56], [0, 0], 1.2); crack(b, 'a1hurt', [[0.80, 4.55, 0.53], [0.58, 4.40, 0.54], [0.66, 4.26, 0.54], [0.48, 4.10, 0.54]], 0.035); crack(b, 'a2hurt', [[-1.05, 3.45, F + 0.02], [-0.8, 3.28, F + 0.02], [-0.92, 3.12, F + 0.02]], 0.05); for (const [x, y] of [[-1.12, 1.72], [1.1, 2.0]]) { b.add(blob(0.24, 0.18, 0.05, 0.9, 10, 6), 'a2hurt', { c: BLACK, p: [x, y, F + 0.01] }); } plaster(b, 'a2hurt', [1.02, 2.62, F + 0.06], [0, 0], 1.5);
    for (const x of [-1.5, 0.5, 1.5]) b.add(bbox(0.27, 0.22, 0.06, 0.01), 'a2teeth', { cull: FRONT, c: BLACK, p: [x * 0.275, 1.95, F + 0.50] });
    face(b, { x: 0.27, y: 4.30, z: 0.545, r: 0.215, ry: 1.18, d: 0.40, asym: 0.93, c: '#b52a1c', top: 4.7, w: 1.0, zs: 0.3 });
  },
  muzzle: ['jaw', 0, 2.0, 1.35], beats: 0.5, dip: 0.13,
  init(st, model) {
    st.a = newSpring(); st.b = newSpring(); st.pos = new Float32Array(3); st.to = new Float32Array(3).fill(5); st.stop = new Float32Array(3); st.set = false; st.reels = [];
    reelAssets(); st.reelMat = K.makeMaterial(reelTex ? { map: reelTex } : {}); st.reelMat.name = 'reel';
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(reelGeo, st.reelMat); m.frustumCulled = false; m.scale.set(1.05, 1, 1); model.rig.get('torso').add(m); m.position.set((i - 1) * 0.63, WY - 1.5, 0.27); st.reels.push(m); st.pos[i] = 5; }
    model.materials.push(st.reelMat);
    model.setReels = (ids) => { st.set = !!ids; for (let i = 0; i < 3; i++) { const k = ids ? SYMBOL_IDS.indexOf(ids[i]) : -1; if (k >= 0) { st.to[i] = k; st.stop[i] = 1; } else if (!ids) st.stop[i] = 0; } };
  },
  reset(st) { st.stun = 0; st.a.fill(0); st.b.fill(0); st.pos.fill(5); st.to.fill(5); st.stop.fill(0); st.set = false; },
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
    const bob = -abs(sin(ph)) * 0.13 * m, crouch = up * 0.16 + h * 0.42 * sl + imp * 0.12, drop = inCubic(1 - clamp(sp * 2.2)), land = sp < 1 ? max(0, sin(clamp((sp - 0.4545) / 0.28) * PI)) : 0, M = feel(r, dt, s, st, { jaw: 0, bulge: 0.02 }), stun = st.stun = st.fresh ? 0 : (st.stun || 0) + ((s.data?.stun || 0) - (st.stun || 0)) * min(1, dt * 8), tau = max(M.tau, ramp(sp, 0.72, 0.8) * (1 - ramp(sp, 0.95, 1))), kind = s.data?.attack, ty = bob - crouch - land * 0.4;
    r.P('base', 0, drop * 11, 0); r.P('pelvis', 0, -r.sink, 0); r.P('pelvis', sin(ph) * 0.16 * m, ty, 0); r.R('pelvis', 0, sin(ph) * 0.10 * m, -sin(ph) * 0.09 * m);
    const rat = sh * 0.02; // money shot: whole cabinet rattles while the reels run
    r.P('torso', sin(t * 47) * rat, sin(t * 39) * rat, 0); r.R('torso', m * 0.05 - up * sl * 0.22 + h * sl * 0.42 - sh * 0.08 - st.hurt * 0.05 + land * 0.15, -sin(ph) * 0.13 * m - up * sl * 0.30 + h * sl * 0.42 + sin(t * 0.7) * 0.05 * (1 - m), sin(ph) * 0.07 * m); r.Q('torso', 1 + sin(t * 1.8) * 0.008 - imp * 0.06 - land * 0.10 + up * 0.03); r.setRate('torso', 18);
    r.R('neck', spring(st.a, up * 0.10 - h * 0.35 * sl - land * 0.3 + sin(ph * 2) * 0.03 * m, 90, 7, dt), sin(t * 0.6) * 0.20 * (1 - m) * (1 - up) + sin(ph) * 0.08 * m, sin(ph) * 0.06 * m + D * 0.5 + stun * sin(t * 4) * 0.35); const loose = M.k > 1 ? 1 : 0; r.P('neck', loose * sin(t * 5.3) * 0.12, sh * abs(sin(t * 14)) * 0.05 + D * 0.12 + tau * abs(sin(t * 7)) * 0.10, D * 0.3); r.P('head', 0, loose * (0.50 + sin(t * 8) * 0.10), 0); r.R('head', stun * cos(t * 4) * 0.25, 0, loose * sin(t * 5.3) * 0.16); r.S('a2coil', 1, 0.8 + 0.14 * sin(t * 8), 1); r.R('hat', -tau * 0.3 + sin(ph * 2) * 0.05 * m, 0, st.a[1] * 0.02); r.P('hat', 0, h * 0.12 + tau * abs(sin(t * 7)) * 0.16 + M.panic * 0.25, 0);
    r.S('crown', 1, 1 + st.a[1] * 0.08, 1);
    const gn = max(W, sh, h); r.R('jaw', 0, 0, 0); r.P('jaw', 0, -(0.03 + 0.03 * sin(t * 2.2)) * (1 - gn) - gn * (0.16 + 0.05 * sin(t * 30)) - D * 0.25, 0); r.setRate('jaw', 40);
    const lv = spring(st.b, 0.10 * sin(t * 1.1) + m * 0.16 * sin(ph * 2) - up * sl * 0.85 + h * sl * 2.25 + sh * 0.9 + st.hurt * 0.2, 260, 17, dt);
    // bound hanging, carried straight up like a lever: PI = up, more = wound back, less = coming down in front
    if (kind === 'arm' && A > 0) r.hide('haR', 0); r.setRate('a1spr', 60); r.R('a1spr', sin(t * 13) * 0.10, 0, sin(t * 11) * 0.14);
    arm(r, 'R', PI + 0.10 - lv * 0.92 - tau * sin(t * 14) * 0.5 + r.sink * 0.8 - D * 1.2, 0.10 + up * 0.15 * sl + D * 0.7, 0, 0.12 - up * 0.75 * sl + h * sl * 0.35 + sh * 0.25); r.S('haR', 1 + up * 0.14 * sl, 1 + up * 0.10 * sl - imp * 0.12, 1 + up * 0.14 * sl);
    if (D > 0.02 || stun > 0.4) r.hide('pupils', 0); else { r.hide('dead', 0); r.S('eyes', 1 + W * 0.06, st.blink * (1 + W * 0.08), 1); } r.P('pupils', sin(t * 0.6 + 0.3) * 0.045 * (1 - up), sh ? -0.05 : 0, 0);
    for (const q of SIDES) { const d = SX[q]; r.P('brow' + q, 0, -W * 0.05 + st.hurt * 0.05 + D * 0.15 + sin(t * 14) * 0.02 * sh, 0); r.R('brow' + q, 0, 0, d * (W * 0.08 - D * 0.65)); }
    for (const q of SIDES) step(r, q, ph, 0.98, 0.44 * m, 0.40 * m, (q === 'R' ? 0.18 : -0.18) * max(up, h) * sl, 0.05 + D * 0.12, -ty);
    st.chase = (s.mode === 'windup' ? 2.2 : 0.8) + sh * 1.6 + D * 3;
    if (D) { // jackpots itself to death: rattles, spins, then folds like a concertina
      const sk = 1 - ramp(D, 0.35, 0.45), f = bounceOut(ramp(D, 0.5, 0.85)); r.P('base', sin(D * 90) * 0.06 * sk, 0, 0); r.R('base', 0, outCubic((D - 0.2) / 0.5) * TAU * 2, sin(D * 40) * 0.07 * sk + f * 0.10); r.S('base', 1 + f * 0.28, 1 - f * 0.66, 1 + f * 0.28); }
  },
};
