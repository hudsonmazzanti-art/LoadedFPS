// Reusable set pieces built with the Kit.
import * as THREE from 'three';
import { PAL, SYMBOL_IDS } from '../config.js';
import { mix, mul, rng, lin, three } from './kit.js';
import { symRect } from './textures.js';
const TAU = Math.PI * 2;
export const BR = '#d99a35', BRD = '#8a5418', WD = '#7a3b1c', WDD = '#43200f', CR = '#ffe9c4', GOLD = '#f6b83c', AMB = '#ffb347';

// ------------------------------------------------------------------ lamps
export function globe(K, x, y, z, r, c = '#ffd58a', o = {}) { // glowing glass ball
  K.react('globe', x, y, z, r, () => { K.ball(x, y, z, r, (px, py) => mix(c, '#fff4d8', .35 + .4 * (py + 1) / 2), { glow: 1, seg: 14, vseg: 9 });
    K.halo(x, y, z, r * (o.halo || 4.2), o.hc || c, o.hi || .55); }); }
export function pendant(K, x, y, z, top, c = PAL.orange, r = .42) { // cone shade hanging lamp
  K.cyl(x, y + r * .8, z, .018, top - y - r * .8, WDD, { seg: 5 }); K.react('lamp', x, y + r * .3, z, r * .8, () => {
  K.lathe(x, y, z, [[r, 0], [r * .96, r * .12], [r * .5, r * .62], [r * .18, r * .95], [0, r]], c, { seg: 18, gloss: .25 });
  K.lathe(x, y, z, [[0, r * .5], [r * .55, r * .42], [r * .9, r * .06], [r, 0]], '#ffe2a0', { seg: 18, glow: .95 });
  K.torus(x, y, z, r, .022, BR, { seg: 18, tseg: 5, gloss: .8 }); K.ball(x, y + .02, z, r * .3, '#fff0c8', { glow: 1, seg: 8, vseg: 6 }); K.halo(x, y - .05, z, r * 2.8, '#ffc46a', .45); }); }

// ------------------------------------------------------------------ furniture
export function stool(K, x, y, z, c = PAL.red, h = .74) {
  K.drum(x, y, z, .19, .05, BR, { seg: 12, b: .02, gloss: .8 }); K.cyl(x, y + .04, z, .035, h - .16, BR, { seg: 7, gloss: .8 });
  K.lathe(x, y + h - .14, z, [[.17, 0], [.235, .04], [.24, .09], [.2, .14], [0, .155]], c, { seg: 14, gloss: .18 }); K.torus(x, y + h - .1, z, .237, .014, BR, { seg: 14, tseg: 4, gloss: .8 }); }
export function pad(K, x, z, r, power = 11, c = PAL.teal) { // springy bar-stool cushion
  K.drum(x, 0, z, r * 1.06, .12, BR, { seg: 24, b: .04, gloss: .85 }); K.cyl(x, .1, z, r * .72, .1, WDD, { seg: 20 });
  const n = 24, rings = [[r * .98, .19], [r * 1.02, .25], [r * .96, .32], [r * .6, .36], [r * .25, .345], [0, .33]];
  for (let i = 0; i < 12; i++) K.lathe(x, 0, z, rings, (px, py, pz) => Math.hypot(px, pz) > r * .97 ? PAL.cream : i & 1 ? c : PAL.cream, { seg: n / 12, arc: TAU / 12, ry: i * TAU / 12, gloss: .12 });
  K.drum(x, .325, z, r * .16, .05, GOLD, { seg: 12, gloss: .8 });
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; K.bulb(x + Math.cos(a) * r * 1.09, .1, z + Math.sin(a) * r * 1.09, .042, i & 1 ? '#ffb347' : '#ff7fa5', { phase: i / 4 % 1 }); }
  K.halo(x, .5, z, r * 1.9, c, .4);
  K.solid(x, 0, z, r * 1.7, .33, r * 1.7, { walk: true }); K.pads.push({ x, z, r: r * 1.02, power }); }
