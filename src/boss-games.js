// The house games. Every boss is covered by house money until you beat it at its own game; each win knocks it silly for a few seconds.
import * as THREE from 'three';
import { PAL } from './config.js';
import { bossReel } from './enemies/bosses.js';

const V = () => new THREE.Vector3(), a = V(), b = V(), TAU = Math.PI * 2, rnd = (l, h) => l + Math.random() * (h - l), pick = x => x[Math.random() * x.length | 0], clamp = (x, l, h) => Math.max(l, Math.min(h, x));
const INK = '#1d0f0c', IVORY = '#fff6df', FONT = "'Bowlby One','Arial Black',Impact,sans-serif";
const angd = (x, y) => Math.atan2(Math.sin(y - x), Math.cos(y - x));
const label = r => r === 14 ? 'A' : r === 13 ? 'K' : r === 12 ? 'Q' : r === 11 ? 'J' : String(r), worth = r => r === 14 ? 11 : Math.min(10, r);

// ------------------------------------------------------------------ painted props, made once and kept
const tex = {}, paint = (k, w, h, f) => tex[k] ||= (() => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.lineJoin = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle'; f(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
const mats = {}, basic = (k, o) => mats[k] ||= new THREE.MeshBasicMaterial({ fog: false, ...o }), lam = c => mats['l' + c] ||= new THREE.MeshLambertMaterial({ color: c });
const N = 12, W = TAU / N, colour = k => k % 2 ? 'black' : 'red'; // pocket k is centred on angle k*W, measured from +Z toward +X
const wheelTex = () => paint('wheel', 1024, 1024, (x, S) => { const c = S / 2; for (let k = 0; k < N; k++) { const m = Math.PI / 2 - k * W; x.beginPath(); x.moveTo(c + Math.cos(m - W / 2) * c * .19, c + Math.sin(m - W / 2) * c * .19); x.arc(c, c, c * .97, m - W / 2, m + W / 2); x.arc(c, c, c * .19, m + W / 2, m - W / 2, true); x.closePath(); x.fillStyle = colour(k) === 'red' ? '#b8301f' : '#2a1512'; x.fill(); x.strokeStyle = '#e2ad45'; x.lineWidth = 9; x.stroke(); x.save(); x.translate(c + Math.cos(m) * c * .8, c + Math.sin(m) * c * .8); x.rotate(m - Math.PI / 2 + Math.PI); x.fillStyle = '#f3e3bf'; x.font = `84px ${FONT}`; x.fillText(String([32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13][k]), 0, 0); x.restore(); } x.lineWidth = 20; x.strokeStyle = '#e2ad45'; for (const r of [.97, .62]) { x.lineWidth = r > .9 ? 20 : 7; x.beginPath(); x.arc(c, c, c * r, 0, TAU); x.stroke(); } });
const SU = { S: ['♠', INK], H: ['♥', '#c4301f'], C: ['♣', INK], D: ['♦', '#c4301f'] };
const cardTex = (r, s) => paint('c' + s + r, 256, 368, (x, w, h) => { x.fillStyle = IVORY; x.beginPath(); x.roundRect(0, 0, w, h, 26); x.fill(); x.lineWidth = 12; x.strokeStyle = INK; x.beginPath(); x.roundRect(6, 6, w - 12, h - 12, 22); x.stroke(); x.fillStyle = SU[s][1]; x.font = `${r === 10 ? 150 : 190}px ${FONT}`; x.fillText(label(r), w / 2, h * .36); x.font = '150px Georgia, serif'; x.fillText(SU[s][0], w / 2, h * .76); });
const backTex = () => paint('back', 256, 368, (x, w, h) => { x.fillStyle = IVORY; x.beginPath(); x.roundRect(0, 0, w, h, 26); x.fill(); x.fillStyle = '#b8301f'; x.beginPath(); x.roundRect(20, 20, w - 40, h - 40, 14); x.fill(); x.fillStyle = '#e2ad45'; x.font = `220px ${FONT}`; x.fillText('?', w / 2, h / 2 + 8); x.lineWidth = 10; x.strokeStyle = INK; x.beginPath(); x.roundRect(5, 5, w - 10, h - 10, 22); x.stroke(); });
const PIP = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] };
const dieTex = (n, hot) => paint('d' + n + hot, 256, 256, (x, S) => { x.fillStyle = hot === 2 ? '#e2ad45' : hot ? '#c4301f' : IVORY; x.fillRect(0, 0, S, S); x.lineWidth = 16; x.strokeStyle = INK; x.strokeRect(8, 8, S - 16, S - 16); x.fillStyle = hot === 1 ? IVORY : INK; for (const [i, j] of PIP[n]) { x.beginPath(); x.arc(S / 2 + i * 66, S / 2 + j * 66, n === 1 ? 38 : 27, 0, TAU); x.fill(); } });
const cardGeo = new THREE.PlaneGeometry(1.75, 2.5), discGeo = r => { const g = new THREE.CircleGeometry(r, 48); g.rotateX(-Math.PI / 2); return g; }, sphere = new THREE.SphereGeometry(1, 24, 16), cube = new THREE.BoxGeometry(1, 1, 1);
const G = {}, geo = (k, f) => G[k] ||= f();
export function dieMesh(size, hot = 1) { const m = new THREE.Mesh(cube, [3, 4, 1, 6, 2, 5].map(n => basic('die' + n + hot, { map: dieTex(n, hot) }))); m.scale.setScalar(size); return m; }
const FACE = { 1: [Math.PI / 2, 0], 2: [0, 0], 3: [0, -Math.PI / 2], 4: [0, Math.PI / 2], 5: [0, Math.PI], 6: [-Math.PI / 2, 0] }; // turns that face onto +Z

