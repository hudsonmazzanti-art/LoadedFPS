// Everything rooms put on the floor: chests, hiding places, Slow Sal the snail, Uncle Finley the shark, bumpers and bags. Cut paper, fronts face -Z. See STYLE.md.
import * as THREE from 'three';
import { GEO, PARTS } from '../charm-kit.js';
import { PAL } from '../config.js';
const { part, ball, cyl, H, INK, WHITE, lathe, plate, dot, dip, sculpt, stroke, lump, eyes } = PARTS, pt = (x, y) => [x, y];
/** a box whose top and bottom differ: w0 d0 at the floor, w1 d1 at the top */
const slab = (w0, d0, w1, d1, h, y = 0) => { const g = new THREE.BoxGeometry(1, h, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getY(i) > 0; p.setXYZ(i, p.getX(i) * (u ? w1 : w0), p.getY(i) + h / 2 + y, p.getZ(i) * (u ? d1 : d0)); } g.computeVertexNormals(); return g; };
/** half a barrel lying along x, flat side down */
const barrel = (r, w, x = 0, sq = .82) => { const g = new THREE.CylinderGeometry(r, r, w, 20, 1, false, 0, Math.PI).rotateZ(H).scale(1, sq, 1).toNonIndexed(); g.computeVertexNormals(); return g.translate(x, 0, 0); };
const tooth = (w, h, x, y, z, up) => part(plate([[-w / 2, 0], [w / 2, 0], [0, up ? h : -h]], .05), WHITE, x, y, z);
// wood, band, inside
export const CHEST = { wood: ['#8d4f27', '#3a2a24', PAL.mustard], silver: ['#3d948c', '#cfd4cb', PAL.mustard], gold: [PAL.mustard, PAL.red, PAL.red], cursed: ['#5b2b57', INK, PAL.pink] };
const W = .98, D = .7, BH = .52;
const body = k => { const [a, b, c] = CHEST[k], bad = k === 'cursed', o = [part(slab(W * .86, D * .86, W, D, BH, .05), a), part(slab(W * .92, D * .92, W * .93, D * .93, .1), b), part(slab(W + .05, D + .05, W + .06, D + .06, .09, BH - .02), b)];
  for (const x of [-.31, .31]) o.push(part(slab(.13, D * .86 + .05, .13, D + .06, BH, .05), b, x)); o.push(part(new THREE.PlaneGeometry(W * .92, D * .9), '#2a130f', 0, BH + .075, 0, -H));
  if (!bad) { o.push(part(sculpt([lump([0, BH - .02, 0], [.4, .22, .27]), lump([-.2, BH + .06, .02], [.17, .13, .17]), lump([.21, BH + .04, -.02], [.16, .12, .16])], { cell: .035, melt: .06 }), PAL.mustard)); for (const [x, y, z, r, q] of [[-.17, .17, -.12, .4, 0], [.1, .22, -.04, -.5, 1], [.26, .15, .02, .3, 0]]) o.push(part(cyl(.1, .1, .035, 18), q ? PAL.red : '#ffe08a', x, BH + y, z, 1.15, 0, r)); }
  else { for (let i = 0; i < 6; i++) o.push(tooth(.15, .15, -.4 + i * .16, BH + .06, -D / 2 + .01, true)); o.push(part(sculpt([stroke([[0, BH, .1], [0, BH + .1, -.2], [.04, BH - .02, -.44], [.06, BH - .2, -.48]], [.15, .17, .15, .1])], { cell: .035 }), PAL.red)); }
  return o; };
