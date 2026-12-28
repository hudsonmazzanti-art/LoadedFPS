// The shot-effect layer. Every shot of every hero passes through here: fire, fly, hit, kill, end. Items only change numbers in `M` or add hooks,
// so any two of them stack by themselves. See ITEMS.md.
import * as THREE from 'three';
import * as BAL from '../balance.js';
import { PAL } from '../config.js';
import { CHARMS } from '../charms.js';
import { COMBOS, combosOf } from './index.js';
import { Stage } from './stage.js';
import { Prizes } from './prizes.js';
import { Bits } from './bits.js';
import { Wear } from './wear.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), a = V(), b = V(), c = V(), d0 = V(), UP = V(0, 1, 0);
export const rnd = (l, h) => l + Math.random() * (h - l), clamp = (v, l, h) => Math.max(l, Math.min(h, v));
export const COL = { fire: '#f2742b', ice: '#7fd6e8', goo: '#8fc44a', zap: '#ffe27a', gold: PAL.mustard, pink: PAL.pink, teal: PAL.teal, red: PAL.red, cream: PAL.cream, plum: '#8d5aa8' };
// the numbers an item can add to. All of them start at 0 and simply add up
export const MODS = ['dmg', 'rate', 'size', 'count', 'homing', 'bounce', 'pierce', 'split', 'chain', 'burn', 'frost', 'poison', 'blast', 'pull', 'back', 'orbit', 'crit', 'critX', 'knock', 'trailFire', 'trailGoo', 'trailIce', 'far', 'near'];
const CAPS = { size: 3, count: 6, homing: 4, bounce: 6, pierce: 8, split: 6, chain: 6, burn: 4, frost: 4, poison: 5, blast: 4, pull: 3, crit: .6, critX: 3, knock: 4, rate: 1.2 };
const LIM = { fliers: 40, orbs: 12, patches: 20, later: 48, sub: 9, spawn: 9, booms: 4 }; // hard limits, phones first
const SHAPE = { lucky: 'chip', sharp: 'card', roller: 'die', bingo: 'pearl' };

export class Items {
  constructor(game) {
    this.g = game; this.M = this.cur = this.blank(); this.combos = []; this.st = {}; this.hooks = {}; this.fliers = []; this.patches = []; this.wells = []; this.pals = []; this.wait = []; this.auras = []; this.things = [];
    this.depth = 0; this.full = this.sub = this.spawnB = this.boomB = 0; this.t = 0; this.vol = 0; this.shots = 0; this.slow = 1; this.snds = {};
    this.stage = new Stage(game.scene); this.prizes = new Prizes(this); this.bits = new Bits(this); this.wear = new Wear(this);
  }
  blank() { const m = { cols: [], shape: null }; for (const k of MODS) m[k] = 0; return m; }
  has(id) { return this.g.kit.set.has(id); }
  combo(id) { return this.combos.includes(id); }
  /** private memory of one item, emptied every run */
  s(id) { return this.st[id] ||= {}; }
  // ------------------------------------------------------------ what you hold
  reset() { this.st = {}; this.combos.length = 0; this.shots = 0; this.t = 0; this.clear(); this.prizes.reset(); this.sync(true); }
  /** the set changed: add everything up again, look for new combos */
  sync(quiet) {
    const g = this.g, own = g.kit.owned, now = combosOf(g.kit.set), fresh = now.filter(id => !this.combos.includes(id)); this.combos = now; const m = this.blank(), H = this.hooks = {}, list = [...own.map(id => [id, CHARMS[id]]), ...now.map(id => [id, COMBOS[id]])];
    for (const [id, it] of list) { if (!it) continue; for (const k in it.mods || {}) m[k] += it.mods[k]; if (it.col && it.shot !== false && (it.mods || it.shot)) m.cols.push(it.col); if (it.shape) m.shape = it.shape; for (const k in it.on || {}) (H[k] ||= []).push([id, it.on[k]]); }
    for (const k in CAPS) m[k] = Math.min(CAPS[k], m[k]); m.cols = [...new Set(m.cols)].slice(-6); this.M = this.cur = m; this.any = list.some(([, it]) => it.mods || it.on || it.stats); this.list = list; this.setPals();
    if (g.stat) { const hp = g.stat.maxHp; g.recalc(); if (g.player.hp > 0) { if (g.stat.maxHp > hp) g.player.hp += g.stat.maxHp - hp; g.player.hp = Math.min(g.player.hp, g.stat.maxHp); } } this.bits.dirty = this.wear.dirty = true;
    if (!quiet) for (const id of fresh) { this.seen('combos', id); this.prizes.cheer(id); }
  }
  gained(id) { const it = CHARMS[id]; this.seen('items', id); this.sync(); it?.on?.gain?.(this, null, this.s(id)); }
  seen(kind, id) { const B = this.g.save.book; if (B && !B[kind][id]) { B[kind][id] = 1; (this.newIn ||= []).push(id); } }
  recalc(st) { for (const [id, it] of this.list || []) it?.stats?.(st, this, this.s(id)); st.dmg += this.M.dmg; st.rate += this.M.rate; st.rate = Math.min(st.rate, 3.2); st.maxHp = Math.max(20, Math.round(st.maxHp)); }
  /** run every item's hook of that name */
  emit(k, data) { const L = this.hooks[k]; if (L) for (const [id, f] of L) f(this, data, this.s(id)); }
  /** all hooks of that name multiplied together */
  mul(k, data) { const L = this.hooks[k]; let v = 1; if (L) for (const [id, f] of L) v *= f(this, data, this.s(id)) ?? 1; return v; }

