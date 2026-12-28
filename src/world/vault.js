// The Count Room: green terrazzo, walnut and brass, a colossal round vault door, chip-stack pillars and a coin mountain.
import * as THREE from 'three';
import { PAL } from '../config.js';
import { mix, mul, rng, three, lin } from './kit.js';
import * as T from './textures.js';
import * as P from './props.js';
import * as Old from './old.js';
const { BR, BRD, WD, WDD, CR, GOLD } = P, TAU = Math.PI * 2, H = 9;

export default function* vault(K, sym) {
  K.pads = []; K.machines = []; K.aoTop = [5, 9, .35]; K.white = .35;
  const sheet = T.signSheet([
    { id: 'machine', text: 'Lucky pull', bg: '#ffe9c4', fg: '#c42a1c', sh: '#f3b63a', w: 512, h: 160 },
    { id: 'count', text: 'The Count Room', bg: '#0b4f52', fg: '#ffe2a0', sh: '#d8321f', w: 1024, h: 200, size: .7 },
    { id: 'cashier', text: 'Cashier', bg: '#d8321f', fg: '#fff0d2', sh: '#5a1420', w: 640, h: 180 },
    { id: 'smile', text: 'Smile, you are on camera', bg: '#fff0d2', fg: '#5a1420', w: 1024, h: 130, size: .62 },
    { id: 'out', text: 'Nothing leaves', bg: '#f3b63a', fg: '#5a1420', w: 1024, h: 180 },
    { id: 'num', text: '21,000,000', bg: '#1d0f0c', fg: '#ffb347', w: 1024, h: 190, num: true, size: .7 },
  ]); K.rects = sheet.rects; K.track(sheet.t);
  yield;
  const terr = (yield 'big', K.track(T.terrazzoGreen())), wal = (yield 'big', K.track(T.walnut())), dep = (yield 'big', K.track(T.depositBoxes())), cash = (yield 'big', K.track(T.cash())), belt = (yield 'big', K.track(T.belt())), cd = (yield 'big', K.track(T.chipDisc())), red = (yield 'big', K.track(T.carpetWaves()));
  const beltScroll = { value: new THREE.Vector2() };
  K.batch('terr', { map: terr, floor: true }).batch('chipdisc', { map: cd, floor: true }).batch('runner', { map: red, floor: true }).batch('walnut', { map: wal }).batch('dep', { map: dep }).batch('cash', { map: cash }).batch('belt', { map: belt, scroll: beltScroll })
    .batch('sign', { map: sheet.t }).batch('sym', { map: sym }).batch('leaf', { side: THREE.DoubleSide });
  yield;

  // ---------------------------------------------------------------- shell
  const wall = (p, u, f) => K.at(p[0], 0, p[1], u, () => { K.use('walnut', () => { K.quad([-18, 0, 0], [36, 0, 0], [0, 2.6, 0], 24, 3, '#ffffff', { uvr: [0, 0, 12, 1], gloss: .08 }); K.quad([-18, 6.2, 0], [36, 0, 0], [0, H - 6.2, 0], 24, 2, '#d8c8c0', { uvr: [0, 0, 12, 1], gloss: .05 }); });
    K.use('dep', () => K.quad([-18, 2.6, .02], [36, 0, 0], [0, 3.6, 0], 24, 3, '#ffffff', { uvr: [0, 0, 13, 1.75], gloss: .22 }));
    K.box(0, 0, .05, 36, .34, .12, WDD, { b: .03 }); for (const y of [2.5, 6.12]) K.box(0, y, .08, 36, .2, .2, BR, { b: .05, gloss: .85 }); f && f(); });
  yield 'big';
  const rib = x => { K.box(x, 0, .22, .7, H, .46, [WDD, '#8a4420'], { b: .1, gloss: .15 }); K.box(x, .5, .47, .16, H - 1.4, .06, BR, { b: .025, gloss: .85 }); for (const y of [2.35, 6.0]) K.box(x, y, .26, .84, .5, .56, BR, { b: .08, gloss: .85 }); P.globe(K, x, 4.4, .78, .2); K.box(x, 4.05, .55, .14, .2, .3, BR, { b: .04, gloss: .8 }); };
  wall([0, -18], 0, () => { for (const x of [-16.5, -10.4, 10.4, 16.5]) rib(x); }); wall([0, 18], Math.PI, () => { for (const x of [-16.5, -10.5, -5, 5, 10.5, 16.5]) rib(x); });
  yield;
  wall([-18, 0], Math.PI / 2, () => { for (const x of [-15.2, -10.4, -3.4, 3.4, 10.4, 15.2]) rib(x); }); wall([18, 0], -Math.PI / 2, () => { for (const x of [-15.2, -10.4, -3.4, 3.4, 10.4, 15.2]) rib(x); });
  K.solid(0, 0, -18.5, 38, 10, 1, { wall: true }).solid(0, 0, 18.5, 38, 10, 1, { wall: true }).solid(-18.5, 0, 0, 1, 10, 38, { wall: true }).solid(18.5, 0, 0, 1, 10, 38, { wall: true });
  // coffered ceiling: teal panels, walnut beams, round light wells
  K.quad([-18, H, -18], [36, 0, 0], [0, 0, 36], 24, 24, '#0c4a4a');
  yield;
  for (const q of [-12, -6, 0, 6, 12]) { K.slab(q, H - .55, 0, .5, .56, 36, '#7a3a1c', { q: 3 }); K.slab(0, H - .55, q, 36, .56, .5, '#7a3a1c', { q: 3 }); K.box(q, H - .6, 0, .16, .08, 36, BR, { b: .02, gloss: .7 }); K.box(0, H - .6, q, 36, .08, .16, BR, { b: .02, gloss: .7 }); }
  for (const x of [-9, -3, 3, 9]) for (const z of [-9, -3, 3, 9]) { const mid = Math.abs(x) < 4 && Math.abs(z) < 4; if (mid) continue; K.cyl(x, H - .12, z, 1.5, .1, PAL.mustard, { seg: 24 }); K.cyl(x, H - .16, z, 1.2, .08, '#ffe2a8', { seg: 24, glow: .92 }); K.halo(x, H - .5, z, 2.6, '#ffc46a', .28); if ((x + z) % 4 === 0 || Math.abs(x) === 9 && Math.abs(z) === 9) K.lamp(x, 7.8, z, 11, '#ffd9a0', .85); }
  yield;

  // ---------------------------------------------------------------- floor
  K.use('terr', () => K.floor(-18, -18, 18, 18, 0, 3, '#d8d0d0')); K.use('chipdisc', () => K.floorDisc(0, 0, 5.6, .012)); K.torus(0, .004, 0, 5.62, .035, BR, { seg: 64, tseg: 4, gloss: .8 });
  K.use('runner', () => K.floor(-1.7, 5.7, 1.7, 17.6, .012, 2.2, '#e0c8c8')); for (const s of [-1, 1]) K.box(s * 1.72, 0, 11.65, .07, .03, 11.9, BR, { b: .01, gloss: .8 });
  const step = (x0, z0, x1, z1, y, tex, sc, y0 = 0, side = [WDD, '#8a4420']) => { const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, e = .08; K.slab(cx, y0, cz, w, y - y0 - .001, d, side, { q: 2 }); K.use(tex, () => K.floor(x0 + .04, z0 + .04, x1 - .04, z1 - .04, y + .002, sc, '#d8d0d0'));
    for (const s of [-1, 1]) { K.box(cx, y - .07, cz + s * (d / 2 - e / 2 + .012), w + .02, .076, e, BR, { b: .02, gloss: .8 }); K.box(cx + s * (w / 2 - e / 2 + .012), y - .07, cz, e, .076, d + .02, BR, { b: .02, gloss: .8 }); } K.solid(cx, 0, cz, w, y, d, { walk: true }); };
  yield;

  // ---------------------------------------------------------------- the vault door
  step(-5.6, -17.9, 5.6, -13.2, .7, 'terr', 3); step(-6.4, -17.9, 6.4, -12.4, .35, 'terr', 3);
  { const cy = 4.35, z = -17.7, R = 3.55; // glowing gap and stepped frame
    K.add(three(new THREE.RingGeometry(R - .4, R + .42, 56, 1)), 0, cy, z + .12, '#ffcf70', { glow: 1 });
    for (const [r0, d, c] of [[R + .3, .5, BR], [R + .72, .34, '#0f6f70'], [R + 1.0, .2, BRD]]) K.torus(0, cy, z + d * .3, r0 + .18, .24, c, { stand: true, seg: 56, tseg: 6, gloss: c === '#0f6f70' ? .2 : .85 });
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, C = Math.cos(a), S = Math.sin(a), l = i & 1 ? .7 : 1.15; if (cy + S * (R + 1.5) < .8) continue; K.add(three(new THREE.ConeGeometry(.3, l, 4)), C * (R + 1.35 + l / 2), cy + S * (R + 1.35 + l / 2), z - .12, i & 1 ? PAL.orange : PAL.mustard, { rz: a - Math.PI / 2, glow: .3, sz: .5 }); K.bulb(C * (R + .92), cy + S * (R + .92), z + .42, .085, '#ffc65a', { phase: i / 4 % 1 }); }
    K.halo(0, cy, z + .3, 6.4, '#ff9430', .4);
    const front = z + 1.15; const D = (r, d, dz, c, o = {}) => K.add(three(new THREE.CylinderGeometry(r, r + (o.fl || 0), d, 48)), 0, cy, z + dz, c, { rx: Math.PI / 2, ...o });
    D(R - .1, .7, .55, '#8a5a22', { gloss: .85 }); D(R - .35, .2, .98, '#e8b24e', { gloss: .75, fl: .12 }); D(2.45, .12, 1.12, '#0c6a6a', { gloss: .22 }); D(1.75, .14, 1.2, BR, { gloss: .85, fl: .1 }); D(1.5, .06, 1.29, PAL.red, { gloss: .15 }); 
    for (const r of [2.95, 2.45]) K.torus(0, cy, front - .06, r, .06, '#ffd98a', { stand: true, seg: 48, tseg: 5, gloss: .85 });
    for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * TAU, C = Math.cos(a), S = Math.sin(a); K.add(three(new THREE.CylinderGeometry(.13, .15, .16, 10)), C * 2.7, cy + S * 2.7, front, GOLD, { rx: Math.PI / 2, gloss: .85 }); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, C = Math.cos(a), S = Math.sin(a); K.add(three(new THREE.CylinderGeometry(.17, .17, .62, 12)), C * (R + .02), cy + S * (R + .02), z + .72, CR, { rz: a - Math.PI / 2, gloss: .8 }); if (i % 2 === 0) K.box(C * 2.1, cy + S * 2.1 - .1, front + .02, .34, .2, .08, CR, { b: .04, rz: a, gloss: .5 }); }
    K.batch('wheel', { rig: true, origin: [0, cy, front + .34] }); K.use('wheel', () => { K.torus(0, 0, 0, 1.18, .1, GOLD, { stand: true, seg: 36, tseg: 8, gloss: .9 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, C = Math.cos(a), S = Math.sin(a); K.cyl(C * .72, S * .72, 0, .06, 1.44, GOLD, { seg: 8, mid: true, rz: a - Math.PI / 2, gloss: .9 }); K.ball(C * 1.5, S * 1.5, 0, .17, PAL.red, { gloss: .3 }); } K.add(three(new THREE.SphereGeometry(.36, 18, 10, 0, TAU, 0, Math.PI / 2)), 0, 0, 0, '#ffe0a0', { rx: Math.PI / 2, gloss: .95 }); K.add(three(new THREE.CylinderGeometry(.14, .14, .4, 12)), 0, 0, -.2, BR, { rx: Math.PI / 2, gloss: .8 }); });
    K.solid(0, 0, -17.35, 6.6, 8, 1.35); K.lamp(0, 5.2, -13.2, 9.5, '#ffdcae', 1.05, { shadow: false }); K.shaft(-4.4, 8.4, -12.6, -.8, 4.2, -16.6, .12, 2, '#ffd9a0', .45); K.shaft(4.4, 8.4, -12.6, .8, 4.2, -16.6, .12, 2, '#ffd9a0', .45); }
  yield;
  for (const s of [-1, 1]) { P.sign(K, s < 0 ? 'count' : 'out', s * 7.9, 5.0, -17.2, 3.6, .72, 0, { bulbs: .24 }); // gold bar pyramids flank the door
    K.at(s * 4.6, .7, -15.6, 0, () => { K.react('bell', 0, .5, 0, .85, () => { for (let l = 0; l < 4; l++) for (let i = 0; i < 4 - l; i++) for (let j = 0; j < 3; j++) K.box((i - (3 - l) / 2) * .36, .12 + l * .2, (j - 1) * .6, .33, .19, .56, l & 1 ? '#f0ac3a' : '#ffc65a', { b: .045, gloss: .7 }); }, { col: '#ffd062', pay: 5, bits: 8 }); K.box(0, 0, 0, 1.6, .12, 2, WDD, { b: .03 }); K.solid(0, 0, 0, 1.55, .92, 1.9); }); }

  // ---------------------------------------------------------------- coin mountain
  { const R = 2.55; K.lathe(0, 0, 0, [[R * .9, 0], [R * .92, .14], [R * .84, .22], [R * .84, .6], [R, .74], [R, .92], [R - .16, .98], [R - .3, .9]], (x, y) => y < .2 ? BRD : y < .62 ? PAL.red : PAL.cream, { seg: 40, gloss: .15 });
    for (let i = 0; i < 24; i++) { const a = (i + .5) / 24 * TAU; K.box(Math.cos(a) * R * .85, .24, Math.sin(a) * R * .85, .16, .34, .1, i & 1 ? GOLD : PAL.cream, { b: .03, ry: Math.PI / 2 - a }); K.bulb(Math.cos(a) * (R + .02), .83, Math.sin(a) * (R + .02), .055, '#ffc65a', { phase: i / 4 % 1 }); }
    const hill = r => 1.85 * Math.pow(Math.max(0, 1 - r / (R - .2)), .85) + .82, r = rng(12);
    K.lathe(0, 0, 0, [[R - .22, .8], [1.9, hill(1.9)], [1.4, hill(1.4)], [.9, hill(.9)], [.4, hill(.4)], [0, hill(0) - .1]], (x, y, z) => mix('#a86414', '#f0a42e', r()), { seg: 26, gloss: .5 });
    K.react('bell', 0, 1.5, 0, 1.5, () => { for (let i = 0; i < (K.low ? 200 : 430); i++) { const a = r() * TAU, q = Math.sqrt(r()) * (R - .35), c = r(); K.cyl(Math.cos(a) * q, hill(q) - .02 + r() * .05, Math.sin(a) * q, .13, .035, c < .1 ? PAL.red : c < .17 ? PAL.teal : c < .5 ? '#ffd062' : '#f0a42e', { seg: 9, rx: (r() - .2) * 1.3, ry: r() * 6, gloss: .6 }); } }, { col: '#ffd062', pay: 6, bits: 8 });
    K.round(0, 0, 0, R, 1.0); K.round(0, 0, 0, 1.3, 1.75); K.solid(0, 0, 0, .9, 9, .9, { noShadow: true });
    // pneumatic tube feeding the heap
    for (const y of [3.0, 4.6, 6.4, 8.1]) { K.torus(0, y, 0, .46, .07, BR, { seg: 20, gloss: .85 }); K.torus(0, y + .14, 0, .46, .04, BR, { seg: 20, gloss: .85 }); } for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; K.cyl(Math.cos(a) * .46, 2.95, Math.sin(a) * .46, .022, 5.6, '#ffd98a', { seg: 5, gloss: .7 }); } K.lathe(0, 2.35, 0, [[.75, 0], [.46, .62]], [BRD, BR], { seg: 20, gloss: .85 }); K.lathe(0, 2.35, 0, [[.46, .62], [.75, 0]], BRD, { seg: 20 });
    K.batch('coins', { rig: true, origin: [0, 0, 0] }); K.use('coins', () => { for (let i = 0; i < 26; i++) { const a = r() * TAU, q = r() * .26; K.cyl(Math.cos(a) * q, 2.9 + i * .22, Math.sin(a) * q, .11, .035, GOLD, { seg: 9, rx: r() * 3, ry: r() * 6, glow: .35, gloss: .5 }); } });
    K.halo(0, 2.4, 0, 3.4, '#ffb040', .35); K.lamp(0, 5.0, 0, 9, '#ffcf80', 1.35, { shadow: false }); for (const [x, z] of [[-3, -3], [3, 3], [-3, 3], [3, -3]]) K.shaft(x, H - .2, z, x * .25, 1.4, z * .25, .2, 1.1, '#ffe0a8', .32);
    // ring lamp overhead
    K.torus(0, 7.2, 0, 3.4, .16, PAL.orange, { seg: 48, gloss: .15 }); K.torus(0, 7.08, 0, 3.4, .09, '#ffe2a8', { seg: 48, glow: 1 }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + TAU / 8; K.cyl(Math.cos(a) * 3.4, 7.3, Math.sin(a) * 3.4, .025, H - 7.3, BR, { seg: 5, gloss: .8 }); } for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; K.bulb(Math.cos(a) * 3.58, 7.2, Math.sin(a) * 3.58, .07, '#ffc65a', { phase: i / 6 % 1 }); } }
  yield 'big';

  // ---------------------------------------------------------------- chip-stack pillars
  const pal = [[PAL.red, PAL.cream, PAL.teal], [PAL.teal, PAL.orange, PAL.cream], [PAL.orange, PAL.cream, PAL.red], [PAL.cream, PAL.teal, PAL.red]];
  [[-7.6, -7.4], [7.6, -7.4], [-7.6, 6.6], [7.6, 6.6]].forEach(([x, z], i) => { K.drum(x, 0, z, 1.12, .2, BR, { seg: 24, gloss: .85 }); P.chipStack(K, x, .2, z, .92, 40, pal[i], { th: .22, seed: i + 3 }); K.solid(x, 0, z, 1.72, 9, 1.72); K.solid(x, 0, z, 1.96, 9, 1.0, { noShadow: true }); K.solid(x, 0, z, 1.0, 9, 1.96, { noShadow: true }); });
  yield;
  // short spilled stacks to jump on
  const pile = (x, z, list) => { for (const [dx, dz, r, n, c, s] of list) { P.chipStack(K, x + dx, 0, z + dz, r, n, c, { th: .2, seed: s }); K.round(x + dx, 0, z + dz, r, n * .2); } };
  pile(-3.6, 9.6, [[0, 0, .72, 5, [PAL.orange], 1], [1.05, .75, .5, 3, [PAL.teal], 2]]); pile(4.6, -8.8, [[0, 0, .72, 5, [PAL.teal], 4], [-1.05, .7, .5, 3, [PAL.red], 5]]);

  // ---------------------------------------------------------------- cash pallets
  const pallet = (x, z, w, d, h, seed) => { const r = rng(seed); K.at(x, 0, z, 0, () => { for (const s of [-1, 0, 1]) K.box(s * (w / 2 - .1), 0, 0, .16, .1, d + .1, WDD, { b: .02 }); K.box(0, .1, 0, w + .12, .07, d + .12, WD, { b: .02 }); const y = .17, hh = h - y;
    K.use('cash', () => { const u = w / .8, v = d / .8, k = hh / .8; K.quad([-w / 2, y, d / 2], [w, 0, 0], [0, hh, 0], 2, 2, '#ffffff', { uvr: [0, 0, u, k] }); K.quad([w / 2, y, -d / 2], [-w, 0, 0], [0, hh, 0], 2, 2, '#ffffff', { uvr: [0, 0, u, k] }); K.quad([w / 2, y, d / 2], [0, 0, -d], [0, hh, 0], 2, 2, '#e0e0e0', { uvr: [0, 0, v, k] }); K.quad([-w / 2, y, -d / 2], [0, 0, d], [0, hh, 0], 2, 2, '#e0e0e0', { uvr: [0, 0, v, k] }); });
    for (let i = 0; i < Math.round(w / .4); i++) for (let j = 0; j < Math.round(d / .8); j++) { const cx = -w / 2 + (i + .5) * w / Math.round(w / .4), cz = -d / 2 + (j + .5) * d / Math.round(d / .8), q = r() < .15 ? .06 : 0; K.box(cx, h - .06, cz, w / Math.round(w / .4) - .03, .07 + q, d / Math.round(d / .8) - .03, i + j & 1 ? '#7fa870' : '#8db67c', { b: .02 }); K.box(cx, h - .055, cz, w / Math.round(w / .4) - .02, .08 + q, .2, i & 1 ? PAL.red : PAL.cream, { b: .015 }); }
    K.solid(0, 0, 0, w, h + .02, d); }); };
  yield 'big';
  pallet(-5.6, 12.9, 1.6, 1.6, 1.05, 1); pallet(5.4, 11.4, 1.6, 2.4, 1.05, 2); pallet(7.3, 11.4, 1.6, 1.6, 2.0, 3); pallet(-6.8, -1.6, 1.6, 2.4, 1.05, 4); pallet(-3.6, -10.2, 2.4, 1.6, 1.05, 5); pallet(-10.8, -13.6, 1.6, 2.4, 2.0, 6); pallet(-12.5, -13.2, 1.6, 1.6, 1.05, 7); pallet(6.8, -.2, 1.6, 2.4, 1.05, 8);

  // ---------------------------------------------------------------- west catwalk over the deposit drawers, stairs both ends
  { const x0 = -17.9, x1 = -14.2; step(x0, -5.6, x1, 5.6, 1.4, 'runner', 2.2, 0, ['#5a2a12', '#a85a24']); [1.05, .7, .35].forEach((y, i) => { step(x0, 5.6 + i * .8, x1, 6.4 + i * .8, y, 'terr', 3); step(x0, -6.4 - i * .8, x1, -5.6 - i * .8, y, 'terr', 3); });
    K.use('dep', () => K.quad([x1 + .015, .06, 5.55], [0, 0, -11.1], [0, 1.24, 0], 8, 1, '#ffffff', { uvr: [0, 0, 5, .667], gloss: .25 }));
    for (const z of [-4.6, 0, 4.6]) { K.solid(x1 - .15, 1.4, z, .24, 1.0, 2); K.box(x1 - .15, 1.4, z, .16, .9, 1.9, ['#0a4a4c', PAL.teal], { b: .05 }); K.box(x1 - .15, 2.28, z, .24, .12, 2, BR, { b: .05, gloss: .85 }); K.torus(x1 - .055, 1.85, z, .26, .05, GOLD, { stand: true, ry: Math.PI / 2, seg: 18, gloss: .8 }); }
    for (const z of [-3, 3]) { P.pendant(K, -16, 4.2, z, H - .6, PAL.orange, .55); K.lamp(-16, 4.2, z, 6, '#ffd090', 1.3); } P.sign(K, 'smile', -17.45, 4.6, 0, 5.2, .66, Math.PI / 2, { bulbs: .3 }); }
  yield 'big';

  // ---------------------------------------------------------------- east: conveyor line with counting machines
  { const x = 12.0; const counter = (z, f) => K.at(x, 0, z, 0, () => K.react('slot', 0, 1.6, 0, 1.0, () => { K.box(0, 0, 0, 1.7, 2.0, 1.5, [mul(PAL.orange, .45), PAL.orange], { b: .16, gloss: .15 }); K.box(0, 1.95, 0, 1.4, .3, 1.2, PAL.cream, { b: .1 }); K.box(0, .66, f * .72, 1.16, .66, .14, '#241009', { b: .04 }); for (const s of [-1, 1]) { K.add(three(new THREE.CylinderGeometry(.34, .34, .08, 24)), s * .88, 1.45, 0, PAL.cream, { rz: Math.PI / 2, glow: .5 }); K.torus(s * .9, 1.45, 0, .36, .05, BR, { stand: true, ry: Math.PI / 2, seg: 22, gloss: .85 }); K.box(s * .94, 1.45, .06, .03, .03, .28, PAL.red, { rx: .6, b: .01 }); K.box(s * .87, .35, 0, .06, .3, 1.1, BR, { b: .03, gloss: .8 }); } for (let i = 0; i < 4; i++) K.bulb(-.5 + i * .33, 2.1, f * .63, .07, ['#ff6a4a', '#ffc65a', '#7fe0c8', '#ff7fa5'][i], { mode: 1, phase: i / 4 }); K.lathe(0, 2.2, 0, [[.3, 0], [.3, .2], [.75, .7], [.78, .8]], [BRD, BR], { seg: 18, gloss: .8 }); K.lathe(0, 2.2, 0, [[.74, .78], [.4, .3], [0, .3]].reverse(), BRD, { seg: 18 }); K.solid(0, 0, 0, 1.75, 2.9, 1.5); }));
    const seg = (z0, z1) => { const L = z1 - z0, cz = (z0 + z1) / 2; K.box(x, .1, cz, 1.0, .6, L, ['#0a4a4c', '#0d7a7a'], { b: .05, gloss: .1 }); for (const s of [-1, 1]) K.box(x + s * .6, .68, cz, .16, .28, L, BR, { b: .06, gloss: .85 }); K.use('belt', () => K.quad([x - .53, .86, z1], [1.06, 0, 0], [0, 0, -L], 1, 6, '#ffffff', { uvr: [0, 0, 1, L / 2] })); for (let z = z0 + .5; z < z1; z += 1.1) for (const s of [-1, 1]) K.add(three(new THREE.CylinderGeometry(.13, .13, .06, 12)), x + s * .7, .82, z, CR, { rz: Math.PI / 2, gloss: .6 }); K.solid(x, 0, cz, 1.4, .97, L); };
    counter(-9.6, 1); seg(-8.9, -2.3); counter(-1.9, -1); counter(2.4, 1); seg(3.1, 9.2); counter(9.8, -1);
    K.batch('cargo1', { rig: true, origin: [x, .86, 0] }); K.batch('cargo2', { rig: true, origin: [x, .86, 0] }); const r = rng(8);
    const cargo = (z0, z1) => { let i = 0; for (let z = z0; z < z1; z += 1.1, i++) { if (i % 3 === 0) for (let k = 0; k < 6; k++) K.box((k % 3 - 1) * .22, (k / 3 | 0) * .11, z, .2, .11, .42, i & 1 ? '#f0ac3a' : '#ffc65a', { b: .03, gloss: .7 }); else if (i % 3 === 1) for (let k = 0; k < 4; k++) P.chip(K, (r() - .5) * .06, k * .1, z, .32, .1, [PAL.red, PAL.teal, PAL.orange][i % 3], PAL.cream, r() * 6, 20, k === 3); else { K.box(0, 0, z, .7, .28, .44, '#7fa870', { b: .04 }); K.box(0, -.002, z, .2, .29, .45, PAL.red, { b: .03 }); } } };
    K.use('cargo1', () => cargo(-8.6, -2.0)); K.use('cargo2', () => cargo(3.4, 9.4)); for (const z of [-5.6, 6.2]) { K.lamp(x, 3.4, z, 6, '#ffd090', 1.2); P.pendant(K, x, 3.6, z, H - .6, PAL.red, .6); } }
  yield;
  // cashier cage in the far east lane: counter with brass bars against the wall
  K.at(17.4, 0, 0, -Math.PI / 2, () => { K.box(0, 0, 0, 7.4, 1.1, 1.0, [WDD, WD], { b: .06, gloss: .15 }); for (let i = 0; i < 6; i++) K.box(-3.05 + i * 1.22, .2, .5, 1.0, .7, .06, i & 1 ? '#8f2a18' : '#a8441f', { b: .04 }); K.box(0, 1.08, .04, 7.6, .1, 1.2, '#5a2412', { b: .04, gloss: .4 }); K.box(0, 3.1, .1, 7.6, .24, .7, BR, { b: .08, gloss: .8 }); for (let i = 0; i <= 28; i++) { if (i % 7 === 3 || i % 7 === 4) { K.cyl(-3.6 + i * .257, 1.9, .3, .03, 1.24, BR, { seg: 6, gloss: .85 }); continue; } K.cyl(-3.6 + i * .257, 1.16, .3, .03, 1.98, BR, { seg: 6, gloss: .85 }); } for (const s of [-1, 0, 1]) K.box(s * 1.8 - .9, 1.84, .3, .5, .09, .1, BR, { b: .03, gloss: .85 }); K.quad([-3.7, 1.15, -.02], [7.4, 0, 0], [0, 2, 0], 6, 2, ['#ffb85a', '#e07a2a'], { glow: .75 }); for (const s of [-3.72, 0, 3.72]) K.box(s, 0, .3, .24, 3.3, .3, [WDD, WD], { b: .06 }); const r = rng(3); for (let i = 0; i < 22; i++) K.box(-3.4 + i * .32, 1.17, .13, .26, .1 + (r() * 4 | 0) * .1, .2, i % 3 ? '#4f7f4a' : PAL.red, { b: .02 }); K.solid(0, 0, .05, 7.6, 3.35, 1.1); P.sign(K, 'cashier', 0, 4.1, .3, 3.2, .9, 0, { bulbs: .24 }); K.lamp(0, 3.2, 1.8, 6, '#ffbf70', 1.2, { shadow: false }); });
  yield 'big';

  // ---------------------------------------------------------------- count tables, south
  for (const [x, z] of [[-11.4, 9.8]]) K.at(x, 0, z, 0, () => { K.box(0, .82, 0, 1.7, .12, 3.2, '#8f2a18', { b: .05, gloss: .25 }); K.box(0, .93, 0, 1.5, .03, 3, PAL.felt, { b: .01 }); for (const s of [-1, 1]) K.box(0, 0, s * 1.2, 1.2, .84, .3, [WDD, WD], { b: .06 }); for (let i = 0; i < 3; i++) { K.box(-.1, .95, -1.05 + i * 1.05, .5, .34, .4, PAL.cream, { b: .07 }); K.box(-.1, 1.22, -1.05 + i * 1.05, .3, .1, .3, PAL.orange, { b: .03 }); K.box(.38, .95, -1.05 + i * 1.05, .3, .12 + i * .06, .5, '#7fa870', { b: .02 }); P.miniChips(K, .3, .95, -.55 + i * 1.05, i + 70); } K.solid(0, 0, 0, 1.7, .98, 3.2); P.pendant(K, 0, 3.2, 0, H - .6, PAL.teal, .62); K.lamp(0, 3.2, 0, 6, '#ffd9a0', 1.35); });
  yield;
  K.at(0, 0, 17.98, Math.PI, () => { K.box(0, 0, .14, 4.6, 4.4, .3, [WDD, '#8a4420'], { b: .1 }); for (const s of [-1, 1]) { K.box(s * .98, .1, .3, 1.86, 3.8, .16, [mul('#0f6f70', .5), '#0f7f80'], { b: .06, gloss: .15 }); K.torus(s * .98, 2.2, .42, .6, .07, BR, { stand: true, gloss: .85 }); K.add(three(new THREE.CylinderGeometry(.54, .54, .06, 26)), s * .98, 2.2, .4, '#ffc870', { rx: Math.PI / 2, glow: .8 }); for (let i = 0; i < 6; i++) K.ball(s * (.2 + (i % 2) * 1.55), .4 + (i / 2 | 0) * 1.5, .4, .07, GOLD, { seg: 8, vseg: 5, gloss: .8 }); } P.sign(K, 'num', 0, 5.2, .42, 4.8, .9, 0, { bulbs: .26 }); K.lamp(0, 3.6, 2, 7, '#ffcf90', 1.2, { shadow: false }); });
  yield;

  P.pad(K, -10.7, 1.6, .8, 11, PAL.orange); P.pad(K, 9.4, -11.8, .8, 11, PAL.pink); P.pad(K, 3.4, 14.2, .8, 11, PAL.red);
  yield; const alive = Old.vault(K); yield;
  P.machine(K, -13.6, 17.3, Math.PI, 0, sym); P.machine(K, 13.9, -17.3, 0, 1, sym);
  return {
    playerSpawn: { x: 0, z: 14.8, yaw: 0 },
    spawnPoints: [[-8.4, -15.8], [10.6, -15], [0, -7], [-10.6, -3.4], [9.6, .3], [15, 12.6], [15, -6.6], [-15.6, 12.4], [-15, -10.6], [0, 9.6], [9.6, 14.6], [-9.2, 14.9], [15, 6.6]],
    bg: '#0b2a2a', fog: [26, 76], amb: '#a8b0a0', key: '#ffffff', hemi: ['#fff0d0', '#2c5a50', 1.5], dir: ['#ffe6bc', 1.7, [.4, 1, .55]],
    anim(dt, t, m) { m.wheel.rotation.z = Math.sin(t * .4) * 2.4; beltScroll.value.y = -(t * .3) % 1; const s = (t * .6) % 3.3; m.cargo1.position.z = 0; m.coins.position.y = -((t * 2.4) % .22); // conveyors nudge the load back and forth so nothing pops
      m.cargo1.position.z = Math.sin(t * .5) * .3 + .1; m.cargo2.position.z = Math.sin(t * .5 + 1) * .3 - .1; alive(dt, t, m); },
  };
  yield;
}
