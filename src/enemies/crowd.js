// Stacker, Dealer, Dicer, Eye in the sky
import * as K from './kit.js';
import { card, arm, step, hat, bow, tache, limbs, stroll, swing, SX, SIDES, RED, INK, BLACK, CREAM, TEAL, GOLD, PINK, GREEN, WINE, CHROME } from './wear.js';
const { FRONT, SHELL, bbox, ball, blob, lathe, cyl, torus, tube, plate, rrect, suit, cap, chip, chipPaint, face, mood, stroke, eyes, glove, clamp, lerp, smooth, ramp, strike, outBack, outCubic, inCubic, bounceOut, spring, newSpring, TAU } = K;
const { sin, cos, abs, max, min, PI, floor } = Math;
export { card, arm, step, SIDES, RED, INK, BLACK, CREAM, TEAL, GOLD, PINK, GREEN };

// ================================================================== STACKER: a wobbling pile of chips with a big mouth
const SR = 0.47, N = 5, SH = 0.137, Y0 = 0.43;
export const stacker = {
  detail: 0.8334,
  build(b) {
    for (let i = 0; i < N; i++) b.bone('c' + i, 'base', [0, Y0 + (i + 0.5) * SH, 0]);
    b.bone('neck', 'base', [0, 1.115, 0]); b.bone('head', 'neck', [0, 1.115, 0]); b.bone('jaw', 'head', [0, 1.17, -0.25]); b.bone('top', 'head', [0, 1.29, -0.28]); b.bone('tongue', 'jaw', [0, 1.24, 0]); b.bone('lid', 'top', [0, 1.72, -0.05]);
    limbs(b, { legs: { x: 0.18, y: 0.47, L: 0.33, r: 0.062, shoe: 0.15, fx: 0.20 }, arms: { on: 'c3', x: 0.44, y: 0.86, L: 0.42, r: 0.054, glove: 0.15 } });
    const cols = [[TEAL, CREAM], [CREAM, RED], [TEAL, CREAM], [CREAM, RED], [TEAL, CREAM]];
    for (let i = 0; i < N; i++) { const [a, c] = cols[i], r = SR * (i === 0 ? 0.92 : 1); b.add(chip(r, SH), 'c' + i, { fc: chipPaint(r, a, c, 5), local: true, r: [0, i * TAU / 10, 0] }); }
    bow(b, 'c4', [0, 1.02, SR * 0.99], 0.10, RED, GOLD);
    b.add(chip(SR * 1.03, 0.11), 'jaw', { fc: chipPaint(SR, TEAL, CREAM, 5, '#7d1420'), p: [0, 1.175, 0], r: [0, 0.21, 0] });
    b.add(cyl(0.38, 0.38, 0.09, 12, 0.01), 'jaw', { cull: [0, 1, 0, 0.1], c: BLACK, p: [0, 1.245, -0.02] });
    b.add(blob(0.20, 0.05, 0.26, 0.9, 10, 5), 'tongue', { cull: [0, 1, 0, 0.05], c: '#ff6a5a', p: [0, 1.275, 0.14] });
    for (let i = 0; i < 3; i++) b.add(chip(SR * [1.04, 1.06, 1.03][i], 0.145), 'top', { fc: chipPaint(SR, TEAL, CREAM, 5, i === 2 ? GOLD : BLACK), p: [0, 1.37 + i * 0.143, 0], r: [0, 0.21, 0] });
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.42; b.add(bbox(0.165, 0.125, 0.05, 0.018, 0.8), 'top', { cull: SHELL, c: '#fffdf4', p: [sin(a) * 0.42, 1.29, cos(a) * 0.42], r: [0, a, PI], order: 'YXZ', glow: 0.8 }); if (i !== 1) b.add(bbox(0.15, 0.11, 0.05, 0.018, 0.8), 'jaw', { cull: SHELL, c: '#fffdf4', p: [sin(a) * 0.41, 1.245, cos(a) * 0.41], r: [0, a, 0], glow: 0.8 }); }
    face(b, 'top', { eye: { x: 0.155, y: 1.525, z: 0.455, r: 0.15, ry: 1.32, d: 0.5, tilt: 0.24, asym: 0.92, rim: 0.014 }, brow: { x: 0.18, y: 1.735, z: 0.50, w: 0.34, h: 0.10, ry: 0.28 }, sweat: { x: 0.40, y: 1.74, z: 0.36, r: 0.055 }, wrap: 0.35 });
  },
  looks: [
    { add: (b) => hat.bowler(b, 'lid', [0.06, 1.715, -0.06], 0.27) },
    { k: 1.09, swap: { [TEAL]: '#c22f3e', [RED]: '#e99a2c' }, add: (b) => hat.fez(b, 'lid', [-0.05, 1.71, -0.05], 0.27, { c: '#2a7f86' }) },
    { k: 0.92, swap: { [TEAL]: '#f0a92e', [RED]: TEAL, [GOLD]: PINK }, add: (b) => { hat.beanie(b, 'lid', [0, 1.70, -0.05], 0.27, { c: RED, c2: TEAL }); b.add(plate(suit('spade', 0.24), 0.02, 0, 3), 'c1', { cull: FRONT, c: BLACK, p: [0, 0.80, SR] }); } },
  ],
  muzzle: ['top', 0, 1.3, 0.5], dip: 0.06,
  init(st) { st.c = new Float32Array(N).fill(1); st.lag = newSpring(); st.lagz = newSpring(); st.ht = newSpring(); },
  reset(st) { st.c.fill(1); st.lag.fill(0); st.lagz.fill(0); st.ht.fill(0); },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, ph = st.ph, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn;
    const hit = strike(A, 0.18, 0.4), bob = abs(sin(ph)) * m, sway = sin(ph) * 0.17 * m;
    const lx = spring(st.lag, sway + sin(t * 1.7) * 0.035 * (1 - m) + sin(t * 9) * 0.12 * st.daze, 150, 7.5, dt), lz = spring(st.lagz, m * 0.13 - W * 0.30 + hit * 0.52 - st.hurt * 0.4 - st.joy * 0.12, 150, 8.5, dt);
    const squash = 1 + bob * 0.07 - 0.02 - W * 0.21 + hit * 0.14 + sin(t * 3.1) * 0.012 * (1 - m) + st.boo * 0.14;
    let y = Y0 * (1 - D) + bob * 0.07 - W * 0.12 - r.sink;
    for (let i = 0; i < N; i++) {
      const alive = i < 3 ? 1 : (s.hp ?? 1) > (i === 4 ? 0.66 : 0.33) ? 1 : 0;
      st.c[i] += (alive - st.c[i]) * (1 - Math.exp(-9 * dt)); if (st.snap) st.c[i] = alive;
      const v = st.c[i], k = (i + 1) / N, h = SH * v * squash, nm = 'c' + i, gone = 1 - v, a = i * 2.4;
      const cy = y + h / 2, fall = ramp(D, 0.02 * (N - i), 0.5 + 0.03 * i), fy = lerp(cy, 0.06 + (i % 2) * 0.1, bounceOut(fall));
      const drop = 1 - clamp((sp * 1.9 - i * 0.12)), dy = inCubic(drop) * 2.2; // chips rain in one by one
      r.P(nm, lx * k * k + sin(a) * (outCubic(D * 1.6) * 0.72 + gone * 0.7) + sin(t * 40 + i) * 0.014 * W, fy + dy - (Y0 + (i + 0.5) * SH), lz * k * k + cos(a) * outCubic(D * 1.6) * 0.65 + W * 0.06 * sin(k * PI));
      r.R(nm, lz * k * 0.45 + D * (i % 2 ? 0.25 : -0.2), sin(ph + i * 0.7) * 0.3 * m + D * a + i * 0.35 * sin(t * 0.7) * (1 - m) * 0.4, -lx * k * 0.8 - gone * 2 + D * ((i * 37 % 7) / 7 - 0.5) * 0.6);
      r.S(nm, max(0.001, v) * (1 + W * 0.07), max(0.001, v) * squash, max(0.001, v) * (1 + W * 0.07)); if (drop > 0.98) r.hide(nm, 0);
      y += h;
    }
    const drop = 1 - clamp(sp * 1.9 - 0.8), fall = ramp(D, 0.05, 0.7);
    r.P('neck', lx * 1.25 + sin(D * 5) * 0.1, lerp(y, 0.1, bounceOut(fall)) + inCubic(drop) * 2.4 - 1.115 + bob * 0.02, lz * 1.35 + hit * 0.12 + D * 0.25); if (drop > 0.98) r.hide('neck', 0);
    r.R('neck', lz * 0.35 - W * 0.12 - D * 0.35, sin(ph) * 0.12 * m + sin(t * 0.9) * 0.16 * (1 - m) * (1 - W), -lx * 0.9 + D * 0.35);
    const chomp = m * (0.5 + 0.5 * sin(ph * 2)) * 0.18 + (1 - m) * 0.05 * (1 + sin(t * 3)) + W * 0.68 + (A > 0 ? (A < 0.2 ? 0.8 : 0) : 0) + D * 0.5 + st.ow * 0.3 + st.joy * (0.35 + 0.2 * sin(t * 24)) + st.boo * 0.6 + st.scare * 0.10 * (1 + sin(t * 40));
    r.R('top', -chomp * 0.85, 0, 0); r.R('jaw', chomp * 0.35, 0, 0); r.P('tongue', 0, chomp * 0.05 + D * 0.03, D * 0.2 + chomp * 0.07 + st.joy * 0.12); r.setRate('top', 40); r.setRate('jaw', 40);
    const ht = spring(st.ht, bob * 0.10 + st.boo * 0.35 + st.ow * 0.12, 260, 9, dt); r.P('lid', 0, max(0, ht) + D * 0.5, -D * 0.2); r.R('lid', -ht * 0.6, 0, sin(ph) * 0.1 * m + D * 2);
    mood(r, st, { look: sin(t * 0.9) * 0.03 * (1 - m) * (1 - W), by: 0.05 });
    const fl = ramp(D, 0, 0.2);
    stroll(r, st, { leg: 0.33, sw: 0.24, hi: 0.18, z: hit * 0.12, sp: 0.09, wind: 0.10 });
    if (W || A) for (const q of SIDES) { arm(r, q, 0.15 + W * 2.5 + hit * 1.3, 0.42 + W * 0.8 - hit * 0.3, 0, 0.75 - W * 0.6 - hit * 0.4); r.R('ha' + q, 0, 0, sin(t * 26) * 0.3 * W); }
    else swing(r, st, { sw: 1.05, out: 0.42 + fl * 0.4, bend: 0.75 });
    r.P('base', 0, 0, hit * 0.18 - W * 0.09);
  },
};

