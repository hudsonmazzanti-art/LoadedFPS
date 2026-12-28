// Big Bones plays craps with whatever is in his hands. Two dice are a roll: the first roll sets the point,
// make the point again before a seven and the house pays. Numbers come from how the dice physically land.
import * as THREE from 'three';
import { PAL } from '../config.js';
import { Hero } from './base.js';
import { models, art, dieMesh, FACES, HANDS, pips } from './roller-art.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), a = V(), b = V(), c = V(), n = V(), q0 = new THREE.Quaternion(), GREEN = '#37e08c';
const rnd = (l, h) => l + Math.random() * (h - l), clamp = (x, l, h) => Math.max(l, Math.min(h, x));
const G0 = 24, R = { red: .19, ivory: .13, big: .56 };
const NAME = { 2: 'Snake eyes!', 3: 'Ace deuce', 4: 'Little Joe', 5: 'Fever five', 6: 'Six', 8: 'Eight', 9: 'Nina', 10: 'Big ten', 11: 'Yo-leven!', 12: 'Boxcars!' };
const HARD = { 4: 'Hard four!', 6: 'Hard six!', 8: 'Hard eight!', 10: 'Hard ten!' };
const COL = { 2: PAL.teal, 3: PAL.mustard, 4: PAL.pink, 5: PAL.red, 6: PAL.cream, 8: PAL.cream, 9: PAL.teal, 10: PAL.orange, 11: PAL.mustard, 12: PAL.red };

/** number showing on top of a die turned by quaternion q, and how square it sits (1 = flat) */
export function topFace(q) { let best = -2, f = null; for (const s of FACES) { const y = n.copy(s.v).applyQuaternion(q).y; if (y > best) { best = y; f = s; } } return { f, flat: best }; }

class Roller extends Hero {
  constructor(g, def) { super(g, def); this.dice = []; this.rolls = []; this.sky = []; this.pool = {}; this.reset(); }
  reset() { this.point = 0; this.streak = 0; this.ride = 0; this.held = 0; this.gather = 0; this.last = null; this.saved = false; this.hist = []; this.count = { rolls: 0, made: 0, out: 0, cash: 0 }; Object.assign(HANDS, { thr: 9, busy: false, back: 1, cash: 9, win: 9, out: 9, hot: 0, held: 0, riding: 0 }); }
  start() { this.reset(); if (this.has('hotstart')) this.streak = 1; }
  // rank rewards of kind "start": the unlock system answers when it is there
  has(id) { return !!this.g.heroUnlock?.(id); }
  mount(gun) { gun.ammo = gun.max = 99; this.held = 0; }
  beginReload() { const g = this.g.gun; g.ammo = g.max = 99; return true; } // the dice always come back by themselves
  get rate() { return (1 + .05 * this.perk('quick')) * (this.charm('b_fever') && this.streak >= 3 ? 1.3 : 1); }
  get worth() { return this.ride * (this.charm('b_press') ? 1.5 : 1); } // what cashing in is worth right now
  get k() { return (1 + .06 * this.perk('grip')) * (1 + .15 * Math.min(this.streak, 6)); }
  say(txt, col, at) { this.g.fx.text3d(at, txt, col); }

