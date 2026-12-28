// Auntie Bingo. Balls with numbers daub a 3x3 card. A finished line can be called at once, or left to grow while the caller counts.
import * as THREE from 'three';
import { Hero } from './base.js';
import { PAL } from '../config.js';
import { HAND, COLS, OFF, GOLD, models, art, ballMesh, dress, stamper, duck, splat, bubble } from './bingo-art.js';
import { deck } from './bingo-deck.js';
import { Arms, EXTRA } from './bingo-arms.js';
import { models as armModels, art as armArt } from './bingo-arms-art.js';

const V = () => new THREE.Vector3(), a = V(), b = V(), c3 = V(), e3 = new THREE.Euler(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), rnd = (l, h) => l + Math.random() * (h - l), ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const LINES = [['row', 0, 1, 2], ['row', 3, 4, 5], ['row', 6, 7, 8], ['col', 0, 3, 6], ['col', 1, 4, 7], ['col', 2, 5, 8], ['dia', 0, 4, 8], ['dia', 2, 4, 6]];
const NAME = { row: 'Rollers', col: 'Daubers', dia: 'Tea break', all: 'Everything' }, POW = [0, 1, 1.7, 2.3, 2.8, 3.2, 3.5, 3.8, 4, 4.2];

class Bingo extends Hero {
  start() { this.arms?.clear(); this.arms ||= new Arms(this); this.teaT = 0; this.balls = []; this.pool = []; this.fxs = []; this.rackT = 0; this.shot = 0; this.shield = 0; this.calls = 0; this.best = 0; this.gold = 0; this.wv = 0; this.roll = 0; this.ko = 0; this.owT = 0; this.deal(); Object.assign(HAND, { rack: 0, line: 0, call: 0 }); const w = this.g._sw; if (w) { w.removeFromParent(); this.g._sw = null; } }
  recalc(st) { st.maxHp += 8 * this.perk('cardigan'); }
  mount(gun) {
    this.rackT = 0; const vm = this.g.vm, dau = gun.id === 'dauber', own = armModels[gun.id]; this.g.gun.max = this.cap(); HAND.rack = 0; this.arms.ready(gun.id);
    if (!vm.tapBox) { // what the thumb hits: a box over the cage. It is never drawn
      const m = vm.tapBox = new THREE.Mesh(new THREE.BoxGeometry(...own ? own.tap.slice(0, 3) : [.205, .145, .10])); m.name = 'reels'; m.visible = false;
      if (dau) { const P = new THREE.Object3D(); models.dauber.pose(.5, P, 0); P.updateMatrix(); const D = new THREE.Matrix4().makeTranslation(.026, -.243 + .07, -.545 - .06).premultiply(P.matrix.clone().invert()); D.decompose(m.position, m.quaternion, m.scale); vm.root.add(m); } else { own ? m.position.fromArray(own.tap, 3) : m.position.set(0, .075, -.06); vm.rig.add(m); }
      if (!dau) { const n = vm.nextBall = ballMesh(); vm.numK = own?.num || .031; vm.numY = own ? 0 : .006; n.scale.setScalar(vm.numK); n.position.set(0, vm.numY, own ? 0 : -.003); (own ? vm.bits.num : vm.rig).add(n); }
    }
    this.pick(); if (gun.ammo <= 0 && gun.cfg.melee) gun.ammo = gun.max;
  }
  // ------------------------------------------------------------ the card
  deal(keep) { // keep: squares that stay stamped on the next card
    const pool = [1, 2, 3].map((_, k) => Array.from({ length: 10 }, (_, i) => k * 10 + i + 1)); this.n = Array.from({ length: 9 }, (_, i) => pool[i % 3].splice(Math.random() * pool[i % 3].length | 0, 1)[0]); this.d = keep || Array(9).fill(false); this.lines = []; this.clock = 0; this.serial = (this.serial || 0) + 1;
    if (this.charm('bfree')) this.d[4] = true; if (keep) this.check(); this.pick();
  }
  pick() { // the next ball in the cup
    const g = this.g, w = (g.slots?.length ? g.gun.cfg.luck || .5 : .5) + (g.stat?.match || 0), left = this.n.map((x, i) => i).filter(i => !this.d[i]); this.gold++; const gold = this.charm('bgold') && this.gold % 12 === 0;
    if (gold || (left.length && Math.random() < w)) { const i = left[Math.random() * left.length | 0] ?? 4; this.next = { num: this.n[i], i, gold, col: gold ? GOLD : COLS[i % 3] }; } else { let x; do x = 1 + (Math.random() * 30 | 0); while (this.n.includes(x)); this.next = { num: x, i: -1, col: OFF }; }
    const m = g.vm?.nextBall; if (m && this.g.hero === this) { dress(m, this.next.num, this.next.col); this.pop = 1; }
  }
  daub(i, at, quiet) {
    if (i < 0 || this.d[i]) return false; const g = this.g; this.d[i] = true; const k = this.d.filter(Boolean).length; g.sfx('b_daub', null, .9, 1 + k * .06); if (at && !g.boss) { g.fx.text3d(a.copy(at).setY(at.y + .7), String(this.n[i]), COLS[i % 3]); } if (at) g.fx.sparkle(at, COLS[i % 3]);
    if (this.card('H11')) g.heal(1); if (this.card('D11') && this.n[i] % 2) this.spare(); if (k >= (this.card('D13') ? 8 : 9)) { this.blackout(k); return true; }
    if (!this.check() && !quiet && this.charm('bextra') && Math.random() < .3) { const l = this.wish(); if (l >= 0) g.after(.12, () => this.serial && !this.d[l] && this.daub(l, null, true)); }
    return true;
  }
  check() { // finds the finished lines. True when there is a new one
    const g = this.g, was = this.lines.length; this.lines = LINES.filter(l => this.d[l[1]] && this.d[l[2]] && this.d[l[3]]); if (this.charm('bfour') && this.d[0] && this.d[2] && this.d[6] && this.d[8]) this.lines.push(['all', 0, 2, 6, 8]);
    if (this.lines.length <= was) return false; if (!was) this.clock = this.clockMax = this.time(); g.sfx('b_line', null, 1, 1 + Math.min(4, was) * .12); g.buzz(30); g.kickP += .012; return true;
  }
  bonus(at) { const g = this.g; g.after(.05, () => { if (!g.running || g.player.dead) return; const w = this.wish(); if (w >= 0) this.daub(w, at || null, true); }); } // a free stamp on the best square
  spare() { const g = this.g, e = g.kit.aimed(30); if (e) this.throw(g.front(V(), .7), V().set(e.pos.x, e.pos.y + e.h * .6, e.pos.z), this.def.weapons.cage, { num: 1 + (Math.random() * 30 | 0), i: -1, col: OFF }, 1); }
  hits(stamp) { return (1 + (this.g.stat.hit || 0)) * (stamp && this.card('S10') ? 1.3 : 1); }
  wish() { let best = -1, bs = -1; for (let i = 0; i < 9; i++) if (!this.d[i]) { let s = Math.random() * .5 + (i === 4 ? .3 : 0); for (const l of LINES) if (l.indexOf(i, 1) > 0) s += [0, .4, 3][l.slice(1).filter(x => this.d[x]).length] || 0; if (s > bs) { bs = s; best = i; } } return best; }
  time() { return 8 + .8 * this.perk('watch') + (this.charm('bcaller') ? 5 : 0); }
  call(late) {
    const g = this.g, L = this.lines, n = L.length; if (!n) return; const k0 = POW[Math.min(9, n)] * (1 + .1 * this.perk('voice')) * (late && !this.charm('bcaller') ? .6 : 1), k = k0 * (1 + (this.card('S13') && n > 2 ? .8 : 0) + (this.card('H13') && g.player.hp >= g.stat.maxHp * .8 ? .4 : 0) + (this.card('C13') ? .08 * Math.max(0, this.clockMax - this.clock) : 0) + (this.card('C14') ? 1 : 0)), cnt = { row: 0, col: 0, dia: 0 }; for (const l of L) if (l[0] === 'all') { cnt.row++; cnt.col++; cnt.dia++; } else cnt[l[0]]++;
    this.calls++; g.items.trick(n); this.best = Math.max(this.best, n); HAND.call = 1; g.sfx(late ? 'b_late' : 'b_call', null, 1, 1 + Math.min(4, n - 1) * .08); g.fx.text3d(g.front(a, 3.4), late ? 'Late call' : n > 1 ? `Bingo x${n}!` : 'Bingo!', late ? PAL.cream : PAL.red); g.addShake(.4 + n * .2); g.fovK = 1; g.world.pulse(1); g.addHeat(.4 * n); g.buzz(40); if (n > 1) g.fx.confetti(g.front(a, 3), 30 + n * 20);
    if (cnt.row) this.rollers(3 + (cnt.row - 1) * 2 + (this.card('S11') ? 4 : 0), k); if (cnt.col) this.stamps(5 + 3 * cnt.col, k); if (cnt.dia) { this.tea(cnt.dia, k0); if (this.card('H12')) g.after(.05, () => { if (g.running) g.kit.boom(a.copy(g.player.pos).setY(g.player.pos.y + 1), 6, 120 * k, PAL.teal); }); } if (this.charm('btea')) g.heal(g.stat.maxHp * .06); if (this.charm('bducks')) for (const s of [-1, 1]) this.quack(s, k); this.paid(n);
    this.deal(this.card('D14') ? this.d.map((x, i) => x && !L.some(l => l.indexOf(i, 1) > 0)) : null);
  }
  paid(n) { // what a call sets off besides its lines
    const g = this.g, u = g.gun; if (this.card('S14')) this.roll = Math.min(10, this.roll + 1); if (this.card('D10')) g.dumpChips(g.front(V(), 2.5), 3 * n, 3 + g.wave * .6);
    if (this.card('C10')) { this.rackT = 0; if (u.cfg.melee) u.ammo = 1; else { u.ammo = u.max = Math.max(u.max, this.cap()); u.first = true; } g.sfx('mag_ready', null, .5, 1.15); }
  }
  blackout(k9) {
    const g = this.g; this.calls++; g.items.trick(3); this.best = 9; HAND.call = 1; g.sfx('b_full'); g.sfx('jackpot', null, .8); g.slow(.25, .9); g.addShake(1.6); g.world.pulse(2.5); g.ui.announce('Full card!', 'Everybody down', 'gold'); g.fx.confetti(g.front(a, 4), 150); g.heal(g.stat.maxHp * (k9 < 9 ? .15 : .3)); g.addHeat(3); this.paid(Math.min(5, this.lines.length + 1));
    const k = 3 * (1 + .1 * this.perk('voice')); this.shield = Math.max(this.shield, 2); this.stamps(10, 1.6); let i = 0; const w = g.wave; for (const e of [...g.enemies]) if (!e.dead && e.spawnT > .25) g.after(.25 + .09 * i++, () => { if (g.wave === w && !e.dead) this.drop(e, 190 * k, 1.5); }); for (; i < 12; i++) g.after(.25 + .09 * i, () => { if (g.running && g.wave === w) this.drop(null, 190 * k, 1.2); }); this.deal();
  }
  // ------------------------------------------------------------ line powers
  put(m, o) { this.g.scene.add(m); m.visible = true; const f = { m, t: 0, ...o }; this.fxs.push(f); return f; }
  rollers(n, k) { // giant balls bowl forward side by side
    const g = this.g, p = g.player, y = p.yaw, dx = -Math.sin(y), dz = -Math.cos(y); n = Math.min(9, n); for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 1.75, m = dress(ballMesh(), 1 + (Math.random() * 30 | 0), COLS[i % 3]); m.scale.setScalar(.05); this.put(m, { k: 'roll', x: p.pos.x + dx * 1.6 - dz * o, z: p.pos.z + dz * 1.6 + dx * o, y0: p.pos.y, vx: dx * 15, vz: dz * 15, d: 88 * k, hit: new Set(), wait: i * .03 }); }
  }
  stamps(T, k) { this.stT = Math.max(this.stT || 0, T); this.stK = k; this.stN = 0; }
  drop(e, d, R = 1.1) { // something heavy from the ceiling
    const g = this.g, w = g.world.bounds; let x = e?.pos.x, z = e?.pos.z; if (!e) for (let i = 0; i < 20; i++) { x = rnd(w.minX + 2, w.maxX - 2); z = rnd(w.minZ + 2, w.maxZ - 2); if (g.walk.fair(x, z)) break; } const m = R > 1.15 ? dress(ballMesh(), 1 + (Math.random() * 30 | 0), COLS[Math.random() * 3 | 0]) : stamper(); if (R > 1.15) m.scale.setScalar(R * .8); this.put(m, { k: 'drop', e, x, z, y: g.space.groundAt(x, z, .3, e ? e.pos.y + .5 : .5), d, R, big: R > 1.15 });
  }
  tea(n, k) { const g = this.g; g.heal(g.stat.maxHp * Math.min(.18, .05 * k) * (1 + (g.stat.tea || 0))); if (g.time > (this.teaT || 0)) { this.shield = Math.min(2, this.shield + 1); this.teaT = g.time + 9; } g.sfx('drink'); g.fx.ring(a.copy(g.player.pos).setY(g.player.pos.y + .2), 3, PAL.teal, .5); }
  quack(s, k) { const p = this.g.player, m = duck(); m.scale.setScalar(1.2); this.put(m, { k: 'duck', x: p.pos.x + Math.cos(p.yaw) * s, z: p.pos.z - Math.sin(p.yaw) * s, d: 90 * k, yaw: p.yaw + Math.PI }); this.g.sfx('b_duck', null, .7, 1 + s * .08); }
  onKill() { if (this.card('D12') && ++this.ko % 3 === 0) this.bonus(); }
  onDash() { if (this.card('C12')) this.rollers(2, .55); }
  onHurt(dm) { if (this.card('H14') && this.g.time > (this.owT || 0)) { this.owT = this.g.time + .5; this.bonus(); } if (this.shield <= 0) { if (this.card('H10') && this.lines.length) this.g.player.hp += dm * .25; return; } this.shield--; const g = this.g, p = g.player; p.hp += dm; g.sfx('pad', null, 1, .8); g.fx.ring(a.copy(p.pos).setY(p.pos.y + .3), 2.6, PAL.teal, .4); g.fx.text3d(g.front(a, 2.4), 'Blocked!', PAL.teal); }
  modDamage(e, dm) { return dm * (e.inkT > this.g.time ? 1.25 : 1) * (this.roll > 0 && this.card('S14') ? 1 + .12 * this.roll : 1); }
  // ------------------------------------------------------------ racking and the tap
  cap() { const g = this.g; return g.gun.cfg.mag + (g.gun.cfg.melee ? 0 : this.perk('cage') * (g.gun.cfg.mag > 20 ? 3 : 1)); }
  beginReload(first) { const g = this.g; if (this.rackT > 0) return true; this.rackMax = this.rackT = (first ? .55 : g.gun.cfg.rack || .9) / (1 + .1 * this.perk('wrist') + (g.stat.rack || 0)); g.gun.ammo = 0; g.sfx(this.arms.has(g.gun.id) ? 'rack_' + g.gun.id : 'b_rack', null, .8, 1 / Math.sqrt(this.rackMax)); return true; }
  tap() { const g = this.g; if (g.player.dead || g.state === 'between') return true; if (this.lines.length) this.call(false); else if (!g.gun.cfg.melee && g.gun.ammo < g.gun.max && g.buffs.loaded <= 0) this.beginReload(); return true; }
  // ------------------------------------------------------------ firing
  volley(cfg, gun, o, d, mz) {
    const g = this.g; if (this.arms.has(gun.id)) { this.arms.fire(cfg, gun, o, d, mz); return true; } if (cfg.melee) { this.slam(cfg, gun); return true; }
    const n = this.next; b.copy(o).addScaledVector(d, 16); this.throw(mz, b, cfg, n, 1, gun.first); for (const s of g.items.fan()) { c3.copy(b).addScaledVector(a.set(-d.z, 0, d.x), s * 2.2); this.throw(mz, c3, cfg, { num: 1 + (Math.random() * 30 | 0), i: -1, col: OFF }, .6); }
    this.pick(); return true;
  }
  throw(from, to, cfg, n, k, first) {
    if (this.balls.length > 44) return; const m = this.pool.pop() || ballMesh(); dress(m, n.num, n.col); const r = (cfg.size || .17) * (this.charm('bblow') ? 1.45 : 1) * (n.gold ? 1.4 : 1) * (1 + this.g.items.cur.size * .55); m.scale.setScalar(r); m.visible = true; m.position.copy(from); this.g.scene.add(m); const v = V().subVectors(to, from).normalize().multiplyScalar(cfg.speed || 40); v.y += 1.1;
    const B = { m, p: from.clone(), v, r, cfg: { ...cfg, dmg: cfg.dmg * k * (n.gold ? 3 : 1) }, n, first, left: cfg.hops || 1, wall: 3, t: 0, dist: 0, hit: null, any: false }, F = this.g.items.born(B).fx; B.left += F.bounce + F.pierce; B.wall += F.bounce; this.balls.push(B);
  }
  updBalls(dt) {
    const g = this.g, cq = g.camera.quaternion; for (let i = this.balls.length - 1; i >= 0; i--) {
      const s = this.balls[i]; g.items.fly(s, s.p, s.v, dt, s.r, s.left >= 0); s.t += dt; s.v.y -= 9 * dt; if (this.charm('bmag') && !s.any) { const e = g.nearest(s.p, 7, []); if (e) { a.set(e.pos.x, e.pos.y + e.h * .6, e.pos.z).sub(s.p); const sp = s.v.length(), l = a.length() || 1; if (a.dot(s.v) > 0) s.v.addScaledVector(a, sp * 5 * dt / l).setLength(sp); } }
      const l = s.v.length() || 1, st = l * dt; a.copy(s.v).divideScalar(l); const h = g.space.ray(s.p.x, s.p.y, s.p.z, a.x, a.y, a.z, st + .05), ht = h.solid ? h.t : 1e9, nx = h.nx, ny = h.ny, nz = h.nz, max = Math.min(st, ht); let dead = s.t > 1.9 || s.p.y < -3;
      const pr = g.props.length ? g.castProp(s.p, a, max + .05) : null, E = g.castEnemy(s.p, a, max, s.hit ? [s.hit] : null, s.r * .8 + .1);
      if (pr && (!E.e || pr.t < E.t) && !s.any) { g.volleyId = (g.volleyId || 0) + 1; g.hitProp(pr.e, s.cfg, b.copy(s.p)); s.any = true; if (s.n.i >= 0) this.daub(s.n.i, null); dead = true; }
      else if (E.e) { const e = E.e, head = E.head; s.p.addScaledVector(a, E.t); s.dist += E.t; g.procs = 1; g.items.carry(s); const gun = g.gun, f = gun.first, fresh = !s.any && s.n.i >= 0 && this.n[s.n.i] === s.n.num && !this.d[s.n.i]; gun.first = !!s.first && !s.any; b.copy(s.p); c3.copy(a); g.bulletHit(e, s.cfg, gun, head, s.dist, b, c3, this.hits(fresh)); gun.first = f;
        if (!s.any && s.n.i >= 0 && this.n[s.n.i] === s.n.num) { this.daub(s.n.i, s.p); if (s.n.gold) for (let q = 0; q < 2; q++) { const w = this.wish(); if (w >= 0) this.daub(w, null, true); } } s.any = true; s.hit = e; s.first = false;
        if (this.charm('bblow')) { const R = 1.9; g.fx.explosion(s.p, R, s.n.col); g.sfx('explode', s.p, .3, 1.7); for (const o of [...g.enemies]) if (o !== e && !o.dead && o.spawnT > .25 && Math.hypot(o.pos.x - s.p.x, o.pos.z - s.p.z) < R + o.r) g.damage(o, s.cfg.dmg * .45 * g.dmgMul(), 'normal'); }
        const t = s.left-- > 0 && g.nearest(s.p, 8, [e]); if (t) { s.v.set(t.pos.x - s.p.x, t.pos.y + t.h * .6 - s.p.y, t.pos.z - s.p.z).setLength(27); s.v.y += 1.2; s.cfg.dmg *= .6; s.t = Math.min(s.t, .9); g.sfx('b_tock', s.p, .5, rnd(.95, 1.15)); } else { s.v.set(-a.x * 3 + rnd(-2, 2), 5.5, -a.z * 3 + rnd(-2, 2)); s.left = -1; s.t = Math.max(s.t, 1.35); }
      } else if (h.solid && ht <= st + .05) { if (s.wall-- <= 0) dead = true; if (!s.any && s.wall === 2) { g.kit.onMiss(b.copy(s.p), s.cfg.dmg * g.dmgMul() * .75, 0); } s.p.set(h.x + nx * .08, h.y + ny * .08, h.z + nz * .08); const dn = s.v.x * nx + s.v.y * ny + s.v.z * nz; s.v.x -= 1.65 * dn * nx; s.v.y -= 1.65 * dn * ny; s.v.z -= 1.65 * dn * nz; s.v.multiplyScalar(.72); s.sq = 1; g.sfx('b_tock', s.p, .3, rnd(.8, 1)); }
      else { s.p.addScaledVector(s.v, dt); s.dist += st; }
      s.sq = Math.max(0, (s.sq || 0) - dt * 7); s.m.position.copy(s.p); s.m.quaternion.copy(cq); const q = s.r * Math.min(1, .45 + s.t * 7) * Math.min(1, (1.95 - s.t) * 6); s.m.scale.set(q * (1 + .3 * s.sq), q * (1 - .3 * s.sq), q);
      if (dead) { g.items.carry(s); g.items.end(s.p, s.v, s.cfg.dmg * g.dmgMul(), !!s.hit); g.fx.smoke(s.p, .25); this.balls.splice(i, 1); g.scene.remove(s.m); this.pool.push(s.m); }
    }
  }
  // ------------------------------------------------------------ the big dauber: overhead slam, ink on the floor
  slam(cfg, gun) {
    const g = this.g, fx = g.items.born({}); g.after(.36 / (1.7 * g.stat.rate), () => { if (!g.running || g.player.dead || g.gun !== gun) return; const p = g.player, sn = -Math.sin(p.yaw), cs = -Math.cos(p.yaw), R = 3.1 * (this.charm('bblow') ? 1.3 : 1) * (this.charm('triple') ? 1.25 : 1) * g.items.reach(), x = p.pos.x + sn * 2.7, z = p.pos.z + cs * 2.7, y = p.pos.y; let n = 0; g.procs = 3; g.volleyId = (g.volleyId || 0) + 1; g.items.carry(fx); const cut = [];
      g.fx.ring(a.set(x, y + .1, z), R, '#f0527f', .35); g.fx.explosion(a.set(x, y + .3, z), R * .5, '#f0527f'); g.sfx('dauber_hit', null, 1, rnd(.94, 1.05)); g.addShake(1); g.kickP -= .035; const S = splat(); S.scale.setScalar(.2); this.put(S, { k: 'ink', x, y: g.space.groundAt(x, z, .3, y + .4) + .04, z, R, T: 4.2 });
      const best = gun.last ? 2 : 1; if (gun.last) g.items.load(); for (const e of [...g.enemies]) { if (e.dead || e.spawnT < .25) continue; const l = Math.hypot(e.pos.x - x, e.pos.z - z) - e.r; if (l > R || Math.abs(e.pos.y - y) > 3.2) continue; n++; cut.push(e); b.set(e.pos.x, e.pos.y + e.h * .7, e.pos.z); c3.set(e.pos.x - p.pos.x, 0, e.pos.z - p.pos.z).normalize(); const f = gun.last; gun.last = false; g.bulletHit(e, best > 1 ? cfg.heavy ||= { ...cfg, dmg: cfg.dmg * 1.6 } : cfg, gun, false, 1, b, c3, this.hits(true)); gun.last = f; e.inkT = g.time + 4; if (!e.cfg.boss && !e.dead) { e.vel.y = 4; e.grounded = false; } } g.items.swing(cfg, cut);
      let q = null, bk = .3; const o = g.camera.position; for (const w of g.props) { a.copy(w.pos).setY(w.pos.y + 1.3).sub(o); const l = a.length(), k = (a.x * sn + a.z * cs) / l - (g.bust(w) ? .4 : 0); if (l < cfg.melee + 2.5 && k > bk) { bk = k; q = w; } } if (q) { g.hitProp(q, cfg); n++; }
      if (n) { g.hitstop = Math.max(g.hitstop, .06); for (let i = 0; i < (n > 2 ? 2 : 1); i++) { const w = this.wish(); if (w >= 0) this.daub(w, i ? null : a.set(x, y + 1, z), !!i); } } });
  }
  slamPose() {
    const g = this.g, r = g.vm.root, u = 1 - g.recoil; if (g.recoil <= 0) return; const up = ease(u / .17), dn = Math.pow(Math.max(0, Math.min(1, (u - .19) / .16)), 2), bk = ease((u - .56) / .44), port = g.camera.aspect < 1;
    qa.setFromEuler(e3.set(1.95, 0, 0)); qb.setFromEuler(e3.set(-.18, 0, 0)); qa.slerp(qb, dn); a.set(.05, .02, -.44).lerp(b.set(.02, port ? -.26 : -.22, port ? -.72 : -.62), dn); const k = up * (1 - bk); r.quaternion.slerp(qa, k); r.position.lerp(a, k); if (dn >= 1 && u < .5) r.position.y += Math.sin((u - .35) * 60) * .008;
  }
  // ------------------------------------------------------------ every frame
  update(dt, raw) {
    const g = this.g, p = g.player, live = g.state === 'fight' && !p.dead, kt = g.kit; if (this.wv !== g.wave) { this.wv = g.wave; this.roll = 0; }
    if (this.rackT > 0) { this.rackT -= dt; if (this.rackT <= 0) { this.rackT = 0; g.gun.max = this.cap(); g.gun.ammo = g.gun.max; g.gun.first = true; if (this.flC === this.calls) g.items.flop(LINES.some(l => l.slice(1).filter(x => this.d[x]).length === 2)); this.flC = this.calls; g.items.load(); g.sfx('mag_ready', null, .5, 1.15); } } HAND.rack = this.rackT > 0 ? 1 : 0; HAND.line += ((this.lines.length ? 1 : 0) - HAND.line) * Math.min(1, raw * 10); HAND.call = Math.max(0, HAND.call - raw * 1.6);
    const nb = g.vm?.nextBall; if (nb) { this.pop = Math.max(0, (this.pop || 0) - raw * 6); nb.visible = this.rackT <= 0 && g.gun.ammo > 0; nb.scale.setScalar(g.vm.numK * (1 + .5 * this.pop)); nb.position.y = g.vm.numY + .02 * this.pop; } if (g.gun.id === 'dauber') this.slamPose();
    if (live && this.lines.length) { const o = this.clock; this.clock -= dt; if (this.clock < 3 && Math.ceil(o * 2) !== Math.ceil(this.clock * 2)) g.sfx('b_tock', null, .7, 1.5); if (this.card('C11')) g.buffs.speed = Math.max(g.buffs.speed, .12); if (this.clock <= 0) this.call(true); else if (this.card('C14') && this.clockMax - this.clock > .2) this.call(false); }
    if (this.stT > 0 && live) { this.stT -= dt; this.stN -= dt; if (this.stN <= 0) { this.stN = this.card('S12') ? .31 : .62; let e = null, bd = 17; for (const x of g.enemies) if (!x.dead && x.spawnT > .3 && !(x.guard && g.enemies.length > 1)) { const d = Math.hypot(x.pos.x - p.pos.x, x.pos.z - p.pos.z) + Math.random() * 3; if (d < bd) { bd = d; e = x; } } if (e) this.drop(e, 52 * this.stK); } }
    this.updBalls(dt); this.arms.update(dt, raw);
    if (this.shield > 0) { const s = this.sh ||= bubble(); if (!s.parent) g.scene.add(s); s.visible = true; s.children.forEach((m, i) => { m.visible = i < this.shield * 2; const q = g.time * 2.2 + i / (this.shield * 2) * 6.283; m.position.set(p.pos.x + Math.cos(q) * 1.35, p.pos.y + .75, p.pos.z + Math.sin(q) * 1.35); m.quaternion.copy(g.camera.quaternion); }); } else if (this.sh) this.sh.visible = false;
    for (let i = this.fxs.length - 1; i >= 0; i--) { const f = this.fxs[i], m = f.m; f.t += dt; let done = false;
      if (f.k === 'roll') { if (f.wait > 0) { f.wait -= dt; continue; } f.x += f.vx * dt; f.z += f.vz * dt; const C = g.camera.position, R = Math.min(.85, f.t * 5) * Math.max(.2, Math.min(1, Math.hypot(C.x - f.x, C.z - f.z) / 6)); /* small in your face, full size out in the room */ const w = g.world.bounds; m.scale.setScalar(R); m.position.set(f.x, f.y0 + R + Math.abs(Math.sin(f.t * 7)) * .22, f.z); m.quaternion.copy(g.camera.quaternion); m.rotateZ(-f.t * 7); for (const e of [...g.enemies]) if (!e.dead && e.spawnT > .25 && !f.hit.has(e) && Math.hypot(e.pos.x - f.x, e.pos.z - f.z) < 1.05 + e.r && Math.abs(e.pos.y - f.y0) < 3) { f.hit.add(e); g.sfx('b_tock', e.pos, 1, .6); kt.push(e, f.x - f.vx * .1, f.z - f.vz * .1, 9, 5); g.damage(e, kt.dmg(f.d), 'normal'); g.shakeAt(e.pos, .3); } done = f.t > 2.1 || f.x < w.minX || f.x > w.maxX || f.z < w.minZ || f.z > w.maxZ || !g.walk.fair(f.x, f.z); if (done) g.fx.explosion(m.position, 1.4, PAL.mustard); }
      else if (f.k === 'drop') { const T = f.big ? .5 : .38; if (f.e && !f.e.dead && f.t < T * .7) { f.x = f.e.pos.x; f.z = f.e.pos.z; } const k = Math.min(1, f.t / T); m.position.set(f.x, f.y + (1 - k * k) * 8 + (f.big ? f.R * .8 : 0), f.z); if (f.big) m.quaternion.copy(g.camera.quaternion); if (k >= 1 && !f.hitDone) { f.hitDone = true; g.sfx(f.big ? 'explode' : 'b_daub', a.set(f.x, f.y, f.z), .7, .8); g.fx.ring(a.set(f.x, f.y + .1, f.z), f.R + .5, f.big ? PAL.mustard : PAL.pink, .3); if (f.big) g.fx.explosion(a.setY(f.y + .6), f.R + .3, PAL.mustard); g.shakeAt(a, .25); for (const e of [...g.enemies]) if (!e.dead && e.spawnT > .25 && Math.hypot(e.pos.x - f.x, e.pos.z - f.z) < f.R + e.r) { g.damage(e, kt.dmg(f.d), f.big ? 'crit' : 'normal'); e.inkT = g.time + 3; } } if (f.hitDone) { const q = (f.t - T) / .28; m.scale.y = (f.big ? f.R * .8 : 1) * (1 - .35 * Math.sin(Math.min(1, q) * 3.14)); if (q > .5) m.position.y += (q - .5) * 3; done = q > 1.6; } }
      else if (f.k === 'duck') { const e = g.nearest(f, 40, []) || null; let ty = f.yaw; if (e) ty = Math.atan2(e.pos.x - f.x, e.pos.z - f.z); let q = ty - f.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); f.yaw += q * Math.min(1, dt * 7); f.x += Math.sin(f.yaw) * 7.5 * dt; f.z += Math.cos(f.yaw) * 7.5 * dt; m.position.set(f.x, g.space.groundAt(f.x, f.z, .2, 1.4) + Math.abs(Math.sin(f.t * 14)) * .15, f.z); m.rotation.set(0, f.yaw, Math.sin(f.t * 14) * .22); if ((e && Math.hypot(e.pos.x - f.x, e.pos.z - f.z) < e.r + .7) || f.t > 6) { done = true; g.sfx('b_duck', m.position, 1, 1.3); kt.boom(a.copy(m.position).setY(m.position.y + .4), 2.6, f.d, PAL.mustard); } }
      else if (f.k === 'ink') { m.position.set(f.x, f.y, f.z); m.scale.setScalar(f.R * Math.min(1, .3 + f.t * 6)); m.material.opacity = .72 * Math.min(1, (f.T - f.t) * 1.5); for (const e of g.enemies) if (!e.dead && !e.cfg.boss && e.grounded && Math.hypot(e.pos.x - f.x, e.pos.z - f.z) < f.R) { const q = Math.exp(-dt * 9); e.vel.x *= q; e.vel.z *= q; e.inkT = Math.max(e.inkT || 0, g.time + .3); } done = f.t > f.T; }
      if (done) { g.scene.remove(m); if (f.k === 'ink') m.material.dispose(); this.fxs.splice(i, 1); } }
  }
  clear() { if (!this.balls) return; this.arms.clear(); const s = this.g.scene; for (const x of this.balls) { s.remove(x.m); this.pool.push(x.m); } this.balls.length = 0; for (const f of this.fxs) { s.remove(f.m); if (f.k === 'ink') f.m.material.dispose(); } this.fxs.length = 0; this.stT = 0; if (this.sh) { s.remove(this.sh); } }
  hud(h) { const d = h.hero ||= { hot: [] }; d.n = this.n; d.d = this.d; d.serial = this.serial; d.lines = this.lines; d.clock = this.lines.length ? Math.max(0, this.clock / this.clockMax) : 0; d.next = this.next; d.touch = this.g.input.st.device === 'touch'; d.rack = this.rackT > 0; }
}

