// Enemy kit: every character is ONE rigidly/smoothly skinned mesh (one draw call) built from painted primitives.
// Templates (geometry, bone layout) are shared; bones, skeleton and material are per instance.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { PI, sin, cos, abs, min, max, exp, hypot, acos, atan2 } = Math;
export const TAU = PI * 2;
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const ramp = (x, a, b) => smooth((x - a) / (b - a));
export const outBack = (x, k = 1.7) => { x = clamp(x) - 1; return 1 + (k + 1) * x * x * x + k * x * x; };
export const outCubic = (x) => { x = 1 - clamp(x); return 1 - x * x * x; };
export const inCubic = (x) => { x = clamp(x); return x * x * x; };
// anticipation -> hit -> hold -> recover envelope for attacks. 0..1..0
export const strike = (p, hit = 0.25, hold = 0.55) => (p < hit ? inCubic(p / hit) : p < hold ? 1 : 1 - smooth((p - hold) / (1 - hold)));
export const bounceOut = (x) => {
  x = clamp(x);
  if (x < 0.55) { x /= 0.55; return x * x; }
  if (x < 0.83) { x = (x - 0.69) / 0.14; return 1 - 0.16 * (1 - x * x); }
  x = (x - 0.915) / 0.085; return 1 - 0.04 * (1 - x * x);
};

// tessellation multiplier, set per character so budgets hold without retuning every call
let DET = 1; export const setDetail = (f) => { DET = f; };
const sg = (n, lo = 5) => (n <= lo || n >= 40 ? n : max(lo, Math.round(n * DET)));

// ------------------------------------------------------------------ primitives (all indexed, position + normal)
function geo(pos, nor, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}
const strip = (g) => { g.deleteAttribute('uv'); return g; };

