// Bumper Jack: a giant made of pinball parts. A bumper for a hat, a spring for a neck, a table for a belly
import * as K from '../enemies/kit.js';
import { face as mug, plaster, crack, sector, mold, mitt, boot, stroke, lump } from '../enemies/bosskit.js';
import { act, face } from '../enemies/headliners.js';
import { arm, SIDES, RED, BLACK, CREAM, GOLD } from '../enemies/crowd.js';
const { SHELL, bbox, ball, blob, lathe, cyl, torus, tube, plate, disc, eyes, crosses, grin, lerp, smooth, ramp, outBack, outCubic, inCubic, bounceOut, spring, newSpring, TAU } = K, { sin, cos, abs, max, min, PI, floor } = Math, SX = { L: 1, R: -1 };
const SKIN = '#ffe2c0', COAT = '#8e3a78', COAT2 = '#742c62', BLUE = '#37a7c8', STEEL = '#cfd6da', IV = '#fff6df';
const HY = 4.04; // where the eyes are
const coil = (r, y0, y1, n, w) => { const P = [], k = n * 9; for (let i = 0; i <= k; i++) { const a = i / 9 * TAU; P.push([sin(a) * r, lerp(y0, y1, i / k), cos(a) * r]); } return tube(P, P.map(() => w), 5); };
export const jack = {
  detail: 0.74, muzzle: ['chest', 0, 2.2, 1.4], beats: 0.5, dip: 0.16,
  build(b) {
    b.bone('pelvis', 'base', [0, 1.15, 0]); b.bone('chest', 'pelvis', [0, 1.5, 0]); b.bone('coil', 'chest', [0, 3.02, 0]); face(b, { n: 3.02, jaw: [0, 3.56, 0.3] }, { x: 0.25, y: HY, z: 0.60 }, 4.36);
    b.bone('dome', 'head', [0, 4.42, 0]); b.bone('bball', 'chest', [0, 2.14, 0.98]); b.bone('fl', 'chest', [0.30, 1.76, 1.02]); b.bone('fr', 'chest', [-0.30, 1.76, 1.02]);
    for (const [n, q] of [['z2dome', 'dome'], ['a2tuft', 'dome'], ['z1pad', 'chest'], ['a1crack', 'chest'], ['a1coil', 'chest'], ['a2coil', 'chest'], ['a1hurt', 'head'], ['a2hurt', 'head'], ['z2tie', 'chest']]) b.bone(n, q, b.at(q).slice());
    for (const s of SIDES) { const x = SX[s]; b.hose('th' + s, 'pelvis', 'ft' + s, [0.62 * x, 1.18, 0], 0.80, 0.26, 0.22, { c: BLACK, seg: 10 }); b.add(torus(0.26, 0.06, 5, 16), 'ft' + s, { c: BLUE, p: [0.64 * x, 0.66, -0.03], r: [PI / 2, 0, 0] }); boot(b, 'ft' + s, [0.64 * x, 0, 0.04], 0.42, { c: RED, sole: GOLD }); }
    // the body is one big wedge: narrow hips, shoulders like a cabinet
    b.add(blob(0.95, 0.44, 0.74, 0.75, 22, 8), 'pelvis', { c: COAT2, p: [0, 1.28, 0] });
    mold(b, 'chest', [lump([0, 1.95, 0.05], [1.12, 0.74, 0.86]), stroke([[-1.22, 2.62, -0.04], [0, 2.66, 0], [1.22, 2.62, -0.04]], [0.42, 0.66, 0.42], { per: 2 })], { c: COAT, cell: 0.20, melt: 0.7 });
    b.add(tube(Array.from({ length: 23 }, (_, i) => { const q = i / 22 * TAU; return [sin(q) * 1.06, 1.36, cos(q) * 0.84]; }), Array(23).fill(0.085), 6), 'chest', { c: GOLD });
    // his belly is the table: a round window, two little flippers and a ball that never stops
    { const z = 0.90, r = [-0.10, 0, 0], at = (x, y, d = 0) => [x, y, z + d + (y - 2.1) * -0.10]; b.add(cyl(0.72, 0.72, 0.16, 30, 0.03), 'chest', { c: GOLD, p: [0, 2.12, z - 0.02], r: [PI / 2 - 0.10, 0, 0] }); b.add(cyl(0.61, 0.61, 0.06, 28, 0.01), 'chest', { c: '#1f6f8a', p: [0, 2.12, z + 0.055], r: [PI / 2 - 0.10, 0, 0] });
      for (const [x, y, c] of [[-0.24, 2.36, RED], [0.24, 2.36, GOLD], [0, 2.50, IV]]) { b.add(cyl(0.115, 0.115, 0.10, 14, 0.02), 'chest', { c, p: at(x, y, 0.11), r: [PI / 2 - 0.10, 0, 0], glow: 0.5, dyn: 2.2 }); b.add(cyl(0.055, 0.055, 0.04, 10, 0.01), 'chest', { c: IV, p: at(x, y, 0.17), r: [PI / 2 - 0.10, 0, 0], glow: 0.8 }); }
      b.add(ball(0.085, 10, 7), 'bball', { c: '#ffffff', p: at(0, 2.14, 0.14), glow: 0.5, gloss: 0.8 }); for (const s of [1, -1]) b.add(plate([[0.05 * s, 0.06], [-0.24 * s, 0.03], [-0.24 * s, -0.03], [0.05 * s, -0.06]].slice(0).sort(() => 0), 0.07, 0.01), s > 0 ? 'fl' : 'fr', { c: RED, p: at(0.30 * s, 1.76, 0.12), r }); }
    for (const s of [1, -1]) b.add(plate([[0.16 * s, 3.16], [0.62 * s, 2.98], [0.86 * s, 2.56], [0.70 * s, 2.52], [0.72 * s, 2.36], [0.40 * s, 2.86], [0.10 * s, 3.0]], 0.10, 0.03), 'chest', { cull: SHELL, c: RED, p: [0, 0, 0.60], r: [-0.12, 0.26 * s, 0] });
    b.add(plate([[-0.34, 0.18], [-0.06, 0.06], [0.06, 0.06], [0.34, 0.18], [0.34, -0.18], [0.06, -0.06], [-0.06, -0.06], [-0.34, -0.18]], 0.14, 0.03), 'z2tie', { c: GOLD, p: [0, 3.02, 0.72], r: [-0.3, 0, 0] });
    // a small bumper on each shoulder, arms that end in fists holding flippers
    const pad = (bn, x) => { b.add(cyl(0.46, 0.40, 0.18, 20, 0.04), bn, { c: IV, p: [1.30 * x, 3.00, 0], r: [0, 0, -0.32 * x] }); b.add(torus(0.42, 0.055, 5, 20), bn, { c: BLACK, p: [1.31 * x, 3.05, 0], r: [PI / 2, 0.32 * x, 0] }); b.add(K.cap(0.50, PI * 0.5, 18, 5), bn, { p: [1.34 * x, 3.10, 0], r: [0, 0, -0.32 * x], s: [1, 0.55, 1], fc: (X, y, z) => (floor((Math.atan2(X, z) / TAU + 1) * 10) % 2 ? RED : IV) }); b.add(ball(0.12, 10, 7), bn, { c: '#ffd58a', p: [1.44 * x, 3.40, 0], glow: 0.9, dyn: 2.5 }); };
    pad('chest', 1); pad('z1pad', -1);
    for (const s of SIDES) { const x = SX[s]; b.hose('sh' + s, 'chest', 'ha' + s, [1.36 * x, 2.72, 0], 1.30, 0.26, 0.21, { c: COAT, seg: 10 }); b.add(cyl(0.29, 0.27, 0.20, 16, 0.03), 'ha' + s, { c: GOLD, p: [1.36 * x, 1.52, 0] }); mitt(b, 'ha' + s, [1.36 * x, 1.38, 0], 0.54, x, { pose: 'fist' });
      const o = []; for (let i = 0; i <= 8; i++) { const a = PI + i / 8 * PI; o.push([cos(a) * 0.14, -1.02 + sin(a) * 0.14]); } for (let i = 0; i <= 8; i++) { const a = i / 8 * PI; o.push([cos(a) * 0.27, 0.42 + sin(a) * 0.27]); } b.add(plate(o, 0.24, 0.04), 'ha' + s, { c: RED, p: [1.36 * x, 0.76, 0.24], r: [-0.95, 0, 0] }); const o2 = o.map(([X, Y]) => [X * 0.62, Y * 0.86 - 0.02]); b.add(plate(o2, 0.30, 0.02), 'ha' + s, { c: IV, p: [1.36 * x, 0.76, 0.24], r: [-0.95, 0, 0] }); }
    // neck: a real spring. The head rides on it
    b.add(coil(0.27, 2.92, 3.62, 3.5, 0.065), 'coil', { c: STEEL, gloss: 0.7 }); b.add(cyl(0.44, 0.40, 0.14, 18, 0.03), 'chest', { c: BLACK, p: [0, 3.02, 0] });
    // face on a drum, all jaw
    mold(b, 'head', [lump([0, 4.04, 0.02], [0.66, 0.46, 0.58]), lump([0, 3.78, 0.10], [0.68, 0.34, 0.56]), lump([0, 3.86, 0.72], [0.17, 0.14, 0.15], [0, 0, 0], { melt: 0.08 })], { c: SKIN, cell: 0.115, melt: 0.16 });
    mold(b, 'jaw', [lump([0, 3.50, 0.14], [0.66, 0.27, 0.52]), lump([0, 3.36, 0.42], [0.36, 0.17, 0.22])], { c: '#f2c79c', cell: 0.12, melt: 0.14 }); grin(b, 'jaw', { y: 3.62, z: 0.665, w: 0.46, h: 0.22, up: 0.18, wrap: 0.72, teeth: 8, gold: 1 });
    eyes(b, { x: 0.23, y: HY, z: 0.52, r: 0.185, ry: 1.28, d: 0.5, tilt: 0.14, asym: 0.92, rim: 0.02, seg: 16 }); crosses(b, 'dead', { x: 0.23, y: HY, z: 0.66, r: 0.16 }); for (const s of SIDES) { const x = SX[s]; b.add(tube([[0.08 * x, 4.30, 0.64], [0.26 * x, 4.38, 0.60], [0.46 * x, 4.31, 0.46]], [0.045, 0.065, 0.025], 6), 'brow' + s, { c: BLACK }); }
    // the bumper on his head
    b.add(cyl(0.72, 0.68, 0.16, 26, 0.03), 'dome', { c: IV, p: [0, 4.46, 0] }); b.add(torus(0.80, 0.075, 6, 28), 'dome', { c: BLACK, p: [0, 4.56, 0], r: [PI / 2, 0, 0] });
    { const g = K.cap(1.16, PI * 0.5, 28, 7), fc = (x, y, z) => (y < 0.18 ? GOLD : floor((Math.atan2(x, z) / TAU + 1) * 12 + 0.5) % 2 ? RED : IV); b.add(sector(g, -PI * 0.32, PI * 1.12), 'dome', { p: [0, 4.60, 0], s: [1, 0.46, 1], fc }); b.add(sector(g, PI * 1.12, PI * 1.68), 'z2dome', { p: [0, 4.60, 0], s: [1, 0.46, 1], fc }); b.add(cyl(1.14, 1.10, 0.06, 28, 0.01), 'dome', { c: '#8a2018', p: [0, 4.60, 0] }); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; b.add(ball(0.075, 8, 5), 'dome', { c: '#ffd58a', p: [sin(a) * 1.10, 4.62, cos(a) * 1.10], glow: 1, dyn: 2 + (i % 5) / 5 }); } b.add(ball(0.22, 14, 9), 'dome', { c: '#ffd58a', p: [0, 5.18, 0], glow: 1, dyn: 1 }); b.add(cyl(0.20, 0.17, 0.12, 14, 0.02), 'dome', { c: GOLD, p: [0, 5.06, 0] });
    // damage
    crack(b, 'a1crack', [[-0.5, 2.5, 0.98], [-0.2, 2.3, 1.05], [-0.32, 2.12, 1.06], [0.05, 1.98, 1.09], [0.0, 1.7, 1.10]], 0.05); crack(b, 'a1crack', [[-0.2, 2.3, 1.06], [0.2, 2.24, 1.07], [0.42, 2.42, 1.0]], 0.035);
    b.add(coil(0.12, 0, 0.75, 4, 0.03), 'a1coil', { c: STEEL, p: [-1.30, 2.9, 0], r: [0.1, 0, 0.5] }); b.add(coil(0.13, 0, 0.8, 4, 0.035), 'a2coil', { c: STEEL, p: [0.42, 2.3, 0.9], r: [1.1, 0, -0.5] }); b.add(ball(0.10, 8, 6), 'a2coil', { c: RED, p: [0.79, 2.65, 1.52] });
    mold(b, 'a2tuft', [0, 1, 2].map(i => stroke([[-0.35 - i * 0.12, 4.62, 0.3 - i * 0.3], [-0.62 - i * 0.12, 4.98 - i * 0.06, 0.42 - i * 0.34]], [0.10, 0.02])), { c: BLACK, cell: 0.07 }); plaster(b, 'a1hurt', [0.42, 3.72, 0.60], [0, 0.6], 0.9); b.add(blob(0.27, 0.30, 0.07, 0.9, 12, 6), 'a2hurt', { c: '#a45bbd', p: [-0.23, HY - 0.02, 0.50], r: [0, -0.2, 0] });
    mug(b, { x: 0.23, y: HY, z: 0.52, r: 0.185, ry: 1.28, d: 0.5, asym: 0.92, c: '#e8b890', top: 4.3, w: 0.95 });
  },
  init(st) { st.a = newSpring(); st.b = newSpring(); st.c = newSpring(); }, reset(st) { st.a.fill(0); st.b.fill(0); st.c.fill(0); st.stun = 0; },
  animate(r, dt, s, st) {
    const q = act(r, dt, s, st, { rise: 0, L: 0.80, A: 0.32, H: 0.22, crouch: 0.22, splay: 0.08 }), { t, m, ph, W, A, D, up, h, on, go, br, sw, limp, tau, sp } = q, fl = q.k('flippers'), mb = q.k('multiball'), pop = q.k('pops'), tl = q.k('tilt'), gong = q.k('gong');
    // he comes in like a ball: four bounces, side to side
    if (sp < 1) { const T = sp * 3.05, B = [0.42, 0.86, 1.30, 1.66], X = [-7, 4.2, -2.2, 0.8, 0], Hh = [8, 3.4, 2.4, 1.1]; let i = 0; while (i < 4 && T > B[i]) i++; r.setRate('base', 400); if (i < 4) { const t0 = i ? B[i - 1] : 0, u = (T - t0) / (B[i] - t0), y = i ? 4 * Hh[i] * u * (1 - u) : (1 - u * u) * Hh[0]; r.P('base', lerp(X[i], X[i + 1], u), y, 0); r.R('base', 0, 0, (i % 2 ? -1 : 1) * TAU * u * (i < 2 ? 1 : 0)); } { const near = min(...B.map(v => abs(T - v))), sq = max(0, 1 - near * 14); r.S('base', 1 + sq * 0.28, 1 - sq * 0.34, 1 + sq * 0.28); } }
    // spring neck and spring dome: always a moment late
    const bob = spring(st.a, sin(ph * 2 - 0.7) * 0.11 * m + abs(sin(t * 2.1)) * 0.03 + up * -0.22 + h * 0.34 + st.hurt * 0.22 + tau * abs(sin(t * 7)) * 0.16 + st.joy * 0.1, 130, 5, dt), lean = spring(st.b, sin(ph) * 0.16 * m + sin(t * 1.1) * 0.05 + q.stun * sin(t * 5) * 0.35 + st.hurt * 0.16 + tl * go * 0.45 * sin(t * 2.2), 70, 4.5, dt);
    r.setRate('neck', 400); r.setRate('coil', 400); r.P('neck', -lean * 0.55, bob, 0); r.R('neck', -m * 0.04 + q.stun * 0.15, sin(t * 0.6) * 0.14 * (1 - m) * (1 - go), lean * 0.9); r.S('coil', 1, max(0.35, 1 + bob * 1.45), 1); r.R('coil', 0, 0, lean * 0.7); r.P('dome', 0, max(0, h * 0.16 + st.hurt * 0.10 + q.stun * abs(sin(t * 6)) * 0.08), 0); r.R('dome', 0, tau * sin(t * 6) * 0.4, sin(t * 1.4) * 0.03 + q.M.k * 0.05);
    // the ball in the belly, and its flippers
    { const u = t * 1.5 % 1, i = floor(t * 1.5) % 2 ? 1 : -1, x = i * lerp(0.20, -0.20, u), y = 1.86 + 0.62 * 4 * u * (1 - u) * (0.75 + 0.2 * sin(floor(t * 1.5) * 2.4)); r.setRate('bball', 200); r.P('bball', x, min(2.44, y) - 2.14, 0); const kick = u < 0.16 ? 1 - u / 0.16 : 0; r.setRate('fl', 90); r.setRate('fr', 90); r.R('fl', 0, 0, 0.45 - (i > 0 ? kick * 1.1 : 0) - go * abs(sin(t * 16)) * 0.6); r.R('fr', 0, 0, -0.45 + (i < 0 ? kick * 1.1 : 0) + go * abs(sin(t * 16)) * 0.6); }
    if (gong) { r.P('pelvis', 0, up * -0.10 + on * abs(sin(A * PI * 3)) * 0.35, 0); r.S('chest', 1 + on * 0.05 * sin(t * 40), 1, 1 + on * 0.05 * sin(t * 40)); } if (tl) r.R('chest', 0.05, 0, go * sin(t * 2.2) * 0.42);
    for (const k of SIDES) { const d = SX[k]; let F = 0.30 - sw * d * 0.8, O = 0.42 + br * 0.03, B = 0.75;
      const flick = strikeUp(A); F += fl * (up * 0.25 + flick * 0.9); O += fl * (up * 0.35 + flick * 1.0); B -= fl * go * 0.35; F += mb * (d > 0 ? up * -0.7 + on * 1.9 : go * 0.8); O += mb * go * 0.25; F += pop * (up * 2.2 - (A > 0 ? (1 - smooth(A * 5)) * 0 + 1.3 : 0)); O += pop * go * 0.2; F += tl * go * 1.1; O += tl * go * 0.9; F += gong * (up * 1.0 + abs(sin(A * PI * 3 + (d > 0 ? 0 : 1.2))) * 1.0 * on); B += gong * go * 0.9; O -= gong * go * 0.25;
      if (tau) { F += tau * 0.9; O += tau * 0.6; B += tau * (0.7 + sin(t * 13 + d) * 0.4); } if (q.M.panic > 0.05) { F += q.M.panic * 1.9; O += q.M.panic * 0.5; B += sin(t * 23 + d) * 0.2; }
      arm(r, k, lerp(F, 0.1, limp), lerp(O, 0.75, limp), 0, max(0.05, lerp(B, 0.2, limp))); }
    // tilt: everything stops, the head springs off, and the drain gets the rest
    if (D) { const jolt = D < 0.3 ? sin(D * 130) * 0.09 : 0, fly = ramp(D, 0.28, 0.32), sink = ramp(D, 0.42, 0.66), T = max(0, (D - 0.30) / 0.42), n = min(2.999, T * 3), i = floor(n), u = n - i, hop = T < 1 ? 4 * u * (1 - u) * [3.4, 1.7, 0.7][i] : 0, gone = ramp(D, 0.74, 0.80); r.setRate('base', 400); r.setRate('neck', 400); r.setRate('coil', 400); r.setRate('chest', 400); r.setRate('pelvis', 400);
      r.R('base', 0, 0, jolt); const low = sink * 3.3; r.P('pelvis', 0, -low, 0); r.S('chest', 1 - sink * 0.55, 1 - sink * 0.5, 1 - sink * 0.55); r.S('pelvis', 1 - sink * 0.5, 1, 1 - sink * 0.5); r.S('coil', 1, 1 + fly * (1 - sink) * 3.4, 1); if (sink > 0.5) r.hide('coil', 0);
      const floorY = -3.24 + low * 0.5; r.P('neck', sin(D * 9) * 0.6 * fly * (1 - gone), lerp(bob, hop + (floorY + low * 0.5) * smooth(T * 1.5) * 1, fly) - gone * 0, 0); r.R('neck', 0, D * 10 * fly, sin(T * 9) * 0.35 * (1 - gone)); if (sink > 0.98) for (const k of SIDES) { r.hide('ha' + k, 0); r.hide('ft' + k, 0); } r.S('base', max(0.02, 1 - gone), max(0.02, 1 - gone * 0.98), max(0.02, 1 - gone)); }
  },
};
const strikeUp = A => (A <= 0 ? 0 : A < 0.12 ? A / 0.12 : A < 0.5 ? 1 : 1 - smooth((A - 0.5) * 2));
