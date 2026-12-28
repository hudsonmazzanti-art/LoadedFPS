// Golden guests: Golden Piggy, the lucky ducks, Bubbly
import * as K from './kit.js';
import { arm, hat, bow, tache, limbs, stroll, swing, SX, SIDES, RED, BLACK, CREAM, TEAL, GOLD, PINK, GREEN, WINE, CHROME } from './wear.js';
const { FRONT, SHELL, bbox, ball, blob, lathe, cyl, torus, tube, plate, rrect, suit, disc, face, mood, stroke, clamp, lerp, smooth, ramp, strike, outBack, outCubic, bounceOut, spring, newSpring, TAU } = K;
const { sin, cos, abs, max, min, PI } = Math, AU = '#ffc83a', AU2 = '#ff9f2e';

export const pig = {
  detail: 1,
  build(b) {
    b.bone('body', 'base', [0, 0.62, 0]); b.bone('head', 'body', [0, 0.72, 0.34]); b.bone('snout', 'head', [0, 0.68, 0.66]); b.bone('tail', 'body', [0, 0.72, -0.52]);
    b.add(K.soft([K.L([0, 0.64, -0.08], [0.47, 0.43, 0.52]), ...[[0.25, 0.27], [-0.25, 0.27], [0.25, -0.29], [-0.25, -0.29]].map(([x, z]) => K.S([[x, 0.42, z], [x, 0.30, z]], [0.17, 0.13]))], { cell: 0.105, melt: 0.10 }), 'body', { c: AU }); b.add(bbox(0.10, 0.02, 0.30, 0.005), 'body', { c: BLACK, p: [0, 1.045, -0.06] });
    ['a', 'b', 'c', 'd'].forEach((n, i) => { const x = i % 2 ? -0.25 : 0.25, z = i < 2 ? 0.27 : -0.29; b.bone('l' + n, 'body', [x, 0.36, z]); b.add(lathe([[0, 0.02], [0.12, 0.02, 1], [0.13, 0.10, 1], [0.11, 0.12], [0.13, 0.36]], 9), 'l' + n, { fc: (X, y) => (y < 0.10 ? BLACK : AU), p: [x, 0, z] }); });
    b.add(K.soft([K.L([0, 0.84, 0.40], [0.29, 0.25, 0.25]), ...[1, -1].map((s) => K.L([0.15 * s, 0.67, 0.44], [0.19, 0.16, 0.20]))], { cell: 0.095, melt: 0.10 }), 'head', { c: AU }); b.pair(plate([[0, 0], [0.20, 0.03], [0.24, 0.24], [0.06, 0.18]], 0.05, 0.014), 'head', { c: AU2, p: [0.13, 0.98, 0.40], r: [0.3, -0.3, -0.1], mirror: true });
    b.add(cyl(0.15, 0.14, 0.14, 12, 0.03), 'snout', { c: PINK, p: [0, 0.70, 0.69], r: [PI / 2, 0, 0] }); b.pair(ball(1, 6, 4), 'snout', { cull: FRONT, c: BLACK, p: [0.05, 0.71, 0.755], s: [0.024, 0.042, 0.02] });
    face(b, 'head', { eye: { x: 0.13, y: 0.90, z: 0.585, r: 0.09, ry: 1.3, d: 0.5, tilt: 0.25, rim: 0.011, seg: 12 }, brow: { x: 0.14, y: 1.045, z: 0.60, w: 0.16, h: 0.045, a: -0.3 }, oh: { y: 0.565, z: 0.665, w: 0.08, h: 0.055 }, sweat: { x: 0.33, y: 1.0, z: 0.45, r: 0.04 }, wrap: 0.8 });
    b.add(tube([0, 1, 2, 3, 4, 5, 6].map((i) => [sin(i * 1.5) * 0.07, 0.72 + cos(i * 1.5) * 0.07, -0.55 - i * 0.03]), Array(7).fill(0.026), 6, true), 'tail', { c: PINK });
    for (const s of SIDES) { b.bone('wg' + s, 'body', [0.36 * SX[s], 0.92, -0.05]); const wx = SX[s]; b.add(K.soft([0, 1, 2].map((i) => K.S([[0.34 * wx, 0.92, -0.05 - i * 0.03], [(0.62 - i * 0.05) * wx, 1.10 - i * 0.05, -0.02 - i * 0.10], [(0.88 - i * 0.12) * wx, 1.24 - i * 0.12, 0.0 - i * 0.15]], [0.07, 0.085, 0.045], { id: i })), { cell: 0.075 }), 'wg' + s, { c: '#fffaf0', glow: 0.1, gloss: -1 }); } // three feathers, one wing
  },
  looks: [{ add: (b) => hat.topper(b, 'head', [0.08, 1.06, 0.36], 0.13, { c: BLACK, band: RED, h: 1.4, t: [-0.1, 0, -0.25] }) }],
  muzzle: ['head', 0, 0.7, 0.8], dip: 0.05, init(st) { st.a = newSpring(); }, reset(st) { st.a.fill(0); },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, D = st.dead, sp = st.spawn, ph = st.ph, g = abs(sin(ph)) * m, w = s.air ? 34 : 9 + m * 9, y = spring(st.a, g * 0.2 + st.boo * 0.2, 200, 12, dt);
    r.P('base', 0, (1 - bounceOut(sp)) * 3 + y + st.joy * 0.05, 0); r.R('body', sin(ph * 2) * 0.14 * m, 0, sin(ph) * 0.08 * m); r.Q('body', 1 + sin(t * 3) * 0.02 + g * 0.08 - st.hurt * 0.1);
    ['a', 'b', 'c', 'd'].forEach((n, i) => { r.R('l' + n, sin(ph + (i < 2 ? 0 : 2.2) + (i % 2) * 0.5) * 0.9 * m + D * (i < 2 ? -1 : 1), 0, 0); });
    r.R('head', sin(t * 2.3) * 0.07 - m * 0.1, sin(t * 1.1) * 0.25 * (1 - m), sin(ph) * 0.1 * m); r.S('snout', 1 + 0.08 * sin(t * 8), 1 - 0.08 * sin(t * 8), 1); r.R('tail', 0, 0, sin(t * 12) * 0.6);
    for (const q of SIDES) { r.R('wg' + q, 0, 0, SX[q] * (0.25 + sin(t * w) * 0.6)); r.setRate('wg' + q, 60); } mood(r, st);
    if (D) { const f = ramp(D, 0, 0.7); r.S('body', 1 + f * 0.35, 1 + f * 0.35, 1 + f * 0.35); r.P('base', 0, sin(f * PI) * 1.0, 0); r.R('base', 0, f * 9, 0); } // swells, then bursts into money
  },
};