export function column(K, x, z, r, H, { body = '#c2491f', cap = BR, band = true } = {}) {
  K.drum(x, 0, z, r * 1.28, .32, WDD, { seg: 20, gloss: .2 }); K.torus(x, .34, z, r * 1.1, .06, cap, { seg: 20, gloss: .85 });
  K.cyl(x, .3, z, r, H - .3, (px, py, pz) => { const a = Math.atan2(pz, px); return mix(body, mul(body, .55), Math.cos(a * 10) > 0 ? 0 : 1); }, { seg: 20, hs: 6, gloss: .1 });
  if (band) for (const y of [2.5, 2.9]) K.torus(x, y, z, r * 1.03, .05, cap, { seg: 20, gloss: .85 });
  K.lathe(x, H - 1.3, z, [[r, 0], [r * 1.05, .1], [r * 1.5, .7], [r * 2.3, 1.12], [r * 2.35, 1.3]], (px, py) => mix(body, PAL.mustard, Math.floor(py * 4) % 2 ? .75 : .1), { seg: 20 });
  K.solid(x, 0, z, r * 2, H, r * 2); }
export function snakePlant(K, x, y, z, n, w, d, seed = 1, h = .8) { const r = rng(seed); K.use('leaf', () => { for (let i = 0; i < n; i++) { const a = r() * TAU, hh = h * (.6 + r() * .5), l = .16 * r(), px = x + (r() - .5) * w, pz = z + (r() - .5) * d, W = .05 + r() * .03, C = Math.cos(a), S = Math.sin(a);
  K.add({ pos: [-W * C, 0, -W * S, W * C, 0, W * S, -W * 1.3 * C + S * l * .4, hh * .5, -W * 1.3 * S + C * l * .4, W * 1.3 * C + S * l * .4, hh * .5, W * 1.3 * S + C * l * .4, S * l, hh, C * l], nor: [S, .4, C, S, .4, C, S, .4, C, S, .4, C, S, .6, C], idx: [0, 1, 3, 0, 3, 2, 2, 3, 4] }, px, y, pz, r() < .5 ? ['#0a3a2c', '#3f9a5c'] : ['#0c4a3a', '#8fae3c']); } }); }
export function planter(K, x, y, z, w, d, h, c = PAL.teal, seed = 1) { K.box(x, y, z, w, h, d, [mul(c, .7), c], { b: .06, gloss: .1 }); K.box(x, y + h - .08, z, w + .06, .1, d + .06, BR, { b: .03, gloss: .8 }); snakePlant(K, x, y + h, z, Math.round(w * d * 26 + 6), w - .15, d - .15, seed, .7); K.solid(x, y, z, w, h + .05, d); }

// Chip stack column. cols cycle, slight wobble per chip.
export function chipStack(K, x, y, z, r, n, cols, { th = .22, seed = 1, wob = .06, seg = 20 } = {}) { const R = rng(seed); for (let i = 0; i < n; i++) { const c = cols[Math.floor(i / 5) % cols.length], e = c === PAL.cream ? PAL.red : PAL.cream, ox = (R() - .5) * wob * r * 2, oz = (R() - .5) * wob * r * 2, o = (Math.floor(i / 5) * 2.1 + (R() - .5) * .5) ; chip(K, x + ox, y + i * th, z + oz, r, th, c, e, o, seg, i === n - 1); } }
export function chip(K, x, y, z, r, th, c, e, rot = 0, seg = 20, cap = true) { // edge stripes via hard colour segments
  const b = Math.min(th * .16, .05), pos = [], nor = [], idx = [], col = []; const N = seg; const E = lin(e), CC = lin(c), shade = mul(c, .45);
  for (let i = 0; i < N; i++) { const a0 = i / N * TAU, a1 = (i + 1) / N * TAU, stripe = i % 4 === 0; for (const [ya, yb, ra, rb, ny, k] of [[0, b, r - b, r, -.5, 0], [b, th - b, r, r, 0, 1], [th - b, th, r, r - b, .6, 2]]) { const q = pos.length / 3;
    for (const [a, yy, rr] of [[a0, ya, ra], [a1, ya, ra], [a1, yb, rb], [a0, yb, rb]]) { pos.push(Math.cos(a) * rr, yy, Math.sin(a) * rr); const l = Math.hypot(1, ny); nor.push(Math.cos(a) / l, ny / l, Math.sin(a) / l); col.push(k === 0 ? shade : stripe ? E : CC); } idx.push(q, q + 2, q + 1, q, q + 3, q + 2); }
    if (!cap) { const Q = pos.length / 3; for (const [a, rr] of [[a0, .7], [a1, .7], [a1, 1 - b / r], [a0, 1 - b / r]]) { pos.push(Math.cos(a) * rr * r, th, Math.sin(a) * rr * r); nor.push(0, 1, 0); col.push(CC); } idx.push(Q, Q + 2, Q + 1, Q, Q + 3, Q + 2); }
    if (cap) { const ring = [[0, .46, CC], [.46, .56, E], [.56, 1 - b / r, null]]; for (const [ri, ro, kc] of ring) { const Q = pos.length / 3; for (const [a, rr] of [[a0, ri], [a1, ri], [a1, ro], [a0, ro]]) { pos.push(Math.cos(a) * rr * r, th, Math.sin(a) * rr * r); nor.push(0, 1, 0); col.push(kc || (stripe ? E : CC)); } idx.push(Q, Q + 2, Q + 1, Q, Q + 3, Q + 2); } } }
  let i = 0; K.add({ pos, nor, idx }, x, y, z, () => col[i++], { ry: rot, gloss: .06 }); }

