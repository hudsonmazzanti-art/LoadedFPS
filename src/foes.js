// Brains of the guests who came later, the golden ones, and how the crowd reacts to you. Same rules as ai.js: move -> windup -> attack -> recover
import * as THREE from 'three';
import { PAL, ENEMIES } from './config.js';
import { WEDGE, WCOL } from './enemies/tables.js';
const V = () => new THREE.Vector3(), a = V(), b = V(), c = V();
const rnd = (l, h) => l + Math.random() * (h - l), clamp = (x, l, h) => Math.max(l, Math.min(h, x)), { sin, cos, hypot, atan2, PI, min, max, abs } = Math;
const TREATS = { pig: 6, duck: 4, bubbly: 8 };

/** a golden guest for round w: the bandit first, others as you get further */
export const treatFor = w => { const L = ['bandit', ...Object.keys(TREATS).filter(k => TREATS[k] <= w)]; return L[Math.random() * L.length | 0]; };
/** everyone close to a bang jumps */
export function startleOn(g) { const f = g.fx.explosion; g.fx.explosion = (p, r, ...q) => { const R = (r || 2) + 5; if (g.enemies) for (const e of g.enemies) if (!e.dead && !e.cfg.boss && hypot(e.pos.x - p.x, e.pos.z - p.z) < R) e.s.data.boo = .5; return f(p, r, ...q); }; }
/** somebody got you: they enjoy it, and give you a moment */
export function gloat(g, from) { let w = g.by && !g.by.dead ? g.by : null; if (!w) for (const e of g.enemies) if (!e.dead && e.pos === from) w = e; g.by = null; if (!w || w.cfg.boss) return; w.s.data.joy = 1; w.cd = max(w.cd, .8); if (g.time > (g.hahaT || 0)) { g.hahaT = g.time + 3; g.sfx('foe_haha', w.pos, .8); } }
/** a hit lands: how much it counts, and what it wakes up */
export function softness(e, g, dm, kind) {
  const o = e.s.data;
  if (e.type === 'shark') { if (o.flop) return dm * 1.7; if (e.mode !== 'attack') { if (g.time > (e.clinkT || 0)) { e.clinkT = g.time + .5; g.sfx('foe_thud', e.pos, .6); } return dm * .35; } }
  else if (e.type === 'mimic' && o.asleep && kind !== 'burn') { o.asleep = false; o.daze = 1.5; e.stun = 1.5; g.fx.text3d(a.set(e.pos.x, e.pos.y + 1.7, e.pos.z), 'Caught', PAL.mustard); g.dumpChips(b.copy(e.pos).setY(1), 6, 0, e.cfg.chips * .8); g.sfx('foe_yelp', e.pos); return dm * 2; }
  else if (e.type === 'magician' && o.cup) { if (e.n < 1 || kind === 'burn' || kind === 'chain') return dm * .2; caught(e, g); return dm * 1.5; }
  else if (e.type === 'roly' && e.mode === 'attack') return dm * .6;
  else if (e.type === 'pig' || e.type === 'duck') g.dumpChips(a.set(e.pos.x, e.pos.y + .7, e.pos.z), min(4, 1 + dm / 25 | 0), 2 + g.wave * .4);
  return e.stun > 0 ? dm * 1.25 : dm;
}
/** the goodbye. y is where they fell */
export function farewell(e, g, self) {
  const p = a.set(e.pos.x, e.pos.y + e.h * .6, e.pos.z), T = e.type;
  if (T === 'waiter') { g.sfx('foe_smash', e.pos); if (!self && Math.random() < .5) g.drop('drink', e.pos.x, e.pos.z); }
  else if (T === 'balloon') { g.sfx('foe_pop', e.pos); g.fx.confetti(p, 14); const k = e.load; if (k && !k.dead && k.held === e) { k.held = null; k.turned = !self; drop(k, g, e.pos.x, e.pos.z); } }
  else if (T === 'cup') { g.sfx('foe_pop', e.pos, .7, .7); }
  else if (T === 'magician') { g.sfx('foe_poof', e.pos); g.fx.smoke(p, 1.4); }
  else if (T === 'roly') g.sfx('foe_drain', e.pos); else if (T === 'wheelie') g.sfx('foe_unwind', e.pos); else if (T === 'mimic') { g.sfx('foe_spill', e.pos); if (!self) g.fx.coinFountain(b.copy(e.pos), .5); }
  else if (T === 'shark') g.sfx('foe_splat', e.pos); else if (T === 'twin') g.sfx('foe_flutter', e.pos);
  else if (T === 'stacker') g.sfx('foe_spill', e.pos, .7); else if (T === 'dealer') g.sfx('foe_flutter', e.pos, .8);
  else if (T === 'pig') { if (!self) { g.fx.coinFountain(b.copy(e.pos), 1.6); g.fx.confetti(p, 50); g.sfx('foe_treat', e.pos); g.ui.toast('The piggy paid out', 'gold'); g.drop('die', e.pos.x, e.pos.z); } }
  else if (T === 'duck') { const F = e.flock; if (F && !self) { F.hit++; g.sfx('foe_ding', e.pos, 1, 1 + F.hit * .12); g.fx.text3d(p, F.hit + '/5', PAL.mustard); if (F.hit === 5) { g.fx.confetti(p, 60); g.sfx('foe_treat', e.pos); g.ui.toast('Five ducks. You are loaded', 'gold'); g.after(.1, () => { if (g.state === 'fight' && !g.player.dead && g.buffs.loaded <= 0) g.goLoaded(6); }); } } }
  else if (T === 'bubbly' && !self) { g.sfx('foe_cork', e.pos); g.ui.toast('Pop. Drinks on the house', 'gold'); g.heal(25); g.fx.ring(b.copy(e.pos).setY(e.pos.y + .2), 8, PAL.mustard, .7); g.fx.coinFountain(b.copy(e.pos), 1.2); for (let i = 0; i < 5; i++) g.fx.smoke(b.set(e.pos.x + rnd(-2.5, 2.5), e.pos.y + rnd(.3, 1.5), e.pos.z + rnd(-2.5, 2.5)), 1.4); for (const o of g.enemies) if (!o.dead && o !== e && !o.cfg.treat && !o.cfg.boss && hypot(o.pos.x - e.pos.x, o.pos.z - e.pos.z) < 8) { stun(o, g, 3.2); g.kit.push(o, e.pos.x, e.pos.z, 9); } }
}
const stun = (e, g, t) => { e.stun = max(e.stun || 0, t); e.s.data.daze = e.stun; e.lockY = null; if (e.mode === 'windup') { e.mode = 'move'; e.st = 0; } };
const caught = (e, g) => { e.s.data.cup = 0; e.s.data.shy = 0; e.s.data.slide = 0; e.h = e.cfg.height * (e.k || 1); e.mode = 'move'; e.st = 0; e.trick = 9; stun(e, g, 2.6); g.fx.text3d(a.set(e.pos.x, e.pos.y + 2.5, e.pos.z), 'Found him', PAL.mustard); g.sfx('foe_yelp', e.pos); g.fx.smoke(b.copy(e.pos).setY(1), 1.2); for (const q of e.cups || []) if (!q.dead) g.killEnemy(q, 'self'); };
const drop = (k, g, x, z) => { const T = max(.35, Math.sqrt(2 * max(.5, k.pos.y) / g.gravity)); k.mode = 'attack'; k.st = 0; k.stT = T + .1; k.ballistic = true; k.grounded = false; k.vel.set(0, 0, 0); g.fx.telegraph(x, z, 2.6, T); };

