// Enemy brains. Each brain is a small state machine: move -> windup (always readable) -> attack -> recover.
import * as THREE from 'three';
import { PAL, ENEMIES } from './config.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const a = V(), b = V(), c = V();
const rnd = (l, h) => l + Math.random() * (h - l);
const angDiff = (x, y) => { let d = (y - x) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

export function initBrain(e, g) {
  Object.assign(e, { mode: 'move', st: 0, stT: 1, cd: rnd(.4, 1.6), next: null, strafe: Math.random() < .5 ? 1 : -1, strafeT: 0, seen: false, seenT: Math.random() * .2, tp: rnd(1.5, 3), n: 0, phase: 0, life: 20, roll: 0, spinA: 0, summon: 0 });
  e.s.data.roll = 0; e.s.data.charge = 0; e.s.data.attack = null; e.s.data.spin = false;
}
const setMode = (e, m, t) => { e.mode = m; e.st = 0; e.stT = t; };
const face = (e, x, z, dt, k = 9) => { const y = Math.atan2(x - e.pos.x, z - e.pos.z); e.yaw += angDiff(e.yaw, y) * Math.min(1, k * dt); };

function walk(e, g, speed, dt, dirX, dirZ) {
  const k = Math.min(1, dt * (e.type === 'bouncer' || e.cfg.boss ? 5 : 9));
  e.vel.x += (dirX * speed - e.vel.x) * k; e.vel.z += (dirZ * speed - e.vel.z) * k;
}
function chase(e, g, speed, dt) {
  const p = g.player.pos, d = Math.hypot(p.x - e.pos.x, p.z - e.pos.z);
  if (e.seen && d < 7 && Math.abs(p.y - e.pos.y) < .5) { a.set(p.x - e.pos.x, 0, p.z - e.pos.z).normalize(); }
  else { const o = g.space.dir(e.pos.x, e.pos.z); if (o.d >= 1e9 || (!o.x && !o.z)) a.set(p.x - e.pos.x, 0, p.z - e.pos.z).normalize(); else a.set(o.x, 0, o.z); }
  walk(e, g, speed, dt, a.x, a.z);
  face(e, e.pos.x + e.vel.x + a.x * .5, e.pos.z + e.vel.z + a.z * .5, dt, 8);
}
function keepRange(e, g, speed, dt, near, far) {
  const p = g.player.pos, dx = p.x - e.pos.x, dz = p.z - e.pos.z, d = Math.hypot(dx, dz) || 1;
  e.strafeT -= dt; if (e.strafeT < 0 || e.wall) { e.strafe *= e.wall || Math.random() < .5 ? -1 : 1; e.strafeT = rnd(1, 2.4); }
  if (!e.seen || d > far) return chase(e, g, speed, dt);
  const f = d < near ? -1 : 0, x = dx / d, z = dz / d;
  walk(e, g, speed * (f ? 1 : .7), dt, x * f - z * e.strafe * .8, z * f + x * e.strafe * .8);
  face(e, p.x, p.z, dt);
}
const chest = (g, out) => out.copy(g.player.pos).setY(g.player.pos.y + 1.15);
function throwFan(e, g, kind, n, arc, speed, dmg, lead = .25) {
  e.model.muzzle.getWorldPosition(b); chest(g, c);
  c.addScaledVector(g.player.vel, lead * b.distanceTo(c) / speed); if (!g.player.grounded) c.y = Math.max(.9, c.y - g.player.vel.y * .1);
  c.sub(b).normalize(); const y0 = Math.atan2(c.x, c.z), h = Math.hypot(c.x, c.z);
  for (let i = 0; i < n; i++) { const y = y0 + (n > 1 ? (i / (n - 1) - .5) * arc : 0); a.set(Math.sin(y) * h, c.y, Math.cos(y) * h).multiplyScalar(speed); g.enemyShot(kind, b, a, dmg); }
}
function radial(e, g, kind, n, off, speed, dmg, y = 1) {
  for (let i = 0; i < n; i++) { const q = off + i / n * Math.PI * 2; b.set(e.pos.x + Math.sin(q) * (e.r + .3), e.pos.y + y, e.pos.z + Math.cos(q) * (e.r + .3)); a.set(Math.sin(q) * speed, 0, Math.cos(q) * speed); g.enemyShot(kind, b, a, dmg); }
}
function slam(e, g, R, dmg, col = PAL.orange) {
  g.fx.ring(a.copy(e.pos).setY(e.pos.y + .12), R, col, .5); g.fx.smoke(a, 1.6); g.shakeAt(e.pos, 1.1); g.sfx('enemy_slam', e.pos);
  const d = Math.hypot(g.player.pos.x - e.pos.x, g.player.pos.z - e.pos.z);
  if (d < R + .3 && g.player.pos.y - e.pos.y < .9) g.hurtPlayer(dmg, e.pos, 1);  // jump over it, or stand on something
}

const B = {
  stacker(e, g, dt, d) {
    if (e.mode === 'move') { chase(e, g, e.speed, dt); if (d < 1.95 && e.dy < 2 && e.cd < 0) { setMode(e, 'windup', .42); } }
    else if (e.mode === 'windup') { walk(e, g, .4, dt, 0, 0); face(e, g.player.pos.x, g.player.pos.z, dt, 12);
      if (e.st >= e.stT) { setMode(e, 'attack', .3); a.set(Math.sin(e.yaw), 0, Math.cos(e.yaw)); e.vel.addScaledVector(a, 7); e.hitDone = false; g.sfx('enemy_jump', e.pos, .5); } }
    else { walk(e, g, 0, dt, 0, 0); if (!e.hitDone && e.st > .06 && d < 1.75 && e.dy < 2.1) { e.hitDone = true; g.hurtPlayer(e.dmg, e.pos, .6); } if (e.st >= e.stT) { setMode(e, 'move', 1); e.cd = .55; } }
  },
  dealer(e, g, dt, d) {
    if (e.mode === 'move') { keepRange(e, g, e.speed, dt, 7, 16); if (e.cd < 0 && e.seen && d < 22) setMode(e, 'windup', .62); }
    else if (e.mode === 'windup') { walk(e, g, 0, dt, 0, 0); face(e, g.player.pos.x, g.player.pos.z, dt, 10); if (e.st >= e.stT) { setMode(e, 'attack', .35); throwFan(e, g, 'card', g.wave >= 8 ? 5 : 3, .34, 14 + Math.min(5, g.wave * .3), e.dmg); g.sfx('enemy_card', e.pos); } }
    else { walk(e, g, 0, dt, 0, 0); if (e.st >= e.stT) { setMode(e, 'move', 1); e.cd = rnd(1.5, 2.6); } }
  },
  dicer(e, g, dt, d) {
    if (e.mode === 'move') { chase(e, g, e.speed, dt); e.roll += Math.hypot(e.vel.x, e.vel.z) * dt / .6; if (e.cd < 0 && e.seen && d < 6.5 && d > 1.2) setMode(e, 'windup', .55); else if (d < 1.4 && e.dy < 1.5) setMode(e, 'windup', .3); }
    else if (e.mode === 'windup') { walk(e, g, 0, dt, 0, 0); face(e, g.player.pos.x, g.player.pos.z, dt, 14);
      if (e.st >= e.stT) { const T = .62; a.copy(g.player.pos).addScaledVector(g.player.vel, .22); setMode(e, 'attack', T); const m = Math.min(1, 8 / (Math.hypot(a.x - e.pos.x, a.z - e.pos.z) || 1));
        e.vel.set((a.x - e.pos.x) * m / T, .5 * g.gravity * T, (a.z - e.pos.z) * m / T); e.grounded = false; e.ballistic = true; g.fx.telegraph(e.pos.x + e.vel.x * T, e.pos.z + e.vel.z * T, 2.5, T); g.sfx('enemy_jump', e.pos); } }
    else { e.roll += dt * 14; if ((e.grounded && e.st > .15) || e.st > 1.4) { e.ballistic = false; g.killEnemy(e, 'self'); } }
    e.s.data.roll = e.roll;
  },
  eye(e, g, dt, d) {
    const p = g.player.pos, h = e.hover;
    if (e.mode === 'move') {
      e.strafeT -= dt; if (e.strafeT < 0) { e.strafe *= -1; e.strafeT = rnd(2, 4); }
      const dx = p.x - e.pos.x, dz = p.z - e.pos.z, l = Math.hypot(dx, dz) || 1, f = l > 11 ? 1 : l < 7 ? -1 : 0;
      walk(e, g, e.speed, dt, dx / l * f - dz / l * e.strafe * .7, dz / l * f + dx / l * e.strafe * .7); face(e, p.x, p.z, dt);
      e.s.data.charge = 0; if (e.cd < 0 && e.seen && d < 20) { setMode(e, 'windup', 1.15); g.sfx('enemy_charge_laser', e.pos); chest(g, e.aim); }
    } else if (e.mode === 'windup') {
      walk(e, g, 0, dt, 0, 0); face(e, p.x, p.z, dt); e.s.data.charge = e.st / e.stT;
      if (e.st < .85) { chest(g, a); e.aim.lerp(a, Math.min(1, dt * 7)); }
      e.beamT = (e.beamT || 0) - dt; if (e.beamT <= 0) { e.beamT = .06; e.model.muzzle.getWorldPosition(b); a.copy(e.aim).sub(b).normalize(); const hit = g.space.ray(b.x, b.y, b.z, a.x, a.y, a.z, 40); g.fx.beam(b, c.set(hit.x, hit.y, hit.z), e.st > .85 ? PAL.cream : PAL.red, .08, .25 + e.s.data.charge * .5); }
      if (e.st >= e.stT) { setMode(e, 'attack', .3); e.model.muzzle.getWorldPosition(b); a.copy(e.aim).sub(b).normalize(); const hit = g.space.ray(b.x, b.y, b.z, a.x, a.y, a.z, 40), wall = hit.t; g.fx.beam(b, c.set(hit.x, hit.y, hit.z), PAL.red, .28, 2.2); g.sfx('enemy_laser', e.pos);
        chest(g, c).sub(b); const t = c.dot(a); if (t > 0 && t < wall + .5) { c.addScaledVector(a, -t); if (Math.hypot(c.x, c.z) < .5 && Math.abs(c.y) < .9) g.hurtPlayer(e.dmg, e.pos, .7); } }
    } else { e.s.data.charge = 0; if (e.st >= e.stT) { setMode(e, 'move', 1); e.cd = rnd(1.8, 3); } }
    e.pos.y += (h + Math.sin(g.time * 1.7 + e.id) * .35 - e.pos.y) * Math.min(1, dt * 2.5);
  },
  bouncer(e, g, dt, d) {
    if (e.mode === 'move') { chase(e, g, e.speed, dt); if (d < 3.4 && e.dy < 2.4 && e.cd < 0) { setMode(e, 'windup', .85); e.next = 'slam'; g.fx.telegraph(e.pos.x, e.pos.z, 4.2, .85); g.sfx('warning', e.pos, .6); } else if (e.cd < 0 && e.seen && d > 6 && d < 15) { setMode(e, 'windup', .7); e.next = 'charge'; g.sfx('boss_roar', e.pos, .5, 1.5); } }
    else if (e.mode === 'windup') { walk(e, g, 0, dt, 0, 0); if (e.next === 'charge') face(e, g.player.pos.x, g.player.pos.z, dt, 8);
      if (e.st >= e.stT) { if (e.next === 'slam') { setMode(e, 'attack', .55); slam(e, g, 4.2, e.dmg); } else { setMode(e, 'attack', 1); e.hitDone = false; } } }
    else {
      if (e.next === 'charge') { const s = e.st < .85 ? 12 : 2; e.vel.x = Math.sin(e.yaw) * s; e.vel.z = Math.cos(e.yaw) * s; if (!e.hitDone && d < 1.9 && e.dy < 2.4) { e.hitDone = true; g.hurtPlayer(e.dmg, e.pos, 1); g.player.vel.x += Math.sin(e.yaw) * 11; g.player.vel.z += Math.cos(e.yaw) * 11; g.player.vel.y = 5; g.player.grounded = false; } if (e.wall && e.st > .12) { e.st = e.stT; g.shakeAt(e.pos, .8); g.sfx('enemy_slam', e.pos); } }
      else walk(e, g, 0, dt, 0, 0);
      if (e.st >= e.stT) { setMode(e, 'move', 1); e.cd = rnd(1.3, 2.4); }
    }
  },
  joker(e, g, dt, d) {
    e.tp -= dt;
    if (e.mode === 'move') { keepRange(e, g, e.speed, dt, 5, 13);
      if (e.tp < 0) { e.tp = rnd(3, 4.6); if (g.teleport(e)) { g.sfx('enemy_tp', e.pos); if (Math.random() < .4) g.sfx('enemy_laugh', e.pos); e.cd = Math.min(e.cd, .35); } }
      else if (e.cd < 0 && e.seen) setMode(e, 'windup', .5); }
    else if (e.mode === 'windup') { walk(e, g, 0, dt, 0, 0); face(e, g.player.pos.x, g.player.pos.z, dt, 12); if (e.st >= e.stT) { setMode(e, 'attack', .45); e.n = 0; } }
    else { walk(e, g, 0, dt, 0, 0); face(e, g.player.pos.x, g.player.pos.z, dt, 12); if (e.n < 3 && e.st > e.n * .14) { e.n++; throwFan(e, g, 'card', 2, .1 + e.n * .14, 17, e.dmg * .7); g.sfx('enemy_card', e.pos); } if (e.st >= e.stT) { setMode(e, 'move', 1); e.cd = rnd(1.2, 2); } }
  },
  bandit(e, g, dt, d) {
    e.life -= dt; const p = g.player.pos;
    if (!e.goal || Math.hypot(e.goal.x - e.pos.x, e.goal.z - e.pos.z) < 1.5 || (e.wall && (e.strafeT -= dt) < 0)) {
      e.strafeT = .5; let best = -1e9; for (const s of g.world.spawnPoints) { const q = Math.hypot(s.x - p.x, s.z - p.z) - Math.hypot(s.x - e.pos.x, s.z - e.pos.z) * .4 + Math.random() * 9 - (s === e.goal ? 99 : 0); if (q > best) { best = q; e.goal = s; } } }
    // run downhill on the player's flow field in reverse when close, otherwise straight to the goal
    a.set(e.goal.x - e.pos.x, 0, e.goal.z - e.pos.z).normalize();
    if (d < 5) { a.x += (e.pos.x - p.x) / d * 1.2; a.z += (e.pos.z - p.z) / d * 1.2; a.normalize(); }
    if (e.wall) { const t = a.x; a.x = a.x * .3 - a.z * e.strafe; a.z = a.z * .3 + t * e.strafe; a.normalize(); }
    walk(e, g, e.speed, dt, a.x, a.z); face(e, e.pos.x + e.vel.x, e.pos.z + e.vel.z, dt, 12);
    e.cd2 = (e.cd2 || 2) - dt; if (e.cd2 < 0) { e.cd2 = rnd(2.5, 4); g.sfx('bandit_giggle', e.pos); }
    if (e.life <= 0) g.escape(e);
  },
  pitboss(e, g, dt, d) {
    const rage = e.hp < e.maxHp * .5;
    if (e.summon === 0 && e.hp < e.maxHp * .66 || e.summon === 1 && e.hp < e.maxHp * .33) { e.summon++; g.summon(['stacker', 'stacker', 'dealer'].concat(rage ? ['dicer', 'dicer'] : [])); g.sfx('boss_roar', e.pos); }
    if (e.mode === 'move') { chase(e, g, e.speed * (rage ? 1.35 : 1), dt); e.s.data.attack = null;
      if (e.cd < 0) { const o = d < 6 ? ['slam', 'slam', 'spin'] : ['cards', 'cards', 'spin', 'slam']; e.next = o[Math.random() * o.length | 0]; e.s.data.attack = e.next; setMode(e, 'windup', (e.next === 'slam' ? 1 : .8) * (rage ? .8 : 1)); if (e.next === 'slam') { g.fx.telegraph(e.pos.x, e.pos.z, 7, e.stT); } g.sfx('warning', e.pos); } }
    else if (e.mode === 'windup') { walk(e, g, 0, dt, 0, 0); face(e, g.player.pos.x, g.player.pos.z, dt, 7); if (e.st >= e.stT) { setMode(e, 'attack', e.next === 'slam' ? .6 : e.next === 'cards' ? 1.1 : 2); e.n = 0; if (e.next === 'slam') { slam(e, g, 7, e.dmg); if (rage) radial(e, g, 'chip', 14, Math.random(), 10, e.dmg * .5, .8); } } }
    else {
      walk(e, g, 0, dt, 0, 0);
      if (e.next === 'cards') { face(e, g.player.pos.x, g.player.pos.z, dt, 9); if (e.n < 3 && e.st > e.n * .33) { throwFan(e, g, 'card', 5 + (e.n & 1), .7, 15, e.dmg * .5); e.n++; g.sfx('enemy_card', e.pos); } }
      if (e.next === 'spin' && e.st > e.n * .26 && e.n < 7) { radial(e, g, 'ball', rage ? 14 : 11, e.n * .17, 8.5, e.dmg * .55, e.n % 2 ? 1.1 : .7); e.n++; g.sfx('wheel_tick', e.pos); }
      if (e.st >= e.stT) { setMode(e, 'move', 1); e.cd = rnd(1, 1.8) * (rage ? .6 : 1); }
    }
  },
  onearm(e, g, dt, d) {
    const rage = e.hp < e.maxHp * .5;
    if (e.summon === 0 && e.hp < e.maxHp * .6 || e.summon === 1 && e.hp < e.maxHp * .3) { e.summon++; g.summon(['bandit', 'dicer', 'dicer', 'eye']); g.sfx('boss_roar', e.pos); }
    if (e.mode === 'move') { chase(e, g, e.speed * (rage ? 1.4 : 1), dt); e.s.data.spin = false; if (e.cd < 0) { setMode(e, 'windup', rage ? 1 : 1.3); e.next = ['bell', 'bar', 'gem', 'cherry'][Math.random() * 4 | 0]; if (rage && Math.random() < .2) e.next = 'seven'; e.s.data.spin = true; e.model.setReels?.(null); g.sfx('dice_roll', e.pos); } }
    else if (e.mode === 'windup') {
      walk(e, g, 0, dt, 0, 0); face(e, g.player.pos.x, g.player.pos.z, dt, 6);
      if (e.s.data.spin && e.st > e.stT - .45) { e.s.data.spin = false; e.model.setReels?.([e.next, e.next, e.next]); g.sfx('reel_stop', e.pos); g.ui.toast({ bell: 'Bells: jump the rings', bar: 'Bars: watch the floor', gem: 'Gems: get behind cover', cherry: 'Cherries: keep moving', seven: 'Sevens. Good luck' }[e.next], 'bad'); }
      if (e.st >= e.stT) { setMode(e, 'attack', { bell: 1.7, bar: 1.6, gem: 1.8, cherry: 1.6, seven: 2.4 }[e.next]); e.n = 0; }
    } else {
      walk(e, g, 0, dt, 0, 0); const k = e.next, all = k === 'seven';
      if (k === 'bell' || all) if (e.n < 3 && e.st > e.n * .55) { e.n++; e.rings.push({ r: 1.6, hit: false, x: e.pos.x, z: e.pos.z }); g.sfx('enemy_slam', e.pos); g.shakeAt(e.pos, .8); }
      if (k === 'bar' || all) { if (!e.nx || e.nx < e.st) { e.nx = e.st + .2; const p = g.player.pos, q = Math.random() * 6.28, r = Math.random() * 3.2; g.mortar(p.x + g.player.vel.x * .5 + Math.cos(q) * r, p.z + g.player.vel.z * .5 + Math.sin(q) * r, 2.6, .95, e.dmg, e); } }
      if (k === 'cherry') { face(e, g.player.pos.x, g.player.pos.z, dt, 3); if (e.st > e.n * .09) { e.n++; e.model.muzzle.getWorldPosition(b); chest(g, c).sub(b).normalize(); const y = Math.atan2(c.x, c.z) + Math.sin(e.n * .8) * .28, h = Math.hypot(c.x, c.z); a.set(Math.sin(y) * h, c.y, Math.cos(y) * h).multiplyScalar(16); g.enemyShot('coin', b, a, e.dmg * .35); if (e.n % 2) g.sfx('enemy_card', e.pos, .5, 1.4); } }
      if (k === 'gem') { // sweeping beam: cover or a jump beats it
        const w = (e.st / e.stT - .5) * 1.5 * e.strafe; if (!e.n) { e.n = 1; e.aim.set(e.yaw, 0, 0); g.sfx('enemy_laser', e.pos, 1, .7); } const y = e.aim.x + w; e.model.muzzle.getWorldPosition(b); const l = Math.max(4, d); c.set(b.x + Math.sin(y) * l, .75, b.z + Math.cos(y) * l); a.copy(c).sub(b).normalize(); const hit = g.space.ray(b.x, b.y, b.z, a.x, a.y, a.z, 45), wall = hit.t; e.beamT = (e.beamT || 0) - dt; if (e.beamT <= 0) { e.beamT = .04; g.fx.beam(b, c.set(hit.x, hit.y, hit.z), '#37c5e8', .1, 2.4); }
        chest(g, c).sub(b); const t = c.dot(a); if (t > 0 && t < wall + .6) { c.addScaledVector(a, -t); if (Math.hypot(c.x, c.z) < .6 && Math.abs(c.y) < 1.1) g.hurtPlayer(e.dmg, e.pos, .8); } }
      if (e.st >= e.stT) { e.nx = 0; e.strafe *= -1; setMode(e, 'move', 1); e.cd = rnd(1.2, 2) * (rage ? .6 : 1); }
    }
    if (d < 2.6 && e.dy < 3 && (e.tp -= dt) < 0) { e.tp = 1; g.hurtPlayer(e.dmg * .7, e.pos, 1); }
  },
};
// ------------------------------------------------------------------ the three late bosses: pick an attack, warn, do it, breathe
const PLAN = {
  queen: { wind: { fan: .7, wall: .9, rain: .8, glide: .75 }, go: { fan: 1.3, wall: 1.5, rain: 1.5, glide: 1.1 }, near: ['glide', 'wall', 'fan'], far: ['fan', 'wall', 'rain', 'glide'], cd: [.8, 1.5] },
  piggy: { wind: { leap: .75, coins: .7, charge: .9, burst: .9 }, go: { leap: 1.2, coins: 1.7, charge: 1.6, burst: 1.5 }, near: ['leap', 'charge', 'burst'], far: ['leap', 'coins', 'charge', 'burst'], cd: [.9, 1.5] },
  house: { wind: { dice: .8, spiral: .8, cane: .85, cross: .8, snake: .9 }, go: { dice: 1.6, spiral: 2.1, cane: 1.6, cross: 2.2, snake: 1.7 }, near: ['cane', 'cross', 'dice'], far: ['dice', 'spiral', 'cross', 'snake', 'cane'], cd: [.7, 1.3] },
};
const aimY = (e, g) => Math.atan2(g.player.pos.x - e.pos.x, g.player.pos.z - e.pos.z);
function plan(e, g, dt, d, moves) {
  const P = PLAN[e.type], rage = e.hp < e.maxHp * .45, pl = g.player.pos, D = e.s.data;
  if (e.mode === 'move') { D.attack = null; moves.walk(rage);
    if (e.cd < 0) { let k; const o = d < 6 ? P.near : P.far; do k = o[Math.random() * o.length | 0]; while (k === e.next); e.next = k; D.attack = k; setMode(e, 'windup', P.wind[k] * (rage ? .82 : 1)); g.sfx('warning', e.pos); e.n = 0; moves.warn?.(k); } }
  else if (e.mode === 'windup') { walk(e, g, 0, dt, 0, 0); face(e, pl.x, pl.z, dt, 8); if (e.st >= e.stT) { setMode(e, 'attack', P.go[e.next]); e.n = 0; e.hitDone = false; e.y0 = aimY(e, g); moves.start?.(e.next, rage); } }
  else { moves[e.next](rage); if (e.st >= e.stT) { e.ballistic = false; D.attack = null; setMode(e, 'move', 1); e.cd = rnd(...P.cd) * (rage ? .65 : 1); } }
}
const every = (e, gap, max) => e.n < max && e.st > e.n * gap ? (e.n++, true) : false;
function ram(e, g, d, s, k = 1) { e.vel.x = Math.sin(e.yaw) * s; e.vel.z = Math.cos(e.yaw) * s; if (!e.hitDone && d < e.r + (e.cfg.boss ? 1.6 : .9) && e.dy < 2.4) { e.hitDone = true; g.hurtPlayer(e.dmg * k, e.pos, 1); g.player.vel.x += Math.sin(e.yaw) * 12; g.player.vel.z += Math.cos(e.yaw) * 12; g.player.vel.y = 5; g.player.grounded = false; } }
B.queen = (e, g, dt, d) => { const pl = g.player.pos; plan(e, g, dt, d, {
  walk: r => keepRange(e, g, e.speed * (r ? 1.3 : 1), dt, 6, 13),
  warn: k => { if (k === 'glide') for (let i = 1; i < 6; i++) g.fx.telegraph(e.pos.x + Math.sin(aimY(e, g)) * i * 2.6, e.pos.z + Math.cos(aimY(e, g)) * i * 2.6, 1.3, .75); },
  fan: r => { walk(e, g, 0, dt, 0, 0); face(e, pl.x, pl.z, dt, 9); if (every(e, .3, r ? 4 : 3)) { throwFan(e, g, 'card', 6 + e.n % 2, .8, 15, e.dmg * .45); g.sfx('enemy_card', e.pos); } },
  wall: r => { walk(e, g, 0, dt, 0, 0); if (every(e, .55, r ? 3 : 2)) { const gap = aimY(e, g) + rnd(-.7, .7); for (let i = 0; i < 30; i++) { const q = i / 30 * Math.PI * 2; if (Math.abs(angDiff(q, gap)) < .3 || Math.abs(angDiff(q, gap + 2.4)) < .3) continue; b.set(e.pos.x + Math.sin(q) * 1.8, .9, e.pos.z + Math.cos(q) * 1.8); a.set(Math.sin(q) * 8.5, 0, Math.cos(q) * 8.5); g.enemyShot('card', b, a, e.dmg * .5); } g.sfx('card_deal', e.pos); } }, // a ring of cards with two gaps in it
  rain: r => { walk(e, g, 0, dt, 0, 0); if (every(e, .16, r ? 9 : 7)) { const q = Math.random() * 6.28, l = Math.random() * 3.4; g.mortar(pl.x + g.player.vel.x * .5 + Math.cos(q) * l, pl.z + g.player.vel.z * .5 + Math.sin(q) * l, 2.3, 1, e.dmg * .8, e); } },
  glide: () => { ram(e, g, d, e.st < .55 ? 21 : 3); if (every(e, .09, 6)) radial(e, g, 'card', 2, e.yaw + Math.PI / 2, 5, e.dmg * .35, .9); },
}); };
B.piggy = (e, g, dt, d) => { const pl = g.player.pos; plan(e, g, dt, d, {
  walk: r => chase(e, g, e.speed * (r ? 1.4 : 1), dt),
  start: (k, r) => { if (k === 'leap') { const T = .85, m = Math.min(1, 13 / (d || 1)); const x = e.pos.x + (pl.x + g.player.vel.x * .3 - e.pos.x) * m, z = e.pos.z + (pl.z + g.player.vel.z * .3 - e.pos.z) * m; e.vel.set((x - e.pos.x) / T, .5 * g.gravity * T, (z - e.pos.z) / T); e.grounded = false; e.ballistic = true; g.fx.telegraph(x, z, 5, T); g.sfx('enemy_jump', e.pos, 1, .6); } },
  leap: r => { if (e.ballistic) { if (e.grounded && e.st > .2) { e.ballistic = false; e.vel.set(0, 0, 0); slam(e, g, 5, e.dmg, PAL.pink); e.rings.push({ r: 2, hit: false, x: e.pos.x, z: e.pos.z }); g.fx.coinFountain(a.copy(e.pos), 1); if (r) radial(e, g, 'coin', 12, Math.random(), 9, e.dmg * .4, .8); } } else walk(e, g, 0, dt, 0, 0); },
  coins: r => { walk(e, g, 0, dt, 0, 0); face(e, pl.x, pl.z, dt, 2.6); if (every(e, .07, 24)) { e.model.muzzle.getWorldPosition(b); chest(g, c).sub(b).normalize(); const y = e.yaw + Math.sin(e.n * .7) * .32, h = Math.hypot(c.x, c.z); a.set(Math.sin(y) * h, c.y, Math.cos(y) * h).multiplyScalar(17); g.enemyShot('coin', b, a, e.dmg * .32); if (e.n % 3 === 0) g.sfx('enemy_card', e.pos, .5, 1.3); } },
  charge: r => { if (e.st < 1.2) { e.yaw += angDiff(e.yaw, aimY(e, g)) * Math.min(1, dt * 1.6); ram(e, g, d, r ? 16 : 13.5, 1.1); if (e.wall && e.st > .15) { e.st = 1.2; g.shakeAt(e.pos, 1.2); g.sfx('enemy_slam', e.pos); radial(e, g, 'coin', 14, 0, 8, e.dmg * .4, .9); } } else walk(e, g, 0, dt, 0, 0); },
  burst: r => { walk(e, g, 0, dt, 0, 0); if (every(e, .13, r ? 11 : 8)) { const q = e.n * 2.4, l = 1.5 + e.n * .7; g.mortar(pl.x + Math.cos(q) * l, pl.z + Math.sin(q) * l, 2.5, 1.05, e.dmg * .8, e); } },
}); };
B.house = (e, g, dt, d) => { const pl = g.player.pos, all = g.show?.allIn, busy = g.show?.kind === 'pads' && g.show.state === 'game';
  if (busy) { const l = Math.hypot(e.pos.x, e.pos.z); if (l > 1) walk(e, g, 6, dt, -e.pos.x / l, -e.pos.z / l); else walk(e, g, 0, dt, 0, 0); face(e, pl.x, pl.z, dt, 5); e.s.data.attack = 'laugh'; if (e.mode !== 'attack') setMode(e, 'attack', 2); if (e.st > 1.8) { setMode(e, 'attack', 2); radial(e, g, 'chip', 12, Math.random(), 8, e.dmg * .4, .9); g.sfx('enemy_laugh', e.pos); } e.next = null; e.cd = 1; return; }
  if (!e.next && e.mode !== 'move') setMode(e, 'move', 1);
  e.tp -= dt; if (e.mode === 'move' && e.tp < 0) { e.tp = rnd(6, 9); if (g.teleport(e)) { g.sfx('enemy_tp', e.pos); g.sfx('enemy_laugh', e.pos, .7); } }
  plan(e, g, dt, d, {
    walk: r => keepRange(e, g, e.speed * (r ? 1.3 : 1), dt, 6, 13),
    dice: r => { walk(e, g, 0, dt, 0, 0); face(e, pl.x, pl.z, dt, 6); if (every(e, .15, all ? 10 : 7)) { const q = Math.random() * 6.28, l = e.n % 3 ? Math.random() * 4 : 0; g.mortar(pl.x + g.player.vel.x * .7 + Math.cos(q) * l, pl.z + g.player.vel.z * .7 + Math.sin(q) * l, 2.5, .95, e.dmg * .85, e); if (e.n % 2) g.sfx('dice_roll', e.pos, .6); } },
    spiral: r => { walk(e, g, 0, dt, 0, 0); if (every(e, .11, 18)) { radial(e, g, e.n % 2 ? 'card' : 'chip', all ? 4 : 3, e.y0 + e.n * .24 * e.strafe, 10, e.dmg * .45, 1); if (e.n % 3 === 0) g.sfx('enemy_card', e.pos, .7); } },
    cane: r => { walk(e, g, 0, dt, 0, 0); if (every(e, .42, all ? 4 : 3)) { e.rings.push({ r: 1.4, hit: false, x: e.pos.x, z: e.pos.z }); g.sfx('enemy_slam', e.pos, 1, 1.2); g.shakeAt(e.pos, .7); if (d < 4 && e.dy < 1) g.hurtPlayer(e.dmg * .7, e.pos, 1); } },
    cross: r => { walk(e, g, 0, dt, 0, 0); if (every(e, .28, 7)) { radial(e, g, 'ball', all ? 16 : 13, e.n * .13, 8.5, e.dmg * .5, e.n % 2 ? 1.15 : .7); g.sfx('wheel_tick', e.pos); } },
    snake: r => { // two eyes, two beams that close in from both sides. Jump them or stay between
      walk(e, g, 0, dt, 0, 0); if (!e.n) { e.n = 1; g.sfx('enemy_laser', e.pos, 1, .6); } const w = 1.25 - e.st / e.stT * 1.12; e.beamT = (e.beamT || 0) - dt; const draw = e.beamT <= 0; if (draw) e.beamT = .045;
      for (const s of [-1, 1]) { const y = e.y0 + w * s; b.set(e.pos.x, e.pos.y + e.cfg.head.y * e.k, e.pos.z); const l = Math.max(5, d); c.set(b.x + Math.sin(y) * l, .7, b.z + Math.cos(y) * l); a.copy(c).sub(b).normalize(); const hit = g.space.ray(b.x, b.y, b.z, a.x, a.y, a.z, 45), wall = hit.t; if (draw) g.fx.beam(b, c.set(hit.x, hit.y, hit.z), PAL.red, .1, 2.2); chest(g, c).sub(b); const t = c.dot(a); if (t > 0 && t < wall + .6) { c.addScaledVector(a, -t); if (Math.hypot(c.x, c.z) < .55 && Math.abs(c.y) < 1) g.hurtPlayer(e.dmg, e.pos, .8); } } },
  }); };
export function think(e, g, dt) {
  const p = g.player.pos; e.st += dt; e.cd -= dt;
  e.seenT -= dt; if (e.seenT < 0) { e.seenT = .18 + Math.random() * .08; e.seen = g.space.los(e.pos.x, e.pos.y + e.h * .75, e.pos.z, p.x, p.y + 1.4, p.z); }
  const d = Math.hypot(p.x - e.pos.x, p.z - e.pos.z) || .01; e.dy = Math.abs(p.y - e.pos.y); e.d = d;
  if (e.open > 0) { walk(e, g, 0, dt, 0, 0); e.cd = 1; if (e.mode !== 'move') setMode(e, 'move', 1); } // knocked silly
  else B[e.type](e, g, dt, d);
  for (let i = e.rings.length - 1; i >= 0; i--) { const q = e.rings[i]; q.r += dt * 10; g.drawRing(q); const l = Math.hypot(p.x - q.x, p.z - q.z); if (!q.hit && Math.abs(l - q.r) < .55 && p.y < .55) { q.hit = true; g.hurtPlayer(e.dmg * .8, e.pos, .8); } if (q.r > 17) { g.dropRing(q); e.rings.splice(i, 1); } }
}