  // ------------------------------------------------------------ firing
  fire(cfg, gun) { // once per trigger pull, before anything leaves the hand
    this.cur = this.M; this.k = 1; this.shots++; this.vol++; this.full = 4; if (!this.any) return;
    this.emit('fire', { cfg, gun, n: this.shots }); if (cfg.melee && gun.last && this.g.hero.def.id === 'lucky') this.flourish(); if (this.cur.trailFire + this.cur.trailGoo + this.cur.trailIce) this.lay = 3; this.voice();
  }
  /** a sword has no reels to win on: every heavy swing at the end of a string is its own small gamble */
  flourish() { this.load(); const r = Math.random(); if (r < .5) this.trick(r < .05 ? 3 : r < .17 ? 2 : 1); else this.flop(false); }
  /** you can hear what is on a shot: one quiet extra sound per shot, taking turns */
  voice() { const m = this.cur, L = []; if (m.burn) L.push(['burn', .3, 1.4]); if (m.frost) L.push(['sparkle', .3, 1.6]); if (m.poison) L.push(['drink', .25, 1.7]); if (m.chain) L.push(['shock', .22, 1.7]); if (m.blast) L.push(['explode', .2, 1.9]); if (m.size > .5) L.push(['enemy_slam', .35, .8]); if (m.count) L.push(['dash', .22, 1.6]); if (m.bounce) L.push(['pad', .2, 1.8]); if (!L.length) return; const [n, v, p] = L[this.vol % L.length]; this.snd(n, null, v, p * rnd(.94, 1.06)); }
  /** change only the shot that is being fired: I.boost({ size: 1, blast: 1 }, 3, colour) */
  boost(mods, k = 1, col) { const m = this.cur === this.M ? this.cur = { ...this.M, cols: this.M.cols } : this.cur; for (const q in mods) m[q] = Math.min(CAPS[q] ?? 99, m[q] + mods[q]); if (col) { m.cols = [col]; m.hot = true; } this.k *= k; }
  /** where the extra shots go, in steps to the left and right. Triple vision included */
  fan() { const o = this.g.kit.has('triple') ? [-1, 1] : [], n = this.cur.count; for (let i = 0; i < n; i++) o.push((i & 1 ? 1 : -1) * (.5 + (i >> 1)) * (o.length > 1 && this.g.kit.has('triple') ? 1.6 : 1)); return o.slice(0, 7); }
  power(e) { return this.any ? (this.k || 1) * this.mul('power', e) : 1; }
  crit() { return this.cur.crit; }
  critX() { return 1 + this.cur.critX * .5; }
  color(base) { const m = this.cur.cols; if (!m.length) return base; if (this.cur.hot) return m[0]; const n = m.length + (base === PAL.cream ? 0 : 1), i = this.vol % n; return i < m.length ? m[i] : base; }
  tint(i = 0) { const m = this.cur.cols; return m.length ? m[(this.vol + i) % m.length] : PAL.cream; }
  shape() { return this.M.shape || SHAPE[this.g.hero.def.id] || 'pearl'; }
  /** a hero's own projectile left the hand: remember what it carries */
  born(q) { q.fx = this.cur; q.fk = this.k || 1; q.ends = 0; q.lp = null; return q; }
  /** about to report hits for that projectile */
  carry(q) { this.cur = q.fx || this.M; this.k = q.fk || 1; }

