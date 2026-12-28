// Rooms: what there is to find and do in a room besides the crowd. Chests, hiding places, Slow Sal's shop, Uncle Finley's deals and round events.
// The game calls the hooks below; everything else lives in this folder. Nothing here has a collider (one cabin excepted), so nobody can get stuck on it.
import * as THREE from 'three';
import './models.js';
import { bossAt, LAST_WAVE, MAPS } from '../config.js';
import { SPOTS } from './spots.js';
import { Chests } from './chests.js';
import { Secrets } from './secrets.js';
import { Stand } from './stand.js';
import { Events, EVENTS } from './events.js';
const V = () => new THREE.Vector3(), o = V(), d = V(), q = V();
export const ease = k => { k = Math.max(0, Math.min(1, k)); const s = k - 1; return 1 + 2.7 * s * s * s + 1.7 * s * s; }, clamp = (v, l, h) => Math.max(l, Math.min(h, v)), rnd = (l, h) => l + Math.random() * (h - l), pick = a => a[Math.random() * a.length | 0];
/** what a round is worth: prices and prizes are all shares of this many chips */
export const worth = w => 50 + 26 * w + 2.2 * w * w;

export class Rooms {
  constructor(g) { this.g = g; this.things = []; this.chests = new Chests(this); this.secrets = new Secrets(this); this.stand = new Stand(this); this.events = new Events(this); this.reset(); }
  static get SPOTS() { return SPOTS; } static get EVENTS() { return EVENTS; }
  // ------------------------------------------------------------ hooks
  /** a new run */
  reset() { this.clear(); this.tax = 0; this.debt = null; this.curse = null; this.stand.told = null; this.fuse = false; this.tally = { chests: 0, secrets: 0, bought: 0, spent: 0, deals: 0, events: 0, paid: 0 }; this.plan(); }
  /** which rounds bring what. One shop an act, Finley in most acts, an event about every third or fourth round */
  plan() { this.shops = new Set(); this.sharks = new Set(); this.shows = {}; for (let a = 0; a < 5; a++) { this.shops.add(a * 5 + (a ? 1 + (Math.random() * 2 | 0) : 3)); if (Math.random() < (a ? .7 : .5)) this.sharks.add(a * 5 + 4); }
    const L = Object.keys(EVENTS); let bag = []; for (let w = 3 + (Math.random() * 2 | 0); w < LAST_WAVE; w += 3 + (Math.random() * 2 | 0)) { if (bossAt(w)) w++; if (!bag.length) bag = [...L].sort(() => Math.random() - .5); this.shows[w] = bag.pop(); } }
  /** a room was loaded */
  load() { this.secrets.load(MAPS[this.g.mapIdx % MAPS.length]); }
  clear() { this.stand.clear(); this.chests.clear(); this.secrets.clear(); this.events.stop(true); this.things.length = 0; if (this.repo) this.free(this.repo); this.repo = null; }
  /** round w is being set up. Answers the event that takes the place of the wheel, or null */
  begin(w) {
    const g = this.g, boss = !!bossAt(w); this.stand.close(true); this.chests.tidy(); if (boss) return null; if (w > 1 && Math.random() < .42) g.after(1.2, () => { if (g.wave === w && g.running) this.chests.hide(w); });
    if (this.debt && w >= this.debt) { this.debt = null; this.due = true; g.after(2.6, () => { if (g.wave === w) g.ui.toast("Finley's collector is here", 'bad'); }); }
    if (this.curse) g.after(3.4, () => { if (g.wave === w && this.curse) g.ui.toast(`Cursed: ${this.curse.name}. ${this.curse.left} ${this.curse.left > 1 ? 'rounds' : 'round'} left`, 'bad'); });
    const id = this.shows[w], ev = id && EVENTS[id]; if (!ev) return null; g.after(2.1, () => { if (g.wave === w && g.running && !g.player.dead) { g.ui.announce(ev.name, ev.desc, 'gold'); g.sfx('dip_reveal', null, .8); } }); return ev;
  }
  /** the round starts */
  fight() { const g = this.g; if (g.mod?.event) { this.events.start(g.mod); this.tally.events++; } if (this.due) { this.due = false; g.after(1.5, () => this.collector()); } }
  /** the round is won */
  cleared() {
    const g = this.g, w = g.wave, ev = this.events.on; if (this.curse && !bossAt(w) && --this.curse.left <= 0) { g.after(1, () => g.ui.toast('The curse is lifted', 'good')); this.curse = null; }
    this.events.stop(); if (g.beat || g.noPrizes) return; if (ev) this.chests.reward(); this.stand.next = this.shops.has(w) ? 'shop' : this.sharks.has(w) ? 'deal' : null;
  }
  /** hold the card screen while there is something left to do here */
  get busy() { return this.stand.busy || this.chests.busy; }
  hush() { this.stand.close(true); this.chests.flush(); }
  recalc(st) { if (this.tax) st.maxHp = Math.max(40, st.maxHp - this.tax); }
  // ------------------------------------------------------------ small numbers the game asks for
  get cursed() { return this.curse && !bossAt(this.g.wave) ? this.curse.id : ''; }
  get pay() { return (this.cursed === 'thin' ? .5 : 1) * (this.events.pay || 1); }
  get power() { return this.events.power || 1; }
  pace(e) { return e.cfg.boss ? 1 : (this.cursed === 'hurry' ? 1.2 : 1) * (this.events.wade || 1); }
  get dry() { return this.cursed === 'dry'; }
  spawned(e) { this.events.spawned(e); }
  taken(x, z) { return this.chests.list.some(c => Math.hypot(c.x - x, c.z - z) < 1.7) || this.stand.near(x, z) || this.secrets.near(x, z); }

