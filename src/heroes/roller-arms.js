// Big Bones' other ways to roll. roller.js owns the craps game; every attack here ends in two numbers for it:
// H.tally(x, y, at, roll) for a whole roll, H.half(x, at, roll) for one die of a pair, or loose dice that settle by themselves.
import * as THREE from 'three';
import { PAL } from '../config.js';
import { FACES, HANDS } from './roller-art.js';
import { toyMesh, toyMany, TOP_SIDES } from './roller-arms-art.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), a = V(), b = V(), c = V(), d0 = V(), h0 = V(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), M = new THREE.Matrix4(), ONE = V(1, 1, 1), TAU = Math.PI * 2;
const rnd = (l, h) => l + Math.random() * (h - l), clamp = (x, l, h) => Math.max(l, Math.min(h, x)), ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, six = () => 1 + (Math.random() * 6 | 0), G0 = 24;
export const ARMS = ['knuckles', 'tops', 'longshot', 'yoyos', 'dominoes', 'flail', 'mortar'];
const W = { knuckles: 1.5, tops: 2.4, longshot: 1.9, yoyos: 2.2, dominoes: 2, flail: 1.3, mortar: 2.4 }; // how loud a roll is. Slow weapons roll less, so each one counts for more
const flat = cfg => cfg.flat ||= { ...cfg, melee: 0, falloff: 999 };

export class Arms {
  constructor(H) { this.H = H; this.g = H.g; this.toys = []; this.pool = {}; this.many = {}; this.pull = null; this.out_ = 0; this.fl = { on: 0, w: 0, a: 0, R: 0, turn: 0, T: null }; this.C = { e: null, pr: null, far: 0, p: V() }; }

  // ------------------------------------------------------------ helpers
  /** what the crosshair is on: { e enemy, pr thing to shoot, far, p the point } */
  aim(o, d, max, grow = .2) {
    const g = this.g, w = g.space.ray(o.x, o.y, o.z, d.x, d.y, d.z, max).t, e = g.castEnemy(o, d, w, null, grow), pr = g.props.length ? g.castProp(o, d, w) : null, C = this.C, et = e.e ? e.t : 99, pt = pr ? pr.t : 99;
    C.far = Math.max(2.5, Math.min(w, et, pt)); C.e = et < 99 && et <= pt ? e.e : null; C.pr = pt < 99 && pt < et ? pr.e : null; C.p.copy(o).addScaledVector(d, C.far); return C;
  }
  take(look) { const m = this.pool[look]?.pop() || toyMesh(look); m.visible = true; this.g.scene.add(m); return m; }
  give(look, m) { m.visible = false; this.g.scene.remove(m); (this.pool[look] ||= []).push(m); }
  /** something of his that is out in the room and hits people. H.hit reads it like a die */
  toy(kind, cfg, o) {
    const g = this.g, T = { kind, hits: new Map(), n: 0, t: 0, size: 'red', even: true, count: true, p: V(), v: V(), q: new THREE.Quaternion(), roll: { cfg: flat(cfg), id: g.volleyId, hit: false, void: false, w: W[g.gun.id] ?? 1.5 }, ...o };
    T.roll.T = T; g.items.born(T); if (T.look) { T.m = this.take(T.look); T.m.scale.setScalar(.001); } this.toys.push(T); return T;
  }
  free(T) { if (T.m) this.give(T.look, T.m); if (T.line) this.give('string', T.line); }
  hurt(T, e, d, pow = 1) { T.pow = pow; return this.H.hit(T, e, d); }
  prop(T, pr, p) { const g = this.g, keep = g.volleyId; g.volleyId = T.roll.id; g.hitProp(pr, T.roll.cfg, a.copy(p)); g.volleyId = keep; T.roll.hit = true; }
  mid(e, o) { return o.set(e.pos.x, e.pos.y + e.h * .55, e.pos.z); }
  ok(e) { return !e.dead && e.spawnT > .25; }
  /** where his hand is in the room. s: 1 right, -1 left */
  hand(s, o) { const g = this.g, B = g.vm?.bits, m = B && (s > 0 ? B.handR : B.handL); if (!m) return g.muzzleWorld(o); m.getWorldPosition(o); if (!(o.lengthSq() < 99)) return g.muzzleWorld(o); return o.multiplyScalar(1.15).applyQuaternion(g.camera.quaternion).add(g.camera.position); }
  fire(id, cfg, o, d, mz) { this[id](cfg, o, d, mz); }