  // ------------------------------------------------------------ hitscan
  // no one in the way? then bend towards somebody close to the line. d is changed in place
  bend(o, d, max, grow) {
    const h = this.cur.homing; this.bent = false; if (!h) return; const g = this.g; if (g.castEnemy(o, d, max, null, grow).e) return; let best = null, bs = .10 + .09 * h;
    for (const e of g.enemies) { if (e.dead || e.spawnT < .4 || e.guard && g.props.length) continue; a.set(e.pos.x - o.x, e.pos.y + e.h * .6 - o.y, e.pos.z - o.z); const l = a.length(); if (l > 40) continue; const q = Math.acos(clamp(a.dot(d) / l, -1, 1)) - Math.atan(e.r / l) * .5; if (q < bs && g.space.los(o.x, o.y, o.z, e.pos.x, e.pos.y + e.h * .6, e.pos.z)) { bs = q; best = e; } }
    if (best) { (this.d0 ||= V()).copy(d); d.set(best.pos.x - o.x, best.pos.y + best.h * .6 - o.y, best.pos.z - o.z).normalize(); this.bent = true; }
  }
  /** the streak of a bullet: fat, coloured, bent, one strand for each kind of effect on it */
  streak(from, to, col, w) {
    const g = this.g, m = this.cur, W = w * (1 + m.size * .9), l = from.distanceTo(to); if (this.bent && l > 2) { const q = this._q ||= V(); q.copy(this.d0).multiplyScalar(l * .5).add(from).lerp(c.copy(from).lerp(to, .5), .35); g.fx.tracer(from, q, col, W); g.fx.tracer(q, to, col, W); } else g.fx.tracer(from, to, col, W);
    if (m.cols.length < 2 && m.size < .5) return; const n = Math.min(3, m.cols.length); if ((this.strT || 0) > this.t - .03) return; this.strT = this.t;
    for (let i = 0; i < n; i++) { const q = this.t * 9 + i * 2.1, k = .05 + .05 * m.size; a.set(to.x + Math.cos(q) * k * 4, to.y + Math.sin(q) * k * 4, to.z); b.set(from.x, from.y + Math.sin(q) * k * .3, from.z); g.fx.tracer(b, a, this.tint(i), .7 + m.size * .5); }
  }
  /** a bullet stopped at pt after going along d. n: wall normal or null. hit: it struck somebody on the way */
  stop(pt, d, n, dm, hit, i = 0) {
    const m = this.cur, g = this.g; if (!this.any || i > 2 || this.depth) return; const p = c.copy(pt); if (n) p.addScaledVector(n, .1); else p.addScaledVector(d, -.2);
    if (n && m.bounce) { const v = d0.copy(d).addScaledVector(n, -2 * d.dot(n)); this.shoot({ p, d: v, sp: 34, dm: dm * .85, q: this.q0(), bounce: m.bounce - 1, pierce: m.pierce, kind: 'main' }); g.sfx('ricochet', pt, .4, 1.5); }
    else { const e = !n && hit && m.bounce ? g.nearest(pt, 3, []) : null, o = e && g.nearest(pt, 11, [e]); /* off one person, on to the next */ if (o) { this.shoot({ p, d: d0.set(o.pos.x - p.x, o.pos.y + o.h * .55 - p.y, o.pos.z - p.z), sp: 34, dm: dm * .7, q: this.q0() * .8, bounce: m.bounce - 1, pierce: m.pierce, skip: e, kind: 'main' }); this.snd('ricochet', pt, .4, 1.5); this.emit('bounce', { p, f: null }); } else this.end(p, d, dm, hit); }
    if (m.blast && !hit && n) this.boom(p, 1.3 + m.blast * .4, dm * (.3 + .1 * m.blast)); this.patch(pt.x, pt.y, pt.z); if (hit && this.lay > 0) this.lay--;
  }
  /** the life of a main shot is over. It may come back, or stay and circle you */
  end(p, d, dm, hit) {
    const m = this.cur; if (!this.any || this.depth) return; this.emit('end', { p, d, dm, hit });
    if (m.back) this.shoot({ p, d: d0.copy(d).negate(), sp: 26, dm: dm * (.45 + .15 * m.back), q: .6, pierce: 99, mode: 'back', kind: 'main' }); else if (m.orbit) this.shoot({ p, d, sp: 14, dm: dm * .3, q: .35, pierce: 99, mode: 'orbit', kind: 'main', life: 3.2 + m.orbit * 1.2 });
  }
  q0(c0 = this.g.gun.cfg) { return clamp(c0.dmg / 42, .14, 1.7); }

  // ------------------------------------------------------------ flight of a hero's own projectile. pos and vel are changed in place
  fly(q, pos, vel, dt, r = .2, home = true) {
    this.g.world.live?.fly(this.g, pos, vel, dt);
    const m = q.fx, g = this.g; if (!m || !this.any) return; if (m.homing && home) { const e = this.ahead(pos, vel, 5 + 2.5 * m.homing); if (e) { a.set(e.pos.x - pos.x, e.pos.y + e.h * .55 - pos.y, e.pos.z - pos.z); const s = vel.length(), l = a.length() || 1; vel.addScaledVector(a, s * (3 + 3.5 * m.homing) * dt / l).setLength(s); } }
    if (m.cols.length && this.auras.length < 60) this.auras.push({ x: pos.x, y: pos.y, z: pos.z, vx: vel.x, vy: vel.y, vz: vel.z, r: r * (1 + m.size * .3), col: m.cols[(q.ci ??= this.vol + this.auras.length) % m.cols.length], n: m.cols.length }); this.drip(pos, m); this.cur = m; this.along(q, pos); this.cur = this.M; }
  ahead(p, v, R) { let best = null, bs = 1e9; const s = v.length() || 1; for (const e of this.g.enemies) { if (e.dead || e.spawnT < .3 || e.guard && this.g.props.length) continue; const x = e.pos.x - p.x, y = e.pos.y + e.h * .5 - p.y, z = e.pos.z - p.z, l = Math.hypot(x, y, z); if (l > R) continue; const f = (x * v.x + y * v.y + z * v.z) / (l * s); if (f < .15) continue; const k = l * (1.6 - f); if (k < bs) { bs = k; best = e; } } return best; }
  drip(p, m) { if (this.t < (this.dripT || 0)) return; const g = this.g; this.dripT = this.t + (g.lowEnd ? .09 : .055); const L = []; if (m.burn) L.push(0); if (m.frost) L.push(1); if (m.poison) L.push(2); if (m.chain) L.push(3); if (!L.length) return; const k = L[Math.random() * L.length | 0]; if (!k) g.fx.fire(p, .45); else g.fx.sparkle(p, [0, COL.ice, COL.goo, COL.zap][k]); }
  along(q, p) { const m = this.cur; if (!(m.trailFire || m.trailGoo || m.trailIce)) return; if (!q.lp) q.lp = V(p.x, p.y, p.z); else if (q.lp.distanceToSquared(p) > 3.4) { q.lp.copy(p); this.patch(p.x, p.y, p.z); } }

