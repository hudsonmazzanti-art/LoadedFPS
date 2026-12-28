// Levels: which zone is where, the doors between them, and the light that shows the way. See LEVELS.md.
import * as THREE from 'three';
import { PAL } from '../config.js';
import { mul, lin, three } from './kit.js';
import { BR, GOLD } from './props.js';
const TAU = Math.PI * 2, C = .5;

// flood every zone from its start with the doors shut, then let the labels grow over walls and furniture
export function zoneMap(b, zones, colliders) {
  const W = Math.ceil((b.maxX - b.minX) / C), H = Math.ceil((b.maxZ - b.minZ) / C), z = new Int8Array(W * H).fill(-1), wall = new Uint8Array(W * H), q = [], I = v => Math.max(0, Math.min(W - 1, Math.floor((v - b.minX) / C))), J = v => Math.max(0, Math.min(H - 1, Math.floor((v - b.minZ) / C)));
  for (const c of colliders) if (c.maxY > 2 && c.minY < 1.2) for (let j = J(c.minZ); j <= J(c.maxZ - .01); j++) for (let i = I(c.minX); i <= I(c.maxX - .01); i++) wall[j * W + i] = 1;
  const seed = (x, y, n) => { const k = J(y) * W + I(x); if (z[k] < 0) { z[k] = n; q.push(k); } }; zones.forEach((o, n) => { seed(o.start.x, o.start.z, n); for (const s of o.spawnPoints) seed(s[0], s[1], n); });
  const grow = (over, a = 0) => { for (; a < q.length; a++) { const k = q[a], i = k % W, j = (k / W) | 0; for (const [u, v] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const n = v * W + u; if (u < 0 || v < 0 || u >= W || v >= H || z[n] >= 0 || (!over && wall[n])) continue; z[n] = z[k]; q.push(n); } } };
  grow(false); const raw = z.slice(); grow(true); const at = (x, y) => z[J(y) * W + I(x)];
  at.face = (x, y, a, b) => { for (let s = 0; s < 2.6; s += .3) { const k = raw[J(y + b * s) * W + I(x + a * s)]; if (k >= 0) return k; } return at(x, y); }; return at; // a wall belongs to the room it looks into
}

// a pair of padded casino doors. Each leaf folds up against its own jamb, so it needs no room to swing
export function buildGates(K, gates, colliders) {
  return gates.map((g, i) => {
    const { x, z, w, h } = g, ry = g.axis === 'z' ? Math.PI / 2 : 0, cs = Math.cos(ry), sn = Math.sin(ry), px = x + cs * (w / 2 + .3), pz = z - sn * (w / 2 + .3), L = w / 2, G = 5 + i;
    let t = .4; for (const c of colliders) if (c.minY < 1 && c.maxY > 2 && px > c.minX && px < c.maxX && pz > c.minZ && pz < c.maxZ) t = Math.max(t, Math.min(1.4, ry ? c.maxX - c.minX : c.maxZ - c.minZ));
    for (const s of [-1, 1]) { const n = `gate${i}${s < 0 ? 'a' : 'b'}`; K.batch(n, { origin: [x + cs * s * L, 0, z - sn * s * L], ry }); K.use(n, () => K.at(-s * L / 2, 0, 0, 0, () => {
      K.box(0, .03, 0, L - .02, h - .05, .14, [mul(PAL.red, .55), PAL.red], { b: .05, gloss: .12 }); const seam = -s * (L / 2 - .07); K.box(seam, .03, 0, .12, h - .05, .2, BR, { b: .04, gloss: .85 });
      for (const f of [-1, 1]) { const Z = f * .08; K.box(0, .12, Z, L - .34, .42, .05, BR, { b: .015, gloss: .85 }); K.box(0, .74, Z, L - .5, .9, .06, [mul(PAL.wine, .8), PAL.wine], { b: .025 }); K.box(0, 1.76, Z, L - .5, h - 2.0, .06, [mul(PAL.wine, .8), PAL.wine], { b: .025 });
        for (let a = 0; a < 3; a++) for (let k = 0; k < 2; k++) K.ball((a - 1) * (L - .9) / 2.4, .98 + k * .42, f * .12, .05, GOLD, { seg: 6, vseg: 4, gloss: .8 });
        const R = Math.min(.44, L * .24), y = 1.76 + (h - 2.0) / 2; K.add(three(new THREE.CylinderGeometry(R, R, .05, 24)), 0, y, f * .11, '#ffcf80', { rx: Math.PI / 2, glow: .85 }); K.torus(0, y, f * .13, R, .06, BR, { stand: true, seg: 18, tseg: 5, gloss: .85 });
        { const S = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + Math.PI / 2, r = (k & 1 ? .42 : .92) * R; k ? S.lineTo(Math.cos(a) * r, Math.sin(a) * r) : S.moveTo(Math.cos(a) * r, Math.sin(a) * r); } K.extrude(S, .03, 0, y, f > 0 ? .13 : -.16, PAL.red); }
        K.torus(seam - Math.sign(seam) * .2, 1.62, f * .15, .15, .035, GOLD, { stand: true, seg: 14, gloss: .9 }); } })); }
    K.at(x, 0, z, ry, () => { const X = w / 2 + .16, Y = h + .16; for (const f of [-1, 1]) { const Z = f * (t / 2 + .14); K.bulbLine([[-X, .3, Z], [-X, Y, Z], [X, Y, Z], [X, .3, Z]], .34, .062, ['#ffc65a', '#ff8a5a'], { group: G }); K.halo(0, h * .5, f * (t / 2 + .5), w * .75, '#ffb040', .32, G); } });
    const long = w / 2, thick = t / 2, box = { minX: x - (ry ? thick : long), maxX: x + (ry ? thick : long), minY: 0, maxY: h, minZ: z - (ry ? long : thick), maxZ: z + (ry ? long : thick) };
    return { i, x, z, w, h, t, ry, axis: g.axis, box, open: false, k: 0, v: 0, lit: .12, way: false };
  });
}

