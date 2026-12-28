// Waiter, Roulette Ball, Card Shark, Prize Wheel
import * as K from './kit.js';
import { card, arm, hat, bow, tache, limbs, stroll, swing, SX, SIDES, RED, BLACK, CREAM, TEAL, GOLD, PINK, GREEN, WINE, CHROME } from './wear.js';
const { FRONT, SHELL, bbox, ball, blob, lathe, cyl, torus, tube, plate, rrect, suit, cap, disc, chip, chipPaint, face, mood, stroke, clamp, lerp, smooth, ramp, strike, outBack, outCubic, inCubic, bounceOut, spring, newSpring, TAU } = K;
const { sin, cos, abs, max, min, PI, floor, atan2, round } = Math, SKIN = '#ffdcb4';

// ================================================================== WAITER: glides on skates with a tray of drinks held high
const TX = 0.56, TY = 2.0;
const glass = (b, bone, [x, y, z], c, k = 0) => { // martini, tall one, bowl
  if (k === 0) { b.add(lathe([[0, 0], [0.075, 0.01], [0.012, 0.03], [0.012, 0.13]], 8), bone, { c: CHROME, p: [x, y, z] }); b.add(lathe([[0.012, 0.12], [0.125, 0.25, 1], [0, 0.245]], 9), bone, { c, p: [x, y, z], glow: 0.45 }); b.add(ball(0.035, 6, 4), bone, { c: '#57b45a', p: [x + 0.04, y + 0.26, z] }); }
  else if (k === 1) { b.add(lathe([[0, 0], [0.065, 0, 1], [0.085, 0.24, 1], [0, 0.235]], 9), bone, { c, p: [x, y, z], glow: 0.45 }); b.add(tube([[0, 0.1, 0], [0.05, 0.36, 0]], [0.012, 0.012], 5, false), bone, { c: RED, p: [x, y, z] }); }
  else { b.add(lathe([[0, 0], [0.06, 0.01], [0.014, 0.03], [0.014, 0.10], [0.10, 0.15], [0.105, 0.24, 1], [0, 0.235]], 9), bone, { c, p: [x, y, z], glow: 0.45 }); }
};
export const waiter = {
  detail: 0.84,
  build(b) {
    b.bone('hips', 'base', [0, 0.78, 0]); b.bone('chest', 'hips', [0, 0.95, 0]); b.bone('tails', 'hips', [0, 0.95, -0.13]); b.bone('neck', 'chest', [0, 1.44, 0]); b.bone('head', 'neck', [0, 1.46, 0]); b.bone('skull', 'head', [0, 1.52, 0]);
    limbs(b, { legs: { x: 0.13, y: 0.80, L: 0.66, r: 0.085, r1: 0.06, shoe: 0.15, fx: 0.15 }, arms: { on: 'chest', x: 0.25, y: 1.36, L: 0.54, r: 0.062, r1: 0.05, glove: 0.125, c: '#fff6e2' } });
    for (const s of SIDES) for (const z of [-0.09, 0.19]) b.add(cyl(0.062, 0.062, 0.17, 9, 0.012), 'ft' + s, { c: RED, p: [0.15 * SX[s], 0.0, z], r: [0, 0, PI / 2] });
    b.add(lathe([[0, 0.72], [0.17, 0.74], [0.185, 0.84], [0.165, 0.95], [0.22, 1.14], [0.275, 1.30], [0.25, 1.40], [0.10, 1.46]], 14, 1.05, 0.8), 'chest', { c: RED });
    b.add(blob(0.11, 0.22, 0.08, 0.9, 9, 6), 'chest', { cull: FRONT, c: '#fff6e2', p: [0, 1.25, 0.155], r: [-0.18, 0, 0], glow: 0.3 }); for (let i = 0; i < 3; i++) b.add(ball(0.02, 6, 4), 'chest', { cull: FRONT, c: GOLD, p: [0, 1.30 - i * 0.09, 0.245 - i * 0.008] });
    b.pair(plate([[0.05, 1.40], [0.17, 1.36], [0.19, 1.22], [0.12, 1.21], [0.03, 0.96], [0.10, 1.2]], 0.04, 0.01), 'chest', { cull: SHELL, c: BLACK, p: [0, 0, 0.215], r: [-0.05, 0.2, 0], mirror: true }); bow(b, 'chest', [0, 1.43, 0.21], 0.085, BLACK, GOLD);
    b.add(plate([[-0.17, 0.98], [0.17, 0.98], [0.20, 0.52], [0, 0.44], [-0.20, 0.52]], 0.02, 0.01), 'chest', { cull: SHELL, c: '#fff6e2', p: [0, 0, 0.185], glow: 0.15 }); // apron
    b.pair(plate([[0.01, 0.98], [0.17, 0.96], [0.15, 0.56], [0.09, 0.46], [0.02, 0.60]], 0.025, 0.01), 'tails', { c: BLACK, p: [0, 0, -0.15], r: [0.12, -0.3, 0], mirror: true });
    b.add(cyl(0.062, 0.06, 0.20, 8), 'neck', { c: SKIN, p: [0, 1.52, 0] });
    b.add(blob(0.20, 0.27, 0.20, 0.92, 13, 9), 'skull', { c: SKIN, p: [0, 1.80, 0] }); b.pair(ball(1, 7, 5), 'skull', { c: SKIN, p: [0.205, 1.78, 0], s: [0.045, 0.07, 0.045] });
    b.add(ball(1, 8, 5), 'skull', { c: '#f28b6b', p: [0, 1.765, 0.24], s: [0.045, 0.045, 0.11] });
    face(b, 'skull', { eye: { x: 0.08, y: 1.845, z: 0.16, r: 0.075, ry: 1.35, d: 0.5, tilt: 0.2, rim: 0.011, seg: 12, asym: 0.9 }, brow: { x: 0.095, y: 1.985, z: 0.19, w: 0.15, h: 0.04, a: -0.25 }, oh: { y: 1.635, z: 0.198, w: 0.062, h: 0.05 }, sweat: { x: 0.21, y: 1.95, z: 0.12, r: 0.035 }, wrap: 1.4 });
    // the tray rides on its own bone so it can stay level whatever he does
    b.bone('tray', 'base', [TX, TY, 0.06]); b.add(lathe([[0, 0], [0.33, 0.0, 1], [0.375, 0.045], [0.345, 0.05], [0.31, 0.02], [0, 0.02]], 16), 'tray', { c: CHROME, p: [TX, TY, 0.06], gloss: 0.6 });
    ['d0', 'd1', 'd2'].forEach((n, i) => { const p = [TX + [0, -0.18, 0.17][i], TY + 0.03, 0.06 + [0.16, -0.08, -0.10][i]]; b.bone(n, 'tray', p); glass(b, n, p, ['#ff5fa0', '#38d6c0', '#ffc23a'][i], i); });
  },
  looks: [
    { k: 1.06, add: (b) => { tache(b, 'skull', [0, 1.695, 0.205], 0.13); b.add(cap(0.215, 1.35, 12, 4), 'skull', { c: BLACK, p: [0, 1.835, -0.02], r: [-0.42, 0, 0], s: [1, 1.12, 1], gloss: 0.7 }); } },
    { k: 1.1, swap: { [RED]: '#2aa79a', [SKIN]: '#c98a5c', '#f28b6b': '#a85c3a' }, add: (b) => { b.add(cap(0.215, 1.3, 12, 4), 'skull', { c: BLACK, p: [0, 1.835, -0.02], r: [-0.4, 0, 0], s: [1, 1.12, 1] }); b.add(blob(0.13, 0.12, 0.17, 0.9, 9, 6), 'skull', { c: BLACK, p: [0, 2.09, 0.06], r: [-0.3, 0, 0], gloss: 0.6 }); b.add(plate([[-0.05, 1.60], [0.05, 1.60], [0, 1.49]], 0.03, 0.012), 'skull', { c: BLACK, p: [0, 0, 0.17] }); } },
    { k: 1.0, swap: { [RED]: '#e0567c' }, add: (b) => { hat.fez(b, 'skull', [0, 2.03, -0.01], 0.17, { c: '#e0567c' }); tache(b, 'skull', [0, 1.695, 0.205], 0.12, '#d9822e', -0.6); b.pair(blob(0.06, 0.12, 0.09, 0.9, 7, 5), 'skull', { c: '#d9822e', p: [0.195, 1.86, -0.02] }); } },
  ],
  muzzle: ['tray', TX, TY + 0.15, 0.1], dip: 0.03,
  init(st) { st.a = newSpring(); st.b = newSpring(); st.d = 0; }, reset(st) { st.a.fill(0); st.b.fill(0); st.d = 0; },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn, h = strike(A, 0.15, 0.5), ph = st.ph * 0.5, fl = ramp(D, 0, 0.3);
    const lean = spring(st.a, m * 0.22, 60, 7, dt), sway = spring(st.b, sin(ph) * 0.16 * m + sin(t * 1.5) * 0.04, 70, 7, dt);
    r.P('base', 0, (1 - outBack(sp, 1.3)) * -0.3, (1 - outCubic(sp)) * -1.6); r.R('base', lean * 0.6 - (1 - sp) * 0.5, (1 - outCubic(sp)) * -8, -sway * 0.7);
    r.R('chest', -W * 0.18 + h * 0.35, W * 0.4 - h * 0.7, sway * 0.4); r.Q('chest', 1 + sin(t * 2.4) * 0.012 - W * 0.05); r.R('tails', -m * 0.9 - 0.05 + sin(t * 4) * 0.08 * m - h * 0.5, 0, 0); r.setRate('tails', 7);
    r.R('neck', -lean * 0.3 - 0.12, -W * 0.3 + h * 0.5 + sin(t * 0.9) * 0.25 * (1 - W) * (1 - m), sway * -0.5 + st.hurt * 0.3); r.P('neck', 0, st.boo * 0.12, 0);
    // skating: long glides, one foot pushing out behind
    for (const q of SIDES) { const g = sin(ph + (q === 'L' ? 0 : PI)), u = max(0, g) * m; r.hoseLeg(q, 0.66, -(0.66 - r.sink - W * 0.08 - m * 0.05) + u * 0.12 + D * 0.35 * fl, lerp(0, -0.34 * u + 0.10 * m, 1) + D * SX[q] * 0.25, u * 0.5, 0.06 + u * 0.25 + st.dead * 0.8, 0.5); }
    // tray: carried on the left hand, tips with the glide, never spills until the end
    const bob = sin(t * 2.4) * 0.015 + abs(sin(ph)) * 0.03 * m, up = W * 0.14 - h * 0.06, sc = st.scare * (1 - fl), tip = bounceOut(ramp(D, 0.1, 0.7));
    r.P('tray', sway * -0.9 + D * 0.5, bob + up + (1 - sp) * 0.4 + sin(t * 22) * 0.012 * sc + st.boo * 0.25 + sin(ramp(D, 0, 0.7) * PI) * 0.5 - tip * (TY - 0.05), lean * 0.5 + h * 0.12 + D * 0.4); r.R('tray', sin(t * 19) * 0.09 * sc + D * 0.4, 0, sway * 0.6 + sin(t * 23) * 0.09 * sc + st.hurt * 0.15 + D * 5);
    arm(r, 'L', 2.95 - fl * 2, 0.42 + W * 0.05 + fl * 0.7, 0, 0.30 + W * -0.1 + sin(t * 2.4) * 0.05); r.R('haL', -1.4 * (1 - fl), 0, 0);
    arm(r, 'R', 0.25 + W * 2.3 + h * 1.2 + sc * 0.6 - sin(ph) * 0.35 * m + st.boo * 1.8, 0.35 + W * 0.3 + fl * 0.9 + sc * 0.2, 0, 1.0 - h * 0.9 - fl * 0.6 + st.joy * 0.8);
    for (let i = 0; i < 3; i++) { const n = 'd' + i; r.P(n, D * sin(i * 2.1) * 0.6, abs(sin(t * 3 + i)) * 0.012 + st.boo * 0.12 + sin(ramp(D, 0.02, 0.8) * PI) * (0.5 + i * 0.2), D * cos(i * 2.1) * 0.5); r.R(n, D * 5, 0, D * (i - 1) * 4 + sin(t * 25 + i) * 0.14 * sc); }
    r.S('d0', 1 + W * 0.5, 1 + W * 0.5, 1 + W * 0.5); if (A) r.hide('d0', 0); r.setRate('d0', 40);
    mood(r, st, { look: sin(t * 0.9) * 0.02 });
    if (D) { const f = bounceOut(ramp(D, 0.15, 0.7)); r.R('base', -f * 1.4, 0, f * 0.3); r.P('base', 0, sin(ramp(D, 0, 0.5) * PI) * 0.45 + f * 0.12, 0); }
  },
};