// ================================================================== DEALER: a croupier on a pole who spreads a peacock tail of cards before he throws
const BLUE = '#3f9fd0', BLUE2 = '#2c6f98', SKIN = '#ffdcb4';
export const dealer = {
  detail: 0.82,
  build(b) {
    b.bone('stand', 'base', [0, 0.06, 0]); b.bone('torso', 'base', [0, 0.80, 0]); b.bone('chest', 'torso', [0, 1.0, 0]); b.bone('tails', 'torso', [0, 0.92, -0.12]); b.bone('tail', 'chest', [0, 1.02, -0.17]);
    for (let i = 0; i < 5; i++) b.bone('pf' + i, 'tail', [0, 1.02, -0.17 - i * 0.012]);
    b.bone('neck', 'chest', [0, 1.45, 0]); b.bone('head', 'neck', [0, 1.45, 0]); b.bone('skull', 'head', [0, 1.55, 0]); b.bone('visor', 'skull', [0, 1.90, 0.08]);
    limbs(b, { arms: { on: 'chest', x: 0.33, y: 1.34, L: 0.58, r: 0.072, r1: 0.056, glove: 0.135, c: '#fff6e2' } });
    for (const s of SIDES) b.add(torus(0.074, 0.018, 4, 9), 'sh' + s + 0, { c: RED, p: [0.33 * SX[s], 1.22, 0], r: [PI / 2, 0, 0] });
    b.bone('ace', 'haR', [-0.33, 0.58, 0.05]); b.bone('hand', 'haL', [0.33, 0.58, 0.05]);
    // castors and a bendy pole
    b.add(lathe([[0, 0.07], [0.33, 0.07, 1], [0.36, 0.11], [0.29, 0.17], [0.07, 0.24]], 14), 'stand', { c: GOLD, gloss: 0.5 }); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; b.add(ball(0.06, 6, 5), 'stand', { c: BLACK, p: [sin(a) * 0.27, 0.06, cos(a) * 0.27] }); }
    b.add(tube([0.18, 0.3, 0.42, 0.54, 0.66, 0.78].map((y) => [0, y, 0]), Array(6).fill(0.052), 7, false), 'stand', { c: BLACK, w: (t) => ['stand', 'torso', smooth(t / 5)] });
    b.add(lathe([[0, 0.70], [0.15, 0.70], [0.29, 0.78], [0.27, 0.90], [0.225, 1.0], [0.27, 1.14], [0.335, 1.28], [0.33, 1.37], [0.21, 1.44], [0.08, 1.47]], 16, 1.12, 0.76), 'chest', { c: BLUE });
    b.add(blob(0.15, 0.27, 0.09, 0.9, 10, 6), 'chest', { cull: FRONT, c: '#fff6e2', p: [0, 1.20, 0.19], r: [-0.12, 0, 0], glow: 0.3 }); for (let i = 0; i < 2; i++) b.add(ball(0.024, 6, 4), 'chest', { cull: FRONT, c: BLACK, p: [0, 1.24 - i * 0.11, 0.285] });
    b.pair(plate([[0.09, 1.42], [0.23, 1.37], [0.25, 1.24], [0.19, 1.25], [0.04, 0.95], [0.02, 0.95], [0.13, 1.22]], 0.05, 0.012), 'chest', { cull: SHELL, c: BLACK, p: [0, 0, 0.235], r: [0, 0.22, 0], mirror: true });
    bow(b, 'chest', [0, 1.41, 0.26], 0.085, RED);
    b.pair(plate([[0.01, 0.94], [0.23, 0.92], [0.18, 0.42], [0.10, 0.32], [0.03, 0.46]], 0.025, 0.012), 'tails', { c: BLUE2, p: [0, 0, -0.17], r: [0.12, -0.35, 0], mirror: true });
    b.add(cyl(0.085, 0.08, 0.16, 8), 'neck', { c: SKIN, p: [0, 1.49, 0] });
    // a big egg of a head under a green visor
    b.add(blob(0.265, 0.285, 0.255, 0.92, 14, 9), 'skull', { c: SKIN, p: [0, 1.80, 0] }); b.pair(ball(1, 7, 5), 'skull', { c: SKIN, p: [0.27, 1.78, 0], s: [0.05, 0.08, 0.05] });
    b.add(ball(1, 9, 6), 'skull', { c: '#f28b6b', p: [0, 1.735, 0.27], s: [0.075, 0.06, 0.08] });
    face(b, 'skull', { eye: { x: 0.098, y: 1.83, z: 0.215, r: 0.088, ry: 1.25, d: 0.5, tilt: 0.2, rim: 0.011, seg: 12, asym: 0.92 }, brow: { x: 0.12, y: 1.945, z: 0.262, w: 0.20, h: 0.055 }, oh: { y: 1.61, z: 0.232, w: 0.075, h: 0.055 }, sweat: { x: 0.27, y: 1.98, z: 0.16, r: 0.04 }, wrap: 1.2 });
    b.add(torus(0.262, 0.036, 5, 16), 'visor', { c: GREEN, p: [0, 1.945, -0.01], r: [PI / 2 - 0.12, 0, 0], s: [1, 1, 1.2] });
    const peak = new K.THREE.Shape(); peak.moveTo(-0.27, 0); peak.bezierCurveTo(-0.32, 0.36, 0.32, 0.36, 0.27, 0); peak.quadraticCurveTo(0, 0.18, -0.27, 0);
    b.add(plate(peak, 0.024, 0.008, 5), 'visor', { c: '#4fd98a', p: [0, 1.965, 0.09], r: [PI / 2 + 0.06, 0, 0], s: [1.1, 1.0, 1], glow: 0.55 });
    for (let i = 0; i < 5; i++) { const p = [0, 1.64, -0.17 - i * 0.012], n = 'pf' + i; b.add(plate(rrect(0.36, 0.52, 0.07), 0.012, 0, 2), n, { c: '#fffaf0', p, glow: 0.3 }); b.add(plate(rrect(0.29, 0.44, 0.05), 0.006, 0, 1), n, { cull: FRONT, c: RED, p: [0, 1.64, p[2] + 0.009], glow: 0.3 }); b.add(plate(suit(i % 2 ? 'diamond' : 'spade', 0.21), 0.006, 0, 2), n, { cull: FRONT, c: i % 2 ? '#fffaf0' : BLACK, p: [0, 1.71, p[2] + 0.015], glow: 0.3 }); }
    card(b, 'ace', { p: [-0.33, 0.47, 0.07], r: [0, PI, PI], w: 0.27, kind: 'heart', glow: 0.5, pip: 0.75 }); card(b, 'hand', { p: [0.33, 0.49, 0.07], r: [0, PI, PI + 0.2], w: 0.22, kind: 'spade', pip: 0.7, back: false });
  },
  looks: [
    { add: (b) => { tache(b, 'skull', [0, 1.675, 0.262], 0.19); b.add(cap(0.275, 1.2, 12, 4), 'skull', { c: BLACK, p: [0, 1.82, -0.02], r: [-0.5, 0, 0], gloss: 0.6 }); } },
    { k: 0.95, swap: { [BLUE]: '#c93a4c', [BLUE2]: '#7f1c30', [GREEN]: '#c98a2b', '#4fd98a': '#ffd45c' }, add: (b) => { tache(b, 'skull', [0, 1.665, 0.262], 0.20, '#fffaf0', -0.7); b.pair(blob(0.07, 0.10, 0.10, 0.9, 8, 5), 'skull', { c: '#fffaf0', p: [0.25, 1.75, -0.02] }); } },
    { k: 1.06, swap: { [BLUE]: '#2b2f33', [BLUE2]: '#e0567c', [GREEN]: WINE, '#4fd98a': '#ff7fa5', [SKIN]: '#d99a68', '#f28b6b': '#b8643f' }, add: (b) => { b.add(blob(0.20, 0.15, 0.17, 0.9, 10, 6), 'skull', { c: BLACK, p: [0, 2.08, 0.05], gloss: 0.6 }); b.add(cap(0.275, 1.25, 12, 4), 'skull', { c: BLACK, p: [0, 1.82, -0.02], r: [-0.4, 0, 0] }); b.add(stroke([[-0.05, 1.665], [0, 1.68], [0.05, 1.665]], 0.02, 0.262), 'skull', { c: BLACK }); } },
  ],
  muzzle: ['ace', -0.33, 0.47, 0.1], dip: 0.03,
  init(st) { st.a = newSpring(); st.b = newSpring(); st.f = newSpring(); st.hd = 0; st.hz = 0; }, reset(st) { st.a.fill(0); st.b.fill(0); st.f.fill(0); st.hd = st.hz = 0; },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn, h = strike(A, 0.16, 0.5);
    const lean = spring(st.a, m * 0.26, 60, 6, dt), sway = spring(st.b, sin(t * 1.3) * 0.07 + st.hurt * 0.25, 60, 5.5, dt);
    const fl = sin(t * 2.2) * 0.03 + 0.03, limp = ramp(D, 0, 0.35);
    r.P('base', sway * 0.4, fl * (1 - D) + (1 - outBack(sp, 1.2)) * -2.0, 0); r.R('base', lean * 0.55, (1 - outCubic(sp)) * -9, -sway * 0.5);
    r.P('torso', 0, -r.sink * 1.5 - W * 0.08, 0); r.R('stand', -lean * 0.5 + sin(t * 2.2 - 1) * 0.03, 0, sway * 0.6 + sin(t * 5) * 0.03 * m); r.setRate('stand', 8);
    r.R('torso', lean * 0.2 - W * 0.22 + h * 0.5, -W * 0.35 + h * 0.4 + sin(t * 1.1) * 0.08, 0); r.Q('torso', 1.02 - st.dip * 0.05 + sin(t * 2.2 + 0.6) * 0.012 - W * 0.05 + h * 0.08);
    r.R('tails', -m * 0.6 - sin(t * 3) * 0.06 * (1 + m) - h * 0.5 + W * 0.2, 0, sin(t * 2.3) * 0.05); r.setRate('tails', 7);
    // the tell: the tail opens card by card, holds wide, and snaps shut as they fly
    const o = spring(st.f, D ? 0 : h > 0.05 ? -0.05 : W ? smooth(W * 1.5) : 0.14 + sin(t * 1.6) * 0.03 + st.joy * 0.4, 240, 13, dt); r.S('tail', 0.78 + o * 0.42, 0.78 + o * 0.42, 1); r.P('tail', 0, o * 0.10 - 0.02, 0); r.setRate('tail', 40);
    for (let i = 0; i < 5; i++) { r.R('pf' + i, sin(t * 30 + i) * 0.03 * W, 0, (2 - i) * (0.10 + o * 0.42) + D * (i - 2) * 1.4); r.setRate('pf' + i, 40); if (D > 0.12) r.hide('pf' + i, 0); }
    const cl = floor(t * 1.4), tick = t * 1.4 - cl, h1 = ((cl * 7) % 5 - 2) * 0.16, h2 = ((cl * 3) % 5 - 2) * 0.09, keep = (1 - max(W, h)) * (1 - st.joy);
    st.hd = h1 * keep; st.hz = (h2 + (tick < 0.12 ? 0.05 : 0)) * keep; r.setRate('neck', 34);
    const pop = ramp(D, 0.02, 0.45); // the head flies off like a cork and drops back
    r.R('neck', -lean * 0.4 + W * 0.18 - h * 0.1 + D * 1.2 - st.joy * 0.25, st.hd + W * 0.2 - h * 0.4 + D * 5, st.hz + W * 0.12 + st.hurt * 0.4 + D * 0.7);
    r.P('neck', D * 0.5, sin(pop * PI) * 0.95 - bounceOut(ramp(D, 0.35, 0.9)) * 1.15 + st.boo * 0.12, D * 0.25);
    r.R('visor', D * -0.5 + st.hurt * -0.35 - st.boo * 0.5, 0, 0); r.P('visor', 0, st.boo * 0.10, 0); mood(r, st, { look: st.hd * 0.06 });
    const up = max(W, A > 0 && A < 0.1 ? 1 : 0), sc = st.scare * (1 - limp) * (1 - up) * (1 - h);
    arm(r, 'L', 0.62 + sin(t * 2.4) * 0.05 + W * 0.25 - limp * 0.5 + sc * 1.5 + st.boo * 1.6, 0.28 + W * 0.3 + h * 0.6 + sc * 0.2, 0, 1.45 - limp * 1.3 - h * 0.5 - sc * 0.6 + st.joy * 0.4); r.R('haL', -0.80 + W * 0.2 + limp * 0.7, 0, 0);
    arm(r, 'R', 0.45 - sin(t * 2.4) * 0.05 + up * 2.1 + h * 1.05 - limp * 0.45 + sc * 1.5 + st.boo * 1.6, 0.32 + up * 0.45 - h * 0.1 + sc * 0.2, up * -0.2, 1.35 + up * 0.35 - h * 1.25 - limp * 1.25 - sc * 0.6 + st.joy * 0.5);
    r.R('haR', -0.85 + up * 1.9 + h * 0.9, 0, 0); r.R('ace', -0.1 + sin(t * 40) * 0.05 * W, 0, 0); r.S('ace', 1 + W * 0.55, 1 + W * 0.55, 1); if (A > 0.13 && A < 0.8) r.hide('ace', 0); r.setRate('ace', 40);
    if (D) { const f = bounceOut(ramp(D, 0.2, 0.75)); r.R('base', -f * 1.45, outCubic(D * 2.2) * TAU * 2, f * 0.15); r.P('base', 0, f * 0.2, 0); r.R('shL', f * -0.5, 0, f * 1.1); r.R('shR', f * -0.5, 0, f * -1.2); }
  },
};