const CSS = `
.h-hero{position:absolute;right:calc(12px + var(--sr));top:calc(78px + var(--st));width:96px;pointer-events:none;font-family:var(--disp);z-index:2}
.lefty .h-hero{right:auto;left:calc(12px + var(--sl))}
.bg-c{position:relative;display:grid;grid-template-columns:repeat(3,1fr);gap:3px;padding:5px;border-radius:12px;background:var(--cream);box-shadow:0 0 0 3px var(--ink),0 4px 0 3px var(--ink)}
.bg-s{position:relative;aspect-ratio:1;border-radius:6px;background:#fffaf0;color:var(--ink);display:grid;place-items:center;font-size:1.05em;line-height:1;box-shadow:inset 0 0 0 1.5px rgba(33,21,16,.35)}
.bg-s i{position:absolute;inset:1px;border-radius:50%;background:var(--c);opacity:0;transform:scale(2.4)}.bg-s b{position:relative;font-weight:400}
.bg-s.on i{opacity:1;transform:none;transition:transform .16s cubic-bezier(.3,1.7,.5,1),opacity .06s}.bg-s.on b{color:#fff6df}
.bg-s.nx{box-shadow:inset 0 0 0 3px var(--c)}
.bg-s.ln{background:var(--mus)}.bg-s.ln i{animation:bgp .5s infinite alternate}@keyframes bgp{to{transform:scale(1.14)}}
.bg-k{margin:9px 0 0;border-radius:12px;background:var(--red);color:var(--cream);text-align:center;box-shadow:0 0 0 3px var(--ink),0 4px 0 3px var(--ink);padding:4px 4px 6px;visibility:hidden;position:relative;overflow:hidden}
.bg-k.on{visibility:visible;animation:bgk .45s infinite alternate}@keyframes bgk{to{transform:scale(1.05)}}
.bg-k b{display:block;font-weight:400;font-size:19px;line-height:1.1}.bg-k span{display:block;font:700 12px/1.15 var(--body,inherit)}
.bg-k u{position:absolute;left:0;bottom:0;height:5px;width:100%;background:var(--mus);transform-origin:0 50%}
.bg-c.new{animation:bgn .34s cubic-bezier(.3,1.5,.5,1)}@keyframes bgn{0%{transform:translateX(130%) rotate(16deg)}100%{transform:none}}
.lefty .bg-c.new{animation-name:bgnl}@keyframes bgnl{0%{transform:translateX(-130%) rotate(-16deg)}100%{transform:none}}
@media(orientation:landscape){.touching .h-hero{top:calc(12px + var(--st));right:calc(120px + var(--sr))}.lefty.touching .h-hero{right:auto;left:calc(120px + var(--sl))}}
[data-device=mouse]:not(.compact) .h-hero{width:136px;top:24px;right:24px;font-size:1.35em}[data-device=mouse]:not(.compact) .bg-k b{font-size:25px}[data-device=mouse]:not(.compact) .bg-k span{font-size:15px}
.t-reload span{display:none!important}.t-reload i{opacity:.3}.t-reload[data-call] i{opacity:1;border-color:var(--mus)}
.t-reload[data-call]::after{content:attr(data-call);position:absolute;left:50%;top:-34px;translate:-50% 0;white-space:nowrap;font:400 19px/1 var(--disp);padding:6px 13px 8px;border-radius:12px;background:var(--red);color:var(--cream);box-shadow:0 0 0 3px var(--ink);animation:bgk .45s infinite alternate}`;
const hud = {
  css: CSS, html: `<div class="bg-c">${Array.from({ length: 9 }, (_, i) => `<div class="bg-s" style="--c:${COLS[i % 3]}"><i></i><b></b></div>`).join('')}</div><div class="bg-k"><b></b><span></span><u></u></div>`,
  mount(el) { el._q = [...el.querySelectorAll('.bg-s')]; el._k = el.querySelector('.bg-k'); el._last = {}; },
  update(el, d) {
    const L = el._last, q = el._q; if (!q) return; if (L.s !== d.serial) { L.s = d.serial; q.forEach((s, i) => { s.lastChild.textContent = d.n[i]; }); const c = el.firstElementChild.nodeName === 'STYLE' ? el.children[1] : el.firstElementChild; c.classList.remove('new'); void c.offsetWidth; c.classList.add('new'); }
    const m = d.d.map(x => x ? 1 : 0).join('') + d.lines.length + '|' + (d.next?.i ?? -1); if (L.m !== m) { L.m = m; const hot = new Set(d.lines.flatMap(l => l.slice(1))); q.forEach((s, i) => { s.classList.toggle('on', d.d[i]); s.classList.toggle('ln', hot.has(i)); s.classList.toggle('nx', !d.d[i] && d.next?.i === i); });
      const n = d.lines.length; el._k.classList.toggle('on', !!n); const btn = document.querySelector('.t-reload'); if (n) { el._k.children[0].textContent = d.touch ? n > 1 ? `Call x${n}` : 'Call it' : n > 1 ? `R: call x${n}` : 'R: call'; el._k.children[1].textContent = [...new Set(d.lines.map(l => NAME[l[0]]))].slice(0, 2).join(', '); btn?.setAttribute('data-call', n > 1 ? `Tap: bingo x${n}` : 'Tap: bingo'); } else btn?.removeAttribute('data-call'); }
    const c = Math.round(d.clock * 60) / 60; if (L.c !== c) { L.c = c; el._k.children[2].style.transform = `scaleX(${c})`; }
  },
};