  // ------------------------------------------------------------ dice on the knuckles: arms like rubber hoses, a number on every punch
  knuckles(cfg) { this.toy('jab', cfg, { s: HANDS.side, cfg, cd: .05 }); HANDS.jab = 1; }
  jab(T) {
    if (T.t < .07) return false; const g = this.g, H = this.H, cam = g.camera, P = g.player, d = d0.set(0, 0, -1).applyQuaternion(cam.quaternion), o = h0.copy(cam.position), R = g.reach(T.cfg); g.items.carry(T); let e = g.castEnemy(o, d, R, null, .4).e;
    if (!e) { let best = 1e9; for (const q of g.enemies) { const l = this.ok(q) && g.inSweep(q, T.cfg, .5); if (l && l < best) { best = l; e = q; } } }
    const x = six(); HANDS.f[T.s > 0 ? 1 : 0] = x; HANDS.fT = 0; const at = V(P.pos.x - Math.sin(P.yaw) * 2.6, P.pos.y, P.pos.z - Math.cos(P.yaw) * 2.6), D = d.clone(); g.world.live?.blast(g, g.front(a, R * .55).setY(P.pos.y + 1.4), R * .45);
    if (e) {
      const l = Math.hypot(e.pos.x - o.x, e.pos.z - o.z) || 1, hx = (e.pos.x - o.x) / l, hz = (e.pos.z - o.z) / l, list = [e]; T.p.set(e.pos.x - hx * e.r, clamp(o.y + D.y * l, e.pos.y + .3, e.pos.y + e.h), e.pos.z - hz * e.r); at.set(e.pos.x, e.pos.y, e.pos.z); this.hurt(T, e, D); if (!e.cfg.boss) g.kit.push(e, P.pos.x, P.pos.z, 13, 3.2);
      for (const q of [...g.enemies]) { if (q === e || !this.ok(q)) continue; const rx = q.pos.x - at.x, rz = q.pos.z - at.z, f = rx * hx + rz * hz; if (f < -.3 || f > 3.8 || Math.abs(rx * hz - rz * hx) > q.r + 1 || Math.abs(q.pos.y - at.y) > 2) continue; list.push(q); T.p.set(q.pos.x, q.pos.y + q.h * .5, q.pos.z); this.hurt(T, q, D, .6); g.kit.push(q, at.x, at.z, 8, 3); } // he flies into the ones behind him
      g.items.swing(T.roll.cfg, list); g.hitstop = Math.max(g.hitstop, .03); g.addShake(.22); g.sfx('bones_punch', null, 1, rnd(.94, 1.08)); if (list.length > 1) g.fx.ring(a.set(at.x + hx, at.y + .1, at.z + hz), 2.4, PAL.mustard, .25);
    }
    let best = null, bk = .45; for (const q of g.props) { a.copy(q.pos).setY(q.pos.y + 1.3).sub(o); const l = a.length(), k = a.dot(D) / l - (g.bust(q) ? .3 : 0); if (l < R + 1.6 && k > bk) { bk = k; best = q; } } if (best) this.prop(T, best, a.copy(best.pos).setY(best.pos.y + 1.3));
    H.half(x, at, T.roll); return true;
  }

  // ------------------------------------------------------------ spinning tops: let go of them and they look for trouble on their own
  tops(cfg, o, d, mz) {
    const H = this.H, A = this.aim(o, d, 30), tgt = A.p.clone(), rx = c.crossVectors(d, UP).normalize().clone(), L = [[0, 1], ...this.g.items.fan().slice(0, 4).map(s => [s, 0])], T0 = Math.max(.12, A.far / 21); let old = null, n = 0; for (const T of this.toys) if (T.kind === 'top' && T.s > 0 && T.count) { n++; old ||= T; } if (n > 6) old.s = .001;
    for (const [s, count] of L) { const T = this.toy('top', cfg, { look: count ? 'top' : 'topw', count: !!count, size: count ? 'red' : 'ivory', cd: .34, r: (count ? .42 : .32) * H.fat, s: 1, life: (count ? 3.3 : 2.4) * (H.card('C11') ? .7 : 1), air: true, y: rnd(0, 6), wob: rnd(0, 6), face: 0, last: null, skip: 0, turn: Math.random() < .5 ? -1 : 1 }); T.p.copy(mz); T.v.copy(tgt).addScaledVector(rx, s * 1.4).sub(T.p).divideScalar(T0); T.v.y += .5 * G0 * T0; }
    this.g.sfx('bones_hum', null, .7, rnd(.95, 1.1));
  }
  top(T, dt) {
    const g = this.g, H = this.H, S = g.space, p = T.p, v = T.v;
    if (T.s > 0) {
      g.items.fly(T, p, v, dt, T.r, false); if (!T.air) T.s -= dt / T.life; T.y += dt * (8 + 34 * T.s) * T.turn; T.wob += dt * (5 + 6 * T.s); T.skip -= dt;
      if (!T.air) { // on the floor: it leans towards the next guest and buzzes over
        let e = null, bs = 1e9; for (const q of g.enemies) { if (!this.ok(q) || q.guard && g.props.length) continue; const l = Math.hypot(q.pos.x - p.x, q.pos.z - p.z) + (q === T.last && T.skip > 0 ? 7 : 0) + (q.hover ? 2 : 0); if (l < 17 && l < bs) { bs = l; e = q; } }
        const sp = 9 * (H.card('C11') ? 1.4 : 1); if (e && T.skip < .22) { a.set(e.pos.x - p.x, 0, e.pos.z - p.z); const l = a.length() || 1; a.divideScalar(l); const sw = Math.sin(T.wob * .9) * Math.min(.7, l * .12) * T.turn; b.set(a.x - a.z * sw, 0, a.z + a.x * sw).multiplyScalar(sp); const k = Math.min(1, dt * 7); v.x += (b.x - v.x) * k; v.z += (b.z - v.z) * k; if (e.hover && l < 1.5 && p.y - T.gy < .1) v.y = Math.sqrt(2 * G0 * clamp(e.pos.y + e.h * .4 - p.y, .5, 7)); } else if (!e) { a.set(-v.z, 0, v.x).multiplyScalar(1.6 * T.turn * dt); v.add(a); const l = Math.hypot(v.x, v.z) || 1; if (l > 3) { v.x *= 1 - dt * 2; v.z *= 1 - dt * 2; } }
      }
      v.y -= G0 * dt; const l = Math.hypot(v.x, v.y, v.z), st = l * dt; if (l > .01) { a.copy(v).divideScalar(l); p.y += .3; const h = S.ray(p.x, p.y, p.z, a.x, a.y, a.z, st + T.r * .8); p.y -= .3; if (h.solid && h.ny < .5) { const vn = v.x * h.nx + v.y * h.ny + v.z * h.nz; v.x -= 1.7 * vn * h.nx; v.y -= 1.7 * vn * h.ny; v.z -= 1.7 * vn * h.nz; g.sfx('bones_tick', p, .3, 1.3); if (T.count && T.air) T.air = false; } }
      const pr = T.air && g.props.length ? g.castProp(p, a, st + .3) : null; if (pr && T.prop !== pr.e) { T.prop = pr.e; this.prop(T, pr.e, p); v.multiplyScalar(-.3); v.y = 3; }
      p.addScaledVector(v, dt); const B = g.world.bounds; p.x = clamp(p.x, B.minX + T.r, B.maxX - T.r); p.z = clamp(p.z, B.minZ + T.r, B.maxZ - T.r); const gy = T.gy = S.groundAt(p.x, p.z, .08, p.y + .35); if (p.y <= gy) { if (T.air || v.y < -5) { g.sfx('bones_tick', p, .6, .8); if (T.air) g.fx.ring(a.set(p.x, gy + .05, p.z), .9, PAL.mustard, .22); T.air = false; } p.y = gy; if (v.y < 0) v.y = 0; }
      for (const e of g.enemies) { if (!this.ok(e)) continue; const x = p.x - e.pos.x, z = p.z - e.pos.z, R = e.r + T.r; if (x * x + z * z > R * R || p.y > e.pos.y + e.h || p.y + T.r * 2 < e.pos.y) continue; const was = T.p.y; T.p.y += T.r; const L = Math.hypot(x, z) || 1, hit = this.hurt(T, e, d0.copy(v).normalize()); T.p.y = was; if (!hit) continue; T.last = e; T.skip = .42; T.air = false; g.kit.push(e, p.x, p.z, 4.5, 2.4); const y = Math.atan2(x / L, z / L) + rnd(-.8, .8); v.set(Math.sin(y) * 6.5, 2.6, Math.cos(y) * 6.5); g.fx.sparkle(a.set(p.x, p.y + .4, p.z), PAL.mustard); g.sfx('bones_tick', p, .8, rnd(1.2, 1.5)); break; }
      if (T.s <= 0 || T.air && T.t > 3) { T.s = 0; T.end = 0; T.face = six(); q1.setFromUnitVectors(TOP_SIDES.find(f => f.n === T.face).v, UP); T.lie = new THREE.Quaternion().setFromAxisAngle(UP, T.y % TAU).multiply(q1); }
    } else { // out of puff: it keels over, and the side on top is the number
      const f = T.end += dt, k = ease(f / .26); if (f - dt < .26 && f >= .26) { g.sfx('bones_tick', p, .8, .9); const at = V(p.x, p.y + .1, p.z); if (T.count) { if (!T.roll.void) { H.say(String(T.face), PAL.cream, a.set(p.x, p.y + 1.1, p.z).clone()); g.items.carry(T); H.pop(at, 2.3, 18 + T.face * 5, PAL.cream, true); H.half(T.face, at, T.roll); } } else H.pop(at, 1.5, 18, PAL.cream, true); }
      T.m.quaternion.slerpQuaternions(q0.setFromAxisAngle(a.set(Math.cos(T.wob), 0, Math.sin(T.wob)), .5), T.lie, k); T.m.position.set(p.x, p.y + T.r * .8 * k, p.z); T.m.scale.setScalar(T.r * 2.2 * clamp((.75 - f) / .15, .01, 1)); return f > .75;
    }
    const tilt = .07 + (1 - T.s) ** 2 * .42 + (T.air ? .25 : 0), u = Math.min(1, T.t / .12); T.m.quaternion.setFromAxisAngle(a.set(Math.cos(T.wob), 0, Math.sin(T.wob)), tilt).multiply(q0.setFromAxisAngle(UP, T.y)); T.m.position.copy(p); T.m.scale.setScalar(T.r * 2.2 * (.3 + .7 * u)); return false;
  }

