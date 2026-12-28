// Mimic, Balloon, Magician and his cups, the Pair
import * as K from './kit.js';
import { arm, hat, bow, tache, limbs, stroll, swing, SX, SIDES, RED, BLACK, CREAM, TEAL, GOLD, PINK, GREEN, WINE, CHROME } from './wear.js';
const { FRONT, SHELL, bbox, ball, blob, lathe, cyl, torus, tube, plate, rrect, suit, cap, disc, chip, chipPaint, face, mood, stroke, clamp, lerp, smooth, ramp, strike, outBack, outCubic, inCubic, bounceOut, spring, newSpring, TAU } = K;
const { sin, cos, abs, max, min, PI, floor, atan2, hypot } = Math, SKIN = '#ffdcb4';

// ================================================================== MIMIC: looks like a heap of chips. Is not
const heap = (r, h, n) => { const c = chip(r, h, 15); return [c, chipPaint(r, n % 3 === 0 ? RED : n % 3 === 1 ? '#fff4dc' : TEAL, n % 3 === 1 ? RED : '#fff4dc', 5, n % 3 === 0 ? '#ff7a4a' : n % 3 === 1 ? RED : '#57d6c4')]; };
export const mimic = {
  detail: 0.9,
  build(b) {
    b.bone('body', 'base', [0, 0, 0]); b.bone('head', 'body', [0, 0.46, -0.36]); b.bone('tongue', 'body', [0, 0.40, 0]); b.bone('tg2', 'tongue', [0, 0.42, 0.42]);
    limbs(b, { legs: { on: 'body', x: 0.24, y: 0.30, L: 0.28, r: 0.06, shoe: 0.16, fx: 0.28 }, arms: { on: 'body', x: 0.52, y: 0.46, L: 0.42, r: 0.05, glove: 0.16 } });
    [[0.50, 0.02, 0.60, 0.13], [0.63, 0.13, 0.63, 0.22], [0.58, 0.22, 0.60, 0.31], [0.55, 0.31, 0.54, 0.40]].forEach(([r0, y0, r1, y1], i) => b.add(lathe([[r0 - 0.06, y0], [r0, y0 + 0.015], [r1, y1 - 0.015], [r1 - 0.06, y1]], 18), 'body', { c: i % 2 ? '#f08a2c' : GOLD, gloss: 0.5 })); b.add(cyl(0.45, 0.45, 0.04, 14, 0.005), 'body', { cull: [0, 1, 0, 0.1], c: '#8d1c22', p: [0, 0.385, 0] });
    [[0.57, 0.46, 0.59, 0.56], [0.53, 0.56, 0.54, 0.66], [0.49, 0.66, 0.45, 0.76]].forEach(([r0, y0, r1, y1], i) => b.add(lathe([[r0 - 0.07, y0], [r0, y0 + 0.015], [r1, y1 - 0.015], [r1 - 0.07, y1]], 18), 'head', { c: i % 2 ? '#f08a2c' : GOLD, gloss: 0.5 })); b.add(lathe([[0.42, 0.75], [0.30, 0.87], [0.12, 0.95], [0, 0.96]], 14), 'head', { c: GOLD, gloss: 0.5 }); b.add(cyl(0.47, 0.47, 0.04, 14, 0.005), 'head', { cull: [0, -1, 0, 0.1], c: '#8d1c22', p: [0, 0.48, 0] });
    // chips and coins lying about on the outside
    [[0.42, 0.22, 0.40, 0.9, 0.5], [-0.46, 0.20, 0.34, 0.8, -0.6], [0.05, 0.20, 0.57, 1.25, 0.1], [-0.30, 0.18, -0.48, -0.9, 0.3], [0.45, 0.18, -0.30, -0.6, -0.8]].forEach(([x, y, z, rx, rz], i) => { const [g, fc] = heap(0.19, 0.07, i); b.add(g, 'body', { fc, p: [x, y, z], r: [rx, 0, rz] }); });
    [[0.30, 0.70, -0.26, 0.2, -0.7], [-0.28, 0.78, -0.12, 0.1, 0.6], [0.02, 0.97, -0.10, 0.15, 0.1], [0.16, 0.90, -0.34, -0.6, -0.2]].forEach(([x, y, z, rx, rz], i) => { const [g, fc] = heap(0.18, 0.07, i + 1); b.add(g, 'head', { fc, p: [x, y, z], r: [rx, 0, rz] }); });
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.40, g = lathe([[0.062, 0], [0, 0.15]], 6); b.add(g, 'head', { c: '#fffdf4', p: [sin(a) * 0.47, 0.49, cos(a) * 0.47], r: [PI, 0, 0], glow: 0.85 }); if (i < 6) { const a2 = a + 0.2; b.add(g, 'body', { c: '#fffdf4', p: [sin(a2) * 0.45, 0.38, cos(a2) * 0.45], glow: 0.85 }); } }
    b.add(tube([[0, 0.40, -0.1], [0, 0.44, 0.20], [0, 0.42, 0.45], [0, 0.34, 0.66]], [0.13, 0.15, 0.14, 0.10], 8, 'tip'), 'tongue', { c: '#ff6a5a', w: (t) => ['tongue', 'tg2', smooth(t / 3)] });
    face(b, 'head', { eye: { x: 0.15, y: 0.75, z: 0.395, r: 0.125, ry: 1.25, d: 0.5, tilt: 0.24, rim: 0.013, asym: 0.9 }, brow: { x: 0.17, y: 0.93, z: 0.41, w: 0.27, h: 0.08 }, sweat: { x: 0.40, y: 0.92, z: 0.2, r: 0.045 }, wrap: 0.8 });
  },
  looks: [{ add: (b) => { const [g, fc] = heap(0.20, 0.08, 0); b.add(g, 'head', { fc, p: [-0.03, 1.01, 0.06], r: [0.2, 0, -0.1] }); } }, { k: 1.1, swap: { [GOLD]: '#e8dcc0' }, add: (b) => { b.add(lathe([[0.16, 0], [0.18, 0.05], [0.15, 0.07]], 10), 'head', { c: GOLD, p: [0, 0.98, -0.05] }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.add(lathe([[0.04, 0], [0, 0.13]], 5), 'head', { c: GOLD, p: [sin(a) * 0.15, 1.03, cos(a) * 0.15 - 0.05] }); } } }],
  muzzle: ['head', 0, 0.6, 0.5], dip: 0.04,
  init(st) { st.z = 0; }, reset(st) { st.z = 0; },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn, zz = s.data && s.data.asleep ? 1 : 0; st.z = st.snap ? zz : st.z + (zz - st.z) * (1 - Math.exp(-(zz ? 8 : 26) * dt)); const z = st.z, aw = 1 - z, hop = abs(sin(st.ph)) * m;
    const br = sin(t * 2.2), peek = zz && (t * 0.4) % 1 < 0.16 ? 1 : 0, shiver = zz && (t * 0.4 + 0.5) % 1 < 0.08 ? 1 : 0; // the lid breathes, an eye opens now and then
    r.P('base', 0, (1 - bounceOut(sp)) * 2.6, 0); r.P('body', sin(t * 50) * 0.02 * shiver, (hop * 0.28 + 0.16) * aw * (1 - st.dead) - W * 0.10 + strike(A, 0.3, 0.5) * 0.10, -W * 0.12); r.R('body', -W * 0.35 + strike(A, 0.2, 0.5) * 0.35 + m * 0.10, sin(st.ph) * 0.12 * m, sin(st.ph) * 0.10 * m); r.Q('body', 1 + (zz ? br * 0.025 : 0) - W * 0.16 + hop * 0.08);
    const gape = zz ? 0.02 + 0.02 * br + peek * 0.10 : 0.16 + hop * 0.35 + W * 1.05 + (A > 0 ? (A < 0.35 ? 1.1 : 0) : 0) + D * 0.9 + st.joy * (0.4 + 0.2 * sin(t * 24)) + st.ow * 0.2 + st.boo * 0.6 + st.daze * 0.5; r.R('head', -gape, 0, 0); r.setRate('head', 40);
    r.S('tongue', 1, 1, zz ? 0.05 : 0.6 + W * 0.6 + st.joy * 0.4 + st.daze * 0.6 + D); r.P('tongue', 0, zz ? -0.12 : 0, 0); r.R('tg2', sin(t * 9) * 0.25 * aw + st.daze * 0.7, sin(t * 7) * 0.35 * aw, 0); if (zz) r.hide('tongue', 0);
    for (const q of SIDES) if (z > 0.5) { r.hide('th' + q, 0); r.hide('sh' + q, 0); } if (z <= 0.5) { stroll(r, st, { leg: 0.36, sw: 0.24, hi: 0.2, sp: 0.1 }); if (W || A) for (const q of SIDES) arm(r, q, 2.3 + W * 0.4 - strike(A, 0.2, 0.5) * 1.2, 0.6 + W * 0.4, 0, 0.5); else swing(r, st, { sw: 1, out: 0.6, bend: 1.1 }); }
    mood(r, st); if (zz) { r.S('eyes', 1, peek ? 0.45 : 0.04, 1); r.P('pupils', sin(t * 5) * 0.05, 0, 0); r.P('browL', 0, -0.13, 0); r.P('browR', 0, -0.13, 0); }
    if (D) { r.S('body', 1 + D * 0.5, 1 - ramp(D, 0.1, 0.6) * 0.75, 1 + D * 0.5); r.P('head', 0, sin(ramp(D, 0, 0.7) * PI) * 1.2, -D * 0.4); r.R('head', -D * 5, 0, 0); }
  },
};