// Pleated curtain hanging in the XY plane, facing +Z. amplitude in z.
export function curtain(K, x, y, z, w, h, folds, c, { amp = .16, gather = 0, swag = 0, ry = 0, ny = 6, side = 1 } = {}) {
  const nx = folds * 6, pos = [], nor = [], idx = []; for (let j = 0; j <= ny; j++) { const v = j / ny; const pinch = 1 - gather * Math.sin(Math.min(1, v * 1.7) * Math.PI) ; for (let i = 0; i <= nx; i++) { const u = i / nx, a = u * folds * TAU; const px = side > 0 ? -w / 2 + u * w * pinch : w / 2 - (1 - u) * w * pinch; pos.push(px, v * h, Math.sin(a) * amp); const sl = -Math.cos(a) * amp * folds * TAU / w, l = Math.hypot(sl, 1); nor.push(sl / l, 0, 1 / l); } }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; idx.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); }
  const dk = mul(c, .22); K.use('leaf', () => K.add({ pos, nor, idx }, x, y, z, (px, py, pz) => { const t = (pz / amp + 1) / 2; return py < h * .035 ? mix(BRD, BR, t) : mix(dk, c, Math.pow(t, 1.2)); }, { ry })); }

export function letterShape(ch) { // unit-height chunky letters. returns {shapes:[THREE.Shape], w, strokes:[[x,y]...]}
  const S = pts => { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath(); return s; };
  const H = pts => { const p = new THREE.Path(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; };
  const oval = (cx, cy, rx, ry, n = 3, N = 28) => { const o = []; for (let i = 0; i < N; i++) { const a = i / N * TAU, C = Math.cos(a), s = Math.sin(a); o.push([cx + Math.sign(C) * Math.pow(Math.abs(C), 2 / n) * rx, cy + Math.sign(s) * Math.pow(Math.abs(s), 2 / n) * ry]); } return o; };
  if (ch === 'L') return { w: .66, shapes: [S([[0, 0], [.66, 0], [.66, .3], [.3, .27], [.3, 1], [0, 1]])], strokes: [[[.15, .88], [.15, .14], [.55, .14]]] };
  if (ch === 'O') { const s = S(oval(.44, .5, .44, .5, 2.5)); s.holes.push(H(oval(.44, .5, .15, .23, 2.5, 16))); return { w: .88, shapes: [s], strokes: [oval(.44, .5, .295, .365, 2.5, 24)], closed: true }; }
  if (ch === 'A') { const s = S([[0, 0], [.29, 0], [.33, .16], [.57, .16], [.61, 0], [.9, 0], [.64, 1], [.26, 1]]); s.holes.push(H([[.385, .38], [.515, .38], [.45, .70]])); return { w: .9, shapes: [s], strokes: [[[.14, .08], [.38, .88], [.52, .88], [.76, .08]], [[.30, .27], [.60, .27]]] }; }
  if (ch === 'D') { const p = [[0, 0], [.4, 0]]; for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + i / 12 * Math.PI; p.push([.38 + Math.cos(a) * .46, .5 + Math.sin(a) * .5]); } p.push([0, 1]); const s = S(p); const q = [[.3, .27]]; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI; q.push([.36 + Math.cos(a) * .18, .5 + Math.sin(a) * .23]); } q.push([.3, .73]); s.holes.push(H(q)); const st = [[.15, .13], [.38, .13]]; for (let i = 1; i < 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI; st.push([.38 + Math.cos(a) * .31, .5 + Math.sin(a) * .37]); } st.push([.38, .87], [.15, .87], [.15, .13]); return { w: .84, shapes: [s], strokes: [st], closed: true }; }
  if (ch === 'E') return { w: .68, shapes: [S([[0, 0], [.68, 0], [.68, .27], [.3, .25], [.3, .385], [.6, .385], [.6, .62], [.3, .62], [.3, .75], [.67, .73], [.67, 1], [0, 1]])], strokes: [[[.58, .13], [.15, .13], [.15, .87], [.57, .87]], [[.28, .5], [.52, .5]]] };
}

