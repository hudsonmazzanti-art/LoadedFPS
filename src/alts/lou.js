// Longshot Lou calls the races at the Homestretch, from inside a pantomime horse. His game: shoot the green horse past the post
import * as THREE from 'three';
import { PAL } from '../config.js';
import { horse, prop, put, box, cyl, once } from './make.js';
const V = () => new THREE.Vector3(), a = V(), { sin, cos, abs, min, max, hypot, atan2, PI } = Math, clamp = (x, l, h) => max(l, min(h, x)), smooth = x => (x = clamp(x, 0, 1), x * x * (3 - 2 * x)), GREEN = '#2fbf7a', INK = '#1d0f0c';
const COATS = [['#c98a4a', '#f3b63a'], ['#efe0c0', '#c4301f'], ['#6b3a22', '#8a4fa0'], ['#9a8f86', '#f3b63a'], ['#b5652f', '#c4301f']];
const MINE = () => horse('#fff1d0', '#1fae6a', '#1fae6a', '#1fae6a');
/** called while the room is built, so nothing is made in the middle of the fight */
export const louWarm = () => { for (const [c, d] of COATS) { horse(c, d); horse(c, d === '#f3b63a' ? d : '#c4301f'); } MINE(); fence(); track(); photoFrame(); };
const run = (m, t, k = 1) => { m.position.y = abs(sin(t * 9)) * .28 * k; m.rotation.x = sin(t * 9 + .8) * .10 * k; };
// a white hurdle as wide as the room, made of short jumps
const fence = () => prop('fence', () => { const L = [[put(box(34, .16, .16), [0, .60, 0]), '#fff6df']]; for (let i = 0; i < 17; i++) L.push([put(box(.95, .34, .12), [i * 2 - 16, .34, 0]), i % 2 ? '#c4301f' : '#fff6df']); for (let i = 0; i < 9; i++) L.push([put(box(.2, .92, .26), [i * 4 - 16, .44, 0]), '#7a3b1c']); return L; });
const corner = () => once('corner', () => { const L = [], w = .2, l = 1; for (const x of [-1, 1]) for (const z of [-1, 1]) L.push(put(box(l, .05, w), [x * (2 - l / 2), 0, z * 2]), put(box(w, .05, l), [x * 2, 0, z * (2 - l / 2)])); return L.map(g => [g, '#fff']); });