  // ---- the throw
  volley(cfg, gun, o, d, mz) {
    const g = this.g, id = gun.id, F = id === 'fistful', B = id === 'boulder'; gun.ammo = gun.max = 99; g.fireCd = 60 / (cfg.rpm * g.stat.rate * this.rate * (g.buffs.loaded > 0 ? 1.35 : 1)) + (this.gather > 0 ? this.gather : 0);
    if (this.gather > 0) return true; HANDS.thr = 0; HANDS.back = 0; HANDS.side = -(HANDS.side || 1); g.recoil = 1;
    // aim so the dice arrive where the crosshair points, whatever the distance
    const w = g.space.ray(o.x, o.y, o.z, d.x, d.y, d.z, 34).t, e = g.castEnemy(o, d, w, null, .2), pr = g.props.length ? g.castProp(o, d, w) : null, far = Math.max(2.5, Math.min(w, e.e ? e.t : 99, pr ? pr.t : 99)), sp = B ? 15 : F ? 25 : 28, tgt = a.copy(o).addScaledVector(d, far).clone(), rx = b.crossVectors(d, UP).normalize().clone();
    const roll = { id: g.volleyId, cfg, first: !this.point, dice: [], hit: false, t: 0, void: false, F, B }, list = B ? [[0, 0, 'big', 'red']] : F ? [[-.10, 0, 'red', 'red'], [.10, .02, 'red', 'red'], [-.22, .10, 'ivory', 'ivory'], [.22, .08, 'ivory', 'ivory'], [0, .2, 'ivory', 'ivory']] : [[-.17, 0, 'red', 'red'], [.17, .02, 'red', 'red']];
    if (this.charm('b_third') && !B) list.push([0, .16, 'ivory', 'gold']); if (g.kit.has('triple')) for (const s of [-1, 1]) list.push([s * .3, .05, 'ivory', 'ivory', s * .20]);
    for (const [x, y, size, look, side] of list) {
      const r = R[size], m = this.pool[look]?.pop() || dieMesh(look); g.scene.add(m); m.visible = true; m.scale.setScalar(r * 2);
      const p = mz.clone().addScaledVector(rx, x); p.y += y - (B ? .25 : 0); if (g.space.ray(o.x, o.y, o.z, (p.x - o.x) / 1, (p.y - o.y) / 1, (p.z - o.z) / 1, 1).solid) p.copy(o); // never start inside a wall
      const v = c.copy(tgt).addScaledVector(rx, x * (F ? 1.6 : .8)); if (F) v.add(n.set(rnd(-1, 1), rnd(-.7, .7), rnd(-1, 1)).multiplyScalar(far * .045)); v.sub(p); const T = v.length() / sp; v.divideScalar(T || 1); v.y += .5 * G0 * T; if (side) v.addScaledVector(rx, side * sp);
      const D = { m, look, size, r, p, v: v.clone(), q: new THREE.Quaternion().random(), w: V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(14, 24)).addScaledVector(rx, -14), t: 0, hits: new Map(), n: 0, face: 0, roll, count: look === 'red', bounces: 0, chalk: this.charm('b_chalk') ? 1 : 0, last: null };
      this.dice.push(D); roll.dice.push(D);
    }
    this.rolls.push(roll); return true;
  }
  free(D) { D.m.visible = false; this.g.scene.remove(D.m); (this.pool[D.look] ||= []).push(D.m); }
  hit(D, e, d) {
    const g = this.g, was = D.hits.get(e) ?? 0, B = D.size === 'big'; D.last = e; if (was && D.t - was < (B ? .35 : .28)) return false; D.hits.set(e, D.t); D.roll.hit = true; const top = D.p.y > e.pos.y + e.cfg.head.y - e.cfg.head.r * 1.1 && D.p.y < e.pos.y + e.h + .4, k = (D.n++ ? .6 : 1) * (D.size === 'ivory' ? .6 : 1) * this.k, c0 = D.roll.cfg;
    const keep = g.volleyId, pr = g.procs; g.volleyId = D.roll.id; g.procs = 1; const cf = (c0['k' + k.toFixed(2)] ||= { ...c0, dmg: c0.dmg * k }); g.gun.first = D.roll.first && D.count && D.n === 1; const S = g.stat.has, ace = g.gun.first && S.has('S14'); if (ace) S.delete('S14'); // the ace is worth double here: a first roll comes round far more often than a first bullet
    g.bulletHit(e, ace ? { ...cf, dmg: cf.dmg * 2 } : cf, g.gun, top && !B, D.t * 20, a.copy(D.p), d); if (ace) S.add('S14'); g.gun.first = false; g.volleyId = keep; g.procs = pr; g.sfx('bones_tick', D.p, .9, B ? .6 : rnd(.9, 1.1)); return true;
  }
  step(D, dt) {
    const g = this.g, B = D.size === 'big'; D.t += dt; if (D.face) return; D.v.y -= G0 * dt; let left = dt;
    for (let i = 0; i < 3 && left > 1e-5; i++) {
      const l = D.v.length(); if (l < 1e-4) break; const d = a.copy(D.v).divideScalar(l).clone(), st = l * left, h = g.space.ray(D.p.x, D.p.y, D.p.z, d.x, d.y, d.z, st + D.r), wall = h.solid, wt = Math.max(0, h.t - D.r), nx = h.nx, ny = h.ny, nz = h.nz;
      const pr = g.props.length && D.t < 1.2 ? g.castProp(D.p, d, Math.min(st, wt) + .2) : null; if (pr && D.prop !== pr.e) { D.prop = pr.e; const keep = g.volleyId; g.volleyId = D.roll.id; g.hitProp(pr.e, D.roll.cfg, a.copy(D.p)); g.volleyId = keep; D.roll.hit = true; D.v.multiplyScalar(-.3); D.v.y += 3; break; }
      const o = l > 2.2 ? g.castEnemy(D.p, d, Math.min(st, wt) + .02, D.last && D.t - (D.hits.get(D.last) || 0) < .3 ? [D.last] : null, D.r * (B ? .8 : 1.1)) : null, e = o?.e;
      if (e && !e.dead) { D.p.addScaledVector(d, Math.max(0, o.t - .02)); left -= o.t / l; const hot = this.hit(D, e, d);
        if (B) { if (!e.cfg.boss) { if (hot) { const s = Math.sign((e.pos.x - D.p.x) * d.z - (e.pos.z - D.p.z) * d.x) || 1; e.vel.x += (d.x * .5 + d.z * s) * 7; e.vel.z += (d.z * .5 - d.x * s) * 7; if (!e.hover) { e.vel.y = 4; e.grounded = false; } } D.v.multiplyScalar(.94); const nx2 = hot && g.nearest(D.p, 9, [...D.hits.keys()]); if (nx2) { const h2 = Math.hypot(D.v.x, D.v.z), ax = nx2.pos.x - D.p.x, az = nx2.pos.z - D.p.z, L = Math.hypot(ax, az) || 1; D.v.x += (ax / L * h2 - D.v.x) * .8; D.v.z += (az / L * h2 - D.v.z) * .8; } D.p.addScaledVector(d, Math.min(.3, l * dt)); break; } D.v.multiplyScalar(-.35); D.v.y = 4; break; } // the big one ploughs through everybody but a boss
        const nw = D.chalk > 0 ? g.nearest(D.p, 9, [e]) : null; if (nw) { D.chalk--; b.set(nw.pos.x, nw.pos.y + nw.h * .6, nw.pos.z).sub(D.p); const T = b.length() / 20; D.v.copy(b).divideScalar(T || 1); D.v.y += .5 * G0 * T; g.sfx('pad', D.p, .25, 1.7); }
        else { b.set(D.p.x - e.pos.x, 0, D.p.z - e.pos.z).normalize(); D.v.copy(b).multiplyScalar(Math.min(4, l * .22)); D.v.x += rnd(-1, 1); D.v.z += rnd(-1, 1); D.v.y = 3.2; } D.w.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(18); break; }
      if (!wall || wt > st) { D.p.addScaledVector(d, st); break; }
      D.p.addScaledVector(d, wt); left -= wt / l; D.bounces++; n.set(nx, ny, nz); const vn = D.v.dot(n), fl = ny > .5, hard = -vn; D.v.addScaledVector(n, -vn); if (B && fl) D.v.multiplyScalar(hard > 3 ? .93 : 1); else D.v.multiplyScalar(fl ? .62 : .75);
      const roll = c.crossVectors(n, D.v).divideScalar(D.r); D.w.lerp(roll, fl ? .55 : .3); if (hard > 2.2) { D.w.x += rnd(-5, 5); D.w.y += rnd(-3, 3); D.w.z += rnd(-5, 5); } D.v.addScaledVector(n, hard > 1.6 ? hard * (B ? .28 : .40) : 0); D.p.addScaledVector(n, .003);
      if (hard > 2) { g.sfx('bones_tick', D.p, clamp(hard / 14, .15, .8), B ? .55 : rnd(.85, 1.15)); if (B && hard > 4) { g.shakeAt(D.p, .35); g.fx.smoke(a.copy(D.p).setY(D.p.y - D.r + .1), .7); } }
    }
    const wl = D.w.length(); if (wl > .01) { q0.setFromAxisAngle(n.copy(D.w).divideScalar(wl), wl * dt); D.q.premultiply(q0).normalize(); }
    const bd = g.world.bounds; D.p.x = clamp(D.p.x, bd.minX + D.r, bd.maxX - D.r); D.p.z = clamp(D.p.z, bd.minZ + D.r, bd.maxZ - D.r);
    const gy = g.space.groundAt(D.p.x, D.p.z, .05, D.p.y - D.r + .1), low = D.p.y - gy < D.r + .05; if (D.p.y < gy + D.r) { D.p.y = gy + D.r; if (D.v.y < 0) D.v.y = 0; }
    if (low && Math.abs(D.v.y) < 1.7) { // rolling: friction, then the die tips onto whichever side it is leaning towards
      const f = Math.exp(-dt * (B ? 1.1 : 6.5)); D.v.x *= f; D.v.z *= f; D.v.y = 0; const s = Math.hypot(D.v.x, D.v.z); D.w.lerp(c.set(D.v.z, 0, -D.v.x).divideScalar(D.r), Math.min(1, dt * 14));
      if (s < (B ? 3.6 : 1.7) || D.t > (B ? 2 : 1.7)) { const { f: F, flat } = topFace(D.q); n.copy(F.v).applyQuaternion(D.q); q0.setFromUnitVectors(n, UP); const Q = q0.clone().multiply(D.q); D.q.slerp(Q, Math.min(1, dt * 22)); D.w.multiplyScalar(Math.exp(-dt * 30)); D.v.multiplyScalar(Math.exp(-dt * 12)); if (flat > .985) { D.q.copy(Q); D.face = F.n; D.v.set(0, 0, 0); D.p.y = gy + D.r; D.sat = 0; g.sfx('bones_tick', D.p, .6, B ? .7 : 1.35); } }
    }
  }
  // ---- reading a roll
  settle(r) {
    const g = this.g, red = r.dice.filter(d => d.count), at = red.reduce((s, d) => s.add(d.p), V()).divideScalar(red.length); this.count.rolls++;
    if (!r.hit) g.kit.onMiss(at, r.cfg.dmg * this.k * g.dmgMul() * .75, 0);
    for (const d of r.dice) if (!d.count) { const twin = d.look === 'gold' || red.some(x => x.face === d.face); this.pop(d.p, twin ? 2.3 : 1.2, (twin ? 40 : 14) * (d.look === 'gold' ? 1.3 : 1), twin ? PAL.mustard : PAL.cream, !twin); if (twin && r.F) g.fx.sparkle(d.p, PAL.mustard); }
    let x, y; if (r.B) { x = red[0].face; if (!this.held) { this.held = x; this.last = [x, 0]; HANDS.held = 1; this.say(String(x), PAL.cream, a.copy(at).setY(at.y + 1.1)); this.pop(at, 2.8, 24 + x * 7, PAL.cream); return; } y = this.held; this.held = 0; HANDS.held = 0; [x, y] = [y, x]; } else [x, y] = [red[0].face, red[1].face];
    this.resolve(x, y, at, r);
  }
  pop(at, R0, dm, col, quiet) { // a die going off where it lies. Everything here goes through the normal damage rules, so a guarded boss shrugs it off
    const g = this.g, d = dm * this.k * g.dmgMul(), p = at.clone(); if (R0 > 2) g.fx.explosion(p, R0, col); else g.fx.ring(a.copy(p).setY(p.y + .05), R0, col, .25); if (!quiet) g.sfx('explode', p, Math.min(.8, .22 + R0 * .09), 1.6 - R0 * .13);
    for (const e of [...g.enemies]) { if (e.dead || e.spawnT < .25) continue; const l = Math.hypot(e.pos.x - p.x, e.pos.y + e.h * .4 - p.y, e.pos.z - p.z) - e.r; if (l < R0) g.damage(e, d * (1 - .4 * Math.max(0, l) / R0), 'normal'); }
  }
  resolve(x, y, at, r) {
    const g = this.g, t = x + y, hard = x === y && HARD[t], safe = g.buffs.loaded > 0; this.last = [x, y]; this.hist.push(t); if (this.hist.length > 400) this.hist.shift(); const up = a.copy(at).setY(at.y + 1.2).clone();
    if (this.point && t === 7 && !safe) return this.sevenOut(up);
    if (t === 7) { this.pay(2, at, 'Lucky seven!'); return; } // a seven on the first roll is a winner
    this.flavour(t, at, !!hard, r);
    if (!this.point) {
      if (t === 11) { this.pay(2, at, 'Yo-leven!'); return; }
      if (t === 2 || t === 3 || t === 12) { if (!g.boss) this.say(NAME[t], COL[t], up); return; } // craps on the first roll: a treat, no point
      this.point = t; this.ride = 1 + .5 * this.perk('stake'); this.saved = false; HANDS.riding = 1; g.sfx('bones_set'); if (!g.boss) this.say(hard || `Point ${t}`, PAL.mustard, up); g.fx.ring(a.copy(at).setY(at.y + .05), 2.2, PAL.mustard, .4); return;
    }
    if (t === this.point) { this.streak++; this.count.made++; const w = this.worth; this.point = 0; this.ride = 0; HANDS.riding = 0; this.pay(3 + w * .5 + (hard ? 1.5 : 0), at, `Point ${t}!`, true); if (this.has('sip')) g.heal(3); return; }
    this.ride += hard ? 2 : 1; if ((hard || t < 4 || t > 10) && !g.boss) this.say(hard || NAME[t], COL[t], up); // plain numbers stay on the widget, so the view stays clear
  }
  // every total does something of its own where it lands
  flavour(t, at, hard, r) {
    const g = this.g, H = hard ? (this.charm('b_hard') ? 2.1 : 1.45) : 1, K = r?.B ? 2.6 : 1.5, near = R0 => g.enemies.filter(e => !e.dead && e.spawnT > .25 && Math.hypot(e.pos.x - at.x, e.pos.z - at.z) < R0 + e.r), dm = v => v * 1.4 * this.k * K * g.dmgMul();
    if (t === 2) { g.fx.ring(a.copy(at).setY(at.y + .05), 5, PAL.teal, .6); for (const e of near(5)) { e.burn = Math.max(e.burn, dm(36)); e.burnT = 3; } g.sfx('burn', at, .7, .7); this.pop(at, 2.2, 14 * K, PAL.teal); }
    else if (t === 3 || t === 11) { let from = up1(at); const seen = []; for (let i = 0; i < (t === 11 ? 5 : 3); i++) { const e = g.nearest(from, 9, seen); if (!e) break; seen.push(e); b.set(e.pos.x, e.pos.y + e.h * .6, e.pos.z); g.fx.shockArc(from, b); e.shock = 1; from = b.clone(); g.damage(e, dm(t === 11 ? 46 : 26), 'shock'); } g.sfx('shock', at, .7); }
    else if (t === 5) { this.pop(at, 2.4, 16 * K, PAL.red); for (const e of near(3)) { e.burn = Math.max(e.burn, dm(30)); e.burnT = 3; } for (let i = 0; i < 4; i++) g.fx.fire(a.set(at.x + rnd(-1, 1), at.y + .3, at.z + rnd(-1, 1)), 1.2); }
    else if (t === 9) { g.fx.ring(a.copy(at).setY(at.y + .1), 6, PAL.teal, .45); for (const e of near(6)) if (!e.cfg.boss) { const l = Math.hypot(e.pos.x - at.x, e.pos.z - at.z) || 1; e.vel.x -= (e.pos.x - at.x) / l * 8; e.vel.z -= (e.pos.z - at.z) / l * 8; } this.pop(at, 2.6, 24 * K, PAL.teal); }
    else if (t === 12) { this.drop(at, 1.0, 85 * K, 3.8, 6); this.drop(V(at.x + rnd(-2, 2), at.y, at.z + rnd(-2, 2)), 1.0, 85 * K, 3.8, 6, .14); }
    else { const R0 = (1.7 + t * .13) * H; this.pop(at, R0, (12 + t * 2.4) * H * K, COL[t]); if (t === 6 || t === 8 || hard) for (const e of near(R0)) g.kit.push(e, at.x, at.z, 6 * H, 3.5); }
  }
  // the house pays: giant golden dice fall out of the sky on whoever is around
  pay(size, at, txt, point) {
    const g = this.g, big = Math.min(size + this.streak, 11), N = clamp(1 + (point ? this.streak : 0) + (size > 5 ? 1 : 0), 1, 5), seen = [], dm = (point ? 95 : 72) + size * 10; HANDS.win = 0; HANDS.hot = this.streak; g.sfx('bones_win', null, point ? 1 : .6, 1 + Math.min(this.streak, 8) * .03); this.say(txt, PAL.mustard, a.copy(at).setY(at.y + 1.7));
    for (let i = 0; i < N; i++) { const e = g.nearest(seen.at(-1)?.pos || at, 24, seen), p = e ? V(e.pos.x, 0, e.pos.z) : i ? null : at; if (e) seen.push(e); if (!p) break; p.y = g.space.groundAt(p.x, p.z, .4, 1); this.drop(p, .8 + big * .055, dm, 3 + big * .13, point ? (i & 1 ? this.last[1] : this.last[0]) : 6, i * .10, e); }
    if (point) { this.wow = .55; g.dumpChips(a.copy(at).setY(at.y + .6), Math.min(12, 3 + this.streak * 2), 3 + g.wave * .5 + this.streak * 2); g.addHeat(.8); g.world.pulse(.6 + this.streak * .1); if (this.streak >= 3) g.fx.coinFountain(at, 1.1); }
    if (this.charm('b_natural')) g.heal(point ? 6 : 4);
  }
  drop(at, s, dm, R0, face, wait = 0, e = null) { const g = this.g, m = this.pool.gold?.pop() || dieMesh('gold'); g.scene.add(m); m.visible = false; m.scale.setScalar(s * 2); const f = FACES.find(f => f.n === face); this.sky.push({ m, s, dm, R0, wait, t: 0, x: at.x, y: at.y, z: at.z, e, q: new THREE.Quaternion().setFromAxisAngle(UP, rnd(0, 6.3)).multiply(new THREE.Quaternion().setFromUnitVectors(f.v, UP)), ax: V(rnd(-1, 1), .3, rnd(-1, 1)).normalize() }); g.fx.telegraph(at.x, at.z, R0 * .55, .42 + wait, at.y, PAL.mustard); }
  updSky(dt) {
    const g = this.g; for (let i = this.sky.length - 1; i >= 0; i--) { const o = this.sky[i]; if (o.wait > 0) { o.wait -= dt; continue; } o.t += dt; const T = .36, k = Math.min(1, o.t / T); o.m.visible = true; if (o.e && !o.e.dead && k < .8 && !o.e.cfg.boss) { o.x += (o.e.pos.x - o.x) * Math.min(1, dt * 14); o.z += (o.e.pos.z - o.z) * Math.min(1, dt * 14); }
      if (k < 1) { o.m.position.set(o.x, o.y + o.s + 11 * (1 - k * k), o.z); o.m.quaternion.setFromAxisAngle(o.ax, (1 - k) * 7).multiply(o.q); }
      else { if (!o.hit) { o.hit = true; a.set(o.x, o.y + .4, o.z); this.pop(a, o.R0, o.dm, PAL.mustard); g.sfx('enemy_slam', a, .8, 1.1); g.shakeAt(a, .8); g.fx.ring(a.setY(o.y + .1), o.R0 * 1.15, PAL.mustard, .4); if (o.dm > 80) g.fx.confetti(a.setY(o.y + 1.5), 16); for (const e of g.enemies) if (!e.dead && Math.hypot(e.pos.x - o.x, e.pos.z - o.z) < o.R0 + e.r) g.kit.push(e, o.x, o.z, 8, 5); }
        const u = o.t - T, sq = Math.exp(-u * 12) * Math.cos(u * 34) * .28; o.m.quaternion.copy(o.q); const sh = u > .5 ? Math.max(.01, 1 - (u - .5) / .22) : 1; o.m.scale.set(o.s * 2 * sh * (1 + sq * .5), o.s * 2 * sh * (1 - sq), o.s * 2 * sh * (1 + sq * .5)); o.m.position.set(o.x, o.y + o.s * sh * (1 - sq), o.z); if (u > .72) { this.sky.splice(i, 1); o.m.visible = false; g.scene.remove(o.m); (this.pool.gold ||= []).push(o.m); } } }
  }
  sevenOut(up) {
    const g = this.g; if (this.charm('b_mulligan') && !this.saved) { this.saved = true; this.say('Do-over!', PAL.teal, up); g.sfx('bones_set', null, .8, .8); return; }
    this.count.out++; if (this.charm('b_insure') && this.ride) this.blast(this.worth * .5, up); const keep = Math.random() < .08 * this.perk('saved') ? this.streak : 0; this.say(keep ? 'Seven. Streak saved' : 'Seven out', keep ? PAL.teal : PAL.red, up); g.sfx('bones_out', null, .9); this.streak = keep; this.point = this.ride = this.held = 0; HANDS.riding = HANDS.hot = HANDS.held = 0;
    this.gather = 1.25 / (1 + .14 * this.perk('pickup')) / (g.has('C11') ? 1.4 : 1) * (g.has('D11') ? .8 : 1); this.gather0 = this.gather; HANDS.busy = true; HANDS.out = 0; g.fireCd = Math.max(g.fireCd, this.gather); for (const r of this.rolls) r.void = true; for (const d of this.dice) { d.home = 0; d.roll.void = true; } g.kickP -= .02;
  }
  // tap: take what is riding as one safe blast. The point comes off the table, the streak stays
  tap() {
    const g = this.g; if (g.player.dead || g.state === 'between' || this.gather > 0) return true; if (!this.point) { g.sfx('bones_catch', null, .8); HANDS.cash = .12; return true; }
    this.count.cash++; const w = this.worth; g.front(a, 1).setY(g.player.pos.y + 1); this.blast(w, a.clone()); this.say('Cashed in', GREEN, g.front(a, 3).setY(g.player.pos.y + 2)); this.point = this.ride = 0; HANDS.riding = 0; HANDS.cash = 0; for (const r of this.rolls) r.first = true; return true;
  }
  blast(w, at) { const g = this.g, p = g.player.pos, R0 = 4 + Math.min(4, w * .35); g.sfx('bones_cash'); g.fx.ring(a.set(p.x, p.y + .15, p.z), R0, GREEN, .45); g.fx.ring(a.setY(p.y + .5), R0 * .75, PAL.mustard, .35); g.addShake(.5); const d = (14 + w * 13) * this.k * g.dmgMul(); for (const e of [...g.enemies]) { if (e.dead || e.spawnT < .25 || Math.hypot(e.pos.x - p.x, e.pos.z - p.z) > R0 + e.r) continue; g.fx.impact(b.set(e.pos.x, e.pos.y + e.h * .5, e.pos.z), UP, GREEN); g.kit.push(e, p.x, p.z, 11, 4); g.damage(e, d, 'normal'); } }

  update(dt, raw) {
    const g = this.g, p = g.player, H = HANDS; for (const k of ['thr', 'cash', 'win', 'out']) H[k] += raw; H.hot = this.streak; if (g.state === 'between') return;
    if (this.wow > 0) { this.wow -= raw; if (!(this.wowed > 0) && this.streak >= 2) { this.wowed = 1.2; g.slow(.45, .22); } } this.wowed = Math.max(0, (this.wowed || 0) - raw);
    const cad = clamp(60 / (g.gun.cfg.rpm * g.stat.rate * this.rate), .12, 1.4);
    if (this.gather > 0) { this.gather -= dt; if (this.gather <= 0) { H.busy = false; H.back = 0; H.thr = cad * .45; } } else { const was = H.back; H.back = clamp((H.thr - cad * .38) / (cad * .42), 0, 1); if (was < .6 && H.back >= .6) g.sfx('bones_catch', null, .55, rnd(.9, 1.15)); }
    for (const D of this.dice) {
      if (D.home !== undefined) { D.home += dt / Math.max(.3, this.gather0 * .8); a.set(p.pos.x - Math.sin(p.yaw) * .5, p.pos.y + 1.2, p.pos.z - Math.cos(p.yaw) * .5); D.p.lerp(a, Math.min(1, D.home * D.home * .5)); D.p.y += Math.max(0, .5 - D.home) * dt * 9; D.w.set(9, 14, 0); D.q.premultiply(q0.setFromAxisAngle(n.set(.5, .8, .3).normalize(), dt * 16)); if (D.home >= 1) D.dead = true; }
      else if (D.sat === undefined) { this.step(D, dt); if (D.t > 3.2 && !D.face) { const { f } = topFace(D.q); D.face = f.n; D.sat = 0; } } else { D.sat += dt; if (D.done && D.sat > .25) { D.fade = (D.fade ?? 1) - dt / .16; if (D.fade <= 0) D.dead = true; } }
      const s = D.r * 2 * (D.size === 'big' && D.t < .22 ? .35 + .65 * D.t / .22 : 1) * clamp(D.fade ?? 1, .01, 1) * (D.home !== undefined ? Math.max(.25, 1 - D.home * .7) : D.sat < .16 ? 1 + Math.sin(D.sat / .16 * Math.PI) * .22 : 1); D.m.position.copy(D.p); D.m.quaternion.copy(D.q); D.m.scale.setScalar(s);
    }
    while (this.rolls.length) { const r = this.rolls[0]; if (r.void) { this.rolls.shift(); for (const d of r.dice) d.done = true; continue; } if (!r.dice.every(d => d.face)) break; this.rolls.shift(); for (const d of r.dice) d.done = true; this.settle(r); }
    for (let i = this.dice.length - 1; i >= 0; i--) if (this.dice[i].dead) { this.free(this.dice[i]); this.dice.splice(i, 1); }
    this.updSky(dt); if (this.charm('b_fever') && this.streak >= 3 && (this.fT = (this.fT || 0) - dt) <= 0) { this.fT = .06; for (const D of this.dice) if (D.sat === undefined && D.count) g.fx.fire(D.p, .7); }
  }
  clear() { for (const D of this.dice) this.free(D); for (const o of this.sky) { o.m.visible = false; this.g.scene.remove(o.m); (this.pool.gold ||= []).push(o.m); } this.dice.length = this.sky.length = this.rolls.length = 0; if (this.gather > 0) this.gather = .01; }
  modDamage(e, dm) { return dm; }
  hud(h) { const o = this._h ||= {}; o.point = this.point; o.x = this.last?.[0] || 0; o.y = this.last?.[1] || 0; o.streak = this.streak; o.busy = this.gather > 0; o.held = this.held; o.rolls = this.count.rolls; h.hero = o; h.heroTag = this.gather > 0 ? '' : this.point ? `Cash in ${Math.round(14 + this.worth * 13)}` : ''; }
}
const up1 = p => V(p.x, p.y + .4, p.z);