  // ------------------------------------------------------------ slingshot: hold to stretch it. A full pull goes through the whole queue, then off the back wall
  longshot(cfg) { const g = this.g; this.pull = { t: 0, T: .62 / this.H.pace, own: g.input.st.fire, cfg, fx: g.items.born({}) }; g.recoil = 0; HANDS.thr = 9; g.fireCd = 9; }
  updPull(raw) {
    const P = this.pull, g = this.g; if (!P) { HANDS.pull = Math.max(0, HANDS.pull - raw * 16); return; } P.t += raw; const k = clamp(P.t / P.T, 0, 1); HANDS.pull = k * (2 - k);
    if (g.gun.id !== 'longshot' || g.player.dead) { this.pull = null; g.fireCd = .2; return; } if (k < 1 && !(P.own && !g.input.st.fire && P.t > .10)) return; this.pull = null; this.loose(P, k);
  }
  loose(P, k) {
    const g = this.g, H = this.H, cam = g.camera, o = cam.getWorldPosition(V()), d = V(0, 0, -1).applyQuaternion(cam.quaternion); g.assistDir(o, d); g.items.carry(P.fx); g.volleyId = (g.volleyId || 0) + 1; const full = k > .97, pw = full ? 1 : .2 + .5 * k, cfg = P.cfg['p' + pw.toFixed(1)] ||= { ...P.cfg, dmg: P.cfg.dmg * pw }, A = this.aim(o, d, 40), mz = g.muzzleWorld(V()), rx = c.crossVectors(d, UP).normalize().clone(), sp = full ? 44 : 18 + 20 * k, roll = { id: g.volleyId, cfg, dice: [], hit: false, t: 0, void: false, w: full ? W.longshot : 1.1 };
    HANDS.thr = 0; HANDS.back = 0; g.recoil = 1; g.vmPunch(0, .35, 1.1, 1.8, 0, 0); g.sfx('bones_twang', null, .5 + .5 * k, 1.15 - .2 * k); g.fireCd = .2 / H.pace;
    const L = [[-.13, 'red', 'red'], [.13, 'red', 'red']]; if (H.charm('b_third')) L.push([0, 'ivory', 'gold']); for (const s of g.items.fan()) L.push([s * .3, 'ivory', 'ivory', s * .12]);
    for (const [x, size, look, side = 0] of L) { const p = mz.clone().addScaledVector(rx, x); if (g.space.ray(o.x, o.y, o.z, p.x - o.x, p.y - o.y, p.z - o.z, 1).solid) p.copy(o); const v = b.copy(A.p).addScaledVector(rx, x + side * A.far).sub(p); const T = v.length() / sp; v.divideScalar(T || 1); if (!full) v.y += .5 * G0 * T; const D = H.die(roll, look, size, p, v, rx); D.cd = .5; D.even = true; if (full) { D.g = .04; D.pierce = 9; D.bank = 1; } }
    if (full) { g.fx.ring(mz, .5, PAL.mustard, .18); g.addShake(.25); } H.rolls.push(roll);
  }
  /** the dice have to hit the back wall. From there they jump at whoever is closest. true: it is on its way */
  bank(D, nx, ny, nz) {
    const g = this.g; D.pierce = 0; D.g = 1; if (!D.bank) return false; D.bank = 0; const e = g.nearest(D.p, 22, []); if (!e || !g.space.los(D.p.x + nx * .3, D.p.y + ny * .3 + .1, D.p.z + nz * .3, e.pos.x, e.pos.y + e.h * .6, e.pos.z)) { D.v.multiplyScalar(.45); return false; }
    this.mid(e, a).sub(D.p); const T = Math.max(.08, a.length() / 24); D.v.copy(a).divideScalar(T); D.v.y += .5 * G0 * T; D.hits.clear(); D.last = null; D.n = 0; D.pow = .7; D.t = Math.min(D.t, .3); D.p.addScaledVector(a.set(nx, ny, nz), .05); g.sfx('bones_tick', D.p, 1, .8); g.fx.impact(D.p, a, PAL.mustard); return true;
  }

