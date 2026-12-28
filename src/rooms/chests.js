// Chests. Wood, silver and gold open when you walk up to them or hit them. A cursed one only opens when you mean it: hit it, tap it or press use.
import * as THREE from 'three';
import { PAL } from '../config.js';
import { ease, clamp, rnd, pick, worth } from './index.js';
import { CHEST } from './models.js';
const V = () => new THREE.Vector3(), a = V(), b = V(), PAY = .3;
const NAME = { wood: 'chest', silver: 'silver chest', gold: 'golden chest' }, GLOW = { wood: PAL.mustard, silver: PAL.teal, gold: PAL.mustard, cursed: PAL.pink };

export class Chests {
  constructor(R) { this.R = R; this.g = R.g; this.list = []; this.pool = []; }
  get busy() { return this.list.some(c => (c.hold && c.st !== 'gone' && c.age < 8) || c.st === 'open'); }
  clear() { for (const c of [...this.list]) this.drop(c); this.list.length = 0; }
  /** free floor near the player, in view if possible, apart from each other. Works on the nav grid, so any level will do */
  spots(n) {
    const g = this.g, S = g.space, P = g.player, gy = S.groundAt(P.pos.x, P.pos.z, .3, P.pos.y + .1), out = [], cand = []; S.last = -1; S.flood(P.pos.x, P.pos.z, P.grounded ? P.pos.y : gy);
    const tall = g.camera.aspect < 1, f0 = n > 2 ? (tall ? .29 : .5) : tall ? .19 : .34, R0 = n > 2 ? (tall ? 7 : 5) : tall ? 5.6 : 4.3;
    const zone = g.walk?.on ? g.walk.zone(P.pos) : null;
    for (const R of [4.3, 5.6, 3.5, 6.4, 7, 2.6, 8.5]) for (let i = 0; i < 48; i++) { const f = (i + 1 >> 1) * (i & 1 ? 1 : -1) * Math.PI / 24, y = P.yaw + f, x = P.pos.x - Math.sin(y) * R, z = P.pos.z - Math.cos(y) * R; if (!this.free(x, z)) continue; if (zone != null && g.world.zoneAt(x, z) !== zone) continue; const k = S.idx(x, z), d = S.dist[k]; if (d > R * 34) continue; const h = S.groundAt(x, z, .3, S.hgt[k] + .2); cand.push({ x, z, y: h, s: Math.min(Math.abs(Math.abs(f) - f0), n > 2 ? Math.abs(f) : 9) * 3 + Math.abs(R - R0) * .5 + Math.abs(h - gy) * 1.5 + (S.los(P.pos.x, P.pos.y + 1.6, P.pos.z, x, h + 1.4, z) ? 0 : 6) }); }
    cand.sort((p, q) => p.s - q.s); for (const gap of tall ? [1.9, 1.6] : [2.4, 2, 1.7]) { out.length = 0; for (const c of cand) { if (out.every(o => Math.hypot(o.x - c.x, o.z - c.z) > gap)) out.push(c); if (out.length >= n) break; } if (out.length >= n) break; } return out;
  }
  free(x, z) { const S = this.g.space, B = S.b, c = S.idx(x, z), h = S.hgt[c]; if (x < B.minX + 1 || x > B.maxX - 1 || z < B.minZ + 1 || z > B.maxZ - 1 || S.dist[c] > 1e8 || h > 1.2) return false; for (const [i, j] of [[.7, 0], [-.7, 0], [0, .7], [0, -.7]]) { const k = S.idx(x + i, z + j); if (Math.abs(S.hgt[k] - h) > .3 || S.dist[k] > 1e8) return false; } for (const p of this.g.world.pads) if (Math.hypot(p.x - x, p.z - z) < p.r + .7) return false; for (const m of this.g.world.machines) if (Math.hypot(m.front.x - x, m.front.z - z) < 1.3) return false; return true; }
  drop(c) { this.R.remove(c.th); this.R.free(c.b); this.R.free(c.l); c.o.removeFromParent(); this.pool.push(c.o); const i = this.list.indexOf(c); if (i >= 0) this.list.splice(i, 1); }
  tidy() { for (const c of [...this.list]) this.drop(c); }
  /** the round is over and the cards come up: a reward is never lost */
  flush() { for (const c of [...this.list]) if (c.hold && c.st !== 'open' && c.st !== 'gone') { this.give(c, true); this.drop(c); } }
  add(kind, x, z, o = {}) {
    const g = this.g, y = g.space.groundAt(x, z, .3, (o.y ?? g.player.pos.y) + .5), G = this.pool.pop() || new THREE.Group(), c = { kind, x, y, z, o: G, t: 0, age: 0, st: 'in', ...o }; g.scene.add(G); c.b = this.R.prop('chest_' + kind, G); c.l = this.R.prop('lid_' + kind, G); c.l.position.set(0, .6, .35); G.rotation.set(0, c.yaw ??= Math.atan2(x - g.player.pos.x, z - g.player.pos.z), 0); G.scale.setScalar(.01);
    c.th = this.R.add({ x, y: y + .55, z, r: .75, range: 24, near: 2.7, dash: 1.4, tap: 9, careful: kind === 'cursed', say: kind === 'cursed' ? () => (g.input.st.device === 'touch' ? 'Open' : 'E: open') + ' the cursed chest' : null, act: how => this.open(c, how) }); this.list.push(c); return c;
  }
  /** somewhere in this round's part of the room, a little out of the way */
  hide(w, kind) {
    const g = this.g, S = g.space, W = g.world, from = g.walk.on ? W.zones[g.walk.goal].start : g.player.pos; S.last = -1; S.flood(from.x, from.z, 0); let best = null, bs = -1e9;
    const B = S.b ; for (let i = 0; i < 90; i++) { const x = rnd(B.minX + 1.5, B.maxX - 1.5), z = rnd(B.minZ + 1.5, B.maxZ - 1.5); if (g.walk.on && W.zoneAt(x, z) !== g.walk.goal) continue; if (!this.free(x, z)) continue; const k = S.idx(x, z), l = Math.hypot(x - from.x, z - from.z); if (l < 6 || S.dist[k] > 460) continue; if (g.enemies.length && W.spawnPoints.some(s => Math.hypot(s.x - x, s.z - z) < 1.4)) continue;
      let wall = 0; for (let j = 0; j < 8; j++) { const n = S.idx(x + Math.cos(j * .785) * 1.6, z + Math.sin(j * .785) * 1.6); if (S.hgt[n] > S.hgt[k] + .9) wall++; } const s = Math.min(wall, 4) + S.hgt[k] * 3 + Math.random() * 2.4 - (S.los(from.x, 1.6, from.z, x, S.hgt[k] + .5, z) ? .8 : 0); if (s > bs) { bs = s; best = { x, z, h: S.hgt[k] }; } }
    S.last = -1; if (!best) return null; kind ||= (r => r < .5 ? 'wood' : r < .78 ? 'silver' : r < .85 ? 'gold' : w > 3 ? 'cursed' : 'wood')(Math.random()); let yaw = 0, far = 0; for (let j = 0; j < 8; j++) { const r = j * .785, t = S.ray(best.x, best.h + .8, best.z, Math.sin(r), 0, Math.cos(r), 8).t; if (t > far) { far = t; yaw = r + Math.PI; } } return this.add(kind, best.x, best.z, { y: best.h, yaw });
  }
  /** an event was won */
  reward() { const g = this.g, w = g.wave; g.after(.5, () => { if (g.state !== 'clear' || g.wave !== w) return; const at = this.spots(1)[0]; if (!at) return this.give({ kind: 'silver', x: g.player.pos.x, y: g.player.pos.y, z: g.player.pos.z }); this.add(Math.random() < .2 ? 'gold' : 'silver', at.x, at.z, { y: at.y, hold: true, fall: true }); }); }
  open(c, how) {
    if (c.st === 'open' || c.st === 'gone' || c.age < .5) return; const g = this.g, bad = c.kind === 'cursed'; c.st = 'open'; c.t = 0; c.how = how; c.done = false; c.th.off = true; this.R.tally.chests++; g.sfx('foe_creak', c, .8, bad ? .7 : 1.2); if (bad) { g.sfx('foe_growl', c, .9); const l = Math.hypot(g.player.pos.x - c.x, g.player.pos.z - c.z); c.bite = g.state !== 'fight' && g.state !== 'intro' ? true : l < 3.2 && Math.random() < .5; }
  }
  chips(c, v) { const n = clamp(6 + v / 25 | 0, 8, this.g.lowEnd ? 18 : 26); this.R.tally.paid += v; this.g.dumpChips(a.set(c.x, c.y + .9, c.z), n, 0, v / PAY); }
  /** a present is inside: it opens on its own screen between two rounds. Rare, so at most one waits and two come in a run */
  item(c, n, tiers) { const g = this.g, R = this.R; if (g.noPrizes || R.box || R.tally.boxes > 1) return false; R.tally.boxes++; R.box = { n, tiers }; g.after(.5, () => g.ui.toast(n > 1 ? 'Two items inside. Pick one after the round' : 'An item was inside. It is yours after the round', 'gold')); return true; }
  give(c, quick) {
    const g = this.g, v = worth(g.wave), k = c.kind; c.yaw ??= 0; if (k === 'wood') this.chips(c, v * .4); if (k === 'silver') this.chips(c, v * .65); if (k === 'gold') { this.chips(c, v * .5); if (Math.random() > .5 || !this.item(c, 2, [0, 6, 4])) this.chips(c, v); } if (k === 'cursed') { this.chips(c, v * .7); if (Math.random() > .35 || !this.item(c, 1, [0, 5, 5])) this.chips(c, v * .6); }
    if (!quick && !this.R.dry && k !== 'cursed' && (k !== 'wood' || Math.random() < .4) && g.player.hp < g.stat.maxHp * .95) g.drop('heart', c.x - Math.sin(c.yaw) * .5 + Math.cos(c.yaw) * 1.3, c.z - Math.cos(c.yaw) * .5 - Math.sin(c.yaw) * 1.3); // beside it, not in your face
  }
  burst(c) {
    const g = this.g, bad = c.kind === 'cursed', p = g.player; a.set(c.x, c.y + 1, c.z); g.fx.confetti(a, c.kind === 'wood' ? 16 : g.lowEnd ? 26 : 46); g.fx.ring(b.set(c.x, c.y + .12, c.z), 2.2, GLOW[c.kind], .4); g.fx.smoke(b.setY(c.y + .5), 1); g.sfx('chip_burst', c, 1); g.sfx(c.kind === 'gold' ? 'dip_legend' : bad ? 'foe_roar' : 'dip_open', c, .9); g.shakeAt(c, c.kind === 'gold' ? .7 : .35); g.buzz(25); if (c.kind === 'gold') { g.world.pulse(1); g.slow(.45, .3); }
    if (g.state !== 'fight' && g.state !== 'intro') c.bite = true; if (bad) { const d = Math.hypot(p.pos.x - c.x, p.pos.z - c.z); if (c.bite) { if (d < 2.9 && p.dashT <= 0 && !p.dead) { const n = Math.min(p.hp - 1, g.stat.maxHp * .16); p.hp -= Math.max(0, n); g.ui.hurtFrom(Math.PI - (Math.atan2(c.x - p.pos.x, c.z - p.pos.z) - p.yaw), .8); g.sfx('foe_chomp', null, 1); g.sfx('hurt', null, .7); g.addShake(.8); g.fx.text3d(a.set(c.x, c.y + 2, c.z), 'Chomp!', PAL.pink); } } else { g.queue.unshift(...this.gang(g.wave)); g.spawnT = Math.min(g.spawnT, .2); g.ui.toast('It was a trap. Guests incoming', 'bad'); g.sfx('foe_bad', null, .8); } }
    this.give(c);
  }
  gang(w) { return w < 6 ? ['stacker', 'stacker', 'dealer'] : w < 12 ? ['stacker', 'dealer', 'dicer', 'dicer'] : ['bouncer', 'dealer', 'dealer', 'dicer']; }
  update(dt) {
    const g = this.g, p = g.player; for (let i = this.list.length - 1; i >= 0; i--) { const c = this.list[i], O = c.o, bad = c.kind === 'cursed'; c.t += dt; c.age += dt; let y = c.y, sx = 1, sy = 1, lid = 0, dx = 0;
      if (c.st === 'in') { const T = c.from ? .55 : c.fall ? .5 : .4, k = Math.min(1, c.t / T); O.position.set(c.x, y, c.z); if (c.from) { O.position.lerpVectors(c.from, a.set(c.x, y, c.z), k); O.position.y += Math.sin(k * Math.PI) * 1.1; sx = sy = .55 + .45 * k; } else if (c.fall) { O.position.y = y + 6 * (1 - k * k); } else sx = sy = Math.max(.01, ease(k)); O.scale.setScalar(sx * 1.12); if (k >= 1) { c.st = 'idle'; c.t = 0; c.sq = 1; if (c.from || c.fall) { g.sfx('foe_thud', c, .9); g.fx.smoke(a.set(c.x, y + .2, c.z), .9); g.shakeAt(c, .25); } } continue; }
      c.sq = Math.max(0, (c.sq || 0) - dt * 3); sy -= Math.sin(c.sq * 9) * c.sq * .3; sx += Math.sin(c.sq * 9) * c.sq * .18; const l = Math.hypot(p.pos.x - c.x, p.pos.z - c.z);
      if (c.st === 'idle') { // it cannot wait to be opened: a hop now and then
        const T = bad ? 1.5 : 2.6, h = c.t % T; if (h < .34) { const k = h / .34; y += Math.sin(k * Math.PI) * (bad ? .1 : .16); lid = Math.sin(k * Math.PI) * (bad ? .5 : .22); if (!c.hop) { c.hop = 1; if (l < 12) g.sfx(bad ? 'foe_chomp' : 'foe_clink', c, bad ? .5 : .28, bad ? 1.3 : 1.4); if (!bad) g.fx.sparkle(a.set(c.x, y + .9, c.z), GLOW[c.kind]); } } else { c.hop = 0; if (h < .5) sy -= .14 * Math.sin((h - .34) / .16 * Math.PI); }
        if (bad) { const w = Math.atan2(c.x - p.pos.x, c.z - p.pos.z); if (l < 9) c.yaw += Math.atan2(Math.sin(w - c.yaw), Math.cos(w - c.yaw)) * Math.min(1, dt * 3); lid = Math.max(lid, l < 5 ? .12 + .06 * Math.sin(c.t * 5) : .05); }
        else if (l < 1.7 && Math.abs(p.pos.y - c.y) < 1.4 && !p.dead) this.open(c, 'walk'); }
      else if (c.st === 'open') { const wind = bad ? .55 : .26; if (c.t < wind) { const k = c.t / wind; sy = 1 - .3 * k; sx = 1 + .18 * k; dx = Math.sin(c.t * 70) * .045 * k; lid = bad ? .5 * k : .06 * Math.abs(Math.sin(c.t * 60)); } else { if (!c.done) { c.done = true; this.burst(c); if (!g.running) return; } const k = (c.t - wind), e = Math.exp(-k * 6); lid = 2 - Math.cos(k * 17) * e * 1.7; sy = 1 + Math.sin(k * 17) * e * .4; sx = 1 - Math.sin(k * 17) * e * .2; y += Math.max(0, Math.sin(Math.min(1, k / .3) * Math.PI)) * .35; if (bad && c.bite && k < .25) { const f = Math.sin(k / .25 * Math.PI) * .8; O.position.x = c.x; dx = 0; c.lx = -Math.sin(c.yaw) * f; c.lz = -Math.cos(c.yaw) * f; } else c.lx = c.lz = 0; if (k > 1.15) { const m = Math.min(1, (k - 1.15) / .22); sx = sy = Math.max(.01, 1 + .15 * Math.sin(m * Math.PI) - m); if (m >= 1) { g.fx.smoke(a.set(c.x, c.y + .4, c.z), 1.1); this.drop(c); continue; } } } }
      if (c.hold && c.st === 'idle' && c.age > 7.4) this.open(c, 'time');
      O.position.set(c.x + (c.lx || 0) + Math.cos(c.yaw) * dx, y, c.z + (c.lz || 0) - Math.sin(c.yaw) * dx); O.rotation.y = c.yaw; O.scale.set(sx * 1.12, Math.max(.01, sy) * 1.12, sx * 1.12); c.l.rotation.x = lid; }
  }
}
export { CHEST, NAME };
