// The wardrobe: hats, ties and small props shared by the crowd. [x,y,z] is where the hat sits, r the head radius it has to fit
import { PAL } from '../config.js';
import * as K from './kit.js';
const { bbox, ball, blob, lathe, cyl, torus, tube, plate, rrect, suit, cap, glove, shoe, stroke, SHELL, FRONT } = K;
const { sin, cos, PI } = Math;
export const RED = '#dc3d2a', BLACK = '#170f0d', INK = BLACK, CREAM = PAL.cream, TEAL = '#1fae9f', GOLD = '#f5bb3d', PINK = '#f27f9c', GREEN = '#1c8a62', WINE = '#8a1a2c', CHROME = '#e4e9e2', SIDES = ['L', 'R'], SX = { L: 1, R: -1 };

const put = (b, bone, g, c, [x, y, z], t = [0, 0, 0], o = {}) => b.add(g, bone, { c, p: [x, y, z], r: t, ...o });
export const hat = {
  bowler(b, bone, p, r, { c = BLACK, band = RED, t = [-0.05, 0, 0.14] } = {}) { put(b, bone, lathe([[0, 0], [r * 1.42, r * 0.10], [r * 1.5, r * 0.22], [r * 1.36, r * 0.20], [r * 0.98, r * 0.10]], 14), c, p, t); put(b, bone, lathe([[r * 0.98, r * 0.08], [r * 1.0, r * 0.34]], 14), band, p, t); put(b, bone, lathe([[r * 0.99, r * 0.32], [r * 0.94, r * 0.66], [r * 0.66, r * 0.94], [0, r * 1.04]], 14), c, p, t, { gloss: 0.5 }); },
  boater(b, bone, p, r, { c = '#ffe7ae', band = RED, t = [-0.08, 0, -0.12] } = {}) { put(b, bone, cyl(r * 1.55, r * 1.55, r * 0.13, 16, 0.01), c, p, t); put(b, bone, lathe([[r * 0.96, 0], [r * 0.96, r * 0.36]], 14), band, p, t); put(b, bone, lathe([[r * 0.95, r * 0.34], [r * 0.95, r * 0.56, 1], [0, r * 0.58]], 14), c, p, t); },
  topper(b, bone, p, r, { c = BLACK, band = RED, h = 1.5, t = [-0.06, 0, 0.10] } = {}) { put(b, bone, lathe([[0, 0], [r * 1.36, r * 0.08], [r * 1.44, r * 0.20], [r * 0.9, r * 0.12]], 16), c, p, t); put(b, bone, lathe([[r * 0.88, r * 0.06], [r * 0.89, r * 0.38]], 14), band, p, t); put(b, bone, lathe([[r * 0.88, r * 0.36], [r * 0.90, r * h * 0.7], [r * 1.04, r * h, 1], [0, r * h * 1.02]], 14), c, p, t, { gloss: 0.6 }); },
  fez(b, bone, p, r, { c = RED, t = [-0.05, 0, -0.16] } = {}) { put(b, bone, lathe([[r * 0.86, 0], [r * 0.62, r * 0.98, 1], [0, r * 1.0]], 12), c, p, t); put(b, bone, tube([[0, r * 1.0, 0], [r * 0.5, r * 1.10, r * 0.1], [r * 0.82, r * 0.76, r * 0.16]], [r * 0.05, r * 0.06, r * 0.06], 5, false), GOLD, p, t); put(b, bone, lathe([[0, r * 0.38], [r * 0.15, r * 0.40], [r * 0.10, r * 0.72], [0, r * 0.76]], 7), GOLD, [p[0] + r * 0.86, p[1], p[2] + r * 0.16], t); },
  cap(b, bone, p, r, { c = TEAL, peak = BLACK, t = [-0.10, 0, 0] } = {}) { put(b, bone, K.cap(r * 1.08, 1.45, 12, 4), c, [p[0], p[1] - r * 0.1, p[2]], t, { s: [1, 0.86, 1] }); put(b, bone, blob(r * 0.80, r * 0.09, r * 0.62, 0.8, 10, 4), peak, [p[0], p[1] + r * 0.02, p[2] + r * 1.04], [0.16, 0, 0]); put(b, bone, ball(r * 0.13, 7, 5), peak, [p[0], p[1] + r * 0.82, p[2] - r * 0.05]); },
  beanie(b, bone, p, r, { c = GOLD, c2 = RED } = {}) { put(b, bone, cap(r, 1.5, 12, 4), c, p, [0, 0, 0], { s: [1, 0.8, 1] }); put(b, bone, cyl(r * 0.07, r * 0.07, r * 0.4, 6, 0.004), BLACK, [p[0], p[1] + r * 0.95, p[2]]); for (const s of [1, -1]) put(b, bone, blob(r * 0.52, r * 0.05, r * 0.18, 0.9, 8, 4), c2, [p[0] + s * r * 0.5, p[1] + r * 1.16, p[2]], [0.3 * s, 0, 0]); },
  fedora(b, bone, p, r, { c = '#7d5436', band = BLACK, t = [-0.10, 0, 0.10] } = {}) { put(b, bone, lathe([[0, 0], [r * 1.5, r * 0.02], [r * 1.62, r * 0.14], [r * 0.95, r * 0.12]], 16), c, p, t, { s: [1, 1, 1.05] }); put(b, bone, lathe([[r * 0.95, r * 0.08], [r * 0.93, r * 0.36]], 14), band, p, t); put(b, bone, lathe([[r * 0.93, r * 0.34], [r * 0.80, r * 0.92], [r * 0.45, r * 0.98], [0, r * 0.82]], 12), c, p, t, { s: [1, 1, 0.86] }); },
};
const BOW = [[0, 0.24], [0.9, 0.78], [1.75, 0.72], [1.95, 0.30], [1.86, -0.45], [1.45, -0.80], [0.8, -0.62], [0, -0.24], [-0.8, -0.62], [-1.45, -0.80], [-1.86, -0.45], [-1.95, 0.30], [-1.75, 0.72], [-0.9, 0.78]];
export function bow(b, bone, [x, y, z], s, c = RED, t = 0) { b.add(plate(BOW, 0.5, 0.10), bone, { cull: SHELL, c, p: [x, y, z], s }); b.add(bbox(s * 0.62, s * 0.84, s * 0.8, s * 0.24), bone, { cull: SHELL, c: t || c, p: [x, y, z + s * 0.06] }); }
// handlebar moustache
export const tache = (b, bone, [x, y, z], w, c = BLACK, up = 0.55) => b.pair(tube([[x + w * 0.02, y, z], [x + w * 0.45, y - w * 0.10, z - w * 0.02], [x + w * 0.92, y + w * 0.06, z - w * 0.22], [x + w * 1.10, y + w * up, z - w * 0.34]], [w * 0.20, w * 0.26, w * 0.13, w * 0.03], 6, false), bone, { c, mirror: true });
// a head in one piece: skull, jaw or chin and ears melted together. nose: its own clean drop shape, the one loud feature
export function noggin(b, bone, { c, y, r, jaw, chin, ear, nose, nc, cell = 0.075, melt = 0.09 }) {
  const q = [K.L([0, y, 0], r)]; if (jaw) q.push(K.L(jaw[0], jaw[1])); if (chin) q.push(K.S(...chin)); if (ear) for (const s of [1, -1]) q.push(K.L([ear[0] * s, ear[1], ear[2] || 0], [ear[3] * 0.62, ear[3], ear[3] * 0.62], [0, 0, -0.25 * s], { melt: 0.03 }));
  b.add(K.soft(q, { cell, melt }), bone, { c }); if (nose) b.add(tube(nose[0], nose[1], 9, 'tip'), bone, { c: nc });
}
// playing card facing +Z, centred
export function card(b, bone, { p, r = [0, 0, 0], w = 0.2, kind = 'heart', c, glow = 0.25, dyn = 0, pip = 0.6, back = true }) {
  const col = c || (kind === 'spade' ? INK : '#e0261f'), h = w * 1.42, m = new K.THREE.Matrix4().makeRotationFromEuler(new K.THREE.Euler(...r));
  const off = (x, y, z) => { const v = new K.THREE.Vector3(x, y, z).applyMatrix4(m); return [p[0] + v.x, p[1] + v.y, p[2] + v.z]; };
  b.add(plate(rrect(w, h, w * 0.14), 0.012, 0, 1), bone, { c: '#fffaf0', c2: '#f4d9b0', p, r, glow, dyn });
  b.add(plate(suit(kind, w * pip), 0.006, 0, 3), bone, { cull: FRONT, c: col, flat: true, p: off(0, 0, 0.009), r, glow: glow * 0.7 });
  if (back) b.add(plate(rrect(w * 0.82, h * 0.86, w * 0.1), 0.004, 0, 1), bone, { cull: [0, 0, -1, 0.05], c: '#e0261f', p: off(0, 0, -0.008), r, glow: 0.1 });
}
export const arm = (r, s, fwd, out, twist, bend) => r.hoseArm(s, fwd, out, twist, bend);
// one foot of a walk cycle. r.sink is the knee dip the whole body takes on the beat
export const step = (r, s, ph, L, A, H, z0 = 0, splay = 0.06, drop = 0, bow = 0.75) => {
  const q = s === 'L' ? ph : ph + PI, l = Math.max(0, sin(q)), z = -cos(q) * A, d = drop + r.sink; if (r.freeHips) r.P(s === 'L' ? 'thL' : 'thR', 0, -d, 0);
  r.hoseLeg(s, L, -(L - d) + l * H, z0 + z, l * (z < 0 ? 0.8 : -0.5) * Math.min(1, A * 4), splay, bow); return l;
};
// two hose legs in shoes, two hose arms in gloves. The usual body
export function limbs(b, { legs, arms }) {
  for (const s of SIDES) { const x = SX[s];
    if (legs) { b.hose('th' + s, legs.on || 'base', 'ft' + s, [legs.x * x, legs.y, legs.z || 0], legs.L, legs.r || 0.055, legs.r1 || legs.r || 0.05, { c: legs.c || BLACK, seg: 6, fc: legs.fc }); shoe(b, 'ft' + s, [(legs.fx || legs.x) * x, 0, 0.02], legs.shoe, legs.o); }
    if (arms) { b.hose('sh' + s, arms.on, 'ha' + s, [arms.x * x, arms.y, arms.z || 0], arms.L, arms.r || 0.05, arms.r1 || arms.r || 0.046, { c: arms.c || BLACK, seg: 6, fc: arms.fc }); glove(b, 'ha' + s, [arms.x * x, arms.y - arms.L, arms.z || 0], arms.glove, x, { pose: arms.pose?.[s] || 'open', c: arms.gc || '#ffffff' }); }
  }
}
// everyday walk with a bit of swagger. k.leg = hose length, k.sw stride, k.hi lift, k.sp splay
export function stroll(r, st, k) { for (const q of SIDES) step(r, q, st.ph, k.leg, k.sw * st.mv, k.hi * st.mv, (k.z || 0) * SX[q], (k.sp || 0.07) + st.dead * 0.9, (k.drop || 0) + st.windup * (k.wind || 0) + st.dead * k.leg * 0.4); }
export function swing(r, st, { base = 0.15, out = 0.35, bend = 0.8, sw = 0.8 } = {}) {
  const fl = K.ramp(st.dead, 0, 0.2), sc = st.scare * (1 - fl), j = st.joy; // arms go up when scared or thrown about, hold the belly when laughing
  for (const q of SIDES) { const d = SX[q], g = sin(st.ph) * d * st.mv; arm(r, q, base - g * sw + sc * (1.9 + sin(st.t * 15 + d) * 0.4) + fl * 0.6 + st.boo * 2.2 + j * 0.5, out + st.dip * 0.10 + sc * 0.25 + fl * 1.1 + st.boo * 0.5 - j * 0.25, 0, bend + g * 0.3 - sc * 0.4 - fl * 0.5 - st.boo * 0.6 + j * 0.9); }
}
