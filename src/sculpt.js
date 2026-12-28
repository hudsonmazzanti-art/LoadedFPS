// Sculpt: melts strokes and lumps into ONE clean surface, so nothing looks like balls stuck together. See STYLE.md.
// Where two fingers (or toes, lips, folds) meet, uv.x crosses zero and the material draws a crisp ink line there; uv.y is how strong the line is.
import * as THREE from 'three';
const { min, max, abs, sqrt, ceil, floor } = Math, cache = new Map();
const V = p => new THREE.Vector3(...p);
/** a stroke through points, thick and thin. o.id: strokes with neighbouring ids get an ink line between them; no id: plain body */
export const stroke = (pts, r, o = {}) => {
  const n = pts.length, per = o.per || 4, cr = n > 2 ? new THREE.CatmullRomCurve3(pts.map(V), false, 'centripetal') : null, N = n > 2 ? (n - 1) * per : 1, S = [];
  for (let i = 0; i <= N; i++) { const t = i / N, f = t * (n - 1), a = min(n - 2, f | 0), k = f - a, p = cr ? cr.getPoint(t) : V(pts[i ? 1 : 0]), q = k * k * (3 - 2 * k); S.push(p.x, p.y, p.z, Array.isArray(r) ? r[a] + (r[a + 1] - r[a]) * q : r); }
  return { S, ...o };
};
/** an egg: centre, radii, turn */
export const lump = (c, r, rot = [0, 0, 0], o = {}) => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)).transpose().elements; return { c, r, m, ...o }; };
const dist = (s, x, y, z) => {
  if (s.S) { const S = s.S; let d = 1e9; for (let i = 0; i + 7 < S.length; i += 4) { const ax = S[i], ay = S[i + 1], az = S[i + 2], bx = S[i + 4] - ax, by = S[i + 5] - ay, bz = S[i + 6] - az, px = x - ax, py = y - ay, pz = z - az; const h = max(0, min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1e-9))); const e = sqrt((px - bx * h) ** 2 + (py - by * h) ** 2 + (pz - bz * h) ** 2) - (S[i + 3] + (S[i + 7] - S[i + 3]) * h); if (e < d) d = e; } return d; }
  const { c, r, m } = s, X = x - c[0], Y = y - c[1], Z = z - c[2], a = (m[0] * X + m[4] * Y + m[8] * Z), b = (m[1] * X + m[5] * Y + m[9] * Z), q = (m[2] * X + m[6] * Y + m[10] * Z);
  const k0 = sqrt((a / r[0]) ** 2 + (b / r[1]) ** 2 + (q / r[2]) ** 2), k1 = sqrt((a / r[0] ** 2) ** 2 + (b / r[1] ** 2) ** 2 + (q / r[2] ** 2) ** 2); return k1 < 1e-9 ? -min(...r) : k0 * (k0 - 1) / k1;
};
const hull = s => { // a ball round each shape, so far away shapes cost one distance
  if (s.c) return [...s.c, max(...s.r)]; const S = s.S, c = [0, 0, 0]; let n = S.length / 4, R = 0; for (let i = 0; i < S.length; i += 4) for (let a = 0; a < 3; a++) c[a] += S[i + a] / n; for (let i = 0; i < S.length; i += 4) R = max(R, sqrt((S[i] - c[0]) ** 2 + (S[i + 1] - c[1]) ** 2 + (S[i + 2] - c[2]) ** 2) + S[i + 3]); return [...c, R];
};
const smin = (a, b, k) => { const h = max(0, k - abs(a - b)) / k; return min(a, b) - h * h * k * .25; };
/** shapes -> geometry. o.melt: how far bodies flow together, o.cell: size of the net, o.groove: depth of the fold between neighbours */
export function sculpt(shapes, o = {}) {
  const key = JSON.stringify([shapes, o]);
  const { melt = .014, cell = .0089, groove = .004, line = .0016 } = o, bodies = shapes.filter(s => s.id == null), digits = shapes.filter(s => s.id != null), out = { p: 0, q: 0 }, hb = bodies.map(hull), hd = digits.map(hull), near = (H, x, y, z) => sqrt((x - H[0]) ** 2 + (y - H[1]) ** 2 + (z - H[2]) ** 2) - H[3];
  const field = (x, y, z) => { // bodies melt; digits melt into the body but only touch each other
    let b = 1e9, ev = 1e9, od = 1e9; for (let i = 0; i < bodies.length; i++) { const s = bodies[i], k = s.melt || melt; if (b > 1e8) b = dist(s, x, y, z); else if (near(hb[i], x, y, z) < b + k) b = smin(b, dist(s, x, y, z), k); } for (let i = 0; i < digits.length; i++) { const s = digits[i]; if (near(hd[i], x, y, z) > min(ev, od) + .025) continue; const d = dist(s, x, y, z); if (s.id & 1) od = min(od, d); else ev = min(ev, d); }
    const g = min(ev, od); if (g > 1e8) { out.p = 1; out.q = 0; return b; }
    out.p = ev - od; const own = max(0, min(1, (b - g) / .010 + .35)); out.q = own; const w = abs(out.p) / .007, f = ev > 1e8 || od > 1e8 ? 0 : w < 1 ? groove * own * (1 - w) * (1 - w) : 0; return smin(b, g, melt) + f;
  };
  press.field = field; if (cache.has(key)) return cache.get(key).clone();
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const s of shapes) if (s.S) for (let i = 0; i < s.S.length; i += 4) for (let a = 0; a < 3; a++) { lo[a] = min(lo[a], s.S[i + a] - s.S[i + 3]); hi[a] = max(hi[a], s.S[i + a] + s.S[i + 3]); } else { const R = max(...s.r); for (let a = 0; a < 3; a++) { lo[a] = min(lo[a], s.c[a] - R); hi[a] = max(hi[a], s.c[a] + R); } }
  const n = [0, 1, 2].map(a => ceil((hi[a] - lo[a]) / cell) + 5), o0 = lo.map(v => v - cell * 2), [nx, ny, nz] = n, F = new Float32Array(nx * ny * nz).fill(1e3), B = 4, at = (i, j, k) => i + nx * (j + ny * k);
  for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let I = 0; I < nx; I += B) { const d = field(o0[0] + (I + B / 2) * cell, o0[1] + (J + B / 2) * cell, o0[2] + (K + B / 2) * cell), far = abs(d) > cell * B * 1.25 + melt; for (let k = K; k < min(nz, K + B); k++) for (let j = J; j < min(ny, J + B); j++) for (let i = I; i < min(nx, I + B); i++) F[at(i, j, k)] = far ? d : field(o0[0] + i * cell, o0[1] + j * cell, o0[2] + k * cell); }
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], No = [], U = [], ix = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float32Array(8), h = cell * .35;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let s = 0; for (let c = 0; c < 8; c++) { v[c] = F[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (v[c] < 0) s++; } if (!s || s === 8) continue;
    let x = 0, y = 0, z = 0, m = 0; for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; m++; }
    x = o0[0] + (i + x / m) * cell; y = o0[1] + (j + y / m) * cell; z = o0[2] + (k + z / m) * cell; let gx, gy, gz;
    for (let r = 0; r < 2; r++) { const d = field(x, y, z); gx = field(x + h, y, z) - field(x - h, y, z); gy = field(x, y + h, z) - field(x, y - h, z); gz = field(x, y, z + h) - field(x, y, z - h); const l = sqrt(gx * gx + gy * gy + gz * gz) || 1; gx /= l; gy /= l; gz /= l; if (r < 1) { x -= gx * d * .95; y -= gy * d * .95; z -= gz * d * .95; } }
    field(x, y, z); id[at(i, j, k)] = P.length / 3; P.push(x, y, z); No.push(gx, gy, gz); U.push(max(-.02, min(.02, out.p)) / line, out.q);
  }
  const quad = (a, b, c, d, f) => { if (min(a, b, c, d) < 0) return; if (f) ix.push(a, b, c, a, c, d); else ix.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = F[at(i, j, k)] < 0;
    if (a !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], a);
    if (a !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], a);
    if (a !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], a); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(No, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(ix); g.userData.sculpt = true; cache.set(key, g); return g.clone();
}
/** pushes points onto the surface of the last thing sculpted, so stitches and marks lie on it */
export const press = (pts, lift = .0014) => pts.map(p => { let [x, y, z] = p; const f = press.field, h = .001; for (let i = 0; i < 8; i++) { const d = f(x, y, z) - lift, a = f(x + h, y, z) - f(x - h, y, z), b = f(x, y + h, z) - f(x, y - h, z), c = f(x, y, z + h) - f(x, y, z - h), l = sqrt(a * a + b * b + c * c) || 1; x -= a / l * d; y -= b / l * d; z -= c / l * d; } return [x, y, z]; });