  // ------------------------------------------------------------ touching things
  // a thing: { x, y, z the middle, r how big, range for shots, near for the use button, say() the line above the buttons, act(how) }. how: shot, blade, dash, use, tap
  add(t) { this.things.push(t); return t; }
  remove(t) { const i = this.things.indexOf(t); if (i >= 0) this.things.splice(i, 1); }
  /** the trigger was pulled. The look direction decides, so it is the same for every hero and weapon */
  shot(c) {
    if (!this.things.length) return; const g = this.g, cam = g.camera; o.copy(cam.position); d.set(0, 0, -1).applyQuaternion(cam.quaternion); let best = null, bt = 99;
    for (const t of this.things) { if (t.off) continue; q.set(t.x - o.x, t.y - o.y, t.z - o.z); const l = q.length(), k = q.dot(d); if (c.melee) { const f = Math.hypot(q.x, q.z) || 1; if (f < g.reach(c) && (q.x * d.x + q.z * d.z) / f > .55 && l < bt && g.space.los(o.x, o.y, o.z, o.x + q.x * .8, o.y + q.y * .8, o.z + q.z * .8)) { best = t; bt = l; } continue; }
      if (k < 0 || k > (t.range || 26) || k > bt || l * l - k * k > t.r * t.r) continue; const w = g.space.ray(o.x, o.y, o.z, d.x, d.y, d.z, k); if (w.solid && w.t < k - (t.r + .5)) continue; const e = g.castEnemy(o, d, t.careful ? 40 : k, null, t.careful ? .8 : 0).e; if (e) continue; best = t; bt = k; }
    if (best) best.act(c.melee ? 'blade' : 'shot');
  }
  /** the nearest thing in reach that you more or less face */
  facing() { const g = this.g, p = g.player, s = Math.sin(p.yaw), c = Math.cos(p.yaw); let b = null, bs = 9; if (p.dead || g.state === 'between') return null; for (const t of this.things) { if (t.off || !t.say) continue; const x = t.x - p.pos.x, z = t.z - p.pos.z, l = Math.hypot(x, z); if (l > (t.near || 2.4) || Math.abs(t.y - p.pos.y - 1) > 2.2) continue; const f = l < .5 ? 1 : (-x * s - z * c) / l; if (f < .35) continue; const k = l * .25 + (1 - f) * 6; if (k < bs) { bs = k; b = t; } } return b; }
  use() { const t = this.focus; if (!t || t.off) return false; t.act('use'); return true; }
  /** a finger tapped the picture at x, y (0 to 1) */
  tap(x, y) {
    const cam = this.g.camera, W = innerWidth, Hh = innerHeight; let best = null, bs = 1; for (const t of this.things) { if (t.off) continue; q.set(t.x, t.y, t.z); const l = q.distanceTo(cam.position); if (l > (t.tap || 7)) continue; q.project(cam); if (q.z > 1) continue; const px = (q.x * .5 + .5 - x) * W, py = (.5 - q.y * .5 - y) * Hh, R = Math.max(46, t.r * 1.25 * Hh / (2 * Math.tan(cam.fov * Math.PI / 360) * l)), k = Math.hypot(px, py * .8) / R; if (k < bs && this.g.space.los(cam.position.x, cam.position.y, cam.position.z, t.x + (cam.position.x - t.x) / l * .4, t.y, t.z + (cam.position.z - t.z) / l * .4)) { bs = k; best = t; } }
    if (best) best.act('tap'); return !!best;
  }
  get prompt() { return this.focus?.say?.() || null; }