// A game has: text (what to do now), update(dt) -> 'win' | 'lose' | undefined, want() -> where a player who understands it would go or shoot.
class Table {
  constructor(g, level) { this.g = g; this.level = level; this.group = new THREE.Group(); g.scene.add(this.group); this.props = []; this.t = 0; this.text = ''; }
  put(m, x = 0, y = 0, z = 0) { m.position.set(x, y, z); this.group.add(m); return m; }
  target(o) { const p = { prop: true, type: 'prop', pos: V(), vel: V(), h: 2.4, r: 1, cfg: { head: { y: 0, r: 0 } }, spawnT: 1, dead: false, seen: true, meter: 0, cool: 0, ...o }; this.props.push(p); this.g.props.push(p); return p; }
  drop(p) { p.dead = true; for (const l of [this.props, this.g.props]) { const i = l.indexOf(p); if (i >= 0) l.splice(i, 1); } if (p.m) this.group.remove(p.m); }
  base(dt) { this.t += dt; for (const p of this.props) { p.cool -= dt; if (p.cool < -.6) p.meter = Math.max(0, p.meter - dt * 1.5); } }
  // a green column of light that says 'here'
  beacon(x, z, r = 1.3) { const m = this.put(new THREE.Mesh(geo('beacon', () => new THREE.CylinderGeometry(1, 1, 1, 28, 1, true).translate(0, .5, 0)), new THREE.MeshBasicMaterial({ map: paint('beacon', 8, 128, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(60,235,150,0)'); q.addColorStop(1, 'rgba(60,235,150,.85)'); c.fillStyle = q; c.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false })), x, .05, z); m.scale.set(r, 8, r); m.renderOrder = 5; m.visible = false; return m; }
  // turn-taking. The house gets one attack (rest), then everything stops and it is your go (quiet) until you win or lose this third
  rest() { this.quiet = false; this.struck = false; this.more = this.g.show?.final ? 1 : 0; this.wait = 0; const e = this.g.boss; if (e) e.cd = Math.min(e.cd, .7); }
  ready(dt) {
    if (this.quiet) return false; const g = this.g, e = g.boss; this.wait = (this.wait || 0) + dt; if (e && e.mode !== 'move') { this.struck = true; this.air = 0; return false; } if (this.struck && this.more > 0) { this.more--; this.struck = false; this.wait = 0; if (e) e.cd = Math.min(e.cd, .6); return false; } if (!this.struck && this.wait < 7) return false;
    if (e) e.cd = Math.max(e.cd, .5); this.air = (this.air || 0) + dt; if (this.air < .6) return false; // let the last shots fly past
    if (e) { e.rings.forEach(q => g.dropRing(q)); e.rings.length = 0; } for (const s of g.shots) if (!s.mine) s.life = Math.min(s.life, s.mortar ? s.life : 0); this.air = 0; return this.quiet = true;
  }
  // one step of the game won: it is yours for good, and it heals
  third() {
    const g = this.g, p = g.player, was = p.hp; this.won = (this.won || 0) + 1; g.heal(g.stat.maxHp * .12); g.sfx('pair', null, 1, .9 + this.won * .12); g.sfx('drink', null, .4); g.fx.sparkle(g.front(a, 1.6), '#37e08c'); if (p.hp - was >= 1) g.fx.text3d(g.front(a, 3), '+' + Math.round(p.hp - was), '#37e08c'); g.world.pulse(.8);
    if (p.hp < g.stat.maxHp * .5 && g.time - (g.heartT ?? -99) > 12) { g.heartT = g.time; const q = Math.atan2(-p.pos.x, -p.pos.z) + .5; g.drop('heart', p.pos.x + Math.sin(q) * 2.6, p.pos.z + Math.cos(q) * 2.6); }
    return this.won;
  }
  clear() { for (const p of [...this.props]) this.drop(p); this.g.scene.remove(this.group); }
  // one step of the game won: a little health back
}

// Turn about: you get a quiet spell to win one step, then he attacks (The House twice, later on), then it is your turn again.
class Turns extends Table {
  constructor(g, level) { super(g, level); this.quiet = true; }
  off(m) { const c = this.g.camera.position; return Math.hypot(c.x - m.position.x, c.z - m.position.z) > m.scale.x + .3; } // standing inside a light would tint the whole screen
  his() { const g = this.g, e = g.boss; this.quiet = false; this.left = g.show?.final ? 2 : 1; this.on = false; this.ht = 0; if (e) { e.mode = 'move'; e.st = 0; e.s.data.attack = null; e.cd = .6; if (e.type === 'house') e.tp = 0; } for (const p of this.props) { p.m.visible = false; const i = g.props.indexOf(p); if (i >= 0) g.props.splice(i, 1); } }
  waiting(dt) {
    if (this.quiet) return false; const g = this.g, e = g.boss; if (!e) return true; this.ht += dt; this.text = this.left > 0 ? 'Dodge!' : 'Your turn next';
    if (e.mode !== 'move') this.on = true; else if (this.on) { this.on = false; this.left--; e.cd = this.left > 0 ? .35 : 9; }
    if ((this.left > 0 || g.shots.some(s => s.mortar)) && this.ht < 14) return true;
    this.quiet = true; for (const s of g.shots) if (!s.mine) s.life = 0; for (const q of e.rings) g.dropRing(q); e.rings.length = 0; for (const p of this.props) { p.m.visible = true; p.meter = 0; g.props.push(p); } g.sfx('pair', null, .5, 1.3); this.mine?.(); return false;
  }
}

// ------------------------------------------------------------------ roulette: be in the pocket where the ball stops
class Wheel extends Table {
  constructor(g, level) {
    super(g, level); this.disc = this.put(new THREE.Mesh(geo('wheel', () => discGeo(15.4)), basic('wheel', { map: wheelTex(), transparent: true, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false })), 0, .035, 0); this.disc.renderOrder = 1;
    this.hot = this.put(new THREE.Mesh(geo('wedge', () => { const q = new THREE.CircleGeometry(15, 10, -W / 2, W); q.rotateX(-Math.PI / 2); q.rotateY(-Math.PI / 2); return q; }), new THREE.MeshBasicMaterial({ fog: false, color: '#2ff08f', transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })), 0, .06, 0); this.hot.visible = false; this.hot.renderOrder = 2;
    this.ball = this.put(new THREE.Mesh(sphere, basic('ball', { color: IVORY })), 0, .8, 0); this.ball.scale.setScalar(.75);
    this.pin = this.beacon(0, 0, 1.5); this.ball.visible = false; this.quiet = false; this.struck = true; this.won = 0; this.miss = 0; this.text = 'Get ready';
  }
  // a short spin. The pocket is a few steps away and glows from the start
  spin() {
    const L = Math.min(3, this.level), p = this.g.player.pos, far = 2 + (Math.random() * (L ? 4 : 3) | 0); this.t = 0; this.T = [5, 4.6, 4.3, 4][L] + Math.min(2, this.miss) * .6; this.k = ((this.pocket(p) + (Math.random() < .5 ? far : -far)) % N + N) % N; this.dir = Math.random() < .5 ? 1 : -1; this.turn = this.dir * TAU * 2.2; this.ball.visible = this.hot.visible = this.pin.visible = true; this.hot.rotation.y = this.k * W; this.pin.position.set(Math.sin(this.k * W) * 6.5, .05, Math.cos(this.k * W) * 6.5); this.g.sfx('wheel_win', null, .5, 1.1);
  }
  pocket(p) { return ((Math.round(Math.atan2(p.x, p.z) / W) % N) + N) % N; }
  update(dt) {
    this.base(dt); if (!this.quiet) { if (this.ready(dt)) this.spin(); else { this.text = `Dodge! ${this.won} of 3`; return; } }
    const g = this.g, q = Math.min(1, this.t / this.T), an = this.k * W - this.turn * Math.pow(1 - q, 2.6), R = 12.4 - q * q * 4.2; this.ball.position.set(Math.sin(an) * R, .8 + Math.abs(Math.sin(this.t * 9)) * (1 - q) * .7, Math.cos(an) * R); this.ball.rotation.x += dt * 8;
    const pk = this.pocket(this.ball.position); if (pk !== this.last) { this.last = pk; g.sfx('wheel_tick', this.ball.position, .6); }
    const left = this.T - this.t, near = left < 1.5, p = g.player.pos, d = Math.abs(angd(Math.atan2(p.x, p.z), this.k * W)), r = Math.hypot(p.x, p.z), on = r < 17 && r > .8 && d < W * .62;
    this.hot.material.opacity = .8 + .15 * Math.sin(this.t * (near ? 16 : 5)); this.pin.material.opacity = .75 + .25 * Math.sin(this.t * 6); this.text = on ? `Stay here. ${this.won + 1} of 3` : `Get to the glow. ${this.won + 1} of 3`;
    if (left > 0) return; g.sfx('reel_stop', null, 1, .7); this.hot.visible = this.pin.visible = this.ball.visible = false;
    if (on) { this.miss = 0; g.fx.ring(a.copy(p).setY(p.y + .1), 3, '#37e08c', .5); if (this.third() >= 3) return 'win'; g.fx.text3d(g.front(a, 4), `${this.won} of 3`, PAL.mustard); }
    else { this.miss++; g.sfx('deny'); g.fx.text3d(g.front(a, 4), 'Missed', PAL.red); if (p.y < 3) g.hurtPlayer(5, a.copy(this.ball.position), .3); }
    this.rest();
  }
  want() { return this.quiet ? { go: { x: Math.sin(this.k * W) * 5, z: Math.cos(this.k * W) * 5 } } : null; }
}

// ------------------------------------------------------------------ slots: step on the plates to stop his reels on three alike
const DX = 5.4, DZ = -14.6, EARLY = .15, LATE = .35;
class Slots extends Table {
  constructor(g, level) {
    super(g, level); this.beat = [1.25, 1.1, .95, .85][Math.min(3, level)]; this.limit = 9; this.quiet = false; this.struck = true; this.won = 0; const { geo: rg, map } = bossReel(); this.syms = [0, 1, 2].map(i => (i * 2 + level) % 6); this.sym = null; this.need = null;
    const housing = geo('drumbox', () => new THREE.BoxGeometry(4.5, 5, 1.2));
    this.reels = [-1, 0, 1].map((k, i) => { const m = this.put(new THREE.Mesh(rg, basic('drum', { map })), k * DX, 3.5, DZ); m.scale.set(6, 3.4, 3.4); this.put(new THREE.Mesh(housing, lam('#a82a1c')), k * DX, 3.5, DZ - .9); for (const s of [-1, 1]) this.put(new THREE.Mesh(geo('bar', () => new THREE.BoxGeometry(4.3, .22, .3)), basic('gold', { color: PAL.mustard })), k * DX, 3.5 + s * .95, DZ + 1.95);
      const pl = this.put(new THREE.Mesh(geo('plate', () => new THREE.CylinderGeometry(1.55, 1.7, .16, 32)), new THREE.MeshBasicMaterial({ color: PAL.mustard, fog: false })), k * DX, .08, -8.6); return { m, pl, x: k * DX, i, pos: Math.random() * 6 | 0, view: 0, on: true, armed: true, wait: 0, tick: i * .2, up: this.beacon(k * DX, -8.6, 1.5) }; });
    for (const r of this.reels) r.up.scale.y = 2.4; // low enough to read the reels over it
    this.text = 'Step on a plate to stop its reel';
  }
  // your go: the free reels are nudged so the symbol you need is about to come round
  deal() { this.t = 0; let n = 1; for (const r of this.reels) if (r.on) { r.tick = 0; r.armed = false; r.lit = 0; if (this.need !== null) { r.pos = (this.need - 1 - n % 3 + 6) % 6; n++; } } this.g.sfx('wheel_win', null, .5, 1.1); }
  hush() { for (const r of this.reels) { r.up.visible = false; r.lit = 0; r.pl.material.color.set(r.on ? '#7a5a34' : IVORY); } }
  // green means go: it lights with the right symbol, and a step a moment early or late still counts
  update(dt) {
    this.base(dt); if (!this.quiet) { if (this.ready(dt)) this.deal(); else { this.hush(); this.text = `Dodge! ${this.won} of 3`; } }
    const g = this.g, p = g.player.pos, mine = this.quiet; let hit = 0;
    for (const r of this.reels) {
      const over = Math.hypot(p.x - r.x, p.z + 8.6) < 1.65 && p.y < .9;
      if (r.wait > 0) { r.wait -= dt; if (r.wait <= 0) { r.on = true; r.bad = false; } } else if (r.on) { r.tick += dt; if (r.tick >= this.beat) { r.tick -= this.beat; r.pos = (r.pos + 1) % 6; if (Math.hypot(p.x - r.x, p.z + 8.6) < 7) g.sfx('wheel_tick', null, .35, .8 + r.i * .15); } }
      if (!over && r.on) r.armed = true;
      r.stood = over ? (r.stood || 0) + dt : 0; const fits = this.need === null || r.pos === this.need || (r.tick < LATE && (r.pos + 5) % 6 === this.need) || (r.tick > this.beat - EARLY && (r.pos + 1) % 6 === this.need); // running across a plate is no miss, standing on it is
      if (mine && !hit && over && r.on && r.armed && (fits || r.stood > .3)) { r.armed = false; r.on = false; g.sfx('reel_stop', null, 1, .7 + r.i * .15); g.addShake(.4);
        if (this.need !== null) { if (r.tick < LATE && (r.pos + 5) % 6 === this.need) r.pos = this.need; else if (r.tick > this.beat - EARLY && (r.pos + 1) % 6 === this.need) r.pos = this.need; }
        if (this.need === null) this.need = r.pos; else if (r.pos !== this.need) { r.wait = 1.1; r.bad = true; g.sfx('deny'); g.fx.text3d(a.set(r.x, 2.4, -8.6), 'Miss', PAL.red); hit = -1; } if (!hit) hit = 1; }
      const d = ((r.pos - r.view) % 6 + 6) % 6; r.view = d > 4 ? r.pos : (r.view + Math.min(d, dt * 9)) % 6; r.m.rotation.x = r.view * TAU / 6;
      if (!mine) continue; const good = r.on && r.armed && (this.need === null || r.pos === this.need); r.lit = good ? (r.lit || 0) + dt : 0; r.up.visible = good; r.up.material.opacity = this.need === null ? .45 : 1; r.pl.material.color.set(r.bad ? PAL.red : !r.on ? IVORY : good && this.need !== null ? '#37e08c' : PAL.mustard); r.pl.position.y = over ? .03 : .08;
    }
    if (!mine) return; this.text = `${this.need !== null ? 'Step on green' : 'Step on a plate'}. ${Math.min(3, this.won + 1)} of 3`;
    if (hit > 0) { if (this.third() >= 3) return 'win'; g.fx.text3d(g.front(a, 4), `${this.won} of 3`, PAL.mustard); this.rest(); }
    else if (hit < 0) { g.hurtPlayer(6, a.set(p.x, 1, DZ), .3); this.rest(); } else if (this.t > this.limit) this.rest();
  }
  want() { if (!this.quiet) return null; const r = this.reels.find(r => r.lit > .3) || this.reels.find(r => r.on); return { go: r ? { x: r.x, z: r.lit > .3 ? -8.6 : -6.2 } : { x: 0, z: -4 } }; }
}

// ------------------------------------------------------------------ twenty-one: shoot the cards you want
class Cards extends Turns {
  constructor(g, level) { super(g, level); this.goal = [17, 17, 18, 19][Math.min(3, level)]; this.total = 4 + (Math.random() * 4 | 0); this.turn = 0; for (let i = 0; i < 6; i++) this.deal(i); this.say(); }
  mine() { this.turn = 0; this.say(); }
  say() { this.text = `${this.total}. Shoot up to ${this.goal + '-21'}`; }
  deal(slot) {
    const room = 21 - this.total, others = this.props.filter(p => p.slot !== slot).map(p => p.rank); let r = 2 + (Math.random() * 13 | 0);
    if (!others.some(x => worth(x) <= room && worth(x) + this.total >= this.goal) && room <= 21 && this.goal - this.total <= 11) { const lo = Math.max(1, this.goal - this.total), hi = Math.min(11, room), w = lo + (Math.random() * (hi - lo + 1) | 0); r = w === 1 ? 14 : w === 11 ? 14 : w === 10 ? 10 + (Math.random() * 4 | 0) : w; }
    const s = pick(['S', 'H', 'C', 'D']), m = this.put(new THREE.Mesh(cardGeo, basic('k' + s + r, { map: cardTex(r, s), transparent: true, side: THREE.DoubleSide }))); m.renderOrder = 3; const rim = new THREE.Mesh(geo('rim', () => new THREE.PlaneGeometry(2.15, 2.9).translate(0, 0, -.03)), new THREE.MeshBasicMaterial({ color: '#37e08c', side: THREE.DoubleSide, fog: false })); m.add(rim); this.target({ m, rim, slot, rank: r, h: 2.6, r: .95, grow: 0, on: p => this.take(p) });
  }
  value(r) { return r === 14 ? (this.total + 11 > 21 ? 1 : 11) : worth(r); }
  take(p) { const g = this.g, v = this.value(p.rank); this.total += v; g.sfx('card_pick', null, 1, 1 + this.total * .02); g.fx.text3d(a.copy(p.pos).setY(p.pos.y + 2.9), '+' + v, this.total > 21 ? PAL.red : PAL.mustard); g.fx.sparkle(a.setY(p.pos.y + 1.3), PAL.mustard); const s = p.slot, bust = this.total > 21; this.drop(p); if (bust) { g.fx.text3d(g.front(a, 4), `Bust on ${this.total}`, PAL.red); g.sfx('deny'); this.total = 4 + (Math.random() * 4 | 0); for (const c of [...this.props]) this.drop(c); for (let i = 0; i < 6; i++) this.deal(i); } else { this.third(); if (this.total >= this.goal) { this.done = 'win'; this.say(); return; } this.deal(s); } this.say(); this.his(); }
  update(dt) {
    if (this.waiting(dt)) return; this.base(dt); this.turn += dt; const g = this.g, sp = .16 + this.level * .05, p = g.player.pos;
    for (const c of this.props) { c.grow = Math.min(1, c.grow + dt * 4); const q = c.slot / 6 * TAU + this.t * sp * (this.level % 2 ? -1 : 1), R = 9.4 + Math.sin(this.t * .7 + c.slot * 2) * 1.4; c.pos.set(Math.sin(q) * R, 1.35 + Math.sin(this.t * 1.6 + c.slot) * .35 + (c.slot % 2) * 1.0, Math.cos(q) * R); c.vel.set(Math.cos(q) * R * sp, 0, -Math.sin(q) * R * sp); const k = c.grow * (1 + c.meter * .22); c.m.position.set(c.pos.x, c.pos.y + 1.3, c.pos.z); c.m.rotation.set(0, Math.atan2(p.x - c.pos.x, p.z - c.pos.z), Math.sin(this.t * 2 + c.slot) * .07); c.m.scale.set(k, k, k); const v = this.total + this.value(c.rank); c.rim.material.color.set(v > 21 ? '#d8321f' : v >= this.goal ? '#37e08c' : '#f3b63a'); }
    if (this.done) return this.done; if (this.turn > 10) this.his();
  }
  want() { if (!this.quiet) return null; const o = this.props.filter(p => this.value(p.rank) + this.total <= 21).sort((x, y) => this.value(y.rank) - this.value(x.rank)); return { aim: o[0] || this.props[0], calm: true }; }
}

// ------------------------------------------------------------------ higher or lower: high ground or low ground
class HiLo extends Turns {
  constructor(g, level) {
    super(g, level); this.goal = 2; this.score = 0; this.time = [6.5, 5.8, 5.4, 5][Math.min(3, level)]; this.card = this.put(new THREE.Mesh(cardGeo, basic('kS7', { map: cardTex(7, 'S'), transparent: true, side: THREE.DoubleSide })), -1.9, 7, 0); this.next = this.put(new THREE.Mesh(cardGeo, basic('kback', { map: backTex(), transparent: true, side: THREE.DoubleSide })), 1.9, 7, 0);
    this.up = [-1, 1].flatMap(x => [-1, 1].map(z => { const m = this.put(new THREE.Mesh(geo('arrow', () => { const s = new THREE.Shape([[-.35, 0], [.35, 0], [.35, .9], [.85, .9], [0, 1.9], [-.85, .9], [-.35, .9]].map(q => new THREE.Vector2(...q))); return new THREE.ExtrudeGeometry(s, { depth: .22, bevelEnabled: false }); }), basic('arrow', { color: '#2fbf7a' })), x * 15.1, 3.4, z * 15.1); return m; })); this.fresh();
  }
  fresh() { let r; do r = pick([2, 3, 4, 5, 11, 12, 13, 14]); while (r === this.rank); this.draw(r); } // always a card worth betting on
  draw(r) { this.rank = r; this.tip = r < 8 ? 1 : r > 8 ? -1 : 0; this.s = pick(['S', 'H', 'C', 'D']); this.card.material = basic('k' + this.s + r, { map: cardTex(r, this.s), transparent: true, side: THREE.DoubleSide }); this.next.material = basic('kback', {}); this.t = 0; this.shown = false; this.say(); }
  say() { this.text = `${this.tip > 0 ? 'Likely higher: climb' : this.tip < 0 ? 'Likely lower: get down' : 'Climb or get down'}. ${this.score} of ${this.goal}`; }
  mine() { this.fresh(); }
  high() { return this.g.player.pos.y > .95; }
  update(dt) {
    if (this.waiting(dt)) { this.low.visible = false; this.next.visible = this.card.visible = false; for (const m of this.cols) m.visible = false; return; } this.next.visible = this.card.visible = true;
    this.base(dt); const g = this.g, cam = g.camera.position, y = Math.atan2(cam.x, cam.z), left = this.time - this.t, cs = Math.cos(y), sn = Math.sin(y), big = 1.7; for (const [m, s] of [[this.card, -1], [this.next, 1]]) { m.position.set(cs * 1.75 * s, 6.6 + Math.sin(this.t * 2 + s) * .1, -sn * 1.75 * s); m.rotation.set(0, y, s * .05); m.scale.setScalar(big); } this.up.forEach((m, i) => { m.rotation.y = y; m.position.y = 3.2 + Math.abs(Math.sin(this.t * 4)) * .5; m.visible = !this.shown && this.tip >= 0; }); this.cols ||= [-1, 1].flatMap(x => [-1, 1].map(z => this.beacon(x * 15.1, z * 15.1, 1.5))); for (const m of this.cols) m.visible = !this.shown && this.tip > 0 && this.off(m); this.low ||= this.beacon(0, 0, 3.2); this.low.visible = !this.shown && this.tip <= 0; { const z = 7; this.low.position.set(0, .05, z); if (!this.off(this.low)) this.low.visible = false; }
    if (!this.shown) { const n = Math.ceil(left); if (left < 3 && n !== this.n) { this.n = n; g.sfx('ui_tap', null, .7, .9 + (3 - n) * .15); } if (left > 0) return;
      const r = 2 + (Math.random() * 13 | 0), up = this.high(), ok = r === this.rank || (r > this.rank) === up; this.shown = true; this.hold = 1.3; this.r2 = r; const s = pick(['S', 'H', 'C', 'D']); this.next.material = basic('k' + s + r, { map: cardTex(r, s), transparent: true, side: THREE.DoubleSide }); g.sfx('card_flip'); if (ok) { this.score++; this.third(); } g.sfx(ok ? 'pair' : 'deny'); g.fx.text3d(g.front(a, 4), ok ? 'Right!' : 'Wrong!', ok ? '#2fbf7a' : PAL.red); this.text = ok ? `${label(r)}. Right! ${this.score} of ${this.goal}` : `${label(r)}. Wrong. Still ${this.score} of ${this.goal}`; return; }
    this.hold -= dt; if (this.hold > 0) return; if (this.score >= this.goal) return 'win'; this.his();
  }
  want() { if (!this.quiet) return null; const up = this.rank < 8, p = this.g.player.pos; if (!up) return { go: { x: 6, z: 6 } }; const cx = Math.sign(p.x) || 1, cz = Math.sign(p.z) || 1; return { go: { x: cx * 15.1, z: cz * 15.1 }, climb: true }; }
}

// ------------------------------------------------------------------ all in: stand on the number he rolls
class Pads extends Turns {
  constructor(g, level) {
    super(g, level); this.goal = 2; this.score = 0; this.time = Math.max(3, 4 - level * .25); this.pin = this.beacon(0, 0, 1.9); this.pads = [1, 2, 3, 4, 5, 6].map(n => { const q = (n - 1) / 6 * TAU + Math.PI / 6, x = Math.sin(q) * 9.6, z = Math.cos(q) * 9.6, m = this.put(new THREE.Mesh(geo('pad', () => { const p = new THREE.PlaneGeometry(4.4, 4.4); p.rotateX(-Math.PI / 2); return p; }), basic('die' + n + 0, { map: dieTex(n, 0) })), x, .07, z); m.rotation.y = q + Math.PI; return { n, m, x, z }; });
    this.die = this.put(dieMesh(2.3), 0, 6.4, 0); this.roll();
  }
  mine() { this.roll(); }
  roll() { let n; do n = 1 + (Math.random() * 6 | 0); while (n === this.n); this.n = n; this.t = 0; this.set = false; if (this.pin) this.pin.visible = false; this.text = 'He is rolling'; for (const p of this.pads) p.m.material = basic('die' + p.n + 0, {}); this.g.sfx('dice_roll'); }
  update(dt) {
    if (this.waiting(dt)) { this.pin.visible = this.die.visible = false; return; } this.die.visible = true;
    this.base(dt); const g = this.g, cam = g.camera.position, d = this.die, y = Math.atan2(cam.x, cam.z); d.position.y = 6.6 + Math.sin(this.t * 3) * .15;
    if (this.t < .9) { d.rotation.x += dt * 14; d.rotation.y += dt * 11; return; }
    d.rotation.set(0, 0, 0); q1.setFromEuler(e1.set(FACE[this.n][0], FACE[this.n][1], 0, 'XYZ')); q2.setFromAxisAngle(b.set(0, 1, 0), y); d.quaternion.copy(q2).multiply(q1);
    if (!this.set) { this.set = true; g.sfx('reel_stop', null, 1, .6); this.text = `Get to the light. ${this.score} of ${this.goal}`; for (const p of this.pads) if (p.n !== this.n) g.fx.telegraph(p.x, p.z, 3.2, this.time); for (let i = 0; i < 5; i++) { const q = rnd(0, TAU), r = rnd(1, 5); g.fx.telegraph(Math.sin(q) * r, Math.cos(q) * r, 2.6, this.time); } }
    const w = this.pads[this.n - 1]; this.pin.position.set(w.x, .05, w.z); this.pin.visible = this.off(this.pin); w.m.material = basic('die' + w.n + 2, { map: dieTex(w.n, (this.t * 6 | 0) % 2 ? 2 : 2) }); if (this.t < .9 + this.time) return;
    if (!this.boom) { this.boom = .8; const p = g.player.pos, ok = Math.abs(p.x - w.x) < 2.7 && Math.abs(p.z - w.z) < 2.7; for (const o of this.pads) if (o !== w) g.fx.explosion(a.set(o.x, .4, o.z), 3.4, o.n % 2 ? PAL.red : PAL.orange); for (let i = 0; i < 5; i++) { const q = i / 5 * TAU; g.fx.explosion(a.set(Math.sin(q) * 3.4, .4, Math.cos(q) * 3.4), 2.8, PAL.red); } g.sfx('explode', null, .9, .8); g.addShake(1.2); if (ok) { this.score++; this.third(); g.sfx('pair'); g.fx.text3d(a.set(w.x, 3, w.z), 'Safe!', '#2fbf7a'); } else g.hurtPlayer((g.boss?.dmg || 24) * 1.1, a.set(0, 1, 0), 1); return; }
    this.boom -= dt; if (this.boom > 0) return; this.boom = 0; this.pin.visible = false; if (this.score >= this.goal) return 'win'; this.his();
  }
  want() { if (!this.quiet) return null; if (!this.set) return { go: { x: 1, z: 1 } }; const w = this.pads[this.n - 1]; return { go: { x: w.x, z: w.z } }; }
}
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e1 = new THREE.Euler();

const GAMES = { wheel: Wheel, slots: Slots, cards: Cards, hilo: HiLo, pads: Pads };
export const GAME_NAME = { wheel: 'Roulette', slots: 'Slots', cards: 'Twenty-one', hilo: 'Higher or lower', pads: 'All in' };
export const GAME_HOW = { wheel: 'Dodge, then stand in the glow. Three times', slots: 'Dodge, then stop a reel. Three alike', cards: 'Shoot cards. Do not go over 21', hilo: 'Climb for higher, stay low for lower', pads: 'Stand on the number he rolls' };
const shield = () => { const m = new THREE.Mesh(geo('shield', () => new THREE.TorusGeometry(1, .05, 8, 48).rotateX(Math.PI / 2)), basic('shield', { map: paint('shield', 256, 16, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#e2ad45' : '#c4301f'; x.fillRect(i * w / 8, 0, w / 8, h); } }) })); return m; };

// ------------------------------------------------------------------ the show: patter -> game -> open season -> patter
export class BossShow {
  constructor(g, e, def) {
    this.g = g; this.e = e; this.def = def; this.level = 0; this.wins = 0; this.losses = 0; this.state = 'patter'; this.t = 3; this.game = null; this.final = def.type === 'house'; this.order = def.game.slice(); if (this.final) for (let i = 3; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[this.order[i], this.order[j]] = [this.order[j], this.order[i]]; }
    if (['queen', 'piggy', 'house'].includes(def.type)) g.queue = g.queue.filter(t => t !== 'bouncer' && t !== 'joker').slice(0, 4); // the late bosses are busy enough on their own
    e.guard = true; e.open = 0; e.floor = e.maxHp * .02; this.rings = [0].map(() => { const m = shield(); g.scene.add(m); return m; }); this.text = '';
  }
  get allIn() { return this.final && this.wins >= 4; }
  next() { return this.allIn ? 'pads' : this.order[(this.final ? this.wins : 0) % this.order.length]; }
  begin() {
    const g = this.g, k = this.next(), lv = this.final ? (k === 'pads' ? this.wins - 4 : 2) : this.wins + (this.def.type === 'pitboss' || this.def.type === 'onearm' ? 0 : this.def.type === 'queen' ? 1 : 1); this.kind = k; this.game = new GAMES[k](g, Math.max(0, lv - (this.streak || 0))); this.state = 'game';
    if (this.kind !== this.told) { this.told = k; g.ui.toast(`${GAME_NAME[k]}: ${GAME_HOW[k]}`, 'gold'); } g.sfx('wheel_win', null, .7, .8);
  }
  end(result) {
    const g = this.g, e = this.e; this.game.clear(); this.game = null; if (result === 'win') {
      this.wins++; this.streak = 0; g.heal(g.stat.maxHp * (this.final ? .1 : .2)); this.state = 'open'; this.t = (this.final ? 9 : 8) + (g.kit.has('crowbar') ? 3 : 0); e.guard = false; e.open = this.t; e.floor = Math.max(0, e.hp - e.maxHp * (this.allIn ? .2 : this.def.cap + .03)); if (this.final && !this.allInDone) e.floor = Math.max(e.floor, e.maxHp * .22); if (e.floor < e.maxHp * .03) e.floor = 0;
      e.rings.forEach(q => g.dropRing(q)); e.rings.length = 0; for (const s of g.shots) if (!s.mine) s.life = 0; e.mode = 'move'; e.st = 0; e.s.data.attack = null; e.s.data.spin = false; e.model.setReels?.(null); g.sfx('jackpot'); g.slow(.3, .6); g.world.pulse(2); g.fx.confetti(a.copy(e.pos).setY(e.h * .7), 90); g.fx.coinFountain(a.setY(.3), 2); g.dumpChips(a.setY(e.h * .7), 14, 4 + g.wave); g.addHeat(2); g.ui.toast(`You win. Shoot!`, 'gold');
      { const d = Math.min(e.maxHp * (this.allIn ? .18 : this.final ? .14 : .13), Math.max(0, e.hp - Math.max(1, e.floor))); e.hp -= d; g.fx.damageNumber(a.setY(e.h + .4), Math.round(d), 'crit'); }
    } else { this.losses++; this.streak = Math.min(2, (this.streak || 0) + 1); this.state = 'patter'; this.t = 4; g.sfx('lose', null, .6); g.ui.toast('House wins. Here comes the next one', 'bad'); e.cd = Math.min(e.cd, .4); }
  }
  shut() { const g = this.g, e = this.e; e.guard = true; e.open = 0; this.state = 'patter'; this.t = this.final ? 2.2 : 3; g.sfx('boss_roar', e.pos); g.fx.ring(a.copy(e.pos).setY(.2), 5, PAL.red, .5); for (const p of [g.player]) { const d = Math.hypot(p.pos.x - e.pos.x, p.pos.z - e.pos.z) || 1; if (d < 6) { p.vel.x += (p.pos.x - e.pos.x) / d * 12; p.vel.z += (p.pos.z - e.pos.z) / d * 12; } }
    if (this.allIn && !this.allInDone) { this.allInDone = true; e.big = true; g.world.setMood('jackpot'); g.after(.7, () => { if (g.boss === e) g.world.setMood('boss'); }); g.audio.setMusic('allin'); g.addShake(2); g.fx.explosion(a.copy(e.pos).setY(2), 7, PAL.mustard); this.t = 3.4; } }
  update(dt) {
    const g = this.g, e = this.e; if (e.dead) return this.clear(); if (this.gone) return; if (e.spawnT <= 1) { this.pose(dt); return; }
    if (this.state === 'patter') { this.text = this.allIn ? 'All in!' : this.wins || this.losses ? 'Shielded' : `Beat it at ${this.final ? 'its games' : GAME_NAME[this.next()].toLowerCase()}`; if ((this.t -= dt) <= 0 && !g.player.dead && (e.mode === 'move' || this.t < -8) && !g.shots.some(s => s.mortar)) this.begin(); } // he finishes his attack first
    else if (this.state === 'game') { const r = this.game.update(dt); if (e.dead || this.gone) return; this.text = this.game.text; if (r && !g.player.dead) this.end(r); }
    else { this.t -= dt; e.open = this.t; this.text = `Hit it! ${Math.max(0, Math.ceil(this.t))}`; if ((this.spark = (this.spark || 0) - dt) <= 0) { this.spark = .25; const q = g.time * 5; g.fx.sparkle(a.set(e.pos.x + Math.sin(q) * e.r, e.pos.y + e.h + .3, e.pos.z + Math.cos(q) * e.r), PAL.mustard); } if (this.t <= 0 || (e.floor > 0 && e.hp <= e.floor + 1)) this.shut(); }
    this.pose(dt);
  }
  pose(dt) { const e = this.e, T = this.g.time; this.rings.forEach((m, i) => { const k = (e.r + .75) * (e.big ? 1.35 : 1), C = this.g.camera.position; m.visible = e.guard && !e.dead && Math.hypot(C.x - e.pos.x, C.z - e.pos.z) > k + 1.5; m.position.set(e.pos.x, e.pos.y + e.h * (i ? .62 : .28) + Math.sin(T * 3 + i * 2) * .12, e.pos.z); m.rotation.set(Math.sin(T * 1.3 + i * 3) * .07, T * (i ? -2.4 : 2), Math.cos(T * 1.1 + i) * .07); m.scale.set(k, k, k); }); }
  want() { return this.game?.want(); }
  clear() { if (this.gone) return; this.gone = true; this.game?.clear(); this.game = null; for (const m of this.rings) this.g.scene.remove(m); }
}
