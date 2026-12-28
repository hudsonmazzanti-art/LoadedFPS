// The Sunburst Lounge: roulette island under a chandelier, curved bar, booths, and a stage with the giant sunburst.
import * as THREE from 'three';
import { PAL } from '../config.js';
import { mix, mul, rng, three } from './kit.js';
import * as T from './textures.js';
import * as P from './props.js';
const { BR, BRD, WD, WDD, CR, GOLD } = P, TAU = Math.PI * 2, H = 8.4;

export default function* lounge(K, sym) {
  K.pads = []; K.machines = []; K.aoTop = [5, 8.4, .35];
  const sheet = T.signSheet([
    { id: 'machine', text: 'Lucky pull', bg: '#ffe9c4', fg: '#c42a1c', sh: '#f3b63a', w: 512, h: 160 },
    { id: 'marquee', text: 'The Sunburst', bg: '#fff0d2', fg: '#d8321f', sh: '#f3b63a', w: 1024, h: 210, size: .74 },
    { id: 'bar', text: 'Cocktails', bg: '#0b4f52', fg: '#ffe2a0', sh: '#d8321f', w: 1024, h: 210, size: .74 },
    { id: 'slots', text: 'Slots', bg: '#d8321f', fg: '#fff0d2', sh: '#5a1420', w: 512, h: 200 },
    { id: 'high', text: 'High limit', bg: '#5a1420', fg: '#f3b63a', sh: '#1d0f0c', w: 768, h: 200 },
    { id: 'exit', text: 'Leave a winner', bg: '#f3b63a', fg: '#5a1420', w: 1024, h: 170 },
  ]); K.rects = sheet.rects; K.track(sheet.t);
  yield;
  const carpet = (yield 'big', K.track(T.carpetOrbs())), wave = (yield 'big', K.track(T.carpetWaves())), parq = (yield 'big', K.track(T.parquet())), wal = (yield 'big', K.track(T.walnut())), wp = (yield 'big', K.track(T.wallpaper())), rou = (yield 'big', K.track(T.rouletteTop())), sun = K.track(T.sunDisc(['#3b1012', '#8f2a18', '#a8652a', '#6a1c18', '#9c6a2c'], 32));
  K.batch('carpet', { map: carpet, floor: true }).batch('wave', { map: wave, floor: true }).batch('parquet', { map: parq, floor: true }).batch('sun', { map: sun, floor: true })
    .batch('walnut', { map: wal }).batch('paper', { map: wp }).batch('sign', { map: sheet.t }).batch('sym', { map: sym }).batch('leaf', { side: THREE.DoubleSide });
  yield;

  // ---------------------------------------------------------------- shell
  const wall = (p, u, f) => { // p start at floor, u direction, f(k) builds in wall-local space. wall-local: x along, z toward room
    K.at(p[0], 0, p[1], u, () => { K.use('walnut', () => K.quad([-18, 0, 0], [36, 0, 0], [0, 3, 0], 24, 3, '#ffffff', { uvr: [0, 0, 18, 1.2], gloss: .06 }));
      K.use('paper', () => K.quad([-18, 3, 0], [36, 0, 0], [0, H - 3, 0], 24, 4, '#c8b8b0', { uvr: [0, 0, 14, (H - 3) / 2.57] }));
      K.box(0, 0, .04, 36, .3, .1, WDD, { b: .03 }); K.box(0, 2.94, .05, 36, .16, .14, BR, { b: .04, gloss: .8 }); K.box(0, 7.3, .15, 36, 1.1, .34, ['#7a2216', '#4a1218'], { b: .05 }); K.box(0, 7.2, .2, 36, .14, .5, BR, { b: .04, gloss: .7 }); f && f(); }); };
  yield;
  const pilaster = x => { K.box(x, 0, .1, .5, 7.3, .26, [WDD, '#8f3a1c'], { b: .05, gloss: .1 }); P.globe(K, x, 3.9, .42, .19); K.box(x, 3.5, .25, .16, .24, .16, BR, { b: .04, gloss: .8 }); };
  wall([0, -18], 0, () => { for (const x of [-16.8, -9.6, 9.6, 16.8]) pilaster(x); });
  wall([0, 18], Math.PI, () => { for (const x of [-15, -9.6, -5.2, 5.2, 9.6, 15]) pilaster(x); });
  wall([-18, 0], Math.PI / 2, () => { for (const x of [-11, -2.8, 2.8, 8.4, 15.5]) pilaster(x); });
  wall([18, 0], -Math.PI / 2, () => { for (const x of [-15.5, -9, 9, 15.5]) pilaster(x); });
  yield;
  K.solid(0, 0, -18.5, 38, 10, 1, { wall: true }).solid(0, 0, 18.5, 38, 10, 1, { wall: true }).solid(-18.5, 0, 0, 1, 10, 38, { wall: true }).solid(18.5, 0, 0, 1, 10, 38, { wall: true });
  // sunburst ceiling: painted rays from the chandelier, stepped rings
  { const pos = [], nor = [], idx = [], col = [], N = 48, cx = 0, cz = -1, cols = ['#0c3436', '#5e1a1a']; const rr = [0, 4, 7, 10, 14, 19, 27];
    for (let i = 0; i < N; i++) for (let k = 0; k < rr.length - 1; k++) { const q = pos.length / 3; for (const [a, r] of [[i, rr[k]], [i, rr[k + 1]], [i + 1, rr[k + 1]], [i + 1, rr[k]]]) { const A = a / N * TAU; pos.push(cx + Math.cos(A) * r, H, cz + Math.sin(A) * r); nor.push(0, -1, 0); col.push(cols[i & 1]); } idx.push(q, q + 1, q + 2, q, q + 2, q + 3); }
    let i = 0; K.add({ pos, nor, idx }, 0, 0, 0, () => col[i++]);
    for (const [r, h, w, c] of [[8.0, .9, .6, '#8f3019'], [5.2, .5, .4, PAL.orange]]) K.lathe(cx, H - h, cz, [[r - w, h], [r - w, .1], [r - w + .1, 0], [r - .1, 0], [r, .1], [r, h]].reverse(), c, { seg: 56 });
    for (let j = 0; j < 72; j++) { const a = j / 72 * TAU; K.bulb(Math.cos(a) * 7.7, H - .93, cz + Math.sin(a) * 7.7, .075, '#ffb347', { phase: j / 6 % 1 }); } }
  yield;

  // ---------------------------------------------------------------- floor
  K.use('carpet', () => { K.floor(-18, -18, 18, 18, 0, 2.7, '#b3a3a3'); });
  K.use('sun', () => K.floorDisc(0, -1, 6.6, .012, '#c4b4b4')); K.torus(0, .005, -1, 6.62, .035, BR, { seg: 64, tseg: 4, gloss: .7 });

  // ---------------------------------------------------------------- stage
  const step = (x0, z0, x1, z1, y, tex, sc, nose = BR, y0 = 0) => { const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; K.slab(cx, y0, cz, w, y - y0 - .001, d, [WDD, '#7a2a18'], { q: 2 }); K.use(tex, () => K.floor(x0 + .04, z0 + .04, x1 - .04, z1 - .04, y + .002, sc)); 
    const e = .07; K.box(cx, y - .06, z1 - e / 2 + .01, w, .066, e, nose, { b: .02, gloss: .7 }); K.box(cx, y - .06, z0 + e / 2 - .01, w, .066, e, nose, { b: .02, gloss: .7 }); K.box(x0 + e / 2 - .01, y - .06, cz, e, .066, d, nose, { b: .02, gloss: .7 }); K.box(x1 - e / 2 + .01, y - .06, cz, e, .066, d, nose, { b: .02, gloss: .7 });
    K.solid(cx, 0, cz, w, y, d, { walk: true }); };
  yield;
  step(-8.8, -17.9, 8.8, -12.6, .7, 'parquet', 2.4); step(-8, -12.6, 8, -11.8, .35, 'parquet', 2.4);
  step(8.8, -16.6, 9.6, -13.6, .35, 'parquet', 2.4); step(-9.6, -16.6, -8.8, -13.6, .35, 'parquet', 2.4);
  step(-3.2, -17.9, 3.2, -15.7, 1.4, 'parquet', 2.4, GOLD, .7); step(-3.2, -15.7, 3.2, -14.9, 1.05, 'parquet', 2.4, GOLD, .7);
  for (let i = 0; i < 27; i++) K.bulb(-7.8 + i * .6, .52, -12.54, .06, '#ffc65a', { phase: i / 4 % 1 });
  // proscenium
  for (const s of [-1, 1]) { K.box(s * 8.55, .7, -12.95, .9, 5.7, .7, [PAL.wine, '#b8321f'], { b: .1, gloss: .12 }); K.solid(s * 8.55, 0, -12.95, .9, 8.4, .7); K.box(s * 8.55, .7, -12.95, 1.06, .4, .86, BR, { b: .06, gloss: .8 }); K.box(s * 8.55, 0, -12.95, .9, .7, .7, WDD);
    K.bulbLine([[s * 8.55, 1.3, -12.55], [s * 8.55, 6.2, -12.55]], .35, .07, '#ffc65a');
    P.curtain(K, s * 7.1, .7, -13.4, 2.3, 6.2, 6, '#c4281c', { amp: .16, gather: .34, side: -s }); K.torus(s * 7.75, 2.75, -13.4, .5, .07, GOLD, { gloss: .8, seg: 14, sz: .5 });
    P.curtain(K, s * 6.9, .7, -16.9, 3.4, 6.4, 7, '#8f1a22', { amp: .15, side: -s }); K.solid(s * 7.35, .7, -13.4, 1.3, 6, .4); }
  yield;
  P.curtain(K, 0, .7, -17.65, 17, 7, 34, '#7a1420', { amp: .12, ny: 8 });
  P.curtain(K, 0, 5.75, -13.25, 16.6, 1.35, 22, '#d8321f', { amp: .16, ny: 3 });
  K.box(0, 6.5, -12.95, 18.2, 1.85, .8, ['#8f1c16', PAL.red], { b: .12, gloss: .1 }); P.sign(K, 'marquee', 0, 7.35, -12.4, 7.2, 1.36, 0, { bulbs: .3 });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) K.bulb(s * (4.8 + i * 1.3), 6.95 + k * .75, -12.5, .085, k ? '#ffc65a' : '#ff8a5a', { phase: (i + k * 2) / 4 });
  K.bulbLine([[-9, 6.5, -12.5], [9, 6.5, -12.5]], .36, .065, '#ffc65a');
  yield;
  // the giant sunburst
  { const cy = 4.35, z = -17.15; K.batch('burst', { origin: [0, cy, z] }); K.use('burst', () => { const rays = 32; for (let i = 0; i < rays; i++) { const a = i / rays * TAU, l = i % 4 === 0 ? 2.45 : i % 2 ? 1.35 : 1.95, c = i % 4 === 0 ? PAL.mustard : i % 2 ? PAL.red : PAL.orange, r0 = 1.18, w = i % 4 === 0 ? .3 : .24;
      const C = Math.cos(a), S = Math.sin(a), pt = (r, t, zz) => [C * r - S * t, S * r + C * t, zz], A = pt(r0, -w * .6, 0), B = pt(r0, w * .6, 0), D = pt(r0 + l * .72, w, 0), E = pt(r0 + l * .72, -w, 0), F = pt(r0 + l, 0, 0), M0 = pt(r0, 0, .2), M1 = pt(r0 + l * .72, 0, .26); const tri = [[A, E, M1], [A, M1, M0], [B, M0, M1], [B, M1, D], [E, F, M1], [D, M1, F]], pos = [], nor = [], col = []; tri.forEach((t, q) => { const u = t[1].map((v, k) => v - t[0][k]), v = t[2].map((x, k) => x - t[0][k]); const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], L = Math.hypot(...n); const up = (n[1] - n[0] * .4) / L; t.forEach(p => { pos.push(...p); nor.push(n[0] / L, n[1] / L, n[2] / L); col.push(mul(c, up > 0 ? 1 : .62)); }); }); let k = 0; K.add({ pos, nor, idx: null }, 0, 0, 0, () => col[k++], { glow: .5, gloss: .1 }); }
      K.add(three(new THREE.CylinderGeometry(1.32, 1.32, .3, 40)), 0, 0, .15, BR, { rx: Math.PI / 2, gloss: .85 }); K.add(three(new THREE.SphereGeometry(1.12, 28, 12, 0, TAU, 0, Math.PI / 2)), 0, 0, .28, '#ffdca0', { rx: Math.PI / 2, sy: .42, gloss: 1, glow: .12 }); });
    for (let i = 0; i < 32; i++) { const a = i / 32 * TAU; K.bulb(Math.cos(a) * 1.22, cy + Math.sin(a) * 1.22, z + .36, .06, '#ffd27a', { phase: i / 4 % 1 }); if (i % 4 === 0) for (let k = 0; k < 5; k++) K.bulb(Math.cos(a) * (1.7 + k * .38), cy + Math.sin(a) * (1.7 + k * .38), z + .28, .05, '#ffd27a', { phase: k / 5 }); }
    K.halo(0, cy, z + .5, 6, '#ff8a30', .5); K.lamp(0, 4.4, -15.2, 9, '#ffa04a', 1.5, { shadow: false }); }
  yield;
  for (const x of [-4.6, 0, 4.6]) { K.shaft(x * 1.15, 6.4, -13.4, x * .8, .8, -15.2, .1, 1.35, x ? '#ff7fa5' : '#ffd27a', x ? .5 : .55); K.lathe(x * 1.15, 6.25, -13.42, [[.16, 0], [.2, .35], [.08, .45]], WDD, { seg: 10 }); K.lamp(x, 5.6, -14.2, 6.6, x ? '#ff8f8a' : '#ffd29a', 1.1); }
  // piano, amps, mic
  K.at(-5.2, .7, -15.3, 0, () => { const s = new THREE.Shape(); s.moveTo(-.85, -.95); s.lineTo(.85, -.95); s.lineTo(.85, .1); s.bezierCurveTo(.85, .7, .2, .55, .1, 1); s.bezierCurveTo(0, 1.35, -.85, 1.3, -.85, .8); s.closePath(); K.extrude(s, .3, 0, .62, 0, PAL.cream, { rx: -Math.PI / 2, bevel: .04, curve: 8, gloss: .35 }); K.extrude(s, .05, -.02, 1.02, 0, '#fff6e4', { rx: -Math.PI / 2 , rz: .0, bevel: .02, curve: 8, gloss: .4 });
    for (const [a, b] of [[-.65, .75], [.65, .75], [-.3, -.95]]) K.cyl(a, 0, b, .05, .64, BR, { seg: 8, rt: .09, gloss: .7 }); K.box(0, .6, 1.02, 1.6, .12, .3, PAL.cream, { b: .03 }); K.box(0, .7, 1.04, 1.42, .04, .2, '#fffaf0', { b: .01 }); for (let i = 0; i < 14; i++) if (i % 7 !== 2 && i % 7 !== 6) K.box(-.64 + i * .1, .73, 1, .05, .03, .12, PAL.ink, { b: .008 }); P.stool(K, 0, 0, 1.6, PAL.red, .5); K.solid(0, 0, -.05, 1.75, 1.08, 2.3); });
  yield;
  for (const [x, z] of [[4.9, -15.6]]) K.at(x, .7, z, 0, () => { K.box(0, 0, 0, 1.7, 1.25, .8, [mul(PAL.orange, .6), PAL.orange], { b: .08 }); for (const i of [-1, 1]) { K.add(three(new THREE.CylinderGeometry(.34, .34, .06, 20)), i * .4, .6, .41, WDD, { rx: Math.PI / 2 }); K.add(three(new THREE.ConeGeometry(.26, .12, 20, 1, false)), i * .4, .6, .43, PAL.mustard, { rx: -Math.PI / 2 }); K.torus(i * .4, .6, .44, .35, .025, BR, { stand: true, seg: 20, gloss: .8 }); } K.solid(0, 0, 0, 1.7, 1.25, .84); });
  yield;
  K.drum(0, 1.4, -15.98, .2, .04, BR, { seg: 14, b: .01, gloss: .8 }); K.cyl(0, 1.42, -15.98, .018, 1.35, BR, { seg: 6, gloss: .8 }); K.ball(0, 2.83, -15.98, .08, CR, { seg: 10, gloss: .7 });

  // ---------------------------------------------------------------- roulette island + chandelier
  { const x = 0, z = -1, R = 2.7; K.lathe(x, 0, z, [[R * .8, 0], [R * .8, .12], [R * .74, .2], [R * .8, .5], [R, .78], [R + .05, .86], [R, .98], [R - .12, 1.02], [R - .34, .96], [R - .42, .84]], (px, py) => py < .18 ? BRD : py < .76 ? mix(WDD, '#9a4420', py / .8) : '#a34a20', { seg: 40, gloss: .3 });
    for (let i = 0; i < 40; i += 1) { const a = i / 40 * TAU; K.bulb(Math.cos(a) * 2.62, .66, z + Math.sin(a) * 2.62, .055, i & 1 ? '#ffc65a' : '#ff6a4a', { phase: i / 5 % 1 }); } K.torus(0, .84, z, R + .01, .035, GOLD, { seg: 40, tseg: 5, gloss: .85 });
    K.batch('rtop', { map: rou, origin: [0, .86, z] }).batch('rmetal', { origin: [0, .86, z] }); K.use('rtop', () => K.floorDisc(0, 0, 2.3, 0, '#ffffff', { gloss: .1 }));
    K.use('rmetal', () => { K.lathe(0, 0, 0, [[.62, 0], [.5, .1], [.22, .3], [.15, .5], [.3, .62], [.16, .74], [.1, .9], [.2, 1.02], [.12, 1.16], [0, 1.2]], GOLD, { seg: 18, gloss: .9 }); for (let i = 0; i < 4; i++) { const a = i * TAU / 4; K.cyl(Math.cos(a) * .42, .62, Math.sin(a) * .42, .05, .55, GOLD, { seg: 8, mid: true, rz: Math.PI / 2, ry: -a, gloss: .9 }); K.ball(Math.cos(a) * .74, .62, Math.sin(a) * .74, .1, PAL.red, { seg: 9, gloss: .3 }); } K.ball(1.72, .08, .3, .1, CR, { seg: 10, gloss: .3 }); });
    K.round(x, 0, z, R, 1.0); K.solid(x, 0, z, .8, 2, .8, { noShadow: true });
    // chandelier
    K.cyl(0, 7.4, z, .06, 1.0, BR, { seg: 8, gloss: .8 }); K.lathe(0, H - .3, z, [[.2, 0], [.7, .3]], BR, { seg: 20, gloss: .8 });
    K.batch('chand', { origin: [0, 6.05, z] }); K.use('chand', () => { [[2.35, .95, 44, .55], [1.65, .45, 32, .5], [.95, 0, 20, .45]].forEach(([r, y, n, h], q) => { K.torus(0, y + h, 0, r, .06, GOLD, { seg: 36, tseg: 6, gloss: .85 }); for (let i = 0; i < n; i++) { const a = i / n * TAU, c = [PAL.mustard, '#ff9a3a', '#ffe6b0'][(i + q) % 3]; K.cyl(Math.cos(a) * r, y - (i & 1 ? .16 : 0), Math.sin(a) * r, .035, h + (i & 1 ? .16 : 0), [mix(c, '#ffffff', .3), c], { seg: 6, rt: .085, glow: .78 }); } for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; K.cyl(Math.cos(a) * r / 2, y + h, Math.sin(a) * r / 2, .02, r, BR, { seg: 5, mid: true, rz: Math.PI / 2, ry: -a, gloss: .8 }); } }); K.ball(0, -.12, 0, .34, '#ffe2a0', { glow: 1 }); });
    K.halo(0, 6.5, z, 4.6, '#ffb04a', .5); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; K.bulb(Math.cos(a) * 2.35, 7.67, z + Math.sin(a) * 2.35, .075, '#ffe0a0', { mode: 2, phase: i * .31 }); }
    K.lamp(0, 6.4, z, 14, '#ffc47a', 2.0); }
  yield;

  // ---------------------------------------------------------------- columns, tables
  for (const [x, z] of [[-8.4, -5.6], [8.4, -5.6], [-8.4, 4.4], [8.4, 4.4]]) { P.column(K, x, z, .52, H, { body: '#b8401f' }); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5, y = 3.6 + i * .38; K.tube([[x + Math.cos(a) * .4, y - .2, z + Math.sin(a) * .4], [x + Math.cos(a) * .8, y - .25, z + Math.sin(a) * .8], [x + Math.cos(a) * .9, y, z + Math.sin(a) * .9]], .03, BR, { gloss: .8 }); P.globe(K, x + Math.cos(a) * .9, y + .18, z + Math.sin(a) * .9, .2); } K.lamp(x, 4.1, z, 7, '#ffb060', .95, { shadow: true }); }
  yield;
  const table = (x, z, r, felt, seats, a0, seed) => { P.roundTable(K, x, z, r, .92, felt); K.round(x, 0, z, r, .95); for (let i = 0; i < seats; i++) { const a = a0 + i / seats * TAU; P.stool(K, x + Math.cos(a) * (r + .1), 0, z + Math.sin(a) * (r + .1), i & 1 ? PAL.orange : PAL.red, .72); P.miniChips(K, x + Math.cos(a) * r * .68, .92, z + Math.sin(a) * r * .68, seed + i); P.card(K, x + Math.cos(a + .3) * r * .5, .9, z + Math.sin(a + .3) * r * .5, -a, i & 1); P.card(K, x + Math.cos(a + .42) * r * .53, .905, z + Math.sin(a + .42) * r * .53, -a + .3, !(i & 1)); } P.pendant(K, x, 3.6, z, H, PAL.orange, .55); K.lamp(x, 3.6, z, 5.2, '#ffc878', 1.35); };
  yield;
  table(-5.4, -8, 1.2, PAL.felt, 6, .3, 1); table(5.4, -8, 1.2, '#0e6a72', 6, .3, 9); table(-5.6, 6.4, 1.2, '#0e6a72', 6, 0, 17);
  // craps table
  K.at(5.4, 0, 6.4, 0, () => { K.box(0, .0, 0, 2.2, .62, 1.0, WDD, { b: .1 }); K.box(0, .55, 0, 3.1, .36, 1.7, ['#8f2416', '#b8361e'], { b: .16, gloss: .15 }); K.box(0, .86, 0, 3.0, .12, 1.6, WD, { b: .05, gloss: .3 }); K.box(0, .945, 0, 2.62, .04, 1.24, PAL.felt, { b: .01 }); for (let i = 0; i < 6; i++) K.box(-1.05 + i * .42, .975, -.3, .34, .014, .3, i & 1 ? PAL.red : PAL.cream, { b: .004 }); K.box(0, .975, .2, 2.4, .014, .07, GOLD, { b: .004 }); K.box(.1, .975, .4, 2.0, .014, .05, CR, { b: .004 }); for (const [a, b, r] of [[.6, .05, .4], [.86, .2, 1]]) K.box(a, .98, b, .13, .13, .13, PAL.red, { b: .03, ry: r, glow: .2 }); for (let i = 0; i < 4; i++) P.miniChips(K, -1 + i * .6, .98, .42, 30 + i); K.solid(0, 0, 0, 3.1, 1.0, 1.7); });
  yield;
  for (const s of [-1, 1]) P.pendant(K, 5.4 + s * .8, 3.6, 6.4, H, PAL.teal, .45); K.lamp(5.4, 3.6, 6.4, 5.6, '#ffc878', 1.4);

  // ---------------------------------------------------------------- west terrace with booths
  step(-18, -8.4, -11.4, 8.4, .7, 'wave', 2.6); step(-11.4, -8.4, -10.6, 8.4, .35, 'wave', 2.6); step(-18, 8.4, -11.4, 9.2, .35, 'wave', 2.6); step(-18, -9.2, -11.4, -8.4, .35, 'wave', 2.6);
  [-5.6, 0, 5.6].forEach((z, bi) => K.at(-16.2, .7, z, 0, () => { const c = [PAL.orange, '#c4341f', PAL.orange][bi], N = 7; // shell booth
    for (let i = 0; i <= N; i++) { const a = Math.PI * .5 + i / N * Math.PI, C = Math.cos(a), S = Math.sin(a), x = C * 1.5, zz = S * 1.75, ry = Math.atan2(-S / 1.75 * 1.0, C / 1.5); K.box(x, 0, zz, .5, 1.25, .92, [mul(c, .5), c], { b: .16, ry }); K.box(x * .74, 0, zz * .76, .6, .45, .8, [mul(c, .4), mul(c, .85)], { b: .12, ry }); }
    K.drum(-.1, 0, 0, .3, .06, BR, { seg: 14, b: .02, gloss: .8 }); K.cyl(-.1, .05, 0, .06, .62, BR, { seg: 8, gloss: .8 }); K.drum(-.1, .66, 0, .62, .08, PAL.cream, { seg: 22, b: .03, gloss: .2 }); P.globe(K, -.1, .88, 0, .13, '#ff9a5a', { halo: 3 });
    K.solid(-1.35, 0, 0, .9, 1.25, 2.6); K.solid(-.75, 0, 1.55, 1.9, 1.25, .85); K.solid(-.75, 0, -1.55, 1.9, 1.25, .85); K.solid(-.45, 0, 0, 1.3, .74, 2.3);
    P.pendant(K, -.1, 2.1, 0, H - .7, PAL.mustard, .5); K.lamp(-.1, 2.3, 0, 4.4, '#ffb45a', 1.2); }));
  yield;
  for (const z of [-7.35, -2.8, 2.8, 7.35]) P.planter(K, -11.95, .7, z, .5, 1.6, .55, PAL.teal, 5 + z | 0);
  // velvet arches on the west wall
  for (const z of [-5.6, 0, 5.6]) K.at(-17.93, 0, z, Math.PI / 2, () => { const s = new THREE.Shape(); s.moveTo(-1.8, 0); s.lineTo(1.8, 0); s.lineTo(1.8, 2.1); s.absarc(0, 2.1, 1.8, 0, Math.PI); s.closePath(); K.extrude(s, .06, 0, 2.6, .02, PAL.mustard, { curve: 12 }); for (const [r, c, d] of [[1.55, PAL.red, .1], [1.2, PAL.orange, .14], [.85, PAL.cream, .18], [.5, PAL.wine, .22]]) { const q = new THREE.Shape(); q.moveTo(-r, 0); q.lineTo(r, 0); q.lineTo(r, 2.1); q.absarc(0, 2.1, r, 0, Math.PI); q.closePath(); K.extrude(q, .04, 0, 2.6, d, c, { curve: 12 }); } });
  yield;

  // ---------------------------------------------------------------- the bar
  { const cx = 17.6, cz = 0, R = 5.4, A = Math.PI * .345, N = 17;
    for (let i = 0; i < N; i++) { const a = Math.PI - A + (i + .5) / N * 2 * A, C = Math.cos(a), S = Math.sin(a), w = 2 * A * R / N * 1.06; const x = cx + C * R, z = cz + S * R; K.box(x, 0, z, w, .98, .7, [mul('#0b7a7c', .45), PAL.teal], { b: .05, ry: Math.PI / 2 - a, gloss: .12 }); K.box(cx + C * (R + .37), .14, cz + S * (R + .37), w * .7, .66, .06, i & 1 ? PAL.mustard : PAL.orange, { b: .03, ry: Math.PI / 2 - a }); K.box(cx + C * (R + .08), .96, cz + S * (R + .08), w * 1.03, .12, 1.0, '#5a2412', { b: .04, ry: Math.PI / 2 - a, gloss: .45 }); K.box(cx + C * (R + .58), .98, cz + S * (R + .58), w * 1.05, .09, .06, BR, { b: .025, ry: Math.PI / 2 - a, gloss: .85 }); K.box(cx + C * (R + .5), .12, cz + S * (R + .5), w * 1.05, .05, .05, BR, { b: .02, ry: Math.PI / 2 - a, gloss: .85 });
      const ex = Math.abs(S) * w * .5 + .4 * Math.abs(C) + .04, ez = Math.abs(C) * w * .5 + .4 * Math.abs(S) + .04; K.solid(cx + C * (R + .06), 0, cz + S * (R + .06), ex * 2, 1.08, ez * 2);
      K.bulb(cx + C * (R + .6), .9, cz + S * (R + .6), .035, '#ffc65a', { phase: i / 4 % 1 }); if (i % 2 === 0 && i > 0 && i < N - 1) P.stool(K, cx + C * (R + .62), 0, cz + S * (R + .62), PAL.red, .78);
      if (i % 5 === 2) { K.lathe(x, 1.08, z, [[.07, 0], [.012, .02], [.012, .12], [.09, .22]], PAL.pink, { seg: 8, glow: .4 }); K.ball(x, 1.29, z, .03, PAL.red, { seg: 6, vseg: 4 }); } }
    // back bar: three lit arches of bottles
    K.at(17.98, 0, 0, -Math.PI / 2, () => { K.box(0, 0, .4, 8.4, 1.0, .8, [WDD, WD], { b: .05, gloss: .15 }); K.box(0, 1, .42, 8.6, .09, .9, '#5a2412', { b: .03, gloss: .4 }); K.box(0, 1.05, .12, 8.4, 4.5, .2, '#083f44', { b: .04 }); K.solid(0, 0, .43, 8.6, 5.4, .86); K.box(0, 5.4, .3, 8.8, .2, .6, BR, { b: .06, gloss: .8 });
      const r = rng(44), bc = [PAL.teal, PAL.orange, PAL.red, PAL.mustard, '#2f8a4c', PAL.cream, PAL.pink, '#8a3a1a']; for (const x of [-2.75, 0, 2.75]) { const s = new THREE.Shape(); s.moveTo(-1.15, 0); s.lineTo(1.15, 0); s.lineTo(1.15, 2.6); s.absarc(0, 2.6, 1.15, 0, Math.PI); s.closePath(); K.extrude(s, .05, x, 1.2, .2, (px, py) => mix('#ffcf70', '#ff8a3a', Math.min(1, py / 3.6)), { curve: 10, glow: .8 });
        K.torus(x, 3.8, .3, 1.18, .07, BR, { stand: true, arc: Math.PI, seg: 20, gloss: .8 }); for (const q of [-1.18, 1.18]) K.box(x + q, 1.1, .32, .13, 2.72, .2, BR, { b: .03, gloss: .8 });
        for (let sh = 0; sh < 3; sh++) { const y = 1.1 + sh * .86; if (sh) K.box(x, y - .06, .42, 2.3, .06, .36, '#5a2412', { b: .02 }); for (let i = 0; i < 9; i++) { const h = .34 + r() * .22, q = .06 + r() * .025, c = bc[(r() * bc.length) | 0]; K.lathe(x - .96 + i * .24, y, .46, [[q, 0], [q, h * .6], [q * .35, h * .78], [q * .35, h], [0, h]], [mul(c, .7), c], { seg: 7, gloss: .3, glow: .22 }); } } }
      K.halo(0, 3, 1.1, 4.2, '#ff9a40', .4); K.lamp(0, 3.0, 2.2, 7.5, '#ffa552', 1.5, { shadow: false }); P.sign(K, 'bar', 0, 6.35, .35, 5.4, 1.1, 0, { bulbs: .28 }); });
    for (let i = 0; i < 5; i++) { const a = Math.PI + (i - 2) * .42; P.pendant(K, cx + Math.cos(a) * R, 2.9, cz + Math.sin(a) * R, H - .6, i & 1 ? PAL.mustard : PAL.red, .38); K.lamp(cx + Math.cos(a) * R, 2.9, cz + Math.sin(a) * R, 4, '#ffb866', .9, { shadow: false }); } }
  yield;

  // ---------------------------------------------------------------- slot islands by the entrance
  for (const [x, off] of [[-7.2, 0], [7.2, 3]]) { for (let i = 0; i < 5; i++) { P.decoSlot(K, x + .4, 0, 10.2 + i * .84, Math.PI / 2, i + off); P.decoSlot(K, x - .4, 0, 10.2 + i * .84, -Math.PI / 2, i + off + 2); } K.box(x, 0, 11.88, 1.5, .1, 4.3, BR, { b: .03, gloss: .7 }); K.solid(x, 0, 11.88, 1.5, 1.85, 4.3);
    P.sign(K, 'slots', x, 3.35, 11.98, 2.2, .86, 0, { bulbs: .22 }); K.at(x, 3.35, 11.79, Math.PI, () => { K.use('sign', () => K.quad([-1.1, -.43, .012], [2.2, 0, 0], [0, .86, 0], 1, 1, '#ffffff', { uvr: K.rects.slots, glow: .95 })); }); for (const s of [-.8, .8]) K.cyl(x + s, 3.8, 11.88, .025, H - 3.8, BR, { seg: 5, gloss: .7 }); K.lamp(x, 3.2, 11.9, 6.2, '#ffab5a', 1.1, { shadow: false }); }
  yield;
  // entrance doors
  K.at(0, 0, 17.98, Math.PI, () => { K.box(0, 0, .1, 5, 4.1, .24, [WDD, '#9a3a1c'], { b: .08 }); for (const s of [-1, 1]) { K.box(s * 1.05, .08, .22, 1.96, 3.5, .14, [mul(PAL.red, .5), PAL.red], { b: .06, gloss: .15 }); K.add(three(new THREE.CylinderGeometry(.62, .62, .06, 28)), s * 1.05, 2.3, .3, '#ffcf80', { rx: Math.PI / 2, glow: .85 }); K.torus(s * 1.05, 2.3, .33, .64, .06, BR, { stand: true, gloss: .85 }); K.torus(s * .22, 1.3, .4, .3, .04, BR, { stand: true, gloss: .85, seg: 16 }); K.box(s * 1.05, .1, .32, 1.8, .34, .03, BR, { b: .01, gloss: .8 }); } P.sign(K, 'exit', 0, 4.85, .3, 5, .84, 0, { bulbs: .26 }); K.lamp(0, 3.6, 1.8, 6.6, '#ffb566', 1.1, { shadow: false }); });
  yield;

  // ---------------------------------------------------------------- south-east: suspended fireplace and ring sofa
  { const x = 13.4, z = 13.0; K.lathe(x, 1.15, z, [[0, 0], [.7, .05], [.95, .3], [.9, .42]], [WDD, PAL.orange], { seg: 24, gloss: .15 }); K.lathe(x, 1.95, z, [[.98, 0], [.94, .12], [.5, .85], [.24, 1.3], [.24, H - 1.95]], [PAL.red, PAL.orange], { seg: 24, gloss: .2 }); K.torus(x, 1.97, z, .97, .05, BR, { seg: 24, gloss: .8 }); K.torus(x, 1.56, z, .92, .05, BR, { seg: 24, gloss: .8 }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .6; K.cyl(x + Math.cos(a) * .88, 1.5, z + Math.sin(a) * .88, .025, .5, BR, { seg: 5, gloss: .8 }); }
    const r = rng(7); for (let i = 0; i < 9; i++) { const a = r() * TAU, q = r() * .42, h = .3 + r() * .38; K.lathe(x + Math.cos(a) * q, 1.42, z + Math.sin(a) * q, [[.1, 0], [.13, h * .3], [0, h]], [PAL.mustard, PAL.red], { seg: 6, glow: 1 }); } K.halo(x, 1.7, z, 1.9, '#ff8a30', .8, 0); K.drum(x, 0, z, 1.05, .28, WDD, { seg: 24 }); K.torus(x, .28, z, 1.02, .04, BR, { gloss: .8 }); for (let i = 0; i < 26; i++) { const a = r() * TAU, q = r() * .9; K.ball(x + Math.cos(a) * q, .3, z + Math.sin(a) * q, .1 + r() * .05, CR, { seg: 6, vseg: 4 }); }
    K.round(x, 0, z, .95, 3.2); K.lamp(x, 1.75, z, 6, '#ff8238', 1.9, { shadow: false });
    for (const [a0, a1, c] of [[-.05, 1.15, PAL.mustard], [2.1, 3.3, PAL.orange], [4.2, 5.4, '#c4341f']]) { const N = 6; for (let i = 0; i < N; i++) { const a = a0 + (i + .5) / N * (a1 - a0), C = Math.cos(a), S = Math.sin(a), w = (a1 - a0) * 3.6 / N * 1.1; K.box(x + C * 3.35, 0, z + S * 3.35, w, .46, .85, [mul(c, .45), mul(c, .9)], { b: .13, ry: Math.PI / 2 - a }); K.box(x + C * 3.75, 0, z + S * 3.75, w * 1.06, .86, .34, [mul(c, .5), c], { b: .13, ry: Math.PI / 2 - a });
        K.solid(x + C * 3.52, 0, z + S * 3.52, Math.abs(S) * w + Math.abs(C) * .85, .84, Math.abs(C) * w + Math.abs(S) * .85); } } }
  yield;
  // north-west: high-limit nook. north-east: planter island
  table(-13.6, -13.6, 1.35, '#7a1420', 7, .2, 50); P.sign(K, 'high', -13.6, 5.2, -17.75, 4, 1.04, 0, { bulbs: .26 });
  K.drum(12.6, 0, -11.4, 1.0, .62, [mul(PAL.orange, .5), PAL.orange], { seg: 22, b: .12 }); K.drum(12.6, .6, -11.4, .62, .3, PAL.cream, { seg: 18, b: .06 }); P.palm(K, 12.6, .7, -11.4, 3.4, 5, { fr: 1.9, n: 10, lean: .3 }); K.round(12.6, 0, -11.4, .98, .8); K.solid(12.6, 0, -11.4, .8, 3.2, .8); K.lamp(12.6, 4.6, -11.4, 6.5, '#ffb866', 1); P.pendant(K, 10.9, 4.4, -12.6, H, PAL.mustard, .5);
  yield;
  P.pad(K, 9.7, 8.9, .8); P.pad(K, -11.2, 12.2, .8, 11, PAL.pink); P.pad(K, 10.2, -8.6, .8, 11, PAL.orange);
  P.machine(K, -13.6, 17.3, Math.PI, 0, sym); P.machine(K, 13.6, -17.3, 0, 1, sym);

  return {
    playerSpawn: { x: 0, z: 14.6, yaw: 0 },
    spawnPoints: [[-10.9, -15.4], [10.9, -14.6], [0, -10.4], [-9.3, 0], [9.8, 0], [15.4, 8], [16.6, -7.4], [-15.4, 11.5], [-16, -11], [2.6, 9.6], [-2.6, 9.6], [-9.2, 14.6]],
    bg: '#2a0b10', fog: [26, 74],
    amb: '#c4a090', key: '#ffffff', hemi: ['#ffe2bc', '#7a3428', 1.55], dir: ['#ffe0b0', 1.7, [.35, 1, .55]],
    anim(dt, t, m) { m.rtop.rotation.y = m.rmetal.rotation.y = t * .35; m.chand.rotation.y = Math.sin(t * .3) * .12; },
  };
  yield;
}