  // ------------------------------------------------------------ yo-yos: out, bite, drag them over, and back into the palm
  yoyos(cfg, o, d) {
    if (this.out_ > 0) return; const g = this.g, H = this.H, A = this.aim(o, d, 12), e1 = A.e, rx = c.crossVectors(d, UP).normalize().clone(), e2 = g.nearest(e1 ? e1.pos : A.p, 7, [e1]), flip = e1 && e2 && (e2.pos.x - e1.pos.x) * rx.x + (e2.pos.z - e1.pos.z) * rx.z < 0, L = [[-1, 1], [1, 1], ...g.items.fan().slice(0, 4).map((s, i) => [i & 1 ? 1 : -1, 0])], seen = [e1, e2]; let roll = null; this.out_ = 2; g.fireCd = 9;
    L.forEach(([s, count], i) => { let e = i < 2 ? (A.pr ? null : (i === 0) !== !!flip ? e1 : e2 || e1) : g.nearest(A.p, 9, seen) || e1; if (i > 1 && e) seen.push(e); const T = this.toy('yo', cfg, { look: count ? 'yo' : 'yow', count: !!count, size: count ? 'red' : 'ivory', s, cd: .12, r: (count ? .33 : .22) * H.fat, mode: 0, e, pr: i < 2 ? A.pr : null, end: A.p.clone().addScaledVector(rx, s * (.5 + (i > 1 ? .8 : 0))), k: clamp(H.pace, .8, 2.2), y: 0, flat: true }); if (count) T.roll = roll ||= T.roll; T.line = this.take('string'); this.hand(s, T.p); });
    HANDS.yo[0] = HANDS.yo[1] = 1; this.yoAt = A.p.clone(); g.sfx('bones_hum', null, .5, 1.6);
  }
  yo(T, dt) {
    const g = this.g, H = this.H, p = T.p, hd = this.hand(T.s, h0), P = g.player.pos; T.y += dt * 38; if (T.t > 3.4 / T.k) T.mode = 2; let done = false;
    if (T.mode === 0) {
      if (T.e && !this.ok(T.e)) T.e = null; const to = T.e ? this.mid(T.e, a) : T.pr ? a.copy(T.pr.pos).setY(T.pr.pos.y + T.pr.h * .5) : a.copy(T.end); b.copy(to).sub(p); const l = b.length(), st = 30 * T.k * dt, stop = T.e ? T.e.r + .35 : .3; b.divideScalar(l || 1); T.v.copy(b).multiplyScalar(30);
      const h = l > .6 ? g.space.ray(p.x, p.y, p.z, b.x, b.y, b.z, st + .15) : null, wall = h?.solid && h.t < l - .3; if (!wall) p.addScaledVector(b, Math.min(st, Math.max(0, l - stop * .6))); const dir = d0.copy(b); g.items.along?.(T, p); for (const e of g.enemies) if (e !== T.e && this.ok(e) && this.touch(e, p, T.r)) this.hurt(T, e, dir, .8);
      if (T.pr && l < 1.1) { this.prop(T, T.pr, p); T.mode = 2; } else if (wall || l < stop + .1 || T.t > .8) { T.mode = T.e && !wall ? 1 : 2; T.w = .44 / T.k; T.n = 0; if (T.mode === 1) g.sfx('bones_buzz', p, .8, rnd(.95, 1.1)); }
    } else if (T.mode === 1) { // it sleeps on them: the string is wound round, and he pulls
      const e = T.e; T.w -= dt; if (!e || !this.ok(e)) { const n = g.nearest(p, 5, []); if (n && !(T.jump > 1)) { T.jump = (T.jump || 0) + 1; T.e = n; T.mode = 0; } else T.mode = 2; } else {
        a.set(P.x - e.pos.x, 0, P.z - e.pos.z); const l = a.length() || 1; a.divideScalar(l); b.set(e.pos.x + a.x * (e.r + .25), e.pos.y + e.h * .6 + Math.sin(T.t * 50) * .05, e.pos.z + a.z * e.r).addScaledVector(c.set(a.z, 0, -a.x), T.s * .34); p.lerp(b, Math.min(1, dt * 26)); if (!e.cfg.boss && l > 3.4 && e.type !== 'bouncer') { const q = Math.min(1, dt * 9); e.vel.x += (a.x * 8 - e.vel.x) * q; e.vel.z += (a.z * 8 - e.vel.z) * q; }
        if (this.hurt(T, e, d0.copy(a).negate(), .5)) { g.fx.sparkle(p, T.count ? PAL.mustard : PAL.cream); if (T.count) this.yoAt.copy(e.pos); } if (T.w <= 0) { T.mode = 2; T.hits.clear(); } }
    } else {
      b.copy(hd).sub(p); const l = b.length(), st = 38 * T.k * dt; b.divideScalar(l || 1); T.v.copy(b).multiplyScalar(38); if (l > .9) { const dir = d0.copy(b); for (const e of g.enemies) if (this.ok(e) && this.touch(e, p, T.r)) { T.cd = .4; this.hurt(T, e, dir, .8); } } if (l <= st + .35) done = true; else p.addScaledVector(b, st);
    }
    const near = Math.min(1, p.distanceTo(hd) / 2.2), s = T.r * 2 * (.35 + .65 * near); T.m.position.copy(p); T.m.scale.setScalar(s); T.m.quaternion.setFromAxisAngle(UP, Math.atan2(-T.v.x, -T.v.z) - T.s * .75).multiply(q0.setFromAxisAngle(a.set(1, 0, 0), -T.y)); this.string(T.line, hd, p, .011);
    if (done && T.count && this.out_ > 0 && !T.lost) { const i = T.s > 0 ? 1 : 0; HANDS.yo[i] = 0; HANDS.yoT[i] = 0; HANDS.f[i] = six(); g.sfx('bones_catch', null, 1, 1 + i * .12); g.vmPunch(0, -.25, .5, -.4, 0, T.s * .4); if (--this.out_ === 0) { if (g.gun.id === 'yoyos') g.fireCd = Math.max(H.gather, .05); this.yoAt.y = g.space.groundAt(this.yoAt.x, this.yoAt.z, .1, this.yoAt.y + .3) + .1; H.tally(HANDS.f[0], HANDS.f[1], this.yoAt, T.roll); } } return done;
  }
  touch(e, p, r) { const x = p.x - e.pos.x, z = p.z - e.pos.z, R = e.r + r; return x * x + z * z < R * R && p.y > e.pos.y - r && p.y < e.pos.y + e.h + r; }
  string(m, f, t, r) { b.copy(t).sub(f); const l = b.length() || .01; m.position.copy(f).addScaledVector(b, .5); m.quaternion.setFromUnitVectors(UP, b.divideScalar(l)); m.scale.set(r, l, r); }

