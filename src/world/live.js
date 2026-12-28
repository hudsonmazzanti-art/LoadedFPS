// The part of a room that lives while you play: things that react when shot, set pieces that move and carry you, and a level's own twist.
// Built from K.reacts and K.movers (kit.js). A room file may also return spins: [{ x, z, r, y0, y1, w }] (turning floors) and live(g, dt, t, S, live).
import * as THREE from 'three';
import { PAL } from '../config.js';
const p = new THREE.Vector3(), q = new THREE.Vector3(), O = { x: 0, y: 0, z: 0, ry: 0 }, P0 = { x: 0, y: 0, z: 0, ry: 0 }, rnd = (a, b) => a + Math.random() * (b - a);
// how: what happens to the picture. back: seconds until it is whole again. pay: chips the first time
const KINDS = {
  glass:   { how: 'gone', sfx: 'w_glass', col: '#ffe9b8', bits: 0 },
  globe:   { how: 'gone', sfx: 'w_lamp', col: '#ffd58a', bits: 0, spark: 1 },
  lamp:    { how: 'dark', sfx: 'w_lamp', col: '#ffd58a', bits: 0, spark: 1 },
  slot:    { how: 'flash', sfx: 'w_slot', col: PAL.mustard, bits: 10, pay: 4, cool: 1.2 },
  bell:    { how: 'flash', sfx: 'w_ding', col: PAL.mustard, bits: 0, cool: .12, tune: 1 },
  piano:   { how: 'flash', sfx: 'w_piano', col: PAL.cream, bits: 6, cool: .12, tune: 1 },
  drum:    { how: 'flash', sfx: 'w_drum', col: PAL.cream, bits: 0, cool: .1 },
  balloon: { how: 'gone', sfx: 'w_pop', col: PAL.pink, bits: 14, back: 25 },
  duck:    { how: 'gone', sfx: 'w_ding', col: PAL.mustard, bits: 8, back: 5, pay: 2, tune: 1 },
  bubble:  { how: 'gone', sfx: 'w_bubble', col: '#9ff5ea', bits: 0, back: 12 },
  crate:   { how: 'gone', sfx: 'w_crate', col: '#c98a4a', bits: 12, spark: 1 },
  sign:    { how: 'flash', sfx: 'w_lamp', col: PAL.mustard, bits: 4, cool: .4 },
};
const TUNE = [1, 1.125, 1.25, 1.5, 1.667, 2, 1.667, 1.5, 1.25, 1.125];

