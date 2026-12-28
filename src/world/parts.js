// Shared builders for the newer levels (express, deepend, midway): walls with doors and windows, steps, portals, rails, ground outside.
import * as THREE from 'three';
import { PAL } from '../config.js';
import { mix, mul, rng, three } from './kit.js';
import * as P from './props.js';
const { BR, BRD, WD, WDD, GOLD } = P, TAU = Math.PI * 2, HP = Math.PI / 2;

export function parts(K, { nose = BR, side = [WDD, '#7a2a18'], S0 = 10 } = {}) {
  const block = (x0, z0, x1, z1, y = 0, h = S0) => K.solid((x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, h - y, z1 - z0, { wall: true });
  // o: { dado, low, tex, sc, tint, base, rail, crown }. gaps: [[from, to, top, sill]] openings along the wall, sill > 0 for a window
  const wall = (cx, cz, ry, L, H, o, f) => K.at(cx, 0, cz, ry, () => {
    const gaps = (o.gaps || []).slice().sort((a, b) => a[0] - b[0]), d = o.dado || 0, Q = v => Math.max(1, Math.round(v / 1.7));
    const face = (x0, x1, y0, y1) => { if (x1 - x0 < .02 || y1 - y0 < .02) return; const w = x1 - x0; if (y0 < d) K.quad([x0, y0, 0], [w, 0, 0], [0, Math.min(d, y1) - y0, 0], Q(w), 2, o.low, { gloss: .05 }); const y = Math.max(y0, d); if (y1 - y > .02) K.use(o.tex || 'solid', () => K.quad([x0, y, 0], [w, 0, 0], [0, y1 - y, 0], Q(w), Q(y1 - y), o.tint || '#ffffff', { uvr: [x0 / (o.sc || 3), y / (o.sc || 3), x1 / (o.sc || 3), y1 / (o.sc || 3)] })); };
    let a = -L / 2; const skirt = (x0, x1) => { const w = x1 - x0, m = (x0 + x1) / 2; if (w < .1) return; K.box(m, 0, .04, w, .28, .1, o.base || WDD, { b: .03 }); if (d) K.box(m, d - .07, .05, w, .15, .13, o.rail || BR, { b: .04, gloss: .8 }); };
    for (const [g0, g1, top, sill = 0] of gaps) { face(a, g0, 0, H); face(g0, g1, top, H); if (sill) face(g0, g1, 0, sill); a = g1; } face(a, L / 2, 0, H);
    a = -L / 2; for (const [g0, g1, , sill = 0] of gaps) if (!sill || sill < d) { skirt(a, g0); if (sill) K.box((g0 + g1) / 2, 0, .04, g1 - g0, .28, .1, o.base || WDD, { b: .03 }); a = g1; } skirt(a, L / 2);
    if (o.crown) { K.box(0, H - .5, .14, L, .5, .3, [mul(o.crown, .6), o.crown], { b: .06 }); K.box(0, H - .6, .2, L, .12, .42, o.rail || BR, { b: .04, gloss: .7 }); } f && f(); });
  const step = (x0, z0, x1, z1, y, tex, sc, tint = '#ffffff', sd = side, ns = nose) => { const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, e = .07; K.slab(cx, 0, cz, w, y - .001, d, sd, { q: 2 }); if (tex) K.use(tex, () => K.floor(x0 + .04, z0 + .04, x1 - .04, z1 - .04, y + .002, sc, tint));
    for (const s of [-1, 1]) { K.box(cx, y - .06, cz + s * (d / 2 - e / 2 + .01), w, .066, e, ns, { b: .02, gloss: .7 }); K.box(cx + s * (w / 2 - e / 2 + .01), y - .06, cz, e, .066, d, ns, { b: .02, gloss: .7 }); } K.solid(cx, 0, cz, w, y, d, { walk: true }); };
  // a carved doorway round a gate, with a badge over it: badge(f) draws on the side facing f
  const portal = (x, z, ry, c, badge, t = .84) => K.at(x, 0, z, ry, () => { for (const s of [-1, 1]) { K.box(s * 2.72, 0, 0, .44, 3.62, t, [mul(c, .55), c], { b: .07, gloss: .12 }); K.box(s * 2.72, 0, 0, .56, .34, t + .12, BR, { b: .06, gloss: .85 }); K.box(s * 2.72, 3.1, 0, .54, .2, t + .1, BR, { b: .05, gloss: .85 }); } K.box(0, 3.41, 0, 6.2, .42, t + .02, [mul(c, .7), c], { b: .07, gloss: .12 }); K.box(0, 3.8, 0, 6.5, .14, t + .18, BR, { b: .05, gloss: .85 }); K.box(0, 0, 0, 5, .02, .8, BRD, { b: .004 }); if (badge) for (const f of [-1, 1]) K.at(0, 3.98, f * (t / 2 - .06), f > 0 ? 0 : Math.PI, badge); });
  const ceil = (x0, z0, x1, z1, y, cols, q) => { const nx = Math.round((x1 - x0) / q), nz = Math.round((z1 - z0) / q), a = (x1 - x0) / nx, b = (z1 - z0) / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) K.quad([x0 + i * a, y, z0 + j * b], [a, 0, 0], [0, 0, b], 1, 1, cols[(i + j) % cols.length]); };
  // flat outside pieces that carry their own light
  const paper = (x, y0, z, w, h, ry, c, glow = 1) => { const C = Math.cos(ry), S = Math.sin(ry); K.add({ pos: [-w / 2 * C + x, y0, w / 2 * S + z, w / 2 * C + x, y0, -w / 2 * S + z, w / 2 * C + x, y0 + h, -w / 2 * S + z, -w / 2 * C + x, y0 + h, w / 2 * S + z], nor: [S, 0, C, S, 0, C, S, 0, C, S, 0, C], idx: [0, 1, 2, 0, 2, 3] }, 0, 0, 0, c, { glow }); };
  const bottles = (x, y, z, n, gap, seed) => { const r = rng(seed), bc = [PAL.teal, PAL.orange, PAL.red, PAL.mustard, '#2f8a4c', PAL.cream, PAL.pink, '#8a3a1a']; for (let i = 0; i < n; i++) { const h = .34 + r() * .22, q = .06 + r() * .025, c = bc[(r() * bc.length) | 0], X = x + (i - (n - 1) / 2) * gap; K.react('glass', X, y + h / 2, z, .15, () => K.lathe(X, y, z, [[q, 0], [q, h * .6], [q * .35, h * .78], [q * .35, h], [0, h]], [mul(c, .7), c], { seg: 7, gloss: .3, glow: .22 }), { col: c }); } };
  const coupe = (x, y, z, c = PAL.pink) => K.react('glass', x, y + .14, z, .14, () => { K.lathe(x, y, z, [[.07, 0], [.012, .02], [.012, .12], [.09, .22]], c, { seg: 8, glow: .4 }); K.ball(x, y + .21, z, .03, PAL.red, { seg: 6, vseg: 4 }); }, { col: c });
  const disc = (x, y, z, r, d, c, o = {}) => K.add(three(new THREE.CylinderGeometry(r, r + (o.fl || 0), d, o.seg || 28)), x, y, z, c, { rx: HP, ...o }); // a round plate facing +z
  const face = (x, y, z, k, o = {}) => { for (const s of [-1, 1]) { K.ball(x + s * .24 * k, y, z, .15 * k, '#fffaf0', { sz: .35, sy: 1.45, glow: .55 }); K.ball(x + s * .24 * k + .03 * k, y - .03 * k, z + .05 * k, .08 * k, PAL.ink, { sz: .3, sy: 1.3 }); } if (o.smile !== false) K.torus(x, y - .16 * k, z + .02, .3 * k, .035 * k, o.ink || PAL.ink, { stand: true, arc: Math.PI, rz: Math.PI, seg: 14, tseg: 4 }); };
  const crate = (x, y, z, s, ry, c = '#a8683a', o = {}) => K.at(x, y, z, ry, () => { const h = o.h || s; K.box(0, 0, 0, s, h, s, [mul(c, .55), c], { b: .05 }); for (const a of [-1, 1]) { K.box(a * (s / 2 - .08), 0, 0, .18, h + .02, s + .06, mul(c, .72), { b: .02 }); K.box(0, a > 0 ? h - .15 : 0, 0, s + .06, .16, s + .06, mul(c, .8), { b: .02 }); } if (o.mark) { K.box(0, h / 2 - .02 - s * .17, s / 2 + .02, s * .36, s * .36, .03, o.mark, { b: .008, rz: Math.PI / 4 }); } K.solid(0, 0, 0, s, h, s); });
  return { block, wall, step, portal, ceil, paper, bottles, coupe, disc, face, crate };
}