// ================================================================== BALLOON: carries a bomb about. Pop it over somebody else
const BY = 0.62, bl = (R) => lathe([[0, -R * 1.18], [R * 0.13, -R * 1.10], [R * 0.45, -R * 0.86], [R * 0.86, -R * 0.36], [R, R * 0.15], [R * 0.88, R * 0.60], [R * 0.52, R * 0.92], [0, R * 1.04]], 16);
export const balloon = {
  detail: 1,
  build(b) {
    b.bone('head', 'base', [0, BY, 0]); b.bone('bA', 'base', [0.42, 0.42, -0.30]); b.bone('bB', 'base', [-0.44, 0.38, -0.26]); b.bone('knot', 'base', [0, -0.10, 0]); b.bone('hook', 'knot', [0, -0.55, 0]);
    b.add(bl(0.56), 'head', { c: RED, p: [0, BY, 0], gloss: 0.8 }); b.add(bl(0.33), 'bA', { c: TEAL, p: [0.42, 0.42, -0.30], r: [0, 0, -0.35], gloss: 0.8 }); b.add(bl(0.31), 'bB', { c: GOLD, p: [-0.44, 0.38, -0.26], r: [0, 0, 0.35], gloss: 0.8 });
    b.add(lathe([[0.10, -0.10], [0.03, 0.0], [0.05, 0.03]], 8), 'head', { c: RED, p: [0, BY - 0.66, 0] }); b.add(blob(0.10, 0.18, 0.04, 0.9, 8, 5), 'head', { cull: FRONT, c: '#ffffff', p: [0.30, BY + 0.30, 0.375], r: [-0.5, 0.6, -0.5], glow: 0.7 });
    for (const [x, y, z] of [[0, 0.0, 0], [0.30, 0.10, -0.22], [-0.32, 0.08, -0.2]]) b.add(tube([[x, y, z], [x * 0.5, y * 0.5 - 0.12, z * 0.5], [0, -0.42, 0]], [0.012, 0.012, 0.012], 5, false), 'knot', { c: BLACK });
    b.add(torus(0.07, 0.028, 5, 10), 'hook', { c: GOLD, p: [0, -0.50, 0], gloss: 0.5 }); b.pair(tube([[0, -0.55, 0], [0.13, -0.62, 0], [0.16, -0.76, 0]], [0.03, 0.036, 0.03], 6, 'tip'), 'hook', { c: CHROME, mirror: true });
    face(b, 'head', { eye: { x: 0.17, y: BY + 0.12, z: 0.45, r: 0.145, ry: 1.3, d: 0.5, tilt: 0.30, rim: 0.014, asym: 0.9 }, brow: { x: 0.19, y: BY + 0.36, z: 0.45, w: 0.28, h: 0.08, ry: 0.35 }, mouth: { y: BY - 0.08, z: 0.555, w: 0.22, h: 0.15, up: 0.32, wrap: 1.0, teeth: 6 }, oh: { y: BY - 0.18, z: 0.545, w: 0.11, h: 0.09 }, sweat: { x: 0.46, y: BY + 0.36, z: 0.28, r: 0.05 }, wrap: 0.9 });
    b.pair(ball(1, 8, 5), 'head', { cull: FRONT, c: '#ff8f86', p: [0.36, BY - 0.06, 0.40], s: [0.07, 0.05, 0.03], r: [0, 0.6, 0] });
  },
  looks: [{ add: (b) => hat.topper(b, 'head', [0.10, BY + 0.55, 0], 0.17, { c: BLACK, band: GOLD, h: 1.2, t: [0, 0, -0.18] }) }, { k: 1.05, swap: { [RED]: '#e0567c', [TEAL]: '#f29a3a' }, add: (b) => bow(b, 'head', [0, BY + 0.62, 0.02], 0.13, GOLD, RED) }, { swap: { [RED]: '#3f9fd0', [GOLD]: '#ff7fa5' }, add: (b) => hat.boater(b, 'head', [-0.08, BY + 0.54, 0], 0.19, { t: [0, 0, 0.16] }) }],
  muzzle: ['hook', 0, -0.6, 0], dip: 0,
  init(st) { st.a = newSpring(); st.b = newSpring(); }, reset(st) { st.a.fill(0); st.b.fill(0); },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn, x = spring(st.a, m * 0.3 + st.hurt * -0.4, 40, 4, dt), z = spring(st.b, sin(t * 1.6) * 0.14, 40, 4, dt), puff = outBack(sp, 2.2), leak = A;
    const k = max(0.02, puff) * (1 + W * 0.14 * abs(sin(t * 18)) - leak * 0.75); r.R('head', x, sin(t * 0.8) * 0.2 + leak * 20, z + sin(t * 40) * 0.3 * leak); r.P('head', 0, sin(t * 2) * 0.03 + W * 0.08, 0); r.Q('head', 1 + sin(t * 2.6) * 0.02 + st.boo * 0.1); r.R('base', 0, 0, -z * 0.3);
    r.R('bA', x * 0.8, 0, -z + sin(t * 2.1) * 0.08); r.R('bB', x * 0.9, 0, -z + sin(t * 1.8 + 2) * 0.08); r.S('bA', k, k, k); r.S('bB', k, k, k); r.R('knot', -x * 0.8, 0, z); r.R('hook', -x * 0.5, 0, z + sin(t * 24) * 0.2 * W); r.S('base', k > 1 ? 1 : k, k > 1 ? 1 : k, k > 1 ? 1 : k);
    mood(r, st, { by: 0.05 });
    if (D) { const f = ramp(D, 0, 0.12); r.setRate('bA', 60); r.setRate('bB', 60); if (D > 0.10) r.hide('eyes', 0); r.S('base', 1 + f * 0.5, D < 0.14 ? 1 + f * 0.5 : 0.12, 1 + f * 0.5); r.setRate('base', 90); r.P('base', 0, D > 0.14 ? -(D - 0.14) * 1.2 : 0, 0); r.R('base', 0, D * 5, sin(t * 9) * 0.5); } // bang, then a rag floats down
  },
};

