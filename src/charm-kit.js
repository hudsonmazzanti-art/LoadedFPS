// What the charms do in the arena: props, homing shots and the hooks the game calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL, SYMBOLS } from './config.js';
import { CHARMS } from './charms.js';
import { createProjectile } from './weapons-art.js';

const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), rnd = (l, h) => l + Math.random() * (h - l);
const INK = '#1d0f0c', WHITE = '#fff6df';
let mat; const material = () => mat ||= new THREE.MeshLambertMaterial({ vertexColors: true });
const part = (g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z); const k = new THREE.Color(col), n = g.attributes.position.count, d = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(d, i * 3); g.setAttribute('color', new THREE.BufferAttribute(d, 3)); return g; };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), ball = (r, s = 14) => new THREE.SphereGeometry(r, s, s * .7 | 0), cyl = (r, R, h, s = 16) => new THREE.CylinderGeometry(r, R, h, s), H = Math.PI / 2;
const geos = {}, GEO = {
  anvil: () => [part(box(1.5, .34, .62), '#4a4441', 0, .95), part(cyl(.02, .2, .6, 10), '#4a4441', -1.02, .97, 0, 0, 0, H), part(box(.62, .42, .46), '#36302e', 0, .6), part(box(1.05, .26, .7), '#4a4441', 0, .28), part(box(1.52, .05, .64), '#a39a8c', 0, 1.13)],
  eight: () => [part(ball(.42, 20), INK), part(cyl(.2, .2, .05), WHITE, 0, .1, .385, H - .25), part(new THREE.TorusGeometry(.052, .022, 6, 14), INK, 0, .165, .42, -.25), part(new THREE.TorusGeometry(.062, .022, 6, 14), INK, 0, .048, .437, -.25)],
  // a white cartoon glove making a finger gun, pointing down -Z
  glove: () => [part(ball(.2), WHITE, 0, 0, .06), part(new THREE.CapsuleGeometry(.062, .34, 4, 10), WHITE, 0, .04, -.26, H), part(new THREE.CapsuleGeometry(.058, .2, 4, 10), WHITE, -.02, .24, .02, -.35), part(ball(.085), WHITE, .1, -.1, -.1), part(ball(.085), WHITE, 0, -.13, -.11), part(ball(.08), WHITE, -.1, -.11, -.08), part(new THREE.TorusGeometry(.13, .055, 8, 18), WHITE, 0, 0, .26), part(cyl(.125, .16, .18), PAL.red, 0, 0, .36, H), ...[-.08, 0, .08].map(x => part(new THREE.CapsuleGeometry(.012, .13, 3, 6), INK, x, .19, .08, H - .15))],
  punch: () => [part(ball(.34), PAL.red, 0, 0, -.12), part(ball(.16), PAL.red, -.26, .06, .05), part(cyl(.22, .24, .2), WHITE, 0, 0, .24, H), ...[0, 1, 2, 3, 4].map(i => part(new THREE.TorusGeometry(.13, .028, 5, 14), '#a39a8c', 0, 0, .42 + i * .11))],
  kernel: () => [part(ball(.1, 8), WHITE), part(ball(.09, 8), WHITE, .1, .03), part(ball(.09, 8), '#ffe9b0', -.06, .09), part(ball(.08, 8), WHITE, 0, -.02, .1), part(ball(.05, 6), PAL.mustard, 0, -.07, -.04)],
  banana: () => [0, 1, 2, 3].map(i => { const g = new THREE.TorusGeometry(.42, .1, 6, 8, 1.5); g.scale(1, .8, 1.5); return part(g.rotateZ(.25).translate(-.05, -.1, 0).rotateY(i * H + .4), PAL.mustard, 0, .06, 0); }).concat([part(cyl(.06, .12, .3, 8), '#8a5a1e', 0, .52)]),
  bigdie: () => { const h = .8, o = [part(new THREE.BoxGeometry(h * 2, h * 2, h * 2), PAL.red)]; const P = [[1], [2, 3], [1, 2, 3], [2, 3, 4, 5], [1, 2, 3, 4, 5], [2, 3, 4, 5, 6, 7]], at = [null, [0, 0], [-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]]; [[0, 0, 1], [1, 0, 0], [0, 1, 0], [0, -1, 0], [-1, 0, 0], [0, 0, -1]].forEach((n, f) => { for (const k of P[f]) { const [u, v] = at[k].map(q => q * .4), x = n[0] ? n[0] * h : u, y = n[1] ? n[1] * h : n[0] ? u : v, z = n[2] ? n[2] * h : v; o.push(part(cyl(.14, .14, .06, 14), WHITE, x, y, z, n[2] ? H : 0, 0, n[0] ? H : 0)); } }); return o; },
  // jaws open, nose toward -Z
  shark: () => { const B = '#5f8f98'; const body = ball(.62, 18).scale(1, .92, 2.1); return [part(body, B), part(ball(.5, 14).scale(.95, .7, 1.9), WHITE, 0, -.2, -.12), part(new THREE.ConeGeometry(.34, .8, 4).scale(.35, 1, 1), B, 0, .8, .15, .35), part(new THREE.ConeGeometry(.5, 1, 4).scale(.25, 1, 1), B, 0, .25, 1.5, 1.1), ...[-1, 1].flatMap(s => [part(new THREE.ConeGeometry(.24, .7, 4).scale(1, 1, .3), B, s * .7, -.2, .1, 0, 0, s * 2), part(ball(.15, 10), WHITE, s * .36, .28, -.9), part(ball(.08, 8), INK, s * .4, .28, -1.02)]), part(ball(.38, 12).scale(1, .55, .8), '#7a1420', 0, -.18, -1.02), ...[-.24, -.08, .08, .24].flatMap(x => [part(new THREE.ConeGeometry(.07, .17, 4), WHITE, x, .02, -1.28 + Math.abs(x) * .5, Math.PI), part(new THREE.ConeGeometry(.07, .17, 4), WHITE, x, -.36, -1.24 + Math.abs(x) * .5)]), part(box(.7, .12, .1), PAL.red, 0, -.62, -.42), part(new THREE.ConeGeometry(.1, .24, 4), PAL.red, 0, -.66, -.5)]; },
  parasol: () => { const o = [part(cyl(.025, .025, 1.3, 6), PAL.wine, 0, -.35)]; for (let i = 0; i < 10; i++) o.push(part(new THREE.ConeGeometry(.85, .42, 3, 1, false, i / 10 * Math.PI * 2, Math.PI / 5), i % 2 ? WHITE : PAL.pink, 0, .22)); o.push(part(ball(.06, 8), PAL.red, 0, .45)); return o; },
  cannon: () => [part(ball(.34, 18), INK), part(ball(.09, 8), WHITE, -.12, .16, -.26)],
  // front faces -Z
  train: () => {
    const eye = x => [part(cyl(.34, .34, .1, 20), INK, x, 2.12, -2.24, H), part(cyl(.29, .29, .12, 20), WHITE, x, 2.12, -2.26, H), part(cyl(.15, .15, .14, 16), INK, x * .8, 2.05, -2.28, H)];
    return [part(cyl(.95, .95, 3.2, 22), PAL.red, 0, 1.75, -.6, H), part(cyl(1.02, 1.02, .22, 22), PAL.mustard, 0, 1.75, -2.1, H), part(cyl(.88, .88, .1, 22), '#f3d9a4', 0, 1.75, -2.2, H), ...eye(-.38), ...eye(.38), part(box(1.05, .3, .1), INK, 0, 1.38, -2.26), ...[-.36, -.12, .12, .36].map(x => part(box(.2, .22, .12), WHITE, x, 1.38, -2.28)),
      part(cyl(.42, .24, .95, 16), INK, 0, 3, -1.5), part(cyl(.47, .47, .16, 16), PAL.mustard, 0, 3.44, -1.5), part(ball(.34), PAL.mustard, 0, 2.7, -.3), part(box(2.1, 2.3, 1.7), PAL.wine, 0, 2.15, 1.7), part(box(2.5, .2, 2.1), PAL.mustard, 0, 3.4, 1.7), part(box(2.14, .7, .9), '#ffd98a', 0, 2.6, 1.6), part(box(1.9, .35, 4.9), INK, 0, .8, 0),
      ...[-1.5, -.2, 1.5].flatMap(z => [-1, 1].flatMap(s => [part(cyl(.55, .55, .22, 18), INK, s * 1.02, .56, z, 0, 0, H), part(cyl(.36, .36, .26, 14), PAL.mustard, s * 1.03, .56, z, 0, 0, H)])), ...[-.7, -.35, 0, .35, .7].map(x => part(cyl(.05, .09, 1.2, 6), PAL.mustard, x, .55, -2.4 - (.7 - Math.abs(x)) * .5, .65))];
  },
};
const mesh = k => { const m = new THREE.Mesh(geos[k] ||= mergeGeometries(GEO[k]()), material()); m.frustumCulled = false; m.visible = false; return m; };
export const prewarmProps = (scene, compile) => { const ms = Object.keys(GEO).map(k => { const m = mesh(k); m.visible = true; scene.add(m); return m; }); compile(); for (const m of ms) scene.remove(m); };