// ================================================================== ROULETTE BALL: a heavy ivory ball with a short temper
const BC = 0.70, BR = 0.46;
export const roly = {
  detail: 0.92,
  build(b) {
    b.bone('body', 'base', [0, BC, 0]); b.bone('head', 'body', [0, BC, 0]); b.bone('hatb', 'head', [0, BC + BR * 0.92, -0.03]);
    limbs(b, { legs: { x: 0.17, y: 0.36, L: 0.24, r: 0.055, shoe: 0.15, fx: 0.21 }, arms: { on: 'body', x: 0.43, y: 0.70, L: 0.38, r: 0.05, glove: 0.14, pose: { L: 'fist', R: 'fist' } } });
    b.add(ball(BR, 20, 14), 'head', { c: '#fff4dc', p: [0, BC, 0], gloss: 0.9 });
    const n = 14; b.add(lathe([[BR * 0.965, -0.075, 1], [BR * 1.035, -0.055, 1], [BR * 1.035, 0.055, 1], [BR * 0.965, 0.075, 1]], 28), 'head', { fc: (x, y, z) => { const k = floor((atan2(x, z) / TAU + 1) * n) % n; return k === 0 ? '#1c8a62' : k % 2 ? RED : BLACK; }, p: [0, BC - 0.17, 0], r: [0.0, 0, 0] });
    face(b, 'head', { eye: { x: 0.15, y: 0.84, z: 0.365, r: 0.125, ry: 1.3, d: 0.5, tilt: 0.28, rim: 0.013, asym: 0.92 }, brow: { x: 0.17, y: 1.035, z: 0.375, w: 0.26, h: 0.08, ry: 0.35 }, mouth: { y: 0.70, z: 0.462, w: 0.17, h: 0.11, up: 0.12, wrap: 1.2, teeth: 6 }, oh: { y: 0.64, z: 0.468, w: 0.09, h: 0.075 }, sweat: { x: 0.38, y: 1.05, z: 0.24, r: 0.045 }, wrap: 1.0 });
    b.pair(ball(1, 8, 5), 'head', { c: '#f7a08a', p: [0.31, 0.71, 0.325], s: [0.06, 0.045, 0.03], cull: FRONT });
  },
  looks: [
    { add: (b) => hat.cap(b, 'hatb', [0, BC + BR * 0.90, -0.03], 0.21, { c: RED, peak: BLACK }) },
    { k: 1.1, swap: { '#fff4dc': '#ffd061' }, add: (b) => hat.bowler(b, 'hatb', [0.03, BC + BR * 0.90, -0.03], 0.22, { c: BLACK, band: TEAL }) },
    { k: 0.94, swap: { '#fff4dc': '#8fe0d2' }, add: (b) => hat.beanie(b, 'hatb', [0, BC + BR * 0.86, -0.02], 0.22, { c: PINK, c2: GOLD }) },
  ],
  muzzle: ['body', 0, BC, 0.5], dip: 0.04,
  init(st) { st.h = newSpring(); st.k = 0; }, reset(st) { st.h.fill(0); st.k = 0; },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn, dt0 = s.data, tuck = A > 0 ? 1 : 0; st.k = st.snap ? tuck : st.k + (tuck - st.k) * (1 - Math.exp(-24 * dt)); const k = st.k;
    const hop = abs(sin(st.ph)) * 0.10 * m, roll = (dt0 && dt0.roll) || 0; r.setRate('head', 200);
    // rolls in like it was thrown onto the wheel
    const inn = 1 - outCubic(sp); r.P('base', 0, bounceOut(sp) * 0 + (1 - bounceOut(sp)) * 2.0, -inn * 1.2);
    const low = -(BC - BR) * k - W * 0.12 * (1 - k); r.P('body', 0, hop + low - r.sink, -W * 0.12);
    r.R('body', m * 0.16 - W * 0.30, sin(st.ph) * 0.18 * m, sin(st.ph) * 0.12 * m);
    r.R('head', (A ? roll : 0) - inn * 9 + (W > 0.35 ? -(W - 0.35) * (W - 0.35) * 44 : 0) * (st.joy < 0.5 ? 1 : 0), 0, 0); // winds itself up backwards, then goes
    r.Q('head', 1 + hop * 0.5 - W * 0.10 + sin(t * 3) * 0.01); r.P('hatb', 0, max(0, spring(st.h, st.boo * 0.3 + st.ow * 0.1 + hop, 240, 9, dt)) + D * 0.6, 0); if (k > 0.4) r.hide('hatb', 0); r.R('hatb', D * 4, 0, 0);
    for (const q of SIDES) { if (k > 0.5) { r.hide('th' + q, 0); r.hide('sh' + q, 0); } r.setRate('th' + q, 40); r.setRate('sh' + q, 40); }
    stroll(r, st, { leg: 0.24, sw: 0.2, hi: 0.14, sp: 0.1, wind: 0.05 });
    if (W) for (const q of SIDES) arm(r, q, 1.5 + sin(t * 30 + SX[q]) * 0.5, 0.5, 0, 1.5); else swing(r, st, { sw: 1.0, out: 0.5, bend: 1.2 });
    mood(r, st, { by: 0.045 });
    if (D) { const f = ramp(D, 0, 0.8), g = f * PI * 3; r.P('base', sin(g) * 0.7 * (1 - f), -0.25 * k, cos(g) * 0.7 * (1 - f)); r.R('head', f * 14, 0, f * 3); r.S('base', 1 - f * 0.55, 1 - f * 0.55, 1 - f * 0.55); } // spirals down into a pocket
  },
};