// ================================================================== MAGICIAN, and the cup he hides under
const CR = 0.60, CH = 1.42;
export function cupPart(b, bone) {
  const R = (y) => lerp(CR, CR * 0.68, y / CH), rows = [[0, RED], [0.10, GOLD], [0.22, RED], [0.52, CREAM], [0.72, RED], [1.02, CREAM], [1.22, RED], [CH, RED]];
  b.add(torus(CR, 0.05, 5, 18), bone, { c: GOLD, p: [0, 0.06, 0], r: [PI / 2, 0, 0], gloss: 0.6 }); for (let i = 0; i < rows.length - 1; i++) b.add(lathe([[R(rows[i][0]), rows[i][0]], [R(rows[i + 1][0]), rows[i + 1][0]]], 18), bone, { c: rows[i][1], gloss: 0.4 });
  b.add(lathe([[R(CH), CH], [R(CH) * 0.94, CH + 0.04], [0, CH + 0.05]], 18), bone, { c: GOLD }); b.add(ball(0.10, 8, 6), bone, { c: GOLD, p: [0, CH + 0.12, 0], gloss: 0.6 });
  for (let i = 0; i < 4; i++) { const a = i * PI / 2; b.add(plate(suit('spade', 0.28), 0.014, 0, 2), bone, { cull: FRONT, c: BLACK, p: [sin(a) * 0.555, 0.40, cos(a) * 0.555], r: [-0.13, a, 0], order: 'YXZ' }); }
}
export const cup = {
  detail: 1, build(b) { b.bone('head', 'base', [0, 0, 0]); b.bone('cup', 'head', [0, 0, 0]); cupPart(b, 'cup'); b.bone('jack', 'base', [0, 0.2, 0]); b.add(tube([[0, 0.1, 0], [0.05, 0.25, 0], [-0.05, 0.4, 0], [0.05, 0.55, 0], [0, 0.7, 0]], [0.09, 0.09, 0.09, 0.09, 0.09], 7, false), 'jack', { c: CHROME }); b.add(ball(0.27, 12, 8), 'jack', { c: CREAM, p: [0, 0.92, 0] }); face(b, 'jack', { eye: { x: 0.10, y: 0.97, z: 0.19, r: 0.085, ry: 1.3, rim: 0.01, seg: 10 }, mouth: { y: 0.88, z: 0.262, w: 0.15, h: 0.10, up: 0.3, wrap: 1.6, teeth: 5 }, oh: { y: 0.82, z: 0.26, w: 0.08, h: 0.07 }, brow: { x: 0.11, y: 1.12, z: 0.21, w: 0.17, h: 0.045 } }); b.add(ball(0.06, 7, 5), 'jack', { c: RED, p: [0, 0.91, 0.28] }); b.add(lathe([[0.2, 1.12], [0.03, 1.5], [0, 1.52]], 9), 'jack', { c: TEAL }); b.add(ball(0.06, 7, 5), 'jack', { c: GOLD, p: [0, 1.53, 0] }); },
  looks: [{}], muzzle: ['jack', 0, 0.9, 0.3], dip: 0, init(st) { st.j = newSpring(); }, reset(st) { st.j.fill(0); },
  animate(r, dt, s, st) {
    const t = st.t, W = st.windup, A = st.attack, D = st.dead, o = s.data || 0, sp = st.spawn, up = spring(st.j, A || D ? 1 : 0, 260, 11, dt); r.setRate('jack', 60); r.setRate('cup', 40);
    r.P('cup', 0, (1 - bounceOut(sp)) * 3 + up * 0.75 + (o.slide ? 0.02 : 0), up * -0.35); r.R('cup', -up * 0.9, 0, sin(t * 44) * 0.10 * W + (o.slide || 0) * -0.10); r.S('cup', 1, 1 - W * 0.10 + abs(sin(t * 22)) * 0.10 * W, 1);
    r.S('jack', max(0.01, up), max(0.01, up), max(0.01, up)); r.R('jack', sin(t * 13) * 0.2 * up, 0, sin(t * 10) * 0.3 * up); mood(r, st);
  },
};
const MG = '#7a3fa8';
export const magician = {
  detail: 0.86,
  build(b) {
    b.bone('man', 'base', [0, 0, 0]); b.bone('cup', 'base', [0, 0, 0]); cupPart(b, 'cup');
    b.bone('chest', 'man', [0, 0.80, 0]); b.bone('cape', 'chest', [0, 1.36, -0.12]); b.bone('head', 'chest', [0, 1.42, 0]); b.bone('skull', 'head', [0, 1.46, 0]); b.bone('hatb', 'skull', [0, 1.92, 0]);
    limbs(b, { legs: { on: 'man', x: 0.13, y: 0.76, L: 0.64, r: 0.07, r1: 0.055, shoe: 0.13, fx: 0.16, o: { spat: '#fff6e2' } }, arms: { on: 'chest', x: 0.27, y: 1.31, L: 0.52, r: 0.062, r1: 0.05, glove: 0.135 } });
    b.add(lathe([[0, 0.70], [0.17, 0.72], [0.20, 0.84], [0.18, 0.96], [0.25, 1.14], [0.29, 1.28], [0.25, 1.38], [0.09, 1.44]], 13, 1.05, 0.8), 'chest', { c: BLACK }); b.add(blob(0.12, 0.25, 0.08, 0.9, 9, 6), 'chest', { cull: FRONT, c: '#fff6e2', p: [0, 1.20, 0.16], r: [-0.12, 0, 0], glow: 0.35 }); bow(b, 'chest', [0, 1.385, 0.23], 0.10, RED, GOLD);
    b.add(lathe([[0.62, 0.28, 1], [0.52, 0.62], [0.38, 1.0], [0.30, 1.34], [0.24, 1.44]], 16, 1.0, 0.85), 'cape', { cull: [0, 0, -1, -0.25], c: MG, p: [0, 0, -0.04] }); b.add(lathe([[0.24, 1.44], [0.30, 1.34], [0.38, 1.0], [0.50, 0.62], [0.59, 0.30]], 16, 1.0, 0.85), 'cape', { cull: [0, 0, 1, -0.25], c: RED, p: [0, 0, -0.03] });
    b.pair(plate([[0.03, 1.36], [0.30, 1.50], [0.34, 1.30], [0.16, 1.24]], 0.03, 0.012), 'cape', { c: RED, p: [0, 0.04, 0.02], r: [0.1, -0.35, 0], mirror: true });
    b.add(blob(0.215, 0.27, 0.21, 0.92, 13, 9), 'skull', { c: SKIN, p: [0, 1.74, 0] }); b.pair(ball(1, 7, 5), 'skull', { c: SKIN, p: [0.215, 1.72, 0], s: [0.045, 0.075, 0.045] }); b.add(ball(1, 7, 5), 'skull', { c: '#f28b6b', p: [0, 1.70, 0.235], s: [0.05, 0.05, 0.085] });
    face(b, 'skull', { eye: { x: 0.085, y: 1.79, z: 0.165, r: 0.08, ry: 1.3, d: 0.5, tilt: 0.2, rim: 0.011, seg: 12, asym: 0.85 }, brow: { x: 0.10, y: 1.925, z: 0.19, w: 0.19, h: 0.05, a: 0.5 }, mouth: { y: 1.61, z: 0.19, w: 0.10, h: 0.06, up: 0.3, wrap: 1.6, teeth: 5 }, oh: { y: 1.575, z: 0.195, w: 0.065, h: 0.05 }, sweat: { x: 0.22, y: 1.9, z: 0.12, r: 0.035 }, wrap: 1.4 });
    b.add(plate([[-0.045, 0.02], [0.045, 0.02], [0, -0.16]], 0.05, 0.014), 'skull', { c: BLACK, p: [0, 1.49, 0.14] });
    b.bone('wand', 'haR', [-0.27, 0.70, 0.04]); b.add(cyl(0.022, 0.022, 0.52, 7, 0.004), 'wand', { c: BLACK, p: [-0.27, 0.70, 0.22], r: [PI / 2, 0, 0] }); for (const z of [-0.04, 0.47]) b.add(cyl(0.028, 0.028, 0.10, 7, 0.004), 'wand', { c: '#fffaf0', p: [-0.27, 0.70, z], r: [PI / 2, 0, 0], glow: 0.6 }); b.bone('star', 'wand', [-0.27, 0.70, 0.58]);
    const S = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, q = i % 2 ? 0.07 : 0.17; S.push([sin(a) * q, cos(a) * q]); } b.add(plate(S, 0.04, 0.01), 'star', { c: '#ffe27a', p: [-0.27, 0.70, 0.58], glow: 1 });
  },
  looks: [
    { k: 1.06, add: (b) => { hat.topper(b, 'hatb', [0, 1.93, -0.01], 0.215, { c: BLACK, band: MG, h: 1.75 }); tache(b, 'skull', [0, 1.655, 0.20], 0.13, BLACK, 0.9); } },
    { k: 1.0, swap: { [MG]: '#1d7a78', [SKIN]: '#c98a5c', '#f28b6b': '#a85c3a' }, add: (b) => { hat.topper(b, 'hatb', [0.03, 1.93, -0.01], 0.215, { c: '#1d7a78', band: GOLD, h: 1.3, t: [-0.1, 0, -0.25] }); b.pair(blob(0.07, 0.17, 0.10, 0.9, 7, 5), 'skull', { c: BLACK, p: [0.21, 1.74, -0.04] }); } },
  ],
  muzzle: ['star', -0.27, 0.70, 0.6], dip: 0.035,
  init(st) { st.k = 0; st.a = newSpring(); }, reset(st) { st.k = 0; st.a.fill(0); },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn, o = s.data || 0, h = strike(A, 0.15, 0.5), hid = o.cup && !D ? 1 : 0; st.k = st.snap ? hid : st.k + (hid - st.k) * (1 - Math.exp(-(hid ? 14 : 30) * dt)); const k = st.k;
    r.setRate('cup', 60); r.setRate('man', 60); if (k > 0.55) r.hide('man', 0); if (k < 0.12) r.hide('cup', 0); else { r.P('cup', 0, (1 - k) * 2.2, 0); r.R('cup', sin(t * 40) * 0.035 * (o.shy ? 1 : 0), 0, (o.slide || 0) * -0.10 + sin(t * 47) * 0.05 * (o.shy ? 1 : 0)); r.S('cup', 1, 1 + abs(sin(t * 23)) * 0.05 * (o.shy ? 1 : 0), 1); }
    const lean = spring(st.a, m * 0.2, 60, 7, dt), pop = outBack(sp, 1.6); r.S('man', 1, max(0.02, pop), 1);
    r.R('chest', lean - W * 0.25 + h * 0.35, -W * 0.45 + h * 0.6 + sin(t * 1.1) * 0.10, sin(st.ph) * 0.07 * m); r.P('chest', 0, abs(sin(st.ph)) * 0.05 * m - r.sink - W * 0.05, 0); r.R('cape', 0.10 + m * 0.35 + sin(t * 3) * 0.05 + h * 0.3 - W * 0.05 + st.boo * 0.4, 0, sin(t * 2.2) * 0.06); r.setRate('cape', 7); r.S('cape', 1 + W * 0.35, 1, 1);
    r.R('head', -lean * 0.4 + W * 0.1, W * 0.3 - h * 0.4, sin(t * 1.6) * 0.10 * (1 - W) + st.hurt * 0.3); r.P('hatb', 0, st.boo * 0.3 + st.ow * 0.05 + D * 0.9 + st.daze * 0.04, 0); r.R('hatb', -st.boo * 0.4, D * 6, D * 1.4);
    r.R('star', 0, 0, t * 4); r.S('star', 1 + W * 1.3 + 0.1 * sin(t * 9), 1 + W * 1.3 + 0.1 * sin(t * 9), 1); stroll(r, st, { leg: 0.64, sw: 0.32, hi: 0.18, sp: 0.06, wind: 0.05 });
    const sc = st.scare, fl = ramp(D, 0, 0.3); arm(r, 'R', 0.75 + W * 1.7 + h * 0.6 + sin(t * 3) * 0.12 + sc * 0.8 + st.boo * 1.5 - fl, 0.35 + W * 0.3 + fl * 0.8, 0, 1.0 + W * 0.2 - h * 0.9); r.R('haR', 0.9 - W * 0.6 + h * 0.4, 0, 0);
    arm(r, 'L', 0.35 + W * 1.2 + sc * 1.6 + st.boo * 2 - sin(st.ph) * 0.4 * m, 0.45 + W * 0.7 + h * 0.4 + fl * 0.8, 0, 1.0 - W * 0.6 + st.joy * 0.8 - fl * 0.6); mood(r, st);
    if (D) { const f = smooth(D * 1.2); r.S('man', 1 - f * 0.75, 1 - f * 0.9, 1 - f * 0.75); r.R('man', 0, D * 16, 0); } // spins away into his own hat
  },
};