const lid = k => { const [a, b, c] = CHEST[k], bad = k === 'cursed', r = D / 2 + .02, z = -D / 2, o = [part(barrel(r, W + .02), a, 0, 0, z), part(slab(W + .07, D + .07, W + .07, D + .07, .08, -.01), b, 0, 0, z), part(new THREE.PlaneGeometry(W * .86, D * .82), bad ? '#7a1f3d' : '#2a130f', 0, -.016, z, H)]; for (const x of [-.31, .31]) o.push(part(barrel(r + .035, .13), b, x, 0, z));
  if (bad) { for (let i = 0; i < 5; i++) o.push(tooth(.16, .15, -.32 + i * .16, 0, -D + .0, false)); for (const s of [-1, 1]) { o.push(part(ball(.15, 14).scale(1, 1.15, .7), WHITE, s * .17, .27, -D + .1), part(ball(.075, 10).scale(1, 1.3, .6), INK, s * .14, .27, -D - .0), part(plate([[-.17, -.02], [.17, .08], [.17, .16], [-.17, .06]], .06), INK, s * .17, .39, -D + .03, 0, 0, 0)); if (s > 0) o[o.length - 1].scale(1, 1, 1); } }
  else { o.push(part(plate([[-.13, .1], [.13, .1], [.13, -.12], [0, -.2], [-.13, -.12]], .06), c, 0, 0, -D - .05), part(cyl(.035, .035, .08, 10), INK, 0, .02, -D - .06, H), part(plate([[-.022, 0], [.022, 0], [.035, -.09], [-.035, -.09]], .08), INK, 0, .01, -D - .06)); }
  return o; };
for (const k in CHEST) { GEO['chest_' + k] = () => body(k); GEO['lid_' + k] = () => lid(k); }

// ---- Slow Sal, a snail who carries his shop. The body is one form; the shell is a striped sweet
const SAL = '#e9b86a';
GEO.sal = () => { const g = part(sculpt([stroke([[0, .1, 1.25], [0, .17, .7], [0, .24, 0], [0, .26, -.5], [0, .55, -.86], [0, 1.02, -.86], [0, 1.36, -.88]], [.05, .2, .34, .36, .3, .23, .27]), lump([0, 1.44, -.93], [.34, .31, .33]), stroke([[.13, 1.6, -.95], [.2, 1.86, -1], [.24, 2.04, -1.04]], [.08, .055, .07]), stroke([[-.13, 1.6, -.95], [-.2, 1.86, -1], [-.24, 2.04, -1.04]], [.08, .055, .07]), stroke([[-.3, .16, .4], [-.42, .06, -.1], [-.3, .06, -.6]], [.1, .12, .1]), stroke([[.3, .16, .4], [.42, .06, -.1], [.3, .06, -.6]], [.1, .12, .1])], { cell: .038, melt: .14 }), SAL);
  dip(g, WHITE, (x, y, z) => z < -.98 + y * .06 && y < 1.12 && y > .12 && Math.abs(x) < .19); const o = [g];
  for (const s of [-1, 1]) o.push(part(ball(.17, 16), WHITE, s * .25, 2.14, -1.05), part(ball(.085, 12).scale(1, 1.35, .5), INK, s * .235, 2.13, -1.2));
  o.push(part(dot(0, 1.45, .06, .045, .02, -2.2), '#b4562f')); // nose
  o.push(part(new THREE.TorusGeometry(.17, .025, 6, 16, 2.3).rotateZ(Math.PI + .42).rotateX(.12), INK, 0, 1.42, -1.235)); // smile
  o.push(part(plate([[0, 0], [.2, .12], [.23, -.12]], .09), PAL.red, .03, 1.1, -1.12), part(plate([[0, 0], [-.23, -.12], [-.2, .12]], .09), PAL.red, -.03, 1.1, -1.12), part(ball(.065, 10), INK, 0, 1.1, -1.15)); // bow tie
  o.push(lathe([[.34, 0], [.34, .035], [.21, .04], [.2, .1], [.2, .17], [.19, .22], [0, .23]], [WHITE, WHITE, PAL.red, PAL.red, WHITE, WHITE], 24).rotateZ(-.16).translate(.02, 1.72, -.86)); // boater
  return o; };
GEO.shell = () => { const n = 60, R = [.0, .12, .24, .36, .48, .6, .7, .79, .86, .9], hw = r => .36 * Math.sqrt(Math.max(0, 1 - (r / .92) ** 2.6)), prof = [...R.map(r => [r, -hw(r)]), ...[...R].reverse().slice(1).map(r => [r, hw(r)])], g = lathe(prof, (i, j) => { const k = i < 9 ? i : 17 - i; return (Math.floor(j / n * 6 + k * .16) % 2 + 2) % 2 ? PAL.red : WHITE; }, n).rotateZ(-H); // a swirl
  const roof = lathe([[.98, .02], [1, .14], [.62, .46], [.07, .8], [0, .84]], (i, j) => i < 1 ? (j % 4 < 2 ? PAL.mustard : WHITE) : j % 4 < 2 ? PAL.teal : WHITE, 32), o = [g.translate(0, .98, .28), part(new THREE.TorusGeometry(.905, .035, 6, 40), INK, 0, .98, .28, 0, H), roof.scale(.72, .8, .95).translate(0, 1.84, .28), part(cyl(.022, .022, .5, 6), INK, 0, 2.66, .28), part(plate([[0, 0], [0, .24], [.42, .12]], .03), PAL.red, .01, 2.66, .28), part(ball(.05, 8), PAL.mustard, 0, 2.93, .28)];
  for (const s of [-1, 1]) o.push(part(cyl(.1, .1, .06, 18), PAL.mustard, s * .37, .98, .28, 0, 0, H)); return o; };

