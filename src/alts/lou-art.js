// Longshot Lou: a lanky race caller wearing a pantomime horse round his waist
import * as K from '../enemies/kit.js';
import { face as mug, plaster, mold, mitt, boot, stroke, lump } from '../enemies/bosskit.js';
import { act, face } from '../enemies/headliners.js';
import { arm, SIDES, RED, BLACK, CREAM, TEAL, GOLD } from '../enemies/crowd.js';
const { FRONT, SHELL, bbox, ball, blob, lathe, cyl, torus, tube, plate, suit, eyes, crosses, grin, lerp, smooth, ramp, outBack, outCubic, inCubic, bounceOut, spring, newSpring, TAU } = K, { sin, cos, abs, max, min, PI, floor } = Math, SX = { L: 1, R: -1 };
const SKIN = '#ffe0bd', HORSE = '#c07a40', MANE = '#3a1a10', WH = '#fffaf0';
export const lou = {
  detail: 0.65, muzzle: ['chest', 0, 2.9, 1.4], beats: 0.5, dip: 0.14,
  build(b) {
    b.bone('pelvis', 'base', [0, 1.45, 0]); b.bone('chest', 'pelvis', [0, 1.95, 0]); face(b, { n: 3.02, jaw: [0, 3.36, 0.2] }, { x: 0.17, y: 3.74, z: 0.42 }, 4.02); b.bone('cap', 'head', [0, 3.98, 0]);
    b.bone('mare', 'pelvis', [0, 1.55, 0]); b.bone('nag', 'mare', [0, 1.95, 1.25]); b.bone('chop', 'nag', [0, 2.12, 1.86]); b.bone('tail', 'mare', [0, 1.75, -1.15]); b.bone('skirt', 'mare', [0, 1.6, 0]);
    for (const [n, q] of [['z1ear', 'nag'], ['a1hurt', 'head'], ['a1nag', 'nag'], ['z2skirt', 'skirt'], ['a2patch', 'skirt'], ['a2hurt', 'head'], ['z2bill', 'cap'], ['a2hair', 'cap']]) b.bone(n, q, b.at(q).slice());
    // his own legs, and what he wears under the horse
    for (const s of SIDES) { const x = SX[s]; b.hose('th' + s, 'pelvis', 'ft' + s, [0.34 * x, 1.42, 0], 1.04, 0.17, 0.13, { c: WH, seg: 9 }); b.add(lathe([[0.17, 0.30], [0.21, 0.36], [0.22, 0.72], [0.19, 0.78]], 12), 'ft' + s, { c: BLACK, p: [0.36 * x, 0, -0.04] }); boot(b, 'ft' + s, [0.36 * x, 0, 0.04], 0.30, { c: BLACK, sole: GOLD }); }
    b.add(lathe([[0.60, 1.12], [0.66, 1.30], [0.60, 1.66], [0.42, 1.80]], 22), 'pelvis', { fc: (x, y, z) => ((floor((Math.atan2(x, z) / TAU + 1) * 14) + floor(y * 5)) % 3 ? WH : RED) });
    // the horse: one barrel and neck, a striped racing cloth over it
    mold(b, 'mare', [lump([0, 1.72, 0.05], [0.94, 0.42, 1.22]), stroke([[0, 1.80, 1.0], [0, 2.02, 1.34]], [0.44, 0.34])], { c: HORSE, cell: 0.17, melt: 0.35 });
    const skirt = (bn, a0, a1) => { const n = 26, g = []; for (let i = 0; i < n; i++) { const m = (i + 0.5) / n * TAU; if (m < a0 || m >= a1) continue; const A = i / n * TAU, B = (i + 1) / n * TAU, w = (A2) => 0.03 * (floor(A2 / TAU * n + 0.5) % 2 ? 1 : -1), P = (r, y, q) => [sin(q) * (r + w(q)), y, cos(q) * (r + w(q)) * 1.30]; const c = i % 2 ? TEAL : WH, geo = new K.THREE.BufferGeometry(), v = [P(0.93, 1.80, A), P(0.93, 1.80, B), P(1.10, 1.28, B), P(1.10, 1.28, A), P(1.20, 0.80, B), P(1.20, 0.80, A)], pos = [], id = [0, 3, 1, 1, 3, 2, 3, 5, 2, 2, 5, 4]; for (const k of id) pos.push(...v[k]); const back = []; for (let k = 0; k < id.length; k += 3) for (const q of [id[k], id[k + 2], id[k + 1]]) back.push(...v[q].map((u, j) => (j === 1 ? u : u * 0.975))); geo.setAttribute('position', new K.THREE.Float32BufferAttribute(pos.concat(back), 3)); geo.computeVertexNormals(); geo.setIndex(Array.from({ length: 24 }, (_, k) => k)); b.add(geo, bn, { c }); } void g; };
    skirt('skirt', 0, 0.9); skirt('z2skirt', 0.9, 2.3); skirt('skirt', 2.3, TAU + 1);
    b.add(tube(Array.from({ length: 25 }, (_, i) => { const q = i / 24 * TAU; return [sin(q) * 0.95, 1.80, cos(q) * 1.24]; }), Array(25).fill(0.055), 6), 'skirt', { c: GOLD });
    b.add(plate([[-0.30, 0.28], [0.30, 0.28], [0.26, -0.24], [-0.34, -0.20]], 0.04), 'a2patch', { c: RED, p: [-1.13, 1.12, 0.3], r: [0, -PI / 2 + 0.2, 0.1] });
    for (const s of [1, -1]) { b.add(cyl(0.26, 0.26, 0.05, 16, 0.01), 'skirt', { c: WH, p: [1.06 * s, 1.44, -0.1], r: [0, 0, PI / 2 - 0.18 * s] }); b.add(plate(K.scalePts(K.SEVEN, 0.26), 0.04, 0, 1), 'skirt', { c: RED, p: [1.10 * s, 1.44, -0.1], r: [0, s * PI / 2, 0] }); }
    // horse head with ideas of its own
    mold(b, 'nag', [stroke([[0, 2.02, 1.28], [0, 2.36, 1.46]], [0.33, 0.31]), stroke([[0, 2.42, 1.46], [0, 2.30, 1.82], [0, 2.22, 2.06]], [0.33, 0.24, 0.27])], { c: HORSE, cell: 0.10, melt: 0.2, marks: [] }); mold(b, 'nag', [stroke([[0, 2.28, 2.02], [0, 2.24, 2.12]], [0.285, 0.25])], { c: CREAM, cell: 0.10 });
    b.add(blob(0.24, 0.13, 0.30, 0.9, 12, 7), 'chop', { c: CREAM, p: [0, 2.00, 2.00] }); b.add(bbox(0.34, 0.12, 0.10, 0.03), 'nag', { c: '#fffdf4', p: [0, 2.07, 2.24], glow: 0.4 }); for (const x of [-0.055, 0.055]) b.add(bbox(0.012, 0.11, 0.02, 0.004), 'nag', { c: BLACK, p: [x, 2.07, 2.295] });
    for (const s of [1, -1]) { b.add(ball(0.04, 6, 5), 'nag', { c: BLACK, p: [0.11 * s, 2.36, 2.32] }); b.add(blob(0.12, 0.17, 0.08, 1, 12, 7), 'nag', { c: '#ffffff', p: [0.17 * s, 2.60, 1.70], r: [-0.4, 0.45 * s, 0], glow: 0.7 }); b.add(blob(0.05, 0.085, 0.03, 1, 8, 5), 'nag', { c: BLACK, p: [0.185 * s, 2.585, 1.785], r: [-0.4, 0.45 * s, 0] }); mold(b, s > 0 ? 'z1ear' : 'nag', [stroke([[0.18 * s, 2.66, 1.38], [0.30 * s, 2.98, 1.36]], [0.12, 0.03])], { c: HORSE, cell: 0.08 }); }
    mold(b, 'nag', [stroke([[0, 2.76, 1.50], [0, 2.66, 1.16], [0, 2.26, 1.02]], [0.13, 0.20, 0.17]), stroke([[0, 2.78, 1.44], [0.05, 2.78, 1.72]], [0.14, 0.05])], { c: MANE, cell: 0.11 }); b.add(torus(0.275, 0.035, 5, 18), 'nag', { c: RED, p: [0, 2.31, 1.86], r: [0.35, 0, 0] });
    plaster(b, 'a1nag', [0.0, 2.72, 1.72], [-0.7, 0], 0.7);
    mold(b, 'tail', [stroke([[0, 1.80, -1.16], [0, 1.96, -1.62], [0, 1.30, -1.86], [0.06, 0.92, -1.70]], [0.12, 0.17, 0.21, 0.04])], { c: MANE, cell: 0.13 });
    // racing silks: slim body, wide shoulders, halves in two colours
    b.add(lathe([[0.48, 1.62], [0.52, 1.90], [0.60, 2.35], [0.74, 2.74], [0.66, 2.98], [0.34, 3.12], [0.2, 3.16]], 28, 1.12, 0.74), 'chest', { fc: (x, y, z) => { const q = (x > 0) !== (y > 2.42); return q ? RED : GOLD; } });
    for (const s of SIDES) { const x = SX[s]; b.add(blob(0.30, 0.28, 0.30, 0.9, 14, 8), 'chest', { c: x > 0 ? GOLD : RED, p: [0.76 * x, 2.86, 0] }); b.hose('sh' + s, 'chest', 'ha' + s, [0.84 * x, 2.88, 0], 1.18, 0.17, 0.13, { seg: 9, c: x > 0 ? GOLD : RED }); b.add(cyl(0.20, 0.18, 0.18, 12, 0.03), 'ha' + s, { c: WH, p: [0.84 * x, 1.80, 0] }); mitt(b, 'ha' + s, [0.84 * x, 1.68, 0], 0.44, x, { pose: 'fist' }); }
    for (let i = 0; i < 3; i++) b.add(ball(0.055, 8, 5), 'chest', { c: WH, p: [0, 2.78 - i * 0.24, 0.51 - i * 0.055], cull: FRONT }); b.add(torus(0.27, 0.09, 6, 18), 'chest', { c: WH, p: [0, 3.10, 0.02], r: [PI / 2, 0, 0] });
    for (const s of [1, -1]) b.add(plate([[0, 0.08], [0.36, 0.20], [0.36, -0.20], [0, -0.08]], 0.10, 0.03), 'chest', { c: TEAL, p: [0, 3.02, 0.44], r: [0, 0, s > 0 ? 0 : PI] }); b.add(ball(0.09, 8, 6), 'chest', { c: TEAL, p: [0, 3.02, 0.48] });
    // the horn and the flag
    b.bone('horn', 'haR', [-0.84, 1.42, 0.12]); b.add(lathe([[0.10, 0.40], [0.13, 0.30], [0.16, 0], [0.30, -0.70], [0.56, -1.05], [0.60, -1.06], [0.54, -1.0], [0.22, -0.55], [0, -0.5]], 22), 'horn', { p: [-0.84, 1.42, 0.24], fc: (x, y, z, nx, ny) => (y > 0.2 ? BLACK : y > -0.05 ? GOLD : ny > 0.25 ? '#ffe9c4' : x * x + z * z > 0.26 ? WH : RED) }); 
    b.bone('flag', 'haL', [0.84, 1.36, 0.2]); b.add(cyl(0.035, 0.035, 1.7, 7, 0.01), 'flag', { c: '#7a3b1c', p: [0.84, 1.36, 0.62], r: [PI / 2, 0, 0] }); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) b.add(bbox(0.03, 0.225, 0.225, 0.004), 'flag', { c: (i + j) % 2 ? BLACK : WH, p: [0.86 + sin(i * 1.4) * 0.05, 1.22 - i * 0.22, 0.82 + j * 0.22] });
    // face: all chin and teeth under a very long bill
    b.add(cyl(0.15, 0.14, 0.42, 10, 0.02), 'neck', { c: SKIN, p: [0, 3.14, 0] });
    mold(b, 'head', [lump([0, 3.74, 0.02], [0.40, 0.42, 0.40]), lump([0, 3.46, 0.12], [0.30, 0.26, 0.30]), stroke([[0, 3.66, 0.42], [0, 3.60, 0.66], [0, 3.54, 0.72]], [0.09, 0.105, 0.09], { melt: 0.06 }), stroke([[-0.38, 3.72, 0], [-0.50, 3.78, -0.02]], [0.08, 0.10]), stroke([[0.38, 3.72, 0], [0.50, 3.78, -0.02]], [0.08, 0.10])], { c: SKIN, cell: 0.082, melt: 0.13 });
    mold(b, 'jaw', [lump([0, 3.30, 0.16], [0.33, 0.20, 0.28]), lump([0, 3.14, 0.30], [0.20, 0.15, 0.17])], { c: SKIN, cell: 0.085, melt: 0.12 }); grin(b, 'jaw', { y: 3.40, z: 0.44, w: 0.28, h: 0.17, up: 0.22, wrap: 0.75, teeth: 7, gold: 3 });
    eyes(b, { x: 0.17, y: 3.77, z: 0.36, r: 0.15, ry: 1.35, d: 0.55, tilt: 0.12, asym: 0.92, rim: 0.016, seg: 14 }); crosses(b, 'dead', { x: 0.165, y: 3.80, z: 0.47, r: 0.12 }); for (const s of SIDES) { const x = SX[s]; b.add(tube([[0.06 * x, 4.00, 0.46], [0.18 * x, 4.06, 0.45], [0.32 * x, 4.00, 0.36]], [0.03, 0.05, 0.02], 5), 'brow' + s, { c: MANE }); }
    mold(b, 'head', [stroke([[-0.30, 3.55, 0.45], [0, 3.55, 0.60], [0.30, 3.55, 0.45]], [0.02, 0.075, 0.02]), stroke([[-0.30, 3.55, 0.45], [-0.44, 3.66, 0.38]], [0.03, 0.012]), stroke([[0.30, 3.55, 0.45], [0.44, 3.66, 0.38]], [0.03, 0.012])], { c: MANE, cell: 0.05, melt: 0.05 });
    b.add(cap3(0.45), 'cap', { p: [0, 4.08, -0.05], r: [-0.12, 0, 0], fc: (x, y, z) => (floor((Math.atan2(x, z) / TAU + 1) * 8 + 0.5) % 2 ? RED : GOLD) }); b.add(ball(0.08, 8, 6), 'cap', { c: WH, p: [0, 4.53, -0.10] }); b.add(torus(0.445, 0.04, 5, 24), 'cap', { c: WH, p: [0, 4.10, -0.05], r: [PI / 2 - 0.12, 0, 0] });
    b.add(plate([[-0.36, 0], [-0.32, 0.30], [-0.17, 0.50], [0.17, 0.50], [0.32, 0.30], [0.36, 0]], 0.05, 0.02, 6), 'z2bill', { c: RED, p: [0, 4.17, 0.32], r: [PI / 2 - 0.30, 0, 0] }); mold(b, 'a2hair', [0, 1, 2].map(i => stroke([[(i - 1) * 0.13, 4.30, 0.1], [(i - 1) * 0.28, 4.66 - abs(i - 1) * 0.08, 0.04]], [0.07, 0.015])), { c: MANE, cell: 0.05 });
    plaster(b, 'a1hurt', [0.26, 3.52, 0.40], [0, 0.5], 0.7); b.add(blob(0.20, 0.24, 0.06, 0.9, 12, 6), 'a2hurt', { c: '#a45bbd', p: [-0.165, 3.79, 0.345], r: [0, -0.25, 0] }); b.add(blob(0.13, 0.12, 0.12, 1, 9, 6), 'a2hurt', { c: RED, p: [0.3, 4.12, 0.22], gloss: 0.5 });
    mug(b, { x: 0.17, y: 3.77, z: 0.36, r: 0.15, ry: 1.35, d: 0.55, c: '#e8b890', top: 4.0, w: 0.66 });
  },
  init(st) { st.a = newSpring(); st.b = newSpring(); st.c = newSpring(); }, reset(st) { st.a.fill(0); st.b.fill(0); st.c.fill(0); st.stun = 0; st.run = 0; },
  animate(r, dt, s, st) {
    const q = act(r, dt, s, st, { rise: 0, L: 1.04, A: 0.44, H: 0.26, crouch: 0.16 }), { t, m, ph, W, A, D, up, h, on, go, br, sw, limp, tau } = q, shout = q.k('shout'), gal = q.k('gallop'), photo = q.k('photo'), wave = q.k('stampede', 'hurdles'), slips = q.k('slips');
    st.run += ((s.data?.run ? 1 : 0) - st.run) * min(1, dt * 12); const sp = q.sp, comin = sp < 0.62 ? 1 : 0, g = max(st.run, comin, W * gal * 0.25), gp = t * 17;
    if (sp < 1) { const x = ramp(sp, 0, 0.40); r.setRate('base', 400); r.P('base', (1 - x) * -13, abs(sin(gp * 0.5)) * 0.5 * (1 - x), 0); r.R('base', -sin(ramp(sp, 0.34, 0.6) * PI) * 0.45, (1 - ramp(sp, 0.26, 0.42)) * PI / 2, 0); }
    // the pantomime horse has its own bounce, half a beat behind him
    const nod = spring(st.a, sin(ph * 2 - 0.8) * 0.16 * m + g * sin(gp) * 0.32 - up * 0.22 + h * 0.3 - st.hurt * 0.3, 90, 6, dt); r.setRate('nag', 60); r.R('nag', nod + sin(t * 1.3) * 0.05, sin(t * 0.8) * 0.18 * (1 - go), 0); r.R('chop', 0.12 + abs(sin(t * 3)) * 0.10 + go * 0.3 + g * 0.25 + tau * abs(sin(t * 14)) * 0.4, 0, 0);
    r.R('mare', g * sin(gp + 0.6) * 0.16 + spring(st.b, sin(ph) * 0.05 * m, 70, 6, dt), sin(ph) * 0.10 * m, sin(ph) * 0.05 * m); r.P('mare', 0, g * abs(sin(gp * 0.5)) * 0.14, 0); r.setRate('mare', 60); r.R('tail', -0.15 - g * 0.9, sin(t * 3.4) * 0.35 + sin(ph) * 0.3 * m, 0); r.R('skirt', 0, 0, spring(st.c, sin(ph) * 0.09 * m, 60, 5, dt));
    if (gal) { r.R('chest', -W * 0.25 + st.run * 0.5, 0, 0); r.R('neck', -st.run * 0.42, 0, 0); r.P('base', 0, st.run * abs(sin(gp * 0.5)) * 0.28, 0); r.setRate('base', 90); }
    r.P('cap', 0, abs(sin(ph)) * 0.03 * m + h * 0.05 + g * 0.05, 0); r.R('cap', -0.04, 0, q.stun * 0.3);
    for (const k of SIDES) { const d = SX[k]; let F = 0.35 - sw * d * 0.7, O = 0.42 + br * 0.03, B = 0.7;
      if (k === 'R' && !go && !tau) { F = 0.30 + sin(t * 2) * 0.08; B = 0.55; O = 0.62; } if (k === 'L') { F += wave * (up * 1.7 + on * 1.9 + go * sin(t * 13) * 0.5); O += wave * go * 0.2; B -= wave * go * 0.55; F += slips * (up * 0.7 + on * (0.9 + sin(A * TAU * 3) * 0.7)); }
      if (k === 'R') { F = lerp(F, 1.62 - on * 0.1, shout * go); B = lerp(B, 0.15, shout * go); O = lerp(O, 0.1, shout * go); F += slips * (up * 0.3 + on * 0.6); } if (photo) { F = lerp(F, 1.5, go); B = lerp(B, 1.0, go); O = lerp(O, 0.12, go); }
      if (g > 0.05) { F = lerp(F, 1.0 + sin(gp) * 0.35, g); B = lerp(B, 1.0, g); O = lerp(O, 0.25, g); } if (tau) { F += tau * (k === 'R' ? 1.5 : 0.6); O += tau * 0.3; B += tau * (0.6 + sin(t * 12 + d) * 0.3); } if (q.M.panic > 0.05) { F += q.M.panic * 1.9; O += q.M.panic * 0.4; B += sin(t * 23 + d) * 0.2; }
      arm(r, k, lerp(F, 0.1, limp * (D ? 0 : 1)), lerp(O, 0.75, limp * (D ? 0 : 1)), 0, max(0.05, lerp(B, 0.3, limp))); }
    // the horse has had enough: it bolts, he hangs there a moment, looks down, and drops flat
    if (D) { const off = ramp(D, 0.10, 0.34), hang = ramp(D, 0.08, 0.2), dn = ramp(D, 0.58, 0.69), flat = ramp(D, 0.66, 0.70), pop = bounceOut(ramp(D, 0.72, 0.9)); r.setRate('base', 400); r.setRate('mare', 400); r.P('mare', 0, abs(sin(D * 60)) * 0.3 * off * (1 - off), inCubic(off) * 11); r.R('mare', sin(D * 60) * 0.15 * off, 0, 0); if (off > 0.96) r.hide('mare', 0); r.P('base', 0, hang * 1.25 * (1 - inCubic(dn)) + sin(D * 40) * 0.04 * hang * (1 - dn), 0); r.S('base', 1 + flat * 0.55 - pop * 0.2, 1 - flat * 0.86 + pop * 0.08, 1 + flat * 0.55 - pop * 0.2); r.R('neck', ramp(D, 0.38, 0.46) * 0.75 * (1 - flat), 0, 0); r.P('cap', 0, dn * (1 - ramp(D, 0.74, 0.98)) * 2.4, 0); r.R('cap', 0, D * 14 * dn, 0); r.setRate('cap', 200);
      for (const k of SIDES) { const w = hang * (1 - dn) * (1 - ramp(D, 0.36, 0.42)); arm(r, k, 0.4 + w * sin(D * 90 + SX[k]) * 1.2 + dn * 2.4, 0.7 + dn * 0.4, 0, 0.5); } }
  },
};
function cap3(R) { return K.cap(R, PI * 0.5, 18, 6); }