// Bevelled box: 44 tris. Flat faces keep face normals so the bevel shades like a round edge. taper scales the top (x,z).
export function bbox(w, h, d, b = 0.04, taper = 1, taperZ = taper) {
  const H = [w / 2, h / 2, d / 2]; b = min(b, H[0] * 0.98, H[1] * 0.98, H[2] * 0.98);
  const pos = [], nor = [], idx = [], id = {};
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
    const u = (a + 1) % 3, v = (a + 2) % 3;
    for (const su of [-1, 1]) for (const sv of [-1, 1]) {
      const p = [0, 0, 0], n = [0, 0, 0];
      p[a] = s * H[a]; p[u] = su * (H[u] - b); p[v] = sv * (H[v] - b); n[a] = s;
      const c = [0, 0, 0]; c[a] = s; c[u] = su; c[v] = sv;
      id[a + ':' + c.join()] = pos.length / 3;
      pos.push(...p); nor.push(...n);
    }
  }
  const V = (a, x, y, z) => id[a + ':' + [x, y, z].join()];
  const tri = (a, b2, c, out) => {
    const P = (i) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    const n = P(b2).sub(P(a)).cross(P(c).sub(P(a)));
    if (n.dot(out) >= 0) idx.push(a, b2, c); else idx.push(a, c, b2);
  };
  const O = new THREE.Vector3();
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
    const u = (a + 1) % 3, v = (a + 2) % 3, q = [];
    for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const c = [0, 0, 0]; c[a] = s; c[u] = su; c[v] = sv; q.push(V(a, ...c)); }
    O.set(0, 0, 0).setComponent(a, s); tri(q[0], q[1], q[2], O); tri(q[0], q[2], q[3], O);
  }
  for (let e = 0; e < 3; e++) { // edges along axis e
    const u = (e + 1) % 3, v = (e + 2) % 3;
    for (const su of [-1, 1]) for (const sv of [-1, 1]) {
      const c0 = [0, 0, 0], c1 = [0, 0, 0]; c0[e] = -1; c1[e] = 1; c0[u] = c1[u] = su; c0[v] = c1[v] = sv;
      const A = V(u, ...c0), B = V(u, ...c1), C = V(v, ...c1), D = V(v, ...c0);
      O.set(0, 0, 0).setComponent(u, su).setComponent(v, sv); tri(A, B, C, O); tri(A, C, D, O);
    }
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(V(0, x, y, z), V(1, x, y, z), V(2, x, y, z), O.set(x, y, z));
  if (taper !== 1 || taperZ !== 1) for (let i = 0; i < pos.length; i += 3) { const k = pos[i + 1] / h + 0.5; pos[i] *= lerp(1, taper, k); pos[i + 2] *= lerp(1, taperZ, k); }
  return geo(pos, nor, idx);
}
export const ball = (r = 1, w = 12, h = 8) => strip(new THREE.SphereGeometry(r, sg(w), sg(h, 4)));
// upper cap of a sphere, theta in radians from the pole (+Y)
export const cap = (r, theta, w = 14, h = 5) => strip(new THREE.SphereGeometry(r, sg(w), sg(h, 3), 0, TAU, 0, theta));
// Superellipsoid: e=1 sphere, e<1 boxier.
export function blob(rx, ry, rz, e = 0.6, w = 16, h = 10) {
  const g = strip(new THREE.SphereGeometry(1, sg(w, 6), sg(h, 4))), p = g.attributes.position;
  const f = (x) => Math.sign(x) * Math.pow(abs(x), e);
  for (let i = 0; i < p.count; i++) p.setXYZ(i, f(p.getX(i)) * rx, f(p.getY(i)) * ry, f(p.getZ(i)) * rz);
  return smoothNormals(g);
}
// point on that surface: az = angle from +Z toward +X, el = elevation
export const onBlob = (c, rx, ry, rz, e, az, el, k = 1) => { const f = (x) => Math.sign(x) * Math.pow(abs(x), e); return [c[0] + f(sin(az) * cos(el)) * rx * k, c[1] + f(sin(el)) * ry * k, c[2] + f(cos(az) * cos(el)) * rz * k]; };
// recompute normals but weld seams
export function smoothNormals(g) {
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, m = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`;
    let a = m.get(k); if (!a) m.set(k, a = [0, 0, 0, []]);
    a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); a[3].push(i);
  }
  for (const a of m.values()) { const l = hypot(a[0], a[1], a[2]) || 1; for (const i of a[3]) n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); }
  return g;
}
// Lathe around Y. pts [[r,y],...] bottom to top. A third element 1 marks a hard edge.
export function lathe(pts, seg = 16, sx = 1, sz = 1) {
  seg = sg(seg, 7); const v = [];
  for (const [r, y, hard] of pts) { v.push(new THREE.Vector2(max(r, 0.0001), y)); if (hard) v.push(new THREE.Vector2(max(r, 0.0001), y)); }
  const g = strip(new THREE.LatheGeometry(v, seg));
  // LatheGeometry handles duplicated points badly: compute our own normals from segments
  const rows = v.length, p = g.attributes.position, n = g.attributes.normal, nr = [];
  for (let j = 0; j < rows; j++) {
    let nx = 0, ny = 0;
    for (const k of [j - 1, j]) {
      if (k < 0 || k >= rows - 1) continue;
      const dx = v[k + 1].x - v[k].x, dy = v[k + 1].y - v[k].y, l = hypot(dx, dy);
      if (l < 1e-6) continue; nx += dy / l; ny -= dx / l;
    }
    const l = hypot(nx, ny) || 1; nr.push([nx / l, ny / l]);
  }
  for (let i = 0; i <= seg; i++) for (let j = 0; j < rows; j++) {
    const a = i * rows + j, t = i / seg * TAU;
    n.setXYZ(a, nr[j][0] * sin(t) / sx, nr[j][1], nr[j][0] * cos(t) / sz);
    p.setX(a, p.getX(a) * sx); p.setZ(a, p.getZ(a) * sz);
  }
  n.needsUpdate = true;
  for (let i = 0; i < n.count; i++) { const l = hypot(n.getX(i), n.getY(i), n.getZ(i)) || 1; n.setXYZ(i, n.getX(i) / l, n.getY(i) / l, n.getZ(i) / l); }
  // drop degenerate triangles (hard edges, poles)
  const ix = [], id = g.index.array, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (let i = 0; i < id.length; i += 3) {
    A.fromBufferAttribute(p, id[i]); B.fromBufferAttribute(p, id[i + 1]); C.fromBufferAttribute(p, id[i + 2]);
    if (B.sub(A).cross(C.sub(A)).length() > 1e-7) ix.push(id[i], id[i + 1], id[i + 2]);
  }
  g.setIndex(ix);
  return g;
}
export const cyl = (r0, r1, h, seg = 12, bev = 0.02) => lathe([[0, -h / 2], [r0 - bev, -h / 2, 0], [r0, -h / 2 + bev], [r1, h / 2 - bev], [r1 - bev, h / 2], [0, h / 2]], seg);
export const torus = (R, r, a = 6, b = 20, arc = TAU) => strip(new THREE.TorusGeometry(R, r, sg(a, 4), sg(b, 8), arc));
// Tube through points with radii. capEnds: true both, 'tip' far end only, false open. Attribute tt = param along the tube (0..n-1), used for skinning, dropped on add()
export function tube(pts, radii, seg = 8, capEnds = true) {
  seg = sg(seg, 6); const pos = [], nor = [], idx = [], ts = [], V = (a) => new THREE.Vector3(...a);
  const P = pts.map(V), rings = [];
  const tan = (i) => P[min(i + 1, P.length - 1)].clone().sub(P[max(i - 1, 0)]).normalize();
  const t0 = tan(0), t1 = tan(P.length - 1);
  if (capEnds === true) { const r = radii[0]; rings.push([P[0].clone().addScaledVector(t0, -r * 0.8), 0, t0, -1, 0]); if (seg > 6) rings.push([P[0].clone().addScaledVector(t0, -r * 0.5), r * 0.75, t0, -0.6, 0]); }
  for (let i = 0; i < P.length; i++) rings.push([P[i], radii[i], tan(i), 0, i]);
  if (capEnds) { const n = P.length - 1, r = radii[n]; if (seg > 6) rings.push([P[n].clone().addScaledVector(t1, r * 0.5), r * 0.75, t1, 0.6, n]); rings.push([P[n].clone().addScaledVector(t1, r * 0.8), 0, t1, 1, n]); }
  let U = abs(t0.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  for (const [c, r, t, a, ti] of rings) {
    U = U.clone().addScaledVector(t, -U.dot(t)).normalize(); const W = t.clone().cross(U), k = Math.sqrt(1 - a * a);
    for (let j = 0; j <= seg; j++) {
      const th = j / seg * TAU, n = U.clone().multiplyScalar(cos(th)).addScaledVector(W, sin(th));
      pos.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); ts.push(ti);
      nor.push(n.x * k + t.x * a, n.y * k + t.y * a, n.z * k + t.z * a);
    }
  }
  const w = seg + 1;
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * w + j; if (rings[i][3] !== -1) idx.push(a, a + 1, a + w); if (rings[i + 1][3] !== 1) idx.push(a + 1, a + w + 1, a + w); }
  const g = geo(pos, nor, idx); g.setAttribute('tt', new THREE.Float32BufferAttribute(ts, 1)); return g;
}
// Extruded 2D outline (array of [x,y] or THREE.Shape), faces +Z, centred on z.
export function plate(outline, d = 0.02, bev = 0, curve = 3) {
  const s = !Array.isArray(outline) ? outline : new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 1, curveSegments: curve });
  g.translate(0, 0, -d / 2); return strip(g);
}
export function rrect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
export const disc = (r, seg = 16) => strip(new THREE.CircleGeometry(r, seg));
export function suit(kind, s = 1) {
  const S = new THREE.Shape();
  if (kind === 'heart' || kind === 'spade') {
    const f = kind === 'spade' ? -1 : 1;
    S.moveTo(0, -0.5 * s * f); S.bezierCurveTo(-0.25 * s, -0.2 * s * f, -0.5 * s, 0, -0.5 * s, 0.2 * s * f);
    S.bezierCurveTo(-0.5 * s, 0.5 * s * f, -0.1 * s, 0.55 * s * f, 0, 0.25 * s * f); S.bezierCurveTo(0.1 * s, 0.55 * s * f, 0.5 * s, 0.5 * s * f, 0.5 * s, 0.2 * s * f);
    S.bezierCurveTo(0.5 * s, 0, 0.25 * s, -0.2 * s * f, 0, -0.5 * s * f);
  } else { S.moveTo(0, -0.55 * s); S.lineTo(0.38 * s, 0); S.lineTo(0, 0.55 * s); S.lineTo(-0.38 * s, 0); S.lineTo(0, -0.55 * s); }
  return S;
}
export const SEVEN = [[-0.5, 0.5], [-0.5, 0.18], [0.08, 0.18], [-0.26, -0.5], [0.12, -0.5], [0.5, 0.24], [0.5, 0.5]];
export const scalePts = (pts, sx, sy = sx) => pts.map(([x, y]) => [x * sx, y * sy]);

// ------------------------------------------------------------------ builder
const _c = new THREE.Color(), _c2 = new THREE.Color();
const _m = new THREE.Matrix4(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export class Builder {
  constructor() { this.bones = []; this.index = {}; this.parts = []; this.bone('base', null, [0, 0, 0]); }
  // pos is in MODEL space (bind pose has no rotations, so everything is authored in place)
  bone(name, parent, pos) { this.index[name] = this.bones.length; this.bones.push({ name, parent: parent == null ? -1 : this.index[parent], pos }); return name; }
  at(name) { return this.bones[this.index[name]].pos; }
  // o: c main (top) colour, c2 bottom colour (default: darker, warmer), p/r/s transform, local: p relative to the bone,
  //    glow 0..1 unlit, gloss 0..1 lacquer/metal, dyn 1 = glow driven by charge, 2..3 = bulb chase phase, fc(x,y,z,nx,ny,nz)->hex per face, axis gradient axis
  add(g, bone, o = {}) {
    const bi = this.index[bone]; if (bi === undefined) throw new Error('no bone ' + bone);
    if (o.cull) g = cull(g, o.cull, o.s);
    if (o.fc) g = g.index ? g.toNonIndexed() : g;
    else if (!g.index) g = g.clone(); else g = g.clone();
    const t = g.attributes.tt && g.attributes.tt.array; if (t) g.deleteAttribute('tt');
    const pos = g.attributes.position, n = pos.count, col = new Float32Array(n * 3), fx = new Float32Array(n * 3), si = new Uint8Array(n * 4), sw = new Float32Array(n * 4);
    g.computeBoundingBox(); const bb = g.boundingBox, ax = o.axis || 'y', lo = bb.min[ax], sz = max(bb.max[ax] - lo, 1e-5);
    _c.set(o.c || '#fff'); if (o.c2) _c2.set(o.c2); else _c2.copy(_c).multiply({ r: 0.62, g: 0.5, b: 0.52 });
    if (o.flat) _c2.copy(_c);
    const nrm = g.attributes.normal;
    for (let i = 0; i < n; i++) {
      let k = smooth((pos['get' + ax.toUpperCase()](i) - lo) / sz);
      let r = lerp(_c2.r, _c.r, k), gg = lerp(_c2.g, _c.g, k), b = lerp(_c2.b, _c.b, k);
      if (o.fc) {
        const f = i - i % 3, x = (pos.getX(f) + pos.getX(f + 1) + pos.getX(f + 2)) / 3, y = (pos.getY(f) + pos.getY(f + 1) + pos.getY(f + 2)) / 3, z = (pos.getZ(f) + pos.getZ(f + 1) + pos.getZ(f + 2)) / 3;
        const h = o.fc(x, y, z, nrm.getX(f), nrm.getY(f), nrm.getZ(f), t ? min(t[f], t[f + 1], t[f + 2]) : 0);
        if (h) { const q = lerp(o.flat ? 1 : 0.66, 1, k), C = colorCache(h); r = C.r * q; gg = C.g * q; b = C.b * q; }
      }
      const vs = o.vs ? o.vs(pos.getX(i), pos.getY(i), pos.getZ(i)) : 1;
      col[i * 3] = clamp(r * vs); col[i * 3 + 1] = clamp(gg * vs); col[i * 3 + 2] = clamp(b * vs);
      fx[i * 3] = o.glow || 0; fx[i * 3 + 1] = o.gloss || 0; fx[i * 3 + 2] = o.dyn || 0;
      si[i * 4] = bi; sw[i * 4] = 1;
      if (o.w && t) { // tube skinning: o.w(t) -> [boneA, boneB, weightB]
        const [a, bb2, w] = o.w(t[i]); si[i * 4] = this.index[a]; si[i * 4 + 1] = this.index[bb2]; sw[i * 4] = 1 - w; sw[i * 4 + 1] = w;
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aFx', new THREE.BufferAttribute(fx, 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    const s = o.s ?? 1, r = o.r || [0, 0, 0], p = o.p || [0, 0, 0], bp = o.local ? this.at(bone) : [0, 0, 0];
    _s.set(...(Array.isArray(s) ? s : [s, s, s]));
    _m.compose(_p.set(p[0] + bp[0], p[1] + bp[1], p[2] + bp[2]), _q.setFromEuler(_e.set(r[0], r[1], r[2], o.order || 'XYZ')), _s);
    g.applyMatrix4(_m);
    if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
    if (_m.determinant() < 0) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const q = a[i]; a[i] = a[i + 1]; a[i + 1] = q; } }
    g.userData.bone = o.w ? -1 : bi; this.parts.push(g); return this;
  }
  // same part mirrored on both sides: bone names get L (+X, character's left) / R suffix when they contain '$'
  pair(g, bone, o) {
    for (const sd of [1, -1]) {
      const q = { ...o, p: [(o.p || [0, 0, 0])[0] * sd, (o.p || [0, 0, 0])[1], (o.p || [0, 0, 0])[2]], r: o.r ? [o.r[0], o.r[1] * sd, o.r[2] * sd] : undefined };
      if (o.w) q.w = (t) => { const a = o.w(t); return [a[0].replace('$', sd > 0 ? 'L' : 'R'), a[1].replace('$', sd > 0 ? 'L' : 'R'), a[2]]; };
      if (o.mirror && sd < 0) { const s = o.s ?? 1; q.s = Array.isArray(s) ? [-s[0], s[1], s[2]] : [-s, s, s]; }
      this.add(g, bone.replace('$', sd > 0 ? 'L' : 'R'), q);
    }
    return this;
  }
  // straight-down limb with a smooth joint. root at a, joint at b, end at c (model space), $-paired if both is set
  limb(up, lo, a, b, c, r, o) {
    const pts = [], rad = [], N = 7, J = 3, mix = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)];
    for (let i = 0; i < N; i++) { const t = i <= J ? i / J : (i - J) / (N - 1 - J); pts.push(i <= J ? mix(a, b, t) : mix(b, c, t)); rad.push(i <= J ? lerp(r[0], r[1], t) : lerp(r[1], r[2], t)); }
    const w = (t) => [up, lo, smooth((t - (J - 1.1)) / 2.2)];
    this.add(tube(pts, rad, o.seg || 8, o.caps || false), up, { ...o, w }); return this;
  }
  build() {
    const geometry = mergeGeometries(dropBuried(this.parts), false);
    const c = geometry.attributes.color.array, u = new Uint16Array(c.length); for (let i = 0; i < c.length; i++) u[i] = Math.round(c[i] * 65535);
    geometry.setAttribute('color', new THREE.BufferAttribute(u, 3, true));
    const w = geometry.attributes.skinWeight.array, wu = new Uint16Array(w.length); for (let i = 0; i < w.length; i++) wu[i] = Math.round(w[i] * 65535);
    geometry.setAttribute('skinWeight', new THREE.BufferAttribute(wu, 4, true));
    geometry.computeBoundingBox(); geometry.computeBoundingSphere();
    this.parts = null;
    const inv = this.bones.map((b) => new THREE.Matrix4().makeTranslation(-b.pos[0], -b.pos[1], -b.pos[2]));
    return { geometry, bones: this.bones, index: this.index, inv, tris: geometry.index.count / 3 };
  }
}
// drop triangles that face into whatever the part sits on. dir [x,y,z,threshold] in the part's own space
function cull(g, [x, y, z, th], sc) {
  g = g.clone(); if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
  const a = g.index.array, p = g.attributes.position, out = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), S = Array.isArray(sc) ? sc : [1, 1, 1], q = new THREE.Vector3(abs(S[0]), abs(S[1]), abs(S[2]));
  for (let i = 0; i < a.length; i += 3) { A.fromBufferAttribute(p, a[i]).multiply(q); B.fromBufferAttribute(p, a[i + 1]).multiply(q).sub(A); C.fromBufferAttribute(p, a[i + 2]).multiply(q).sub(A); B.cross(C).normalize(); if (B.x * x + B.y * y + B.z * z > th) out.push(a[i], a[i + 1], a[i + 2]); }
  const h = new THREE.BufferGeometry(); // compact unused vertices
  const map = new Map(), src = []; const ix = out.map((v) => { if (!map.has(v)) { map.set(v, src.length); src.push(v); } return map.get(v); });
  for (const n in g.attributes) { const at = g.attributes[n], k = at.itemSize, arr = new at.array.constructor(src.length * k); src.forEach((v, i) => { for (let j = 0; j < k; j++) arr[i * k + j] = at.array[v * k + j]; }); h.setAttribute(n, new THREE.BufferAttribute(arr, k)); }
  h.setIndex(ix); return h;
}
export const FRONT = [0, 0, 1, 0.05], SHELL = [0, 0, 1, -0.5]; // face-only decal, everything but the back
// remove triangles that sit completely inside another convex part on the same bone (knuckles in fists, tooth roots, ball undersides)
function dropBuried(parts) {
  const hulls = parts.map((g) => {
    if (g.userData.bone < 0) return null;
    const p = g.attributes.position, ix = g.index.array, n = ix.length / 3; if (n < 12) return null;
    const pl = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(); g.computeBoundingBox(); const eps = g.boundingBox.getSize(C).length() * 0.006;
    for (let i = 0; i < ix.length; i += 3) { A.fromBufferAttribute(p, ix[i]); B.fromBufferAttribute(p, ix[i + 1]).sub(A); C.fromBufferAttribute(p, ix[i + 2]).sub(A); B.cross(C); const l = B.length(); if (l < 1e-9) continue; B.divideScalar(l); pl.push(B.x, B.y, B.z, B.dot(A)); }
    // must be closed and convex: every vertex behind every plane, and the planes surround the shape
    let sx = 0, sy = 0, sz = 0; for (let i = 0; i < ix.length; i += 3) { A.fromBufferAttribute(p, ix[i]); B.fromBufferAttribute(p, ix[i + 1]).sub(A); C.fromBufferAttribute(p, ix[i + 2]).sub(A); B.cross(C); sx += B.x; sy += B.y; sz += B.z; }
    const sizeSq = g.boundingBox.getSize(C).lengthSq(); if (hypot(sx, sy, sz) > sizeSq * 0.01) return null;
    for (let k = 0; k < pl.length; k += 4) for (let i = 0; i < p.count; i++) if (pl[k] * p.getX(i) + pl[k + 1] * p.getY(i) + pl[k + 2] * p.getZ(i) - pl[k + 3] > eps) return null;
    return { pl, bb: g.boundingBox.clone() };
  });
  return parts.map((g, a) => {
    const p = g.attributes.position, hid = new Uint8Array(g.index.count / 3), ix = g.index.array, bone = g.userData.bone; if (bone < 0) return g;
    const v = new THREE.Vector3();
    hulls.forEach((h, b) => {
      if (!h || b === a || parts[b].userData.bone !== bone) return;
      const inside = new Uint8Array(p.count); let any = 0;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (!h.bb.containsPoint(v)) continue; let ok = 1; for (let k = 0; k < h.pl.length; k += 4) if (h.pl[k] * v.x + h.pl[k + 1] * v.y + h.pl[k + 2] * v.z - h.pl[k + 3] > -1e-4) { ok = 0; break; } inside[i] = ok; any |= ok; }
      if (any) for (let i = 0; i < hid.length; i++) if (inside[ix[i * 3]] && inside[ix[i * 3 + 1]] && inside[ix[i * 3 + 2]]) hid[i] = 1;
    });
    const keep = []; for (let i = 0; i < hid.length; i++) if (!hid[i]) keep.push(ix[i * 3], ix[i * 3 + 1], ix[i * 3 + 2]);
    if (keep.length === ix.length) return g; g.setIndex(keep); return cull(g, [0, 0, 0, -1]); // compacts unused vertices
  }).filter((g) => g.index.count);
}
const cc = {}; const colorCache = (h) => cc[h] || (cc[h] = new THREE.Color(h));

// ------------------------------------------------------------------ material: Lambert + painted glow, lacquer highlight, warm rim
function patch(shader) {
  const u = this.userData.u;
  shader.uniforms.uCharge = u.charge; shader.uniforms.uTime = u.time;
  shader.vertexShader = 'attribute vec3 aFx;\nvarying vec3 vFx;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFx = aFx;');
  shader.fragmentShader = 'uniform float uCharge;\nuniform float uTime;\nvarying vec3 vFx;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  {
    float g = vFx.x;
    if (vFx.z > 1.5) g *= .28 + .95 * smoothstep(.42, .5, abs(fract(vFx.z - uTime) * 2. - 1.));
    else if (vFx.z > .5) g *= uCharge;
    vec3 V = normalize(vViewPosition);
    float f = 1. - clamp(dot(normal, V), 0., 1.);
    vec3 R = reflect(-V, normal);
    float env = smoothstep(-.12, .22, R.y);
    float spec = smoothstep(.90, .95, dot(R, vec3(.36, .72, .593)));
    diffuseColor.rgb *= mix(1., mix(.74, 1.3, env), vFx.y);
    totalEmissiveRadiance += diffuseColor.rgb * (g + .07) + vec3(1., .80, .58) * (f * f * f * (.30 + .30 * clamp(normal.y + .3, 0., 1.)) * (1. - min(g, 1.)) + spec * vFx.y * .75);
  }`);
}
export function makeMaterial(extra) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...extra });
  m.userData.u = { charge: { value: 0.6 }, time: { value: 0 } };
  m.onBeforeCompile = patch; m.customProgramCacheKey = matKey;
  return m;
}
const matKey = () => 'loaded-enemy-1';