  // ------------------------------------------------------------ dominoes: a row runs along the floor to the one you look at, and the big last tile falls on him
  dominoes(cfg, o, d) {
    const g = this.g, S = g.space, P = g.player.pos, A = this.aim(o, d, 17), y0 = Math.atan2(d.x, d.z), far = clamp(Math.hypot(A.p.x - P.x, A.p.z - P.z) + (A.e ? .2 : 0), 3, 15.5), e = A.e, pr = A.pr;
    [0, ...g.items.fan().slice(0, 4)].forEach((s, j) => { const y = y0 + s * .26, sx = Math.sin(y), sz = Math.cos(y), step = 1.02, N = Math.max(3, Math.round((far - 1.3) / step) + 1), T = this.toy('row', cfg, { count: !j, size: j ? 'ivory' : 'red', cd: 9, flat: true, y, sx, sz, tiles: [], e: j ? null : e, pr: j ? null : pr, k: Math.sqrt(clamp(this.H.pace, .7, 2.5)) }); T.v.set(sx * 20, 0, sz * 20);
      let x = P.x + sx * 1.3, z = P.z + sz * 1.3, gy = S.groundAt(x, z, .15, P.y + .5); for (let i = 0; i < N; i++) { if (i) { if (S.ray(x, gy + .7, z, sx, 0, sz, step).solid) break; x += sx * step; z += sz * step; const y2 = S.groundAt(x, z, .15, gy + .5); if (gy - y2 > 1.6) break; gy = y2; } T.tiles.push({ x, y: gy, z, up: 0, a: 0, hit: false }); } T.big = !j; if (T.big) { T.nx = six(); T.ny = six(); T.bm = this.take('tile'); T.bm.visible = false; T.bm.show(T.nx, T.ny); } T.fat = this.H.fat; });
  }
  row(T, dt) {
    const g = this.g, H = this.H, N = T.tiles.length, t = T.t * T.k, L = T.tiles[N - 1]; let live = false;
    for (let i = 0; i < N; i++) { const q = T.tiles[i], big = T.big && i === N - 1, t0 = i * .024, t1 = .13 + i * .034 + (big ? .05 : 0), s = (big ? 1.75 : 1) * T.fat;
      if (big && t < t1 && T.e && this.ok(T.e)) { const ex = T.e.pos.x - T.sx * .9, ez = T.e.pos.z - T.sz * .9; if (Math.hypot(ex - q.x, ez - q.z) < 3.4) { q.x = ex; q.z = ez; q.y = g.space.groundAt(ex, ez, .15, q.y + .6); } }
      const u = clamp((t - t0) / .09, 0, 1), f = clamp((t - t1) / (big ? .16 : .13), 0, 1), end = t - t1 - (big ? .62 : .26); q.up = (u < 1 ? u * (1 + 1.1 * (1 - u)) : 1) * clamp(1 - end / .12, .001, 1) * s; q.a = f * f * 1.52; q.i = i; if (end < .12) live = true; if (t - dt * T.k < t0 && t >= t0) g.sfx('bones_tick', q, .28, 1 + i * .05);
      if (q.hit || f < .55) continue; q.hit = true; const hx = q.x + T.sx * .55 * s, hz = q.z + T.sz * .55 * s, R = big ? 1.5 * T.fat : .72 * T.fat, dir = d0.set(T.sx, 0, T.sz); if (big) { T.hits.clear(); g.fx.ring(a.set(hx, q.y + .05, hz), R * 1.6, PAL.mustard, .3); g.fx.smoke(a.set(hx, q.y + .2, hz), .9); g.shakeAt(q, .5); g.sfx('bones_slab', q, 1); } else if (i % 2 === 0) g.sfx('bones_tick', q, .5, .75);
      for (const e of [...g.enemies]) { if (!this.ok(e) || e.pos.y - q.y > 4.6 || q.y - e.pos.y > 1.6 || Math.hypot(e.pos.x - hx, e.pos.z - hz) > R + e.r) continue; T.p.set(e.pos.x, e.pos.y + e.h * .4, e.pos.z); if (this.hurt(T, e, dir, big ? 1.25 : .8)) g.kit.push(e, q.x, q.z, 5, big ? 6.5 : 5); } T.p.set(hx, q.y + .4, hz); g.items.along(T, T.p);
      for (const pr of g.props) if (!g.bust(pr) || pr === T.pr) if (pr === T.pr ? big : Math.hypot(pr.pos.x - hx, pr.pos.z - hz) < R + .5) this.prop(T, pr, a.copy(pr.pos).setY(pr.pos.y + 1.2));
      if (big) T.said = 1; }
    if (T.big) { const m = T.bm, s = L.up; m.visible = s > .01; m.position.set(L.x, L.y, L.z); m.quaternion.setFromAxisAngle(UP, T.y).multiply(q0.setFromAxisAngle(a.set(1, 0, 0), L.a)); m.scale.setScalar(Math.max(s, .001)); if (T.said === 1 && L.a > 1.5) { T.said = 2; H.tally(T.nx, T.ny, V(L.x + T.sx * .9, L.y + .1, L.z + T.sz * .9), T.roll); } if (!live) this.give('tile', m); } return !live;
  }
  drawRows() { // all plain tiles in one draw call
    let any = false; for (const T of this.toys) if (T.kind === 'row') { any = true; break; } if (!any) { if (this.many.tile) this.many.tile.count = 0; return; } const m = this.many.tile ||= toyMany('tile', 72); if (!m.parent) this.g.scene.add(m); let n = 0; for (const T of this.toys) if (T.kind === 'row') { q1.setFromAxisAngle(UP, T.y); for (let i = 0; i < T.tiles.length - (T.big ? 1 : 0) && n < 72; i++) { const q = T.tiles[i]; if (q.up < .01) continue; M.compose(a.set(q.x, q.y, q.z), q0.setFromAxisAngle(b.set(1, 0, 0), q.a).premultiply(q1), c.setScalar(q.up)); m.setMatrixAt(n++, M); } } m.count = n; m.instanceMatrix.needsUpdate = true;
  }