const W = '#fff0d2', R = '#d8321f', T = '#0fa3a0', M = '#e2ad45', P = '#ff7fa5', bl = (x, y, r, c, t = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * .6}" fill="${W}"/>${t ? `<text x="${x}" y="${y + r * .32}" text-anchor="middle" font-family="'Spicy Rice',serif" font-size="${r * .95}" fill="#211510" stroke="none">${t}</text>` : ''}`, G = s => `<g stroke="#211510" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${s}</g>`, grid = f => [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<rect x="${17 + (i % 3) * 23}" y="${17 + (i / 3 | 0) * 23}" width="20" height="20" rx="4" fill="${f(i)}"/>`).join('');
export default {
  id: 'bingo', name: 'Auntie Bingo', game: 'Bingo', tagline: 'Eyes down', color: '#ff7fa5', price: 15000, start: 'cage',
  desc: 'Balls stamp numbers on your card. Fill a line, then call it, or wait for a bigger one.',
  weapons: {
    cage: { name: 'Bingo Cage', kind: 'Ball cannon', dmg: 26, rpm: 215, mag: 9, pellets: 1, spread: .004, auto: false, kick: 1, range: 60, falloff: 50, price: 0, luck: .5, hops: 1, speed: 42, size: .18, rack: .95, desc: 'Big numbered balls that bounce from one guest to the next. Half of them are on your card.' },
    needles: EXTRA.needles, handbag: EXTRA.handbag,
    raffle: { name: 'Raffle Drum', kind: 'Rapid drum', dmg: 7.6, rpm: 640, mag: 34, pellets: 1, spread: .03, auto: true, kick: .3, range: 40, falloff: 24, price: 2500, luck: .16, hops: 3, speed: 34, size: .13, rack: 1.25, desc: 'Crank it and flood the room. Every little ball can hit four guests. Few match your card.' },
    pipe: EXTRA.pipe, stamp: EXTRA.stamp,
    dauber: { name: 'The Big Dauber', kind: 'Hammer', dmg: 82, rpm: 66, mag: 4, pellets: 1, spread: 0, auto: true, kick: 1.2, range: 6, falloff: 60, price: 6000, melee: 4.9, desc: 'Slam it down. Picks the best square on your card, and leaves sticky ink that slows people and makes them easier to hurt.' },
    megaphone: EXTRA.megaphone, trolley: EXTRA.trolley, cat: EXTRA.cat,
  },
  models: { ...models, ...armModels }, art: { ...art, ...armArt }, hud, deck, skip: [],
  charmText: {
    bounce: ['Rubber check', 'A ball that misses hurts the nearest guest when it hits a wall'], refill: ['Bottomless cage', 'Every kill puts two balls back in your cage'],
    triple: ['Triple vision', 'Every throw sends two more balls, left and right. Slams get wider'], overtime: ['Overtime', 'Heat 10 gives you endless balls that burn, shock and blast for 11 seconds'],
  },
  charms: {
    bfree: { tier: 1, name: 'Free space', desc: 'Every new card starts with the middle square stamped', art: G(grid(i => i === 4 ? R : W)) },
    bextra: { tier: 1, name: 'Shaky hand', desc: 'Three in ten hits stamp a second square', art: G(`<rect x="34" y="8" width="32" height="50" rx="7" fill="${P}"/><path d="M38 58h24l-4 14H42z" fill="${M}"/><circle cx="34" cy="84" r="9" fill="${R}"/><circle cx="66" cy="86" r="9" fill="${R}"/>`) },
    btea: { tier: 1, name: 'Tea and biscuits', desc: 'Every call heals you 6%', art: G(`<path d="M18 42h50v20q0 22-25 22T18 62z" fill="${W}"/><path d="M68 48q18 0 16 13-2 11-18 9" fill="none"/><path d="M32 32q-6-8 0-14M48 32q-6-8 0-14" fill="none"/><path d="M10 90h68" stroke-width="7" stroke="${M}"/>`) },
    bblow: { tier: 1, name: 'Hot air', desc: 'Bigger balls that pop and hurt everyone nearby. Dauber slams get wider', art: G(bl(50, 50, 32, R, '88') + `<path d="M8 20l12 8M92 20l-12 8M8 80l12-8M92 80l-12-8" stroke="${M}" stroke-width="6"/>`) },
    bcaller: { tier: 2, name: 'Slow caller', desc: 'Five more seconds to call, and late calls pay in full', art: G(`<circle cx="50" cy="54" r="34" fill="${W}"/><path d="M50 32v22l14 10" fill="none" stroke="${R}" stroke-width="7"/><path d="M42 12h16" stroke-width="9"/>`) },
    bmag: { tier: 2, name: 'Magnetic balls', desc: 'Balls curve toward whoever is close', art: G(`<path d="M22 14h20v34q0 10 8 10t8-10V14h20v36q0 32-28 32T22 50z" fill="${R}"/><path d="M22 14h20v14H22zM58 14h20v14H58z" fill="${W}"/>`) },
    bducks: { tier: 2, name: 'Two little ducks', desc: 'Every call sends out two ducks that waddle up to someone and explode', art: G(`<path d="M18 62q0 24 32 24t36-28q-12 6-24 0 6-10 4-20-3-16-20-16T28 40l-14 6 14 6q2 6-10 10z" fill="${M}"/><circle cx="42" cy="36" r="4" fill="#211510"/>`) },
    bfour: { tier: 3, name: 'Four corners', desc: 'Four stamped corners count as a line that does everything', art: G(grid(i => [0, 2, 6, 8].includes(i) ? T : W)) },
    bgold: { tier: 3, name: 'Golden ball', desc: 'Every twelfth ball is gold. It hits three times as hard and stamps three squares', art: G(bl(50, 52, 32, '#ffc531', '1') + `<path d="M50 6v8M12 22l8 6M88 22l-8 6" stroke="${M}" stroke-width="6"/>`) },
  },
  perks: {
    cage: { name: 'Deeper cage', desc: 'One more ball per rack', max: 4, base: 400 }, wrist: { name: 'Quick wrist', desc: 'Racks 10% faster', max: 4, base: 350 }, voice: { name: 'Loud voice', desc: 'Calls are 10% stronger', max: 5, base: 500 },
    watch: { name: 'Kind caller', desc: '0.8 more seconds to call a line', max: 4, base: 300 }, cardigan: { name: 'Thick cardigan', desc: '+8 max health', max: 5, base: 350 },
  },
  unlocks: [
    { rank: 2, kind: 'weapon', id: 'handbag', text: 'New weapon: Brick Handbag' }, { rank: 2, kind: 'charm', id: 'btea', text: 'New charm: Tea and biscuits' }, { rank: 3, kind: 'weapon', id: 'raffle', text: 'New weapon: Raffle Drum' }, { rank: 4, kind: 'weapon', id: 'pipe', text: 'New weapon: Bubble Pipe' }, { rank: 4, kind: 'perk', id: 'watch', text: 'New upgrade: Kind caller' }, { rank: 5, kind: 'weapon', id: 'stamp', text: 'New weapon: Rubber Stamp' }, { rank: 5, kind: 'charm', id: 'bmag', text: 'New charm: Magnetic balls' },
    { rank: 6, kind: 'weapon', id: 'dauber', text: 'New weapon: The Big Dauber' }, { rank: 7, kind: 'weapon', id: 'megaphone', text: 'New weapon: The Megaphone' }, { rank: 7, kind: 'charm', id: 'bducks', text: 'New charm: Two little ducks' }, { rank: 8, kind: 'perk', id: 'voice', text: 'New upgrade: Loud voice' }, { rank: 9, kind: 'weapon', id: 'trolley', text: 'New weapon: Tea Trolley' }, { rank: 10, kind: 'charm', id: 'bfour', text: 'New charm: Four corners' }, { rank: 11, kind: 'weapon', id: 'cat', text: 'New weapon: Biscuit the cat' }, { rank: 12, kind: 'charm', id: 'bgold', text: 'New charm: Golden ball' },
  ],
  make: (g, def) => new Bingo(g, def),
};
