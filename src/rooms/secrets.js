// Hiding places. One in every room, never announced: a cracked wall that sheds dust, a portrait that watches you, a bookcase with one golden book, a cabin that rattles.
// Shoot, slash, dash into or tap it. A chest hops out.
import * as THREE from 'three';
import { PAL } from '../config.js';
import { SPOTS } from './spots.js';
import { crackGeo, holeGeo, nicheMat, portrait } from './models.js';
import { ease, rnd, pick } from './index.js';
const V = () => new THREE.Vector3(), a = V(), b = V();
const HOLE = { crack: [1.45, 2.05, 0, true], painting: [1.14, 1.42, 1.04, false], bookcase: [1.42, 2.2, 0, false] };

export class Secrets {
  constructor(R) { this.R = R; this.g = R.g; this.s = null; this.bits = []; }
  clear() { const s = this.s; for (const q of this.bits) this.R.free(q.m); this.bits.length = 0; if (!s) return; this.R.remove(s.th); for (const m of s.props) this.R.free(m); s.o.removeFromParent(); for (const m of s.own) m.geometry.dispose(); this.s = null; }
  near(x, z) { const s = this.s; return !!s && Math.hypot(s.th.x - x, s.th.z - z) < 1.6; }
  load(map) { this.clear(); if (!map || map.boss) return; const L = SPOTS[map.id]; let at = L ? pick(L) : null; if (this.force) at = this.force(map, L) || at; if (!at) at = this.edge(); if (at) this.build(...at); }
  /** no wall to hide in: a place for a cabin with its back to the edge, where it blocks nobody */
  edge() {
    const g = this.g, S = g.space, B = S.b, W = g.world, s0 = W.playerSpawn, ok = (x, z) => x > B.minX && x < B.maxX && z > B.minZ && z < B.maxZ && S.hgt[S.idx(x, z)] < .1 && S.dist[S.idx(x, z)] < 1e8, out = []; S.last = -1; S.flood(s0.x, s0.z, 0);
    for (const [dx, dz, y] of [[1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2], [0, 1, 0], [0, -1, Math.PI]]) for (let x = B.minX + .3; x < B.maxX; x += .6) for (let z = B.minZ + .3; z < B.maxZ; z += .6) { if (ok(x + dx * .9, z + dz * .9)) continue; let f = true; for (let i = 0; i < 6 && f; i++) for (let j = -2; j <= 2 && f; j++) f = ok(x + dx * (.3 - i * .6) - dz * j * .6, z + dz * (.3 - i * .6) + dx * j * .6); if (!f || W.spawnPoints.concat(W.machines.map(m => m.front)).some(p => Math.hypot(p.x - x, p.z - z) < 2.6) || Math.hypot(s0.x - x, s0.z - z) < 6 || W.pads.some(p => Math.hypot(p.x - x, p.z - z) < p.r + 2)) continue; out.push([x + dx * .45, z + dz * .45, y, 'cabin']); }
    S.last = -1; return out.length ? pick(out) : null;
  }
  build(x, z, yaw, kind) {
    const g = this.g, o = new THREE.Group(), s = this.s = { kind, x, z, yaw, o, t: 0, st: 'shut', hits: 0, props: [], own: [], wait: rnd(1, 3), dx: Math.sin(yaw), dz: Math.cos(yaw) }, P = (k, to = o) => { const m = this.R.prop(k, to); s.props.push(m); return m; }, O = (geo, mat, to = o) => { const m = new THREE.Mesh(geo, mat); s.own.push(m); to.add(m); return m; };
    o.position.set(x, 0, z); o.rotation.y = yaw; g.scene.add(o); const flat = this.flat ||= new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), h = HOLE[kind]; let cy = 1.15, r = .75;
    if (h) { const M = this.niche ||= nicheMat(); M.uniforms.uB.value.set(h[0], h[1], kind === 'painting' ? .9 : 1.25, h[2]); s.hole = O(holeGeo(...h), M); s.hole.position.z = -.022; s.hole.visible = false;
      s.rim = O(holeGeo(h[0] + .16, h[1] + (h[2] ? .16 : .08), h[2] ? h[2] - .08 : 0, h[3]), this.ink ||= new THREE.MeshBasicMaterial({ color: '#1d0f0c', side: THREE.DoubleSide })); s.rim.position.z = -.015; s.rim.visible = false; }
    if (kind === 'crack') { s.c = O(crackGeo(), flat); s.c.position.set(0, 1.18, -.03); }
    if (kind === 'painting') { cy = 1.75; const f = s.f = new THREE.Group(), pic = this.pic ||= new THREE.MeshBasicMaterial({ map: portrait() }); o.add(f); f.position.set(0, 2.55, -.04); s.sw = new THREE.Group(); f.add(s.sw); s.sw.position.y = -.8; P('frame', s.sw); O(new THREE.PlaneGeometry(1.33, 1.61).rotateY(Math.PI), pic, s.sw).position.z = -.035; s.eyes = P('pupils', s.sw); s.eyes.position.set(0, 0, -.05); f.rotation.z = s.tilt = pick([-1, 1]) * .1; }
    if (kind === 'bookcase') { s.f = new THREE.Group(); o.add(s.f); P('bookcase', s.f); s.book = P('goldbook', s.f); s.book.position.set(.11, 1.2, -.19); s.book.rotation.x = -.12; }
    if (kind === 'cabin') { P('cabin'); s.door = P('cabindoor'); s.door.position.set(-.66, 0, -.52); const hw = .85, hd = .5, along = Math.abs(s.dx) > .5, box = s.box = { minX: x - (along ? hd : hw), maxX: x + (along ? hd : hw), minY: 0, maxY: 2.5, minZ: z - (along ? hw : hd), maxZ: z + (along ? hw : hd) }; g.world.colliders.push(box); g.space.opened(box); cy = 1.3; r = .8; }
    const d = kind === 'cabin' ? .55 : .1; s.th = this.R.add({ x: x - s.dx * d, y: cy, z: z - s.dz * d, r, range: 22, dash: kind === 'cabin' ? 1.25 : 1.15, tap: 9, act: how => this.hit(how) });
  }
  hit(how) {
    const s = this.s, g = this.g; if (!s || s.st !== 'shut' || g.time < (s.hitT || 0)) return; s.hitT = g.time + .12; s.hits += how === 'shot' ? 1 : 2; s.shake = 1; const p = s.th; g.fx.smoke(a.set(p.x, p.y, p.z), .7); g.sfx(s.kind === 'crack' ? 'foe_thud' : 'foe_clack', p, .8, 1.2); if (s.hits >= 2) this.open();
  }
  open() {
    const s = this.s, g = this.g, p = s.th; s.st = 'open'; s.t = 0; p.off = true; this.R.tally.secrets++; if (s.hole) { s.hole.visible = s.rim.visible = true; } g.sfx('foe_smash', p, 1); g.sfx('hand_up', null, .8, 1.15); g.shakeAt(p, .9); g.buzz(45); if (!g.once('secret', 'A secret! Every room hides one')) g.ui.toast('You found a secret', 'gold'); g.world.pulse(.8);
    if (s.kind === 'crack') { s.c.visible = false; g.sfx('explode', p, .6, 1.3); for (let i = 0; i < 9; i++) { const m = this.R.prop('brick'), u = rnd(-.6, .6); m.position.set(p.x - s.dz * u, rnd(.4, 2), p.z + s.dx * u); m.scale.setScalar(rnd(.6, 1.5)); this.bits.push({ m, t: 0, v: new THREE.Vector3(-s.dx * rnd(2, 5) + rnd(-1.5, 1.5), rnd(1, 4.5), -s.dz * rnd(2, 5) + rnd(-1.5, 1.5)), w: rnd(-9, 9) }); } for (let i = 0; i < 4; i++) g.fx.smoke(a.set(p.x + rnd(-.5, .5), rnd(.3, 2), p.z + rnd(-.5, .5)), 1.5); }
    else if (s.kind === 'bookcase') g.sfx('foe_slide', p, 1, .7);
  }
  update(dt) {
    const s = this.s, g = this.g; for (let i = this.bits.length - 1; i >= 0; i--) { const q = this.bits[i]; q.t += dt; q.v.y -= 15 * dt; q.m.position.addScaledVector(q.v, dt); if (q.m.position.y < .06) { q.m.position.y = .06; q.v.y = Math.abs(q.v.y) * .3; q.v.x *= .6; q.v.z *= .6; q.w *= .5; } q.m.rotation.x += q.w * dt; q.m.rotation.z += q.w * .7 * dt; if (q.t > 1.3) q.m.scale.multiplyScalar(Math.max(0, 1 - dt * 6)); if (q.t > 1.8) { this.R.free(q.m); this.bits.splice(i, 1); } }
    if (!s) return; const p = g.player.pos, th = s.th, l = Math.hypot(th.x - p.x, th.z - p.z); s.t += dt; s.o.visible = l < 45; if (!s.o.visible) return; s.shake = Math.max(0, (s.shake || 0) - dt * 4); const sh = Math.sin(s.t * 60) * s.shake;
    if (s.st === 'shut') {
      if (s.eyes) { const x = p.x - th.x, z = p.z - th.z, side = (x * -s.dz + z * s.dx) / (l || 1); s.eyes.position.x = Math.max(-1, Math.min(1, side * -1.4)) * -.045; s.eyes.position.y = .03 + (l < 3 ? -.03 : .0); s.f.rotation.z = s.tilt + sh * .12; }
      if (s.book) s.book.position.z = -.19 - .03 * Math.sin(s.t * 2) + sh * .02; if (s.c) s.c.scale.setScalar(1 + s.hits * .14); if (s.door) s.door.rotation.y = s.rat > 0 ? Math.sin(s.t * 45) * .05 * (s.rat -= dt) * 3 : 0;
      if (l < 11 && (s.wait -= dt) <= 0) { s.wait = rnd(3.5, 6); if (!g.space.los(p.x, p.y + 1.6, p.z, th.x - s.dx * .3, 1.4, th.z - s.dz * .3)) return; if (s.kind === 'crack') { g.fx.smoke(a.set(th.x - s.dx * .15, 1.1, th.z - s.dz * .15), .5); g.sfx('foe_creak', th, .3, 1.5); } else if (s.kind === 'cabin') { s.rat = .45; g.sfx('foe_clack', th, .35); } else { g.fx.sparkle(a.set(th.x - s.dx * .3, s.kind === 'bookcase' ? 1.45 : 1.8, th.z - s.dz * .3), PAL.mustard); g.sfx('sparkle', th, .25, 1.4); } } return; }
    const k = s.t; if (s.kind === 'painting' && s.f.visible) { if (k < .3) s.f.rotation.z = s.tilt + Math.sign(s.tilt) * 1.25 * ease(k / .3); else { const q = k - .3; s.f.position.y = 2.55 - 9 * q * q; s.f.position.z = -.04 - q * .8; s.f.rotation.x = -q * 1.2; if (s.f.position.y < .75) { s.f.visible = false; g.sfx('foe_clack', th, 1, .7); g.fx.smoke(a.set(th.x - s.dx * .3, .3, th.z - s.dz * .3), 1.2); } } }
    if (s.kind === 'bookcase' && s.f.visible) { const q = Math.min(1, k / .85); s.f.position.y = -2.5 * q * q; s.f.position.x = Math.sin(k * 50) * .02; if ((s.puff = (s.puff || 0) - dt) < 0) { s.puff = .14; g.fx.smoke(a.set(th.x - s.dx * .3 - s.dz * rnd(-.7, .7), .1, th.z - s.dz * .3 + s.dx * rnd(-.7, .7)), .7); g.shakeAt(th, .15); } if (q >= 1) s.f.visible = false; }
    if (s.door) s.door.rotation.y = 2.05 * ease(k / .4);
    if (!s.paid && k > (s.kind === 'bookcase' ? .75 : .5)) { s.paid = true; const f = s.kind === 'cabin' ? 2 : 1.75, c = this.R.chests.add(Math.random() < .35 ? 'gold' : 'silver', s.x - s.dx * f, s.z - s.dz * f, { yaw: s.yaw, from: new THREE.Vector3(s.x - s.dx * .1, s.kind === 'painting' ? 1.1 : .15, s.z - s.dz * .1), y: 0, secret: true }); g.sfx('foe_boing', c, .8); g.fx.confetti(b.set(th.x - s.dx * .4, 1.6, th.z - s.dz * .4), 24); }
  }
}
