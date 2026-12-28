// The five bosses: pick the attack you have not seen for longest, warn, do it, breathe. Big set pieces live in boss-acts.js
import * as THREE from 'three';
import { PAL } from './config.js';
import { GREEN, coinMesh } from './boss-acts.js';
import { geo, lam, basic } from './boss-games.js';
import { ALT } from './alts/index.js';
const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), TAU = Math.PI * 2, SWEEP = .75, DEEP = '#37c5e8';
// near / far: how willing he is at that distance. from: the third of the fight it first turns up in
export function bossBrains(H) {
  const { walk, chase, keepRange, setMode, face, windup, volleys, throwFan, radial, slam, chest, fanLanes, spokes, angDiff, rnd, cue, LOCK } = H, still = (e, g, dt) => walk(e, g, 0, dt, 0, 0);
  const aimY = (e, g) => Math.atan2(g.player.pos.x - e.pos.x, g.player.pos.z - e.pos.z), every = (e, gap, max) => e.n < max && e.st > e.n * gap ? (e.n++, true) : false, stage = g => g.show?.stage || 0, acts = g => g.show.acts;
  function ram(e, g, d, s, k = 1, half = 0) { // half: only what stands in the painted lane is hit
    const side = half ? Math.abs((g.player.pos.x - e.pos.x) * Math.cos(e.yaw) - (g.player.pos.z - e.pos.z) * Math.sin(e.yaw)) : 0; e.vel.x = Math.sin(e.yaw) * s; e.vel.z = Math.cos(e.yaw) * s; if (!e.hitDone && side <= half && d < e.r + 1.4 && e.dy < 2.4) { e.hitDone = true; if (g.player.dashT > 0) return g.hurtPlayer(e.dmg * k, e.pos, 1); g.hurtPlayer(e.dmg * k, e.pos, 1); g.player.vel.x += Math.sin(e.yaw) * 12; g.player.vel.z += Math.cos(e.yaw) * 12; g.player.vel.y = 5; g.player.grounded = false; } }
  const ring = (e, g, r = .2) => { e.rings.push({ r, hit: false, x: e.pos.x, z: e.pos.z }); g.sfx('enemy_slam', e.pos); g.shakeAt(e.pos, .8); };
  const web = (e, g, n, o, T, c = '#fff3c4') => { for (let i = 0; i < n; i++) g.lane({ e, yaw: o + i / n * TAU, len: 16, w0: .55, w1: .55, T, color: c }); };
  const fresh = (e, near, far, d, g) => { e.used ||= {}; const L = (d < 6 ? near : far).filter(k => (MOVES[e.type][k].from || 0) <= stage(g) && k !== e.next && (!MOVES[e.type][k].ok || MOVES[e.type][k].ok(e, g))); let B = L[0], s = 1e9; for (const k of L) { const q = (e.used[k] || 0) + Math.random() * 2.2; if (q < s) { s = q; B = k; } } e.used[B] = e.nth = (e.nth || 0) + 1; return B; };

  const MOVES = {
    // ================================================================ the Pit Boss
    pitboss: {
      slam: { w: 1.35, go: .7, warn: (e, g) => g.fx.telegraph(e.pos.x, e.pos.z, 6, e.stT), start: (e, g) => slam(e, g, 6, e.dmg) },
      cards: { w: 1.2, go: 1.9, warn: (e, g) => fanLanes(e, g, 5, 1.15, e.stT), tick: (e, g) => volleys(e, g, 'card', 5, 1.15, 13, e.dmg * .5, .62, 3) },
      spin: { w: 1.2, go: 2.3, warn: (e, g) => spokes(e, g, stage(g) ? 12 : 10, 0, e.stT), tick: (e, g) => { if (every(e, .38, 6)) { radial(e, g, 'ball', stage(g) ? 12 : 10, (e.n - 1) * .16, 7.5, e.dmg * .55, e.n % 2 ? .7 : 1.1); g.sfx('wheel_tick', e.pos); } } },
      roll: { w: 1.25, go: .9, act: (e, g) => { acts(g).roll({ R: 1.55, T: 1.25, sp: 11 }); if (stage(g) > 1) g.after(1.1, () => { if (g.boss === e && !(e.open > 0) && !(e.daze > 0) && acts(g).busy) acts(g).roll({ R: 1.55, T: 1.25, sp: 12 }); }); } },
      bars: { w: 1.4, go: 1, from: 1, act: (e, g) => acts(g).bars({ n: stage(g) > 1 ? 3 : 2, flip: stage(g) > 1, w: stage(g) > 1 ? .95 : 1.05 }) },
    },
    // ================================================================ the One-Armed Bandit
    onearm: {
      arm: { w: 1.3, go: 2.1, warn: (e, g) => { for (const s of [0, 1]) g.lane({ e, off: s ? .5 : 0, len: 17, w0: 1.6, w1: 1.6, T: e.stT }); }, tick: (e, g, dt, d) => boomerang(e, g, dt) },
      towers: { w: 1.2, go: 1, act: (e, g) => { const p = g.player.pos, L = [], y = Math.random() * TAU; for (let i = 0; i < 5; i++) { const r = i ? 5.2 : 0; let x = p.x + Math.sin(y + i * TAU / 4) * r, z = p.z + Math.cos(y + i * TAU / 4) * r; x = Math.max(-14, Math.min(14, x)); z = Math.max(-10.5, Math.min(14, z)); if (Math.hypot(x - e.pos.x, z - e.pos.z) > 3.4 && !L.some(q => Math.hypot(q[0] - x, q[1] - z) < 3.6)) L.push([x, z, i ? 1.15 : .8]); } acts(g).rise(L, { T: 1.2, hold: 3.6 }); } },
    },
    // ================================================================ Lady Twenty-One
    queen: {
      fan: { w: 1.2, go: 2.3, warn: (e, g) => fanLanes(e, g, 6, 1.4, e.stT), tick: (e, g) => volleys(e, g, 'card', 6, 1.4, 13.5, e.dmg * .8, stage(g) ? .55 : .62, stage(g) ? 4 : 3) },
      wall: { w: 1.35, go: 2.3, warn: (e, g) => { e.gap = aimY(e, g) + rnd(-.6, .6); for (const s of [0, 2.4]) g.lane({ e, yaw: e.gap + s, len: 13, w0: .8, w1: 7, T: e.stT + .5, keep: true, color: GREEN }); }, // a ring of cards with two gaps in it
        tick: (e, g) => { const M = stage(g) ? 3 : 2; if (every(e, .95, M)) { const gap = e.gap; e.gap = aimY(e, g) + rnd(-.6, .6); if (e.n < M) for (const s of [0, 2.4]) g.lane({ e, yaw: e.gap + s, len: 13, w0: .8, w1: 7, T: 1.4, keep: true, color: GREEN }); for (let i = 0; i < 30; i++) { const q = i / 30 * TAU; if (Math.abs(angDiff(q, gap)) < .34 || Math.abs(angDiff(q, gap + 2.4)) < .34) continue; b.set(e.pos.x + Math.sin(q) * 1.8, .9, e.pos.z + Math.cos(q) * 1.8); a.set(Math.sin(q) * 8.5, 0, Math.cos(q) * 8.5); g.enemyShot('card', b, a, e.dmg * .85); } g.sfx('card_deal', e.pos); } } },
      glide: { w: 1.3, go: 1.2, lock: 1, warn: (e, g) => g.lane({ e, len: 13, w0: 4, w1: 4, T: e.stT }), tick: (e, g, dt, d) => { ram(e, g, d, e.st < .55 ? 21 : 3, 1, 2); if (every(e, .09, 6)) radial(e, g, 'card', 2, e.yaw + Math.PI / 2, 5, e.dmg * .6, .9); } },
      spikes: { w: 1.25, go: 1.3, act: (e, g) => { const y = aimY(e, g), n = stage(g) ? 7 : 5; acts(g).spikes({ yaws: Array.from({ length: n }, (_, i) => y + (i - (n - 1) / 2) * .42), T: 1.25 }); if (stage(g) > 1) g.after(1.5, () => { if (g.boss === e && !(e.open > 0) && acts(g).busy) acts(g).spikes({ yaws: Array.from({ length: 6 }, (_, i) => y + (i - 2.5) * .42), T: 1.1 }); }); } },
      tiles: { w: 1.2, go: 1, from: 1, act: (e, g) => acts(g).tiles({ n: stage(g) > 1 ? 3 : 2 }) },
      castle: { w: 1.1, go: 1, ok: (e, g) => e.castle !== stage(g), act: (e, g) => { e.castle = stage(g); castle(e, g); } },
    },
    // ================================================================ the Piggy Banker
    piggy: {
      leap: { w: .9, go: 1.9, start: (e, g, d) => { const pl = g.player.pos, T = 1.35, m = Math.min(1, 13 / (d || 1)), x = e.pos.x + (pl.x + g.player.vel.x * .3 - e.pos.x) * m, z = e.pos.z + (pl.z + g.player.vel.z * .3 - e.pos.z) * m; e.vel.set((x - e.pos.x) / T, .5 * g.gravity * T, (z - e.pos.z) / T); e.grounded = false; e.ballistic = true; g.fx.telegraph(x, z, 4.4, T); g.sfx('enemy_jump', e.pos, 1, .6); },
        tick: (e, g, dt) => { if (e.ballistic) { if (e.grounded && e.st > .2) { e.ballistic = false; e.vel.set(0, 0, 0); slam(e, g, 4.4, e.dmg, PAL.pink); ring(e, g, .6); g.fx.coinFountain(a.copy(e.pos), 1); if (stage(g)) radial(e, g, 'coin', 12, Math.random(), 9, e.dmg * .7, .8); } } else still(e, g, dt); } },
      coins: { w: 1.2, go: 2, warn: (e, g) => g.lane({ e, len: 16, w0: 1.2, w1: 5.4, T: e.stT }), tick: (e, g, dt) => { const pl = g.player.pos; still(e, g, dt); face(e, pl.x, pl.z, dt, .9); if (every(e, .1, 18)) { e.model.muzzle.getWorldPosition(b); chest(g, c).sub(b).normalize(); const y = e.yaw + Math.sin(e.n * .7) * .16, h = Math.hypot(c.x, c.z); a.set(Math.sin(y) * h, c.y, Math.cos(y) * h).multiplyScalar(13.5); g.enemyShot('coin', b, a, e.dmg * .6); if (e.n % 3 === 0) g.sfx('enemy_card', e.pos, .5, 1.3); } } },
      burst: { w: 1, go: 2.3, tick: (e, g, dt) => { const pl = g.player.pos; still(e, g, dt); if (every(e, .27, stage(g) ? 8 : 6)) { const q = e.n * 2.4, l = .4 + e.n * .95; g.mortar(pl.x + Math.cos(q) * l, pl.z + Math.sin(q) * l, 2.1, 1.45, e.dmg, e); } } },
      flood: { w: 1, go: 1, act: (e, g) => acts(g).flood({ T: 2.8 }) },
      pinball: { w: 1.6, go: 4, warn: (e, g) => pinPath(e, g), tick: (e, g, dt, d) => pinRoll(e, g, dt, d) },
    },
    // ================================================================ the House
    house: {
      dice: { w: 1, go: 2.2, tick: (e, g, dt) => { const pl = g.player.pos, all = stage(g) > 1; still(e, g, dt); face(e, pl.x, pl.z, dt, 6); if (every(e, all ? .22 : .26, all ? 9 : 7)) { const q = Math.random() * 6.28, l = e.n % 3 ? Math.random() * 4 : 0; g.mortar(pl.x + g.player.vel.x * .7 + Math.cos(q) * l, pl.z + g.player.vel.z * .7 + Math.sin(q) * l, 2.4, 1.3, e.dmg, e); if (e.n % 2) g.sfx('dice_roll', e.pos, .6); } } },
      cane: { w: 1.2, go: 2.5, warn: (e, g) => g.fx.telegraph(e.pos.x, e.pos.z, 4, e.stT), tick: (e, g, dt, d) => { still(e, g, dt); if (every(e, stage(g) > 1 ? .72 : .8, 3)) { ring(e, g, 1.4); if (d < 4 && e.dy < 1) g.hurtPlayer(e.dmg * .7, e.pos, 1); } } },
      cross: { w: 1.15, go: 2.4, warn: (e, g) => web(e, g, 12, .13, e.stT), tick: (e, g, dt) => { still(e, g, dt); if (every(e, .42, 5)) { radial(e, g, 'ball', stage(g) > 1 ? 14 : 12, e.n * .13, 7.8, e.dmg * .85, e.n % 2 ? 1.15 : .7); g.sfx('wheel_tick', e.pos); } } },
      snake: { w: 1.4, go: 2.2, warn: (e, g) => { for (const s of [-1, 1]) g.lane({ e, off: 1.25 * s, len: 20, w0: .5, w1: .5, T: e.stT }); g.lane({ e, len: 18, w0: 1, w1: 7, T: e.stT + 2, keep: true, color: GREEN }); }, tick: snake },
      tumble: { w: 1.25, go: 1, act: (e, g) => { const n = stage(g) > 1 ? 3 : 2; for (let i = 0; i < n; i++) acts(g).roll({ R: 1.45, T: 1.3 + i * .12, sp: 10.5, kind: 'die', off: (i - (n - 1) / 2) * .62 }); } },
      curtain: { w: 1.1, go: 1, act: (e, g) => acts(g).curtain({ n: stage(g) ? 2 : 1 }) },
      // what he picked up from the others
      bars: { w: 1.3, go: 1, set: 'wheel', act: (e, g) => acts(g).bars({ n: 2 }) },
      towers: { w: 1.2, go: 1, set: 'slots', act: (e, g) => MOVES.onearm.towers.act(e, g) },
      tiles: { w: 1.2, go: 1, set: 'cards', act: (e, g) => acts(g).tiles({ n: 2 }) },
      flood: { w: 1, go: 1, set: 'hilo', act: (e, g) => acts(g).flood({ T: 2.8 }) },
    },
  };
  for (const p of Object.values(ALT)) { MOVES[p.type] = p.moves({ ...H, ram, ring, web, every, stage, acts, aimY, still }); }
  for (const k in MOVES.house) if (MOVES.house[k].set) MOVES.house[k].ok = (e, g) => { const s = MOVES.house[k].set; return g.show?.allIn ? k !== 'towers' && !(g.show.kind === 'last') : g.show?.kind === s; };
  const NEAR = { pitboss: ['slam', 'spin', 'roll', 'bars'], piggy: ['leap', 'burst', 'flood', 'pinball', 'coins'] }, REST = { pitboss: [1.3, 2.1], onearm: [1.4, 2.2], queen: [1.1, 1.8], piggy: [1.1, 1.8], house: [1, 1.6] }; for (const p of Object.values(ALT)) { REST[p.type] = p.rest || [1.2, 2]; if (p.near) NEAR[p.type] = p.near; }

  function think(e, g, dt, d) {
    const M = MOVES[e.type], D = e.s.data, s = stage(g);
    if (e.mode === 'move') { D.attack = null; if (e.type === 'queen' || e.type === 'house' || ALT[e.type]?.range) keepRange(e, g, e.speed * (s ? 1.25 : 1), dt, 6, 13); else chase(e, g, e.speed * (s ? 1.35 : 1), dt);
      if (e.cd < 0 && g.show && !g.show.acts.busy) { const all = Object.keys(M), k = fresh(e, NEAR[e.type] || all, all, d, g), m = M[k]; e.next = k; D.attack = k; e.n = 0; e.beamT = 0; setMode(e, 'windup', m.w * (s > 1 && !m.act ? .92 : 1)); g.sfx('warning', e.pos); g.sfx('boss_talk_' + e.type, e.pos, .7); cue(e, g, k, e.stT + (m.act ? 1 : 0)); m.warn?.(e, g); m.act?.(e, g); } }
    else if (e.mode === 'windup') { const m = M[e.next]; if (m.lock && e.lockY == null && e.st > e.stT - .75) { e.lockY = aimY(e, g); g.sfx('reel_stop', e.pos, .7, 1.5); } if (e.next === 'pinball') { still(e, g, dt); e.yaw += angDiff(e.yaw, e.lockY) * Math.min(1, dt * 8); } else windup(e, g, dt); if (e.st >= e.stT) { setMode(e, 'attack', m.go); e.n = 0; e.hitDone = false; e.y0 = e.lockY ?? aimY(e, g); if (m.lock) e.yaw = e.y0; m.start?.(e, g, d); } }
    else { const m = M[e.next]; if (!m?.tick || m.act) still(e, g, dt); m?.tick?.(e, g, dt, d); if (e.st >= e.stT && !(m?.act && g.show?.acts.busy && e.st < 12)) { e.ballistic = false; e.nx = 0; D.attack = null; setMode(e, 'move', 1); e.cd = rnd(...REST[e.type]) * (s ? .8 : 1); } }
  }

  // his own lever, thrown. It comes back a little to the side of where it went
  function boomerang(e, g, dt) {
    still(e, g, dt); if (!e.n) { e.n = 1; e.bm = g.show.acts.add({ bad: true, ms: [bar()] }); const y0 = e.lockY ?? e.yaw, ox = e.pos.x, oz = e.pos.z, m = e.bm.ms[0], q = e.bm, D = 15; q.tick = () => { const k = q.t / 1.9, r = Math.sin(Math.min(1, k) * Math.PI) * D + e.r, y = y0 + .5 * Math.min(1, Math.max(0, (k - .3) / .4)); m.position.set(ox + Math.sin(y) * r, .95, oz + Math.cos(y) * r); m.rotation.y += .5; if ((q.s = (q.s || 0) - 1) < 0) { q.s = 9; g.sfx('dash', m.position, .5, .8); } const p = g.player.pos; if (Math.hypot(p.x - m.position.x, p.z - m.position.z) < 1.15 && p.y < 1.5 && q.t > .1) g.show.acts.hit(.85, m.position.x, m.position.z); return k >= 1; }; q.off = () => { e.bm = null; }; q.dodge = p => { const x = p.x - m.position.x, z = p.z - m.position.z; if (Math.hypot(x, z) > 4.5) return null; const y = y0 + (q.t > .8 ? .5 : 0), s = (p.x - ox) * Math.cos(y) - (p.z - oz) * Math.sin(y) < (q.t > .8 ? 0 : .3) ? -1 : 1; return { x: Math.cos(y) * s, z: -Math.sin(y) * s }; }; g.sfx('boss_throw', e.pos, 1); }
    if (e.st > e.stT - .15 && e.bm) e.stT = e.st + .3;
  }
  const bar = () => { const m = new THREE.Group(), M = lam, r = new THREE.Mesh(geo('leverbar', () => new THREE.CapsuleGeometry(.17, 2.3, 4, 10).rotateX(Math.PI / 2)), M('#170f0d')); m.add(r); for (const s of [-1, 1]) { const k = new THREE.Mesh(geo('leverball' + s, () => new THREE.SphereGeometry(s < 0 ? .5 : .34, 16, 12)), M(s < 0 ? '#dc3d2a' : '#fff4dc')); k.position.z = s * 1.3; m.add(k); } return m; };

  // ---- the One-Armed Bandit keeps his own rhythm: pull, spin, pay out. Shoot the glowing knob while it spins and it jams
  const GO = { bell: 2.4, bar: 1.9, gem: 1.7, cherry: 1.8, seven: 2.6 };
  function knob(e, g) {
    const A = g.show.acts, q = A.add({ bad: false, ms: [new THREE.Mesh(geo('knobring', () => new THREE.TorusGeometry(.95, .1, 8, 28)), basic('knobring', { color: '#ffd23a', transparent: true, depthTest: false }))] }), m = q.ms[0]; m.renderOrder = 6; const p = A.target({ easy: 1.7, h: 1, on: () => { A.end(q); e.jam = e.nth || 0; g.sfx('boss_jam', e.pos, 1); g.show.daze(2.6, .035); g.show.praise('Jammed'); const o = e.pos, d = Math.atan2(g.player.pos.x - o.x, g.player.pos.z - o.z); g.drop(g.player.hp < g.stat.maxHp * .6 ? 'heart' : 'die', o.x + Math.sin(d) * 4, o.z + Math.cos(d) * 4); } }); q.ps.push(p);
    q.tick = dt => { const y = e.yaw, k = e.k || 1; p.pos.set(e.pos.x - Math.cos(y) * 1.62 * k, e.pos.y + 4.35 * k + Math.sin(g.time * 9) * .06, e.pos.z + Math.sin(y) * 1.62 * k); p.cool -= dt; m.position.copy(p.pos).setY(p.pos.y + .5); m.lookAt(g.camera.position); m.scale.setScalar(1.1 + .22 * Math.sin(g.time * 14)); return e.mode !== 'windup' || !e.s.data.spin && e.st > e.stT - .35; }; q.dodge = () => p.dead ? null : { aim: p }; return q;
  }
  function onearm(e, g, dt, d) {
    const s = stage(g), D = e.s.data; if (e.mode !== 'move' && MOVES.onearm[e.next]) return think(e, g, dt, d);
    if (e.mode === 'move') { chase(e, g, e.speed * (s ? 1.4 : 1), dt); D.spin = false; D.attack = null; if (e.cd < 0 && g.show && !g.show.acts.busy) { e.nth = (e.nth || 0) + 1; if (e.nth % 3 === 0 || (s > 1 && e.nth % 2 === 0)) { e.nth--; return think(e, g, dt, d); } setMode(e, 'windup', s ? 2.3 : 2.5); e.lockY = null; const o = ['bell', 'bar', 'gem', 'cherry'].filter(k => k !== e.next); e.next = s > 1 && Math.random() < .3 ? 'seven' : o[Math.random() * o.length | 0]; D.spin = true; e.model.setReels?.(null); g.sfx('dice_roll', e.pos); g.sfx('boss_talk_onearm', e.pos, .7); if (e.nth - (e.jam ?? -9) > 2) { knob(e, g); e.cue = 'Hit the red knob'; e.cueT = g.time + 1.4; } } }
    else if (e.mode === 'windup') {
      windup(e, g, dt, 6);
      if (D.spin && e.st > e.stT - 1.1) { D.spin = false; e.model.setReels?.([e.next, e.next, e.next]); g.sfx('reel_stop', e.pos); { const T = e.stT - e.st; cue(e, g, e.next, T); g.sfx('warning', e.pos); if (e.next === 'gem') g.lane({ e, len: 18, w0: 1, w1: 17, T, color: DEEP }); if (e.next === 'gem') e.edge = g.lane({ e, off: -SWEEP * e.strafe, len: 18, w0: .8, w1: .8, T }); if (e.next === 'cherry') g.lane({ e, len: 16, w0: 1, w1: 5, T }); if (e.next === 'bell' || e.next === 'seven') g.fx.telegraph(e.pos.x, e.pos.z, 4.5, T); } }
      if (e.st >= e.stT) { setMode(e, 'attack', GO[e.next]); e.n = 0; }
    } else {
      still(e, g, dt); const k = e.next, all = k === 'seven';
      if (k === 'bell' || all) if (e.n < (s ? 3 : 2) && e.st > e.n * .95) { e.n++; ring(e, g); }
      if (k === 'bar' || all) { if (!e.nx || e.nx < e.st) { e.nx = e.st + (all ? .6 : .4); const p = g.player.pos, q = Math.random() * 6.28, r = Math.random() * 3.2; g.mortar(p.x + g.player.vel.x * .5 + Math.cos(q) * r, p.z + g.player.vel.z * .5 + Math.sin(q) * r, 2.2, 1.3, e.dmg * .85, e); } }
      if (k === 'cherry') { // starts down the painted lane, then swings after you slower than you can run
        if (!e.n) e.aim.x = e.lockY ?? e.yaw; const m = Math.min(.6, 4.4 / d) * dt; e.aim.x += Math.max(-m, Math.min(m, angDiff(e.aim.x, aimY(e, g)))); e.yaw = e.aim.x;
        if (e.st > e.n * .11) { e.n++; e.model.muzzle.getWorldPosition(b); chest(g, c).sub(b).normalize(); const y = e.aim.x + Math.sin(e.n * .8) * .14, h = Math.hypot(c.x, c.z); a.set(Math.sin(y) * h, c.y, Math.cos(y) * h).multiplyScalar(13); g.enemyShot('coin', b, a, e.dmg * .35); if (e.n % 2) g.sfx('enemy_card', e.pos, .5, 1.4); } }
      if (k === 'gem') { // the beam starts on the red edge and sweeps the blue: one jump as it reaches you, or cover
        if (!e.n) { e.n = 1; e.aim.x = e.lockY ?? e.yaw; e.edge = g.lane({ e, yaw: 0, len: 18, w0: .8, w1: .8, T: e.stT, keep: true }); g.sfx('enemy_laser', e.pos, 1, .7); }
        const y = e.aim.x + (e.st / e.stT * 2 - 1) * SWEEP * e.strafe, l = Math.max(4, d); if (e.edge) e.edge.yaw = y; e.yaw = y; b.set(e.pos.x + Math.sin(y) * e.r, 2.2, e.pos.z + Math.cos(y) * e.r); c.set(e.pos.x + Math.sin(y) * l, .6, e.pos.z + Math.cos(y) * l); a.copy(c).sub(b).normalize(); const hit = g.space.ray(b.x, b.y, b.z, a.x, a.y, a.z, 45); e.beamT = (e.beamT || 0) - dt; if (e.beamT <= 0) { e.beamT = .04; g.fx.beam(b, c.set(hit.x, hit.y, hit.z), DEEP, .1, 2.4); }
        const p = g.player.pos, x = p.x - e.pos.x, z = p.z - e.pos.z, f = x * Math.sin(y) + z * Math.cos(y); if (f > 0 && f < e.r + hit.t + .6 && Math.abs(x * Math.cos(y) - z * Math.sin(y)) < .45 && p.y < .5) g.hurtPlayer(e.dmg, e.pos, .8); }
      if (e.st >= e.stT) { e.nx = 0; e.strafe *= -1; setMode(e, 'move', 1); e.cd = rnd(1.4, 2.2) * (s ? .75 : 1); }
    }
    if (d < e.r + 1 && e.dy < 3 && (e.tp -= dt) < 0) { e.tp = 1; g.hurtPlayer(e.dmg * .7, e.pos, 1); }
  }

  // ---- the queen's house of cards: three gold ones hold it up
  function castle(e, g) {
    const A = g.show.acts, G = new THREE.Group(), box = geo('castle', () => new THREE.BoxGeometry(1.5, 2.15, .08)), M = [lam('#fff6df'), lam('#c4301f')], gold = new THREE.MeshLambertMaterial({ color: '#ffc52e', emissive: '#c07a10' }), n = 10, cards = [], T0 = 6.6; still(e, g, .1); const x0 = e.pos.x, z0 = e.pos.z, y0 = aimY(e, g); g.sfx('boss_card', e.pos, 1);
    for (let f = 0; f < 3; f++) for (let i = 0; i < n - f * 2; i++) { const N = n - f * 2, q = y0 + (i + f * .5) / N * TAU, R = 2.9 - f * .45, m = new THREE.Mesh(box, M[(i + f) % 2]); cards.push({ m, q, R, y: 1.05 + f * 2, tilt: (i % 2 ? 1 : -1) * .16, d: (f * N + i) * .022 }); G.add(m); }
    let left = 3, out = false; const q = A.add({ bad: true, ms: [G] }), marks = [0, 1, 2].map(i => { const k = cards[[0, 1, n + 1][i]] || cards[i]; k.q = y0 + [-.55, .55, 0][i]; k.y = i === 2 ? 3.1 : 1.15; k.R = i === 2 ? 2.7 : 3.05; k.m.material = gold; k.tilt = 0; k.gold = true; k.m.scale.setScalar(1.12); const p = A.target({ easy: 1.5, h: 2, on: () => { A.drop(p); k.gone = 1; k.v = 7; g.sfx('card_pick', null, 1, 1.4 - left * .1); g.fx.confetti(k.m.position, 20); if (--left <= 0 && !out) { out = true; q.t0 = q.t; for (const c of cards) c.v = 0; g.sfx('boss_flip', null, 1); } } }); p.k = k; q.ps.push(p); return p; });
    q.off = () => gold.dispose();
    q.tick = dt => { e.vel.x = e.vel.z = 0; const t = q.t; for (const c of cards) { if (c.gone) { c.v -= 20 * dt; c.R += dt * 5; c.y += c.v * dt; c.tilt += dt * 9; if (c.y < -2) c.m.visible = false; } else if (out) { c.R = Math.max(.6, c.R - dt * 6); c.v -= 18 * dt; c.y = Math.max(.3, c.y + c.v * dt); c.tilt += dt * 5; } const u = Math.min(1, Math.max(0, (t - c.d) * 4)), y = c.q + (out || c.gone ? 0 : Math.sin(t * .9) * .05); c.m.position.set(x0 + Math.sin(y) * c.R, c.y - (1 - u) * 6, z0 + Math.cos(y) * c.R); c.m.rotation.set(0, y, c.tilt, 'YXZ'); if (c.gold && !c.gone) c.m.scale.setScalar(1.12 + .1 * Math.sin(t * 8)); }
      for (const p of marks) if (!p.dead) { p.pos.copy(p.k.m.position); p.pos.y -= 1; p.cool -= dt; }
      if (out && q.t - q.t0 > .42) { g.fx.smoke(a.set(x0, .5, z0), 3); g.show.daze(3, .05); g.show.praise('Down it comes'); return true; }
      if (!out && t > T0 - 1 && !q.w) { q.w = true; g.sfx('warning', e.pos); g.fx.telegraph(x0, z0, 6.5, 1); }
      if (!out && t > T0) { g.fx.ring(a.set(x0, .15, z0), 6.5, PAL.red, .5); slam(e, g, 6.5, e.dmg); radial(e, g, 'card', 16, 0, 8, e.dmg * .7, .9); return true; } };
    q.dodge = p => { const m = marks.find(p => !p.dead); if (q.w) { const x = p.x - x0, z = p.z - z0; if (Math.hypot(x, z) < 8.5) return { x, z, aim: m }; } return { aim: m }; };
  }

  // ---- the pig curls up and bounces round the room. The whole way is painted first
  function pinPath(e, g) {
    const P = e.pin = [{ x: e.pos.x, z: e.pos.z }], n = stage(g) > 1 ? 6 : stage(g) ? 5 : 4, L = 10.8; let x = e.pos.x, z = e.pos.z, y = aimY(e, g); for (let i = 0; i < n; i++) { let dx = Math.sin(y), dz = Math.cos(y); const tx = dx > 0 ? (L - x) / dx : dx < 0 ? (-L - x) / dx : 99, tz = dz > 0 ? (L - z) / dz : dz < 0 ? (-L - z) / dz : 99, t = Math.max(1.5, Math.min(tx, tz)), X = Math.max(-L, Math.min(L, x + dx * t)), Z = Math.max(-L, Math.min(L, z + dz * t)); P.push({ x: X, z: Z }); if (tx < tz) dx = -dx; else dz = -dz; x = X; z = Z; y = Math.atan2(dx, dz) + rnd(-.22, .22); if (Math.abs(x) < L - .1 && Math.abs(z) < L - .1) break; }
    e.lockY = Math.atan2(P[1].x - P[0].x, P[1].z - P[0].z); let T = e.stT; const v = stage(g) ? 17 : 15; e.lanesP = []; for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z); T += l / v; e.lanesP.push(g.show.acts.path(P[i - 1].x, P[i - 1].z, Math.atan2(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z), l, 3.4, T)); } e.pinV = v; e.pinI = 1; e.goT = T - e.stT;
  }
  function pinRoll(e, g, dt, d) {
    const P = e.pin, p = g.player.pos; if (!e.n) { e.n = 1; e.stT = e.goT + .8; e.pinI = 1; e.hitDone = false; g.sfx('boss_rumble', e.pos, 1); } const t = P[e.pinI]; if (!t) { still(e, g, dt); e.s.data.roll2 = 0; return; } e.s.data.roll2 = 1; const x = t.x - e.pos.x, z = t.z - e.pos.z, l = Math.hypot(x, z), s = e.pinV * dt; e.vel.x = e.vel.z = 0; e.yaw = Math.atan2(x, z);
    if (l <= s) { e.pos.x = t.x; e.pos.z = t.z; e.pinI++; e.hitDone = false; g.shakeAt(e.pos, 1); g.sfx('boss_ping', e.pos, 1, .9 + e.pinI * .08); g.fx.coinFountain(a.copy(e.pos), .5); if (!P[e.pinI]) e.stT = e.st + .7; } else { e.pos.x += x / l * s; e.pos.z += z / l * s; }
    if (!e.hitDone && Math.hypot(p.x - e.pos.x, p.z - e.pos.z) < e.r + .35 && p.y < 1.9) { e.hitDone = true; g.hurtPlayer(e.dmg, e.pos, 1); }
  }
  // a fat coin drops out of him now and then. Carry it to the vault slot and the bank pays him in the face
  function fatCoin(e, g) {
    const S = g.show; if (S.extra || e.fat === stage(g) || e.mode !== 'attack') return; e.fat = stage(g); const q = Math.atan2(e.pos.x, e.pos.z) + rnd(-1, 1), x = Math.sin(q) * 6.5, z = Math.cos(q) * 6.5, to = { x: -Math.sign(x || 1) * 9, z: -9.5 }; g.sfx('boss_coins', e.pos, .8, 1.4);
    S.extra = S.acts.carry({ x, z, to, mesh: coinMesh(1.1), on: () => { S.extra = null; const o = V().set(0, 3.1, -16.6), n = V(); g.sfx('boss_vault', null, 1); for (let i = 0; i < 7; i++) g.after(i * .06, () => { if (g.boss !== e) return; n.copy(e.pos).setY(1.6); g.fx.beam(o, n, PAL.mustard, .16, 3.4); g.fx.coinFountain(a.copy(e.pos), .8); }); g.after(.2, () => { if (g.boss === e && !e.dead) { S.daze(3.2, .055); S.praise('Paid in full'); } }); } });
    S.extra.onTake = () => { e.cue = 'Take it to the light'; e.cueT = g.time + 2; }; const X = S.extra; X.off = () => { if (S.extra === X) S.extra = null; };
  }
  function snake(e, g, dt, d) { // two eyes, two beams that close in from both sides. Jump them or stay between
    still(e, g, dt); if (!e.n) { e.n = 1; g.sfx('enemy_laser', e.pos, 1, .6); } const w = 1.25 - e.st / e.stT; e.beamT = (e.beamT || 0) - dt; const draw = e.beamT <= 0; if (draw) e.beamT = .045;
    for (const s of [-1, 1]) { const y = e.y0 + w * s; b.set(e.pos.x, e.pos.y + e.cfg.head.y * e.k, e.pos.z); const l = Math.max(5, d); c.set(b.x + Math.sin(y) * l, .7, b.z + Math.cos(y) * l); a.copy(c).sub(b).normalize(); const hit = g.space.ray(b.x, b.y, b.z, a.x, a.y, a.z, 45), wall = hit.t; if (draw) g.fx.beam(b, c.set(hit.x, hit.y, hit.z), PAL.red, .1, 2.2); chest(g, c).sub(b); const t = c.dot(a); if (t > 0 && t < wall + .6) { c.addScaledVector(a, -t); if (Math.hypot(c.x, c.z) < .55 && Math.abs(c.y) < 1) g.hurtPlayer(e.dmg, e.pos, .8); } }
  }
  const back = (e, g, l) => { const s = stage(g); if (e.summon < s && s < 3) { e.summon = s; g.summon(l[s - 1]); g.sfx('boss_roar', e.pos); } };
  return {
    ...Object.fromEntries(Object.values(ALT).map(p => [p.type, (e, g, dt, d) => { if (e.mode === 'move' && p.back) back(e, g, p.back); think(e, g, dt, d); p.also?.(e, g, dt, d); }])),
    pitboss(e, g, dt, d) { if (e.mode === 'move') back(e, g, [['stacker', 'dealer'], ['stacker', 'stacker']]); think(e, g, dt, d); },
    onearm(e, g, dt, d) { if (e.mode === 'move') back(e, g, [['bandit', 'dicer'], ['dicer', 'dicer']]); onearm(e, g, dt, d); },
    queen: think,
    piggy(e, g, dt, d) { think(e, g, dt, d); if (g.show) fatCoin(e, g); if (e.mode !== 'attack' || e.next !== 'pinball') e.s.data.roll2 = 0; },
    house(e, g, dt, d) {
      const pl = g.player.pos, S = g.show, busy = (S?.kind === 'pads' || S?.kind === 'last') && S.game?.quiet;
      if (busy) { const l = Math.hypot(e.pos.x, e.pos.z); if (l > 1) walk(e, g, 6, dt, -e.pos.x / l, -e.pos.z / l); else still(e, g, dt); face(e, pl.x, pl.z, dt, 5); e.s.data.attack = 'laugh'; if (e.mode !== 'attack') setMode(e, 'attack', 2); if (e.st > 1.8) { setMode(e, 'attack', 2); g.sfx('enemy_laugh', e.pos); } e.next = null; e.cd = 1; return; }
      if (!e.next && e.mode !== 'move') setMode(e, 'move', 1);
      e.tp -= dt; if (e.mode === 'move' && e.tp < 0 && !S?.acts.busy) { e.tp = rnd(6, 9); if (g.teleport(e)) { g.sfx('enemy_tp', e.pos); g.sfx('enemy_laugh', e.pos, .7); } }
      think(e, g, dt, d);
    },
  };
}