  // ------------------------------------------------------------ tools
  prop(k, parent) { const m = this.g.kit.prop(k); m.visible = true; m.position.set(0, 0, 0); m.userData.k = k; if (parent) parent.add(m); return m; }
  free(m) { if (m) this.g.kit.free(m.userData.k, m); }
  // ---- the man who comes for the money: a bouncer in Finley's hat, as tough as four
  collector() { const g = this.g; if (g.state !== 'fight') return; const e = g.spawn('bouncer', null, true); e.maxHp = e.hp *= 3; e.k = 1.22; e.h *= 1.22; e.r *= 1.12; e.model.root.scale.setScalar(1.22); e.collector = true; e.vip = 'tough'; e.model.material.color.setRGB(1, 1, 1); this.boss = e; const m = this.repo = this.prop('finhat'); const hd = e.model.head; e.model.root.updateMatrixWorld(true); hd.getWorldPosition(q); hd.add(m); m.position.set(0, (e.pos.y - q.y) / 1.22 + e.cfg.height - .3, 0); m.rotation.y = Math.PI; m.scale.setScalar(1.35); g.sfx('foe_roar', e.pos, 1, .8); g.shakeAt(e.pos, .6); }
  update(dt, raw) {
    const g = this.g, st = g.input.st; if (st.tapAt) { const t = st.tapAt; st.tapAt = null; if (g.state !== 'between' && !g.player.dead) this.tap(t.x, t.y); }
    if (this.boss && (this.boss.dead || !g.enemies.includes(this.boss))) { const e = this.boss; this.boss = null; this.free(this.repo); this.repo = null; if (e.dead) { g.ui.toast('Debt paid. Finley sends his regards', 'good'); g.dumpChips(q.set(e.pos.x, 1.5, e.pos.z), 14, 0, worth(g.wave) * .5 / .3); } }
    this.focus = this.facing(); if (g.player.dashT > 0) this.bump(); this.chests.update(dt, raw); this.secrets.update(dt); this.stand.update(dt, raw); this.events.update(dt, raw);
  }
  bump() { const p = this.g.player, x = p.pos.x, z = p.pos.z; for (const t of [...this.things]) if (t.dash && !t.off && Math.hypot(t.x - x, t.z - z) < t.dash && ((t.x - x) * p.dx + (t.z - z) * p.dz) > 0) t.act('dash'); }
}