// ---- Uncle Finley. Upright shark in a good suit, fin straight through his hat
const SKIN = '#6f9aa3', SUIT = '#5a1f33';
GEO.finley = () => { const g = part(sculpt([stroke([[0, .5, .02], [0, 1, 0], [0, 1.55, 0], [0, 2, .02], [0, 2.3, .04]], [.4, .54, .46, .4, .34]), stroke([[0, 2.06, 0], [0, 2.08, -.4], [0, 2.18, -.78]], [.38, .32, .1]), stroke([[0, 1.72, -.06], [0, 1.78, -.38], [0, 1.86, -.52]], [.3, .22, .15]), stroke([[0, .8, .3], [0, .62, .72], [0, .95, 1.1]], [.26, .17, .05]), stroke([[.42, 1.5, 0], [.72, 1.2, -.14], [.62, 1.12, -.5]], [.15, .15, .13]), stroke([[-.42, 1.5, 0], [-.74, 1.12, 0], [-.62, .82, -.12]], [.15, .15, .13]), stroke([[.2, .5, 0], [.23, .12, 0]], [.2, .16]), stroke([[-.2, .5, 0], [-.23, .12, 0]], [.2, .16])], { cell: .04, melt: .13 }), SKIN);
  dip(g, WHITE, (x, y, z) => y > 1.55 && y < 1.99 + z * -.12 && z < -.12); dip(g, SUIT, (x, y, z) => y < 1.56 && !(z < -.2 && Math.abs(x) < (y - .82) * .36)); dip(g, WHITE, (x, y, z) => y < 1.56 && z < -.2 && Math.abs(x) < (y - .82) * .36);
  dip(g, SKIN, (x, y, z) => (x > .5 && z < -.36 && y < 1.4) || (x < -.52 && y < .97 && y > .6) || (z > .62 && y > .4)); const o = [g];
  o.push(part(plate([[0, -.62], [.1, -.36], [.055, 0], [-.055, 0], [-.1, -.36]], .05), PAL.mustard, 0, 1.52, -.5, .06), part(plate([[-.09, 0], [.09, 0], [.06, -.12], [-.06, -.12]], .07), PAL.mustard, 0, 1.58, -.5)); // tie
  // grin: a dark band round the snout with teeth
  for (let i = -4; i <= 4; i++) { const x = i * .078, z = -.80 + x * x * 3.1, r = Math.atan(-6.2 * x), y = 1.9 + x * x * 1.1; o.push(part(plate([[-.05, -.085 + Math.abs(i) * .012], [.05, -.085 + Math.abs(i) * .012], [.05, .055], [-.05, .055]], .05), '#3a1016', x, y, z, r)); if (Math.abs(i) < 4) o.push(part(plate([[-.038, .03], [.038, .03], [0, -.065]], .035), i === 2 ? PAL.mustard : WHITE, x, y + .02, z - .03, r)); }
  for (const s of [-1, 1]) o.push(part(ball(.17, 16).scale(.85, 1.15, .7), WHITE, s * .21, 2.33, -.33), part(ball(.08, 10).scale(.85, 1.35, .6), INK, s * .19, 2.3, -.445), part(slab(.3, .1, .3, .1, .07), '#4f7680', s * .22, 2.45, -.4, 0, 0, s * .28), ...[0, 1].map(i => part(plate([[-.02, -.11], [.02, -.11], [.02, .11], [-.02, .11]], .02), INK, s * .395, 2 - i * .0, .02 + i * .1, 0, H)), part(sculpt([lump([s * .25, .08, -.12], [.18, .12, .3])], { cell: .05 }), INK));
  o.push(lathe([[.52, 0], [.54, .04], [.5, .06], [.36, .05], [.35, .12], [.35, .2], [.35, .34], [.28, .47], [.12, .53], [0, .54]], [INK, INK, '#33221f', PAL.red, PAL.red, '#33221f', '#33221f', '#33221f', '#33221f'], 26).rotateX(-.1).translate(0, 2.5, .06)); // bowler
  o.push(part(plate([[-.3, 0], [.28, 0], [.34, .32], [.2, .52], [-.02, .34]], .1), SKIN, 0, 2.93, .14, 0, -H)); // the fin
  o.push(part(plate([[-.22, -.3], [.22, -.3], [.22, .3], [-.22, .3]], .03), WHITE, .62, 1.3, -.72, -.25), ...[.16, .06, -.04].map(y => part(plate([[-.15, 0], [.15, 0], [.15, .03], [-.15, .03]], .035), '#a08a74', .62, 1.3 + y, -.722 - y * .25, -.25)), part(cyl(.05, .05, .04, 12), PAL.red, .7, 1.12, -.685, H - .25)); // the contract
  return o; };