const face = v => v ? `<svg viewBox="0 0 34 34">${pips(17, 17, 0, 30, v, '#d8321f')}</svg>` : '';
const hud = {
  html: '<div class="bb"><div class="bb-p"><small></small><b></b></div><div class="bb-d"><i></i><i></i></div><div class="bb-s"></div></div>',
  css: `.bb{position:absolute;left:max(var(--gx,50%),64px);bottom:var(--gb,14px);transform:translateX(-50%);width:104px;height:50px;pointer-events:none}
.bb-p{position:absolute;left:0;top:0;width:50px;height:50px;border-radius:50%;background:var(--ink);color:var(--cream);box-shadow:inset 0 0 0 3px var(--cream),0 0 0 3px var(--ink),0 5px 0 2px var(--ink);display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1}
.bb-p small{font-size:11px;font-weight:800;line-height:1}.bb-p b{font:400 23px/1 var(--disp)}.bb.on .bb-p{background:var(--cream);color:var(--ink);box-shadow:inset 0 0 0 3px var(--red),0 0 0 3px var(--ink),0 5px 0 2px var(--ink)}.bb.busy .bb-p{background:var(--red);color:var(--cream)}
.bb-d{position:absolute;left:57px;top:1px;display:flex;gap:2px}.bb-d svg{display:block;width:23px;height:23px;stroke:#211510;stroke-width:2.6}.bb-s{transform-origin:0 50%;position:absolute;left:57px;top:28px;font:400 16px/1 var(--disp);color:var(--mus);-webkit-text-stroke:3.5px var(--ink);paint-order:stroke fill;white-space:nowrap}
.lefty .bb{right:auto}.ui:not(.touching) .bb{left:var(--dx,50%);bottom:24px;scale:1.25}`,
  update(el, d, set) {
    const r = el.firstElementChild?.tagName === 'STYLE' ? el.children[1] : el.firstElementChild; if (!r) return; const [P, D, S] = r.children;
    if (set('bbp', d.busy ? 'x' : d.point || 'off' + d.held)) { r.classList.toggle('on', !!d.point); r.classList.toggle('busy', d.busy); P.children[0].textContent = d.busy ? 'Seven' : d.point ? 'Point' : 'First'; P.children[1].textContent = d.busy ? 'out' : d.point || 'roll'; P.animate?.([{ transform: 'rotateY(90deg) scale(1.3)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,1.5,.4,1)' }); }
    if (set('bbd', d.x * 10 + d.y + d.rolls * 100)) { D.children[0].innerHTML = face(d.x); D.children[1].innerHTML = face(d.y); D.animate?.([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 200 }); }
    if (set('bbs', d.streak)) { S.textContent = d.streak ? `Streak ${d.streak}` : ''; if (d.streak) S.animate?.([{ transform: 'scale(1.7)' }, { transform: 'none' }], { duration: 300 }); }
  },
};

export default {
  id: 'roller', name: 'Big Bones', game: 'Craps', tagline: 'Set the point, hit the point', desc: 'Throws giant dice. Make your point and everything blows up. Do not roll a seven.', color: '#f3b63a', price: 8000, start: 'bones',
  weapons: {
    bones:   { name: 'Pair of Bones', kind: 'Two dice', dmg: 45, rpm: 126, mag: 2, pellets: 1, spread: .004, auto: true, kick: 1.1, range: 30, falloff: 60, price: 0, desc: 'One die from each hand. Every throw is a roll, and every roll does something.' },
    fistful: { name: 'Full Cup', kind: 'Dice cup', dmg: 34, rpm: 88, mag: 5, pellets: 1, spread: .05, auto: true, kick: 1.3, range: 18, falloff: 14, price: 3500, desc: 'Two red dice and three white ones, all at once. A white die that matches a red one goes off.' },
    boulder: { name: 'The Boulder', kind: 'One big die', dmg: 138, rpm: 84, mag: 1, pellets: 1, spread: 0, auto: true, kick: 2, range: 26, falloff: 60, price: 7000, desc: 'Bowls through a crowd and curves to the next one. Two bowls make a roll, so you see half of it coming.' },
  },
  models, art, hud,
  charmArt: {
    b_chalk: `<g stroke="#211510" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><g transform="translate(38 60) rotate(-14) scale(1.05)"><rect x="-20" y="-20" width="40" height="40" rx="9" fill="#d8321f"/><circle cx="-10" cy="-10" r="4" fill="#fff0d2" stroke="none"/><circle cx="0" cy="0" r="4" fill="#fff0d2" stroke="none"/><circle cx="10" cy="10" r="4" fill="#fff0d2" stroke="none"/></g><path d="M56 34q14-22 30-6M78 20l8 8-11 4" fill="none"/><g transform="translate(78 48) rotate(12) scale(0.55)"><rect x="-20" y="-20" width="40" height="40" rx="9" fill="#fff0d2"/><circle cx="0" cy="0" r="4" fill="#d8321f" stroke="none"/></g></g>`,
    b_press: `<g stroke="#211510" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><g transform="translate(50 32) rotate(0) scale(0.95)"><rect x="-20" y="-20" width="40" height="40" rx="9" fill="#d8321f"/><circle cx="-10" cy="-10" r="4" fill="#fff0d2" stroke="none"/><circle cx="10" cy="10" r="4" fill="#fff0d2" stroke="none"/><circle cx="10" cy="-10" r="4" fill="#fff0d2" stroke="none"/><circle cx="-10" cy="10" r="4" fill="#fff0d2" stroke="none"/><circle cx="0" cy="0" r="4" fill="#fff0d2" stroke="none"/></g><ellipse cx="50" cy="66" rx="32" ry="10" fill="#f3b63a"/><path d="M18 66v12q0 10 32 10t32-10V66q0 10-32 10T18 66z" fill="#d8321f"/></g>`,
    b_natural: `<g stroke="#211510" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M22 26h56L54 58v20h14v8H32v-8h14V58z" fill="#fff0d2"/><path d="M30 34h40L50 56z" fill="#0fa3a0"/><g transform="translate(64 24) rotate(18) scale(0.5)"><rect x="-20" y="-20" width="40" height="40" rx="9" fill="#d8321f"/><circle cx="-9" cy="-11" r="4" fill="#fff0d2" stroke="none"/><circle cx="9" cy="-11" r="4" fill="#fff0d2" stroke="none"/><circle cx="-9" cy="0" r="4" fill="#fff0d2" stroke="none"/><circle cx="9" cy="0" r="4" fill="#fff0d2" stroke="none"/><circle cx="-9" cy="11" r="4" fill="#fff0d2" stroke="none"/><circle cx="9" cy="11" r="4" fill="#fff0d2" stroke="none"/></g></g>`,
    b_hard: `<g stroke="#211510" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><g transform="translate(30 54) rotate(-10) scale(0.95)"><rect x="-20" y="-20" width="40" height="40" rx="9" fill="#d8321f"/><circle cx="-9" cy="-9" r="4" fill="#fff0d2" stroke="none"/><circle cx="9" cy="9" r="4" fill="#fff0d2" stroke="none"/><circle cx="9" cy="-9" r="4" fill="#fff0d2" stroke="none"/><circle cx="-9" cy="9" r="4" fill="#fff0d2" stroke="none"/></g><g transform="translate(70 46) rotate(12) scale(0.95)"><rect x="-20" y="-20" width="40" height="40" rx="9" fill="#d8321f"/><circle cx="-9" cy="-9" r="4" fill="#fff0d2" stroke="none"/><circle cx="9" cy="9" r="4" fill="#fff0d2" stroke="none"/><circle cx="9" cy="-9" r="4" fill="#fff0d2" stroke="none"/><circle cx="-9" cy="9" r="4" fill="#fff0d2" stroke="none"/></g></g>`,
    b_insure: `<g stroke="#211510" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M14 54q36-68 72 0-9-8-18 0-9-8-18 0-9-8-18 0-9-8-18 0z" fill="#0fa3a0"/><path d="M50 50v30q0 10 11 9" fill="none"/><g transform="translate(30 78) rotate(-8) scale(0.5)"><rect x="-20" y="-20" width="40" height="40" rx="9" fill="#d8321f"/><circle cx="-10" cy="-10" r="4" fill="#fff0d2" stroke="none"/><circle cx="0" cy="0" r="4" fill="#fff0d2" stroke="none"/><circle cx="10" cy="10" r="4" fill="#fff0d2" stroke="none"/></g></g>`,
    b_third: `<g stroke="#211510" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><g transform="translate(26 64) rotate(-12) scale(0.75)"><rect x="-20" y="-20" width="40" height="40" rx="9" fill="#d8321f"/><circle cx="-9" cy="-9" r="4" fill="#fff0d2" stroke="none"/><circle cx="9" cy="9" r="4" fill="#fff0d2" stroke="none"/></g><g transform="translate(74 64) rotate(12) scale(0.75)"><rect x="-20" y="-20" width="40" height="40" rx="9" fill="#d8321f"/><circle cx="-10" cy="-10" r="4" fill="#fff0d2" stroke="none"/><circle cx="10" cy="10" r="4" fill="#fff0d2" stroke="none"/><circle cx="10" cy="-10" r="4" fill="#fff0d2" stroke="none"/><circle cx="-10" cy="10" r="4" fill="#fff0d2" stroke="none"/><circle cx="0" cy="0" r="4" fill="#fff0d2" stroke="none"/></g><g transform="translate(50 32) rotate(0) scale(0.9)"><rect x="-20" y="-20" width="40" height="40" rx="9" fill="#f3b63a"/><circle cx="-9" cy="-11" r="4" fill="#fff0d2" stroke="none"/><circle cx="9" cy="-11" r="4" fill="#fff0d2" stroke="none"/><circle cx="-9" cy="0" r="4" fill="#fff0d2" stroke="none"/><circle cx="9" cy="0" r="4" fill="#fff0d2" stroke="none"/><circle cx="-9" cy="11" r="4" fill="#fff0d2" stroke="none"/><circle cx="9" cy="11" r="4" fill="#fff0d2" stroke="none"/></g></g>`,
    b_mulligan: `<g stroke="#211510" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M20 52a30 30 0 1 1 10 22" fill="none" stroke-width="9"/><path d="M10 40l10 18 16-12z" fill="#d8321f"/><g transform="translate(51 50) rotate(10) scale(0.7)"><rect x="-20" y="-20" width="40" height="40" rx="9" fill="#d8321f"/><circle cx="0" cy="0" r="4" fill="#fff0d2" stroke="none"/></g></g>`,
    b_fever: `<g stroke="#211510" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><g transform="translate(50 50) rotate(8) scale(1.3)"><rect x="-20" y="-20" width="40" height="40" rx="9" fill="#f3b63a"/><circle cx="-9" cy="-11" r="4" fill="#fff0d2" stroke="none"/><circle cx="9" cy="-11" r="4" fill="#fff0d2" stroke="none"/><circle cx="-9" cy="0" r="4" fill="#fff0d2" stroke="none"/><circle cx="9" cy="0" r="4" fill="#fff0d2" stroke="none"/><circle cx="-9" cy="11" r="4" fill="#fff0d2" stroke="none"/><circle cx="9" cy="11" r="4" fill="#fff0d2" stroke="none"/></g><path d="M12 22l8 8M88 22l-8 8M12 80l8-8M88 80l-8-8" fill="none"/></g>`,
  },
  charms: {
    b_chalk:    { tier: 1, name: 'Chalked hands', desc: 'Each die jumps to a second enemy after its first hit' },
    b_press:    { tier: 1, name: 'Press the bet', desc: 'Cashing in and making the point pay half as much again' },
    b_natural:  { tier: 1, name: 'Free drinks',   desc: 'Winning first rolls heal 4. Making the point heals 6' },
    b_hard:     { tier: 2, name: 'The hard way',  desc: 'Doubles go off twice as wide' },
    b_insure:   { tier: 2, name: 'Insurance',     desc: 'When you seven out, half of what was riding still goes off' },
    b_third:    { tier: 2, name: 'Third die',     desc: 'Throw an extra gold die that always goes off' },
    b_mulligan: { tier: 3, name: 'Do-over',       desc: 'The first seven after every point does not count' },
    b_fever:    { tier: 3, name: 'Table fever',   desc: 'With a streak of 3 your dice catch fire and you throw 30% faster' },
  },
  perks: {
    grip:   { name: 'Heavy dice',    desc: '+6% damage from dice',                 max: 5, base: 500 },
    quick:  { name: 'Quick wrists',  desc: 'Throw 5% faster',                      max: 4, base: 450 },
    pickup: { name: 'Fast fingers',  desc: 'Pick the dice up 14% sooner after a seven', max: 3, base: 300 },
    stake:  { name: 'Bigger stake',  desc: 'Every point starts with more riding',  max: 4, base: 600 },
    saved:  { name: 'Lucky chair',   desc: '8% chance to keep your streak on a seven', max: 4, base: 700 },
  },
  unlocks: [
    { rank: 2, kind: 'charm', id: 'b_hard', text: 'The hard way joins the card tables' }, { rank: 3, kind: 'weapon', id: 'fistful', text: 'Full Cup goes on sale' },
    { rank: 4, kind: 'charm', id: 'b_insure', text: 'Insurance joins the card tables' }, { rank: 5, kind: 'perk', id: 'stake', text: 'Bigger stake goes on sale' },
    { rank: 6, kind: 'start', id: 'hotstart', text: 'Start every run with a streak of 1' }, { rank: 7, kind: 'weapon', id: 'boulder', text: 'The Boulder goes on sale' },
    { rank: 8, kind: 'charm', id: 'b_third', text: 'Third die joins the card tables' }, { rank: 9, kind: 'perk', id: 'saved', text: 'Lucky chair goes on sale' },
    { rank: 10, kind: 'charm', id: 'b_mulligan', text: 'Do-over joins the card tables' }, { rank: 11, kind: 'charm', id: 'b_fever', text: 'Table fever joins the card tables' },
    { rank: 12, kind: 'start', id: 'sip', text: 'Making the point heals 3' },
  ],
  make: (g, def) => new Roller(g, def),
};