// ------------------------------------------------------------------ slot machines
const SLOTC = [PAL.orange, PAL.teal, '#c93420', PAL.mustard, '#a83a5a'];
export function decoSlot(K, x, y, z, ry, i) { // small background cabinet, front +Z before ry
  const c = SLOTC[i % SLOTC.length]; K.at(x, y, z, ry, () => K.react('slot', 0, 1.1, 0, .55, () => {
    K.box(0, 0, 0, .76, .72, .7, [mul(c, .35), mul(c, .7)], { b: .05, gloss: .1 }); K.box(0, .7, -.05, .76, .9, .56, [mul(c, .7), c], { b: .07, gloss: .15 });
    K.box(0, .68, .2, .72, .09, .42, BR, { b: .03, gloss: .8 }); K.box(0, .98, .22, .62, .4, .06, CR, { b: .03 });
    K.box(0, 1.46, .2, .64, .2, .1, PAL.mustard, { b: .04, glow: .75 }); K.lathe(0, 1.56, -.05, [[.3, 0], [.28, .1], [.16, .2], [0, .23]], mul(c, .85), { seg: 12, gloss: .2 }); K.ball(0, 1.83, -.05, .07, '#ffd070', { glow: 1, seg: 8, vseg: 6 }); K.halo(0, 1.83, -.05, .3, '#ffb347', .5);
    K.box(0, .2, .35, .44, .16, .06, WDD, { b: .02 }); for (let k = 0; k < 3; k++) K.ball(-.2 + k * .2, .79, .32, .045, [PAL.red, PAL.cream, PAL.teal][k], { seg: 8, vseg: 5, glow: .35 });
    K.use('sym', () => { for (let k = 0; k < 3; k++) K.quad([-.27 + k * .185, 1.03, .256], [.17, 0, 0], [0, .3, 0], 1, 1, '#e8d4b0', { uvr: symRect((i * 5 + k * (i + 2)) % 6), glow: .55 }); }); })); }