const photoFrame = () => prop('cornerM', corner).geometry;
const moves = h => {
  const { acts, stage, fanLanes, volleys, ram, still, every, aimY } = h;
  return {
    slips: { w: 1.2, go: 1.9, warn: (e, g) => fanLanes(e, g, 5, 1.2, e.stT), tick: (e, g) => volleys(e, g, 'card', 5, 1.2, 13, e.dmg * .5, .62, 3) },
    // the field comes through. Stand between two painted lanes
    stampede: { w: 1.2, go: 1, act: (e, g) => { herd(g, acts(g)); if (stage(g) > 1) g.after(1.5, () => { if (g.boss === e && !(e.open > 0) && !(e.daze > 0) && acts(g).busy) herd(g, acts(g), 1); }); } },
    hurdles: { w: 1.2, go: 1, act: (e, g) => hurdles(g, acts(g), stage(g) > 1 ? 4 : stage(g) ? 3 : 2) },
    // he puts his heels in and runs straight at you, and later comes back for more
    gallop: { w: 1.25, go: 1.05, lock: 1, warn: (e, g) => g.lane({ e, len: 22, w0: 3.2, w1: 3.2, T: e.stT }), tick: (e, g, dt, d) => { const two = stage(g) > 0; if (!e.n) { e.n = 1; g.sfx('alt_gallop', e.pos, 1); if (two) e.stT = 3.1; }
      if (two && e.n === 1 && e.st > 1.15) { e.n = 2; e.lockY = null; e.back2 = g.lane({ e, len: 22, w0: 3.2, w1: 3.2, T: 1, keep: true }); g.sfx('warning', e.pos); } if (e.n === 2) { const y = aimY(e, g); if (e.st < 1.8) e.yaw += Math.atan2(sin(y - e.yaw), cos(y - e.yaw)) * min(1, dt * 9); else if (e.lockY == null) { e.lockY = y; e.yaw = y; g.sfx('reel_stop', e.pos, .7, 1.5); } if (e.st > 2.15) { e.n = 3; e.hitDone = false; e.yaw = e.lockY; g.sfx('alt_gallop', e.pos, 1); } }
      const go = e.n === 1 && e.st < .95 || e.n === 3 && e.st < 3; if (go) { ram(e, g, d, 19, 1, 1.75); if ((e.dust = (e.dust || 0) - dt) < 0) { e.dust = .07; g.fx.smoke(a.copy(e.pos).setY(.2), .9); } } else still(e, g, dt); e.s.data.run = go ? 1 : 0; } },
    // the big horn: one cone, get out of it
    shout: { w: 1.3, go: 1.5, lock: 1, warn: (e, g) => g.lane({ e, len: 17, w0: 2, w1: 12, T: e.stT }), start: (e, g) => shout(e, g, acts(g)), tick: still },
    photo: { w: 1.1, go: 1, from: 1, act: (e, g) => photo(e, g, acts(g)) },
  };
};
function herd(g, A, flip = 0) {
  const p = g.player.pos, ax = Math.random() < .5, s = (ax ? p.x : p.z) > 0 ? -1 : 1, yaw = ax ? s * PI / 2 : s > 0 ? 0 : PI, me = ax ? p.z : p.x, gap = 5.2, T = 1.4, sp = 17; let o = ((me % gap) + gap) % gap; const at = []; for (let k = -4; k <= 4; k++) { const v = o + k * gap; if (abs(v) < 14.5) at.push(v); }
  const lanes = at.map(v => A.path(ax ? -s * 17.6 : v, ax ? v : -s * 17.6, yaw, 35, 2.6, T + 1.3)), ms = at.map((v, i) => { const m = horse(...COATS[(i + flip) % 5]); m.rotation.order = 'YXZ'; m.rotation.y = yaw; m.scale.setScalar(1.15); return m; }); let hurt = false; g.sfx('alt_bugle', null, .7);
  const q = A.add({ bad: true, ms, lanes }); q.tick = dt => { let live = 0; if (q.t > T && !q.go) { q.go = 1; g.sfx('alt_gallop', null, 1, 1.1); g.addShake(.4); } ms.forEach((m, i) => { const t = q.t - T - (i % 3) * .16, f = -17.2 + (t < 0 ? min(1, q.t * 2) * .9 : .9 + t * sp), v = at[i]; m.position.x = ax ? s * f : v; m.position.z = ax ? v : s * f; run(m, q.t + i, t < 0 ? .35 : 1); m.visible = f < 17.4; if (m.visible) live++; const P = g.player.pos, l = (ax ? P.z : P.x) - v, w = (ax ? P.x : P.z) * s - f; if (!hurt && t > 0 && m.visible && abs(l) < 1.25 && abs(w) < 1.6 && P.y < 2.2) { hurt = true; A.hit(1, m.position.x, m.position.z); } }); return !live; };
  q.dodge = P => { const l = ax ? P.z : P.x; let B = 0, d = 99; for (const v of at) if (abs(l - v) < d) { d = abs(l - v); B = l - v; } if (d > 1.9) return q.t > T - .3 ? { x: 0, z: 0, hold: true } : null; const k = B < 0 ? -1 : 1; return ax ? { x: 0, z: k } : { x: k, z: 0 }; };
}
function hurdles(g, A, n) {
  const p = g.player.pos, ax = Math.random() < .5, s = (ax ? p.x : p.z) > 0 ? -1 : 1, T = 1.15, sp = 8, gap = 1.5, ms = Array.from({ length: n }, () => { const m = fence(); if (ax) m.rotation.y = PI / 2; return m; }), done = ms.map(() => 0), yaw = ax ? s * PI / 2 : s > 0 ? 0 : PI, lanes = [-9, 0, 9].map(v => A.path(ax ? -s * 17 : v, ax ? v : -s * 17, yaw, 34, .5, T + .6)); g.sfx('boss_rise', null, .8);
  const q = A.add({ bad: true, ms, lanes }), at = i => -17 + max(0, q.t - T - i * gap) * sp; q.tick = () => { let live = 0; ms.forEach((m, i) => { const f = at(i), on = q.t > i * gap * .6 && f < 17; m.visible = on; if (f < 17) live++; m.position.set(ax ? s * f : 0, -1 + smooth((q.t - i * gap * .6) / .4) + (f > -17 ? abs(sin(q.t * 7 + i)) * .10 : 0) - smooth((f - 16) / 1) * 1, ax ? 0 : s * f); const P = g.player.pos, w = (ax ? P.x : P.z) * s - f; if (!done[i] && f > -17 && abs(w) < .34) { if (P.y < .5) { done[i] = 1; A.hit(.85, P.x - (ax ? s : 0), P.z - (ax ? 0 : s), .8); } } if (f > -17 && !m.go) { m.go = 1; g.sfx('alt_gallop', null, .5, 1.3); } }); return !live; };
  q.dodge = P => { for (let i = 0; i < n; i++) { const w = (ax ? P.x : P.z) * s - at(i); if (at(i) > -17 && w > 0 && w / sp < .24) return { jump: true }; } return null; };
}
function shout(e, g, A) {
  const y = e.lockY ?? e.yaw, x = e.pos.x, z = e.pos.z, ms = [0, 1, 2].map(i => { const m = new THREE.Mesh(once('shout', () => new THREE.TorusGeometry(1, .07, 6, 30)), once('shoutM' + i % 2, () => new THREE.MeshBasicMaterial({ color: i % 2 ? '#c4301f' : '#fff6df', fog: false }))); m.rotation.y = y; return m; }); let hurt = false; g.sfx('alt_shout', e.pos, 1); g.addShake(.6);
  const q = A.add({ bad: true, ms }); q.tick = () => { const p = g.player.pos, dx = p.x - x, dz = p.z - z, f = dx * sin(y) + dz * cos(y), l = abs(dx * cos(y) - dz * sin(y)); ms.forEach((m, i) => { const r = 1.6 + (q.t - i * .16) * 20; m.visible = r > 1.6 && r < 17.5; const w = 1 + r * .29; m.position.set(x + sin(y) * r, 1.5 + r * .02, z + cos(y) * r); m.scale.set(w, min(2.6, w * .7), w); if (!hurt && m.visible && abs(f - r) < 1 && l < w + .15) { hurt = true; A.hit(1, x, z); g.player.vel.x += sin(y) * 14; g.player.vel.z += cos(y) * 14; } }); return q.t > 1.25; };
}
// say cheese: whoever moves when it clicks is in the picture
function photo(e, g, A) {
  const n = h2(g) > 1 ? 2 : 1, m = new THREE.Mesh(photoFrame(), new THREE.MeshBasicMaterial({ color: '#d8321f', fog: false, polygonOffset: true, polygonOffsetFactor: -6 })), T = 2.1; let w0 = 0, k = 0, tk = -1; g.sfx('alt_bugle', null, .6, 1.2);
  const q = A.add({ bad: true, ms: [m], off: () => m.material.dispose() }); q.tick = dt => { const t = q.t - w0, P = g.player, v = hypot(P.vel.x, P.vel.z), ok = v < 1.7; m.visible = t > 0; m.position.set(P.pos.x, .07, P.pos.z); m.rotation.y = P.yaw; m.scale.setScalar(1.9 - .9 * smooth(t / T)); m.material.color.set(ok ? '#2fe08a' : '#ff3a24'); const c = Math.floor(t / .7); if (c !== tk && t > 0) { tk = c; g.sfx('reel_stop', null, .7, 1 + c * .15); }
    if (t < T) return; g.sfx('alt_shutter', null, 1); g.fx.ring(a.set(P.pos.x, .15, P.pos.z), 3.4, ok ? GREEN : PAL.red, .4); g.world.pulse(1.2); if (!ok) A.hit(.9, e.pos.x, e.pos.z, .5); else g.fx.text3d(g.front(a, 4), 'Nice one', GREEN); if (++k >= n) return true; w0 = q.t + .5; tk = -1; };
  q.dodge = () => q.t - w0 > T - .75 ? { x: 0, z: 0, hold: true } : null;
}
const h2 = g => g.show?.stage || 0;