export class CharmKit {
  constructor(game) {
    this.g = game; this.owned = []; this.set = new Set(); this.pool = {}; this.live = []; this.seek = []; this.fires = []; this.cards = null;
  }
  has(id) { return this.set.has(id); }
  reset() { this.clear(); this.owned.length = 0; this.set.clear(); this.spins = this.kills = 0; this.anvilT = 0; this.umbT = 0; this.rollT = 3; this.biteT = 0; this.otCd = 0; this.air = false; this.showCompanions(false); }
  add(id) { if (!CHARMS[id] || this.has(id)) return; this.owned.push(id); this.set.add(id); if (id === 'anvil') this.anvilT = 0; }
  // the floating glove and the circling cards stay in the scene; everything else is pooled
  prop(k) { const m = this.pool[k]?.pop() || mesh(k); this.g.scene.add(m); m.visible = true; m.scale.setScalar(1); m.rotation.set(0, 0, 0); return m; }
  free(k, m) { m.visible = false; this.g.scene.remove(m); (this.pool[k] ||= []).push(m); }
  clear() { for (const o of this.live) this.free(o.k, o.m); this.live.length = 0; for (const s of this.seek) this.free(s.k, s.m); this.seek.length = 0; this.fires.length = 0; }
  showCompanions(v) { if (this.gl) this.gl.visible = v; if (this.cards) for (const m of this.cards) m.visible = v; }
  dmg(n) { return n * this.g.dmgMul(); }
  ok(e) { return !e.dead && e.spawnT > .3; }
  near(x, y, z, R, f) { for (const e of [...this.g.enemies]) if (this.ok(e)) { const d = Math.hypot(e.pos.x - x, e.pos.z - z); if (d < R + e.r && Math.abs(e.pos.y + e.h * .5 - y) < R + e.h * .5 + 1) f(e, d); } }
  push(e, x, z, k, up = 0) { if (e.cfg.boss) return; const d = Math.hypot(e.pos.x - x, e.pos.z - z) || 1, w = e.type === 'bouncer' ? .45 : 1; e.vel.x += (e.pos.x - x) / d * k * w; e.vel.z += (e.pos.z - z) / d * k * w; if (up && !e.hover) { e.vel.y = up * w; e.grounded = false; } }
  mid(e, o) { return o.set(e.pos.x, e.pos.y + e.h * .6, e.pos.z); }

