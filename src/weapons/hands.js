// Rubber-hose gloves: three fat fingers and a thumb, three ink darts on the back, and a sleeve that says whose hand it is.
// Every hand is a bone (rh, lh), its elbow another (ra, la). The arm is one hose between them, so it stretches and bends on its own.
import * as THREE from 'three';
import { sculpt, stroke, lump, press } from '../sculpt.js';
import { xf, cap, ball, torus, lathe, hose, along, box } from './kit.js';

const Y = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1);
/** capsule from a to b */
export function limb(a, b, r, s = 6) { D.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = D.length(); const g = cap(r, l, s, 2); Q.setFromUnitVectors(Y, D.normalize()); return g.applyMatrix4(M.compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q, ONE)); }

const WEAR = { lucky: { sleeve: '#7d1830', trim: 'mustard', cuff: 'ivory' }, sharp: { sleeve: '#2c7552', trim: 'mustard', cuff: 'ivory' }, roller: { sleeve: '#c23a28', trim: 'ivory', cuff: 'mustard' }, bingo: { sleeve: '#e8809c', trim: 'ivory', cuff: 'teal' } };
/** the arm from the wrist to the elbow: a rolled glove edge, a slip of shirt, one plain sleeve. hand and arm are parts */
export function sleeve(K, hand, arm, from, to, r = 1) {
  const w = WEAR[K.wear] || WEAR.lucky; D.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]); const L = D.length() / r; Q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), D.normalize());
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...from), Q, new THREE.Vector3(r, r, r)), A = (g, f, o) => K.add(hand, along(g, 2, 0, L).applyMatrix4(m), f, { chain: [hand, arm], ...o });
  A(lathe([[.030, .058], [.0400, .054], [.0435, .046], [.0420, .037], [.0340, .031], [.0245, .020], [.0225, -.012]], 18, 1.4), 'glove');
  A(lathe([[.030, .078], [.0385, .074], [.0385, .050], [.030, .046]], 16), PAPER[w.cuff] || w.cuff, PAINT); A(lathe([[.070, L], [.056, .5 * L + .03], [.0485, .086], [.0485, .074], [.036, .068]], 18, 1.1), w.sleeve, PAINT);
  A(lathe([[.0480, .104], [.0515, .102], [.0515, .086], [.0480, .084]], 18), PAPER[w.trim] || w.trim, PAINT);
}
const NET = { cell: .0106 }; // how fine the gloves are
const PAINT = { paper: 1 }, PAPER = { mustard: '#f0ae34', ivory: '#fff0d2', teal: '#12938f', red: '#cf3322' };
const spots = (K, h, part, back, knuckle) => { K.spot('hand' + h, part, ...back); K.spot('ring' + h, part, ...knuckle); };
/** a finger: slim at the knuckle, plump at the tip. Neighbours get neighbouring ids */
const F3 = [.0148, .0150, .0156, .0166], F4 = [.0148, .0148, .0152, .0158, .0166], fing = (id, pts, r = pts.length > 4 ? F4 : F3, k = 1) => stroke(pts, (pts.length === r.length ? r : pts.map((_, i) => r[Math.min(r.length - 1, Math.round(i * (r.length - 1) / (pts.length - 1)))])).map(q => q * k), { id });

/** three stitch lines on the back of a glove, thick in the middle. lines: three lists of points lying on the glove */
export const stitch = (K, part, lines, T = g => g) => { for (const q of lines) K.add(part, T(hose(press(q), [.0010, .0034, .0010], 4, 3, 1)), 'gloveD'); };

/** Right hand round a pistol grip. Grip axis ~Y through the local origin. */
export function handRight(K, part, x, y, z, o = {}) {
  if (part === 'body') { part = 'rh'; K.part('rh', x, y, z); } K.part('ra', x + .085, y - .16, z + .27);
  const rx = o.rx ?? -.28, T = g => xf(xf(g, 0, 0, 0, rx), x, y, z), A = (g, f = 'glove', q) => K.add(part, T(g), f, q), R = (o.r ?? .029) + .004, P = (a, yy, rr = R) => [Math.cos(a) * rr, yy, -Math.sin(a) * rr];
  const s = [.018, -.020, .042], S = [lump([.018, -.010, .026], [.031, .038, .027], [0, .3, 0]), stroke([[.018, -.010, .030], s, [.024, -.032, .066]], [.027, .025, .023])];
  for (let i = 0; i < 2; i++) { const yy = -.012 - i * .0255; S.push(fing(i, [P(-.55, yy + .003, R + .003), P(.35, yy + .002, R + .003), P(1.2, yy, R + .002), P(2.1, yy - .001, R + .002), P(2.95, yy, R)])); }
  S.push(fing(3, [[.004, .022, .036], [-.024, .034, .022], [-.037, .034, -.008], [-.031, .032, -.036]], [.0165, .0160, .0160, .0172])); A(sculpt(S, NET)); stitch(K, part, [-1, 0, 1].map(i => [[.022 + i * .011, .016, .056], [.024 + i * .011, .002, .058], [.025 + i * .010, -.012, .058]]), T);
  K.part('trig', ...new THREE.Vector3(.034, .026, .004).applyAxisAngle(new THREE.Vector3(1, 0, 0), rx).add(new THREE.Vector3(x, y, z)).toArray(), part); K.add('trig', T(sculpt([stroke([[.030, .018, .014], [.038, .026, -.014], [.031, .027, -.044], [.012, .025, -.060]], [.0155, .0150, .0152, .0164])], NET)), 'glove');
  const v = new THREE.Vector3(...s).applyAxisAngle(new THREE.Vector3(1, 0, 0), rx); sleeve(K, part, 'ra', [x + v.x, y + v.y, z + v.z], [x + .085, y - .16, z + .27], o.k); spots(K, 'R', part, [x + .046, y - .004, z + .012], [x + .034, y - .014, z - .020]);
}