// ================================================================== CARD SHARK: swims under the carpet, only an ace showing
const SH = '#5fa8c4', SB = '#fff2dc';
export const shark = {
  detail: 0.95,
  build(b) {
    b.bone('mound', 'base', [0, 0, 0]); b.bone('fin', 'mound', [0, 0.08, -0.05]); b.bone('body', 'base', [0, 0.45, 0]); b.bone('head', 'body', [0, 0.45, 0.30]); b.bone('jaw', 'head', [0, 0.36, 0.45]); b.bone('tl', 'body', [0, 0.46, -0.55]); b.bone('tl2', 'tl', [0, 0.48, -0.95]);
    [[1.02, 0, 0.86, 0.03], [0.86, 0.03, 0.66, 0.10], [0.66, 0.10, 0.47, 0.23], [0.47, 0.23, 0.24, 0.32], [0.24, 0.32, 0, 0.345]].forEach(([r0, y0, r1, y1], i) => b.add(lathe([[r0, y0], [r1, y1]], 18, 0.82, 1.2), 'mound', { c: i % 2 ? '#e0702e' : '#9c2018' }));
    const FY = PI / 4.6, q = (x, y, z) => [x * cos(FY) + z * sin(FY), y, -x * sin(FY) + z * cos(FY)]; // an ace stands for the fin, turned so it reads from the front and from the side
    b.add(plate(rrect(0.62, 0.88, 0.09), 0.05, 0.012, 2), 'fin', { c: '#fffaf0', p: [0, 0.50, 0], r: [0, FY, 0], glow: 0.4 });
    for (const s of [1, -1]) { const r = [0, FY + (s < 0 ? PI : 0), 0]; b.add(plate(suit('spade', 0.42), 0.01, 0, 3), 'fin', { cull: FRONT, c: BLACK, flat: true, p: q(0, 0.62, s * 0.044), r, glow: 0.2 }); b.add(plate([[-0.06, 0], [0.06, 0], [0, 0.14]], 0.01), 'fin', { cull: FRONT, c: BLACK, p: q(0, 0.38, s * 0.044), r }); }
    const two = (x, y, z, nx, ny) => (ny < -0.15 ? SB : SH);
    b.add(blob(0.36, 0.35, 0.62, 0.88, 16, 11), 'body', { fc: two, p: [0, 0.47, -0.12] });
    b.add(tube([[0, 0.47, -0.45], [0, 0.48, -0.75], [0, 0.50, -1.02]], [0.27, 0.17, 0.09], 10, false), 'tl', { c: SH, w: (t) => ['tl', 'tl2', smooth(t / 2)] });
    b.add(plate([[0, -0.05], [0.34, 0.34], [0.26, 0.42], [0.05, 0.16], [-0.16, 0.22], [-0.24, 0.16], [-0.08, -0.04]], 0.07, 0.014), 'tl2', { c: SH, p: [0, 0.50, -1.02], r: [0, PI / 2, 0] });
    b.pair(plate([[0, 0.10], [0.42, -0.10], [0.36, -0.20], [0, -0.14]], 0.06, 0.014), 'body', { c: SH, p: [0.30, 0.36, 0.02], r: [PI / 2 - 0.3, 0, 0], mirror: true });
    // a head that is nearly all mouth
    b.add(blob(0.39, 0.27, 0.42, 0.9, 16, 9), 'head', { fc: two, p: [0, 0.57, 0.42] }); b.add(blob(0.30, 0.17, 0.30, 0.9, 12, 6), 'head', { cull: [0, -1, 0, -0.2], c: '#8d1c22', p: [0, 0.42, 0.50] });
    b.add(blob(0.34, 0.12, 0.36, 0.85, 14, 6), 'jaw', { c: SB, p: [0, 0.27, 0.42] }); b.add(blob(0.20, 0.05, 0.24, 0.9, 9, 4), 'jaw', { c: '#ff7a68', p: [0, 0.37, 0.45] });
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.36, g = lathe([[0.055, 0], [0, 0.13]], 7); b.add(g, 'head', { c: '#fffdf4', p: [sin(a) * 0.33, 0.44, 0.43 + cos(a) * 0.35], r: [PI, 0, 0], glow: 0.8 }); if (i % 2) b.add(g, 'jaw', { c: '#fffdf4', p: [sin(a) * 0.29, 0.34, 0.43 + cos(a) * 0.31], glow: 0.8 }); }
    face(b, 'head', { eye: { x: 0.155, y: 0.76, z: 0.64, r: 0.115, ry: 1.2, d: 0.55, tilt: 0.2, rim: 0.012 }, brow: { x: 0.17, y: 0.925, z: 0.68, w: 0.24, h: 0.07 }, sweat: { x: 0.36, y: 0.92, z: 0.5, r: 0.045 }, wrap: 0.8 });
    bow(b, 'jaw', [0, 0.17, 0.62], 0.11, RED, GOLD);
  },
  looks: [
    { add: (b) => { b.add(torus(0.30, 0.035, 5, 14), 'head', { c: GREEN, p: [0, 0.80, 0.42], r: [PI / 2, 0, 0], s: [1, 1.1, 1] }); const pk = new K.THREE.Shape(); pk.moveTo(-0.27, 0); pk.bezierCurveTo(-0.3, 0.32, 0.3, 0.32, 0.27, 0); pk.quadraticCurveTo(0, 0.14, -0.27, 0); b.add(plate(pk, 0.024, 0.008, 5), 'head', { c: '#4fd98a', p: [0, 0.90, 0.62], r: [PI / 2 - 0.35, 0, 0], glow: 0.5 }); } },
    { k: 1.12, swap: { [SH]: '#a06fc0' }, add: (b) => { hat.topper(b, 'head', [0.05, 0.82, 0.36], 0.19, { c: BLACK, band: GOLD, h: 1.2 }); } },
  ],
  muzzle: ['head', 0, 0.5, 0.8], dip: 0,
  init(st) { st.u = 1; st.f = 0; }, reset(st) { st.u = 1; st.f = 0; },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn, o = s.data || 0, flop = (o.flop > 0 || D > 0) ? 1 : 0, under = A || flop ? 0 : 1;
    st.u = st.snap ? under : st.u + (under - st.u) * (1 - Math.exp(-(under ? 9 : 30) * dt)); const u = st.u;
    if (u > 0.5) r.hide('body', 0); if (u < 0.35) r.hide('mound', 0); else { r.S('mound', 1 + W * 0.18, u * (1 + W * 0.45) * smooth(sp * 2), 1 + W * 0.18); }
    r.setRate('body', 40); r.setRate('mound', 40);
    const w = sin(t * 9) * (0.2 + m * 0.6); r.R('fin', 0, w * 0.12 + sin(t * 45) * 0.25 * W, sin(t * 4.5) * 0.10 * (1 + m) + sin(t * 38) * 0.12 * W); r.P('fin', 0, sin(t * 3) * 0.03 + W * 0.12, 0); if (st.scare > 0.3) r.R('fin', 0, sin(t * 40) * 0.1, 0);
    r.R('mound', 0, 0, sin(t * 4.5) * 0.06 * m);
    const ar = A ? lerp(-1.0, 0.85, A) : 0, f = flop && !D ? 1 : 0, roll = f ? PI + sin(t * 9) * 0.28 : D ? PI * outCubic(D * 1.5) * 1.0 : 0;
    r.P('body', 0, (f ? -0.08 + abs(sin(t * 9)) * 0.10 : 0) + (A ? 0.1 : 0) + sin(ramp(D, 0, 0.6) * PI) * 0.7, 0); r.R('body', ar, f * sin(t * 4.5) * 0.3 + D * 6, roll); r.Q('body', 1 + (A ? 0.06 : 0)); r.setRate('body', A ? 40 : 18);
    r.R('tl', f ? sin(t * 14) * 0.35 : 0.0, A ? sin(t * 22) * 0.5 : sin(t * 9) * 0.3, 0); r.R('tl2', f ? sin(t * 14 - 1) * 0.5 : 0, A ? sin(t * 22 - 1.2) * 0.7 : 0, 0);
    r.R('jaw', (A ? 0.75 - ramp(A, 0.75, 0.95) * 0.8 : f ? 0.35 + 0.15 * sin(t * 11) : 0.12) + D * 0.4, 0, 0); r.R('head', A ? -0.25 : 0, 0, 0); r.setRate('jaw', 40); mood(r, st, { by: 0.04 });
  },
};