export const duck = {
  detail: 1,
  build(b) {
    b.bone('body', 'base', [0, 0.32, 0]); b.bone('head', 'body', [0, 0.50, 0.20]);
    b.add(K.soft([K.L([0, 0.29, 0.02], [0.27, 0.23, 0.36]), K.S([[0, 0.30, -0.20], [0, 0.40, -0.44], [0, 0.56, -0.54]], [0.17, 0.10, 0.035]), K.S([[0, 0.36, 0.16], [0, 0.52, 0.19]], [0.17, 0.125])], { cell: 0.066, melt: 0.10 }), 'body', { c: AU, gloss: 0.7 });
    b.add(K.soft([K.L([0, 0.68, 0.20], [0.20, 0.205, 0.21]), ...[1, -1].map((s) => K.L([0.09 * s, 0.61, 0.24], [0.12, 0.10, 0.12]))], { cell: 0.066, melt: 0.08 }), 'head', { c: AU, gloss: 0.7 }); b.add(K.soft([K.S([[-0.06, 0.655, 0.40], [0, 0.66, 0.52], [0.06, 0.655, 0.40]], [0.045, 0.058, 0.045], { id: 0 }), K.S([[-0.05, 0.585, 0.38], [0, 0.585, 0.46], [0.05, 0.585, 0.38]], [0.036, 0.042, 0.036], { id: 1 })], { cell: 0.045 }), 'head', { c: '#ee6a2c' });
    face(b, 'head', { eye: { x: 0.09, y: 0.73, z: 0.345, r: 0.062, ry: 1.35, rim: 0.01, seg: 10, tilt: 0.35 }, wrap: 1.2 });
    for (const s of [1, -1]) [[0.19, '#fffaf0'], [0.135, RED], [0.08, '#fffaf0'], [0.04, RED]].forEach(([q, c], i) => b.add(disc(q, 14), 'body', { c, p: [s * (0.285 + i * 0.006), 0.31, -0.02], r: [0, s * PI / 2, 0], glow: 0.55 }));
    b.bone('stick', 'base', [0, 0.05, 0]); b.add(cyl(0.022, 0.022, 0.5, 6, 0.004), 'stick', { c: '#8a5a34', p: [0, -0.18, 0] });
  },
  looks: [{ add: (b) => bow(b, 'head', [0, 0.47, 0.36], 0.075, RED) }, { add: (b) => hat.topper(b, 'head', [0, 0.85, 0.18], 0.10, { band: TEAL }) }, { add: (b) => hat.boater(b, 'head', [0, 0.84, 0.18], 0.12) }],
  muzzle: ['head', 0, 0.6, 0.4], dip: 0, init(st) { st.a = newSpring(); }, reset(st) { st.a.fill(0); },
  animate(r, dt, s, st) { const t = st.t, D = st.dead, w = spring(st.a, sin(t * 5) * 0.12 + st.hurt * 0.4, 90, 6, dt); r.R('base', 0, 0, w); r.P('base', 0, abs(sin(t * 5)) * 0.05, 0); r.S('base', st.spawn, st.spawn, st.spawn); r.R('head', 0, sin(t * 2) * 0.15, 0); mood(r, st); if (D) { r.R('base', 0, 0, outCubic(D * 2) * 1.6 + D * 3); r.P('base', 0, -D * D * 1.2, 0); } },
};