/** Left hand cupping a forend. Bore-parallel axis through (x,y,z); r = forend radius the fingers wrap. */
export function handLeft(K, part, x, y, z, o = {}) {
  const h = o.name || 'lh', el = o.elbow || [x - .13, y - .20, z + .26]; if (part === 'body') { part = h; K.part(h, x, y, z, o.on); } K.part(h + 'e', ...el);
  const R = (o.r ?? .03) + .012, sq = o.sq ?? 1, wr = o.wrap || 0, A = (g, f = 'glove', q) => K.add(part, xf(xf(g, 0, 0, 0, 0, o.ry ?? .12, o.rz ?? 0), x, y, z), f, q), P = (a, zz, rr = R) => [Math.cos(a) * rr, Math.sin(a) * rr * sq, zz];
  const w = [-.022, -R * sq - .012, .045], S = [lump([-.012, -R * sq - .008, .006], [.041, .026, .041], [0, 0, .2]), stroke([[-.014, -R * sq - .010, .012], w], [.026, .024])];
  for (let i = 0; i < 3; i++) { const zz = -.028 + i * .0255, e = .55 - Math.abs(i - 1) * .18; S.push(fing(i, [P(-2.2, zz * .75 + .003), P(-1.55, zz * .9, R + .003), P(-.75, zz, R + .003), P(e - .55 + wr * .6, zz, R + .002), P(e + wr, zz, R)])); }
  S.push(fing(3, [[-R * .55, -R * sq - .002, .034], [-R - .010, -R * sq * .35, .014], [-R - .010, .014, -.012], [-R + .001, .032, -.028]], [.0175, .0165, .0162, .0172])); A(sculpt(S, NET)); stitch(K, part, [-1, 0, 1].map(i => [[-.046, -R * sq - .010, .002 + i * .013], [-.034, -R * sq - .034, .003 + i * .014], [-.014, -R * sq - .044, .004 + i * .013]]), g => xf(xf(g, 0, 0, 0, 0, o.ry ?? .12, o.rz ?? 0), x, y, z));
  sleeve(K, part, h + 'e', [x + w[0], y + w[1], z + w[2]], el, o.k); spots(K, h === 'lh' ? 'L' : 'R', part, [x - R - .008, y, z - .004], [x + R, y - .006, z - .036]);
}
/** a glove in any pose. palm: [centre, radii, turn], wrist: points, fingers and thumb: points. One clean piece */
export const glove = (palm, wrist, fingers, thumb, k = 1) => sculpt([lump(...palm), stroke(wrist, wrist.map((_, i) => (.027 - i * .0015) * k)), ...fingers.map((f, i) => fing(i, f, undefined, k)), ...(thumb ? [fing(3, thumb, [.0170, .0162, .0162, .0172], k)] : [])], NET);
/** the same hand on the other side: mirrors everything a builder adds */
export const mirrored = K => ({ wear: K.wear, part: (n, x, y, z, u) => K.part(n, -x, y, z, u), spot: (n, p, x, y, z) => K.spot(n, p, -x, y, z), add: (p, g, f, o) => { g.scale(-1, 1, 1); if (g.index) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) { const t = x[i]; x[i] = x[i + 1]; x[i + 1] = t; } } else for (const k in g.attributes) { const A = g.attributes[k], n = A.itemSize; for (let i = 0; i < A.count; i += 3) for (let c = 0; c < n; c++) { const a = (i + 1) * n + c, b = (i + 2) * n + c, t = A.array[a]; A.array[a] = A.array[b]; A.array[b] = t; } } K.add(p, g, f, o); } });