  // ------------------------------------------------------------ hits
  /** o: { c weapon numbers, k share of them, crit, head }. Called for every direct hit of every hero */
  hit(e, dm, pt, d, o = {}) {
    if (!this.any || this.depth > 2) return; const m = this.cur, g = this.g, dep = this.depth, big = dep ? this.sub-- > 0 : this.full-- > 0, q = o.q ?? this.q0(o.c) * (o.k || 1), pw = dm * (o.c?.pellets > 1 ? 2.2 : 1), p = this._hp ||= [V(), V(), V(), V()], at = p[dep].copy(pt); const cur = this.cur;
    this.touch(e, q); if (m.knock && !e.cfg.boss) g.kit.push(e, g.player.pos.x, g.player.pos.z, 4.5 * m.knock * Math.min(1, q + .3), 1.3 * m.knock);
    if (big) { this.depth++;
      if (m.chain) this.zap(e, m.chain, pw * .42, q * .5);
      if (m.blast) this.boom(at, 1.4 + m.blast * .45, pw * (.3 + .1 * m.blast), null, e);
      if (m.split && dep < 1) for (let i = 0; i < m.split; i++) { const y = i / m.split * 6.283 + this.t * 3; this.shoot({ p: at, d: d0.set(Math.cos(y), .35, Math.sin(y)).addScaledVector(d || UP, .5), sp: 17, dm: dm * .34, q: q * .4, skip: e, life: .85, pierce: 0, depth: 1 }); }
      if (m.pull) g.kit.near(at.x, at.y, at.z, 3.5 + m.pull, n => { if (n !== e) g.kit.push(n, at.x, at.z, -4 * m.pull, 0); });
      this.patch(at.x, at.y, at.z); this.depth--; }
    this.depth++; this.emit('hit', { e, dm, pt: at, d, q, crit: o.crit, head: o.head, depth: dep, big }); this.depth--; this.cur = cur;
  }
  /** only what sticks: fire, frost, poison. q is how much of a hit it was */
  touch(e, q = 1, m = this.cur) {
    if (e.dead) return; const g = this.g; if (m.burn) this.burn(e, 15 * m.burn * q); if (m.poison) this.poison(e, m.poison * q); if (m.frost) this.chill(e, .3 * m.frost * q); }
  burn(e, n) { const v = g0(this.g) * n; if (e.dead) return; e.burn = Math.min(Math.max(e.burn, v * 3.2), e.burn + v); if (e.burnT <= 0) this.snd('burn', e.pos, .5); e.burnT = 3; }
  poison(e, n) { if (e.dead) return; if (!e.psn) this.snd('drink', e.pos, .35, .6); e.psn = Math.min(12, (e.psn || 0) + n); e.psnT = 4.5; }
  chill(e, n) { if (e.dead || e.cfg.boss || e.ice > 0 || this.t < (e.iceCd || 0)) return; e.frost = (e.frost || 0) + n * (e.type === 'bouncer' ? .5 : 1); if (e.frost >= 1) this.freeze(e); }
  freeze(e, sec = 1.7) { if (e.dead || e.cfg.boss || e.gold > 0) return; e.ice = Math.max(e.ice || 0, sec); e.frost = 0; e.ballistic = false; e.dance = 0; this.snd('sparkle', e.pos, .5); this.snd('reel_stop', e.pos, .8, 1.9); this.g.fx.ring(a.set(e.pos.x, e.pos.y + .1, e.pos.z), e.r + .7, COL.ice, .3); this.emit('freeze', { e }); }
  mark(e, sec = 5) { e.markT = this.t + sec; }
  /** somebody goes dizzy and spins on the spot. Not twice in a row, and never a boss */
  stun(e, sec = 1) { if (e.dead || e.cfg.boss || e.gold > 0 || e.ice > 0 || this.t < (e.stunCd || 0)) return false; e.stunCd = this.t + sec + 1.6; e.dance = Math.max(e.dance || 0, sec); e.ballistic = false; return true; }
  /** how much harder this one is hit */
  taken(e) { return e.markT > this.t ? 1.6 : 1; }