// ------------------------------------------------------------------ the race. Every hit gives your horse a kick
const track = () => prop('track', () => { const L = [[put(box(10.6, .04, 23.4)), '#8a4a26']]; for (const x of [-5.2, -1.75, 1.75, 5.2]) L.push([put(box(.16, .06, 23.4), [x, .01, 0]), '#fff6df']); for (let i = 0; i < 20; i++) for (let j = 0; j < 3; j++) L.push([put(box(.52, .06, .4), [(i - 9.5) * .52, .015, 10 + j * .4]), (i + j) % 2 ? INK : '#fff6df']); for (const s of [-1, 1]) { L.push([put(cyl(.13, .13, 4.4, 10), [s * 5.5, 2.2, 10.4]), '#c4301f']); } L.push([put(box(11.4, .8, .2), [0, 4.5, 10.4]), '#fff6df']); for (let i = 0; i < 14; i++) L.push([put(box(.8, .36, .24), [(i - 6.5) * .8, 4.5 + (i % 2 ? .19 : -.19), 10.4]), INK]); return L; });
const game = (Turns, h) => class Race extends Turns {
  constructor(g, level) {
    super(g, level); this.goal = 2; this.score = 0; this.miss = 0; this.R = this.put(new THREE.Group()); this.R.add(track());
    this.lane = this.sheet(3.3, '#2ff08f'); this.pin = new THREE.Mesh(once('racepin', () => new THREE.ConeGeometry(.42, .8, 4).rotateX(PI)), new THREE.MeshBasicMaterial({ color: '#2ff08f', fog: false })); this.R.add(this.pin); this.mine();
  }
  sheet(w, c) { const m = new THREE.Mesh(once('sheet', () => new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2)), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .35, depthWrite: false, fog: false })); m.scale.set(w, 1, 20.4); m.position.set(0, .06, 0); this.R.add(m); return m; }
  // the straight that runs towards you, clear of the boss
  place() { const g = this.g, p = g.player.pos, yaw = g.player.yaw, e = g.boss?.pos || a.set(0, 0, 0); let B = null, bs = -1e9; for (const ax of [0, 1]) for (const c of [-7.4, 0, 7.4]) for (const s of [-1, 1]) { const x = ax ? s * 9.5 : c, z = ax ? c : s * 9.5, near = hypot(p.x - x, p.z - z), u = atan2(ax ? s * 6 + p.x : p.x - c, ax ? p.z - c : s * 6 + p.z) - yaw, turn = abs(atan2(sin(u), cos(u))), side = abs((ax ? e.z : e.x) - c), k = min(0, side - 7.6) * 9 - near * .5 - turn * 7; if (k > bs) { bs = k; B = [ax, c, s]; } } const [ax, c, s] = B; this.R.position.set(ax ? 0 : c, 0, ax ? c : 0); this.R.rotation.y = this.yaw = ax ? s * PI / 2 : s > 0 ? 0 : PI; }
  mine() {
    this.place(); this.R.visible = true; for (const h of this.hs || []) { this.R.remove(h.m); if (h.p) this.drop(h.p); } this.t = 0; this.go = false; this.over = 0; const L = min(2, this.level), k = Math.random() * 3 | 0; this.T = [10.5, 9.4, 8.6][L] + min(2, this.miss) * 1.3; const o = Math.random() * 5 | 0;
    this.hs = [0, 1, 2].map(i => { const me = i === k, c = COATS[(o + i) % 5], m = me ? MINE() : horse(c[0], c[1] === '#f3b63a' ? '#f3b63a' : '#c4301f'); this.R.add(m); return { m, me, x: (i - 1) * 3.45, f: 0, v: 0, T: this.T * (1 + (i % 2 ? .10 : .02) + Math.random() * .1), w: Math.random() * 6, ph: i }; });
    this.me = this.hs[k]; this.lane.position.x = this.pin.position.x = this.me.x; const me = this.me; me.p = this.target({ m: { visible: true }, h: 2.4, r: 1.2, easy: .75, on: p => this.kick(p) }); this.text = this.say('Shoot the green horse'); this.g.sfx('alt_bugle', null, .8); this.pose();
  }
  say(t) { return `${t}. ${min(this.goal, this.score + 1)} of ${this.goal}`; }
  kick(p) { p.meter = 0; if (!this.go || this.over) return; const g = this.g, h = this.me; h.v = min(10, h.v + ((g.gun.cfg.melee || g.gun.cfg.close) ? 5 : 3.8)); g.sfx('alt_hoof', p.pos, .9, 1 + h.f * .03); g.fx.smoke(a.copy(p.pos).setY(.2), .8); }
  his() { super.his(); this.R.visible = false; }
  pose() { const cs = cos(this.yaw), sn = sin(this.yaw), O = this.R.position; for (const h of this.hs) { const z = -9.6 + h.f; h.m.position.x = h.x; h.m.position.z = z; run(h.m, this.go && !this.over ? this.t + h.ph : h.ph, this.go ? .55 + min(.6, h.v * .1) : .2); if (h.me) { this.pin.position.set(h.x, 3.7 + sin(this.t * 6) * .16, z + .6); this.pin.rotation.y = this.t * 2; if (h.p) { h.p.pos.set(O.x + h.x * cs + z * sn, .2, O.z - h.x * sn + z * cs); h.p.vel.set(sn * h.v, 0, cs * h.v); } } } }
  update(dt) {
    if (this.waiting(dt)) return; this.base(dt); const g = this.g, L = 19.4; if (!this.go) { this.pose(); if (this.t > .8) { this.go = true; this.t = 0; g.sfx('alt_gallop', null, .8); g.sfx('pair', null, .5, 1.4); } return; }
    if (this.over) { this.over -= dt; this.pose(); if (this.over > 0) return; this.over = 0; if (this.score >= this.goal) return 'win'; this.his(); return; }
    const me = this.me; me.v += (.9 - me.v) * min(1, dt * 1.7); me.f += me.v * dt; let win = me.f >= L ? me : null;
    for (const h of this.hs) if (!h.me) { const k = this.t / h.T, own = L * (k + sin(k * PI * 2 + h.w) * .035 * (1 - k)), want = max(own, min(me.f - 2.2, L * .93)), was = h.f; h.f += clamp(want - h.f, 0, 6.5 * dt); h.v = (h.f - was) / dt; if (!win && h.f >= L) win = h; }
    this.pose(); if ((this.hf = (this.hf || 0) - dt) < 0) { this.hf = .34; g.sfx('alt_hoof', me.p.pos, .35, .9); }
    if (!win) return; this.over = 1.2; me.v = 0; const ok = win === me; g.sfx('alt_shutter', null, .8); if (ok) { this.score++; this.miss = 0; this.third(); g.fx.confetti(a.copy(me.p.pos).setY(3), 50); g.fx.text3d(g.front(a, 4), 'By a nose!', GREEN); this.text = `You win it. ${this.score} of ${this.goal}`; } else { this.miss++; g.sfx('deny'); g.show?.feel('smug', 2.4); g.fx.text3d(g.front(a, 4), 'Beaten', PAL.red); g.hurtPlayer(6, a.set(0, 1, 0), .3); this.text = 'Beaten. Shoot faster'; }
  }
  want() { if (!this.quiet || !this.me?.p) return null; const q = this.me.p, p = this.g.player.pos, sx = sin(this.yaw), sz = cos(this.yaw), O = this.R.position; if (!this.g.gun.cfg.melee && !this.g.gun.cfg.close) return { aim: q, calm: true, go: { x: O.x * .7 + sx * 13, z: O.z * .7 + sz * 13 } }; const y = atan2(p.x - q.pos.x, p.z - q.pos.z); return { aim: q, calm: true, go: { x: q.pos.x + sin(y) * 2.4 + sx * 1.5, z: q.pos.z + cos(y) * 2.4 + sz * 1.5 } }; }
  clear() { this.lane.material.dispose(); this.pin.material.dispose(); super.clear(); }
};

