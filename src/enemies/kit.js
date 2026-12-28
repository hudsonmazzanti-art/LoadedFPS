// 1930s rubber-hose kit: flat two-tone cel paint, hose limbs, gloves, shoes, pie-cut eyes. Outlines come from the film pass, not from here.
// Every character is ONE rigidly/smoothly skinned mesh (one draw call) built from painted primitives.
// Templates (geometry, bone layout) are shared; bones, skeleton and material are per instance.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sculpt, stroke as line3, lump, press } from '../sculpt.js';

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

// ------------------------------------------------------------------ soft parts: one melted surface, authored in metres. U: metres per sculpting metre, so folds come out finger sized
export const S = line3, L = lump;
export function soft(shapes, { melt = .06, cell = .07, U = 4, groove, line } = {}) {
  const sh = shapes.map((q) => (q.S ? { ...q, S: q.S.map((v) => v / U) } : { ...q, c: q.c.map((v) => v / U), r: q.r.map((v) => v / U) })).map((q) => (q.melt ? { ...q, melt: q.melt / U } : q)), o = { melt: melt / U, cell: cell / U / Math.sqrt(DET) }; if (groove) o.groove = groove / U; if (line) o.line = line / U;
  const g = sculpt(sh, o); g.scale(U, U, U); g.userData = { sculpt: true }; soft.U = U; return g;
}
// lays points onto the last soft part, for creases and stitches
export const lay = (pts, lift = .004) => press(pts.map((p) => p.map((v) => v / soft.U)), lift / soft.U).map((p) => p.map((v) => v * soft.U));