  // ------------------------------------------------------------ tools for items
  dmg(n) { return n * BAL.thing * this.g.dmgMul(); }
  mid(e, o = V()) { return o.set(e.pos.x, e.pos.y + e.h * .6, e.pos.z); }
  snd(name, at, vol = 1, pitch = 1) { if (this.t < (this.snds[name] || 0)) return; this.snds[name] = this.t + .055; this.g.sfx(name, at, vol, pitch); }
  say(txt, at, col = COL.gold) { if (this.t < (this.sayT || 0)) return; this.sayT = this.t + .35; this.g.fx.text3d(at, txt, col); }
  /** do it a bit later, unless the round or the room is gone by then */
  later(t, f) { if (this.wait.length < LIM.later) this.wait.push({ t, f }); }
  /** an explosion. n is final damage. Everything it touches also catches what your shots carry */
  boom(at, R, n, col = null, skip = null, kick = 5) {
    const g = this.g, x = at.x, y = at.y, z = at.z, m = this.cur; col ||= m.cols.length ? this.tint() : COL.fire; if (this.boomB-- > 0) g.fx.explosion(at, R, col); else g.fx.ring(b.set(x, y, z), R, col, .25); this.snd('explode', { x, y, z }, .3 + R * .08, 1.5 - R * .1); if (R > 3) g.shakeAt({ x, y, z }, .4);
    this.depth++; g.kit.near(x, y, z, R, e => { if (e === skip) return; if (kick) g.kit.push(e, x, z, kick, 2); g.damage(e, n, 'normal'); if (this.depth < 4) this.touch(e, .4, m); }); this.depth--;
  }
  /** lightning from e to its n nearest friends */
  zap(e, n, dm, q = .4, from = null) {
    const g = this.g, seen = [e]; let f = from || e; for (let i = 0; i < n; i++) { const o = g.nearest(f.pos || f, 6.5, seen); if (!o) break; seen.push(o); f.pos ? this.mid(f, a) : a.copy(f); g.fx.shockArc(a, this.mid(o, b)); o.shock = 1; g.damage(o, dm, 'shock'); this.touch(o, q); f = o; } if (seen.length > 1) this.snd('shock', e?.pos || f.pos, .7);
  }
  /** a flying thing of the item layer. o: { p, d, sp, dm (final damage), q, home, bounce, pierce, life, r, shape, col, mode: fly|back|orbit, skip, depth, on(hit) } */
  shoot(o) {
    const F = this.fliers, m = this.cur; if (this.spawnB-- <= 0 || F.length >= (this.g.lowEnd ? LIM.fliers * .7 : LIM.fliers) || !Number.isFinite(o.dm)) return null; let orb = null; if (o.mode === 'orbit') { const L = F.filter(f => f.mode === 'orbit'); if (L.length >= LIM.orbs) (L.find(f => f.life < 30) || L[0]).t = 99; orb = L.length; }
    const f = { p: V().copy(o.p), v: V().copy(o.d).normalize().multiplyScalar(o.sp || 24), dm: o.dm, q: o.q ?? .4, fx: m, fk: 1, t: 0, life: o.life || 1.5, r: (o.r || .15) * (1 + m.size * .55), bounce: o.bounce ?? 0, pierce: o.pierce ?? 0, home: o.home || 0, shape: o.shape || this.shape(), col: o.col || this.tint(F.length), mode: o.mode || 'fly', hit: o.skip ? [o.skip] : [], depth: o.depth ?? 1, an: orb != null ? orb * 2.399 : 0, on: o.on, g: o.g || 0, spin: Math.random() * 6 }; F.push(f); return f;
  }
  /** n shots in a ring around a point */
  ring(p, n, dm, o = {}) { for (let i = 0; i < n; i++) { const y = i / n * 6.283 + (o.turn || 0); this.shoot({ p, d: d0.set(Math.cos(y), o.up || 0, Math.sin(y)), sp: 20, dm, q: .4, life: .9, ...o }); } }
  /** aim one at somebody */
  toss(p, e, dm, o = {}) { return this.shoot({ p, d: d0.set(e.pos.x - p.x, e.pos.y + e.h * .6 - p.y, e.pos.z - p.z), sp: 24, dm, ...o }); }
  /** something nasty on the floor. kind: fire, goo, ice. Without a kind: whatever your shots drip */
  patch(x, y, z, kind, r = .82, sec = 3.5) {
    const m = this.cur, g = this.g; if (!kind) { const L = []; if (m.trailFire) L.push('fire'); if (m.trailGoo) L.push('goo'); if (m.trailIce) L.push('ice'); if (!L.length || Math.hypot(x - g.player.pos.x, z - g.player.pos.z) < 2.2) return; kind = L[(this.pn = (this.pn || 0) + 1) % L.length]; r += .2 * (m['trail' + kind[0].toUpperCase() + kind.slice(1)] - 1) + m.size * .2; }
    const P = this.patches, gy = g.space.groundAt(x, z, .1, y + .3); for (const o of P) { const l = Math.hypot(o.x - x, o.z - z); if (o.kind === kind) { if (l < .8) { o.t = Math.min(o.t, .3); o.T = Math.max(o.T, sec); return; } } else if (l < 1.3 && o.kind + kind !== 'gooice' && o.kind + kind !== 'icegoo') { o.t = 99; if (o.kind === 'goo' || kind === 'goo') { const p = V(x, gy + .5, z); this.later(.05, () => { this.boom(p, 2.4 + (this.combo('swampgas') ? 1.2 : 0), this.dmg(38), COL.goo); this.say('Swamp gas!', p.setY(gy + 2), COL.goo); }); } else g.fx.smoke(a.set(x, gy + .3, z), 1.1); return; } }
    if (P.length >= LIM.patches) P.shift(); P.push({ x, y: gy, z, kind, r, t: 0, T: sec, k: 0, a: Math.random() * 6 });
  }
  /** a hole that drags people in. done(p) when it closes */
  well(p, R = 5, sec = 1.6, dps = 40, done) { if (this.wells.length > 1) return; this.wells.push({ p: V().copy(p).setY(this.g.space.groundAt(p.x, p.z, .2, p.y + .3)), R, t: 0, T: sec, dps, k: 0, done }); this.g.sfx('dip_reveal', p, .7, .6); }
  /** put one of the props in the room for T seconds. fly(o, dt) every step, done(o) at the end. Cleaned up for you */
  thing(prop, p, T, o = {}) { if (this.things.length > 11) return null; const m = this.g.kit.prop(prop), q = { prop, m, p: V().copy(p), t: 0, T, ...o }; m.position.copy(p); m.scale.setScalar(o.scale || 1); this.things.push(q); return q; }
  near(p, R, skip = []) { return this.g.nearest(p, R, skip); }
  aimed(R = 26) { return this.g.kit.aimed(R); }

  // ------------------------------------------------------------ greatsword and dauber: nothing to fly, so the same numbers mean other things
  reach() { const m = this.any ? this.cur : null; return m ? 1 + m.size * .16 + Math.min(4, m.homing + m.pierce) * .05 : 1; }
  swing(c0, list) { // list: who was cut
    const m = this.cur, g = this.g; if (!this.any || !list.length) return; const dm = c0.dmg * g.dmgMul(), n = Math.min(4, m.count), L = list.slice(0, 5), fx = m;
    const again = (t, k) => this.later(t, () => { this.cur = fx; this.depth++; for (const e of L) if (!e.dead) { this.mid(e, a); g.fx.impact(a, UP, this.tint()); g.damage(e, dm * k, 'normal'); this.touch(e, .4); } this.depth--; this.cur = this.M; this.snd('sword_hit', null, .4, 1.4); });
    for (let i = 0; i < n; i++) again(.1 + i * .09, .3); if (m.back) again(.3, .3 + .15 * m.back); if (m.orbit) this.shoot({ p: this.mid(L[0], a), d: UP, dm: dm * .22, q: .4, pierce: 99, mode: 'orbit', life: 3.2 + m.orbit * 1.2 });
    if (m.bounce) { let f = L[0]; const seen = [...list]; for (let i = 0; i < m.bounce; i++) { const o = g.nearest(f.pos, 8, seen); if (!o) break; seen.push(o); g.fx.beam(this.mid(f, a), this.mid(o, b), this.tint(i), .14, .5); g.damage(o, dm * .4, 'normal'); this.touch(o, .5); f = o; } }
  }

