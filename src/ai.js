// Enemy brains. Each brain is a small state machine: move -> windup (always readable) -> attack -> recover.
import * as THREE from 'three';
import { PAL, ENEMIES } from './config.js';
import { temper } from './balance.js';
import { guests, reactions } from './foes.js';
import { bossBrains } from './boss-brains.js';
import { altCue } from './alts/index.js';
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
  else { const o = g.space.dir(e.pos.x, e.pos.z, e.hover ? .6 : e.pos.y); if (o.d >= 1e9 || (!o.x && !o.z)) a.set(p.x - e.pos.x, 0, p.z - e.pos.z).normalize(); else a.set(o.x, 0, o.z); }
  if (e.slipT > 0) { a.x = a.x * .3 + e.slipX; a.z = a.z * .3 + e.slipZ; a.normalize(); } // round a rolling cart (world/live.js)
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
function throwFan(e, g, kind, n, arc, speed, dmg, lead = .25, yaw = null) {
  e.model.muzzle.getWorldPosition(b); chest(g, c); g.by = e;
  c.addScaledVector(g.player.vel, lead * b.distanceTo(c) / speed); if (!g.player.grounded) c.y = Math.max(.9, c.y - g.player.vel.y * .1);
  c.sub(b).normalize(); const y0 = yaw ?? Math.atan2(c.x, c.z), h = Math.hypot(c.x, c.z);
  for (let i = 0; i < n; i++) { const y = y0 + (n > 1 ? (i / (n - 1) - .5) * arc : 0); a.set(Math.sin(y) * h, c.y, Math.cos(y) * h).multiplyScalar(speed); g.enemyShot(kind, b, a, dmg); } g.by = null;
}
function radial(e, g, kind, n, off, speed, dmg, y = 1) {
  for (let i = 0; i < n; i++) { const q = off + i / n * Math.PI * 2; b.set(e.pos.x + Math.sin(q) * (e.r + .3), e.pos.y + y, e.pos.z + Math.cos(q) * (e.r + .3)); a.set(Math.sin(q) * speed, 0, Math.cos(q) * speed); g.enemyShot(kind, b, a, dmg); }
}
function slam(e, g, R, dmg, col = PAL.orange) {
  g.fx.ring(a.copy(e.pos).setY(e.pos.y + .12), R, col, .5); g.fx.smoke(a, 1.6); g.shakeAt(e.pos, 1.1); g.sfx('enemy_slam', e.pos);
  const d = Math.hypot(g.player.pos.x - e.pos.x, g.player.pos.z - e.pos.z);
  if (d < R + .3 && g.player.pos.y - e.pos.y < .9) g.hurtPlayer(dmg, e.pos, 1);  // jump over it, or stand on something
}