  // ------------------------------------------------------------ dice on a chain, right round him. The longer it swings the wider it gets, one lap is one roll
  flail(cfg) {
    const g = this.g, F = this.fl; g.recoil = Math.min(g.recoil, .3); if (F.on <= 0 && F.w < 1) { F.a = g.player.yaw - 1.9; F.w = 5; F.turn = 0; } F.on = Math.max(.42, 90 / (cfg.rpm * this.H.pace)); F.cfg = cfg; F.fx = g.items.born({}); if (!F.T) this.lap();
  }
  lap() { const F = this.fl, g = this.g; F.T = { hits: new Map(), n: 0, t: 0, size: 'red', even: true, cd: .12, p: V(), v: V(), roll: { cfg: flat(F.cfg), id: g.volleyId = (g.volleyId || 0) + 1, hit: false, void: false, w: W.flail } }; Object.assign(F.T, F.fx); F.T.roll.T = F.T; F.at = null; F.list = []; }
  updFlail(dt) {
    const F = this.fl, g = this.g, H = this.H, P = g.player, C = g.camera.position; if (F.on <= 0 && F.R < .05) { if (F.m) { for (const m of F.m) this.give('die', m); F.m = null; this.many.link.count = 0; } HANDS.fl = 0; F.T = null; F.w = 0; return; }
    if (g.gun.id !== 'flail' || P.dead || H.gather > 0) F.on = 0; F.on -= dt; const go = F.on > 0, k = clamp(H.pace, .7, 2), top = 10.5 * k; F.w += ((go ? top : 3) - F.w) * Math.min(1, dt * (go ? 2.4 : 5)); g.items.carry(F.T); const reach = (F.cfg.melee / 4.8) * (g.kit.has('triple') ? 1.25 : 1) * g.items.reach(); F.R += ((go ? (2.7 + 2.1 * Math.min(1, F.w / top)) * reach : 0) - F.R) * Math.min(1, dt * (go ? 7 : 9)); const step = F.w * dt, was = F.a; F.a += step; F.turn += step; const T = F.T; T.t += dt; HANDS.fl = Math.min(1, F.R / 2.5); HANDS.flA = F.a - P.yaw;
    const cy = P.pos.y + 1.28, tp = Math.tan(clamp(P.pitch, -.7, .8)); if (!F.m) { F.m = [this.take('die'), this.take('die')]; F.q = F.m.map(() => new THREE.Quaternion().random()); } const ln = this.many.link ||= toyMany('link', 46); if (!ln.parent) g.scene.add(ln); let nl = 0; const hd = this.hand(1, h0); hd.addScaledVector(UP, .10 * hd.distanceTo(C)); const rs = .30 * H.fat;
    for (let i = 0; i < 2; i++) {
      const A = F.a + i * Math.PI, sx = -Math.sin(A), sz = -Math.cos(A), lift = tp * Math.cos(A - P.yaw); let R = F.R; const h = g.space.ray(P.pos.x, cy, P.pos.z, sx, 0, sz, F.R + rs), Rw = h.solid ? Math.max(.6, h.t - rs) : R; if (Rw < R) { if (!(F.clk > 0) && go) { F.clk = .22; g.sfx('bones_tick', a.set(P.pos.x + sx * Rw, cy, P.pos.z + sz * Rw), .6, .7); g.fx.sparkle(a, PAL.mustard); } R = Rw; }
      const gy = g.space.groundAt(P.pos.x + sx * R, P.pos.z + sz * R, .1, cy), y = Math.max(gy + rs, cy + lift * R + Math.sin(A * 2) * .1); T.p.set(P.pos.x + sx * R, y, P.pos.z + sz * R); T.v.set(-sz * F.w * R, 0, sx * F.w * R); g.items.fly(T, T.p, a.copy(T.v), dt, rs, false); g.items.carry(T);
      q0.setFromAxisAngle(a.set(.6, .7, .4).normalize(), dt * (9 + i * 3)); F.q[i].premultiply(q0).normalize(); const m = F.m[i]; m.position.copy(T.p); m.quaternion.copy(F.q[i]); m.scale.setScalar(rs * 2 * clamp(F.R / 1.4, .01, 1)); const px = T.p.x, py = T.p.y, pz = T.p.z;
      const { x: ox, y: oy, z: oz } = hd; for (let j = 0; j < 22; j++) { const q = ((j + .3) / 22.5) ** 1.7, lag = (1 - q) * .22 * F.w / 10, lx = ox + (px - ox) * q, lz = oz + (pz - oz) * q, cs = Math.cos(lag), sn = Math.sin(lag), X = lx - P.pos.x, Z = lz - P.pos.z, wx = P.pos.x + X * cs + Z * sn, wz = P.pos.z - X * sn + Z * cs, wy = oy + (py - oy) * q - Math.sin(q * 3.1) * .12; const far = Math.hypot(wx - C.x, wy - C.y, wz - C.z), near = clamp(far / 3, .1, .85); if (far < .35) continue; q1.setFromUnitVectors(a.set(1, 0, 0), b.set(px - ox, py - oy, pz - oz).normalize()).multiply(q0.setFromAxisAngle(a, j & 1 ? 0 : Math.PI / 2)); M.compose(a.set(wx, wy, wz), q1, c.setScalar(clamp(F.R / 1.4, .01, 1) * near)); ln.setMatrixAt(nl++, M); }
      if (go && F.R > 1.2) for (const e of [...g.enemies]) { if (!this.ok(e)) continue; const ex = e.pos.x - P.pos.x, ez = e.pos.z - P.pos.z, l = Math.hypot(ex, ez); if (l > R + e.r + rs) continue; let q = Math.atan2(-ex, -ez) - (was + i * Math.PI); q -= Math.floor(q / TAU) * TAU; const wide = Math.atan2(e.r * .5, l); if (q > step + wide) continue; const yy = cy + lift * l; if (yy < e.pos.y - .7 || yy > e.pos.y + e.h + .7 || !g.space.los(P.pos.x, cy, P.pos.z, e.pos.x, clamp(cy, e.pos.y + .3, e.pos.y + e.h), e.pos.z)) continue;
        T.p.set(e.pos.x - ex / l * e.r, clamp(yy, e.pos.y + .2, e.pos.y + e.h), e.pos.z - ez / l * e.r); if (this.hurt(T, e, d0.set(-sz, 0, sx), l > R - 1.7 ? 1 : .7)) { F.at = (F.at || V()).set(e.pos.x, e.pos.y + .1, e.pos.z); if (!F.list.includes(e)) F.list.push(e); g.kit.push(e, P.pos.x - sz * -2, P.pos.z + sx * -2, 6, 2.6); g.sfx('bones_punch', e.pos, .7, 1.25); } }
      if (go && g.props.length) for (const pr of g.props) { if (g.bust(pr)) continue; const ex = pr.pos.x - P.pos.x, ez = pr.pos.z - P.pos.z, l = Math.hypot(ex, ez); if (l > F.R + 1.7) continue; const f = (ex * -Math.sin(P.yaw) + ez * -Math.cos(P.yaw)) / l; if (f < .8) continue; let q = Math.atan2(-ex, -ez) - (was + i * Math.PI); q -= Math.floor(q / TAU) * TAU; if (q <= step) { const id = T.roll.id; T.roll.id = ++g.volleyId; this.prop(T, pr, a.copy(pr.pos).setY(pr.pos.y + 1.3)); T.roll.id = id; } }
    }
    F.clk = (F.clk || 0) - dt; ln.count = nl; ln.instanceMatrix.needsUpdate = true; if ((F.wh = (F.wh || 0) - step) <= 0 && go) { F.wh = Math.PI; g.sfx('bones_whoosh', null, .55, .7 + F.w * .05); }
    if (F.turn >= TAU && go) { F.turn -= TAU; const x = six(), y = six(), at = F.at || g.front(V(), F.R).setY(P.pos.y + .1), r = T.roll, list = F.list; if (list.length) g.items.swing(r.cfg, list); this.lap(); H.tally(x, y, at, r); }
  }