  // ------------------------------------------------------------ things that happen to you
  kill(e, kind, over) { if (!this.any) return; this.emit('kill', { e, kind, over, x: e.pos.x, y: e.pos.y, z: e.pos.z, p: V(e.pos.x, e.pos.y + e.h * .5, e.pos.z) }); }
  hurt(dm) { this.emit('hurt', { dm }); }
  dash() { this.emit('dash', {}); }
  /** you slipped through an attack with a dash */
  dodge(from) { this.emit('dodge', { from }); }
  /** a hit is about to land. Hooks return a factor for it, 0 lets it pass */
  guard(dm) { return this.hooks.guard ? this.mul('guard', { dm }) : 1; }
  /** the round is won */
  won() { this.emit('won', { w: this.g.wave }); }
  jump() { this.emit('jump', {}); }
  land(v) { this.emit('land', { v }); }
  /** the hero's own big moment: slot match, played hand, point or seven, bingo. n 1 small, 2 good, 3 huge */
  trick(n) { if (this.g.state === 'fight') this.emit('trick', { n: clamp(n | 0, 1, 3) }); }
  /** nothing won this time. near: it was very close */
  flop(near) { if (this.g.state === 'fight') this.emit('flop', { near: !!near }); }
  /** fresh cards, reels, dice or balls */
  load() { if (this.g.state === 'fight') this.emit('load', {}); }
  chip(v) { this.emit('chip', { v }); }
  time() { return this.hooks.time ? this.mul('time') : 1; }