// ------------------------------------------------------------------ builder
const _c = new THREE.Color();
// aged ink: dark colours collapse to black, the rest fade a little toward warm paper
const inks = {}, lum = (c) => c.r * 0.3 + c.g * 0.58 + c.b * 0.12;
export const ink = (hex) => {
  if (inks[hex]) return inks[hex];
  const c = new THREE.Color(hex), v = c.clone().convertLinearToSRGB(), hi = max(v.r, v.g, v.b), lo = min(v.r, v.g, v.b), y = v.r * 0.32 + v.g * 0.56 + v.b * 0.12, f = (x, p) => lerp(lerp(x, y, 0.05), p, 0.04);
  if (hi < 0.42) return (inks[hex] = new THREE.Color('#170f0d')); if (lo > 0.9) return (inks[hex] = new THREE.Color('#fffaec'));
  return (inks[hex] = new THREE.Color().setRGB(f(v.r, 0.97), f(v.g, 0.9), f(v.b, 0.74), THREE.SRGBColorSpace));
};
const _m = new THREE.Matrix4(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export class Builder {
  constructor() { this.bones = []; this.index = {}; this.parts = []; this.bone('base', null, [0, 0, 0]); }
  // pos is in MODEL space (bind pose has no rotations, so everything is authored in place)
  bone(name, parent, pos) { this.index[name] = this.bones.length; this.bones.push({ name, parent: parent == null ? -1 : this.index[parent], pos }); return name; }
  at(name) { return this.bones[this.index[name]].pos; }
  // o: c ink (if c2 is also given the lighter of the two wins), p/r/s transform, local: p relative to the bone,
  //    glow 0..1 unlit, gloss 0..1 lacquer/metal (-1 white glove), dyn 1 = glow driven by charge, 2..3 = bulb chase phase, fc(x,y,z,nx,ny,nz)->hex per face
  add(g, bone, o = {}) {
    const bi = this.index[bone]; if (bi === undefined) throw new Error('no bone ' + bone);
    const fold = !!g.userData.sculpt; if (o.cull) g = cull(g, o.cull, o.s);
    if (o.fc) g = g.index ? g.toNonIndexed() : g;
    else if (!g.index) g = g.clone(); else g = g.clone();
    const t = g.attributes.tt && g.attributes.tt.array; if (t) g.deleteAttribute('tt');
    const pos = g.attributes.position, n = pos.count, col = new Float32Array(n * 3), fx = new Float32Array(n * 3), si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), ik = new Float32Array(n * 2), uv = fold && g.attributes.uv ? g.attributes.uv.array : null; if (g.attributes.uv) g.deleteAttribute('uv');
    _c.copy(ink(o.c || '#ffffff')); if (o.c2 && !o.flat && lum(ink(o.c2)) > lum(_c)) _c.copy(ink(o.c2)); // one flat ink per part
    const nrm = g.attributes.normal;
    for (let i = 0; i < n; i++) {
      let r = _c.r, gg = _c.g, b = _c.b;
      if (o.fc) {
        const f = i - i % 3, x = (pos.getX(f) + pos.getX(f + 1) + pos.getX(f + 2)) / 3, y = (pos.getY(f) + pos.getY(f + 1) + pos.getY(f + 2)) / 3, z = (pos.getZ(f) + pos.getZ(f + 1) + pos.getZ(f + 2)) / 3;
        const h = o.fc(x, y, z, nrm.getX(f), nrm.getY(f), nrm.getZ(f), t ? min(t[f], t[f + 1], t[f + 2]) : 0);
        if (h) { const C = ink(h); r = C.r; gg = C.g; b = C.b; }
      }
      col[i * 3] = clamp(r); col[i * 3 + 1] = clamp(gg); col[i * 3 + 2] = clamp(b);
      fx[i * 3] = o.glow || 0; fx[i * 3 + 1] = o.gloss || 0; fx[i * 3 + 2] = o.dyn || 0;
      si[i * 4] = bi; sw[i * 4] = 1; ik[i * 2] = uv ? uv[i * 2] : 1; ik[i * 2 + 1] = uv ? uv[i * 2 + 1] : 0;
      if (o.w && t) { // tube skinning: o.w(t) -> [boneA, boneB, weightB]
        const [a, bb2, w] = o.w(t[i]); si[i * 4] = this.index[a]; si[i * 4 + 1] = this.index[bb2]; sw[i * 4] = 1 - w; sw[i * 4 + 1] = w;
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aFx', new THREE.BufferAttribute(fx, 3)); g.setAttribute('aInk', new THREE.BufferAttribute(ik, 2));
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
  // garden hose hanging straight down from p: an anchor bone, four segments pre0..pre3 and an end bone (foot / hand)
  hose(pre, parent, end, p, L, r0, r1, o) {
    const [x, y, z] = p, pts = [], rad = []; this.bone(pre, parent, p);
    for (let k = 0; k < 4; k++) this.bone(pre + k, k ? pre + (k - 1) : pre, [x, y - L * k / 4, z]);
    this.bone(end, pre + 3, [x, y - L, z]);
    for (let i = 0; i <= 8; i++) { pts.push([x, y - L * i / 8, z]); rad.push(lerp(r0, r1, i / 8)); }
    this.add(tube(pts, rad, o.seg || 7, false), pre, { ...o, w: (t) => { const f = t / 2, k = clamp(Math.round(f), 1, 3); return [pre + (k - 1), pre + k, smooth(f - k + 0.5)]; } });
    return this;
  }
  // straight-down limb with a smooth joint. root at a, joint at b, end at c (model space), $-paired if both is set
  limb(up, lo, a, b, c, r, o) {
    const pts = [], rad = [], N = 7, J = 3, mix = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)];
    for (let i = 0; i < N; i++) { const t = i <= J ? i / J : (i - J) / (N - 1 - J); pts.push(i <= J ? mix(a, b, t) : mix(b, c, t)); rad.push(i <= J ? lerp(r[0], r[1], t) : lerp(r[1], r[2], t)); }
    const w = (t) => [up, lo, smooth((t - (J - 1.1)) / 2.2)];
    this.add(tube(pts, rad, o.seg || 8, o.caps || false), up, { ...o, w }); return this;
  }
  // looks: other outfits for the same skeleton. {swap:{hex:hex}, add(b)}: recoloured core, own extra parts. Returns one template per look
  buildLooks(looks) {
    const core = dropBuried(this.parts), same = (A, i, c) => abs(A[i] - c.r) + abs(A[i + 1] - c.g) + abs(A[i + 2] - c.b) < 1e-3;
    return looks.map((L) => {
      const sw = Object.entries(L.swap || {}).map(([a, c]) => [clampC(ink(a)), ink(c)]), dyed = !sw.length ? core : core.map((g) => { const at = g.attributes.color, A = at.array, o = new Float32Array(A), h = new THREE.BufferGeometry(); for (let i = 0; i < A.length; i += 3) for (const [f, t] of sw) if (same(A, i, f)) { o[i] = clamp(t.r); o[i + 1] = clamp(t.g); o[i + 2] = clamp(t.b); break; } for (const n in g.attributes) h.setAttribute(n, n === 'color' ? new THREE.BufferAttribute(o, 3) : g.attributes[n]); h.setIndex(g.index); return h; });
      this.parts = []; L.add?.(this); this.parts = dyed.concat(dropBuried(this.parts));
      return { ...this.build(true), k: L.k || 1 };
    });
  }
  build(raw) {
    const geometry = mergeGeometries(raw ? this.parts : dropBuried(this.parts), false);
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
const clampC = (c) => ({ r: clamp(c.r), g: clamp(c.g), b: clamp(c.b) });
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

// ------------------------------------------------------------------ material: Lambert inputs, but lit as two flat tones with one hard edge
function patch(shader) {
  const u = this.userData.u;
  shader.uniforms.uCharge = u.charge; shader.uniforms.uTime = u.time;
  shader.vertexShader = 'attribute vec3 aFx; attribute vec2 aInk;\nvarying vec3 vFx; varying vec2 vInk;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFx = aFx; vInk = aInk;');
  shader.fragmentShader = 'uniform float uCharge;\nuniform float uTime;\nvarying vec3 vFx; varying vec2 vInk;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `{
    float g = vFx.x;
    if (vFx.z > 1.5) g *= .25 + .9 * step(.46, abs(fract(vFx.z - uTime) * 2. - 1.));
    else if (vFx.z > .5) g *= uCharge;
    vec3 E = ambientLightColor;
    #if NUM_HEMI_LIGHTS > 0
      E += hemisphereLights[0].skyColor * .65 + hemisphereLights[0].groundColor * .35;
    #endif
    #if NUM_DIR_LIGHTS > 0
      E += directionalLights[0].color * .75;
    #endif
    E *= RECIPROCAL_PI; E = mix(vec3(dot(E, vec3(.33))), E, .5); E /= max(1., max(E.r, max(E.g, E.b)) / 1.06);
    // cut paper, the same as everything you hold: one light, one shade, a hard edge, one hard highlight, ink in the folds
    vec3 V = normalize(vViewPosition); float d = dot(normal, normalize(vec3(-.42, .72, .55))), aa = max(fwidth(d), .012), lit = smoothstep(.10 - aa, .10 + aa, d), vz = dot(normal, V);
    vec3 cel = diffuseColor.rgb * mix(mix(vec3(.60, .42, .40), vec3(.80, .62, .52), step(vFx.y, -.5)), vec3(1.), lit);
    float hs = dot(reflect(-V, normal), normalize(vec3(-.38, .74, .55))), wh = max(fwidth(hs), .012);
    cel = mix(cel, mix(diffuseColor.rgb, vec3(1., .97, .88), .75), smoothstep(.955 - wh, .955 + wh, hs) * step(.3, vFx.y));
    cel *= mix(.16, 1., smoothstep(.06, .06 + .08 + fwidth(vz), vz)); // the line thickens where a round shape turns away
    float q = abs(vInk.x), th = vInk.y * 1.25; cel = mix(cel, vec3(.075, .04, .032), step(.12, vInk.y) * (1. - smoothstep(th, th + max(fwidth(vInk.x), .05), q)));
    outgoingLight = mix(cel * E, diffuseColor.rgb * max(1., g), min(g, 1.)) + totalEmissiveRadiance;
  }
  #include <opaque_fragment>`);
}
export function makeMaterial(extra) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...extra });
  m.userData.u = { charge: { value: 0.6 }, time: { value: 0 } };
  m.onBeforeCompile = patch; m.customProgramCacheKey = matKey;
  return m;
}
const matKey = () => 'loaded-enemy-paper';