// ------------------------------------------------------------------ rig: pose buffer with exponential blending (gives cross-fades and overlap for free)
const CH = 9; // px py pz rx ry rz sx sy sz
export class Rig {
  constructor(tpl) {
    this.tpl = tpl; this.i = tpl.index; const n = tpl.bones.length; this.n = n;
    this.cur = new Float32Array(n * CH); this.tgt = new Float32Array(n * CH); this.rate = new Float32Array(n).fill(26);
    this.rest = new Float32Array(n * 3); this.snap = true;
    this.bones = tpl.bones.map((b, i) => {
      const o = new THREE.Bone(); o.name = b.name; const pp = b.parent >= 0 ? tpl.bones[b.parent].pos : [0, 0, 0];
      for (let k = 0; k < 3; k++) this.rest[i * 3 + k] = b.pos[k] - pp[k];
      o.position.set(this.rest[i * 3], this.rest[i * 3 + 1], this.rest[i * 3 + 2]); return o;
    });
    tpl.bones.forEach((b, i) => { if (b.parent >= 0) this.bones[b.parent].add(this.bones[i]); });
    this.head = this.i.head ?? -1;
    this.begin();
  }
  get(name) { return this.bones[this.i[name]]; }
  begin() { const t = this.tgt; for (let i = 0; i < t.length; i += CH) { t[i] = t[i + 1] = t[i + 2] = t[i + 3] = t[i + 4] = t[i + 5] = 0; t[i + 6] = t[i + 7] = t[i + 8] = 1; } }
  P(b, x, y, z) { const i = this.i[b] * CH, t = this.tgt; t[i] += x; t[i + 1] += y; t[i + 2] += z; }
  R(b, x, y, z) { const i = this.i[b] * CH + 3, t = this.tgt; t[i] += x; t[i + 1] += y; t[i + 2] += z; }
  S(b, x, y, z) { const i = this.i[b] * CH + 6, t = this.tgt; t[i] *= x; t[i + 1] *= y; t[i + 2] *= z; }
  // squash (k<1) / stretch (k>1) with rough volume preservation
  Q(b, k) { const s = 1 / Math.sqrt(max(k, 0.05)); this.S(b, s, k, s); }
  // hide without NaN
  hide(b, v) { const s = max(v, 0.001); this.S(b, s, s, s); }
  setRate(b, r) { this.rate[this.i[b]] = r; }
  wrap(b, ax, d) { const i = this.i[b] * CH + 3 + ax; this.cur[i] += d; }
  // two-bone leg in the YZ plane. target is relative to the bind hip. knees point +Z
  leg(hip, knee, foot, L1, L2, y, z, pitch, roll) {
    let d = hypot(y, z); d = clamp(d, abs(L1 - L2) + 0.02, (L1 + L2) * 0.999);
    const a0 = atan2(-z, -y), h = a0 - acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), k = PI - acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
    this.R(hip, h, 0, roll || 0); this.R(knee, k, 0, 0); this.R(foot, -(h + k) + pitch, 0, -(roll || 0));
  }
  end(dt) {
    const c = this.cur, t = this.tgt, snap = this.snap; this.snap = false;
    for (let b = 0; b < this.n; b++) {
      const k = snap ? 1 : 1 - exp(-this.rate[b] * dt), i = b * CH, o = this.bones[b], r = b * 3;
      for (let j = 0; j < CH; j++) c[i + j] += (t[i + j] - c[i + j]) * k;
      o.position.set(this.rest[r] + c[i], this.rest[r + 1] + c[i + 1], this.rest[r + 2] + c[i + 2]);
      o.rotation.set(c[i + 3], c[i + 4], c[i + 5]);
      if (b !== this.head) o.scale.set(c[i + 6], c[i + 7], c[i + 8]); // head.scale belongs to the game (big heads)
    }
  }
}
// damped spring for floppy bits: a Float32Array(2) [x, v]
export const spring = (s, target, k, d, dt) => {
  const h = dt * 0.5;
  for (let i = 0; i < 2; i++) { s[1] += ((target - s[0]) * k - s[1] * d) * h; s[0] += s[1] * h; }
  return s[0];
};
export const newSpring = () => new Float32Array(2);

