// Chunky croupier gloves with a wine dinner-jacket sleeve.
import * as THREE from 'three';
import { xf, cap, ball, torus, lathe } from './kit.js';

const Y = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1);
/** capsule from a to b */
export function limb(a, b, r, s = 6) { D.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = D.length(); const g = cap(r, l, s, 2); Q.setFromUnitVectors(Y, D.normalize()); return g.applyMatrix4(M.compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q, ONE)); }
function forearm(K, part, from, to) {
  D.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]); const L = D.length(); Q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), D.normalize());
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...from), Q, ONE);
  const A = (g, f, o) => K.add(part, g.applyMatrix4(m), f, o);
  A(lathe([[.030, .052], [.036, .046], [.036, .030], [.030, .024], [.026, 0]], 14), 'glove');           // glove cuff roll
  A(lathe([[.036, .066], [.039, .062], [.039, .044], [.030, .040]], 14), 'ivory');                      // shirt cuff
  A(lathe([[.056, L], [.045, .066], [.041, .058], [.034, .058]], 14), 'sleeve');                        // jacket
  A(xf(ball(.0065, 6, 4), .012, .038, .055), 'brass');
}
const stitch = (K, part, a, b) => K.add(part, limb(a, b, .0016, 4), 'gloveD');

/** Right hand round a pistol grip. Grip axis ~Y through the local origin. */
export function handRight(K, part, x, y, z, o = {}) {
  const T = (g) => xf(xf(g, 0, 0, 0, o.rx ?? -.28), x, y, z), A = (g, f = 'glove', q) => K.add(part, T(g), f, q);
  const R = o.r ?? .031;
  for (let i = 0; i < 3; i++) {
    const yy = .012 - i * .0245, r = .0138 - i * .0006, a0 = -.5, arc = 3.35;
    A(xf(torus(R, r, 6, 7, arc), 0, yy, 0, -Math.PI / 2, 0, 0).applyMatrix4(new THREE.Matrix4().makeRotationY(a0)));
    const e = a0 + arc; A(xf(ball(r * 1.03, 6, 4), Math.cos(e) * R, yy, -Math.sin(e) * R));
  }
  A(xf(ball(.036, 11, 7), .012, -.008, .022, 0, 0, 0, .95, 1.25, .8));              // palm + back of the hand
  A(xf(ball(.022, 10, 7), .004, .030, .026));                                      // web
  A(limb([-.022, .034, .018], [-.034, .036, -.022], .0135)); A(limb([-.034, .036, -.022], [-.031, .031, -.046], .0125)); // thumb
  A(limb([.034, .034, .0], [.030, .034, -.045], .0135)); A(limb([.030, .034, -.045], [.012, .032, -.060], .012));       // trigger finger
  for (let i = -1; i < 2; i++) { const p = [.044, -.002 + i * .017, .008 + i * .002], q = [.036, .002 + i * .017, .036]; K.add(part, T(limb(p, q, .0022, 4)), 'gloveD'); }
  const s = new THREE.Vector3(.018, -.018, .042).applyAxisAngle(new THREE.Vector3(1, 0, 0), o.rx ?? -.28);
  forearm(K, part, [x + s.x, y + s.y, z + s.z], [x + .085, y - .16, z + .27]);
  void stitch;
}

/** Left hand cupping a forend. Bore-parallel axis through (x,y,z); r = forend radius the fingers wrap. */
export function handLeft(K, part, x, y, z, o = {}) {
  const R = (o.r ?? .03) + .010, sq = o.sq ?? 1, A = (g, f = 'glove') => K.add(part, xf(xf(g, 0, 0, 0, 0, o.ry ?? .12, o.rz ?? 0), x, y, z), f);
  for (let i = 0; i < 4; i++) {
    const zz = -.036 + i * .0245, r = .0135 - (i === 3 ? .0015 : 0), a0 = -2.2, arc = 2.75 - Math.abs(i - 1.2) * .1;
    A(xf(torus(R, r, 6, 7, arc), 0, 0, zz, 0, 0, a0, 1, sq, 1));
    const e = a0 + arc; A(xf(ball(r * 1.04, 6, 4), Math.cos(e) * R, Math.sin(e) * R * sq, zz));
  }
  A(xf(ball(.04, 11, 7), -.012, -R * sq - .006, .012, 0, 0, .2, 1.05, .62, 1.25));  // palm
  A(limb([-R - .002, -R * sq * .55, .030], [-R - .010, .002, .006], .0145)); A(limb([-R - .010, .002, .006], [-R - .002, .018, -.026], .0128)); // thumb
  forearm(K, part, [x - .022, y - R * sq - .012, z + .045], o.elbow || [x - .13, y - .20, z + .26]);
}