// ------------------------------------------------------------------ rig: pose buffer with exponential blending (gives cross-fades and overlap for free)
const LEG = { L: ['thL0', 'thL1', 'thL2', 'thL3', 'ftL'], R: ['thR0', 'thR1', 'thR2', 'thR3', 'ftR'] }, ARM = { L: ['shL0', 'shL1', 'shL2', 'shL3', 'shL'], R: ['shR0', 'shR1', 'shR2', 'shR3', 'shR'] };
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
    // limbs trail: every hose segment answers a little later than the one before it
    this.feet = []; this.wob = 0;
    for (const nm of ['thL', 'thR', 'shL', 'shR']) if (this.i[nm + 0] !== undefined) { const leg = nm[0] === 't'; for (let k = 0; k < 4; k++) this.rate[this.i[nm + k]] = leg ? 30 : [28, 21, 16, 13][k]; }
    for (const nm of ['ftL', 'ftR']) { let k = this.i[nm]; if (k === undefined) continue; const f = { o: this.bones[k], chain: [] }; for (k = tpl.bones[k].parent; k > 0; k = tpl.bones[k].parent) f.chain.unshift(this.bones[k]); this.feet.push(f); }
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
  // hose leg: bends into an even arc whose chord hits the target (relative to the hip). bow swings the bulge from forward to outward. stretches when too short
  hoseLeg(s, L, y, z, pitch, splay, bow) {
    const pre = s === 'L' ? 'thL' : 'thR', sd = s === 'L' ? 1 : -1, d = hypot(y, z), dd = clamp(d, L * 0.12, L * 0.985), l = L / 4; let a = 0.001, b = 1.5;
    for (let i = 0; i < 9; i++) { const f = (a + b) / 2; if (l * sin(2 * f) / sin(f / 2) > dd) a = f; else b = f; }
    this.R(pre, atan2(-z, -y), bow * sd, splay * sd); const n = LEG[s], ex = -max(0, d - dd) / 4; this.R(n[0], -1.5 * a, 0, 0);
    for (let k = 1; k < 4; k++) { this.R(n[k], a, 0, 0); this.P(n[k], 0, ex, 0); } this.P(n[4], 0, ex, 0); this.R(n[4], pitch, 0, 0);
  }
  // hose arm: same total turn an elbow would give, spread along the tube, plus a travelling wobble
  hoseArm(s, fwd, out, twist, bend) {
    const n = ARM[s], sd = s === 'L' ? 1 : -1, w = this.wob; this.R(n[4], -fwd, twist * sd, out * sd);
    this.R(n[0], w * 0.5, 0, 0); this.R(n[1], -bend / 3 - w, 0, 0); this.R(n[2], -bend / 3 + w * 0.2, 0, w * 0.4 * sd); this.R(n[3], -bend / 3 + w * 1.1, 0, 0);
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
    // soles stay flat on the floor whatever the body does above them
    for (let i = 0; i < this.feet.length; i++) { const f = this.feet[i]; _q.identity(); for (let k = 0; k < f.chain.length; k++) _q.multiply(f.chain[k].quaternion); f.o.quaternion.premultiply(_q.invert()); }
  }
}
// damped spring for floppy bits: a Float32Array(2) [x, v]
export const spring = (s, target, k, d, dt) => {
  const h = dt * 0.2; // stable at 15 updates a second
  for (let i = 0; i < 5; i++) { s[1] += ((target - s[0]) * k - s[1] * d) * h; s[0] += s[1] * h; }
  return s[0];
};
export const newSpring = () => new Float32Array(2);