// ================================================================== DICER: an angry die with a lit fuse
const BONE = '#fff0d0';
export const dicer = {
  detail: 0.92,
  build(b) {
    b.bone('head', 'base', [0, 0, 0]); b.bone('cube', 'head', [0, 0.55, 0]); b.bone('arms', 'head', [0, 0.52, 0]); b.bone('fuse', 'arms', [0.05, 1.06, -0.05]);
    const H = 0.53, q = 0.25;
    b.add(bbox(H * 2, H * 2, H * 2, 0.14), 'cube', { c: BONE, p: [0, 0.55, 0] });
    const pip = (x, y, z, ax, r = 0.115) => { const d = ax === 1 ? Math.sign(y) : Math.sign(ax ? z : x); b.add(cap(1, PI / 2, 12, 2), 'cube', { c: RED, p: [x, 0.55 + y, z], s: [r, 0.022, r], r: ax === 0 ? [0, 0, -d * PI / 2] : ax === 2 ? [d * PI / 2, 0, 0] : [d < 0 ? PI : 0, 0, 0], glow: 0.25 }); };
    for (const [u, v] of [[-q, -q], [-q, q], [q, -q], [q, q]]) pip(u, H, v, 1); for (const [u, v] of [[-q, -q], [q, q]]) pip(u, -H, v, 1, 0.13);
    for (const [u, v] of [[-q, -q], [-q, q], [q, -q], [q, q]]) pip(H, u, v, 0); for (const [u, v] of [[-q, -q], [0, 0], [q, q]]) pip(-H, u, v, 0, 0.125); for (const u of [-q, 0, q]) for (const v of [-0.17, 0.17]) pip(v, u, -H, 2);
    face(b, 'cube', { eye: { x: 0.175, y: 0.675, z: H, r: 0.158, ry: 1.3, d: 0.42, tilt: 0.05, asym: 0.9, rim: 0.018 }, brow: { x: 0.215, y: 0.90, z: H + 0.06, w: 0.42, h: 0.125, ry: 0 }, mouth: { y: 0.36, z: H + 0.012, w: 0.29, h: 0.16, up: -0.42, teeth: 6 }, oh: { y: 0.29, z: H + 0.014, w: 0.15, h: 0.12 }, sweat: { x: 0.46, y: 0.92, z: 0.50, r: 0.06 } });
    b.add(tube([[0.05, 1.05, -0.05], [0.07, 1.17, -0.06], [0.14, 1.27, -0.06], [0.24, 1.30, -0.05]], [0.045, 0.038, 0.036, 0.034], 6, false), 'fuse', { c: '#c9a06a' }); b.add(ball(0.075, 7, 5), 'fuse', { c: '#ffd24a', p: [0.27, 1.30, -0.05], glow: 1.6, dyn: 1 }); b.add(torus(0.075, 0.03, 4, 9), 'fuse', { c: BLACK, p: [0.05, 1.075, -0.05], r: [PI / 2, 0, 0] });
    limbs(b, { arms: { on: 'arms', x: 0.51, y: 0.55, L: 0.36, r: 0.055, glove: 0.155 } });
  },
  looks: [{}, { k: 0.93, swap: { [BONE]: '#d2392c', [RED]: '#fff6e2' } }, { k: 1.05, swap: { [BONE]: '#2aa79b', [RED]: '#ffe39a' } }],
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
    const qn = floor(a / (PI / 2) + 0.5); if (qn !== st.pq) { st.pq = qn; if (rolling) st.land[1] -= 3.0; } // thump every time a face lands
    const land = spring(st.land, 0, 420, 15, dt), idle = (1 - st.mv) * (1 - W) * (1 - D) * (rolling ? 0 : 1);
    const rock = idle * (sin(t * 2.1) * 0.06 + max(0, sin(t * 0.8)) ** 8 * sin(t * 16) * 0.07), shk = W * W * 0.045, a2 = a - W * 0.34;
    const hop = D ? sin(min(1, D * 1.7) * PI) * 0.8 : 0, dr = D ? -TAU * outCubic(D * 1.6) - 0.30 * ramp(D, 0.55, 0.7) : 0;
    const roll = a2 + dr, up = 0.40 * (abs(cos(roll)) + abs(sin(roll)) - 1) + 0.41 * (abs(cos(rock)) + abs(sin(rock)) - 1);
    const drop = 1 - clamp(sp * 1.5), sq = 1 + land * 1.3 - W * 0.16 * (1 - W * 0.5) + idle * sin(t * 4.2) * 0.02 - (sp < 1 ? max(0, sin(clamp((sp - 0.62) / 0.38) * PI)) * 0.32 : 0) - st.dip * idle * 0.05 - ramp(D, 0.55, 0.66) * 0.52 + sin(ramp(D, 0.66, 0.95) * PI * 3) * 0.10 * (1 - D);
    r.P('cube', sin(t * 71) * shk + rock * 0.4, up + hop + inCubic(drop) * 4, cos(t * 57) * shk - W * 0.14 + st.hurt * -0.10); r.R('cube', roll + drop * 5, 0, rock + sin(t * 63) * W * 0.05 + drop * 3); r.setRate('cube', rolling ? 400 : 60);
    r.Q('base', sq); const g = 1 + W * 0.13; r.S('base', g, g, g); r.setRate('base', 50); mood(r, st, { look: idle * sin(t * 0.8) * 0.04, by: 0.05 });
    r.hide('arms', rolling || st.spawn < 0.97 ? 0 : 1); r.P('fuse', 0, up + hop, -W * 0.14); r.S('fuse', 1, 1 - W * 0.45, 1); r.R('fuse', 0, sin(t * 3) * 0.2, sin(t * 5) * 0.12); st.charge = 0.8 + 0.7 * (sin(t * (10 + W * 50)) > 0 ? 1 : 0);
    for (const q of SIDES) { const d = SX[q]; arm(r, q, 0.2 + W * (1.7 + sin(t * 30) * 0.4) + D * 0.5 + st.scare * idle * 2 + st.boo * 2, 0.55 - W * 0.1 + D * 1.2 + st.dip * 0.12, 0, 0.9 + W * 0.5 - D * 0.8 + st.joy * 0.6); r.P('sh' + q, 0, up * 0.5 + hop, 0); }
    st.glow = W * 0.6;
  },
};

