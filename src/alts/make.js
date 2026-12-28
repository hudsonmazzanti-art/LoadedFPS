// Shared by the alternative bosses: painted props in one draw call, and the wooden race horse
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sculpt, stroke, lump } from '../sculpt.js';
const V = v => v.map(n => n * .1), G = {}, col = new THREE.Color(), PI = Math.PI;
export const once = (k, f) => G[k] ||= f();
/** a smooth body, points in metres */
export const clay = (shapes, cell = .11, melt = .16) => { const g = sculpt(shapes.map(s => s.S ? { ...s, S: V(s.S) } : { ...s, c: V(s.c), r: V(s.r) }), { cell: cell * .1, melt: melt * .1, groove: .003, line: .001 }); g.deleteAttribute('uv'); g.scale(10, 10, 10); return g; };
export const S = (P, R, id) => stroke(P, R, { id, per: 3 }), L = lump;
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), ball = (r, a = 12, b = 8) => new THREE.SphereGeometry(r, a, b), cyl = (r0, r1, h, n = 18, open = false, a = 0, l = PI * 2) => new THREE.CylinderGeometry(r1, r0, h, n, 1, open, a, l);
const E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), K = new THREE.Vector3(), M = new THREE.Matrix4();
export const put = (g, p = [0, 0, 0], r = [0, 0, 0], s = 1) => { K.set(...(s.length ? s : [s, s, s])); return g.clone().applyMatrix4(M.compose(P.set(...p), Q.setFromEuler(E.set(...r)), K)); };
/** [[geometry, colour], ...] -> one geometry with the paint baked in */
export function paintUp(parts) {
  const out = parts.map(([g, c]) => { g = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); const n = g.attributes.position.count, a = new Float32Array(n * 3); col.set(c); for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; });
  return mergeGeometries(out);
}
let mat; export const paintMat = () => mat ||= new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#3a2a1c' });
export const prop = (key, parts) => new THREE.Mesh(once(key, () => paintUp(parts())), paintMat());

const INK = '#1d0f0c', GOLD = '#e2ad45', CREAM = '#fff6df';
// a pull-along horse on a red board. Everything but the coat and the blanket stays the same
const coat = () => once('coat', () => clay([S([[0, 1.36, -.72], [0, 1.34, 0], [0, 1.42, .55]], [.46, .42, .47]), S([[0, 1.55, .6], [0, 2.05, .98], [0, 2.42, 1.10]], [.38, .27, .27]), S([[0, 2.44, 1.08], [0, 2.26, 1.50], [0, 2.08, 1.74]], [.29, .22, .215]), ...[-1, 1].flatMap(s => [S([[s * .15, 2.62, 1.0], [s * .20, 2.92, .98]], [.11, .02]), S([[s * .25, 1.25, .62], [s * .27, .85, .86], [s * .27, .42, .72]], [.21, .14, .13]), S([[s * .25, 1.25, -.72], [s * .27, .85, -.62], [s * .27, .42, -.92]], [.23, .14, .13])])], .125, .15));
export const horseParts = (body, cloth, mane = '#43200f', board = '#c4301f') => [[coat(), body],
  [put(cyl(.50, .50, .74, 16, false, 0, PI), [0, 1.36, -.06], [PI / 2, 0, 0]), cloth], [put(cyl(.53, .53, .09, 16, false, 0, PI), [0, 1.36, .33], [PI / 2, 0, 0]), GOLD], [put(cyl(.53, .53, .09, 16, false, 0, PI), [0, 1.36, -.45], [PI / 2, 0, 0]), GOLD], [put(box(.5, .18, .62), [0, 1.88, -.06]), '#7a3b1c'],
  ...[[2.72, 1.02, .19], [2.52, .80, .2], [2.26, .62, .2], [2.0, .42, .18]].map(([y, z, r]) => [put(ball(r, 9, 6), [0, y, z], [0, 0, 0], [.55, 1, 1]), mane]), [put(ball(.2, 9, 7), [0, 1.40, -1.28], [.5, 0, 0], [.7, 2.2, .8]), mane],
  ...[-1, 1].flatMap(s => [[put(ball(.125, 10, 8), [s * .20, 2.48, 1.24], [0, 0, 0], [.6, 1.25, 1]), '#ffffff'], [put(ball(.07, 8, 6), [s * .265, 2.46, 1.29], [0, 0, 0], [.5, 1.2, 1]), INK], [put(ball(.05, 6, 5), [s * .13, 2.12, 1.90]), INK], ...[.66, -.86].map(z => [put(cyl(.27, .27, .13, 16), [s * .56, .27, z], [0, 0, PI / 2]), GOLD]), ...[.72, -.92].map(z => [put(cyl(.17, .15, .2, 10), [s * .27, .45, z]), INK])]),
  [put(box(.98, .15, 2.5), [0, .33, -.08]), board], [put(cyl(.04, .04, 1.3, 8), [0, .27, .66], [0, 0, PI / 2]), INK], [put(cyl(.04, .04, 1.3, 8), [0, .27, -.86], [0, 0, PI / 2]), INK]];
export const horse = (body, cloth, ...o) => prop('horse' + body + cloth + o, () => horseParts(body, cloth, ...o));