  // ------------------------------------------------------------ every frame
  clear() { this.fliers.length = this.patches.length = this.wells.length = this.wait.length = this.auras.length = 0; this.depth = 0; this.stage.hide(); for (const o of this.things) this.g.kit.free(o.prop, o.m); this.things.length = 0; this.spot = null; for (const p of this.pals) p.m.visible = false; this.lastWave = this.g.wave; }
  update(dt, raw) {
    const g = this.g; this.t += dt; this.sub = LIM.sub; this.spawnB = LIM.spawn; this.boomB = Math.min(LIM.booms, (this.boomB || 0) + dt * 16); this.cur = this.M; this.k = 1; this.depth = 0; const fight = g.state === 'fight' || g.state === 'clear';
    for (let i = this.wait.length - 1; i >= 0; i--) if ((this.wait[i].t -= dt) <= 0) { const w = this.wait.splice(i, 1)[0]; this.depth = 0; this.cur = this.M; w.f(); }
    this.depth = 0; this.cur = this.M; if (this.any) { this.emit('update', dt); if (!g.player.grounded) this.air = true; else if (this.air) this.air = false; }
    this.updStatus(dt); if (this.patches.length) this.updPatches(dt); if (this.wells.length) this.updWells(dt); this.updFliers(dt); for (let i = this.things.length - 1; i >= 0; i--) { const o = this.things[i]; o.t += dt; o.m.position.copy(o.p); o.fly?.(o, dt); if (o.t >= o.T) { this.things.splice(i, 1); g.kit.free(o.prop, o.m); o.done?.(o); } } this.updPals(dt, fight); this.stage.draw(this, dt); this.auras.length = 0; this.prizes.update(dt, raw); this.bits.update(raw); this.wear.update(raw);
  }
  updStatus(dt) {
    const g = this.g; this.stage.ice = 0; for (const e of [...g.enemies]) { if (e.dead) { if (e.stc) this.untint(e); continue; }
      if (e.psn > 0) { e.psnT -= dt; if ((e.psnK = (e.psnK || 0) - dt) <= 0) { e.psnK = .5; g.damage(e, this.dmg(1.1 + e.psn * 1.7) * (this.has('greenfairy') ? 1.25 : 1), 'burn'); if (Math.random() < .5) g.fx.sparkle(a.set(e.pos.x + rnd(-.3, .3), e.pos.y + e.h * rnd(.4, 1), e.pos.z), COL.goo); if (e.dead) { this.untint(e); continue; } } if (e.psnT <= 0) e.psn = 0; }
      if (e.psn > 1 && e.burnT > 0 && this.t > (e.brT || 0)) { const n = e.psn; e.psn = 0; e.brT = this.t + 1.2; const p = this.mid(e), k = this.combo('foodpoison') ? 1.7 : 1; this.later(.04, () => { this.boom(p, (1.9 + n * .1) * Math.sqrt(k), this.dmg(14 + n * 7) * k, COL.goo); this.say('Burst!', p.setY(p.y + 1.2), COL.goo); }); }
      if (e.ice > 0) { e.ice -= dt; if (e.shock > .55 || e.burnT > 0) { const z = e.shock > .55; e.ice = 0; e.shock = 0; if (!z) e.burnT = 0; this.shatter(e, z); if (e.dead) continue; } if (e.ice <= 0) { e.ice = 0; e.iceCd = this.t + 2.2; } } else if (e.frost > 0) e.frost = Math.max(0, e.frost - dt * .16);
      const s = e.gold > 0 ? 0 : e.ice > 0 ? 1 : e.psn > .5 ? 2 : e.frost > .3 ? 3 : e.markT > this.t ? 4 : 0; if (s !== (e.stc || 0)) { if (!(e.gold > 0)) { const m = e.model.material.color; s === 1 ? m.setRGB(.55, .95, 1.35) : s === 2 ? m.setRGB(.72, 1.2, .55) : s === 3 ? m.setRGB(.8, 1, 1.15) : s === 4 ? m.setRGB(1.3, .7, .9) : g.tint(e); } e.stc = s; }
    }
  }
  untint(e) { e.stc = 0; e.psn = e.frost = e.ice = e.markT = 0; if (!(e.gold > 0)) this.g.tint(e); }
  /** frozen meets lightning (shatters) or fire (steam) */
  shatter(e, zap) {
    const g = this.g, p = this.mid(e); e.iceCd = this.t + 2.2; if (zap) { this.say('Shatter!', a.copy(p).setY(e.pos.y + e.h + .6), COL.ice); this.snd('crit', e.pos, .9, 1.7); g.fx.chipBurst?.(p, 4); g.damage(e, Math.min(e.maxHp * .35, this.dmg(150)) + this.dmg(20), 'crit'); this.ring(p, this.combo('neonice') ? 8 : 4, this.dmg(16), { col: COL.ice, shape: 'shard', skip: e, depth: 2, on: this.combo('neonice') ? h => this.chill(h, .6) : null }); }
    else { this.say('Steam!', a.copy(p).setY(e.pos.y + e.h + .6), COL.cream); for (let i = 0; i < 3; i++) g.fx.smoke(a.set(p.x + rnd(-1, 1), p.y + rnd(-.4, .6), p.z + rnd(-1, 1)), 1.5); this.boom(p, this.combo('steamroom') ? 4.2 : 2.6, this.dmg(this.combo('steamroom') ? 70 : 34), COL.cream); }
  }
  updPatches(dt) {
    const g = this.g, P = this.patches; for (let i = P.length - 1; i >= 0; i--) { const o = P[i]; if ((o.t += dt) >= o.T) { P.splice(i, 1); continue; } if (o.kind === 'fire' && (o.f = (o.f || 0) - dt) <= 0) { o.f = g.lowEnd ? .3 : .18; g.fx.fire(a.set(o.x + rnd(-.5, .5) * o.r, o.y + .2, o.z + rnd(-.5, .5) * o.r), .9); } if ((o.k -= dt) > 0) continue; o.k = .25; for (const e of g.enemies) if (!e.dead && e.spawnT > .3 && !e.hover && Math.abs(e.pos.y - o.y) < 1.1 && Math.hypot(e.pos.x - o.x, e.pos.z - o.z) < o.r + e.r * .6) { if (o.kind === 'fire') this.burn(e, 11); else if (o.kind === 'goo') this.poison(e, .45); else this.chill(e, .13); } }
  }
  updWells(dt) {
    const g = this.g, W = this.wells; for (let i = W.length - 1; i >= 0; i--) { const w = W[i]; w.t += dt; if ((w.k -= dt) <= 0) w.k = .2; g.kit.near(w.p.x, w.p.y + .6, w.p.z, w.R, (e, d) => { if (!e.cfg.boss && d > .4) { const s = dt * (e.type === 'bouncer' ? 16 : 38); e.vel.x += (w.p.x - e.pos.x) / d * s; e.vel.z += (w.p.z - e.pos.z) / d * s; } if (w.k === .2) g.damage(e, this.dmg(w.dps * .2), 'burn'); }); if (w.t >= w.T) { W.splice(i, 1); w.done?.(w.p); } }
  }
  updFliers(dt) {
    const g = this.g, F = this.fliers, P = g.player.pos; for (let i = F.length - 1; i >= 0; i--) { const f = F[i]; f.t += dt; let dead = f.t > f.life; const m = f.fx; this.cur = m; this.k = 1; this.depth = f.depth;
      if (f.mode === 'back') { a.set(P.x - f.p.x, P.y + 1.1 - f.p.y, P.z - f.p.z); const l = a.length(); if (l < 1.1) { dead = true; this.snd('cards_catch', null, .35); if (m.orbit) { this.depth = 0; this.spawnB++; this.shoot({ p: f.p, d: f.v, dm: f.dm * .7, q: f.q * .7, pierce: 99, mode: 'orbit', life: 3 + m.orbit * 1.2 }); this.depth = f.depth; } } f.life = 3; f.v.lerp(a.multiplyScalar(30 / (l || 1)), Math.min(1, dt * 7)); }
      else if (f.mode === 'orbit') { const w = this.combo('carousel') ? 5.2 : 3.4, y = f.an + this.t * w, R = 2.3 + (f.an % 1.2); a.set(P.x + Math.cos(y) * R, P.y + .75 + Math.sin(y * 2 + f.an) * .25, P.z + Math.sin(y) * R); f.v.copy(a).sub(f.p).multiplyScalar(Math.min(12, 1 / Math.max(dt, .008))); if (f.v.length() > 30) f.v.setLength(30); if ((f.rh = (f.rh || 0) - dt) <= 0) { f.rh = .45; f.hit.length = 0; } }
      else { f.v.y -= f.g * dt; const hm = Math.max(m.homing, f.home); if (hm && f.t > .08) { const e = f.home && !(f.tgt?.dead) && f.tgt || g.nearest(f.p, f.home ? 24 : 6 + hm * 2, f.hit); if (e) { if (f.home) f.tgt = e; const s = f.v.length(); a.set(e.pos.x - f.p.x, e.pos.y + e.h * .55 - f.p.y, e.pos.z - f.p.z); f.v.addScaledVector(a, s * (4 + hm * 4) * dt / (a.length() || 1)).setLength(s); } } }
      const sp = f.v.length() || 1, st = sp * dt; let n = null; if (!dead && f.mode === 'fly') { const h = g.space.ray(f.p.x, f.p.y, f.p.z, f.v.x / sp, f.v.y / sp, f.v.z / sp, st + .05); if (h.solid) { if (f.bounce > 0) { f.bounce--; n = b.set(h.nx, h.ny, h.nz); f.p.set(h.x, h.y, h.z).addScaledVector(n, .08); f.v.addScaledVector(n, -2 * f.v.dot(n)); f.hit.length = 0; f.life += .5; this.snd('pad', f.p, .25, 1.6); this.emit('bounce', { p: f.p, f }); const e = m.homing ? null : g.nearest(f.p, 11, []); if (e && f.v.dot(a.set(e.pos.x - f.p.x, e.pos.y + e.h * .5 - f.p.y, e.pos.z - f.p.z)) > 0) f.v.copy(a).setLength(sp); } else { dead = true; f.p.set(h.x, h.y, h.z); g.fx.impact(f.p, a.set(h.nx, h.ny, h.nz), f.col); } } }
      if (!n && !dead) f.p.addScaledVector(f.v, dt); if (m.trailFire || m.trailGoo || m.trailIce) this.along(f, f.p);
      if (f.t > .04) for (const e of g.enemies) { if (e.dead || e.spawnT < .25 || f.hit.includes(e)) continue; const x = e.pos.x - f.p.x, z = e.pos.z - f.p.z, R = e.r + f.r + .18; if (x * x + z * z > R * R || f.p.y < e.pos.y - .3 || f.p.y > e.pos.y + e.h + .3) continue; f.hit.push(e); if (f.hit.length > 14) f.hit.shift(); g.fx.impact(f.p, UP, f.col); a.copy(f.v).normalize(); const v = this._fv ||= V(); v.copy(a); g.damage(e, f.dm, 'normal'); f.on?.(e, f); this.hit(e, f.dm, f.p, v, { q: f.q }); this.cur = m; this.depth = f.depth; if (f.pierce-- <= 0) { if (f.bounce > 0 && f.mode === 'fly') { f.bounce--; const o = g.nearest(e.pos, 9, f.hit); if (o) { f.v.set(o.pos.x - f.p.x, o.pos.y + o.h * .5 - f.p.y, o.pos.z - f.p.z).setLength(sp); f.pierce = 0; break; } } dead = true; break; } }
      if (dead) F.splice(i, 1); else if (m.cols.length) this.drip(f.p, m); }
    this.depth = 0; this.cur = this.M;
  }
  // ------------------------------------------------------------ friends that float beside you. CHARMS[id].pal = { prop, every, range, act(I, p, e, s) }
  setPals() { const g = this.g, want = (this.list || []).filter(([, it]) => it?.pal).slice(-4); for (const p of this.pals) if (!want.some(w => w[0] === p.id)) g.kit.free(p.def.prop, p.m); this.pals = want.map(([id, it], i) => { const o = this.pals.find(p => p.id === id) || { id, def: it.pal, m: g.kit.prop(it.pal.prop), t: 1 + Math.random(), p: V().copy(g.player.pos), k: 0 }; o.i = i; o.m.scale.setScalar(it.pal.scale || .6); return o; }); }
  updPals(dt, on) {
    const g = this.g, P = g.player; for (const p of this.pals) { p.m.visible = on && !P.dead; if (!on) continue; if (!p.m.parent) g.scene.add(p.m); const s = [-1, 1, -1, 1][p.i], tall = g.camera.aspect < 1, back = p.i > 1 ? -3.3 : -2.6, w = (tall ? 1.24 : 2.3) * (p.i > 1 ? 1.22 : 1), sn = Math.sin(P.yaw), cs = Math.cos(P.yaw); if (!p.free) { a.set(P.pos.x + sn * back * 1.25 + cs * s * w, P.pos.y + (p.def.y || 1.95) - (g.camera.aspect > 1 ? .2 : 0) + Math.sin(this.t * 3 + p.i * 2) * .07 + (p.i > 1 ? .5 : 0), P.pos.z + cs * back * 1.25 - sn * s * w); if (p.p.distanceTo(a) > 9) p.p.copy(a); p.p.lerp(a, Math.min(1, dt * 7)); }
      p.k = Math.max(0, p.k - dt * 4); const e = p.e && !p.e.dead ? p.e : g.nearest(p.p, p.def.range || 16, []); p.e = null; p.m.position.copy(p.p); const y = P.yaw + Math.PI + s0(p) * .55 + (e && p.k > 0 ? -s0(p) * p.k * 1.2 : 0); let q = y - p.m.rotation.y; q = Math.atan2(Math.sin(q), Math.cos(q)); p.m.rotation.y += q * Math.min(1, dt * 8); p.m.scale.setScalar((p.def.scale || .6) * (tall ? .6 : .72) * (1 + .3 * p.k)); p.def.fly?.(this, p, dt, this.s(p.id)); if (g.state === 'fight' && (p.t -= dt) <= 0) { if (e) { p.t = p.def.every; p.k = 1; this.depth = 1; p.def.act(this, p, e, this.s(p.id)); this.depth = 0; } else p.t = .3; } }
  }
}
const s0 = p => p.i & 1 ? -1 : 1; // friends show you their face, three quarters
const g0 = g => g.dmgMul();