export function machine(K, x, z, yaw, idx, reelTex) {
  const object = new THREE.Group(); object.position.set(x, 0, z); object.rotation.y = yaw; object.updateMatrixWorld(); K.group.add(object);
  const glowU = { value: 1 }, B = 'mach' + idx, G = idx + 1; K.batch(B, { origin: [x, 0, z], ry: yaw, parent: object, still: true, glowU });
  K.use(B, () => {
    K.box(0, 0, 0, 1.62, .26, 1.06, WDD, { b: .07, gloss: .2 }); K.box(0, .22, 0, 1.5, .88, .96, ['#8a1c12', PAL.red], { b: .1, gloss: .2 });
    K.box(0, .34, .47, 1.1, .5, .06, PAL.cream, { b: .05 }); K.box(0, .40, .50, .92, .38, .05, '#2a120c', { b: .04 }); // coin tray
    for (let i = 0; i < 9; i++) K.cyl(-.34 + i * .085, .42 + (i % 3) * .035, .53, .07, .03, GOLD, { seg: 10, rx: .5 + (i % 4) * .3, gloss: .8 });
    K.box(0, 1.08, .06, 1.62, .13, 1.1, BR, { b: .05, gloss: .85 }); // button deck
    for (let i = 0; i < 5; i++) K.drum(-.5 + i * .25, 1.2, .46, .075, .06, [PAL.pink, PAL.teal, PAL.cream, PAL.teal, PAL.pink][i], { seg: 12, b: .02, glow: .5 });
    K.box(0, 1.2, -.14, 1.42, .98, .66, '#5a1420', { b: .05 }); // window back
    for (const s of [-1, 1]) { K.box(s * .665, 1.2, .1, .2, .98, .82, PAL.red, { b: .07, gloss: .2 }); K.box(s * .665, 1.3, .515, .08, .78, .03, GOLD, { b: .015, gloss: .7 }); }
    for (const s of [-1, 1]) K.box(s * .205, 1.24, .28, .035, .88, .5, BR, { b: .012, gloss: .85 });
    K.box(0, 1.17, .18, 1.2, .12, .68, BR, { b: .04, gloss: .85 }); K.box(0, 2.06, .12, 1.5, .16, .8, BR, { b: .05, gloss: .85 });
    for (const s of [-1, 1]) K.add(three(new THREE.ConeGeometry(.075, .16, 4)), s * .60, 1.69, .56, PAL.pink, { rz: s * Math.PI / 2, glow: .9 }); // payline arrows
    K.box(0, 2.18, 0, 1.5, .5, .84, [PAL.red, '#ff5a30'], { b: .1, gloss: .2 });
    // sunburst crown
    for (let i = 0; i < 9; i++) { const a = Math.PI * (i + .5) / 9, l = i & 1 ? .62 : .86; K.add(three(new THREE.ConeGeometry(.12, l, 4)), Math.cos(a) * (.38 + l / 2), 2.84 + Math.sin(a) * (.38 + l / 2), -.02, i & 1 ? PAL.orange : PAL.mustard, { rz: a - Math.PI / 2, glow: .55 }); }
    K.add(three(new THREE.CylinderGeometry(.46, .46, .3, 24)), 0, 2.86, 0, PAL.cream, { rx: Math.PI / 2, glow: .7 }); K.add(three(new THREE.CylinderGeometry(.5, .5, .2, 24)), 0, 2.86, 0, BR, { rx: Math.PI / 2, gloss: .85 });
    K.box(.8, 1.2, -.05, .16, .3, .3, BR, { b: .05, gloss: .85 }); });
  K.at(x, 0, z, yaw, () => { const o = { group: G }; // sign face, bulbs, light, collider in world space
    K.use('sym', () => K.quad([-.27, 2.66, .17], [.54, 0, 0], [0, .48, 0], 1, 1, '#ffffff', { uvr: symRect(5), glow: 1 }));
    K.use('sign', () => K.quad([-.62, 2.235, .43], [1.24, 0, 0], [0, .39, 0], 1, 1, '#ffffff', { uvr: K.rects.machine, glow: 1 }));
    K.bulbLine([[-.72, 1.22, .55], [-.72, 2.14, .56], [.72, 2.14, .56], [.72, 1.22, .55]], .16, .036, '#ffc65a', o); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; K.bulb(Math.cos(a) * .485, 2.86 + Math.sin(a) * .485, .14, .034, '#ffc65a', { ...o, phase: i / 4 % 1 }); }
    for (let i = 0; i < 9; i += 2) { const a = Math.PI * (i + .5) / 9; K.bulb(Math.cos(a) * 1.27, 2.84 + Math.sin(a) * 1.27, 0, .06, PAL.pink, { ...o, mode: 2, phase: i * .13 }); }
    K.halo(0, 2.3, .9, 2.2, '#ff9a40', .3, G); K.lamp(0, 2.6, 2.0, 4.4, '#ffbe78', .55, { shadow: false }); K.solid(0, 0, 0, 1.62, 3, 1.06); });
  // reels
  const R = .4, seg = 24, W = .385, reels = [];
  const pos = [], nor = [], uv = [], ix = []; for (let i = 0; i <= seg; i++) { const t = i / seg, a = t * TAU, v = 1 - .5 / 6 + t; for (const s of [0, 1]) { pos.push((s - .5) * W, Math.sin(a) * R, Math.cos(a) * R); nor.push(0, Math.sin(a), Math.cos(a)); uv.push(s, v); } if (i < seg) { const q = i * 2; ix.push(q, q + 1, q + 3, q, q + 3, q + 2); } }
  for (let k = 0; k < 3; k++) { const n = `reel${idx}${k}`; K.batch(n, { map: reelTex, origin: [(k - 1) * .41, 1.69, .12], parent: object, glowU }); K.use(n, () => K.add({ pos, nor, uv, idx: ix }, 0, 0, 0, '#ffffff', { glow: .92 })); }
  const lv = 'lever' + idx; K.batch(lv, { origin: [.92, 1.35, -.05], parent: object }); K.use(lv, () => { K.cyl(0, 0, 0, .04, .78, BR, { seg: 8, gloss: .8 }); K.ball(0, .84, 0, .13, PAL.red, { gloss: .35, glow: .25 }); K.ball(0, 0, 0, .1, BR, { seg: 10, gloss: .8 }); });
  // --- behaviour
  const st = [0, 1, 2].map(i => ({ a: -i * TAU / 6, from: 0, to: 0, t: 1, dur: 1, free: false })); let spinning = false, lit = true, litV = 1, pull = 0, lever;
  const settle = (i, id) => { const s = st[i], ci = SYMBOL_IDS.indexOf(id); s.free = false; s.from = s.a; let to = -Math.max(0, ci) * TAU / 6; while (to < s.a + TAU * .6) to += TAU; s.to = to; s.t = 0; s.dur = .35 + i * .22; };
  const api = { x, z, yaw, object, front: { x: x + Math.sin(yaw) * 1.5, z: z + Math.cos(yaw) * 1.5 },
    setReels(ids) { spinning = false; if (!ids) { for (const s of st) { s.free = false; s.t = 1; } return; } for (let i = 0; i < 3; i++) settle(i, ids[i]); },
    setSpinning(b) { b = !!b; if (b && !spinning) pull = 1; if (!b && spinning) for (let i = 0; i < 3; i++) if (st[i].free) settle(i, SYMBOL_IDS[(((Math.round(-st[i].a / TAU * 6) + i) % 6) + 6) % 6]); spinning = b; for (const s of st) s.free = b; },
    setLit(b) { lit = !!b; },
    _bind() { for (let k = 0; k < 3; k++) { reels.push(K.meshes[`reel${idx}${k}`]); reels[k].rotation.x = st[k].a; } lever = K.meshes[lv]; lever.rotation.x = -.12; },
    _update(dt, t) { for (let i = 0; i < 3; i++) { const s = st[i]; if (s.free) s.a += dt * (19 + i * 2.3); else if (s.t < 1) { s.t = Math.min(1, s.t + dt / s.dur); const p = s.t - 1, e = 1 + 2.2 * p * p * p + 1.2 * p * p; s.a = s.from + (s.to - s.from) * e; if (s.t >= 1) s.a = s.to % TAU; } reels[i].rotation.x = s.a; }
      if (pull > 0) pull = Math.max(0, pull - dt * 1.6); lever.rotation.x = -.12 + Math.sin(Math.min(1, pull) * Math.PI) * 1.25;
      litV += ((lit ? 1 : .12) - litV) * Math.min(1, dt * 8); K.uniforms.uGroup.value[G] = litV * (spinning ? 1.25 + .25 * Math.sin(t * 24) : 1); glowU.value = K.uniforms.uGlow.value * (.25 + .75 * litV); } };
  K.machines.push(api); return api; }