  // ---- hooks
  onHit(e, pt) {
    const g = this.g;
    if (this.has('anvil') && this.anvilT <= 0 && !e.dead) { this.anvilT = 5; this.drop(e); }
    if (this.has('midas') && !e.cfg.boss && !e.gold && !e.dead && Math.random() < (g.gun.cfg.rpm > 400 || g.gun.cfg.pellets > 1 ? .035 : .12)) this.gild(e);
  }
  gild(e) { e.gold = 2.8; e.goldT = 0; e.ballistic = false; e.model.material.color.setRGB(1.5, 1.05, .3); e.model.material.emissive.setRGB(.34, .19, .02); this.g.fx.sparkle(this.mid(e, a), PAL.mustard); this.g.fx.text3d(a.setY(e.pos.y + e.h + .5), 'Gold!', PAL.mustard); this.g.sfx('buy', e.pos, .7, 1.2); }
  ungild(e) { e.gold = 0; e.model.material.color.setRGB(1, 1, 1); }
  onMiss(pt, dm, i) { // a bullet met a wall and nobody else
    if (!this.has('bounce') || i > 3) return; const g = this.g, e = g.nearest(pt, 15, []); if (!e) return; this.mid(e, b); g.fx.tracer(pt, b, PAL.teal, 1); g.sfx('pad', pt, .25, 1.5); g.damage(e, dm, 'normal');
  }
  onKill(e, kind, over) {
    const g = this.g; this.mid(e, a);
    if (this.has('kernels') && kind === 'head') { g.sfx('pad', e.pos, .5, 1.7); for (let i = 0; i < 4; i++) this.home('kernel', a, 36); }
    if (this.has('domino') && kind !== 'burn' && over > 0) { const n = g.nearest(e.pos, 10, [e]); if (n) { const d = Math.min(over, e.maxHp * 1.5) + this.dmg(10), from = a.clone(), wv = g.wave; g.after(.07, () => { if (g.wave !== wv || !this.ok(n)) return; this.mid(n, b); g.fx.beam(from, b, PAL.cream, .16, .7); g.sfx('ricochet', n.pos, .6, 1.3); g.damage(n, d, 'normal'); }); } }
    if (this.has('refill') && !g.reloading && g.buffs.loaded <= 0 && g.gun.ammo > 0) g.gun.ammo = Math.min(g.gun.max, g.gun.ammo + 2);
    if (this.has('train') && ++this.kills >= 12) { this.kills = 0; g.after(.25, () => this.train()); }
  }
  onChip() {
    if (!this.has('tips') || this.seek.length > 18) return; const g = this.g, p = g.player.pos; if (!g.nearest(p, 20, [])) return; g.front(a, .7); a.y -= .3; this.home('chip', a, 15);
  }
  onSpin() { if (this.has('eightball') && ++this.spins % 3 === 0) this.eight(); }
  onReel(sym) {
    if (!this.has('haunted')) return; const g = this.g, e = this.aimed(28); if (!e) return; this.mid(e, a); const col = SYMBOLS[sym].color; if (g.gun.cfg.melee) b.copy(a).setY(a.y + 5); else g.muzzleWorld(b); g.fx.beam(b, a, col, .14, .6);
    if (sym === 'cherry') { this.near(e.pos.x, a.y, e.pos.z, 2.6, n => { n.burn = Math.max(n.burn, this.dmg(34)); n.burnT = 3; }); g.fx.explosion(a, 1.8, PAL.red); g.sfx('burn', e.pos, .9); }
    else if (sym === 'bell') { let from = e; const seen = []; for (let i = 0; i < 4 && from; i++) { seen.push(from); this.mid(from, c); g.fx.shockArc(b.copy(i ? this._l : b), c); (this._l ||= V()).copy(c); from.shock = 1; const nx = g.nearest(from.pos, 8, seen); g.damage(from, this.dmg(40), 'shock'); from = nx; } g.sfx('shock', e.pos, .9); }
    else if (sym === 'clover') { for (let i = 0; i < 3; i++) this.home('kernel', a.clone().setY(a.y + 1), 34); g.sfx('pad', null, .5, 1.6); }
    else if (sym === 'bar') { this.boom(a, 3, 60, PAL.orange); }
    else if (sym === 'gem') { g.fx.beam(b, a, col, .3, 1.8); g.damage(e, this.dmg(110), 'crit'); }
    else this.drop(e);
  }
  onLand(speed) { if (!this.has('pogo') || !this.air) return; this.air = false; if (speed < 3) return; const g = this.g, p = g.player.pos; g.fx.ring(a.copy(p).setY(p.y + .12), 4.4, PAL.mustard, .4); g.sfx('enemy_slam', null, .5, 1.2); g.addShake(.4); this.near(p.x, p.y + .5, p.z, 4.4, e => { this.push(e, p.x, p.z, 9, 4.5); g.damage(e, this.dmg(46), 'normal'); }); }
  airJump() { if (!this.has('pogo') || this.air || this.g.player.dead) return false; this.air = true; const p = this.g.player; p.vel.y = Math.max(8.2, p.vel.y); this.g.sfx('pad', null, .8, 1.25); this.g.fx.ring(a.copy(p.pos), 1.1, PAL.cream, .25); return true; }
  onHeat() { if (this.has('overtime') && this.g.heat >= 10 && this.otCd <= 0 && this.g.buffs.loaded <= 0) { this.otCd = 28; this.g.goLoaded(7); } }