const BG = '#2f9a5c';
export const bubbly = {
  detail: 1,
  build(b) {
    b.bone('body', 'base', [0, 0.44, 0]); b.bone('head', 'body', [0, 1.30, 0]); b.bone('cork', 'head', [0, 1.98, 0]);
    limbs(b, { legs: { x: 0.18, y: 0.46, L: 0.34, r: 0.06, shoe: 0.155, fx: 0.22, o: { spat: '#fff6e2' } }, arms: { on: 'body', x: 0.40, y: 1.00, L: 0.48, r: 0.052, glove: 0.15 } });
    b.add(lathe([[0, 0.36], [0.36, 0.37], [0.41, 0.46], [0.41, 1.02], [0.36, 1.20], [0.22, 1.40], [0.155, 1.56]], 18), 'body', { c: BG, gloss: 1 }); b.add(lathe([[0.165, 1.44], [0.17, 1.60], [0.15, 1.86], [0.175, 1.88], [0.17, 1.96], [0, 1.97]], 14), 'head', { c: AU, gloss: 0.9 });
    b.add(lathe([[0.418, 0.50, 1], [0.422, 0.52], [0.422, 1.00], [0.418, 1.02, 1]], 18), 'body', { c: '#fff4dc' }); b.add(lathe([[0.424, 0.92], [0.426, 0.97]], 18), 'body', { c: AU }); b.add(lathe([[0.424, 0.54], [0.426, 0.59]], 18), 'body', { c: AU }); b.add(blob(0.05, 0.26, 0.03, 0.9, 7, 5), 'body', { cull: FRONT, c: '#ffffff', p: [0.25, 1.17, 0.215], r: [-0.45, 0.6, -0.3], glow: 0.6 });
    face(b, 'body', { eye: { x: 0.13, y: 0.83, z: 0.375, r: 0.105, ry: 1.3, d: 0.5, tilt: 0.28, rim: 0.012 }, brow: { x: 0.15, y: 1.005, z: 0.405, w: 0.21, h: 0.055, a: -0.3 }, mouth: { y: 0.70, z: 0.432, w: 0.16, h: 0.10, up: 0.35, wrap: 1.1, teeth: 6 }, oh: { y: 0.64, z: 0.436, w: 0.09, h: 0.075 }, sweat: { x: 0.36, y: 1.12, z: 0.2, r: 0.045 }, wrap: 1.1 }); bow(b, 'body', [0, 1.44, 0.17], 0.12, RED, GOLD);
    b.add(lathe([[0.10, 1.94], [0.10, 2.06], [0.17, 2.10], [0.18, 2.22], [0.10, 2.28], [0, 2.29]], 12), 'cork', { c: '#d9a566' }); b.add(torus(0.115, 0.014, 4, 10), 'cork', { c: CHROME, p: [0, 2.05, 0], r: [PI / 2, 0, 0] });
  },
  looks: [{}, { k: 1.05, swap: { [BG]: '#e0567c' } }],
  muzzle: ['cork', 0, 2.2, 0], dip: 0.06, init(st) { st.a = newSpring(); }, reset(st) { st.a.fill(0); },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, D = st.dead, sp = st.spawn, fz = 1 - clamp(s.hp ?? 1), k = sin(t * 13) * 0.5 + 0.5; // the more he is shaken, the fatter he gets
    r.P('base', sin(t * 60) * 0.03 * fz, (1 - bounceOut(sp)) * 2.4 + abs(sin(t * 6.5)) * 0.10, 0); r.R('body', 0, sin(t * 3.2) * 0.5 * (1 - m), sin(t * 6.5) * 0.16 + spring(st.a, st.hurt * 0.4, 120, 6, dt)); r.S('body', 1 + fz * 0.22 * (0.8 + k * 0.2), 1 - r.sink + fz * 0.04, 1 + fz * 0.22 * (0.8 + k * 0.2));
    r.P('cork', 0, fz * 0.10 * k + outCubic(D * 1.4) * 5, 0); r.R('cork', D * 9, 0, sin(t * 31) * 0.12 * fz); stroll(r, st, { leg: 0.34, sw: 0.24, hi: 0.18, sp: 0.1 }); for (const q of SIDES) arm(r, q, 2.2 + sin(t * 6.5 + SX[q]) * 0.7, 0.4 + D * 0.5, 0, 0.6 + sin(t * 6.5) * 0.4); mood(r, st);
    if (D) { r.P('base', 0, 0.1, 0); r.R('base', 0, D * 22, 0); }
  },
};