export function sign(K, id, x, y, z, w, h, ry = 0, { frame = BR, bulbs = 0, depth = .16, glow = .95, back = true, group = 0 } = {}) { K.at(x, y, z, ry, () => {
  K.box(0, -h / 2 - .1, -depth / 2 - .01, w + .24, h + .2, depth, frame, { b: .05, gloss: .5 }); K.use('sign', () => K.quad([-w / 2, -h / 2, .012], [w, 0, 0], [0, h, 0], 1, 1, '#ffffff', { uvr: K.rects[id], glow }));
  if (bulbs) { const X = w / 2 + .06, Y = h / 2 + .05; K.bulbLine([[-X, -Y, .04], [X, -Y, .04], [X, Y, .04], [-X, Y, .04], [-X, -Y, .04]], bulbs, .045, '#ffc65a', { closed: true, group }); } }); }

export function roundTable(K, x, z, r, h, felt = PAL.felt, { half = false, y = 0 } = {}) {
  K.drum(x, y, z, r * .5, .12, WDD, { seg: 20 }); K.lathe(x, y + .1, z, [[r * .34, 0], [r * .24, h * .4], [r * .5, h - .26]], [WDD, WD], { seg: 16, gloss: .15 });
  K.drum(x, y + h - .2, z, r, .16, WD, { seg: 28, gloss: .25 }); K.torus(x, y + h - .05, z, r - .07, .085, '#8f2416', { seg: 28, gloss: .2 }); K.cyl(x, y + h - .06, z, r - .1, .03, (px, py, pz) => Math.hypot(px, pz) < .01 ? mix(felt, '#ffffff', .12) : felt, { seg: 28 }); K.torus(x, y + h - .024, z, r * .62, .012, '#e8c47a', { seg: 28, tseg: 3 }); }