GEO.finhat = () => [lathe([[.42, 0], [.44, .04], [.3, .05], [.29, .16], [.29, .28], [.2, .38], [0, .4]], [INK, INK, PAL.red, '#33221f', '#33221f', '#33221f'], 22), part(plate([[-.24, 0], [.22, 0], [.28, .26], [.16, .42], [-.02, .28]], .09), SKIN, 0, .34, .06, 0, -H)];

// ---- hiding places
GEO.bookcase = () => { const w = 1.56, h = 2.32, o = [part(slab(w, .08, w, .08, h), '#3b1c10', 0, 0, .0), ...[-1, 1].map(s => part(slab(.1, .27, .1, .27, h), '#7a4526', s * (w / 2 - .05), 0, -.1)), ...[0, .56, 1.12, 1.68].map(y => part(slab(w, .27, w, .27, .08), '#7a4526', 0, y, -.1)), part(slab(w + .1, .33, w + .14, .35, .14), '#93562f', 0, h - .06, -.1)], C = [PAL.red, PAL.teal, '#d9b26a', '#6d2338', '#3c6b4f', PAL.cream, '#b5642c'];
  let k = 3; for (const y of [.08, .64, 1.2, 1.76]) { let x = -w / 2 + .13; while (x < w / 2 - .16) { k = k * 7 % 31; const bw = .075 + k % 4 * .02, bh = y > 1.7 ? .3 + k % 3 * .035 : .34 + k % 4 * .03; if (!(y === 1.2 && x > .02 && x < .2)) { o.push(part(slab(bw - .012, .17, bw - .012, .17, bh), C[k % 7], x + bw / 2, y, -.12)); if (k % 3 === 0) o.push(part(slab(bw - .008, .02, bw - .008, .02, .035), PAL.mustard, x + bw / 2, y + bh * .7, -.205)); } x += bw; } } return o; };
GEO.goldbook = () => [part(slab(.13, .26, .13, .26, .42), PAL.mustard, 0, 0, 0, .0), part(slab(.135, .02, .135, .02, .05), PAL.red, 0, .3, -.13), part(slab(.135, .02, .135, .02, .05), PAL.red, 0, .08, -.13)];
GEO.frame = () => { const w = .66, h = .8, o = []; for (const [a, b, c] of [[.12, INK, .05], [.1, PAL.mustard, .09], [.015, '#8a4a12', .1]]) { const S = new THREE.Shape([[-w - a, -h - a], [w + a, -h - a], [w + a, h + a], [-w - a, h + a]].map(p => new THREE.Vector2(...p))); S.holes.push(new THREE.Path([[-w, -h], [-w, h], [w, h], [w, -h]].map(p => new THREE.Vector2(...p)))); o.push(part(new THREE.ExtrudeGeometry(S, { depth: c, bevelEnabled: false }).translate(0, 0, -c), b)); }
  for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) o.push(part(cyl(.12, .12, .1, 16), PAL.mustard, x * (w + .04), y * (h + .04), -.06, H), part(cyl(.05, .05, .12, 12), PAL.red, x * (w + .04), y * (h + .04), -.06, H)); return o; };
