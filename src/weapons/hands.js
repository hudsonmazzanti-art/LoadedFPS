// Rubber-hose gloves: three fat fingers and a thumb, three ink darts on the back, and a sleeve that says whose hand it is.
// Every hand is a bone (rh, lh), its elbow another (ra, la). The arm is one hose between them, so it stretches and bends on its own.
import * as THREE from 'three';
import { xf, cap, ball, torus, lathe, hose, along, box } from './kit.js';

const Y = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1);
/** capsule from a to b */
export function limb(a, b, r, s = 6) { D.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = D.length(); const g = cap(r, l, s, 2); Q.setFromUnitVectors(Y, D.normalize()); return g.applyMatrix4(M.compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q, ONE)); }

const WEAR = {
  lucky: { sleeve: '#7d1830', trim: 'mustard', cuff: 'ivory', extra(A, L) { for (let i = 0; i < 3; i++) A(xf(ball(.0062, 8, 5), 0, .047 + i * .004, .082 + i * .020), 'engrave'); A(xf(box(.013, .013, .013, .003), .030, .024, .053, .3, .5, .2), 'red'); } }, // dinner jacket, a die for a cuff link
  sharp: { sleeve: '#2c7552', trim: 'mustard', cuff: 'ivory', extra(A) { A(lathe([[.0475, .118], [.0525, .115], [.0525, .101], [.0465, .098]], 14), 'red'); A(xf(ball(.0075, 8, 5), 0, .0525, .108), 'engrave'); } },          // dealer green, sleeve garter
  roller: { sleeve: '#c23a28', trim: 'mustard', cuff: 'mustard', extra(A) { A(xf(torus(.0400, .0062, 7, 18), 0, 0, .030), 'engrave'); A(xf(ball(.0095, 9, 6), 0, .043, .030), 'ivory'); } },                                       // red coat, a bracelet like a door knocker
  bingo: { sleeve: '#e8809c', trim: 'ivory', cuff: 'teal', extra(A) { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; A(xf(ball(.0066, 7, 5), Math.cos(a) * .0375, Math.sin(a) * .0375, .030), 'pearl'); } for (const z of [.082, .098, .114]) A(xf(torus(.0475 + (z - .08) * .1, .0042, 5, 16), 0, 0, z), 'pink'); } }, // knitted cardigan and pearls
};
/** the arm from the wrist to the elbow. hand and arm are parts */
export function sleeve(K, hand, arm, from, to, r = 1) {
  const w = WEAR[K.wear] || WEAR.lucky; D.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]); const L = D.length() / r; Q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), D.normalize());
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...from), Q, new THREE.Vector3(r, r, r)), A = (g, f, o) => K.add(hand, along(g, 2, 0, L).applyMatrix4(m), f, { chain: [hand, arm], ...o });
  A(lathe([[.030, .052], [.0375, .046], [.039, .038], [.0365, .030], [.028, .024], [.025, -.012]], 12, 1.2), 'glove');
  A(lathe([[.034, .072], [.040, .067], [.0405, .049], [.030, .043]], 12), w.cuff); A(lathe([[.062, L], [.052, .5 * L + .03], [.046, .076], [.043, .062], [.034, .060]], 13, 1.1), w.sleeve, { gloss: .3 });
  A(lathe([[.0475, .084], [.0495, .081], [.0480, .071], [.0455, .068]], 12), w.trim); w.extra(A, L);
}
/** three darts sewn into the back of the glove */
const darts = (A, P, r = .0026) => { for (const q of P) A(hose(q, [r * .5, r, r * .5], 5, 2, 1), 'gloveD'); };
const spots = (K, h, part, back, knuckle) => { K.spot('hand' + h, part, ...back); K.spot('ring' + h, part, ...knuckle); };