// one additive mesh, moved to whichever door is next: light in the doorway and chevrons on the floor that run toward it
export class Way {
  constructor(group) {
    const pos = [], col = [], idx = [], c = lin(PAL.mustard), o = lin(PAL.orange), quad = (a, al, k = c) => { const n = pos.length / 3; a.forEach((p, i) => { pos.push(...p); col.push(...k, al[i]); }); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); };
    for (const s of [-1, 1]) quad([[-.5, .03, .12 * s], [.5, .03, .12 * s], [.5, .92, .12 * s], [-.5, .92, .12 * s]], [.62, .62, 0, 0], s > 0 ? c : o);
    const N = pos.length / 3; this.n = N;
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) quad([[0, 0, 0], [s * .5, 0, .45], [s * .5, 0, .8], [0, 0, .35]], [1, 1, 1, 1]);
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 4)); g.setIndex(idx);
    this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, forceSinglePass: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -4 })); this.m.frustumCulled = false; this.m.renderOrder = 4; this.m.visible = false; this.m.name = 'way'; group.add(this.m);
  }
  aim(G, from) { this.G = G; if (!G) return; const m = this.m; m.position.set(G.x, 0, G.z); this.s = (G.ry ? from.x - G.x : from.z - G.z) < 0 ? -1 : 1; m.rotation.y = G.ry + (this.s < 0 ? Math.PI : 0); }
  update(t, k) {
    const G = this.G, m = this.m; m.visible = !!G && k > .01; if (!m.visible) return; const P = this.g.attributes.position, A = this.g.attributes.color, Q = 1.25;
    for (let i = 0; i < 8; i++) { P.setX(i, [-1, 1, 1, -1][i % 4] * G.w * .5); P.setY(i, i % 4 > 1 ? G.h * .95 : .03); A.setW(i, i % 4 > 1 ? 0 : (.42 + .12 * Math.sin(t * 5)) * k); }
    for (let i = 0; i < 4; i++) { const u = ((t * .55 + i / 4) % 1), z = G.t / 2 + .5 + (1 - u) * 5.2, a = Math.sin(u * Math.PI) * .85 * k; for (const j of [0, 1]) { const n = this.n + (i * 2 + j) * 4, s = j ? 1 : -1; [[0, 0], [s * .62, .5], [s * .62, 1], [0, .5]].forEach(([x, d], q) => { P.setXYZ(n + q, x * Q, .05, z + d * Q); A.setW(n + q, a); }); } }
    P.needsUpdate = A.needsUpdate = true;
  }
  dispose() { this.g.dispose(); this.m.material.dispose(); }
}