export const lou = {
  type: 'lou', key: 'race', name: 'The races', how: 'Shoot the green horse to the post', base: 1.15, rest: [1.3, 2.1], near: ['gallop', 'hurdles', 'stampede', 'slips', 'photo'], back: [['stacker', 'dealer'], ['stacker', 'stacker']], moves, game,
  cue: { slips: 'Sidestep', stampede: 'Between the lanes', hurdles: 'Jump the hurdles', gallop: 'Dash aside', shout: 'Out of the cone', photo: 'Freeze on the click' },
  IN: ({ smooth }) => ({ T: 3.6, path: k => [.55 - k * .55, 1.3 - k * .25, .4 + k * .2, .42 + k * .08], marks: (g, e) => [[.05, () => g.sfx('boss_in_lou', e.pos)], ...[.2, .5, .8].map(t => [t, () => g.fx.smoke(a.copy(e.pos).setY(.2), 2)]), [1.25, () => { g.addShake(.8); g.fx.smoke(a.copy(e.pos).setY(.2), 3); g.fx.ring(a, 5, PAL.teal, .5); }], [2.5, () => { g.sfx('boss_smug_lou', e.pos); g.fx.confetti(a.copy(e.pos).setY(e.h), 60); }]] }),
  OUT: ({ boom }) => ({ T: 3.6, path: k => [.6 - k * .35, 1.35, .42, .48 - smooth(k * 1.5 - .5) * .2], marks: (g, e) => [[.05, () => { g.sfx('boss_out_lou', e.pos); boom(g, e); }], [.55, () => { g.sfx('alt_gallop', e.pos, 1, 1.2); g.fx.smoke(a.copy(e.pos).setY(.3), 3); }], [.8, () => g.fx.smoke(a.copy(e.pos).setY(.3), 2)], [2.45, () => { g.addShake(1.6); g.fx.ring(a.copy(e.pos).setY(.2), 6, PAL.mustard, .5); g.fx.smoke(a, 3.4); g.sfx('enemy_slam', e.pos); }], [2.9, () => { g.fx.explosion(a.copy(e.pos).setY(1), 4.5, PAL.mustard); g.fx.confetti(a.setY(3), 130); g.fx.coinFountain(a.setY(.2), 4); g.sfx('jackpot'); }]] }),
};