/** Right hand round a pistol grip. Grip axis ~Y through the local origin. */
export function handRight(K, part, x, y, z, o = {}) {
  if (part === 'body') { part = 'rh'; K.part('rh', x, y, z); } K.part('ra', x + .085, y - .16, z + .27);
  const rx = o.rx ?? -.28, T = g => xf(xf(g, 0, 0, 0, rx), x, y, z), A = (g, f = 'glove', q) => K.add(part, T(g), f, q), R = (o.r ?? .029) + .004, P = (a, yy, rr = R) => [Math.cos(a) * rr, yy, -Math.sin(a) * rr];
  for (let i = 0; i < 2; i++) { const yy = -.014 - i * .030; A(hose([P(-.55, yy + .003, R + .004), P(.35, yy + .002, R + .003), P(1.2, yy), P(2.1, yy - .001), P(2.95, yy, R - .003)], [.0165, .0178, .0172, .0165, .0150], 7, 2)); }
  A(xf(ball(.036, 13, 9), .016, -.016, .024, 0, .3, 0, .92, 1.28, .86)); A(xf(ball(.024, 11, 7), .004, .024, .030));                                       // palm, web
  A(hose([[.004, .026, .034], [-.024, .036, .020], [-.036, .034, -.008], [-.030, .032, -.034]], [.0165, .0170, .0160, .0138], 7, 2));                     // thumb
  K.part('trig', ...new THREE.Vector3(.034, .026, .004).applyAxisAngle(new THREE.Vector3(1, 0, 0), rx).add(new THREE.Vector3(x, y, z)).toArray(), part); K.add('trig', T(hose([[.030, .020, .012], [.037, .026, -.016], [.030, .027, -.044], [.010, .024, -.058]], [.0160, .0168, .0155, .0135], 7, 2)), 'glove');
  darts(A, [-1, 0, 1].map(i => [[.016 + i * .0125, .023, .0435], [.016 + i * .0145, .008, .0540], [.016 + i * .0135, -.008, .0555]]));
  const s = new THREE.Vector3(.018, -.020, .042).applyAxisAngle(new THREE.Vector3(1, 0, 0), rx); sleeve(K, part, 'ra', [x + s.x, y + s.y, z + s.z], [x + .085, y - .16, z + .27], o.k); spots(K, 'R', part, [x + .046, y - .004, z + .012], [x + .030, y - .014, z - .022]);
}

/** Left hand cupping a forend. Bore-parallel axis through (x,y,z); r = forend radius the fingers wrap. */
export function handLeft(K, part, x, y, z, o = {}) {
  const h = o.name || 'lh', el = o.elbow || [x - .13, y - .20, z + .26]; if (part === 'body') { part = h; K.part(h, x, y, z, o.on); } K.part(h + 'e', ...el);
  const R = (o.r ?? .03) + .012, sq = o.sq ?? 1, A = (g, f = 'glove', q) => K.add(part, xf(xf(g, 0, 0, 0, 0, o.ry ?? .12, o.rz ?? 0), x, y, z), f, q), P = (a, zz, rr = R) => [Math.cos(a) * rr, Math.sin(a) * rr * sq, zz];
  for (let i = 0; i < 3; i++) { const zz = -.036 + i * .031, e = .55 - Math.abs(i - 1) * .18; A(hose([P(-2.3, zz * .7 + .004), P(-1.55, zz * .9, R + .004), P(-.75, zz, R + .004), P(e - .55, zz, R + .001), P(e, zz, R - .002)], [.0165, .0180, .0176, .0166, .0148], 7, 2)); }
  A(xf(ball(.040, 13, 9), -.012, -R * sq - .008, .008, 0, 0, .2, 1.08, .66, 1.28));
  A(hose([[-R * .55, -R * sq - .002, .034], [-R - .010, -R * sq * .35, .014], [-R - .009, .016, -.012], [-R + .002, .032, -.026]], [.0175, .0180, .0168, .0145], 7, 2));
  darts(A, [-1, 0, 1].map(i => [[-.030, -R * sq - .024, -.004 + i * .017], [-.012, -R * sq - .0355, -.002 + i * .019], [.010, -R * sq - .034, .0 + i * .018]]));
  sleeve(K, part, h + 'e', [x - .022, y - R * sq - .012, z + .045], el, o.k); spots(K, h === 'lh' ? 'L' : 'R', part, [x - R - .008, y, z - .004], [x + R, y - .006, z - .036]);
}
/** the same hand on the other side: mirrors everything a builder adds */
export const mirrored = K => ({ wear: K.wear, part: (n, x, y, z, u) => K.part(n, -x, y, z, u), spot: (n, p, x, y, z) => K.spot(n, p, -x, y, z), add: (p, g, f, o) => { g = g.index ? g.toNonIndexed() : g; g.scale(-1, 1, 1); for (const k in g.attributes) { const A = g.attributes[k], n = A.itemSize; for (let i = 0; i < A.count; i += 3) for (let c = 0; c < n; c++) { const a = (i + 1) * n + c, b = (i + 2) * n + c, t = A.array[a]; A.array[a] = A.array[b]; A.array[b] = t; } } K.add(p, g, f, o); } });