  // true when the umbrella takes the hit
  block() { if (!this.has('parasol') || this.umbT > 0) return false; this.umbT = 12; const g = this.g, p = g.player; p.inv = .6; g.sfx('pad', null, 1, .8); g.fx.text3d(g.front(a, 2.4).setY(p.pos.y + 2), 'Blocked!', PAL.teal); g.fx.ring(a.copy(p.pos).setY(p.pos.y + .2), 3, PAL.pink, .35); this.live.push({ k: 'parasol', m: this.prop('parasol'), t: 0 }); return true; }
  onClear() { if (!this.has('interest')) return; const n = Math.round(this.g.pot * .06); if (n < 1) return; this.g.pot += n; this.g.sfx('chip_burst'); this.g.ui.toast(`Compound interest: ${n} chips`, 'gold'); }
  lastCall() { const g = this.g, cam = g.camera, d = c.set(0, 0, -1).applyQuaternion(cam.quaternion), o = cam.position, w = g.space.ray(o.x, o.y, o.z, d.x, d.y, d.z, 45).t, h = g.castEnemy(o, d, w, null, .5), t = Math.max(1.5, h.e ? h.t : w); g.muzzleWorld(b); this.live.push({ k: 'cannon', m: this.prop('cannon'), t: 0, T: Math.min(.4, t / 42), a: b.clone(), b: o.clone().addScaledVector(d, t - .3) }); g.sfx('explode', null, .5, 1.6); g.addShake(.6); }
  // ---- pieces
  aimed(max) { const g = this.g, p = g.player; let best = null, bs = 1e9; for (const e of g.enemies) { if (!this.ok(e)) continue; const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, d = Math.hypot(dx, dz); if (d > max) continue; const q = Math.abs(Math.atan2(Math.sin(Math.atan2(-dx, -dz) - p.yaw), Math.cos(Math.atan2(-dx, -dz) - p.yaw))), s = q * 12 + d * .4 + (e.seen ? 0 : 9); if (s < bs) { bs = s; best = e; } } return best; }
  boom(at, R, n, col) { const g = this.g, d = this.dmg(n), x = at.x, y = at.y, z = at.z; g.fx.explosion(at, R, col); g.sfx('explode', { x, y, z }, .7); g.shakeAt({ x, y, z }, .6); this.near(x, y, z, R, e => { this.push(e, x, z, 6, 3); g.damage(e, d, 'normal'); }); }
  home(k, from, n) {
    const chip = k === 'chip', m = chip ? (this.pool.chip?.pop() || createProjectile('coin')) : this.prop('kernel'); if (chip) { this.g.scene.add(m); m.visible = true; m.scale.setScalar(1.3); }
    this.seek.push({ k, m, p: from.clone(), v: new THREE.Vector3(rnd(-5, 5), rnd(3, 7), rnd(-5, 5)), d: n, t: 0, e: null });
  }
  drop(e) { const m = this.prop('anvil'); m.rotation.y = rnd(-.5, .5); this.live.push({ k: 'anvil', m, t: 0, e, x: e.pos.x, z: e.pos.z, y: e.pos.y, hit: false }); this.g.sfx('enemy_jump', e.pos, .5, .7); }
  eight() { const g = this.g, p = g.player, y = p.pos.y + 1.2, dx = -Math.sin(p.yaw), dz = -Math.cos(p.yaw), w = g.space.ray(p.pos.x, y, p.pos.z, dx, 0, dz, 8.5), d = Math.max(.6, Math.min(8.5, w.t) - .7); const m = this.prop('eight'); this.live.push({ k: 'eight', m, t: 0, x0: p.pos.x + dx * .8, z0: p.pos.z + dz * .8, x: p.pos.x + dx * d, z: p.pos.z + dz * d, y: p.pos.y }); g.sfx('dice_roll', null, .7, .7); }
  train() {
    const g = this.g, p = g.player; if (g.state !== 'fight') return; const e = this.aimed(40), yaw = e ? Math.atan2(-(e.pos.x - p.pos.x), -(e.pos.z - p.pos.z)) : p.yaw, dx = -Math.sin(yaw), dz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const m = this.prop('train'); m.rotation.y = yaw; this.live.push({ k: 'train', m, t: 0, x: p.pos.x - dx * 16 + rx * 2.6, z: p.pos.z - dz * 16 + rz * 2.6, dx, dz, rx, rz, hit: new Set() }); g.sfx('boss_roar', null, .5, 1.9); g.sfx('wheel_win', null, .8, .6); g.ui.toast('All aboard', 'gold');
  }
  shoot(from, e, n, col) { const g = this.g; this.mid(e, b); g.fx.tracer(from, b, col, 1.4); g.fx.impact(b, c.copy(from).sub(b).normalize(), col); g.damage(e, this.dmg(n), 'normal'); }