// ---- fair warning. Every boss attack says what to do, paints where it lands, then locks its aim for a beat before it goes
const SWEEP = .75, LOCK = .45, GREEN = '#2fbf7a';
const CUE = { slam: 'Jump or run', cards: 'Sidestep', spin: 'Weave through', bell: 'Jump the rings', bar: 'Keep moving', cherry: 'Keep moving', gem: 'Jump the beam', seven: 'Jump and keep moving', fan: 'Sidestep', wall: 'Find the green gap', rain: 'Keep moving', glide: 'Dash aside', roll: 'Hit it back', bars: 'Jump the bars', arm: 'Sidestep, twice', towers: 'Off the red squares', spikes: 'Get between the rows', tiles: 'Stand on green', castle: 'Hit the gold cards', flood: 'Get up high', pinball: 'Off the red path', tumble: 'Hit a die back', curtain: 'Go through the green door', leap: 'Get clear, then jump', coins: 'Sidestep', charge: 'Dash aside', burst: 'Keep moving', dice: 'Keep moving', spiral: 'Weave through', cane: 'Jump the rings', cross: 'Weave through', snake: 'Stay on green' };
Object.assign(CUE, altCue);
const cue = (e, g, k, T) => { e.cue = CUE[k] || ''; e.cueT = g.time + T + .35; e.lockY = null; };
const fanLanes = (e, g, n, arc, T, keep = false, len = 17) => { for (let i = 0; i < n; i++) g.lane({ e, off: (i / (n - 1) - .5) * arc, len, w0: .5, w1: .5, T, keep }); };
const spokes = (e, g, n, off, T) => { for (let i = 0; i < n; i++) g.lane({ e, yaw: off + i / n * Math.PI * 2, len: 6, w0: .4, w1: .4, T }); };
// face the player until the lock, then hold still. Returns nothing; e.lockY is where the attack will go
function windup(e, g, dt, k = 8) { const p = g.player.pos; walk(e, g, 0, dt, 0, 0); if (e.st < e.stT - LOCK) face(e, p.x, p.z, dt, k); else { if (e.lockY == null) { e.lockY = Math.atan2(p.x - e.pos.x, p.z - e.pos.z); g.sfx('reel_stop', e.pos, .7, 1.5); } e.yaw += angDiff(e.yaw, e.lockY) * Math.min(1, dt * 14); } }
// aimed volleys: each one flies down its lanes, then the next set is painted where you stand now
function volleys(e, g, kind, n, arc, speed, dmg, gap, max) { if (e.n < max && e.st > e.n * gap) { const y = e.lockY ?? Math.atan2(g.player.pos.x - e.pos.x, g.player.pos.z - e.pos.z); throwFan(e, g, kind, n, arc, speed, dmg, 0, y); e.n++; g.sfx('enemy_card', e.pos); e.yaw = y; if (e.n < max) { e.lockY = Math.atan2(g.player.pos.x - e.pos.x, g.player.pos.z - e.pos.z); fanLanes(e, g, n, arc, gap, true); } } }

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
    else { e.roll += dt * 14; if ((e.grounded && e.st > .15) || e.st > 1.4) { e.ballistic = false; g.killEnemy(e, e.turned ? 'normal' : 'self'); } }
    e.s.data.roll = e.roll;
  },
  eye(e, g, dt, d) {
    const p = g.player.pos, h = e.hover;
    let low = 0; if (e.mode === 'move') {
      if (g.walk.on && !e.seen) { low = 1.7; e.s.data.charge = 0; chase(e, g, e.speed, dt); } else { // levels: out of sight means through a door, so it dips and takes the way round
      e.strafeT -= dt; if (e.strafeT < 0) { e.strafe *= -1; e.strafeT = rnd(2, 4); }
      const dx = p.x - e.pos.x, dz = p.z - e.pos.z, l = Math.hypot(dx, dz) || 1, f = l > 11 ? 1 : l < 7 ? -1 : 0;
      walk(e, g, e.speed, dt, dx / l * f - dz / l * e.strafe * .7, dz / l * f + dx / l * e.strafe * .7); face(e, p.x, p.z, dt);
      e.s.data.charge = 0; if (e.cd < 0 && e.seen && d < 20) { setMode(e, 'windup', 1.15); g.sfx('enemy_charge_laser', e.pos); chest(g, e.aim); } }
    } else if (e.mode === 'windup') {
      walk(e, g, 0, dt, 0, 0); face(e, p.x, p.z, dt); e.s.data.charge = e.st / e.stT;
      if (e.st < .85) { chest(g, a); e.aim.lerp(a, Math.min(1, dt * 7)); }
      e.beamT = (e.beamT || 0) - dt; if (e.beamT <= 0) { e.beamT = .06; e.model.muzzle.getWorldPosition(b); a.copy(e.aim).sub(b).normalize(); const hit = g.space.ray(b.x, b.y, b.z, a.x, a.y, a.z, 40); g.fx.beam(b, c.set(hit.x, hit.y, hit.z), e.st > .85 ? PAL.cream : PAL.red, .08, .25 + e.s.data.charge * .5); }
      if (e.st >= e.stT) { setMode(e, 'attack', .3); e.model.muzzle.getWorldPosition(b); a.copy(e.aim).sub(b).normalize(); const hit = g.space.ray(b.x, b.y, b.z, a.x, a.y, a.z, 40), wall = hit.t; g.fx.beam(b, c.set(hit.x, hit.y, hit.z), PAL.red, .28, 2.2); g.sfx('enemy_laser', e.pos);
        chest(g, c).sub(b); const t = c.dot(a); if (t > 0 && t < wall + .5) { c.addScaledVector(a, -t); if (Math.hypot(c.x, c.z) < .5 && Math.abs(c.y) < .9) g.hurtPlayer(e.dmg, e.pos, .7); } }
    } else { e.s.data.charge = 0; if (e.st >= e.stT) { setMode(e, 'move', 1); e.cd = rnd(1.8, 3); } }
    e.pos.y += (h - low + Math.sin(g.time * 1.7 + e.id) * .35 - e.pos.y) * Math.min(1, dt * 2.5);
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
    else { walk(e, g, 0, dt, 0, 0); face(e, g.player.pos.x, g.player.pos.z, dt, 12); if (e.n < 3 && e.st > e.n * .14) { e.n++; throwFan(e, g, 'card', 2, e.n * .13 - .07, 17, e.dmg * .7); g.sfx('enemy_card', e.pos); } if (e.st >= e.stT) { setMode(e, 'move', 1); e.cd = rnd(1.2, 2); } }
  },
  bandit(e, g, dt, d) {
    e.life -= dt; const p = g.player.pos;
    if (!e.goal || Math.hypot(e.goal.x - e.pos.x, e.goal.z - e.pos.z) < 1.5 || (e.wall && (e.strafeT -= dt) < 0)) {
      e.strafeT = .5; let best = -1e9; for (const s of g.walk.goals(e)) { const q = Math.hypot(s.x - p.x, s.z - p.z) - Math.hypot(s.x - e.pos.x, s.z - e.pos.z) * .4 + Math.random() * 9 - (s === e.goal ? 99 : 0); if (q > best) { best = q; e.goal = s; } } }
    // run downhill on the player's flow field in reverse when close, otherwise straight to the goal
    a.set(e.goal.x - e.pos.x, 0, e.goal.z - e.pos.z).normalize();
    if (d < 5) { a.x += (e.pos.x - p.x) / d * 1.2; a.z += (e.pos.z - p.z) / d * 1.2; a.normalize(); }
    if (e.wall) { const t = a.x; a.x = a.x * .3 - a.z * e.strafe; a.z = a.z * .3 + t * e.strafe; a.normalize(); }
    walk(e, g, e.speed, dt, a.x, a.z); face(e, e.pos.x + e.vel.x, e.pos.z + e.vel.z, dt, 12);
    e.cd2 = (e.cd2 || 2) - dt; if (e.cd2 < 0) { e.cd2 = rnd(2.5, 4); g.sfx('bandit_giggle', e.pos); }
    if (e.life <= 0) g.escape(e);
  },
};
Object.assign(B, bossBrains({ walk, chase, keepRange, setMode, face, windup, volleys, throwFan, radial, slam, chest, fanLanes, spokes, angDiff, rnd, cue, LOCK }));
// the piglet does not stand still to be shot
function flee(e, g, dt) { const q = g.time * .9 + (e.fl ||= Math.atan2(e.pos.x, e.pos.z) - g.time * .9), R = 6.5 + Math.sin(g.time * 1.7) * 2, x = Math.sin(q) * R - e.pos.x, z = Math.cos(q) * R - e.pos.z, l = Math.hypot(x, z) || 1; walk(e, g, Math.min(6, l * 3), dt, x / l, z / l); face(e, e.pos.x + e.vel.x, e.pos.z + e.vel.z, dt, 10); }
Object.assign(B, guests({ setMode, face, walk, chase, keepRange, throwFan, radial, slam, chest, angDiff }));
const TELL = { stacker: 'foe_hup', dealer: 'foe_riffle', joker: 'foe_riffle', dicer: 'foe_fuse' }; // everyone says something before they swing
export function think(e, g, dt) {
  const p = g.player.pos, was = e.mode; e.st += dt; e.cd -= e.cfg.boss ? dt : dt * temper(g.wave);
  e.seenT -= dt; if (e.seenT < 0) { e.seenT = .18 + Math.random() * .08; e.seen = g.space.los(e.pos.x, e.pos.y + e.h * .75, e.pos.z, p.x, p.y + 1.4, p.z); }
  const d = Math.hypot(p.x - e.pos.x, p.z - e.pos.z) || .01; e.dy = Math.abs(p.y - e.pos.y); e.d = d;
  if (!e.cfg.boss && reactions(e, g, dt)) return;
  const T0 = g.show?.game, hush = T0?.quiet && (e.cfg.boss || !g.show.final);
  if (e.open > 0 || e.daze > 0) { e.daze = Math.max(0, (e.daze || 0) - dt); if (e.open > 0 && e.s.data.piglet) flee(e, g, dt); else walk(e, g, 0, dt, 0, 0); e.cd = 1; if (e.mode !== 'move') setMode(e, 'move', 1); } // knocked silly
  else if (hush && e.mode === 'move' && !(g.show.final && g.show.kind === 'pads')) { e.cd = Math.max(e.cd, .5); if (e.cfg.boss) { if (d < 7) keepRange(e, g, e.speed, dt, 7, 30); else walk(e, g, 0, dt, 0, 0); face(e, p.x, p.z, dt, 5); } else B[e.type](e, g, dt, d); } // your turn: nobody starts anything
  else { if (e.cfg.boss && g.show?.state === 'game' && T0?.quiet === undefined) e.cd += dt * .5; B[e.type](e, g, dt, d); } // one hand on the cards: attacks come slower during a game
  if (!e.cfg.boss && e.mode === 'windup' && was !== 'windup') { const s = TELL[e.type]; if (s) { if (g.offView(e)) e.stT *= 1.35; g.sfx(s, e.pos, g.offView(e) ? 1 : .6); } } // behind you: louder and slower
  for (let i = e.rings.length - 1; i >= 0; i--) { const q = e.rings[i]; q.r += dt * 8.5; g.drawRing(q); const l = Math.hypot(p.x - q.x, p.z - q.z); if (!q.hit && Math.abs(l - q.r) < .4) { if (p.y < .3) { q.hit = true; g.hurtPlayer(e.dmg * .7, e.pos, .8); } else if (!q.ov) { q.ov = true; g.nice(); } } if (q.r > 17) { g.dropRing(q); e.rings.splice(i, 1); } }
}