// ================================================================== PRIZE WHEEL: spins itself, then does whatever it lands on
export const WEDGE = ['red', 'gold', 'red', 'green', 'red', 'gold'], WCOL = { red: '#e0382a', gold: '#f5bb3d', green: '#27b36a' };
const WY = 1.22, WR = 0.74;
export const wheelie = {
  detail: 0.94,
  build(b) {
    b.bone('torso', 'base', [0, 0.40, 0]); b.bone('head', 'torso', [0, WY, 0]); b.bone('disc', 'head', [0, WY, 0.10]); b.bone('hub', 'head', [0, WY, 0.16]); b.bone('ptr', 'head', [0, WY + WR + 0.10, 0.12]);
    limbs(b, { legs: { x: 0.24, y: 0.46, L: 0.34, r: 0.07, shoe: 0.17, fx: 0.27 }, arms: { on: 'head', x: WR + 0.06, y: WY - 0.10, L: 0.48, r: 0.055, glove: 0.16 } });
    b.add(lathe([[0, 0.36], [0.30, 0.38], [0.34, 0.50], [0.20, 0.62], [0, 0.64]], 14, 1, 0.7), 'torso', { c: WINE }); b.add(cyl(WR + 0.06, WR + 0.06, 0.20, 24, 0.03), 'head', { c: WINE, p: [0, WY, -0.02], r: [PI / 2, 0, 0] });
    b.add(torus(WR + 0.03, 0.075, 6, 24), 'head', { c: GOLD, p: [0, WY, 0.07], gloss: 0.6 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.add(ball(0.048, 6, 4), 'head', { cull: FRONT, c: '#fff3b8', p: [sin(a) * (WR + 0.03), WY + cos(a) * (WR + 0.03), 0.135], glow: 1, dyn: 2 + (i % 4) / 4 }); }
    b.add(disc(WR - 0.02, 24), 'disc', { fc: (x, y) => WCOL[WEDGE[(round(atan2(x, y) / (TAU / 6)) + 6) % 6]], p: [0, WY, 0.10], glow: 0.35 });
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) * TAU / 6, c = i * TAU / 6, x = sin(c) * 0.52, y = WY + cos(c) * 0.52, k = WEDGE[i]; b.add(bbox(0.028, WR - 0.04, 0.02, 0.006), 'disc', { cull: FRONT, c: CREAM, p: [sin(a) * WR * 0.48, WY + cos(a) * WR * 0.48, 0.108], r: [0, 0, -a] }); b.add(ball(0.04, 6, 4), 'disc', { cull: FRONT, c: CREAM, p: [sin(a) * (WR - 0.06), WY + cos(a) * (WR - 0.06), 0.115] });
      if (k === 'red') b.add(plate(suit('heart', 0.24), 0.01, 0, 3), 'disc', { cull: FRONT, c: '#fffaf0', p: [x, y, 0.112], r: [0, 0, -c], glow: 0.4 }); else if (k === 'gold') { b.add(ball(0.09, 9, 6), 'disc', { cull: FRONT, c: BLACK, p: [x, y, 0.105], s: [1, 1, 0.4] }); b.add(ball(0.035, 6, 4), 'disc', { cull: FRONT, c: '#ff8a3a', p: [sin(c) * 0.63, WY + cos(c) * 0.63, 0.11], glow: 1 }); } else { b.add(disc(0.10, 12), 'disc', { c: '#ffe07a', p: [x, y, 0.108], glow: 0.7 }); b.add(plate(suit('diamond', 0.10), 0.006, 0, 1), 'disc', { cull: FRONT, c: '#1a6a42', p: [x, y, 0.114], r: [0, 0, -c] }); } }
    b.add(blob(0.30, 0.30, 0.15, 0.95, 16, 8), 'hub', { cull: FRONT, c: CREAM, p: [0, WY, 0.10], gloss: 0.4 });
    face(b, 'hub', { eye: { x: 0.098, y: WY + 0.07, z: 0.225, r: 0.085, ry: 1.3, d: 0.4, tilt: 0.12, rim: 0.011, seg: 12 }, brow: { x: 0.11, y: WY + 0.21, z: 0.235, w: 0.16, h: 0.05 }, mouth: { y: WY - 0.055, z: 0.245, w: 0.12, h: 0.085, up: 0.25, wrap: 0.9, teeth: 5 }, oh: { y: WY - 0.11, z: 0.248, w: 0.07, h: 0.06 }, sweat: { x: 0.24, y: WY + 0.2, z: 0.2, r: 0.035 }, wrap: 0.8 });
    b.add(plate([[-0.12, 0.13], [0.12, 0.13], [0, -0.17]], 0.06, 0.016), 'ptr', { c: '#fffaf0', p: [0, WY + WR + 0.08, 0.17], glow: 0.7 });
    b.add(plate([[-0.075, 0.10], [0.075, 0.10], [0, -0.10]], 0.02, 0), 'ptr', { cull: FRONT, c: RED, p: [0, WY + WR + 0.08, 0.215], glow: 0.5 });
  },
  looks: [{ add: (b) => hat.bowler(b, 'ptr', [0, WY + WR + 0.14, 0.02], 0.22, { c: BLACK, band: RED, t: [0, 0, 0.1] }) }, { k: 1.06, swap: { [WINE]: '#1d7a78', [GOLD]: '#ff8f5a' }, add: (b) => hat.boater(b, 'ptr', [0, WY + WR + 0.14, 0.02], 0.22, { t: [0, 0, -0.1] }) }],
  muzzle: ['head', 0, WY, 0.4], dip: 0.04,
  init(st) { st.w = 0; }, reset(st) { st.w = 0; },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn, o = s.data || 0, h = strike(A, 0.12, 0.35), hop = abs(sin(st.ph)) * 0.06 * m; r.setRate('disc', 300);
    st.w = o.ang !== undefined && o.ang !== null ? o.ang : st.w; st.chase = W ? 2.5 : 0.7; st.charge = W ? 1.3 : 0.7;
    const spin = 1 - outCubic(sp); r.P('base', 0, hop + (1 - bounceOut(sp)) * 1.8, 0); r.R('torso', m * 0.08, sin(st.ph) * 0.1 * m, sin(st.ph) * 0.14 * m); r.P('torso', 0, -r.sink - W * 0.12, 0);
    r.R('head', -W * 0.10 + h * 0.18, 0, sin(t * 1.4) * 0.05 * (1 - W) + D * 0); r.Q('head', 1 - W * 0.05 + h * 0.10); r.R('disc', 0, 0, st.w + spin * 12 + D * 14);
    r.R('ptr', 0, 0, W && W < 0.62 ? abs(sin(st.w * 3)) * 0.4 : st.boo * 0.3); r.P('ptr', D * 0.4, sin(ramp(D, 0, 0.6) * PI) * 0.8 + st.boo * 0.12, D * 0.3); r.setRate('ptr', 60); r.R('hub', 0, 0, D * -4 + sin(t * 1.1) * 0.05);
    stroll(r, st, { leg: 0.34, sw: 0.2, hi: 0.13, sp: 0.12, wind: 0.12 });
    if (W || h > 0.02) { for (const q of SIDES) arm(r, q, W ? 1.9 + sin(t * 20 + SX[q]) * 0.25 : 1.2 + h * 0.6, 0.45 + h * 0.5, 0, 0.9 - h * 0.7); } else swing(r, st, { sw: 0.8, out: 0.5, bend: 1.0 });
    mood(r, st, { by: 0.03 });
    if (D) { const f = bounceOut(ramp(D, 0.15, 0.85)); r.R('base', -f * 1.45, 0, 0); r.P('base', 0, f * 0.15, 0); r.P('disc', 0, 0, sin(ramp(D, 0.2, 0.8) * PI) * 0.8); }
  },
};