  update(dt) {
    const g = this.g, p = g.player, fight = g.state !== 'between' && !p.dead; if (dt <= 0) return; this.t = (this.t || 0) + dt; this.anvilT -= dt; this.otCd -= dt; this.umbT -= dt;
    if (this.has('banana')) { const on = p.dashT > 0; if (on && !this.wasDash && this.live.filter(o => o.k === 'banana').length < 5) { const m = this.prop('banana'); this.live.push({ k: 'banana', m, t: 0, x: p.pos.x, z: p.pos.z, y: g.space.groundAt(p.pos.x, p.pos.z, .3, p.pos.y + .2) }); } this.wasDash = on; }
    if (this.has('highroll') && g.state === 'fight' && (this.rollT -= dt) <= 0) { const e = this.aimed(30); if (e) { this.rollT = 7; const q = Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z); for (const s of [-1, 1]) { const y = q + s * .13; this.live.push({ k: 'bigdie', m: this.prop('bigdie'), t: 0, x: p.pos.x + Math.sin(y) * 1.5 + Math.cos(y) * s * .9, z: p.pos.z + Math.cos(y) * 1.5 - Math.sin(y) * s * .9, dx: Math.sin(y), dz: Math.cos(y), yaw: y, hit: new Set() }); } g.sfx('dice_roll', null, 1, .5); } else this.rollT = .5; }
    if (this.has('shark') && fight && p.hp < g.stat.maxHp * .5 && (this.biteT -= dt) <= 0) { const e = g.nearest(p.pos, 16, []); if (e) { this.biteT = 1.7; this.live.push({ k: 'shark', m: this.prop('shark'), t: 0, e, x0: p.pos.x, z0: p.pos.z, y: p.pos.y, x: e.pos.x, z: e.pos.z, ty: e.pos.y + e.h * .5 }); g.sfx('dash', null, .8, .6); } else this.biteT = .3; }
    // homing chips and popcorn
    for (let i = this.seek.length - 1; i >= 0; i--) { const s = this.seek[i]; s.t += dt; if (!s.e || !this.ok(s.e)) s.e = g.nearest(s.p, 26, []); let done = s.t > 2.6;
      if (s.e && s.t > .16) { this.mid(s.e, b).sub(s.p); const d = b.length(), sp = Math.min(26, 9 + s.t * 26); s.v.lerp(b.multiplyScalar(sp / (d || 1)), Math.min(1, dt * 9)); if (d < s.e.r + .45) { g.fx.impact(s.p, UPV, s.k === 'chip' ? PAL.mustard : PAL.cream); g.damage(s.e, this.dmg(s.d), 'normal'); done = true; } } else s.v.y -= 9 * dt;
      s.p.addScaledVector(s.v, dt); if (s.p.y < .1) { s.p.y = .1; s.v.y = Math.abs(s.v.y) * .5; } s.m.position.copy(s.p); s.m.rotation.x += dt * 13; s.m.rotation.y += dt * 9; if (done) { this.free(s.k, s.m); this.seek.splice(i, 1); } }
    // big props
    for (let i = this.live.length - 1; i >= 0; i--) { const o = this.live[i]; o.t += dt; let done = false;
      if (o.k === 'anvil') { if (!o.hit) { if (this.ok(o.e)) { o.x = o.e.pos.x; o.z = o.e.pos.z; o.y = o.e.pos.y; } const k = Math.min(1, o.t / .42); o.m.position.set(o.x, o.y + 8 * (1 - k * k) + (k < 1 ? .4 : 0), o.z); if (k >= 1) { o.hit = true; o.t = 0; const d = this.dmg(170); g.sfx('enemy_slam', o, .9); g.sfx('reel_stop', o, .9, .45); g.shakeAt(o, .9); g.fx.ring(a.set(o.x, o.y + .12, o.z), 2.4, PAL.cream, .35); g.fx.smoke(a.setY(o.y + .3), 1.3); g.fx.text3d(a.setY(o.y + 3.5), 'Clang!', PAL.mustard); this.near(o.x, o.y + .6, o.z, 1.4, e => { e.shock = 1; g.damage(e, d, 'crit'); }); } } else { const q = Math.min(1, o.t * 7); o.m.position.y = o.y + Math.abs(Math.sin(o.t * 14)) * .22 * Math.max(0, 1 - o.t * 3); o.m.scale.set(1.18 - q * .18, .75 + q * .25, 1.18 - q * .18); if (o.t > .75) o.m.scale.setScalar(Math.max(.01, 1 - (o.t - .75) * 6)); done = o.t > .92; } }
      else if (o.k === 'eight') { const k = Math.min(1, o.t / .45), y = o.y + .45 + Math.sin(k * Math.PI) * 1.6 + (k >= 1 ? Math.sin(o.t * 9) * .05 : 0); o.m.position.set(o.x0 + (o.x - o.x0) * k, y, o.z0 + (o.z - o.z0) * k); o.m.rotation.y = p.yaw + (k < 1 ? k * 12 : Math.sin(o.t * 5) * .4); o.m.scale.setScalar(k < 1 ? 1 : 1 + (o.t - .45) * .35);
        if (k >= 1) { if ((o.r = (o.r || 0) - dt) <= 0) { o.r = .32; g.fx.ring(a.set(o.x, o.y + .1, o.z), 5.5, PAL.pink, .32); } this.near(o.x, o.y + .8, o.z, 7, (e, d) => { if (e.cfg.boss || d < .5) return; const s = dt * (e.type === 'bouncer' ? 14 : 34); e.vel.x += (o.x - e.pos.x) / d * s; e.vel.z += (o.z - e.pos.z) / d * s; }); } if (o.t > 2.3) { done = true; this.boom(a.set(o.x, o.y + .8, o.z), 4, 125, PAL.pink); } }
      else if (o.k === 'banana') { o.m.position.set(o.x, o.y + Math.max(0, .5 - o.t * 3), o.z); o.m.rotation.y = o.t < .2 ? o.t * 20 : 4; done = o.t > 14; if (o.t > .3) for (const e of g.enemies) if (this.ok(e) && !e.hover && Math.hypot(e.pos.x - o.x, e.pos.z - o.z) < e.r + .55 && Math.abs(e.pos.y - o.y) < .8) { done = true; e.shock = 1; if (!e.cfg.boss) { e.vel.x *= 2.6; e.vel.z *= 2.6; e.vel.y = 6.5; e.grounded = false; } g.fx.text3d(this.mid(e, a).setY(e.pos.y + e.h + .5), 'Whoops!', PAL.mustard); g.sfx('enemy_jump', e.pos, .9, 1.6); g.damage(e, this.dmg(105), 'normal'); break; } }
      else if (o.k === 'bigdie') { const s = 17 * dt; o.x += o.dx * s; o.z += o.dz * s; const w = g.space.ray(o.x, .9, o.z, o.dx, 0, o.dz, 1.2); if (w.solid) { const n = w.nx * o.dx + w.nz * o.dz; o.dx -= 2 * n * w.nx; o.dz -= 2 * n * w.nz; o.yaw = Math.atan2(o.dx, o.dz); o.hit.clear(); g.sfx('dice_roll', o, .8, .6); } o.m.rotation.set(o.t * 12, 0, 0); o.m.rotation.order = 'YXZ'; o.m.rotation.y = o.yaw; o.m.position.set(o.x, .95 + Math.abs(Math.sin(o.t * 12)) * .3, o.z); for (const e of [...g.enemies]) if (this.ok(e) && !o.hit.has(e) && Math.hypot(e.pos.x - o.x, e.pos.z - o.z) < e.r + 1 && e.pos.y < 2.2) { o.hit.add(e); this.push(e, o.x - o.dx * 2, o.z - o.dz * 2, 12, 4); g.sfx('enemy_slam', e.pos, .6, 1.3); g.damage(e, this.dmg(130), 'crit'); } if (o.t > 1.9) { done = true; g.fx.smoke(a.set(o.x, 1, o.z), 1.2); } }
      else if (o.k === 'shark') { if (this.ok(o.e)) { o.x = o.e.pos.x; o.z = o.e.pos.z; o.ty = o.e.pos.y + o.e.h * .5; } const k = Math.min(1, o.t / .5), x = o.x0 + (o.x - o.x0) * k, z = o.z0 + (o.z - o.z0) * k, y = o.y - .8 + (o.ty - o.y + .8) * k + Math.sin(k * Math.PI) * 1.6; b.set(x, y, z).sub(o.m.position); o.m.position.set(x, y, z); if (o.t > dt * 2 && b.lengthSq() > 1e-6) { b.normalize(); o.m.lookAt(b2.copy(o.m.position).sub(b)); } if (k >= 1) { done = true; if (this.ok(o.e)) { g.fx.text3d(a.set(x, y + 1.4, z), 'Chomp!', PAL.teal); g.fx.explosion(a.set(x, y, z), 1.6, PAL.teal); g.sfx('headshot', o, 1, .7); g.damage(o.e, this.dmg(150), 'crit'); g.heal(4); } } }
      else if (o.k === 'parasol') { g.front(a, 2.3); o.m.position.set(a.x, p.pos.y + 1.45, a.z); o.m.rotation.set(-1.2, p.yaw + 0, 0); o.m.rotation.order = 'YXZ'; o.m.scale.setScalar(Math.min(1, o.t * 9) * Math.min(1, Math.max(.01, (.7 - o.t) * 6))); done = o.t > .68; }
      else if (o.k === 'cannon') { const k = Math.min(1, o.t / o.T); o.m.position.lerpVectors(o.a, o.b, k); g.fx.smoke(o.m.position, .35); if (k >= 1) { done = true; this.boom(o.b, 4.2, 190, PAL.mustard); } }
      else { const s = 27 * dt; o.x += o.dx * s; o.z += o.dz * s; o.m.position.set(o.x, Math.abs(Math.sin(o.t * 22)) * .07, o.z); o.m.rotation.z = Math.sin(o.t * 22) * .02; if ((o.r = (o.r || 0) - dt) <= 0) { o.r = .09; g.fx.smoke(a.set(o.x - o.dx, 3.8, o.z - o.dz), 1.1); g.addShake(.12); }
        for (const e of [...g.enemies]) if (this.ok(e) && !o.hit.has(e)) { const x = e.pos.x - o.x, z = e.pos.z - o.z, f = x * o.dx + z * o.dz, q = x * o.rx + z * o.rz; if (Math.abs(f) < 3 && Math.abs(q) < 2.3 + e.r) { o.hit.add(e); this.push(e, o.x - o.dx * 2, o.z - o.dz * 2, 16, 7); g.sfx('explode', e.pos, .6, .8); g.fx.text3d(this.mid(e, a).setY(e.pos.y + e.h + .6), 'Choo!', PAL.mustard); g.damage(e, this.dmg(260), 'crit'); } } done = o.t > 2; }
      if (done) { this.free(o.k, o.m); this.live.splice(i, 1); } }
    // fire on the floor
    if (this.has('hotfoot') && p.dashT > 0 && (this.fT = (this.fT || 0) - dt) <= 0) { this.fT = .035; if (this.fires.length < 24) this.fires.push({ x: p.pos.x, y: p.pos.y, z: p.pos.z, t: 3.4, r: 0 }); }
    for (let i = this.fires.length - 1; i >= 0; i--) { const f = this.fires[i]; f.t -= dt; if (f.t <= 0) { this.fires.splice(i, 1); continue; } if ((f.r -= dt) <= 0) { f.r = rnd(.12, .2); g.fx.fire(a.set(f.x + rnd(-.3, .3), f.y + .25, f.z + rnd(-.3, .3)), 1.1); } }
    if (this.fires.length && (this.bT = (this.bT || 0) - dt) <= 0) { this.bT = .15; const d = this.dmg(30); for (const e of g.enemies) if (this.ok(e) && !e.hover) for (const f of this.fires) if (Math.hypot(e.pos.x - f.x, e.pos.z - f.z) < e.r + .7 && Math.abs(e.pos.y - f.y) < 1.2) { if (e.burnT <= 0) g.sfx('burn', e.pos, .5); e.burn = Math.max(e.burn, d); e.burnT = 2.5; break; } }
    // spring glove
    this.kT = (this.kT || 0) - dt; if (this.has('knuckles') && fight && this.kT <= 0) { let t = null, bd = 1.7; for (const e of g.enemies) if (this.ok(e) && Math.abs(e.pos.y - p.pos.y) < 2.2) { const d = Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) - e.r; if (d < bd) { bd = d; t = e; } } if (t) { this.kT = 1; this.pw = { t: 0, e: t, m: this.pw?.m || mesh('punch') }; g.scene.add(this.pw.m); this.mid(t, a); g.fx.text3d(a.setY(t.pos.y + t.h + .3), 'Pow!', PAL.red); g.sfx('headshot', t.pos, .9, .8); g.addShake(.35); this.push(t, p.pos.x, p.pos.z, 17, 5); g.damage(t, this.dmg(62), 'normal'); } }
    if (this.pw) { const w = this.pw; w.t += dt; const k = Math.sin(Math.min(1, w.t / .32) * Math.PI); w.m.visible = w.t < .32; if (w.m.visible) { this.mid(w.e, b); g.front(a, .2); a.y -= .55; c.copy(b).sub(a); c.y *= .4; const l = c.length() || 1; w.m.position.copy(a).addScaledVector(c, Math.min(1.9, l) * k / l); w.m.lookAt(b2.copy(w.m.position).sub(c)); } }
    // circling cards
    if (this.has('susan')) { this.cards ||= [0, 1, 2].map(() => { const m = createProjectile('card'); m.scale.setScalar(2.1); g.scene.add(m); return m; }); this.cards.forEach((m, i) => { const q = this.t * 3.6 + i * 2.094, x = p.pos.x + Math.cos(q) * 2.5, z = p.pos.z + Math.sin(q) * 2.5, y = p.pos.y + .95 + Math.sin(q * 2) * .12; if (!m.parent) g.scene.add(m); m.visible = fight; m.position.set(x, y, z); m.rotation.set(0, this.t * 15 + i, 0); if (fight) for (const e of [...g.enemies]) if (this.ok(e) && (e.susT || 0) < this.t && Math.hypot(e.pos.x - x, e.pos.z - z) < e.r + .6 && y > e.pos.y - .5 && y < e.pos.y + e.h + .4) { e.susT = this.t + .38; g.fx.impact(m.position, UPV, PAL.cream); g.sfx('card_flip', e.pos, .6, 1.4); g.damage(e, this.dmg(28), 'normal'); } }); }
    // helping hand
    if (this.has('glove')) { const m = this.gl ||= mesh('glove'); m.scale.setScalar(.62); if (!m.parent) g.scene.add(m); m.visible = fight; const sn = Math.sin(p.yaw), cs = Math.cos(p.yaw), wide = g.camera.aspect > 1 ? 1.5 : .72; b.set(p.pos.x - sn * 2.5 - cs * wide, p.pos.y + 2.05 + Math.sin(this.t * 6.5) * .06, p.pos.z - cs * 2.5 + sn * wide); if (m.position.distanceTo(b) > 9) m.position.copy(b); m.position.lerp(b, Math.min(1, dt * 11)); this.gT = (this.gT || 0) - dt; this.gR = Math.max(0, (this.gR || 0) - dt * 5); if (!this.gE || !this.ok(this.gE) || !this.gE.seen) this.gE = this.aimed(24); const e = this.gE; if (e) { this.mid(e, c); b2.copy(m.position).multiplyScalar(2).sub(c); m.lookAt(b2); if (this.gT <= 0 && fight && e.seen) { this.gT = .5; this.gR = 1; this.shoot(a.copy(m.position), e, 24, PAL.cream); g.fx.muzzle(m.position, b.copy(c).sub(m.position).normalize(), PAL.mustard, .5); g.sfx('shot_snake', m.position, .3, 1.7); this.gE = null; } } else m.rotation.set(0, p.yaw, 0); m.rotateX(this.gR * .7); }
  }
}
const UPV = new THREE.Vector3(0, 1, 0), b2 = V();