// ------------------------------------------------------------------ shared face parts
// Eyeballs + pupils + glints on bones `eyes` (scale y to blink) and `pupils` (offset to look). Both must exist.
export function eyes(b, { x, y, z, r, d = 0.55, iris = '#1d0f0c', irisR = 0.42, white = '#fffaf0', tilt = 0.12, seg = 14, asym = 1, glow = 0.5, look = 0 }) {
  for (const sd of [1, -1]) {
    const R = r * (sd < 0 ? asym : 1), cx = x * sd, zf = z + R * d;
    b.add(ball(1, seg, 8), 'eyes', { c: white, c2: '#e8c9a4', p: [cx, y, z], s: [R, R * 1.08, R * d], r: [0, sd * tilt, 0], glow, cull: [0, 0, 1, -0.1] });
    const px = cx - sd * (R * 0.14 - look) + sd * sin(tilt) * R * d * 0.6;
    b.add(ball(1, 10, 6), 'pupils', { cull: FRONT, c: iris, flat: true, p: [px, y - R * 0.04, zf - R * 0.10], s: [R * irisR, R * irisR * 1.12, R * 0.17] });
    b.add(ball(1, 6, 4), 'pupils', { cull: FRONT, c: '#fff', flat: true, glow: 0.9, p: [px + R * 0.15, y + R * 0.16, zf + R * 0.04], s: R * 0.12 });
  }
}
export function crosses(b, bone, { x, y, z, r, c = '#1d0f0c', w = 0.26 }) {
  for (const sd of [1, -1]) for (const q of [1, -1]) b.add(bbox(r * 2, r * 2 * w, r * 0.5, r * 0.12), bone, { cull: SHELL, c, flat: true, p: [x * sd, y, z], r: [0, 0, q * PI / 4] });
}
// poker chip lying in XZ. stripes alternate around the rim
export function chip(r, h, seg = 18) { const e = h * 0.2; return lathe([[0, -h / 2], [r - e, -h / 2, 1], [r, -h / 2 + e, 0], [r, h / 2 - e, 0], [r - e, h / 2, 1], [0, h / 2]], seg); }
export const chipPaint = (r, base, block, n = 6, inset) => (x, y, z, nx, ny) => {
  const a = (atan2(x, z) / TAU + 1) * n % 1, rad = hypot(x, z);
  if (rad < r * 0.76 && abs(ny) > 0.5) return inset || block; return a < 0.34 ? block : base;
};
export { THREE };