GEO.pupils = () => [-1, 1].map(s => part(new THREE.CircleGeometry(.05, 16).scale(1, 1.4, 1).rotateY(Math.PI), INK, s * .15, 0));
GEO.cabin = () => { const o = [], n = 10, w = 1.7, h = 2.5, d = 1; for (const [z, ry] of [[d / 2, 0]]) for (let i = 0; i < n; i++) o.push(part(slab(w / n + .001, .06, w / n + .001, .06, h), i % 2 ? WHITE : PAL.red, -w / 2 + (i + .5) * w / n, 0, z)); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) o.push(part(slab(.06, d / 6 + .001, .06, d / 6 + .001, h), i % 2 ? WHITE : PAL.red, s * w / 2, 0, -d / 2 + (i + .5) * d / 6)); for (const s of [-1, 1]) o.push(part(slab(.2, .08, .2, .08, h), PAL.teal, s * (w / 2 - .1), 0, -d / 2)); o.push(part(slab(w, .08, w, .08, .22), PAL.teal, 0, h - .22, -d / 2), part(slab(w + .3, d + .34, w * .5, .16, .55), PAL.mustard, 0, h), part(slab(w + .36, d + .4, w + .36, d + .4, .08), PAL.red, 0, h - .02), part(slab(w, d, w, d, .05), '#7a4526'), part(new THREE.PlaneGeometry(w - .1, h).rotateY(Math.PI), '#4a1518', 0, h / 2, d / 2 - .04), ...[-1, 1].map(s => part(new THREE.PlaneGeometry(d - .06, h).rotateY(-s * H), '#33100f', s * (w / 2 - .04), h / 2)), part(slab(w - .2, .3, w - .2, .3, .07), '#7a4526', 0, .5, .3)); return o; };
GEO.cabindoor = () => { const w = 1.28, h = 2.2, n = 8, o = []; for (let i = 0; i < n; i++) o.push(part(slab(w / n + .001, .06, w / n + .001, .06, h), i % 2 ? WHITE : PAL.red, .02 + (i + .5) * w / n, .05)); o.push(part(cyl(.24, .24, .08, 24), PAL.mustard, w / 2, 1.62, -.01, H), part(cyl(.19, .19, .1, 24), INK, w / 2, 1.62, -.01, H), part(ball(.055, 10), PAL.mustard, w - .12, 1.05, -.07)); return o; };
// plaster and planks that fly off
GEO.brick = () => [part(plate([[-.2, -.12], [.12, -.2], [.22, .06], [.02, .2], [-.17, .1]], .07), '#e3cda0')];

// ---- things of the events
GEO.bumper = () => [lathe([[.72, 0], [.72, .1], [.5, .16], [.46, .5], [.8, .6], [.86, .74], [.78, .88], [.46, .98], [.2, 1.02], [0, 1.03]], (i, j) => i < 2 ? INK : i === 2 ? WHITE : i === 3 ? '#7a1420' : i === 4 ? PAL.mustard : i === 5 ? PAL.red : i === 6 ? (j % 4 < 2 ? PAL.red : WHITE) : i === 7 ? PAL.red : PAL.mustard, 32)];
GEO.bag = () => [part(sculpt([lump([0, .32, 0], [.42, .34, .4]), stroke([[0, .5, 0], [0, .72, 0]], [.24, .13]), stroke([[0, .72, 0], [.12, .92, 0]], [.1, .15]), stroke([[0, .72, 0], [-.13, .9, .02]], [.1, .13])], { cell: .045, melt: .1 }), '#c9924e'), part(new THREE.TorusGeometry(.14, .04, 6, 16), PAL.red, 0, .71, 0, H), ...[0, Math.PI].flatMap(a => [part(cyl(.2, .2, .05, 24), PAL.mustard, 0, 0, 0, H).translate(0, .33, -.4).rotateY(a), part(cyl(.1, .1, .06, 18), PAL.red, 0, 0, 0, H).translate(0, .33, -.4).rotateY(a)])];
GEO.target = () => [part(cyl(1, 1, .16, 36), PAL.mustard, 0, 0, 0, H), ...[[.86, PAL.red, .2], [.62, WHITE, .24], [.38, PAL.red, .28], [.16, PAL.mustard, .32]].map(([r, c, d]) => part(cyl(r, r, d, 32), c, 0, 0, 0, H)), part(new THREE.TorusGeometry(1, .05, 6, 40), INK)];
GEO.wing = () => [part(plate([[0, -.12], [.35, -.2], [.62, -.12], [.6, 0], [.92, .06], [.84, .2], [1.12, .34], [.98, .5], [.5, .42], [0, .16]], .06), WHITE), part(plate([[.05, -.02], [.62, .13], [.62, .17], [.05, .03]], .08), '#a08a74')];
GEO.bottle = () => [lathe([[0, 0], [.27, 0], [.29, .05], [.29, .5], [.24, .68], [.1, .86], [.095, 1.02], [.12, 1.03], [.12, 1.08], [.1, 1.1], [.13, 1.14], [.13, 1.24], [0, 1.27]], i => i < 5 ? '#2f7a4c' : i < 9 ? PAL.mustard : '#d9b27a', 24), lathe([[.296, .14], [.296, .44]], (i, j) => j > 5 && j < 19 ? WHITE : '#2f7a4c', 24), part(cyl(.1, .1, .02, 16), PAL.red, 0, .29, -.3, H)];