// ================================================================== THE PAIR: two court cards who will not stay down alone
const CW = 0.70, CHH = 0.98, CY = 0.95;
export const twin = {
  detail: 0.92,
  build(b) {
    b.bone('body', 'base', [0, 0.46, 0]); b.bone('head', 'body', [0, CY + 0.1, 0]); b.bone('crown', 'head', [0, 1.46, 0]);
    limbs(b, { legs: { x: 0.18, y: 0.50, L: 0.38, r: 0.055, shoe: 0.14, fx: 0.20 }, arms: { on: 'body', x: CW / 2 + 0.02, y: 1.05, L: 0.46, r: 0.052, glove: 0.145, pose: { R: 'fist' } } });
    b.add(plate(rrect(CW, CHH, 0.10), 0.09, 0.016, 3), 'body', { c: '#fffaf0', p: [0, CY, 0], glow: 0.18 }); b.add(plate(rrect(CW * 0.84, CHH * 0.88, 0.06), 0.01, 0, 2), 'body', { cull: [0, 0, -1, 0.05], c: '#2f7fb0', p: [0, CY, -0.062] }); for (let i = 0; i < 3; i++) b.add(plate(suit('diamond', 0.24), 0.008, 0, 1), 'body', { cull: [0, 0, -1, 0.05], c: '#fffaf0', p: [0, CY + (i - 1) * 0.26, -0.07] });
    b.pair(plate([[0, 0], [0.20, 0.03], [0.27, 0.30], [0.10, 0.20]], 0.05, 0.012), 'body', { c: '#2f7fb0', p: [0.15, 0.46, 0.0], r: [0, 0, -0.5], mirror: true });
    face(b, 'head', { eye: { x: 0.135, y: 1.20, z: 0.075, r: 0.105, ry: 1.35, d: 0.55, tilt: 0.05, rim: 0.012 }, brow: { x: 0.15, y: 1.385, z: 0.11, w: 0.22, h: 0.06, ry: 0.05 }, mouth: { y: 1.06, z: 0.075, w: 0.15, h: 0.10, up: 0.22, teeth: 6 }, oh: { y: 0.99, z: 0.075, w: 0.08, h: 0.065 }, sweat: { x: 0.36, y: 1.38, z: 0.05, r: 0.04 } });
    b.bone('pike', 'haR', [-(CW / 2 + 0.02), 0.56, 0.05]); const px = -(CW / 2 + 0.02); b.add(tube([[px, 0.56, -0.55], [px, 0.56, 0.95]], [0.03, 0.03], 7, true), 'pike', { c: '#8a5a34' }); b.add(ball(0.06, 7, 5), 'pike', { c: GOLD, p: [px, 0.56, -0.58] });
  },
  looks: [
    { add: (b) => { b.add(plate(suit('heart', 0.36), 0.016, 0, 3), 'body', { cull: FRONT, c: RED, p: [0, 0.73, 0.062] }); pike(b, 'heart', RED); crown(b, RED); b.pair(tube([[0.18, 1.44, 0.0], [0.38, 1.36, 0.0], [0.40, 1.12, 0.0], [0.45, 1.05, 0.02]], [0.09, 0.09, 0.06, 0.03], 7, true), 'crown', { c: '#e58a2e', mirror: true }); } },
    { k: 1.07, swap: { '#2f7fb0': RED }, add: (b) => { b.add(plate(suit('spade', 0.36), 0.016, 0, 3), 'body', { cull: FRONT, c: BLACK, p: [0, 0.73, 0.062] }); b.add(plate([[-0.05, 0.49], [0.05, 0.49], [0, 0.62]], 0.016), 'body', { cull: FRONT, c: BLACK, p: [0, 0, 0.062] }); pike(b, 'spade', BLACK); crown(b, TEAL); tache(b, 'head', [0, 1.075, 0.09], 0.16); } },
  ],
  muzzle: ['pike', -0.37, 0.56, 1.1], dip: 0.05,
  init(st) { st.a = newSpring(); }, reset(st) { st.a.fill(0); },
  animate(r, dt, s, st) {
    const t = st.t, m = st.mv, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn, o = s.data || 0, call = o.call ? 1 : 0, h = strike(A, 0.12, 0.45), bend = spring(st.a, m * 0.18 + sin(t * 2) * 0.03, 90, 6, dt);
    r.P('base', 0, (1 - outBack(sp, 1.2)) * 1.6, 0); r.R('base', 0, (1 - outCubic(sp)) * 12, 0); r.P('body', 0, abs(sin(st.ph)) * 0.08 * m - r.sink * 1.2 - W * 0.10, h * 0.25 - W * 0.10);
    r.R('body', bend - W * 0.25 + h * 0.35 - call * 0.2, sin(st.ph) * 0.35 * m - W * 0.5 + h * 0.6, sin(st.ph) * 0.12 * m + sin(t * 1.4) * 0.03); r.S('body', 1 + sin(t * 2.6) * 0.012, 1 - W * 0.06 + h * 0.07, 1); r.P('crown', 0, st.boo * 0.25 + abs(sin(st.ph)) * 0.05 * m + D * 0.8, 0); r.R('crown', D * 3, 0, st.ow * 0.12 + D * 2);
    stroll(r, st, { leg: 0.38, sw: 0.26, hi: 0.18, sp: 0.08, wind: 0.08 });
    if (call) for (const q of SIDES) { arm(r, q, 2.7 + sin(t * 14) * 0.2, 0.5, 0, 0.3); if (q === 'R') r.R('haR', 1.4, 0, 0); } else {
      const sc = st.scare, fl = ramp(D, 0, 0.3); arm(r, 'R', 0.55 - W * 0.9 + h * 1.15 + st.boo * 1.2 - fl * 0.4, 0.22 + fl, 0, 1.0 + W * 0.5 - h * 1.05); r.R('haR', 0.45 + W * 0.4 - h * 0.35 + sc * sin(t * 40) * 0.1, 0, 0); arm(r, 'L', 0.3 + W * 1.3 + sc * 1.9 + st.boo * 2 - sin(st.ph) * 0.7 * m, 0.45 + W * 0.4 + fl, 0, 0.9 - fl * 0.5 + st.joy * 0.8); }
    r.P('pike', 0, 0, -W * 0.30 + h * 0.55); r.setRate('pike', 40); mood(r, st);
    if (D) { const f = ramp(D, 0, 0.9); r.P('base', sin(D * 9) * 0.5, sin(ramp(D, 0, 0.4) * PI) * 0.7, 0); r.R('base', -f * 1.5, 0, sin(D * 9) * 0.6); } // flutters down flat, like a dropped card
  },
};
function pike(b, k, c) { const px = -(CW / 2 + 0.02); b.add(plate(suit(k === 'spade' ? 'spade' : 'heart', 0.34), 0.05, 0.012, 3), 'pike', { c, p: [px, 0.56, 1.05], r: [k === 'spade' ? PI / 2 : -PI / 2, 0, 0] }); }
function crown(b, c) { b.add(lathe([[0.21, 1.42], [0.24, 1.44], [0.24, 1.50], [0.21, 1.52]], 12, 1.1, 0.5), 'crown', { c, p: [0, 0.01, 0] }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; b.add(lathe([[0.055, 0], [0, 0.17]], 5), 'crown', { c: GOLD, p: [sin(a) * 0.24, 1.51, cos(a) * 0.11] }); if (i % 2) b.add(ball(0.035, 6, 4), 'crown', { c, p: [sin(a) * 0.24, 1.69, cos(a) * 0.11] }); } }