  // ------------------------------------------------------------ mortar: a fat bomb goes up, comes down on them and breaks into two dice
  mortar(cfg, o, d, mz) {
    const g = this.g, H = this.H, A = this.aim(o, d, 34), rx = c.crossVectors(d, UP).normalize().clone(), far = A.far, T0 = .52 + far * .017; for (const s of [0, ...g.items.fan().slice(0, 4)]) { const T = this.toy('shell', cfg, { look: 'bomb', count: !s, size: s ? 'ivory' : 'red', cd: 9, flat: true, T0: T0 / (H.card('C11') ? 1.4 : 1), from: mz.clone(), to: A.p.clone().addScaledVector(rx, s * 1.9), e: s ? null : A.e, pr: s ? null : A.pr, up: 2.6 + far * .12, r: (s ? .26 : .40) * H.fat }); if (!A.pr) T.to.y = g.space.groundAt(T.to.x, T.to.z, .1, A.p.y + .3) + .2; T.air = !!(A.e?.hover || A.pr); if (T.air) T.to.copy(A.p); if (!s && !A.pr) g.fx.telegraph(T.to.x, T.to.z, 3 * H.fat, T.T0, T.to.y - .15, PAL.mustard); }
  }
  shell(T, dt) {
    const g = this.g, H = this.H, k = Math.min(1, T.t / T.T0), e = T.e; if (e && this.ok(e) && !e.cfg.boss) { a.set(e.pos.x - T.to.x, T.air ? e.pos.y + e.h * .5 - T.to.y : 0, e.pos.z - T.to.z); const l = a.length(); if (l > .01) T.to.addScaledVector(a, Math.min(1, 7 * dt / l)); } else if (e?.cfg.boss) { T.to.x = e.pos.x; T.to.z = e.pos.z; }
    a.copy(T.p); T.p.lerpVectors(T.from, T.to, k); T.p.y += T.up * 4 * k * (1 - k); T.v.copy(T.p).sub(a).divideScalar(dt || 1); g.items.along(T, T.p); if (g.items.any && T.fx.cols.length && g.items.auras.length < 60) g.items.fly(T, T.p, b.copy(T.v), dt, T.r, false);
    T.m.position.copy(T.p); T.m.scale.setScalar(T.r * 2 * (.3 + .7 * Math.min(1, T.t / .1))); T.m.quaternion.setFromAxisAngle(b.set(T.v.z, 0, -T.v.x).normalize(), T.t * 7); if ((T.f = (T.f || 0) - dt) <= 0) { T.f = .05; g.fx.fire(a.copy(T.p).setY(T.p.y + T.r), .5); } if (k < 1) return false;
    const R = (T.count ? 3 : 1.9) * H.fat, at = T.to.clone(); g.items.carry(T); g.fx.explosion(at, R, PAL.orange); g.fx.smoke(a.copy(at).setY(at.y + .4), 1.3); g.sfx('bones_boom', at, T.count ? 1 : .5); g.shakeAt(at, .8); g.world.live?.blast(g, at, R);
    for (const q of [...g.enemies]) { if (!this.ok(q)) continue; const l = Math.hypot(q.pos.x - at.x, q.pos.y + q.h * .4 - at.y - .4, q.pos.z - at.z) - q.r; if (l > R) continue; T.p.set(q.pos.x, q.pos.y + q.h * .5, q.pos.z); this.hurt(T, q, d0.set(q.pos.x - at.x, 0, q.pos.z - at.z).normalize(), 1 - .4 * Math.max(0, l) / R); g.kit.push(q, at.x, at.z, 3, 8); }
    for (const pr of g.props) if (pr === T.pr || (!g.bust(pr) && !T.pr && Math.hypot(pr.pos.x - at.x, pr.pos.z - at.z) < R * .5)) this.prop(T, pr, at);
    if (T.count && !T.roll.void) { const roll = { id: g.volleyId, cfg: T.roll.cfg.crumb ||= { ...T.roll.cfg, dmg: T.roll.cfg.dmg * .3 }, dice: [], hit: T.roll.hit, t: 0, void: false, w: W.mortar }, rx = c.set(1, 0, 0).applyAxisAngle(UP, rnd(0, 6)).clone(), keep = g.items.cur; g.items.carry(T); for (const s of H.charm('b_third') ? [-1, 1, 0] : [-1, 1]) { const D = H.die(roll, s ? 'red' : 'gold', s ? 'red' : 'ivory', at.clone().setY(at.y + .35), b.copy(rx).multiplyScalar(s * 3.2).setY(5.5 + rnd(0, 1)), rx); D.t = .1; } g.items.cur = keep; H.rolls.push(roll); } return true;
  }