// ================================================================== EYE IN THE SKY
export const eye = {
  detail: 0.92,
  build(b) {
    b.bone('body', 'base', [0, 0.45, 0]); b.bone('head', 'body', [0, 0.45, 0]); b.bone('globe', 'head', [0, 0.45, 0]); b.bone('iris', 'globe', [0, 0.45, 0.30]); b.bone('pupil', 'globe', [0, 0.45, 0.33]);
    b.bone('lidU', 'head', [0, 0.45, 0]); b.bone('lidD', 'head', [0, 0.45, 0]); b.bone('fan', 'body', [0, 0.82, 0]); b.bone('chain', 'body', [0, 0.10, -0.05]); b.bone('chain2', 'chain', [0, 0.0, -0.05]); b.bone('dz', 'globe', [0, 0.45, 0.37]); b.bone('veins', 'globe', [0, 0.45, 0]);
    const R = 0.36, L = 0.392, BR = GOLD;
    b.add(ball(R, 18, 10), 'globe', { c: '#ffffff', p: [0, 0.45, 0], glow: 0.9 });
    const ring = (sz, c, o, glow, dyn) => { const th = Math.asin(sz), pts = []; for (let i = 0; i <= 2; i++) { const a = lerp(th, 0, i / 2); pts.push([sin(a) * (R + o), cos(a) * (R + o)]); } b.add(lathe(pts, 20), 'iris', { c, p: [0, 0.45, 0], r: [PI / 2, 0, 0], glow, dyn }); };
    ring(0.66, BLACK, 0.004, 0, 0); ring(0.60, '#ff4a26', 0.010, 1, 1);
    b.add(K.pie(0.52, 0.95, 0.75, 20, 3), 'pupil', { c: BLACK, p: [0, 0.45, 0.004], s: [R + 0.015, R + 0.015, R + 0.015] });
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.4, z = (k) => R * Math.sqrt(1 - k * k), P = (k, o) => [cos(a + o) * R * k, 0.45 + sin(a + o) * R * k, z(k) + 0.012]; b.add(tube([P(0.94, 0), P(0.84, 0.14), P(0.76, -0.02)], [0.010, 0.009, 0.004], 4, false), 'veins', { c: RED }); }
    // brass lids and one thick furious brow
    b.add(cap(L + 0.03, PI / 2, 18, 5), 'lidU', { c: BR, p: [0, 0.45, 0], gloss: 0.5 }); b.add(torus(L + 0.022, 0.030, 5, 20), 'lidU', { c: BLACK, p: [0, 0.45, 0], r: [PI / 2, 0, 0] });
    b.add(cap(L + 0.028, 1.12, 16, 3), 'lidD', { c: BR, p: [0, 0.45, 0], r: [PI, 0, 0] }); b.add(torus(0.905 * (L + 0.028), 0.026, 5, 18), 'lidD', { c: BLACK, p: [0, 0.45 - 0.436 * (L + 0.028), 0], r: [PI / 2, 0, 0] });
    b.bone('browL', 'lidU', [0.145, 0.54, L + 0.04]); b.bone('browR', 'lidU', [-0.145, 0.54, L + 0.04]); for (const s of SIDES) b.add(bbox(0.36, 0.115, 0.11, 0.04), 'brow' + s, { c: BLACK, p: [0.145 * SX[s], 0.54, L + 0.04], r: [0, 0.32 * SX[s], 0.42 * SX[s]] });
    b.add(lathe([[0.22, 0.81], [0.19, 0.86], [0.08, 0.88], [0.06, 0.93]], 12), 'body', { c: RED });
    b.add(lathe([[0, 0.90], [0.13, 0.905], [0.14, 0.93], [0.10, 0.97], [0, 0.995]], 12), 'fan', { c: BLACK, gloss: 0.6 }); b.add(ball(0.05, 8, 5), 'fan', { c: RED, p: [0, 1.01, 0] });
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3; b.add(blob(0.27, 0.022, 0.10, 0.8, 9, 4), 'fan', { c: '#ffedc8', p: [cos(a) * 0.36, 0.935, -sin(a) * 0.36], r: [0.2, a, 0], order: 'YXZ', glow: 0.35 }); }
    b.add(tube([[0, 0.08, -0.05], [0, 0.0, -0.05], [0, -0.09, -0.05]], [0.016, 0.016, 0.016], 4, false), 'chain', { c: BLACK, w: (t) => ['chain', 'chain2', smooth(t - 0.5)] }); b.add(ball(0.06, 8, 6), 'chain2', { c: RED, p: [0, -0.12, -0.05], gloss: 0.6 });
    limbs(b, { arms: { on: 'body', x: 0.40, y: 0.40, L: 0.36, r: 0.042, glove: 0.125 } });
    const c = []; for (let i = 0; i <= 18; i++) { const t = i * 0.95, k = 0.02 + i * 0.011; c.push([cos(t) * k, 0.45 + sin(t) * k]); } b.add(stroke(c, 0.035, 0.385), 'dz', { c: BLACK });
  },
  looks: [
    { add: (b) => { bow(b, 'body', [0, 0.02, 0.24], 0.09, RED); } },
    { k: 0.93, swap: { [GOLD]: '#e0567c', '#ff4a26': '#1fae9f' }, add: (b) => b.pair(tube([[0.30, 0.53, 0.30], [0.42, 0.62, 0.34], [0.50, 0.74, 0.34]], [0.022, 0.018, 0.006], 5, false), 'lidU', { c: BLACK, mirror: true }) },
    { k: 1.05, swap: { [GOLD]: '#2f8f8a' }, add: (b) => { tache(b, 'body', [0, 0.10, 0.40], 0.26); } },
  ],
  muzzle: ['globe', 0, 0.45, 0.42],
  init(st) { st.cx = newSpring(); st.cz = newSpring(); st.bk = newSpring(); st.fan = 0; st.fv = 14; st.dl = newSpring(); }, reset(st) { st.cx.fill(0); st.cz.fill(0); st.bk.fill(0); st.dl.fill(0); st.fan = 0; st.fv = 14; },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn, given = s.data && s.data.charge;
    const ch = given != null ? +given || 0 : W, h = strike(A, 0.08, 0.5), dz = D > 0.02 || st.daze > 0.35 ? 1 : 0;
    st.fv += ((D ? 1.5 : 15 + m * 8 + ch * 22) - st.fv) * (1 - Math.exp(-4 * dt)); st.fan += st.fv * dt; r.R('fan', D * 0.3, st.fan, 0); r.setRate('fan', 500); if (D) r.P('fan', 0, D * 1.1, 0); // the propeller leaves without him
    const bank = spring(st.bk, m * 0.30 + W * -0.16 - h * 0.45, 70, 7, dt);
    r.P('body', sin(t * 1.7) * 0.06 * (1 - ch), sin(t * 2.9) * 0.05 + sin(t * 60) * 0.012 * ch + (1 - outBack(sp, 1.4)) * 2.4 + inCubic(D) * -0.9 + sin(D * 9) * 0.25 * D, -h * 0.22 - ch * 0.05); if (D) r.P('body', sin(D * 22) * 0.45 * D, 0, cos(D * 17) * 0.25 * D);
    r.R('body', bank + D * 0.9, (1 - outCubic(sp)) * 7 + D * 7, sin(t * 1.7) * 0.09 * (1 - ch) + st.hurt * 0.4 + D * 0.7); r.Q('body', 1 + sin(t * 2.9 + 1) * 0.02 + h * 0.12 - ch * 0.06);
    const k = floor(t * (1.1 + st.scare * 3)), sx = (((k * 5) % 7) / 3 - 1) * 0.42, sy = (((k * 3) % 5) / 2 - 1) * 0.2, free = (1 - max(ch, h)) * (1 - m * 0.7) + st.scare * 0.4;
    r.R('globe', sy * free - bank * 0.8 + D * -0.5, sx * free, 0); r.setRate('globe', 22);
    const dl = spring(st.dl, ch * 0.32 + h * 0.12 + sin(t * 2.3) * 0.03 - st.scare * 0.25, 240, 12, dt);
    r.S('iris', 1 + dl * 0.3, 1 + dl * 0.3, 1); const pu = (1.0 - ch * 0.55 + h * 0.55 - st.dip * 0.06) * (1 - 0.45 * max(st.scare, st.boo)); r.S('pupil', pu, pu, 1); r.R('pupil', 0, 0, -ch * 5 - h * 3); st.charge = 0.55 + ch * 1.0 + h * 0.8 + sin(t * 45) * 0.15 * ch;
    r.hide('dz', dz); r.setRate('dz', 60); if (dz) { r.hide('pupil', 0); r.R('dz', 0, 0, t * 7 % TAU); } r.hide('veins', st.scare > 0.3 || ch > 0.5 ? 1 : 0);
    const bl = 1 - st.blink, ow = st.ow > 0.3 ? 1 : 0, jo = st.joy, open = 0.46 - m * 0.05 - ch * 0.02 + h * 0.3 + D * 0.45 + st.scare * 0.22 + st.boo * 0.4;
    r.R('lidU', -open + bl * 0.75 + ow * 0.72 + jo * 0.42, 0, 0); r.R('lidD', 0.16 + ch * -0.24 + h * 0.2 - bl * 0.45 + D * 0.15 - ow * 0.6 - jo * 0.55, 0, 0); r.setRate('lidU', 45); r.setRate('lidD', 45);
    const up = max(st.scare, st.boo, jo, dz); for (const q of SIDES) { const d = SX[q]; r.R('brow' + q, 0, 0, d * (ch * 0.12 - up * 0.85)); r.P('brow' + q, 0, up * 0.09 - ch * 0.02, 0); }
    for (const q of SIDES) { arm(r, q, 0.2 - m * 0.9 + ch * 1.6 - h * 1.9 + D * 1.2 + st.scare * 1.6 * (1 - ch) + st.boo * 1.8, 0.55 + st.dip * 0.35 - ch * 0.35 + h * 0.7 + D * 0.8, 0, 0.8 - m * 0.4 + ch * 0.8 - D * 0.6 + jo * 0.6); r.R('ha' + q, 0, 0, sin(t * 28) * 0.2 * ch); }
    r.R('chain', spring(st.cx, -m * 0.7 - bank * 0.8 - h * 1.1, 46, 3.2, dt), 0, spring(st.cz, -sin(t * 1.7) * 0.25 - st.hurt * 0.8, 46, 3.2, dt)); r.R('chain2', st.cx[1] * 0.05, 0, st.cz[1] * 0.05);
  },
};