export function reactions(e, g, dt) {
  const o = e.s.data; if (o.joy > 0) o.joy -= dt; if (o.boo > 0) o.boo -= dt; if (o.daze > 0) o.daze -= dt;
  if (e.stun > 0) { e.stun -= dt; e.lockY = null; const q = Math.exp(-6 * dt); if (!e.ballistic && e.grounded) { e.vel.x *= q; e.vel.z *= q; } if (e.hover) { e.vel.x *= q; e.vel.z *= q; } e.starT = (e.starT || 0) - dt; if (e.starT <= 0) { e.starT = .35; const t = g.time * 5; g.fx.sparkle(a.set(e.pos.x + sin(t) * .5, e.pos.y + e.h + .2, e.pos.z + cos(t) * .5), PAL.mustard); } return true; }
  if (e.held) { if (e.held.dead) { e.held = null; drop(e, g, e.pos.x, e.pos.z); } else { const h = e.held; e.pos.set(h.pos.x, max(.2, h.pos.y - 1.75), h.pos.z); e.vel.set(0, 0, 0); e.yaw = h.yaw; e.roll = sin(g.time * 2) * .2; e.s.data.roll = e.roll; e.spawnT = max(e.spawnT, 1.01); return true; } }
  return false;
}

export function guests({ setMode, face, walk, chase, keepRange, throwFan, radial, slam, chest, angDiff }) {
  const still = (e, g, dt) => walk(e, g, 0, dt, 0, 0), look = (e, g, dt, k = 9) => face(e, g.player.pos.x, g.player.pos.z, dt, k);
  const hurt = (e, g, R, k = .6) => { if (!e.hitDone && hypot(g.player.pos.x - e.pos.x, g.player.pos.z - e.pos.z) < R && abs(g.player.pos.y - e.pos.y) < 1.4) { e.hitDone = true; g.hurtPlayer(e.dmg, e.pos, k); return true; } return false; };
  // walk along a ring round the player instead of straight at them
  const circle = (e, g, R, sp, dt) => { const p = g.player.pos; if (!e.seen) return chase(e, g, sp, dt); e.strafeT -= dt; if (e.wall && e.strafeT < 0) { e.strafe *= -1; e.strafeT = .8; } const dx = e.pos.x - p.x, dz = e.pos.z - p.z, d = hypot(dx, dz) || 1, f = clamp((R - d) * .5, -1, 1), x = dx / d, z = dz / d, tx = x * f - z * e.strafe, tz = z * f + x * e.strafe, l = hypot(tx, tz) || 1; walk(e, g, sp, dt, tx / l, tz / l); face(e, e.pos.x + e.vel.x, e.pos.z + e.vel.z, dt, 9); };
  return {
    // feeds the others. Shoot him first
    waiter(e, g, dt, d) {
      if (e.mode === 'move') {
        let w = null, best = .92; for (const o of g.enemies) if (!o.dead && o !== e && !o.cfg.treat && !o.cfg.boss && o.type !== 'cup' && !o.held && o.spawnT > 1) { const q = o.hp / o.maxHp, r = hypot(o.pos.x - e.pos.x, o.pos.z - e.pos.z); if (q < best && r < 13) { best = q; w = o; } }
        if (w && hypot(w.pos.x - e.pos.x, w.pos.z - e.pos.z) > 7) { const x = w.pos.x - e.pos.x, z = w.pos.z - e.pos.z, l = hypot(x, z) || 1; walk(e, g, e.speed, dt, x / l, z / l); face(e, w.pos.x, w.pos.z, dt); } else keepRange(e, g, e.speed, dt, 10, 17);
        if (e.cd < 0 && w) { setMode(e, 'windup', 1.0); e.to = w; e.lineT = 0; g.sfx('foe_clink', e.pos); } else if (e.cd < 0 && e.seen && d < 15 && !w) { setMode(e, 'windup', .8); e.to = null; g.sfx('foe_clink', e.pos, .7, .8); }
      } else if (e.mode === 'windup') { still(e, g, dt); const w = e.to; if (w && w.dead) { setMode(e, 'move', 1); e.cd = .8; return; }
        if (w) { face(e, w.pos.x, w.pos.z, dt, 12); if ((e.lineT -= dt) <= 0) { e.lineT = .1; e.model.muzzle.getWorldPosition(b); g.fx.beam(b, c.set(w.pos.x, w.pos.y + w.h * .7, w.pos.z), PAL.teal, .12, .25 + e.st * .5); } } else look(e, g, dt, 12);
        if (e.st >= e.stT) { setMode(e, 'attack', .5); if (w) { e.model.muzzle.getWorldPosition(b); g.fx.beam(b, c.set(w.pos.x, w.pos.y + w.h * .7, w.pos.z), PAL.teal, .3, 1.8); w.hp = min(w.maxHp, w.hp + w.maxHp * .35); w.s.data.joy = .8; g.fx.sparkle(c, PAL.teal); g.fx.ring(c.set(w.pos.x, w.pos.y + .15, w.pos.z), 1.8, PAL.teal, .5); g.sfx('foe_gulp', w.pos); } else { throwFan(e, g, 'ball', 1, 0, 11, e.dmg, .2); g.sfx('enemy_card', e.pos, 1, .7); } } }
      else { still(e, g, dt); if (e.st >= e.stT) { setMode(e, 'move', 1); e.cd = e.to ? rnd(2.4, 3.4) : rnd(2.6, 3.8); } }
    },
    // paints its whole way first, corners and all. Stand off the line, hit it while it is dizzy
    roly(e, g, dt, d) {
      const o = e.s.data;
      if (e.mode === 'move') { chase(e, g, e.speed, dt); if (e.cd < 0 && e.seen && d > 3 && d < 17 && e.grounded && e.dy < 1) {
        setMode(e, 'windup', .95); e.path = []; let x = e.pos.x, z = e.pos.z, y = atan2(g.player.pos.x - x, g.player.pos.z - z), left = 26, t = 0; e.lockY = y; const S = 15;
        for (let i = 0; i < 4 && left > 1; i++) { const h = g.space.ray(x, e.pos.y + .5, z, sin(y), 0, cos(y), left), L = max(.05, h.t - (h.solid ? .75 : 0)); t += L / S; const s = { x, z, y, L, x1: x + sin(y) * L, z1: z + cos(y) * L }; e.path.push(s); g.lane({ e, at: { x, y: e.pos.y, z }, yaw: y, len: L, w0: .9, w1: .9, T: .95 + t, keep: true, color: i ? PAL.orange : PAL.red }); left -= L; if (!h.solid) break; x = s.x1; z = s.z1; const vx = sin(y), vz = cos(y); y = h.nx ? atan2(-vx, vz) : h.nz ? atan2(vx, -vz) : y + PI; }
        g.sfx('foe_roll', e.pos); } }
      else if (e.mode === 'windup') { still(e, g, dt); face(e, e.pos.x + sin(e.lockY), e.pos.z + cos(e.lockY), dt, 16); o.roll = 0; if (e.st >= e.stT) { setMode(e, 'attack', 9); e.n = 0; e.hitDone = false; const s = e.path[0]; s.x = e.pos.x; s.z = e.pos.z; } }
      else if (e.mode === 'attack') { const s = e.path[e.n], S = 15; if (!s) { setMode(e, 'move', 1); e.cd = 2.2; e.lockY = null; e.vel.set(0, 0, 0); o.roll = 0; stun(e, g, 1.5); g.sfx('foe_dizzy', e.pos); return; }
        const dx = s.x1 - e.pos.x, dz = s.z1 - e.pos.z, l = hypot(dx, dz); o.roll = (o.roll || 0) + dt * S / .46; if (l < S * dt * 1.3 || e.st > s.L / S + .5) { e.pos.x = s.x1; e.pos.z = s.z1; e.n++; e.st = 0; e.hitDone = false; if (e.path[e.n]) { g.sfx('foe_clack', e.pos); g.fx.impact(a.set(e.pos.x, e.pos.y + .5, e.pos.z), b.set(0, 1, 0), PAL.cream); g.shakeAt(e.pos, .25); } }
        else { e.vel.x = dx / l * S; e.vel.z = dz / l * S; e.yaw = atan2(dx, dz); } if (hurt(e, g, 1.15, .8)) { g.player.vel.x += sin(e.yaw) * 7; g.player.vel.z += cos(e.yaw) * 7; } }
    },
    // under the carpet you barely scratch it. It lands on its back, and then it is your turn
    shark(e, g, dt, d) {
      const o = e.s.data;
      if (e.mode === 'move') { o.flop = 0; e.h = .95; e.r = e.cfg.radius; circle(e, g, 6.5, e.speed, dt); if (e.cd < 0 && e.seen && d < 9.5 && e.dy < 2.2) { const p = g.player; setMode(e, 'windup', .8); a.copy(p.pos).addScaledVector(p.vel, .3); const m = min(1, 9 / (hypot(a.x - e.pos.x, a.z - e.pos.z) || 1)); e.goal = { x: e.pos.x + (a.x - e.pos.x) * m, z: e.pos.z + (a.z - e.pos.z) * m }; e.lockY = atan2(e.goal.x - e.pos.x, e.goal.z - e.pos.z); g.fx.telegraph(e.goal.x, e.goal.z, 2, 1.45); g.lane({ e, len: hypot(e.goal.x - e.pos.x, e.goal.z - e.pos.z), w0: .3, w1: 1.4, T: .8 }); g.sfx('foe_shark', e.pos); } }
      else if (e.mode === 'windup') { still(e, g, dt); face(e, e.goal.x, e.goal.z, dt, 14); if (e.st >= e.stT) { const T = .65; setMode(e, 'attack', T); e.vel.set((e.goal.x - e.pos.x) / T, .5 * g.gravity * T, (e.goal.z - e.pos.z) / T); e.grounded = false; e.ballistic = true; e.h = 1.2; g.fx.smoke(a.copy(e.pos).setY(e.pos.y + .2), 1.3); g.sfx('foe_leap', e.pos); } }
      else if (e.mode === 'attack') { if ((e.grounded && e.st > .2) || e.st > 1.6) { e.ballistic = false; e.lockY = null; e.vel.set(0, 0, 0); g.fx.ring(a.copy(e.pos).setY(e.pos.y + .12), 2, PAL.orange, .4); g.shakeAt(e.pos, .5); g.sfx('foe_splat', e.pos); e.hitDone = false; hurt(e, g, 2.1, .8); setMode(e, 'flop', 1.9); o.flop = 1; o.daze = 1.9; e.h = 1.0; e.r = 1; } }
      else { still(e, g, dt); o.flop = 1; if (e.st >= e.stT) { o.flop = 0; setMode(e, 'move', 1); e.cd = rnd(1.8, 3); g.fx.smoke(a.copy(e.pos).setY(e.pos.y + .2), 1); } }
    },
    // hangs a dicer over your head. Pop it early and somebody else gets the bomb
    balloon(e, g, dt, d) {
      const h = e.hover;
      if (!e.n) { e.n = 1; if (g.enemies.length < 40) { const k = g.spawn('dicer', { x: e.pos.x, z: e.pos.z }, true); k.held = e; e.load = k; } }
      const k = e.load, full = k && !k.dead && k.held === e, up = g.walk.on && !e.seen ? 2.2 : h; e.pos.y += (up + sin(g.time * 1.4 + e.id) * .25 - e.pos.y) * min(1, dt * 1.8);
      if (e.mode === 'move') { if (!full && e.spawnT > 1.5) { setMode(e, 'attack', 1.3); g.sfx('foe_leak', e.pos); e.goY = rnd(0, 6.28); return; }
        if (g.walk.on && !e.seen) chase(e, g, e.speed, dt); else { const p = g.player.pos, l = d || 1; walk(e, g, e.speed * (d > 6 ? 1.1 : .8), dt, (p.x - e.pos.x) / l * (d > .6 ? 1 : 0), (p.z - e.pos.z) / l * (d > .6 ? 1 : 0)); face(e, p.x, p.z, dt, 5); }
        if (d < 1.6 && e.cd < 0 && e.seen) { setMode(e, 'windup', .85); g.fx.telegraph(e.pos.x, e.pos.z, 2.6, .85 + .45); g.sfx('foe_creak', e.pos); } }
      else if (e.mode === 'windup') { still(e, g, dt); e.vel.x *= .8; e.vel.z *= .8; if (e.st >= e.stT) { if (full) { k.held = null; drop(k, g, k.pos.x, k.pos.z); g.sfx('enemy_jump', e.pos, 1, .6); } setMode(e, 'move', 1); e.cd = 1; } }
      else { e.goY += dt * 5; e.vel.x = sin(e.goY) * 9; e.vel.z = cos(e.goY) * 9; e.pos.y = min(6, e.pos.y + dt * 1.5); if (e.st >= e.stT) g.killEnemy(e, 'self'); }
    },
    // the colour under the pointer is what you get: red cards, gold bombs, green pays you
    wheelie(e, g, dt, d) {
      const o = e.s.data; o.ang ??= 0;
      if (e.mode === 'move') { o.ang += dt * .5; keepRange(e, g, e.speed, dt, 7, 14); if (e.cd < 0 && e.seen && d < 19) { setMode(e, 'windup', 1.9); const L = e.n % 3 === 2 && Math.random() < .6 ? [3] : [0, 1, 2, 4, 5]; e.n++; const k = L[Math.random() * L.length | 0]; e.next = WEDGE[k]; e.a0 = o.ang; e.a1 = o.ang - o.ang % (PI * 2) + PI * 4 + k * PI / 3 + rnd(-.3, .3); e.tick = 0; e.shown = false; g.sfx('foe_spin', e.pos); } }
      else if (e.mode === 'windup') { still(e, g, dt); look(e, g, dt, 8); const q = min(1, e.st / 1.05), f = 1 - (1 - q) ** 3; o.ang = e.a0 + (e.a1 - e.a0) * f; const T = o.ang / (PI / 3) | 0; if (T !== e.tick) { e.tick = T; g.sfx('wheel_tick', e.pos, .5); }
        if (q >= 1 && !e.shown) { e.shown = true; e.lockY = null; const col = WCOL[e.next]; g.fx.ring(a.set(e.pos.x, e.pos.y + .15, e.pos.z), 2.4, col, .6); g.fx.text3d(a.set(e.pos.x, e.pos.y + 2.7, e.pos.z), e.next === 'red' ? 'Cards' : e.next === 'gold' ? 'Bombs' : 'You win', col); g.sfx(e.next === 'green' ? 'foe_ding' : 'foe_bad', e.pos); if (e.next === 'red') for (let i = 0; i < 5; i++) g.lane({ e, off: (i / 4 - .5) * .95, len: 14, w0: .45, w1: .45, T: .85 }); }
        if (e.shown && e.next === 'red' && e.st > 1.5 && e.lockY == null) e.lockY = atan2(g.player.pos.x - e.pos.x, g.player.pos.z - e.pos.z);
        if (e.st >= e.stT) { const y = e.lockY; setMode(e, 'attack', .8); e.lockY = null; if (e.next === 'red') { throwFan(e, g, 'card', 5, .95, 14, e.dmg, 0, y); g.sfx('enemy_card', e.pos); } else if (e.next === 'gold') { for (let i = 0; i < 3; i++) { const p = g.player, r = i ? 3 : 0, q2 = rnd(0, 6.28); g.by = e; g.mortar(p.pos.x + p.vel.x * .5 + sin(q2) * r, p.pos.z + p.vel.z * .5 + cos(q2) * r, 2.3, 1.15 + i * .25, e.dmg * 1.4, e); } g.by = null; g.sfx('enemy_jump', e.pos, 1, .7); } else { g.dumpChips(a.set(e.pos.x, e.pos.y + 1.4, e.pos.z), 10, 0, e.cfg.chips * 1.2); g.fx.coinFountain(b.copy(e.pos), .7); setMode(e, 'move', 1); e.cd = 2.5; stun(e, g, 2.2); } } }
      else { still(e, g, dt); if (e.st >= e.stT) { setMode(e, 'move', 1); e.cd = rnd(1.6, 2.6); } }
    },
    // a heap of chips that blinks. Shoot it before you reach for it
    mimic(e, g, dt, d) {
      const o = e.s.data; if (e.n === 0) { e.n = 1; o.asleep = true; e.wake = g.time + 14; }
      if (o.asleep) { still(e, g, dt); if ((e.glint = (e.glint || 0) - dt) < 0) { e.glint = 1.1; g.fx.sparkle(a.set(e.pos.x + rnd(-.3, .3), e.pos.y + 1, e.pos.z + rnd(-.3, .3)), PAL.mustard); } if (d < 4.6 && e.dy < 2 || g.time > e.wake || (!g.queue.length && g.enemies.length < 5 && e.spawnT > 4)) { o.asleep = false; setMode(e, 'windup', d < 6 ? .8 : .5); e.lockY = null; g.sfx('foe_roar', e.pos); g.fx.telegraph(e.pos.x, e.pos.z, 1.2, .5); } return; }
      if (e.mode === 'move') { chase(e, g, e.speed, dt); if (d < 4.2 && e.dy < 1.6 && e.cd < 0 && e.seen) { setMode(e, 'windup', .6); g.sfx('foe_growl', e.pos); g.lane({ e, len: 4, w0: 1.1, w1: 1.1, T: .6 }); e.lockY = null; } }
      else if (e.mode === 'windup') { still(e, g, dt); if (e.st < e.stT - .22) look(e, g, dt, 12); else e.lockY ??= e.yaw; if (e.st >= e.stT) { setMode(e, 'attack', .5); e.hitDone = false; e.vel.x = sin(e.yaw) * 11; e.vel.z = cos(e.yaw) * 11; e.vel.y = 4.2; e.grounded = false; g.sfx('foe_chomp', e.pos); } }
      else { e.lockY = null; if (e.st < .34) { e.vel.x = sin(e.yaw) * 10; e.vel.z = cos(e.yaw) * 10; hurt(e, g, 1.5, .8); } else still(e, g, dt); if (e.st >= e.stT) { setMode(e, 'move', 1); e.cd = rnd(1.1, 1.8); } }
    },
    // hides under one of three cups. Keep your eye on the right one
    magician(e, g, dt, d) {
      const o = e.s.data; e.trick = (e.trick ?? rnd(2.5, 4)) - dt; e.h = o.cup ? 1.45 : e.cfg.height * (e.k || 1);
      if (e.mode === 'move') { keepRange(e, g, e.speed, dt, 7, 14); if (e.trick < 0 && e.seen && d < 15 && e.grounded && e.pos.y < .3 && g.enemies.length < 30) {
          const y = atan2(g.player.pos.x - e.pos.x, g.player.pos.z - e.pos.z), W = 2.3, S = []; for (const s of [-1, 0, 1]) S.push({ x: e.pos.x + cos(y) * W * s, z: e.pos.z - sin(y) * W * s }); const free = q => g.space.hgt[g.space.idx(q.x, q.z)] < .3 && g.space.dist[g.space.idx(q.x, q.z)] < 1e8 && g.space.los(e.pos.x, .6, e.pos.z, q.x, .6, q.z);
          if (free(S[0]) && free(S[2])) { setMode(e, 'cups', .8); e.spots = S; e.at = [1, 0, 2]; e.cups = [0, 2].map(i => { const q = g.spawn('cup', S[i]); q.boss2 = e; q.spawnT = .6; return q; }); o.cup = 1; o.shy = 0; e.n = 0; e.sw = null; e.vel.set(0, 0, 0); g.sfx('foe_cups', e.pos); return; } e.trick = 2; }
        if (e.cd < 0 && e.seen && d < 20) { setMode(e, 'windup', .8); g.sfx('foe_wand', e.pos); for (let i = 0; i < 5; i++) g.lane({ e, off: (i / 4 - .5) * 1.1, len: 13, w0: .45, w1: .45, T: .8 }); } }
      else if (e.mode === 'cups') { // three quick swaps, then wait to be found
        e.vel.x = e.vel.z = 0; look(e, g, dt, 6); const all = [e, ...e.cups], P = i => e.spots[e.at[i]];
        if (e.st > .8 && e.n < 4) { if (!e.sw) { let i = Math.random() * 3 | 0, j = (i + 1 + (Math.random() * 2 | 0)) % 3; e.sw = { i, j, t: 0 }; g.sfx('foe_slide', e.pos); } const S = e.sw; S.t += dt / .5; const f = min(1, S.t), q = f * f * (3 - 2 * f), A = P(S.i), B = P(S.j); for (const [n, U, W2, s] of [[S.i, A, B, 1], [S.j, B, A, -1]]) { const w = all[n]; if (w.dead) continue; const nx = -(B.z - A.z), nz = B.x - A.x, l = hypot(nx, nz) || 1, k = sin(q * PI) * .8 * s; w.pos.x = U.x + (W2.x - U.x) * q + nx / l * k; w.pos.z = U.z + (W2.z - U.z) * q + nz / l * k; w.s.data.slide = f < 1 ? s : 0; } if (f >= 1) { const t = e.at[S.i]; e.at[S.i] = e.at[S.j]; e.at[S.j] = t; e.sw = null; e.n++; e.st = .8; } }
        else if (e.n >= 4) { o.slide = 0; o.shy = (e.st % 1.1) > .75 ? 1 : 0; if (e.st > 5) { o.cup = 0; o.shy = 0; e.trick = rnd(6, 9); for (const q of e.cups) if (!q.dead) g.killEnemy(q, 'self'); setMode(e, 'windup', .7); g.sfx('foe_wand', e.pos); g.fx.smoke(a.copy(e.pos).setY(1), 1); for (let i = 0; i < 5; i++) g.lane({ e, off: (i / 4 - .5) * 1.1, len: 13, w0: .45, w1: .45, T: .7 }); } } }
      else if (e.mode === 'windup') { still(e, g, dt); if (e.st < e.stT - .3) look(e, g, dt, 10); else if (e.lockY == null) e.lockY = atan2(g.player.pos.x - e.pos.x, g.player.pos.z - e.pos.z); if (e.st >= e.stT) { const y = e.lockY; setMode(e, 'attack', .5); e.lockY = null; throwFan(e, g, 'card', 5, 1.1, 12, e.dmg, 0, y); g.sfx('foe_cast', e.pos); } }
      else { still(e, g, dt); if (e.st >= e.stT) { setMode(e, 'move', 1); e.cd = rnd(1.8, 2.8); } }
    },
    // the wrong cup: a jack in the box with three slow balls
    cup(e, g, dt) { const w = e.boss2; e.vel.x = e.vel.z = 0; look(e, g, dt, 6); if (!w || w.dead || (e.mode === 'move' && !w.s.data.cup)) { g.killEnemy(e, 'self'); return; } if (e.mode === 'move' && e.hp < e.maxHp) { e.hp = e.maxHp; setMode(e, 'windup', .7); e.lockY = null; g.sfx('foe_wrong', e.pos); for (let i = 0; i < 3; i++) g.lane({ e, off: (i - 1) * .3, len: 13, w0: .5, w1: .5, T: .7 }); } else if (e.mode === 'windup') { if (e.st > .42) e.lockY ??= atan2(g.player.pos.x - e.pos.x, g.player.pos.z - e.pos.z); if (e.st >= e.stT) { const y = e.lockY; setMode(e, 'attack', .9); throwFan(e, g, 'ball', 3, .6, 10, e.dmg, 0, y); g.sfx('foe_boing', e.pos); } } else if (e.mode === 'attack' && e.st >= e.stT) g.killEnemy(e, 'self'); },
    // come at you from two sides. One left alone calls the other back, so drop them close together
    twin(e, g, dt, d) {
      const o = e.s.data; if (!e.n) { e.n = 1; if (!e.mate) { const s = g.spawnPoint(8), q = g.spawn('twin', { x: clamp(e.pos.x + 1.6, g.world.bounds.minX + 1, g.world.bounds.maxX - 1), z: e.pos.z } || s); q.mate = e; e.mate = q; q.n = 1; q.strafe = -e.strafe; e.calls = q.calls = 0; } }
      const m = e.mate, lone = m && m.dead; if (m && !lone && e.id < m.id && m.d < 40 && (e.lineT = (e.lineT || 0) - dt) <= 0) { e.lineT = .09; g.fx.beam(b.set(e.pos.x, e.pos.y + 1, e.pos.z), c.set(m.pos.x, m.pos.y + 1, m.pos.z), PAL.mustard, .11, .16); }
      if (e.mode === 'move') { o.call = 0; if (lone && e.calls < 2 && !e.seenDown) { e.seenDown = true; e.calls++; e.spot = { x: m.pos.x, z: m.pos.z }; setMode(e, 'call', 4); o.call = 1; g.sfx('foe_call', e.pos); g.fx.telegraph(e.spot.x, e.spot.z, 1.3, 4, 0, PAL.mustard); g.fx.text3d(a.set(e.pos.x, e.pos.y + 2.2, e.pos.z), 'Get up!', PAL.mustard); return; }
        const p = g.player.pos; if (m && !lone && e.seen && d > 3.2 && d < 14) { const dx = p.x - e.pos.x, dz = p.z - e.pos.z, k = e.strafe * min(1, (d - 2) / 6); let x = dx / d - dz / d * k, z = dz / d + dx / d * k; const l = hypot(x, z) || 1; walk(e, g, e.speed, dt, x / l, z / l); face(e, p.x, p.z, dt); if (e.wall) e.strafe *= -1; } else chase(e, g, e.speed, dt);
        if (d < 3.1 && e.dy < 1.7 && e.cd < 0) { setMode(e, 'windup', .6); g.lane({ e, len: 3.4, w0: .6, w1: .6, T: .6 }); g.sfx('foe_hup', e.pos); } }
      else if (e.mode === 'windup') { still(e, g, dt); if (e.st < e.stT - .25) look(e, g, dt, 12); else e.lockY ??= e.yaw; if (e.st >= e.stT) { setMode(e, 'attack', .45); e.hitDone = false; e.vel.x = sin(e.yaw) * 5; e.vel.z = cos(e.yaw) * 5; g.sfx('foe_stab', e.pos); } }
      else if (e.mode === 'attack') { still(e, g, dt); if (e.st < .22 && !e.hitDone) { const p = g.player.pos, dx = p.x - e.pos.x, dz = p.z - e.pos.z, f = dx * sin(e.yaw) + dz * cos(e.yaw), s = abs(dx * cos(e.yaw) - dz * sin(e.yaw)); if (f > 0 && f < 3.3 && s < .75 && e.dy < 1.5) { e.hitDone = true; g.hurtPlayer(e.dmg, e.pos, .7); } } if (e.st >= e.stT) { setMode(e, 'move', 1); e.lockY = null; e.cd = rnd(1, 1.7); } }
      else { still(e, g, dt); look(e, g, dt, 4); o.call = 1; if ((e.lineT = (e.lineT || 0) - dt) <= 0) { e.lineT = .1; g.fx.beam(b.set(e.pos.x, e.pos.y + 1.9, e.pos.z), c.set(e.spot.x, .1, e.spot.z), PAL.mustard, .12, .2 + e.st * .2); } if (e.st >= e.stT) { o.call = 0; const q = g.spawn('twin', e.spot); q.n = 1; q.hp = q.maxHp * .5; q.mate = e; q.calls = e.calls; q.strafe = -e.strafe; e.mate = q; e.seenDown = false; q.spawnT = .3; setMode(e, 'move', 1); e.cd = 1; g.fx.sparkle(a.set(e.spot.x, 1, e.spot.z), PAL.mustard); g.sfx('enemy_tp', q.pos); } }
    },
    // ------------------------------------------------------------ treats
    pig(e, g, dt, d) { e.life -= dt; if (!e.n) { e.n = 1; e.life = 15; } circle(e, g, 7.5, e.speed, dt); if (!e.seen && e.life < 12 && e.strafeT < -3) { e.strafe *= -1; e.strafeT = 1; } if (e.grounded && e.cd < 0) { e.cd = rnd(.9, 1.8); e.vel.y = 6; e.grounded = false; g.sfx('foe_oink', e.pos); g.fx.sparkle(a.set(e.pos.x, e.pos.y + .5, e.pos.z), PAL.mustard); } if (e.life <= 0) g.escape(e); },
    // five in a row, like the booth at the fair
    duck(e, g, dt) {
      if (!e.n) { e.n = 1; e.life = 12; if (!e.flock) { const p = g.player.pos, F = e.flock = { hit: 0, t: 0, y: atan2(e.pos.x - p.x, e.pos.z - p.z) }; e.k0 = 0; for (let i = 1; i < 5; i++) { const q = g.spawn('duck', { x: e.pos.x, z: e.pos.z }); q.flock = F; q.k0 = i; q.n = 1; q.life = 12; q.spawnT = .5; } } }
      e.life -= dt; const F = e.flock, p = g.player.pos, B = g.world.bounds; if (e.k0 === 0 || !F.own || F.own.dead) F.own = e; if (F.own === e) { F.t += dt; if (F.x == null) { F.x = p.x; F.z = p.z; } F.x += (p.x - F.x) * min(1, dt * .8); F.z += (p.z - F.z) * min(1, dt * .8); }
      const s = sin(F.t * .55) * 6.5 + (e.k0 - 2) * 1.25, X = F.x + sin(F.y) * 8 + cos(F.y) * s, Z = F.z + cos(F.y) * 8 - sin(F.y) * s, k = min(1, dt * 5), dx = clamp(X, B.minX + 1.5, B.maxX - 1.5) - e.pos.x, dz = clamp(Z, B.minZ + 1.5, B.maxZ - 1.5) - e.pos.z; e.vel.set(clamp(dx * 5, -11, 11), 0, clamp(dz * 5, -11, 11)); e.pos.y += (e.hover + sin(F.t * 4 + e.k0) * .15 - e.pos.y) * k;
      const dir = cos(F.t * .55) > 0 ? 1 : -1; face(e, e.pos.x + cos(F.y) * dir, e.pos.z - sin(F.y) * dir, dt, 8); if (e.cd < 0 && e.k0 === 0) { e.cd = 1.6; g.sfx('foe_quack', e.pos, .7); } if (e.life <= 0) g.escape(e, e.k0 !== 0);
    },
    // dances into the crowd. Pop the cork there and the whole lot goes dizzy
    bubbly(e, g, dt, d) { if (!e.n) { e.n = 1; e.life = 20; } e.life -= dt; let x = 0, z = 0, n = 0; for (const o of g.enemies) if (!o.dead && !o.cfg.treat && o.type !== 'cup' && !o.held) { x += o.pos.x; z += o.pos.z; n++; } if (n) { x = x / n - e.pos.x; z = z / n - e.pos.z; const l = hypot(x, z); if (l > 2 && !e.wall) { walk(e, g, e.speed, dt, x / l, z / l); face(e, e.pos.x + x, e.pos.z + z, dt); } else circle(e, g, 6, e.speed * .7, dt); } else circle(e, g, 6, e.speed, dt); if (d < 9) look(e, g, dt, 4); if (e.cd < 0) { e.cd = 2.4; g.sfx('foe_fizz', e.pos); } if (e.life <= 0) g.escape(e); },
  };
}
