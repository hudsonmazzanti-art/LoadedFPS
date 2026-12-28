// What the five bosses share: faces that react, and parts that come loose as they lose.
// Bones named a1* / a2* turn up once a third / two thirds of the health is gone, z1* / z2* fall off then.
import * as K from './kit.js';
import { SIDES } from './crowd.js';
import { sculpt, stroke, lump, press } from '../sculpt.js';
const { cap, ball, blob, bbox, tube, lathe, cyl, clamp, smooth, SHELL, FRONT } = K, { sin, cos, abs, max, min, PI, atan2, floor } = Math, SX = { L: 1, R: -1 };

export const stageOf = hp => hp > .67 ? 0 : hp > .34 ? 1 : 2;
// keep only the triangles between two angles round Y (0 = +Z, toward +X)
export function sector(g, a0, a1) {
  const p = g.attributes.position, ix = g.index ? [...g.index.array] : Array.from({ length: p.count }, (_, i) => i), out = [], w = q => ((q % K.TAU) + K.TAU) % K.TAU, d = w(a1 - a0) || K.TAU;
  for (let i = 0; i < ix.length; i += 3) { const x = p.getX(ix[i]) + p.getX(ix[i + 1]) + p.getX(ix[i + 2]), z = p.getZ(ix[i]) + p.getZ(ix[i + 1]) + p.getZ(ix[i + 2]); if (w(atan2(x, z) - a0) < d) out.push(ix[i], ix[i + 1], ix[i + 2]); }
  g = g.clone(); g.setIndex(out); return g;
}
// eyelids that slide down from the top of the eyes, and three drops of sweat
export function face(b, { x, y, z, r, ry = 1.35, d = .5, asym = 1, c, top = y + .55, w = .75, zs = 0 }) {
  b.bone('lids', 'head', [0, y + r * ry, z]); for (const s of [1, -1]) { const R = r * (s < 0 ? asym : 1); b.add(cap(1, PI * .52, 14, 5), 'lids', { c, p: [x * s, y, z], s: [R * 1.12, R * ry * 1.06, R * d * 1.42] }); }
  b.bone('sweat', 'head', [0, y, zs]); for (const [px, py, k] of [[-w, top - .1, 1], [w, top, 1.15], [w * .45, top + .32, .8]]) b.add(lathe([[0, -.13], [.075, -.08], [.085, 0], [.05, .1], [0, .24]], 8), 'sweat', { c: '#8fe3ff', glow: .7, p: [px, py, zs + .1], r: [0, 0, px < 0 ? .5 : -.5], s: k });
}
const HIDE = /^([az])([12])/;
// mood: 'smug' when you miss, 'panic' when you win, 'mad' in the last third
export function feel(r, dt, s, st, o = {}) {
  const D = s.data || {}, hp = s.hp ?? 1, k = D.ruin ?? stageOf(hp), t = st.t, go = (n, v, q = 9) => (st[n] = st.fresh ? v : (st[n] || 0) + (v - (st[n] || 0)) * min(1, dt * q));
  const smug = go('smug', D.mood === 'smug' ? 1 : 0), panic = go('panic', D.mood === 'panic' ? 1 : 0), mad = go('mad', D.mood === 'mad' ? 1 : 0), tau = go('tau', D.taunt || 0, 7);
  if (!st.ru) st.ru = Object.keys(r.i).filter(n => HIDE.test(n)).map(n => [n, n[0] === 'a', +n[1]]);
  for (let i = 0; i < st.ru.length; i++) { const [n, on, at] = st.ru[i]; if ((k >= at) !== on) r.hide(n, 0); }
  if (r.i.lids !== undefined) r.S('lids', 1, max(.02, smug * .92 + mad * .45 - panic), 1);
  if (r.i.sweat !== undefined) { const q = t * 2.2 % 1; panic < .05 ? r.hide('sweat', 0) : r.S('sweat', (1 + q * .5) * panic, (1 + q * .35) * panic, panic); r.setRate('sweat', 60); }
  r.S('eyes', 1 + panic * .16, 1 + panic * .26, 1); r.P('eyes', 0, panic * .03, panic * (o.bulge ?? .06)); r.P('pupils', panic * sin(t * 31) * .025 + smug * .02, smug * -.03, 0);
  for (const q of SIDES) { r.P('brow' + q, 0, panic * .16 + (q === 'L' ? smug * .13 : -smug * .02) - mad * .04, 0); r.R('brow' + q, 0, 0, SX[q] * (-panic * .55 + mad * .14 + (q === 'L' ? -smug * .25 : 0))); }
  if (o.jaw !== 0) { r.S('jaw', 1 + smug * .10 - panic * .14, 1 + panic * .45 + smug * .06, 1); r.P('jaw', panic * sin(t * 23) * .02, -panic * .04 + smug * abs(sin(t * 11)) * -.03, 0); }
  return { smug, panic, mad, tau, k };
}
export const plaster = (b, bone, p, r, s = 1) => { for (const q of [.7, -.7]) b.add(bbox(.34 * s, .11 * s, .05, .02), bone, { cull: SHELL, c: '#ffd9ae', p, r: [r[0], r[1], q] }); };
export const crack = (b, bone, pts, w = .03) => b.add(tube(pts, pts.map((_, i) => w * (1 - i / pts.length * .7)), 4, false), bone, { c: '#170f0d' });
// ------------------------------------------------------------------ one clean surface at boss size (STYLE.md). Points in model units, q = how much smaller the sculpting bench is
const small = (s, q) => s.S ? { ...s, S: s.S.map(v => v * q) } : { ...s, c: s.c.map(v => v * q), r: s.r.map(v => v * q), ...(s.melt ? { melt: s.melt * q } : {}) };
export { stroke, lump };
export function mold(b, bone, shapes, { cell = .08, melt = .16, q = .1, marks = [], w = .03, at = [0, 0, 0], ...o }) {
  const g = sculpt(shapes.map(s => small(s, q)), { cell: cell * q, melt: melt * q, groove: .004, line: .0016 }); g.deleteAttribute('uv'); g.scale(1 / q, 1 / q, 1 / q); b.add(g, bone, { ...o, p: at });
  for (const m of marks) { const P = press(m.map(p => p.map(v => v * q)), .0004).map(p => p.map(v => v / q)); const n = P.length - 1; b.add(tube(P, P.map((_, i) => w * (.25 + .75 * sin(i / n * PI))), 4, false), bone, { c: '#170f0d', p: at, s: o.s }); }
}
// one glove: slim knuckles, plump tips, three ink darts, a rolled cuff. Same call as the shared glove
export function mitt(b, bone, p, s, side, { back = 1, pose = 'open', c = '#ffffff' } = {}) {
  const f = pose === 'fist', B = back, G = f ? [-1, 0, 1].map(i => stroke([[i * .36, -.76, -.06], [i * .39, -1.14, .10], [i * .39, -1.08, .44], [i * .36, -.74, .48]], [.19, .225, .235, .20], { id: i + 1, per: 3 })) : [-1, 0, 1].map(i => stroke([[i * .34, -.98, 0], [i * .47, -1.42, -B * .05], [i * .55, -1.84 + abs(i) * .12, -B * .24]], [.185, .205, .25], { id: i + 1, per: 3 }));
  const T = f ? stroke([[-side * .44, -.42, .06], [-side * .66, -.74, .36], [-side * .20, -.80, .74]], [.20, .20, .235], { id: 3, per: 3 }) : stroke([[-side * .34, -.48, 0], [-side * .80, -.76, .02], [-side * 1.04, -1.20, -B * .08]], [.20, .195, .255], { id: 3, per: 3 });
  const z = B * .5, gaps = [-1, 1].map(i => f ? [[i * .19, -.98, .7], [i * .195, -1.16, .5], [i * .195, -1.3, .16], [i * .19, -1.1, -.3]] : [[i * .17, -.92, z], [i * .20, -1.12, z], [i * .235, -1.34, z]]), darts = [-1, 0, 1].map(i => [[i * .20, -.40, B], [i * .235, -.56, B], [i * .25, -.72, B]]);
  mold(b, bone, [lump([0, -.68, f ? .05 : 0], [.58, .50, f ? .42 : .34]), stroke([[0, -.02, 0], [0, -.5, 0]], [.29, .40]), ...G, T], { q: .06, cell: .22, melt: .22, c, glow: .1, at: p, s, marks: [...gaps, ...(f ? [] : darts)], w: .05 });
  b.add(lathe([[.34, -.10], [.47, -.08], [.53, .02], [.49, .13], [.34, .15]], 14), bone, { c, glow: .1, p, s });
}
// one shoe: a fat toe that melts into the heel, on a flat sole
export function boot(b, bone, [x, y, z], s, { c = '#170f0d', sole = '#c98a4a', spat } = {}) {
  mold(b, bone, [lump([0, .78, .92], [.98, .74, .98]), lump([0, .72, -.30], [.66, .60, .72]), stroke([[0, .8, -.2], [0, 1.55, -.26]], [.56, .44])], { q: .07, cell: .40, melt: .7, c, at: [x, y, z], s });
  if (spat) b.add(lathe([[.92, .84], [.78, 1.24], [.68, 1.66], [.46, 1.70]], 14, .92, 1.05), bone, { c: spat, p: [x, y, z - .26 * s], s });
  b.add(cyl(1, 1, .24, 16, .06), bone, { c: sole, p: [x, y + s * .12, z + s * .32], s: [s * 1.02, s, s * 1.68] });
  b.add(ball(1, 7, 4), bone, { c: '#ffffff', glow: 1, cull: [0, 1, 0, .05], p: [x - s * .34, y + s * 1.38, z + s * 1.28], s: [s * .26, s * .10, s * .18], r: [.5, 0, .35] });
}