export class Live {
  constructor(W, K, def) { this.W = W; this.K = K; this.def = def; this.t = 0; this.S = def.state || {}; this.list = K.reacts; this.movers = K.movers; this.spins = def.spins || []; this.wait = []; this.note = 0; this.last = 0; this.broke = 0;
    for (const m of this.movers) { m.path(0, O); m.o = { x: O.x, y: O.y, z: O.z, ry: O.ry || 0 }; } this.pose(); }
  pose() { for (const m of this.movers) { const M = this.K.meshes?.[m.name]; if (M) { M.position.set(m.x + m.o.x, m.y + m.o.y, m.z + m.o.z); M.rotation.y = m.o.ry; } for (let i = 0; i < m.box.length; i++) { const b = m.box[i], s = m.src[i]; b.minX = s.minX + m.o.x; b.maxX = s.maxX + m.o.x; b.minY = s.minY + m.o.y; b.maxY = s.maxY + m.o.y; b.minZ = s.minZ + m.o.z; b.maxZ = s.maxZ + m.o.z; } } }
  update(g, dt) {
    if (!(dt > 0)) return; this.t += dt; const t = this.t, S = this.S, P = g.player; this.def.live?.(g, dt, t, S, this);
    for (const m of this.movers) { P0.x = m.o.x; P0.y = m.o.y; P0.z = m.o.z; O.x = O.y = O.z = O.ry = 0; m.path(t, O, S); const dx = O.x - P0.x, dy = O.y - P0.y, dz = O.z - P0.z; 
      this.carry(m, P, dx, dy, dz); for (const e of g.enemies) if (!e.hover && !e.dead) this.carry(m, e, dx, dy, dz); m.o.x = O.x; m.o.y = O.y; m.o.z = O.z; m.o.ry = O.ry || 0; }
    if (this.movers.length) { this.pose(); for (const e of g.enemies) if (!e.hover && !e.dead) this.round(e, dt); }
    for (const s of this.spins) { this.turn(s, P, dt); for (const e of g.enemies) if (!e.hover && !e.dead && e.seen && e.d < 13) this.turn(s, e, dt * .7); /* far away they lean into it, or the slow ones would walk on the spot */ }
    for (const r of this.list) if (r.mesh) { const M = this.K.meshes[r.mesh].position; r.x = M.x; r.y = M.y + (r.oy || 0); r.z = M.z; }
    for (let i = this.wait.length - 1; i >= 0; i--) { const r = this.wait[i]; if ((r.off -= dt) > 0) continue; this.restore(r); this.wait.splice(i, 1); }
  }
  carry(m, b, dx, dy, dz) { if (!b.grounded || !b.vel) return; const A = b.pos; for (const c of m.box) if (Math.abs(A.y - c.maxY) < .16 && A.x > c.minX - .25 && A.x < c.maxX + .25 && A.z > c.minZ - .25 && A.z < c.maxZ + .25) { A.x += dx; A.y += dy; A.z += dz; b.rode = this.t; return; } }
  // the paths guests walk do not know about moving things: whoever is stuck against one slips along it to the nearer corner
  round(e, dt) { const A = e.pos, R = e.r + .14; if (e.slipT > 0) e.slipT -= dt; for (const m of this.movers) for (const c of m.box) { if (A.y > c.maxY - .1 || A.y + 1 < c.minY) continue; const x = A.x - (c.minX + c.maxX) / 2, z = A.z - (c.minZ + c.maxZ) / 2, w = (c.maxX - c.minX) / 2 + R, d = (c.maxZ - c.minZ) / 2 + R; if (Math.abs(x) > w || Math.abs(z) > d) continue;
    const s = w - Math.abs(x) < d - Math.abs(z); if (!(e.slipT > 0) || s !== e.slipS) { e.slipX = s ? 0 : x < 0 ? -1 : 1; e.slipZ = s ? z < 0 ? -1 : 1 : 0; e.slipS = s; } else if (e.wall && e.slipT < .25) { e.slipX *= -1; e.slipZ *= -1; } e.slipT = .35; return; } }
  turn(s, b, dt) { const A = b.pos, x = A.x - s.x, z = A.z - s.z, d = x * x + z * z; if (!b.grounded || d > s.r * s.r || A.y < s.y0 || A.y > s.y1) return; const a = (typeof s.w === 'function' ? s.w(this.S) : s.w) * dt, c = Math.cos(a), n = Math.sin(a); A.x = s.x + x * c + z * n; A.z = s.z - x * n + z * c; }
  // ---------------------------------------------------------------- shooting things
  /** a bullet went from o along d for len metres: the first few things it touched */
  shot(g, o, d, len, size = .06) { let n = 0; for (const r of this.list) { if (r.off > 0 || r.off < 0) continue; const x = r.x - o.x, y = r.y - o.y, z = r.z - o.z, k = x * d.x + y * d.y + z * d.z, R = r.r + size; if (k < 0 || k > len + r.r) continue; if (x * x + y * y + z * z - k * k > R * R) continue; this.hit(g, r); if (++n > 3) break; } }
  fly(g, at, vel, dt) { const l = vel.length(); if (l < 2) return; this.shot(g, at, q.copy(vel).divideScalar(l), l * dt, .16); }
  blast(g, at, R) { let n = 0; for (const r of this.list) { if (r.off) continue; const x = r.x - at.x, y = r.y - at.y, z = r.z - at.z, k = R + r.r * .5; if (x * x + y * y + z * z < k * k) { this.hit(g, r); if (++n > 7) break; } } }
  hit(g, r) {
    const k = KINDS[r.kind] || KINDS.glass, col = r.col || k.col; p.set(r.x, r.y, r.z); this.broke++;
    if (this.t - this.last > .03 || k.tune) { this.last = this.t; g.sfx(k.sfx, p, r.vol || .8, k.tune ? TUNE[this.note++ % TUNE.length] : r.pitch || rnd(.92, 1.12)); }
    g.fx.sparkle(p, col); if (k.spark) g.fx.smoke(p, .35); const bits = r.bits ?? k.bits, pay = r.pay ?? k.pay; if (bits) g.fx.confetti(p, g.lowEnd ? bits >> 1 : bits); if (pay && !r.paid && g.state === 'fight') { r.paid = true; g.dumpChips(p, pay, 1 + g.wave * .25); }
    r.on?.(g, r, this); if (k.how === 'flash') { this.glow(r, 1); r.off = k.cool; this.wait.push(r); return; }
    this.hide(r, k.how === 'dark'); const back = r.back ?? k.back; if (back) { r.off = back; this.wait.push(r); } else r.off = -1;
  }
  each(r, attr, f) { for (const [n, a, b] of r.parts) { const m = this.K.meshes[n], A = m?.geometry.attributes[attr]; if (!A) continue; f(A, a, b, n); A.addUpdateRange(a * A.itemSize, (b - a) * A.itemSize); A.needsUpdate = true; } }
  bulbs(r, on) { const A = this.K.meshes.bulbs?.geometry.attributes.iP; if (!A || r.bulbs[1] <= r.bulbs[0]) return; r.bw ||= []; for (let i = r.bulbs[0]; i < r.bulbs[1]; i++) { const w = A.getW(i); if (on) A.setW(i, r.bw[i - r.bulbs[0]]); else { r.bw[i - r.bulbs[0]] = w; A.setW(i, 0); } } A.addUpdateRange(r.bulbs[0] * 4, (r.bulbs[1] - r.bulbs[0]) * 4); A.needsUpdate = true; }
  hide(r, dark) { r.keep = []; if (r.mesh) { this.K.meshes[r.mesh].visible = false; return; } this.bulbs(r, false); if (dark) this.each(r, 'aC', (A, a, b) => { r.keep.push(A.array.slice(a * 4, b * 4)); for (let i = a; i < b; i++) if (A.array[i * 4 + 3] > 40) { A.array[i * 4] *= .45; A.array[i * 4 + 1] *= .4; A.array[i * 4 + 2] *= .4; A.array[i * 4 + 3] = 0; } });
    else this.each(r, 'position', (A, a, b) => { if (r.back ?? KINDS[r.kind].back) r.keep.push(A.array.slice(a * 3, b * 3)); A.array.fill(-99, a * 3, b * 3); }); r.dark = dark; }
  glow(r, on) { r.keep = []; if (r.mesh) return; r.lit = true; this.each(r, 'aC', (A, a, b) => { r.keep.push(A.array.slice(a * 4, b * 4)); for (let i = a; i < b; i++) A.array[i * 4 + 3] = Math.min(255, A.array[i * 4 + 3] + 120); }); }
  restore(r) { r.off = 0; if (r.mesh) { this.K.meshes[r.mesh].visible = true; return; } let i = 0; if (r.lit || r.dark) { this.each(r, 'aC', (A, a) => A.array.set(r.keep[i++], a * 4)); if (r.dark) this.bulbs(r, true); } else { this.each(r, 'position', (A, a) => A.array.set(r.keep[i++], a * 3)); this.bulbs(r, true); } r.lit = r.dark = false; r.keep = null; }
}