  // ------------------------------------------------------------ the frame, the end of things
  update(dt, raw, cad) {
    HANDS.fT += raw; HANDS.yoT[0] += raw; HANDS.yoT[1] += raw; HANDS.jab = Math.max(0, HANDS.jab - raw * 4); HANDS.cad = cad; this.updPull(dt); if (this.fl.on > 0 || this.fl.m || this.fl.R > 0) this.updFlail(dt); this.g.items.cur = this.g.items.M; if (!this.toys.length) { this.drawRows(); return; }
    for (let i = 0; i < this.toys.length; i++) { const T = this.toys[i]; if (T.dead) continue; T.t += dt; if (this[T.kind](T, dt)) T.dead = true; } for (let i = this.toys.length - 1; i >= 0; i--) if (this.toys[i].dead) { this.free(this.toys[i]); this.toys.splice(i, 1); } this.drawRows(); this.g.items.cur = this.g.items.M; this.g.items.k = 1;
  }
  /** seven out: nothing that is still going counts any more */
  out() { for (const T of this.toys) { T.roll.void = true; if (T.kind === 'top' && T.s > 0) T.s = Math.min(T.s, .02); if (T.kind === 'yo') T.mode = 2; } if (this.fl.T) this.fl.T.roll.void = true; this.fl.on = 0; if (this.pull) this.g.fireCd = .2; this.pull = null; }
  /** another weapon came into hand */
  drop() { const g = this.g; if (this.pull || this.out_ > 0) g.fireCd = Math.min(g.fireCd, .2); this.pull = null; this.out_ = 0; for (const T of this.toys) if (T.kind === 'yo') { T.lost = true; T.mode = 2; } HANDS.yo[0] = HANDS.yo[1] = 0; HANDS.f[0] = 5; HANDS.f[1] = 2; this.fl.on = 0; }
  clear() { for (const T of this.toys) { this.free(T); if (T.bm && !T.dead) this.give('tile', T.bm); } this.toys.length = 0; const F = this.fl; if (F.m) for (const m of F.m) this.give('die', m); F.m = null; F.on = F.R = F.w = 0; F.T = null; for (const k in this.many) { const m = this.many[k]; m.count = 0; m.removeFromParent(); } this.drop(); if (this.g.fireCd > 1) this.g.fireCd = .2; }
}