// ------------------------------------------------------------------ shared face parts
// Tall glossy eyes with pie-cut pupils on bones `eyes` (scale y to blink) and `pupils` (offset to look). Both must exist.
export const pie = (size, wedge = 0.95, at = 0.7, seg = 14, rows = 2) => { const g = strip(new THREE.SphereGeometry(1, seg, rows, at + wedge / 2 - PI, TAU - wedge, 0, Math.asin(size))); g.rotateX(PI / 2); return g; };
export function eyes(b, { x, y, z, r, ry = 1.35, d = 0.5, size = 0.62, wedge = 0.95, at = 0.75, tilt = 0.1, seg = 14, asym = 1, glow = 1, c = '#ffffff', rim = 0, look = 0.12 }) {
  for (const sd of [1, -1]) {
    const R = r * (sd < 0 ? asym : 1), cx = x * sd, o = { p: [cx, y, z], s: [R, R * ry, R * d], r: [0, sd * tilt, 0] };
    if (rim) b.add(ball(1, seg, 8), 'eyes', { ...o, c: '#170f0d', p: [cx, y, z - R * d * 0.25], s: [R + rim, R * ry + rim, R * d], cull: [0, 0, 1, -0.1] });
    b.add(ball(1, seg, 8), 'eyes', { ...o, c, glow, cull: [0, 0, 1, -0.1] });
    b.add(pie(size, wedge, at), 'pupils', { ...o, c: '#170f0d', p: [cx - sd * R * look, y - R * 0.06, z + R * 0.05], s: [R, R * ry, R * d * 1.05] });
  }
}
// wide toothy grin, wrapped round the face: z = z0 - wrap * x^2. up > 0 smiles, < 0 scowls
export function grin(b, bone, { x = 0, y, z, w, h, up = 0.3, wrap = 0, teeth = 6, cheeks = true, c = '#fffdf0', rows = 2, gold = -1, line = 0.045 }) {
  const N = 12, at = (k, v) => { const lift = up * w * k * k; return [x + k * w, y + lift - h * v * (1 - k * k * k * k * 0.92)]; };
  const wrapZ = (px, off) => z + off - wrap * (px - x) * (px - x);
  const band = (g0, off, col, gl) => { const top = [], bot = []; for (let i = 0; i <= N; i++) { const k = (i / N * 2 - 1); const a = at(k, 0), e = at(k, 1); top.push([a[0] + k * g0, a[1] + g0]); bot.push([e[0] + k * g0, e[1] - g0]); }
    const pos = [], nor = [], ix = []; for (let i = 0; i <= N; i++) for (const q of [top[i], bot[i]]) { pos.push(q[0], q[1], wrapZ(q[0], off)); nor.push(0, 0, 1); } for (let i = 0; i < N; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } b.add(geo(pos, nor, ix), bone, { c: col, glow: gl }); };
  const L = h * line * 2.2; band(L, 0, '#170f0d', 0); band(0, L * 0.35, c, 0.9);
  const mark = (a, e, t) => { const dx = e[0] - a[0], dy = e[1] - a[1], l = hypot(dx, dy) || 1, nx = -dy / l * t, ny = dx / l * t; const q = [[a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [e[0] - nx, e[1] - ny], [e[0] + nx, e[1] + ny]]; b.add(geo(q.flatMap((v) => [v[0], v[1], wrapZ(v[0], L * 0.7)]), [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 1, 2, 0, 2, 3]), bone, { c: '#170f0d' }); };
  for (let i = 1; i < teeth; i++) { const k = i / teeth * 2 - 1; mark(at(k, 0), at(k, 1), h * line); }
  if (rows > 1) for (let i = 0; i < 6; i++) { const k0 = i / 6 * 2 - 1, k1 = (i + 1) / 6 * 2 - 1; mark(at(k0, 0.5), at(k1, 0.5), h * line); }
  if (gold >= 0) { const k0 = gold / teeth * 2 - 1, k1 = (gold + 1) / teeth * 2 - 1, q = [at(k0, 0), at(k0, 0.5), at(k1, 0.5), at(k1, 0)]; b.add(geo(q.flatMap((v) => [v[0], v[1], wrapZ(v[0], L * 0.5)]), [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 1, 2, 0, 2, 3]), bone, { c: '#ffc43d', glow: 0.6 }); }
  if (cheeks) for (const sd of [1, -1]) { const e = at(sd, 0.25), pts = []; for (let i = 0; i <= 3; i++) { const a = (i / 3 - 0.5) * 2.0; const px = e[0] + sd * (cos(a) * h * 0.42 - h * 0.18), py = e[1] + sin(a) * h * 0.52; pts.push([px, py, wrapZ(px, -h * 0.02)]); } b.add(tube(pts, [h * 0.05, h * 0.085, h * 0.085, h * 0.05], 4, false), bone, { c: '#170f0d' }); }
}
// White glove hanging from the wrist at p: one sculpted piece, three fingers and a thumb lying against each other, one rolled cuff. s = size. side +1 = character's left. back = which way (+Z/-Z) the stitches face
const HAND = { // in the size of a real hand, thumb toward -X
  open: () => [L([0, -.046, 0], [.036, .036, .024]), S([[0, .004, 0], [0, -.034, 0]], [.020, .026]), ...[-1, 0, 1].map((i) => S([[i * .022, -.058, 0], [i * .029, -.092, .002], [i * .031, -.118 - (i ? 0 : .008), -.008]], [.0135, .0150, .0172], { id: i + 1 })), S([[-.024, -.034, .004], [-.050, -.054, .006], [-.060, -.080, 0]], [.0160, .0155, .0178], { id: 3 })],
  fist: () => [L([0, -.054, -.002], [.038, .036, .030]), S([[0, .004, 0], [0, -.034, 0]], [.020, .028]), ...[-1, 0, 1].map((i) => S([[i * .025, -.050, .020], [i * .027, -.076, .034], [i * .026, -.098, .016], [i * .024, -.092, -.008]], [.0150, .0172, .0168, .0160], { id: i + 1 })), S([[-.028, -.028, .012], [-.050, -.044, .022], [-.050, -.070, .034]], [.0165, .0165, .0180], { id: 3 })],
};
export function glove(b, bone, p, s, side, { back = 1, pose = 'open', c = '#ffffff' } = {}) {
  const k = s * 12.5, o = { c, glow: .04, gloss: -1, p, s: [side * k, k, back * k] }, g = sculpt(HAND[pose](), { cell: .0165, melt: .012, line: .0022 });
  b.add(g, bone, o); if (pose !== 'fist') for (let i = -1; i <= 1; i++) b.add(stroke3(press([[i * .012, -.024, .030], [i * .014, -.040, .032], [i * .015, -.054, .030]], .0016), [.0012, .0062, .0012]), bone, { ...o, c: '#170f0d', glow: 0, gloss: 0 });
  b.add(lathe([[.020, -.012], [.0310, -.010], [.0335, -.001], [.0300, .009], [.018, .010]], 10), bone, o);
}
// a flat ink mark through points in space, facing +Z
const stroke3 = (q, w) => { const pos = [], nor = [], ix = []; q.forEach((v, i) => { for (const d of [1, -1]) { pos.push(v[0] - d * w[i] / 2, v[1], v[2]); nor.push(0, 0, 1); } if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); return geo(pos, nor, ix.reverse()); };
// One fat shoe with a bulb of a toe, sole on y = 0. s = half width
export function shoe(b, bone, [x, y, z], s, { c = '#170f0d', sole = '#c98a4a', spat } = {}) {
  const o = { p: [x, y, z], s };
  b.add(soft([L([0, .66, .70], [.88, .74, 1.20]), S([[0, .66, -.62], [0, .70, .1]], [.52, .60]), S([[0, .7, -.42], [0, 1.45, -.46]], [.52, .48])], { cell: .56, melt: .6, U: 40 }), bone, { ...o, c, gloss: .6 });
  if (spat) b.add(lathe([[.78, .72], [.74, 1.10], [.60, 1.66]], 10), bone, { ...o, c: spat, p: [x, y, z - s * .36], s: [s, s, s * 1.05] });
  b.add(cyl(1, 1, .24, 12, .06), bone, { c: sole, p: [x, y + s * .12, z + s * .40], s: [s * .92, s, s * 1.55] });
}
export function crosses(b, bone, { x, y, z, r, c = '#1d0f0c', w = 0.26 }) {
  for (const sd of [1, -1]) for (const q of [1, -1]) b.add(bbox(r * 2, r * 2 * w, r * 0.5, r * 0.12), bone, { cull: SHELL, c, flat: true, p: [x * sd, y, z], r: [0, 0, q * PI / 4] });
}
// flat ink stroke facing +Z. wrap curls it round a head: z = z0 - wrap * (x - x0)^2
export function stroke(pts, w, z = 0, wrap = 0, x0 = 0) {
  const pos = [], nor = [], ix = [], n = pts.length, wd = (i) => (Array.isArray(w) ? w[i] : w) / 2;
  for (let i = 0; i < n; i++) { const a = pts[max(0, i - 1)], c = pts[min(n - 1, i + 1)], l = hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = -(c[1] - a[1]) / l * wd(i), ny = (c[0] - a[0]) / l * wd(i); for (const q of [1, -1]) { const x = pts[i][0] + nx * q, y = pts[i][1] + ny * q; pos.push(x, y, z - wrap * (x - x0) * (x - x0)); nor.push(0, 0, 1); } if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
  return geo(pos, nor, ix);
}
// a brush stroke of a brow: fat at the nose, thin at the temple
export const BROW = plate([[-.52, -.30], [-.50, .28], [-.30, .46], [.10, .50], [.40, .34], [.56, .02], [.34, .06], [0, -.06], [-.30, -.34]], .9);
// Everything a face needs to act: eyes, brows, a grin and an open mouth, squeezed eyes, laughing eyes, dizzy spirals, sweat. mood() plays it.
export function face(b, head, { eye, brow, mouth, oh, mark = '#170f0d', sweat, wrap = 0 }) {
  const { x, y, z, r, ry = 1.35 } = eye, F = z + r * (eye.d ?? 0.5) * 0.98, B = (n, p) => b.bone(n, head, p);
  B('eyes', [0, y, z]); b.bone('pupils', 'eyes', [0, y, z]); B('ouch', [0, y, F]); B('joy', [0, y, F]); B('dzL', [x, y, F + 0.012]); B('dzR', [-x, y, F + 0.012]);
  eyes(b, eye); const w = r * 0.3, mk = { c: mark, flat: true, glow: mark === '#170f0d' ? 0 : 1 }, zz = (g, s) => { if (s) g.rotateY(s); return g; };
  for (const s of [1, -1]) {
    const q = r * 0.92; b.add(stroke([[x * s + q * 0.8 * s, y + q * 0.75], [x * s - q * 0.75 * s, y], [x * s + q * 0.8 * s, y - q * 0.75]], [w * 0.8, w * 1.25, w * 0.8], F * 0.99, wrap), 'ouch', mk);
    const a = []; for (let i = 0; i <= 5; i++) { const t = PI * i / 5; a.push([x * s + cos(t) * q * 0.95, y - q * 0.35 + sin(t) * q * 0.95]); } b.add(stroke(a, w, F * 0.99, wrap), 'joy', mk);
    const c = []; for (let i = 0; i <= 13; i++) { const t = i * 0.95, k = r * (0.1 + i * 0.052); c.push([x * s + cos(t * s) * k, y + sin(t) * k * 1.15]); } b.add(stroke(c, r * 0.17, F + 0.012), s > 0 ? 'dzL' : 'dzR', { c: '#170f0d', flat: true });
  }
  if (brow) for (const s of [1, -1]) { const n = s > 0 ? 'browL' : 'browR', p = [brow.x * s, brow.y, brow.z]; B(n, p); b.add(BROW, n, { c: brow.c || '#170f0d', p, s: [s * brow.w * .94, brow.h * 1.25, brow.d || brow.h], r: [0, (brow.ry || 0.2) * s, (brow.a ?? 0.34) * s] }); }
  if (mouth) { const n = mouth.bone || 'mouth'; if (!mouth.bone) b.bone(n, mouth.parent || head, [mouth.x || 0, mouth.y - mouth.h / 2, mouth.z]); grin(b, n, { ...mouth, bone: 0 }); }
  if (oh) { const { x: ox = 0, y: oy, z: oz, w: ow, h: ohh } = oh; b.bone('oh', oh.parent || head, [ox, oy, oz]); b.add(plateDisc(ow, ohh), 'oh', { c: '#170f0d', p: [ox, oy, oz] }); b.add(plateDisc(ow * 0.82, ohh * 0.8), 'oh', { c: '#8d1c22', p: [ox, oy - ohh * 0.05, oz + 0.004] }); b.add(plateDisc(ow * 0.56, ohh * 0.36), 'oh', { c: '#ff7a68', p: [ox, oy - ohh * 0.46, oz + 0.008] }); b.add(bbox(ow * 0.95, ohh * 0.26, 0.012, 0.004), 'oh', { c: '#fffdf0', glow: 0.7, cull: FRONT, p: [ox, oy + ohh * 0.62, oz + 0.008] }); }
  if (sweat) { const k = sweat.r, g = lathe([[0, -k], [k * 0.8, -k * 0.55], [k * 0.75, 0.0], [0, k * 1.9]], 7); for (const [n, s] of [['swA', 1], ['swB', -1]]) { const p = [sweat.x * s, sweat.y, sweat.z]; B(n, p); b.add(g, n, { c: '#a9ecff', glow: 0.9, p }); } }
}
const plateDisc = (rx, ry) => { const g = strip(new THREE.CircleGeometry(1, 10)); g.scale(rx, ry, 1); return g; };
// one place decides which face everyone makes. a: anger 0..1 the walk already has
const SNAP = ['ouch', 'joy', 'eyes', 'oh', 'dzL', 'dzR'], NONE = {};
export function mood(r, st, o0 = NONE) {
  const look = o0.look || 0, open = o0.open ?? 1, by = o0.by || 0.03, ohk = o0.ohk || 1;
  const I = r.i, D = st.dead > 0.02, dz = D || st.daze > 0.35, ow = !dz && st.ow > 0.3, joy = !dz && !ow && st.joy > 0.3, W = st.windup, sc = st.scare * (1 - st.joy), yell = st.attack > 0 && st.attack < 0.55 ? 1 : 0, boo = st.boo;
  if (ow || joy) r.hide('eyes', 0); else r.S('eyes', 1 + W * 0.14 + boo * 0.22, (dz ? 1 : st.blink) * (1 + W * 0.12 + boo * 0.3 + sc * 0.08), 1);
  r.hide('ouch', ow ? 1 : 0); r.hide('joy', joy ? 1 : 0); if (dz) r.hide('pupils', 0); else { const k = (1 - W * 0.12) * (1 - 0.36 * max(sc, boo)); r.S('pupils', k, k, 1); r.P('pupils', look, 0, 0); }
  r.hide('dzL', dz ? 1 : 0); r.hide('dzR', dz ? 1 : 0); if (dz) { r.R('dzL', 0, 0, -st.t * 7 % TAU); r.R('dzR', 0, 0, st.t * 7 % TAU); }
  for (let i = 0; i < SNAP.length; i++) if (I[SNAP[i]] !== undefined) r.setRate(SNAP[i], 60);
  if (I.browL !== undefined) for (let d = 1; d > -2; d -= 2) { const n = d > 0 ? 'browL' : 'browR', up = max(sc, boo, st.joy, dz ? 1 : 0); r.P(n, 0, by * (up * 1.5 - W * 0.9 - (ow ? 0.8 : 0)), 0); r.R(n, 0, 0, d * (W * 0.14 - up * 0.72 + (ow ? 0.12 : 0))); r.setRate(n, 34); }
  const o = dz || ow || joy || yell || sc > 0.5 || boo > 0.4; if (I.oh !== undefined) { const q = joy ? 1 + 0.35 * sin(st.t * 26) : yell ? 1.25 : dz ? 0.8 : ow ? 1.05 : 0.7 + 0.12 * sin(st.t * 17); if (o) r.S('oh', (joy ? 1.2 : yell ? 1.05 : 0.85) * ohk, q * ohk, 1); else r.hide('oh', 0); if (I.mouth !== undefined) { if (o) r.hide('mouth', 0); else r.S('mouth', 1 + W * 0.16, (1 + W * 0.3 + sin(st.t * 30) * 0.07 * W) * open, 1); r.setRate('mouth', 60); } }
  if (I.swA !== undefined) for (let d = 1; d > -2; d -= 2) { const n = d > 0 ? 'swA' : 'swB', u = (st.t * 1.5 + (d > 0 ? 0 : 0.5)) % 1, on = max(sc, boo * 0.8); r.setRate(n, 200); if (on < 0.3 || D) r.hide(n, 0); else { r.P(n, d * u * 0.13, sin(u * PI) * 0.12 - u * 0.10, 0); r.hide(n, 1 - u * 0.5); } }
}
// poker chip lying in XZ. stripes alternate around the rim
export function chip(r, h, seg = 18) { return lathe([[0, -h / 2], [r * 0.955, -h / 2, 1], [r, 0, 0], [r * 0.955, h / 2, 1], [0, h / 2]], seg); }
// the same with its sides cut exactly on the stripes (n stripes, same n as chipPaint)
export const poker = (r, h, n = 6) => { const q = DET; DET = 1; const g = chip(r, h, n * 3); DET = q; return g; };
export const chipPaint = (r, base, block, n = 6, inset) => (x, y, z, nx, ny) => {
  const a = (atan2(x, z) / TAU + 1) * n % 1, rad = hypot(x, z);
  if (rad < r * 0.76 && abs(ny) > 0.5) return inset || block; return a < 0.34 ? block : base;
};
export { THREE };