export function card(K, x, y, z, ry, red) { K.box(x, y, z, .17, .012, .24, PAL.cream, { b: .004, ry }); K.box(x, y + .008, z, .06, .008, .06, red ? PAL.red : PAL.ink, { b: .002, ry: ry + .78 }); }
export function miniChips(K, x, y, z, seed = 1) { const r = rng(seed), cs = [PAL.red, PAL.teal, PAL.mustard, PAL.cream, PAL.orange]; for (let i = 0; i < 4; i++) { const h = .04 + r() * .16, c = cs[(r() * 5) | 0]; K.cyl(x + (r() - .5) * .3, y, z + (r() - .5) * .3, .06, h, (px, py) => Math.abs((py * 60 | 0) % 3) ? c : mul(c, .5), { seg: 10, hs: 3 }); } }
export function palm(K, x, y, z, H, seed, { fr = 2.5, n = 11, lean = .9 } = {}) { const r = rng(seed), a = r() * TAU, L = lean * (.6 + r() * .6), tx = x + Math.cos(a) * L, tz = z + Math.sin(a) * L; const pts = []; for (let i = 0; i <= 5; i++) { const t = i / 5; pts.push([x + (tx - x) * t * t, y + H * t, z + (tz - z) * t * t]); }
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); for (let i = 0; i < 14; i++) { const p = curve.getPoint(i / 14), rr = .2 * (1 - i / 14 * .45); K.cyl(p.x, p.y, p.z, rr * .8, H / 14 * 1.06, i & 1 ? '#9a5a34' : '#7a4428', { rt: rr * 1.12, seg: 9 }); }
  for (let i = 0; i < 4; i++) K.ball(tx + Math.cos(i * 1.6) * .2, y + H - .12, tz + Math.sin(i * 1.6) * .2, .14, '#a8562a', { seg: 7, vseg: 5 });
  K.use('leaf', () => { for (let i = 0; i < n; i++) { const A = i / n * TAU + r() * .4, l = fr * (.85 + r() * .3), up = .55 + r() * .5, dr = 1.1 + r() * .7, C = Math.cos(A), S = Math.sin(A), pos = [], nor = [], idx = [], N = 7; for (let k = 0; k <= N; k++) { const t = k / N, d = l * t, h = up * Math.sin(t * 2.2) * .9 - dr * t * t * 1.0, w = (k === N ? .02 : .34 * Math.sin(Math.min(1, t * 1.25 + .18) * Math.PI * .86) + .05) * (k & 1 ? 1.15 : .72); for (const s of [-1, 0, 1]) { pos.push(C * d - S * s * w, h - Math.abs(s) * w * .55, S * d + C * s * w); nor.push(-S * s * .5, .85, C * s * .5); } if (k < N) { const q = k * 3; for (const o of [0, 1]) idx.push(q + o, q + o + 1, q + o + 4, q + o, q + o + 4, q + o + 3); } }
    const cc = i % 3 ? ['#0a4a40', '#2f8a4c'] : ['#0c5a4a', '#8fa83a']; K.add({ pos, nor, idx }, tx, y + H, tz, (px, py, pz) => mix(cc[0], cc[1], Math.min(1, Math.hypot(px, pz) / l * .9 + .1))); } }); }