// ---- flat art
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
let port; /** the founder of the house: a poker chip with a moustache. His pupils are a separate mesh and follow you */
export const portrait = () => port ||= canvas(264, 320, (x, w, h) => {
  x.fillStyle = '#2f6f6a'; x.fillRect(0, 0, w, h); x.fillStyle = '#3d948c'; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(132, 150); x.arc(132, 150, 260, i * Math.PI / 6, i * Math.PI / 6 + Math.PI / 12); x.fill(); }
  x.lineWidth = 7; x.strokeStyle = '#211510'; x.lineJoin = x.lineCap = 'round'; const f = (c, p) => { x.fillStyle = c; x.beginPath(); p(); x.closePath(); x.fill(); x.stroke(); };
  f('#5a1f33', () => { x.moveTo(20, 330); x.quadraticCurveTo(30, 250, 132, 246); x.quadraticCurveTo(234, 250, 244, 330); }); f('#fff0d2', () => { x.moveTo(100, 246); x.lineTo(164, 246); x.lineTo(132, 316); }); f('#e2ad45', () => { x.moveTo(132, 258); x.lineTo(98, 242); x.lineTo(98, 276); x.lineTo(166, 242); x.lineTo(166, 276); });
  f('#c4412f', () => x.arc(132, 172, 82, 0, 7)); x.strokeStyle = '#fff0d2'; x.lineWidth = 15; for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(132, 172, 71, i * .785 + .2, i * .785 + .52); x.stroke(); } x.strokeStyle = '#211510'; x.lineWidth = 6; f('#fff0d2', () => x.arc(132, 172, 56, 0, 7));
  for (const s of [-1, 1]) f('#fffaf0', () => x.ellipse(132 + s * 30 / 1, 160, 21, 28, 0, 0, 7)); f('#c4412f', () => x.ellipse(132, 186, 12, 9, 0, 0, 7));
  f('#211510', () => { x.moveTo(132, 198); x.bezierCurveTo(112, 190, 82, 214, 62, 190); x.bezierCurveTo(66, 226, 112, 230, 132, 210); x.bezierCurveTo(152, 230, 198, 226, 202, 190); x.bezierCurveTo(182, 214, 152, 190, 132, 198); });
  f('#211510', () => { x.moveTo(62, 104); x.lineTo(202, 104); x.lineTo(202, 92); x.lineTo(176, 92); x.lineTo(182, 22); x.lineTo(82, 22); x.lineTo(88, 92); x.lineTo(62, 92); }); x.fillStyle = '#e2ad45'; x.fillRect(89, 74, 86, 15);
});
/** cracks in a wall: thin tapered strokes from one middle, ink with a pale chipped edge */
export function crackGeo() {
  const P = [], C = [], c = new THREE.Color(), tri = (a, b, d, col) => { c.set(col); for (const p of [a, b, d]) { P.push(p[0], p[1], p[2]); C.push(c.r, c.g, c.b); } };
  const line = (pts, w, col, ox, oy, z) => { for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l, ny = (x1 - x0) / l, a = w * (1 - i / (pts.length - 1)), b = w * (1 - (i + 1) / (pts.length - 1)), A = [x0 + nx * a + ox, y0 + ny * a + oy, z], B = [x0 - nx * a + ox, y0 - ny * a + oy, z], D = [x1 + nx * b + ox, y1 + ny * b + oy, z], E = [x1 - nx * b + ox, y1 - ny * b + oy, z]; tri(A, B, D, col); tri(B, E, D, col); } };
  const L = [[[0, 0], [.1, .22], [.02, .4], [.17, .6], [.12, .86]], [[0, 0], [-.2, .12], [-.27, .32], [-.46, .42]], [[0, 0], [.22, -.04], [.36, .1], [.55, .06]], [[0, 0], [-.07, -.24], [.05, -.42], [-.06, -.66], [.02, -.86]], [[0, 0], [-.24, -.1], [-.36, -.3], [-.55, -.34]], [[.1, .22], [.28, .32], [.34, .5]], [[-.07, -.24], [-.2, -.42], [-.19, -.62]], [[.05, -.42], [.26, -.5], [.36, -.7]]];
  L.forEach((l, i) => { const w = i < 5 ? .05 : .03; line(l, w * 1.25, '#f0d9a8', .026, -.026, 0); }); L.forEach((l, i) => line(l, i < 5 ? .05 : .03, '#1a0c0a', 0, 0, -.004)); // pale lip where the plaster chipped
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
/** outline of the hole: ragged for a broken wall, square for a niche. Bottom middle at 0,0 */
export const holeGeo = (w, h, y, rag) => { const S = new THREE.Shape(), n = 26; if (!rag) { S.moveTo(-w / 2, y); S.lineTo(w / 2, y); S.lineTo(w / 2, y + h); S.lineTo(-w / 2, y + h); } else { S.moveTo(-w * .46, y); S.lineTo(w * .46, y); for (let i = 0; i <= n; i++) { const a = -.05 + i / n * (Math.PI + .1), k = 1 + (i % 2 ? .07 : -.07) + Math.sin(i * 5.3) * .05, c = Math.cos(a), s = Math.sin(a); S.lineTo(Math.sign(c) * Math.abs(c) ** .55 * w / 2 * k, y + Math.max(.02, Math.sign(s) * Math.abs(s) ** .7 * h * .96 * k)); } } return new THREE.ShapeGeometry(S); };
/** a small room behind a flat hole, traced in the shader: striped back wall, checked floor, warm lamp */
export const nicheMat = () => new THREE.ShaderMaterial({ uniforms: { uB: { value: new THREE.Vector4(1.3, 2, 1.1, 0) }, uL: { value: 1 } }, side: THREE.DoubleSide,
  vertexShader: 'varying vec3 vP; varying vec3 vE; void main(){ vP=position; vE=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 vP; varying vec3 vE; uniform vec4 uB; uniform float uL;
  void main(){ vec3 d = normalize(vP - vE), o = vP; float w = uB.x*.62, h = uB.y*1.04; vec3 t = vec3(((d.x>0.?w:-w)-o.x)/(abs(d.x)<1e-4?1e-4:d.x), ((d.y>0.?h+uB.w:uB.w)-o.y)/(abs(d.y)<1e-4?1e-4:d.y), uB.z/max(d.z,1e-4)); float k = min(t.x,min(t.y,t.z)); vec3 p = o + d*k; vec3 c;
    if (k==t.z) { float s = step(.5,fract(p.x*3.2)); c = mix(vec3(.62,.05,.035),vec3(.78,.13,.06),s); if (p.y-uB.w<.42) c = vec3(.17,.05,.03); if (abs(p.y-uB.w-.45)<.035) c = vec3(.89,.47,.05); }
    else if (k==t.y) c = d.y<0. ? mix(vec3(.85,.62,.34),vec3(.09,.29,.27),mod(floor(p.x*3.)+floor(p.z*3.),2.)) : vec3(.10,.03,.02);
    else c = p.y-uB.w<.42 ? vec3(.10,.03,.02) : vec3(.36,.03,.03);
    float l = length(vec3(p.x*.8, p.y-uB.w-uB.y*.62, p.z-uB.z*.45)); c *= mix(.42,1.25,smoothstep(1.25,.95,l)*.5+smoothstep(.8,.55,l)*.5)*uL; gl_FragColor = vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` });
