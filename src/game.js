// LOADED: the run itself. Player, reels, shooting, waves, pot.
import * as THREE from 'three';
import { PAL, SYMBOLS, SYMBOL_IDS, STRIP, WEAPONS, WEAPON_IDS, ENEMIES, MAPS, MODS, LAST_WAVE, bossAt, mapAt, planRun, castRun } from './config.js';
import { hasMap } from './world.js';
import { Walk } from './levels.js';
import { softness, farewell, gloat, startleOn, treatFor } from './foes.js';
import { evalHand, dealChoices } from './cards.js';
import * as BAL from './balance.js';
import { Space } from './physics.js';
import { scalePitch, REEL_PITCH } from './audio.js';
import { initBrain, think } from './ai.js';
import { BossShow } from './boss-games.js';
import { enterScene, exitScene } from './boss-scenes.js';
import { CharmKit } from './charm-kit.js';
import { Items } from './items/engine.js';
import { rollItems } from './items/index.js';
import { Rooms } from './rooms/index.js';
import { CHARMS, rollCharms, prizeFor } from './charms.js';
import { tiersAt, stakes, worth } from './rooms/plan.js';
import { createEnemyModel } from './enemies-art.js';
import { SWING, swing, swordAt } from './weapons/guns.js';
import { viewPose, createWeaponModel, createPickup, createProjectile, getChipInstanced } from './weapons-art.js';

import { makeHero, weaponsOf } from './heroes/index.js';
import { modsFor, charmOpen, startOn, boosts, stakePay, settle, award, freshRun, reward, heroRank } from './progress.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const v1 = V(), v2 = V(), v3 = V(), v4 = V(), UP = V(0, 1, 0), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), col = new THREE.Color();
const rnd = (l, h) => l + Math.random() * (h - l), clamp = (v, l, h) => Math.max(l, Math.min(h, v)), pick = a => a[Math.random() * a.length | 0];
const N = STRIP.length, wrap = p => ((p % N) + N) % N;
const PAY = .3; // chips are worth this much of their face value, so there is always something left to buy
const CHIP_CAP = 260, CHIP_COL = [[1, PAL.cream], [5, PAL.red], [10, PAL.teal], [25, PAL.mustard], [100, PAL.pink]].map(([v, c]) => [v, new THREE.Color(c)]);

const DASH = { t: .21, top: 25.5, end: 10, slide: .34 }; // seconds, m/s in, m/s out, seconds of slide after
const AIM = { off: 0, normal: 1, strong: 1.6 }, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
const MULTI = ['', '', '', 'Triple', 'Four up', 'Five up', 'Clean sweep'];
const SPR = () => ({ x: new Float64Array(6), v: new Float64Array(6), t: new Float64Array(6), ax: 0, az: 0, ps: 0, pf: 0, quiet: 0 });

export class Game {
  constructor({ scene, camera, vmRoot, fx, audio, ui, input, save, persist, setWorld }) {
    Object.assign(this, { scene, camera, vmRoot, fx, audio, ui, input, save, persist, setWorld });
    this.S = save.settings; this.time = 0; this.running = false; this.state = 'idle';
    this.enemies = []; this.pool = {}; this.shots = []; this.shotPool = {}; this.chips = []; this.pickups = []; this.mortars = []; this.props = []; this.show = null; this.models = {};
    this.chipMesh = getChipInstanced(CHIP_CAP); this.chipMesh.frustumCulled = false; this.chipMesh.count = 0; scene.add(this.chipMesh);
    this.chipFree = Array.from({ length: CHIP_CAP }, () => ({ p: V(), v: V(), val: 1, t: 0, spin: 0, home: false, c: null }));
    this.shadow = new Float32Array(96 * 4);
    this.hud = { effects: { burn: 0, shock: 0, ricochet: 0, blast: 0, crit: 0 }, weapon: { id: 'snake', name: '' }, reels: [0, 1, 2].map(() => ({ pos: 0, stopped: true, symbol: 'cherry' })), hand: { name: '', mult: 1 }, cards: [] };
    this.ringPool = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .035, 6, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: PAL.mustard, fog: false })); m.visible = false; m.frustumCulled = false; scene.add(m); return m; });
    // every field from the start: adding them later turned this into a slow object
    this.player = { pos: V(), vel: V(), grounded: true, wall: false, hp: 100, yaw: 0, pitch: 0, dashes: 1, dashT: 0, dashCd: 0, inv: 0, coyote: 0, jumpBuf: 0, eye: 1.65, bob: 0, land: 0, stepT: 0, sway: V(), dead: false, dashBuf: 0, bx: null, bz: 0, dx: 0, dz: 0, slideT: 0, slideArm: 0, rise: 0, ey: undefined, walk: 0, lean: 0, dip: 0, deadT: 0, crouch: 0, climb: 0, climbed: false }; this.walk = new Walk(this); startleOn(this); { const f = fx.explosion; fx.explosion = (p, R, c) => { f(p, R, c); this.world?.live?.blast(this, p, R); }; } this.kit = new CharmKit(this); this.items = new Items(this); this.hero = makeHero(this, 'lucky'); this.hud.charms = this.kit.owned; this.rooms = new Rooms(this);
  }
  // ----------------------------------------------------------------- run
  start() {
    const c = this.save.comps, S = this.save;
    this.clearAll(); this.rooms.reset(); const HR = S.heroes[S.hero]; if (this.hero.def.id !== S.hero) this.hero = makeHero(this, S.hero); this.hud.hero = null; this.hud.heroTag = ''; this.kit.reset(); this.timers = null; this.edge = 0; this.beat = false;
    this.stake = Math.min(HR.stake | 0, (HR.beaten ?? -1) + 1); this.tr = freshRun(S.hero, this.stake); this.boost = boosts(S, S.hero); this.edge = this.stake > 4 ? 2 : 0; this.freeDeal = startOn(S, 'reroll') ? 1 : 0;
    this.wave = 0; this.pot = 80 * (c.purse || 0); this.ride = 1; this.hand = []; this.mod = null; this.heat = 1; this.heatP = 0; this.heatT = 0; this.bestHeat = 1;
    this.stats = { kills: 0, headshots: 0, jackpots: 0, time: 0 }; this.timescale = 1; this.slowT = 0; this.shake = 0; this.hitstop = 0; this.focusT = this.zoom = this.multiT = this.perfT = this.perfBig = this.scareW = 0; this.player.dashBuf = 0;
    this.buffs = { dmg: 0, speed: 0, freeze: 0, loaded: 0, loadedMax: 1 }; this.mercy = true; this.rerolls = 0;
    this.compMul = { hp: 100 + 10 * (c.room || 0), heal: 1 + .15 * (c.chef || 0), speed: 1 + .03 * (c.valet || 0), chips: 1 + .06 * (c.tip || 0), dmg: 1 + .04 * (c.edge || 0), luck: (c.luck || 0), dash: 1 + .08 * (c.shoes || 0), hurt: 1 - .03 * (c.skin || 0), boss: 1 + .05 * (c.secrets || 0) };
    if (startOn(S, 'opener')) this.hand = [dealChoices([])[0]];
    this.recalc(); const p = this.player; Object.assign(p, { hp: this.stat.maxHp, yaw: 0, pitch: 0, dashes: 1, dashT: 0, dashCd: 0, inv: 0, coyote: 0, jumpBuf: 0, eye: 1.65, bob: 0, land: 0, stepT: 0, sway: V(), dead: false });
    if (startOn(S, 'trinket')) this.kit.add(rollCharms([], 1, 1, Math.random, id => CHARMS[id].tier === 1 && charmOpen(S, S.hero, id))[0]);
    this.hero.start(); this.recalc(); this.player.hp = this.stat.maxHp; this.slots = [this.newGun(HR.weapon)]; this.cur = 0; this.hero.arm(); this.plan = planRun(!S.runs, hasMap); castRun(S); this.mapIdx = -1; this.loadMap(mapAt(1, this.plan)); this.mountGun();
    this.tut = S.tutorial ? 99 : 0; this.tutT = 0; this.lastHurt = 0; this.chipPitch = 0; this.chipT = 0; this.recoil = 0; this.kickP = 0; this.fovK = 0; this.magnet = 0;
    this.running = true; this.over = false; this.nextWave(); if (startOn(S, 'warm')) { this.heat = this.bestHeat = 4; this.heatT = 9; }
    this.ui.showHud(); this.input.setActive(true); this.beginReload(true); this.onRun?.();
  }
  clearAll() {
    this.dropOut();
    if (this.lanes) for (const L of this.lanes) L.m.visible = false;
    this.cine?.end(); this.show?.clear(); this.show = null; this.props.length = 0; this.boss = null;
    for (const e of this.enemies) this.freeEnemy(e); this.enemies.length = 0;
    for (const s of this.shots) this.freeShot(s); this.shots.length = 0;
    this.chipFree.push(...this.chips); this.chips.length = 0; for (const p of this.pickups) this.scene.remove(p.obj); this.pickups.length = 0; this.mortars.length = 0; for (const r of this.ringPool) r.visible = false;
    this.rooms.clear(); this.fx.clear(); this.kit.clear(); this.hero.clear(); this.queue = [];
  }
  loadMap(i) {
    if (i === this.mapIdx) return; this.mapIdx = i; this.clearAll();
    const w = this.world = this.setWorld(MAPS[i % MAPS.length].id); this.space = w.nav || new Space(w); w.nav = null; const s = w.playerSpawn, p = this.player;
    p.pos.set(s.x, 0, s.z); p.vel.set(0, 0, 0); p.yaw = s.yaw || 0; p.pitch = 0; p.grounded = true;
    for (const m of w.machines) { m.cd = 0; m.uses = 0; m.setReels(null); m.setLit(true); }
    this.walk.load(); this.rooms.load();
  }
  mapFor(w) { return w > LAST_WAVE ? null : MAPS[mapAt(w, this.plan) % MAPS.length].id; }
  recalc() {
    const h = this.hand, st = { dmg: 1, maxHp: this.compMul.hp, rate: 1, speed: this.compMul.speed, chips: this.compMul.chips, luck: this.compMul.luck, has: new Set(h.map(c => c.id)) };
    const own = this.hero.def.deck; for (const c of h) if (!c.face) { if (own) { own.num[c.suit].fx(st, c.rank); continue; } if (c.suit === 'S') st.dmg += (6 + c.rank * 2) / 100; if (c.suit === 'H') st.maxHp += c.rank * 4; if (c.suit === 'C') { st.rate += (3 + c.rank * 2) / 100; st.speed += c.rank / 100; } if (c.suit === 'D') { st.chips += (10 + c.rank * 5) / 100; st.luck += c.rank * .12; } }
    st.hand = evalHand(h); st.dashMax = 2 + (!own && st.has.has('C12') ? 1 : 0); this.stat = st; const B = this.boost; st.dmg += B.dmg; st.maxHp += B.hp; st.speed += B.speed; st.rate += B.rate; st.chips += B.chips; if (this.modIs('espresso')) { st.rate *= 1.35; st.speed *= 1.35; } this.hero.recalc(st); this.items.recalc(st); this.rooms.recalc(st); this.hud.cards = h; this.hud.hand = st.hand;
  }
  has(id) { return !this.hero.def.deck && this.stat.has.has(id); } // Lucky's cards. Other heroes read their own deck with hero.card(id)
  /** true once this character's rank has reached the unlocks entry with that id */
  heroUnlock(id) { const d = this.hero.def, u = (d.unlocks || []).find(q => q.id === id); return !!u && heroRank(this.save, d.id) >= u.rank; }
  tune() { const d = this.boss?.type || bossAt(this.wave)?.type; this.audio.setMusic(d ? 'boss' : 'fight', d || MAPS[this.mapIdx % MAPS.length].id); }
  // ----------------------------------------------------------------- waves
  nextWave() {
    const w = ++this.wave, def = bossAt(w), boss = !!def; const map = mapAt(w, this.plan), fresh = map !== this.mapIdx % MAPS.length || this.mapIdx < 0;
    if (fresh) { this.loadMap(map); this.changedMap = true; } if (!boss) this.walk.begin(w, fresh);
    this.mercy = true; this.boss = null; this.state = 'intro'; this.introT = w === 1 ? 2.2 : boss ? 2.4 : 3.6; this.mod = null; this.queue = []; this.waveKills = 0;
    this.maxAlive = Math.min(this.lowEnd ? 13 : 99, BAL.crowd(w)) + (this.stake > 5 ? 3 : 0); Object.assign(this.tr, { wave: w, waveHurt: 0, jackNow: 0 }); this.recalc(); this.spawnT = 0;
    const ev = this.rooms.begin(w); if (ev) this.pendingMod = ev; else if (w > 1 && !boss) { const M = modsFor(this.save, this.hero.def.id), i = Math.random() * M.length | 0; this.pendingMod = M[i]; this.ui.wheel({ mods: M, index: i, wave: w }).then(() => { if (this.running && this.wave === w && !this.mod) this.applyMod(M[i]); }); } else this.pendingMod = null;
    this.show?.clear(); this.show = null; this.onAhead?.(this.mapFor(w + 1));
    this.ui.announce(boss ? ENEMIES[def.type].name : 'Wave ' + w, boss ? MAPS[map].name : w === 1 ? this.hero.def.tagline : MAPS[map].name, boss ? 'bad' : 'info');
    this.sfx(boss ? 'boss_intro' : 'wave_start'); this.tune(); this.world.setMood(boss ? 'boss' : 'fight');
    // build the guest list
    let budget = boss ? BAL.helpers(w) : BAL.budget(w); const cnt = {}; const types = Object.keys(ENEMIES).filter(k => ENEMIES[k].from <= w && ENEMIES[k].cost && !(w === 5 && k === 'dicer') && !(boss && ENEMIES[k].late));
    const cap = { dealer: 3 + w / 3, eye: 2 + w / 5, bouncer: 1 + w / 6, joker: 1 + w / 5, dicer: 3 + w / 2, waiter: 1 + w / 12, roly: 1 + w / 7, shark: 1 + w / 9, balloon: 1 + w / 14, wheelie: 1 + w / 16, mimic: 1 + w / 14, magician: 1, twin: w > 20 ? 2 : 1 }; let guard = 300;
    if (types.length > 1) { for (const nw of types.filter(k => ENEMIES[k].from === w)) { cnt[nw] = 1; this.queue.push(nw); if (w < 6) this.queue.push(nw); budget -= ENEMIES[nw].cost; } }
    while (budget > 0 && guard--) { const t = Math.random() < .4 ? 'stacker' : pick(types); if (ENEMIES[t].cost > budget + 1 || (cnt[t] || 0) >= (cap[t] || 99)) continue; cnt[t] = (cnt[t] || 0) + 1; this.queue.push(t); budget -= ENEMIES[t].cost; }
    for (let i = this.queue.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[this.queue[i], this.queue[j]] = [this.queue[j], this.queue[i]]; }
    if (!boss && w > 3) for (let i = 0, n = 1 + (w / 7 | 0), S = SQUADS.filter(s => s.every(t => ENEMIES[t].from <= w)); i < n; i++) this.squad(pick(S));
    if (!boss && (w === 3 || (w > 1 && Math.random() < .38))) this.queue.splice(this.queue.length / 2 | 0, 0, w === 3 ? 'bandit' : treatFor(w));
    if (boss) this.queue.unshift(def.type);
  }
  // a group that arrives together. Takes the place of loners in the queue, so a round costs the same
  squad(s) {
    const q = this.queue; let cost = s.reduce((a, t) => a + ENEMIES[t].cost, 0); for (let i = q.length - 1; i >= 0 && cost > 0; i--) if (!q[i].endsWith('+')) { cost -= ENEMIES[q[i]].cost; q.splice(i, 1); }
    let at = Math.random() * (q.length + 1) | 0; while (at < q.length && at > 0 && q[at - 1].endsWith('+')) at++; q.splice(at, 0, ...s.map((t, i) => i < s.length - 1 ? t + '+' : t));
  }
  applyMod(m) {
    this.mod = m; this.recalc(); this.hud.mod = m;
    if (m.id === 'blackout') this.world.setMood('blackout'); if (m.id === 'gold') this.queue.unshift('bandit', 'bandit', 'bandit');
  }
  modIs(id) { return this.mod?.id === id; }
  get gravity() { return this.modIs('moon') ? 9 : 21; }
  spawnPoint(far = 9) {
    const p = this.player.pos; let best = null, bs = -1e9;
    for (const s of this.world.spawnPoints) { const d = Math.hypot(s.x - p.x, s.z - p.z); let sc = Math.random() * 14 + (d < far ? -40 + d : Math.min(d, 20) * .3); for (const e of this.enemies) if (Math.hypot(e.pos.x - s.x, e.pos.z - s.z) < 1.6) sc -= 12; sc += this.walk.score(s, d); if (sc > bs) { bs = sc; best = s; } } return best;
  }
  // VIPs, from round 4: a crown means tough, a bolt means fast. Both pay triple
  vip(e) {
    const fast = Math.random() < .4, k = fast ? 1.05 : 1.18; e.vip = fast ? 'fast' : 'tough'; e.maxHp = e.hp *= fast ? 1.25 : 2.1; e.k = k; e.h *= k; e.r *= k; e.model.root.scale.setScalar(k); this.tint(e);
    e.hat = this.kit.prop(fast ? 'bolt' : 'crown'); e.model.root.add(e.hat); e.hat.position.set(0, e.cfg.height + .3 + (this.modIs('heads') ? .75 : 0), 0); e.hat.scale.setScalar(1.75);
  }
  tint(e) { const c = e.model.material.color; if (e.vip === 'fast') c.setRGB(1.25, .66, 1.05); else if (e.vip) c.setRGB(.55, 1.12, 1.1); else c.setRGB(1, 1, 1); }
  spawn(type, at, plain) {
    const cfg = ENEMIES[type], s = at || (cfg.boss && this.world.bossSpawn) || this.spawnPoint(8), w = this.wave, model = this.pool[type]?.pop() || createEnemyModel(type);
    model.reset(); const hpK = (cfg.boss ? BAL.boss : BAL.tough(w)) * (this.stake > 0 ? 1.15 : 1);
    const e = { id: this.eid = (this.eid || 0) + 1, type, cfg, model, pos: V(s.x, cfg.flying ? 6 : 0, s.z), vel: V(), aim: V(), grounded: true, wall: false, yaw: Math.atan2(this.player.pos.x - s.x, this.player.pos.z - s.z), hp: cfg.hp * hpK, maxHp: cfg.hp * hpK, r: cfg.radius, h: cfg.height, hurt: 0, d: Math.hypot(s.x - this.player.pos.x, s.z - this.player.pos.z), dy: 0, spawnT: 0, burn: 0, burnT: 0, burnTick: 0, shock: 0, rings: [], k: 1, hover: cfg.flying || 0, dead: false, deadT: 0, dmgAcc: 0, dmgT: 0, dmgKind: 'normal',
      s: { t: Math.random() * 9, speed: 0, mode: 'idle', p: 0, hp: 1, hurt: 0, spawn: 0, burn: 0, shock: 0, air: false, data: {} } };
    e.pos.y = cfg.flying ? 5 : this.space.groundAt(s.x, s.z, .3, .5); initBrain(e, this); e.life = 22; model.head.scale.setScalar(1);
    this.scene.add(model.root); model.root.scale.setScalar(1); this.enemies.push(e); this.sync(e, 0);
    if (!cfg.boss && cfg.cost && !plain && w > 3 && Math.random() < (this.modIs('vip') ? .5 : Math.min(.12, .03 + w * .009) * (this.stake > 3 ? 2 : 1) * (this.boss ? .4 : 1))) this.vip(e);
    this.rooms.spawned(e); this.items.emit('spawn', { e }); this.sfx('enemy_spawn', e.pos, .6); this.fx.ring(v1.copy(e.pos).setY(e.pos.y + .1), cfg.boss ? 4 : 1.4, cfg.boss ? PAL.red : PAL.orange, .5);
    if (cfg.boss) { this.boss = e; this.tune(); this.show?.clear(); this.show = new BossShow(this, e, bossAt(w) || { type, game: ['wheel'], cap: .3 }); enterScene(this, e); } if (TREAT[type] && !this.modIs('gold') && !(type === 'duck' && at)) { this.ui.toast(TREAT[type], 'gold'); if (type !== 'bandit') this.sfx('foe_treat', e.pos, .6); } const met = this.save.met ||= {}; if (MEET[type] && !met[type]) { met[type] = 1; this.after(.6, () => this.ui.toast(MEET[type], 'info')); } return e;
  }
  summon(list) { for (const t of list) this.spawn(t); }
  freeEnemy(e) { if (e.stc) this.items.untint(e); if (e.hat) { this.kit.free(e.vip === 'fast' ? 'bolt' : 'crown', e.hat); e.hat = null; } if (e.vip) { e.vip = null; this.tint(e); e.model.root.scale.setScalar(1); } if (e.gold !== undefined) this.kit.ungild(e); this.scene.remove(e.model.root); (this.pool[e.type] ||= []).push(e.model); for (const q of e.rings) this.dropRing(q); e.rings.length = 0; }
  drawRing(q) { if (!q.mesh) q.mesh = this.ringPool.find(r => !r.visible); if (q.mesh) { q.mesh.visible = true; q.mesh.position.set(q.x, .22, q.z); q.mesh.scale.set(q.r, 5, q.r); } }
  dropRing(q) { if (q.mesh) { q.mesh.visible = false; q.mesh = null; } }
  teleport(e) {
    const p = this.player.pos; for (let i = 0; i < 12; i++) { const q = Math.random() * 6.283, r = rnd(5, 10), x = p.x + Math.cos(q) * r, z = p.z + Math.sin(q) * r, b = this.world.bounds; if (x < b.minX + 1 || x > b.maxX - 1 || z < b.minZ + 1 || z > b.maxZ - 1) continue; const k = this.space.idx(x, z); if (this.space.hgt[k] > .1 || this.space.dist[k] > 1e8 || !this.walk.fair(x, z)) continue;
      this.fx.smoke(v1.copy(e.pos).setY(e.pos.y + 1), 1.2); e.pos.set(x, 0, z); e.vel.set(0, 0, 0); this.fx.smoke(v1.set(x, 1, z), 1.2); this.fx.sparkle(v1, PAL.pink); return true; } return false;
  }
  escape(e, quiet) { if (!quiet) { this.sfx('bandit_escape', e.pos); this.ui.toast(e.type === 'duck' ? 'The ducks are gone' : e.type === 'bandit' ? 'The bandit got away' : e.cfg.name + ' got away', 'bad'); } this.fx.smoke(v1.copy(e.pos).setY(1), 1.5); e.dead = true; e.deadT = 9; }
  // ----------------------------------------------------------------- guns and reels
  newGun(id) { return { id, cfg: WEAPONS[id], ammo: 0, max: 1, eff: { burn: 0, shock: 0, ricochet: 0, blast: 0, crit: 0 }, magDmg: 1, first: false, last: false }; }
  get gun() { return this.slots[this.cur]; }
  mountGun() {
    const id = this.gun.id, key = id + '|' + this.save.skin; if (this.vm) { this.dropOut(); if (this.running && this.models[key] !== this.vm) this.vmOut = this.vm; else this.vmRoot.remove(this.vm.root); }
    this.vm = this.models[key] ||= createWeaponModel(id, this.save.skin); this.vmRoot.add(this.vm.root); this.swapT = 1; this.placeVM();
    this.reels ||= [0, 1, 2].map(i => ({ pos: i * 4, from: 0, to: 0, t: 1, stopped: true, symbol: 'cherry', at: 0 })); if (this.gun.syms) this.reels.forEach((r, i) => { r.pos = r.to = STRIP.indexOf(this.gun.syms[i]); r.symbol = this.gun.syms[i]; r.stopped = true; r.t = 1; });
    this.reels.forEach((r, i) => { this.vm.setReel(i, r.pos); this.vm.setReelGlow(i, this.gun.syms ? this.glowFor(i) : null); });
    this.hud.weapon = { id, name: this.gun.cfg.name }; this.hero.mount(this.gun); this.onMount?.();
  }
  glowFor(i) { const g = this.gun, s = g.syms?.[i]; return s && g.tier !== 'none' && (s === g.best || s === 'seven') ? SYMBOLS[s].color : null; }
  placeVM() { const o = this._vp ||= new THREE.Group(); viewPose(this.gun.id, this.camera.aspect, o); (this.vmBase ||= V()).copy(o.position); (this.vmRot ||= V()).set(o.rotation.x, o.rotation.y, o.rotation.z); }
  beginReload(first) {
    const g = this.gun; if (this.reloading || this.buffs.loaded > 0) return; if (g.cfg.melee) { g.ammo = g.max = g.cfg.mag; g.first = true; return; } if (this.hero.beginReload(first)) return; /* a sword has nothing to reload: this only counts up to the heavy swing */ this.reloading = true; this.rlT = 0; this.rlSpeed = (this.has('C11') ? 1.65 : 1) * (this.stat.reel || 1); this.spinV = 10 * (this.has('D11') ? .6 : 1); this.perfects = 0; this.tickT = 0; g.syms = null;
    this.reels.forEach((r, i) => { r.stopped = false; r.t = 1; r.pos = wrap(r.pos) + Math.random(); r.at = (.62 + i * .36) / this.rlSpeed; r.auto = true; this.vm.setReelGlow(i, null); });
    if (this.has('D14')) this.land(0, 'seven', false); if (!first) this.sfx('dry', null, .3);
  }
  roll() { // honest: every cell of the strip has the same weight, sevens get extra from luck and the Hot slots table
    const w7 = 1 * (this.modIs('hot') ? 3 : 1) * (1 + .22 * this.stat.luck); let t = Math.random() * (N - 1 + w7); for (const s of STRIP) { t -= s === 'seven' ? w7 : 1; if (t <= 0) return s; } return 'cherry';
  }
  land(i, sym, skill) {
    if ((this.tut === 2 || this.tut === 3) && this.reloading) { if (i === 0) this.gift = 0; else if (this.gift && !this.save.tutorial) { sym = this.gift; skill = false; } } // beginner's luck: the very first spin you make yourself is a match
    const r = this.reels[i]; let to; if (skill) { to = Math.round(r.pos + .15); sym = STRIP[wrap(to)]; } else { to = Math.ceil(r.pos + .4); while (STRIP[wrap(to)] !== sym) to++; if (to - r.pos > 4) r.pos = to - 2.2; }
    r.from = r.pos; r.to = to; r.t = 0; r.dur = skill ? .11 : .2; r.stopped = true; r.symbol = sym; r.skill = skill; if (i === 0) this.gift = sym;
    this.sfx('reel_stop', null, 1, REEL_PITCH[i]); if (this.state === 'fight') this.kit.onReel(sym); if (skill) this.perfects++; this.kickP += .01;
  }
  tapReload() {
    if (this.hero.tap()) return; if (this.buffs.loaded > 0 || this.gun.cfg.melee) return; if (!this.reloading) { if (this.gun.ammo < this.gun.max || this.gun.tier === 'none') this.beginReload(); return; }
    const i = this.reels.findIndex(r => !r.stopped); if (i >= 0 && this.rlT > .12) this.land(i, null, true);
  }
  updReload(dt) {
    let done = true; if (this.reloading) this.rlT += dt;
    for (let i = 0; i < 3; i++) { const r = this.reels[i];
      if (!r.stopped) { r.pos += this.spinV * dt; if (this.reloading && this.rlT >= r.at && (i === 0 || this.reels[i - 1].stopped)) this.land(i, this.roll(), false); done = false; }
      else if (r.t < 1) { r.t = Math.min(1, r.t + dt / (r.dur || .2)); const k = r.t - 1, e = 1 + 2.7 * k * k * k + 1.7 * k * k; r.pos = r.from + (r.to - r.from) * e; if (r.t >= 1) r.pos = r.to = wrap(r.to); else done = false; }
      this.vm.setReel(i, r.pos); const h = this.hud.reels[i]; h.pos = wrap(r.pos); h.stopped = r.stopped; h.symbol = r.symbol; }
    if (this.reloading) { this.tickT -= dt; if (this.tickT < 0 && !done) { this.tickT = .1; this.sfx('reel_spin', null, .5); } if (done) this.finishReload(); }
  }
  finishReload() {
    this.reloading = false; this.hero.fix(this.reels); const g = this.gun, sy = this.reels.map(r => r.symbol), n = {}; let sev = 0; for (const s of sy) s === 'seven' ? sev++ : n[s] = (n[s] || 0) + 1;
    const e = g.eff; e.burn = e.shock = e.ricochet = e.blast = e.crit = 0; let best = Object.keys(n).sort((a, b) => n[b] - n[a])[0], tier = 'none';
    if (sev === 3) { tier = 'mega'; best = 'seven'; } else { n[best] += sev; if (n[best] === 3) tier = 'jackpot'; else if (n[best] === 2) tier = 'pair'; }
    const marked = tier === 'pair' && this.kit.has('marked'); if (marked) { tier = 'jackpot'; n[best] = 3; }
    const key = { cherry: 'burn', bell: 'shock', clover: 'ricochet', bar: 'blast', gem: 'crit' }; for (const s in n) if (key[s]) e[key[s]] = n[s];
    g.syms = sy; g.best = best; g.tier = tier; g.magDmg = tier === 'jackpot' ? 1.3 : tier === 'pair' ? this.stat.pair || 1 : 1;
    g.max = Math.round(g.cfg.mag * (this.has('C13') ? 1.5 : 1) * (this.stat.mag || 1) * (tier === 'jackpot' ? 2 : tier === 'pair' ? 1.25 : 1)); g.ammo = g.max; g.first = true;
    this.reels.forEach((r, i) => this.vm.setReelGlow(i, this.glowFor(i))); this.sfx('mag_ready'); if (this.state === 'fight') { this.kit.onSpin(); this.hero.spun(sy, tier); this.items.load(); if (tier !== 'none') this.items.trick(tier === 'pair' ? 1 : tier === 'mega' ? 3 : 2); if (tier === 'none' || tier === 'pair') this.items.flop(tier === 'pair'); }
    if (this.perfects === 3 && tier === 'none') this.addHeat(.3);
    if (tier === 'pair') { this.sfx('pair'); this.ui.jackpot({ tier, symbol: best, title: 'Pair', sub: SYMBOLS[best].effect + ' ×2' }); this.addHeat(.25); }
    if (marked) { this.sfx('pair'); this.ui.jackpot({ tier: 'pair', symbol: best, title: 'Marked', sub: SYMBOLS[best].effect + ' ×3, double mag' }); this.addHeat(.5); }
    else if (tier === 'jackpot') { this.jackpot(); this.stats.jackpots++; this.save.totals.jackpots++; this.sfx('jackpot'); this.ui.jackpot({ tier, symbol: best, title: 'Jackpot', sub: `${SYMBOLS[best].effect} ×3, double mag` }); this.dumpChips(v1.copy(this.player.pos).setY(this.player.pos.y + 2.4), 12, 2 + this.wave * .5); this.fx.confetti(this.front(v2, 3), 60); this.world.pulse(1); this.slow(.45, .35); this.addHeat(1.5); this.buzz(40); }
    if (tier === 'mega') { this.jackpot(); this.stats.jackpots++; this.save.totals.jackpots++; this.goLoaded(12); this.dumpChips(v1.copy(this.player.pos).setY(this.player.pos.y + 2.6), 30, 5 + this.wave); }
  }
  jackpot() { const t = this.tr; t.jackpots++; t.jackBest = Math.max(t.jackBest, ++t.jackNow); }
  goLoaded(sec) {
    this.tr.loaded++; sec += this.stat.party || 0; if (this.kit.has('overtime')) sec *= 1.6;
    this.buffs.loaded = this.buffs.loadedMax = sec; this.gun.ammo = this.gun.max = Math.max(this.gun.max, this.gun.cfg.mag); this.reloading = false; this.audio.setLoaded(true); this.sfx('mega'); this.ui.jackpot({ tier: 'mega', symbol: 'seven', title: 'Loaded', sub: 'Every effect, no reloads' });
    this.fx.confetti(this.front(v2, 3), 120); this.fx.coinFountain(this.front(v2, 6).setY(this.player.pos.y), 2.5); this.world.pulse(2); this.world.setMood('jackpot'); this.slow(.3, .55); this.addHeat(3); this.buzz(120); this.reels.forEach((r, i) => { r.stopped = true; r.t = 1; r.pos = r.to = STRIP.indexOf('seven'); r.symbol = 'seven'; this.vm.setReelGlow(i, PAL.mustard); });
  }
  front(o, d) { return o.set(-Math.sin(this.player.yaw) * d, 1.6, -Math.cos(this.player.yaw) * d).add(this.player.pos); }
  buzz(ms) { if (this.S.vibrate === false) return; try { const st = this.input.st; if (st.device === 'touch') navigator.vibrate?.(ms); else if (st.pad) for (const p of navigator.getGamepads()) p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms * 2, strongMagnitude: .5, weakMagnitude: .7 }).catch?.(() => {}); } catch {} }
  slow(k, t) { this.slowK = k; this.slowT = Math.max(this.slowT, t); }
  swap() { if (this.slots.length < 2) return; this.reloading = false; this.reels.forEach(r => { r.stopped = true; r.t = 1; }); this.cur ^= 1; this.mountGun(); this.sfx('mag_ready', null, .6, 1.2); if (this.gun.ammo <= 0) this.beginReload(true); }
  giveGun(id) {
    const g = this.newGun(id); this.reloading = false; if (this.slots.length < 2) { this.slots.push(g); this.cur = 1; } else this.slots[this.cur] = g; this.mountGun(); this.beginReload(true); this.ui.toast(WEAPONS[id].name + ' in hand', 'good');
  }
  eff(k) { return this.buffs.loaded > 0 ? Math.max(2, this.gun.eff[k]) : this.gun.eff[k]; }
  fire() {
    const g = this.gun, c = g.cfg, p = this.player, L = this.buffs.loaded > 0;
    this.fireCd = 60 / (c.rpm * this.stat.rate * (L ? 1.35 : 1) * (this.has('C10') && this.time < (this.stepUp || 0) ? 1.4 : 1)); if (!L) g.ammo--; g.last = !L && g.ammo === 0;
    this.recoil = 1; if (!c.melee) { const k = c.kick * (L ? 1.15 : 1); this.vmPunch(rnd(-.12, .12) * k, .30 * k, .75 * k, 1.5 * k, rnd(-.5, .5) * k, rnd(-1.1, 1.1) * k); } this.kickP += c.kick * .016; this.kickY = (this.kickY || 0) + rnd(-1, 1) * c.kick * .006; this.addShake(c.kick * .12); this.spread = Math.min(1, (this.spread || 0) + c.kick * .25);
    this.sfx('shot_' + g.id, null, 1, rnd(.96, 1.05) * (L ? 1.08 : 1)); if (!L && c.mag > 6 && g.ammo < 5) this.sfx('dry', null, .35, 1 + (5 - g.ammo) * .08);
    this.kit.toss(); this.items.fire(c, g); this.rooms.shot(c); this.lastSw = g.last && this.kit.has('lastcall'); this.volley(c, g); if (g.last && !c.melee && this.kit.has('lastcall')) this.kit.lastCall(); if (this.has('C14') && Math.random() < .25) this.echoT = c.melee ? .34 / this.stat.rate : .07; g.first = false; if (g.ammo <= 0 && !L) { if (c.melee) this.beginReload(true); else this.autoRl = .12; }
  }
  volley(c, g) {
    const p = this.player, cam = this.camera; cam.getWorldPosition(v3); const o = this._o ||= V(), d = this._d ||= V(), r = this._r ||= V(), u = this._u ||= V(); o.copy(v3); d.set(0, 0, -1).applyQuaternion(cam.quaternion); this.assistDir(o, d);
    r.crossVectors(d, UP).normalize(); u.crossVectors(r, d); this.procs = c.pellets > 1 ? 3 : 2; const mz = this._mz ||= V(); this.muzzleWorld(mz);
    const col = this.effColor(); if (!c.melee && !c.silent) this.fx.muzzle(mz, d, col, c.kick > 1.3 ? 1.35 : .8 + c.kick * .2);
    this.volleyId = (this.volleyId || 0) + 1; if (this.hero.volley(c, g, o, d, mz)) return; if (c.melee) return this.slashes(c, g);
    if (c.projectile === 'pin' || c.projectile === 'shoe') { const f = c.projectile === 'pin' ? 'pinball' : 'shoe'; this[f](mz, d); for (const s of this.items.fan()) this[f](mz, v2.copy(d).addScaledVector(r, s * .2).normalize(), .6); return; }
    if (c.projectile) { this.throwDie(mz, d); for (const s of this.items.fan()) this.throwDie(mz, v2.copy(d).addScaledVector(r, s * .16).normalize(), .6); return; }
    const sp = c.spread * (1 + (this.spread || 0) * .7) * (Math.hypot(p.vel.x, p.vel.z) > 3 ? 1.15 : 1); let any = 0;
    for (let i = 0; i < c.pellets; i++) { const q = Math.random() * 6.283, k = Math.sqrt(Math.random()) * sp; const dd = this._dd ||= V(); dd.copy(d).addScaledVector(r, Math.cos(q) * k).addScaledVector(u, Math.sin(q) * k).normalize(); this.trace(o, dd, mz, c, g, i, col); }
    { const F = this.items.fan(); for (const s of F) { this.procs++; for (let i = 0; i < Math.ceil(c.pellets * (F.length > 3 ? .35 : .6)); i++) { const dd = this._dd ||= V(); dd.copy(d).addScaledVector(r, s * .075 + rnd(-1, 1) * sp).addScaledVector(u, rnd(-1, 1) * sp).normalize(); this.trace(o, dd, mz, this.side(c), g, i, col); } } }
  }
  side(c) { return c.side ||= { ...c, dmg: c.dmg * .6 }; } // the two extra shots of Triple vision
  muzzleWorld(o) { // viewmodel space to world space through the camera
    this.vm.muzzle.getWorldPosition(o); o.multiplyScalar(1.15); return o.applyQuaternion(this.camera.quaternion).add(this.camera.position);
  }
  effColor() { if (this.buffs.loaded > 0) return PAL.mustard; const g = this.gun; return this.items.color(g.tier && g.tier !== 'none' ? SYMBOLS[g.best]?.color || PAL.cream : PAL.cream); }
  // Where the physical drums sit on screen, so tapping the reels can be the reload button.
  reelRect(cam, W, H) {
    const d = this.vm?.root.getObjectByName('reels'); if (!d) return null; const r = this.vm.root, b = this.vmBase; r.position.copy(b); r.rotation.set(this.vmRot.x, this.vmRot.y, this.vmRot.z); const q0 = this.vm.rig; if (q0) { q0.position.set(0, 0, 0); q0.rotation.set(0, 0, 0); q0.scale.setScalar(1); } /* a spin or kick half way must not move the buttons */ r.updateMatrixWorld(true); cam.updateMatrixWorld();
    d.geometry.boundingBox || d.geometry.computeBoundingBox(); const q = d.geometry.boundingBox; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < 8; i++) { v1.set(i & 1 ? q.max.x : q.min.x, i & 2 ? q.max.y : q.min.y, i & 4 ? q.max.z : q.min.z).applyMatrix4(d.matrixWorld).project(cam); const x = (v1.x * .5 + .5) * W, y = (.5 - v1.y * .5) * H; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  // Nearest enemy along a ray. Returns {e,t,head}
  castEnemy(o, d, max, skip, grow = 0) {
    const out = this._ce ||= { e: null, t: 0, head: false }; out.e = null; out.t = max; const big = this.modIs('heads') ? 2 : 1;
    for (const e of this.enemies) { if (e.dead || e.spawnT < .25 || (skip && skip.includes(e))) continue; const hc = e.cfg.head, f = e.k || 1;
      let hx = e.pos.x, hy = e.pos.y + hc.y * f - (e.type === 'stacker' ? .26 * (1 - e.hp / e.maxHp) : 0) + (big - 1) * hc.r * .7, hz = e.pos.z, hr = hc.r * f * big + grow; const ox = o.x - hx, oy = o.y - hy, oz = o.z - hz, b = ox * d.x + oy * d.y + oz * d.z, c = ox * ox + oy * oy + oz * oz - hr * hr, q = b * b - c;
      let th = 1e9; if (q > 0) { th = -b - Math.sqrt(q); if (th < 0) th = 1e9; }
      const r = e.r + grow, px = o.x - e.pos.x, pz = o.z - e.pos.z, A = d.x * d.x + d.z * d.z, B = px * d.x + pz * d.z, C = px * px + pz * pz - r * r, Q = B * B - A * C; let tb = 1e9;
      if (Q > 0 && A > 1e-6) { const s = Math.sqrt(Q), t0 = (-B - s) / A, t1 = (-B + s) / A; if (t1 > 0) { const y0 = o.y + d.y * Math.max(0, t0) - e.pos.y, y1 = o.y + d.y * t1 - e.pos.y, top = e.h + grow; if (y0 >= -grow && y0 <= top) tb = Math.max(0, t0); else if (y0 > top && y1 < top) tb = (e.pos.y + top - o.y) / d.y; else if (y0 < 0 && y1 > 0) tb = (e.pos.y - o.y) / d.y; } }
      const t = Math.min(th, tb); if (t < out.t) { out.t = t; out.e = e; out.head = th < 1e8 && th <= tb + e.r * 1.2; } }
    return out;
  }
  // things you can shoot that are not enemies (the cards in the twenty-one game)
  castProp(o, d, max) {
    const out = this._cp ||= { e: null, t: 0 }; out.e = null; out.t = max; for (const p of this.props) { const x = p.pos.x - o.x, y = p.pos.y + p.h / 2 - o.y, z = p.pos.z - o.z, t = x * d.x + y * d.y + z * d.z; if (t < 0 || t > out.t) continue; if (x * x + y * y + z * z - t * t < 1.15) { out.t = t; out.e = p; } } return out.e ? out : null;
  }
  hitProp(p, c, pt) { if (p.dead || p.stamp === this.volleyId) return; p.stamp = this.volleyId; p.cool = 0; p.meter += c.melee ? 1 : 60 / c.rpm * 2.2 * (p.easy || 1); this.fx.sparkle(pt || v1.copy(p.pos).setY(p.pos.y + 1.3), PAL.mustard); this.sfx('hit', null, .6, 1 + p.meter * .3); this.ui.hit('hit'); if (p.meter >= .97) p.on(p); }
  bust(p) { return p.rank && this.show?.game?.value && this.show.game.value(p.rank) + this.show.game.total > 21; }
  // greatsword: a wide arc all the way across the front. Nothing leaves the blade
  reach(c) { return (c.melee || c.close) * (this.kit.has('triple') ? 1.25 : 1) * this.items.reach(); }
  inSweep(e, c, wide = -.12) { const o = this.camera.position, p = this.player, dx = e.pos.x - o.x, dz = e.pos.z - o.z, l = Math.hypot(dx, dz) || .01, dy = e.pos.y + e.h * .5 - o.y; if (l - e.r > this.reach(c) || Math.abs(dy) - e.h * .5 > 3 || (l > e.r + .9 && (dx * -Math.sin(p.yaw) + dz * -Math.cos(p.yaw)) / l < wide)) return 0; return this.space.los(o.x, o.y, o.z, e.pos.x - dx / l * Math.min(e.r, l), Math.max(.4, Math.min(o.y, e.pos.y + e.h * .7)), e.pos.z - dz / l * Math.min(e.r, l)) ? l : 0; }
  slashes(c, g) { // the blade lands when it crosses the middle of the screen
    const f = g.first, l = g.last, x = this.lastSw, paid = this.buffs.loaded <= 0 && !this.echoing; this.lastSw = false; this.swS = -(this.swS || 1); this.swK = l && paid ? 4 : (this.swN = ((this.swN ?? -1) + 1) % 4); this.swoosh(); const fx = this.items.born({});
    this.after(SWING.hit / (SWING.rate * this.stat.rate), () => { if (!this.running || this.player.dead || this.gun !== g) return; this.items.carry(fx); const F = g.first, L = g.last; g.first = f; g.last = l; { const q = this.swS; this.vmPunch(-q * 1.5, -.5, -.2, -.7, q * 1.8, q * 2.6); this.kickY = (this.kickY || 0) + q * .012; } const n = this.cleave(l && paid ? c.heavy ||= { ...c, dmg: c.dmg * 2 } : c, g); g.first = F; if (l && paid && n) { this.addShake(.5); this.fx.ring(this.front(v1, 3), 4, PAL.mustard, .35); } g.last = L;
      if (x) this.kit.boom(this.front(V(), 3).setY(this.player.pos.y + 1), 4.6, 190, PAL.mustard); if (!n && paid && this.kit.has('bounce') && !this.reloading && g.ammo < g.max) { g.ammo++; this.sfx('pad', null, .4, 1.4); } }); // Rubber check: a swing at nothing is free
  }
  cleave(c, g) {
    const p = this.player, o = this._o.copy(this.camera.position), d = this._d.set(0, 0, -1).applyQuaternion(this.camera.quaternion), pt = V(), h0 = this.castEnemy(o, d, c.melee + 1, null, .2), top = h0.head ? h0.e : null, R = this.reach(c), tri = this.kit.has('triple'); this.volleyId++; this.procs = 3; this.world.live?.blast(this, this.front(v2, R * .55).setY(p.pos.y + 1.4), R * .6); let n = 0; const cut_ = []; if (tri) this.fx.ring(v1.set(p.pos.x, p.pos.y + .1, p.pos.z), R, this.effColor(), .3); // Triple vision: longer reach, and the back swing clips whoever is behind you
    for (const e of [...this.enemies]) { if (e.dead || e.spawnT < .25) continue; let l = this.inSweep(e, c), k = c; if (!l && tri) { l = this.inSweep(e, c, -2); k = this.side(c); } if (!l) continue; const dx = (e.pos.x - o.x) / l, dz = (e.pos.z - o.z) / l; n++; cut_.push(e); pt.set(e.pos.x - dx * e.r, clamp(o.y + d.y * l, e.pos.y + .3, e.pos.y + e.h), e.pos.z - dz * e.r); if (!e.cfg.boss) { e.vel.x += dx * 9; e.vel.z += dz * 9; if (!e.hover) { e.vel.y = 3.2; e.grounded = false; } } this.bulletHit(e, k, g, e === top, l, pt, d); }
    this.items.swing(c, cut_); let best = null, bk = .35; for (const q of this.props) { v1.copy(q.pos).setY(q.pos.y + 1.3).sub(o); const l = v1.length(), k = v1.dot(d) / l - (this.bust(q) ? .3 : 0); if (l < c.melee + 1.5 && k > bk) { bk = k; best = q; } } if (best) this.hitProp(best, c); // one card a swing, the one you face
    let cut = 0; for (const s of this.shots) { if (s.mine || s.mortar || s.life <= 0) continue; const dx = s.pos.x - o.x, dz = s.pos.z - o.z, l = Math.hypot(dx, dz); if (l < R && (l < 1 || (dx * -Math.sin(p.yaw) + dz * -Math.cos(p.yaw)) / l > -.12)) { s.life = 0; cut++; if (cut < 7) this.fx.sparkle(s.pos, PAL.mustard); } }
    if (cut) { this.addHeat(Math.min(.5, cut * .1)); this.sfx('ricochet', null, .6, 1.5); }
    if (n) { this.hitstop = Math.max(this.hitstop, .06); this.addShake(.5); this.sfx('sword_hit', null, 1, rnd(.92, 1.04)); }
    return n + cut + (best ? 1 : 0);
  }
  swingAt(q, h, f, up) { swordAt(q, this.swS || 1, this.swK || 0, this.camera.aspect, h, f, up); } // the cuts themselves live in weapons/guns.js
  // the trail is the very path the edge just took
  swoosh() {
    const N = 28, m = this._sw ||= (() => { const I = [], G = new THREE.BufferGeometry(); for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } G.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 9), 3)); G.setAttribute('color', new THREE.BufferAttribute(new Float32Array((N + 1) * 12), 4)); G.setIndex(I); const m = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ vertexColors: true, forceSinglePass: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false })); m.frustumCulled = false; m.renderOrder = 4; m.N = N; return m; })();
    (m.col ||= new THREE.Color()).set(this.gun.last ? PAL.red : this.effColor()); m.visible = false; this.vm.root.parent?.add(m);
  }
  updSwoosh() {
    const m = this._sw; if (!m) return; const u = 1 - this.recoil, u0 = Math.max(.15, u - .22), u1 = Math.min(.45, u); m.visible = !!this.gun.cfg.melee && !this.gun.cfg.own && this.recoil > 0 && u1 > u0 && !this.player.dead; if (!m.visible) return;
    const P = m.geometry.attributes.position, C = m.geometry.attributes.color, h = this._sh ||= V(), f = this._sf ||= V(), up = this._su ||= V(), tip = SWING.tip * (this.kit.has('triple') ? 1.25 : 1) * this.items.reach(), c = m.col, w = this.buffs.loaded > 0 ? 1.25 : 1;
    for (let i = 0; i <= m.N; i++) { const k = i / m.N, q = swing(u0 + (u1 - u0) * k).q; this.swingAt(q, h, f, up); for (let j = 0; j < 3; j++) { const r = tip * [1.03, .92, .92 - .50 * k][j], a = [1, .95, .55][j] * Math.sqrt(k) * w, n = i * 3 + j; const g = j > 1 ? .24 * k : 0; P.setXYZ(n, h.x + f.x * r - up.x * g, h.y + f.y * r - up.y * g, h.z + f.z * r - up.z * g); j ? j > 1 ? C.setXYZW(n, c.r, c.g, c.b, Math.min(1, a)) : C.setXYZW(n, 1, .82, .52, Math.min(1, a)) : C.setXYZW(n, 1, .95, .82, Math.min(1, a)); } } P.needsUpdate = C.needsUpdate = true;
  }
  // ---- help for thumbs. None of it acts unless you are close to right already, and it lets go the moment you turn away
  helpK() { const st = this.input.st; return st.device === 'touch' || st.pad ? AIM[this.S.aimHelp] ?? 1 : 0; }
  // bullets bend just enough to touch a body you nearly hit: wide close up, a sliver far away
  assistDir(o, d) {
    const K = this.helpK(); if (!K || this.gun.cfg.melee) return; const t = this.bestTarget(o, d, .085 * K, this._look); if (!t) return; const dx = t.pos.x - o.x, dz = t.pos.z - o.z, l = Math.hypot(dx, dz) || 1, n = Math.hypot(d.x, d.z) || 1e-3, ex = wrapA(Math.atan2(dx, dz) - Math.atan2(d.x, d.z)), in_ = Math.atan(t.r * .5 / l);
    if (Math.max(0, Math.abs(ex) - Math.atan(t.r * .8 / l)) > clamp(.5 / l + .012, .02, .085) * K) return; const y0 = t.pos.y + t.h * .15 - o.y, y1 = t.pos.y + t.h * .95 - o.y, s = clamp(d.y / n, y0 / l, y1 / l), q = Math.atan2(d.x, d.z) + Math.sign(ex) * Math.max(0, Math.abs(ex) - in_);
    v2.set(Math.sin(q), s, Math.cos(q)).normalize(); if (this.space.los(o.x, o.y, o.z, t.pos.x, clamp(o.y + s * l, t.pos.y + .3, t.pos.y + t.h), t.pos.z)) d.copy(v2);
  }
  // nearest to the crosshair, but what you are turning toward counts for more, and it does not flicker between two
  bestTarget(o, d, cone, look, max = 45) {
    let best = null, bs = 1e9; const P = this.props, E = this.enemies, yaw = Math.atan2(-d.x, -d.z), L = look ? Math.hypot(look.y, look.p) : 0, last = this._aim?.e;
    for (let i = 0; i < E.length + P.length; i++) { const e = i < E.length ? E[i] : P[i - E.length]; if (e.dead || e.spawnT < .4 || !e.seen || (e.guard && P.length) || (e.prop && this.bust(e))) continue; const x = e.pos.x - o.x, y = e.pos.y + e.h * .62 - o.y, z = e.pos.z - o.z, l = Math.hypot(x, y, z); if (l > max) continue; const a = Math.acos(clamp((x * d.x + y * d.y + z * d.z) / l, -1, 1)) - Math.atan(e.r * .8 / l); if (a > cone) continue;
      let s = Math.max(0, a) + l * .0007 - (e === last ? .018 : 0); if (L > .25) { const ey = wrapA(Math.atan2(-x, -z) - yaw), q = Math.abs(ey) + 1e-4; s -= .05 * Math.min(1, L / 2) * Math.min(1, q / .05) * (ey * look.y > 0 ? 1 : -1) * Math.abs(look.y) / L; } if (s < bs) { bs = s; best = e; } }
    return best;
  }
  // slow down over a target, follow it when it or you move, settle on it gently. A.dy and A.dp are this frame's turn
  aimHelp(raw, A, o) {
    const p = this.player, st = this.input.st, K = this.helpK(), k0 = this._look ||= { y: 0, p: 0 }, q = Math.min(1, raw * 14); k0.y += (A.dy / raw - k0.y) * q; k0.p += (A.dp / raw - k0.p) * q; const M = this._aim ||= { e: null, b: 0 }; if (!K || p.dead) { M.e = null; return; }
    const c = Math.cos(p.pitch), d = this._ad ||= V(); d.set(-Math.sin(p.yaw) * c, Math.sin(p.pitch), -Math.cos(p.yaw) * c); const blade = this.gun.cfg.melee || this.gun.cfg.close, t = this.bestTarget(o, d, blade ? .42 : .15 * Math.min(1.3, K), k0, blade ? this.reach(this.gun.cfg) + 3 : 45); if (!t) { M.e = null; return; }
    const ax = t.pos.x - o.x, az = t.pos.z - o.z, l = Math.hypot(ax, az) || .01, b = Math.atan2(-ax, -az), ex = wrapA(b - p.yaw), P0 = Math.atan2(t.pos.y + t.h * .45 - o.y, l), P1 = Math.atan2(t.pos.y + t.h * .82 - o.y, l), ep = clamp(p.pitch, P0, P1) - p.pitch, size = Math.atan((t.r + (blade ? .8 : 0)) / l), off = Math.hypot(Math.max(0, Math.abs(ex) - size * .8), ep);
    const near = 1 - ss(0, blade ? .4 : .13, off), sp = Math.hypot(k0.y, k0.p), fine = 1 - ss(1.6, 5, Math.max(sp, Math.hypot(A.dy, A.dp) / raw)), away = sp > .12 && k0.y * ex + k0.p * ep < 0 && Math.abs(ex) > size * .25, busy = Math.abs(st.mx) + Math.abs(st.mz) > .1 || sp > .05; let ay = 0, ap = 0;
    const f = 1 - (blade ? .25 : .4) * Math.min(1.4, K) * near * fine * (away ? .3 : 1); A.dy *= f; A.dp *= f;
    if (M.e === t) { const m = wrapA(b - M.b); if (Math.abs(m) < .25) ay += m * Math.min(.85, .5 * K) * near * (away ? .2 : busy ? 1 : .4); }
    if (!away) { const r = Math.min(1, (busy ? 3.2 : 1.2) * K * raw) * (.4 + .6 * fine); ay += Math.sign(ex) * Math.max(0, Math.abs(ex) - size * .3) * r; ap += ep * r * .85; }
    const cap = 1.7 * Math.max(1, K) * raw; A.dy += clamp(ay, -cap, cap); A.dp += clamp(ap, -cap, cap); M.e = t; M.b = b;
  }
  // autofire: at once when a target is under the crosshair and nothing is in between, and it rides out a frame or two of wobble
  auto(o, d, g, dt) {
    const c = g.cfg, P = this.props, pr = P.length ? this.castProp(o, d, c.range) : null, H = this._hold ||= { e: null, t: 0 }; H.t -= dt;
    if (pr && !this.bust(pr.e)) { this.dwell = this.dwellOn === pr.e ? this.dwell + dt : 0; this.dwellOn = pr.e; if (this.dwell > .22) return true; } else this.dwellOn = null;
    { const w = this.hero.wants(c, o, d); if (w !== null) return w && !pr; }
    if (c.melee) { for (const q of this.enemies) if (!q.dead && q.spawnT > .4 && !(q.guard && P.length) && this.inSweep(q, c, c.round ? -2 : .45)) return true; return false; } if (pr) return false;
    let h = this.castEnemy(o, d, c.range * .8, null, .22); if (!h.e && H.t > 0 && H.e && !H.e.dead) { h = this.castEnemy(o, d, c.range * .8, null, .6); if (h.e !== H.e) return false; } const e = h.e, t = h.t; if (!e || (e.guard && P.length)) return false; const w = this.space.ray(o.x, o.y, o.z, d.x, d.y, d.z, t); if (w.solid && w.t < t - .3) return false; if (H.e !== e || H.t < .06) { H.e = e; H.t = .12; } return true;
  }
  trace(o, d, mz, c, g, i, colr) {
    this.items.bend(o, d, c.range, .05);
    const wall = this.space.ray(o.x, o.y, o.z, d.x, d.y, d.z, c.range), wt = wall.t, solid = wall.solid, nx = wall.nx, ny = wall.ny, nz = wall.nz; const skip = this._sk ||= []; skip.length = 0;
    let pierce = (c.pierce || 1) + this.items.cur.pierce + [0, 1, 2, 4][Math.min(3, this.eff('crit'))], end = wt, grow = (this.input.st.device === 'touch' ? .1 : .03) + this.items.cur.size * .16, hitAny = false; const pt = this._pt ||= V(); const pr = this.props.length ? this.castProp(o, d, wt) : null, far = pr ? pr.t : wt;
    while (pierce-- > 0) { const h = this.castEnemy(o, d, far, skip, grow); if (!h.e) break; const e = h.e, t = h.t, head = h.head; skip.push(e); pt.copy(o).addScaledVector(d, t); hitAny = true; this.bulletHit(e, c, g, head, t, pt, d); if (pierce <= 0) end = t; } if (pr && end === wt) { end = pr.t; this.hitProp(pr.e, c, pt.copy(o).addScaledVector(d, end)); }
    this.world.live?.shot(this, o, d, end); pt.copy(o).addScaledVector(d, end); if (c.beam) this.fx.beam(mz, pt, colr === PAL.cream ? PAL.pink : colr, .09, .85); else if (i < 5) this.items.streak(mz, pt, colr, c.kick > 1.8 ? 3 : 1); if (g.id === 'roller') this.fx.beam(mz, pt, colr, .22, 1.6);
    if (end === wt && solid) { v2.set(nx, ny, nz); if (i < 4) this.fx.impact(pt, v2, colr); if (i === 0 && !hitAny) this.sfx('ricochet', pt, .18, rnd(.9, 1.2)); if (!hitAny) this.kit.onMiss(pt, c.dmg * this.dmgMul() * .75, i); if (this.eff('blast') && this.procs-- > 0) this.blast(pt, c.dmg * (c.pellets > 1 ? 3 : 1), this.eff('blast'), null); }
    this.items.stop(pt, d, end === wt && solid ? v2.set(nx, ny, nz) : null, c.dmg * this.dmgMul(), hitAny, i);
  }
  dmgMul(e) {
    const s = this.stat, p = this.player; let k = BAL.soft(s.dmg * s.hand.mult * this.kit.power() * this.items.power(e)) * this.compMul.dmg * this.gun.magDmg * this.rooms.power; if (this.buffs.dmg > 0) k *= 2; if (this.buffs.loaded > 0) k *= 1.5; if (this.modIs('glass')) k *= 2;
    if (this.has('H13') && p.hp < s.maxHp * .4) k *= 2; if (this.has('D13')) k *= 1 + Math.min(.75, this.pot / 2000); return k;
  }
  bulletHit(e, c, g, head, t, pt, d, k0 = 1) {
    let dm = k0 * c.dmg * this.dmgMul(e) * (t > c.falloff ? Math.max(.35, 1 - (t - c.falloff) / c.falloff) : 1); if (head) dm *= (c.kick >= 1 && c.pellets === 1 ? 2 : 1.6) * (this.has('S11') ? 1.6 : 1); if (g.first && this.has('S14')) dm *= 5; if (g.id === 'black' && g.last) dm *= 3;
    if (this.has('S10') && e.hp >= e.maxHp * .99) dm *= 1.5; if (head && this.has('D10')) this.dumpChips(pt, 1, 4 + this.wave * .8);
    let crit = Math.random() < .04 + [0, .14, .3, .55][Math.min(3, this.eff('crit'))] + this.items.crit(); if (crit) dm *= 2 * this.items.critX();
    this.damage(e, dm, crit ? 'crit' : head ? 'head' : 'normal', pt); const cl = SYMBOLS;
    this.fx.impact(pt, v2.copy(d).negate(), head || crit ? PAL.pink : PAL.cream); if (!e.cfg.boss && !e.ballistic) { const k = (e.type === 'bouncer' ? .25 : 1) * (c.pellets > 1 ? .9 : c.kick * 1.6); e.vel.x += d.x * k; e.vel.z += d.z * k; }
    if (this.procs-- > 0) this.proc(e, dm * (c.pellets > 1 ? 2.2 : 1), pt); this.kit.onHit(e, pt); this.items.hit(e, dm, pt, d, { c, k: k0, crit, head }); if (head && !this.boss && this.hero.def.id === 'lucky' && this.time > (this.wordT || 0)) { this.wordT = this.time + .7; this.fx.text3d(v1.set(e.pos.x + rnd(-.5, .5), e.pos.y + e.h + .75, e.pos.z), pick(['Bonk!', 'Pow!', 'Smack!', 'Zing!', 'Bop!']), PAL.pink); }
  }
  proc(e, dm, pt) {
    const b = Math.min(3, this.eff('burn')), s = Math.min(3, this.eff('shock')), r = Math.min(3, this.eff('ricochet')), x = Math.min(3, this.eff('blast'));
    if (b) { e.burn = Math.min(e.burn + dm * [0, .16, .32, .7][b], dm * [0, .8, 1.8, 4][b]); if (e.burnT <= 0) this.sfx('burn', e.pos, .5); e.burnT = 3; }
    if (s && Math.random() < [0, .4, .7, 1][s]) { let from = e; const seen = [e]; for (let i = 0; i < s + 1; i++) { const n = this.nearest(from.pos, 5 + s * 1.5, seen); if (!n) break; seen.push(n); this.fx.shockArc(v1.set(from.pos.x, from.pos.y + from.h * .6, from.pos.z), v2.set(n.pos.x, n.pos.y + n.h * .6, n.pos.z)); n.shock = 1; this.damage(n, dm * [0, .4, .55, .8][s], 'shock'); from = n; } if (seen.length > 1) this.sfx('shock', e.pos, .7); }
    if (r) { let from = pt.clone(); const seen = [e]; for (let i = 0; i < [0, 1, 2, 4][r]; i++) { const n = this.nearest(from, 11, seen); if (!n) break; seen.push(n); v2.set(n.pos.x, n.pos.y + n.h * .6, n.pos.z); this.gun.cfg.melee ? this.fx.impact(v2, UP, SYMBOLS.clover.color) : this.fx.tracer(from, v2, SYMBOLS.clover.color, 1); this.damage(n, dm * [0, .5, .65, .85][r], 'normal'); from = v2.clone(); } if (seen.length > 1) this.sfx('ricochet', pt, .6); }
    if (x) this.blast(pt, dm, x, e);
  }
  blast(pt, dm, x, skip) { const R = [0, 1.7, 2.3, 3.3][Math.min(3, x)]; this.fx.explosion(pt, R, PAL.orange); this.sfx('explode', pt, .35 + x * .15, 1.35 - x * .1); for (const n of this.enemies) if (n !== skip && !n.dead && n.spawnT > .25 && Math.hypot(n.pos.x - pt.x, n.pos.y + n.h * .5 - pt.y, n.pos.z - pt.z) < R + n.r) this.damage(n, dm * [0, .3, .5, .85][Math.min(3, x)], 'normal'); }
  nearest(p, max, skip) { let b = null, bd = max; for (const n of this.enemies) { if (n.dead || n.spawnT < .3 || skip.includes(n) || n.guard && this.props.length) continue; /* while his game waits for your shots nothing chases the shielded boss, or curving shots could never reach its targets */ const d = Math.hypot(n.pos.x - p.x, n.pos.z - p.z); if (d < bd) { bd = d; b = n; } } return b; }
  throwDie(mz, d, k = 1) { const s = this.items.born(this.getShot('die')); s.mine = true; s.pos.copy(mz); s.vel.copy(d).multiplyScalar(25); s.vel.y += 3; s.life = 1.5; s.r = .22; s.g = 16; s.dmg = this.gun.cfg.dmg * k; this.sfx('dice_roll', null, .5); }
  // Tilt: a steel ball that heads for the next guest after every hit
  pinball(mz, d, k = 1) { const s = this.items.born(this.getShot('ball')); s.mine = s.pin = true; s.pos.copy(mz); s.vel.copy(d).multiplyScalar(34); s.life = 2.2; s.r = .3; s.g = 3; s.dmg = this.gun.cfg.dmg * k; s.n = 7 + s.fx.bounce * 2 + s.fx.pierce; s.last = null; s.m.scale.setScalar(.8 * (1 + s.fx.size * .5)); }
  // Horseshoe: out, then back to the hand. One cut each way
  shoe(mz, d, k = 1) { const s = this.items.born(this.getShot('shoe')); s.m.scale.setScalar(1 + s.fx.size * .5); s.mine = s.boom = true; s.pos.copy(mz); s.vel.copy(d).multiplyScalar(30); s.life = 2.4; s.r = .4; s.g = 0; s.dmg = this.gun.cfg.dmg * k; s.cut = new Set(); s.back = false; this.sfx('dash', null, .4, 1.5); }
  strike(e, s, at) { const g = this.gun; this.items.carry(s); this.procs = 1; const dm = s.dmg * this.dmgMul(e) * (Math.random() < .04 + [0, .14, .3, .55][Math.min(3, this.eff('crit'))] + this.items.crit() ? 2 * this.items.critX() : 1), head = at.y > e.pos.y + (e.cfg.head.y - e.cfg.head.r) * (e.k || 1); this.damage(e, dm * (head ? 1.5 : 1), head ? 'head' : 'normal', at); this.fx.impact(at, UP, this.effColor()); if (this.procs-- > 0) this.proc(e, dm, v3.copy(at)); this.kit.onHit(e, at); this.items.hit(e, dm, at, (this._sd ||= V()).copy(s.vel).normalize(), { c: g.cfg, k: s.dmg / g.cfg.dmg, head }); }
  updMine(s, d) { // returns true when it is spent
    this.items.fly(s, s.pos, s.vel, d, s.r * .8, !s.back); const p = this.player.pos, l = s.vel.length() || 1; s.m.rotation.y += d * 20;
    if (s.boom) {
      if (!s.back && (s.t > .55 || s.stuck)) { s.back = true; s.cut.clear(); } if (s.back) { v1.set(p.x - s.pos.x, p.y + 1.2 - s.pos.y, p.z - s.pos.z); const q = v1.length(); if (q < 1.1) return true; s.vel.copy(v1).multiplyScalar(32 / q); } else s.vel.multiplyScalar(Math.max(0, 1 - d * 1.5));
      const h = this.space.ray(s.pos.x, s.pos.y, s.pos.z, s.vel.x / l, s.vel.y / l, s.vel.z / l, l * d + .1); if (h.solid && !s.back) { s.stuck = true; this.fx.impact(v1.set(h.x, h.y, h.z), v2.set(h.nx, h.ny, h.nz), PAL.cream); this.sfx('ricochet', s.pos, .4); } else s.pos.addScaledVector(s.vel, d);
      for (const e of [...this.enemies]) if (!e.dead && e.spawnT > .25 && !s.cut.has(e) && Math.hypot(e.pos.x - s.pos.x, e.pos.z - s.pos.z) < e.r + .75 && s.pos.y > e.pos.y - .4 && s.pos.y < e.pos.y + e.h + .5) { s.cut.add(e); this.strike(e, s, v4.copy(s.pos)); } const c = this.castProp(s.pos, v1.copy(s.vel).divideScalar(s.vel.length() || 1), .8); if (c && !s.cut.has(c.e)) { s.cut.add(c.e); this.volleyId++; this.hitProp(c.e, this.gun.cfg, s.pos); }
      return s.life <= 0;
    }
    v1.copy(s.vel).divideScalar(l); const st = l * d, h = this.space.ray(s.pos.x, s.pos.y, s.pos.z, v1.x, v1.y, v1.z, st + .05), hs = h.solid, nx = h.nx, ny = h.ny, nz = h.nz, ht = h.t, c = this.castEnemy(s.pos, v1, Math.min(st, ht), s.last ? [s.last] : null, .28), pr = this.props.length ? this.castProp(s.pos, v1, Math.min(st, ht)) : null;
    if (pr && s.lastP !== pr.e) { s.lastP = pr.e; this.volleyId++; this.hitProp(pr.e, this.gun.cfg, s.pos); s.vel.multiplyScalar(-1); return --s.n <= 0; }
    if (c.e) { const e = c.e; s.pos.addScaledVector(v1, c.t); s.last = e; this.strike(e, s, v4.copy(s.pos)); this.sfx('pad', s.pos, .35, 1.2 + (7 - s.n) * .12); if (--s.n <= 0) return true; const q = this.nearest(e.pos, 14, [e]); if (q) s.vel.set(q.pos.x - s.pos.x, q.pos.y + q.h * .6 - s.pos.y, q.pos.z - s.pos.z).normalize().multiplyScalar(36); else s.vel.multiplyScalar(-1); s.g = 0; s.life = Math.max(s.life, .8); return false; }
    if (hs) { const dn = s.vel.x * nx + s.vel.y * ny + s.vel.z * nz; s.pos.addScaledVector(v1, Math.max(0, ht - .1)); s.vel.x -= 2 * dn * nx; s.vel.y -= 2 * dn * ny; s.vel.z -= 2 * dn * nz; s.last = null; s.life -= .3; this.sfx('ricochet', s.pos, .3, 1.4); } else s.pos.addScaledVector(s.vel, d);
    return s.life <= 0;
  }
  dieBoom(s) {
    this.items.carry(s); const n = 1 + (Math.random() * 6 | 0), R = (2.2 + n * .35) * (1 + s.fx.size * .3), k = this.dmgMul() * (.6 + n * .5); this.fx.explosion(s.pos, R, n === 6 ? PAL.pink : PAL.orange); this.fx.text3d(v1.copy(s.pos).setY(s.pos.y + 1), String(n), n === 6 ? PAL.pink : PAL.cream); this.sfx('explode', s.pos, .6 + n * .07, 1.25 - n * .07); this.shakeAt(s.pos, n * .12); this.procs = 3;
    for (const e of [...this.enemies]) { if (e.dead || e.spawnT < .25) continue; const l = Math.hypot(e.pos.x - s.pos.x, e.pos.y + e.h * .5 - s.pos.y, e.pos.z - s.pos.z) - e.r; if (l > R) continue; const dm = s.dmg * k * (1 - .4 * Math.max(0, l) / R); this.damage(e, dm, n === 6 ? 'crit' : 'normal'); this.kit.onHit(e); this.items.hit(e, dm, v3.set(e.pos.x, e.pos.y + e.h * .5, e.pos.z), UP, { c: this.gun.cfg, k: s.dmg / this.gun.cfg.dmg }); if (this.procs-- > 0) this.proc(e, dm * .7, v3.set(e.pos.x, e.pos.y + e.h * .5, e.pos.z)); }
    this.items.end(s.pos, s.vel, s.dmg * this.dmgMul(), true);
  }
  damage(e, dm, kind, pt) {
    if (e.dead) return; dm = softness(e, this, this.hero.modDamage(e, dm, kind) * this.items.taken(e), kind); if (e.type === 'bandit') { const n = Math.min(4, 1 + dm / 25 | 0); this.dumpChips(v1.set(e.pos.x, e.pos.y + 1, e.pos.z), n, 2 + this.wave * .4); }
    if (e.cfg.boss) { dm *= this.compMul.boss; if (this.kit.has('crowbar')) dm *= 1.25; if (e.guard) { dm *= .03; if (this.time > (e.clinkT || 0)) { e.clinkT = this.time + 1; this.sfx('ricochet', e.pos, .8, .7); } kind = kind === 'burn' ? 'burn' : 'normal'; } if (kind !== 'end') dm = Math.min(dm, Math.max(0, e.hp - Math.max(e.floor || 0, e.guard ? e.shell || 0 : 0))); }
    e.hp -= dm; e.hurt = e.guard ? .12 : e.cfg.boss ? .6 : 1; if (!e.cfg.boss && kind !== 'burn') { const P = this.player.pos, hx = e.pos.x - P.x, hz = e.pos.z - P.z, l = Math.hypot(hx, hz) || 1, k = Math.min(2.6, .35 + dm / e.maxHp * 3) * (this.gun.cfg.pellets > 1 ? .5 : 1); e.hx = (e.hx || 0) + hx / l * k; e.hz = (e.hz || 0) + hz / l * k; } /* every hero's hits rock them back */ const big = kind === 'crit' || kind === 'head';
    if (!e.guard) { if (!(e.dmgAcc > 0)) e.dmgKind = kind; else if (big || e.dmgKind === 'burn') e.dmgKind = kind; e.dmgAcc += dm; if (e.dmgT <= 0) e.dmgT = e.cfg.boss ? .35 : .14; /* one running total each, not a cloud of numbers */ }
    if (this.has('S13') && !e.cfg.boss && e.hp < e.maxHp * .2) e.hp = 0;
    const mine = kind !== 'burn'; if (mine) { this.ui.hit(kind === 'normal' || kind === 'shock' ? 'hit' : kind); this.sfx(kind === 'head' ? 'headshot' : kind === 'crit' ? 'crit' : 'hit', null, kind === 'normal' ? .55 : .8, rnd(.95, 1.06)); }
    if (e.hp <= .5) this.killEnemy(e, kind, Math.max(0, -e.hp));
  }
  killEnemy(e, kind, over = 0) {
    if (e.dead) return; e.dead = true; e.deadT = 0; e.mode = 'dead'; const c = e.cfg, self = kind === 'self', x = e.pos.x, z = e.pos.z, y = e.pos.y;
    if (e.dmgAcc > 0) this.fx.damageNumber(v1.set(x, y + e.h + .15, z), Math.round(e.dmgAcc), numKind(e)); e.dmgAcc = 0;
    if (e.type === 'dicer') { const n = 1 + (Math.random() * 6 | 0); this.fx.explosion(v1.set(x, y + .5, z), 2.6, PAL.red); this.sfx('explode', e.pos, .7); this.shakeAt(e.pos, .6); if (self) { if (Math.hypot(this.player.pos.x - x, this.player.pos.z - z) < 2.6 && Math.abs(this.player.pos.y - y) < 1.8) this.hurtPlayer(e.dmg, e.pos, 1); } else setTimeout(() => { if (this.running) for (const o of [...this.enemies]) if (!o.dead && o !== e && Math.hypot(o.pos.x - x, o.pos.z - z) < 2.9) this.damage(o, 55 * this.dmgMul() * .6, 'normal'); }, 70); }
    if (!c.boss) farewell(e, this, self); if (self) return;
    this.stats.kills++; this.save.totals.kills++; this.waveKills++; const head = kind === 'head', T = this.tr; if (head) this.stats.headshots++; T.kills++; T.headshots = this.stats.headshots; if (e.vip) T.vips++; if (e.type === 'bandit') T.bandits++; if (this.gun.cfg.melee) T.sword++; if (c.boss) { T.bosses++; (this.save.beat ||= {})[e.type] = 1; if (!T.waveHurt) T.bossClean++; if (this.wave === LAST_WAVE) T.beat = 1; }
    if (this.modIs('happy')) this.heal(4); if (this.modIs('fireworks') && !c.boss && kind !== 'chain') this.after(.06, () => { this.fx.explosion(v1.set(x, y + 1, z), 2.7, pick([PAL.red, PAL.teal, PAL.mustard, PAL.pink])); this.sfx('explode', { x, y, z }, .5, 1.3); for (const o of [...this.enemies]) if (!o.dead && Math.hypot(o.pos.x - x, o.pos.z - z) < 2.9 + o.r) this.damage(o, 45 * this.dmgMul(), 'chain'); });
    this.ui.hit('kill'); this.addHeat(head ? .8 : c.cost >= 4 ? 1.2 : .5); this.sfx('kill', e.pos, .9); this.sfx('kill_combo', null, .5, scalePitch(this.heat - 1));
    if (!c.boss) this.fx.enemyPop(v1.set(x, y, z), e.h, POP[e.type] || POP.stacker); this.punch(e, head, kind);
    this.kit.onKill(e, kind, over); this.items.kill(e, kind, over); const val = c.chips * BAL.tip((1 + (this.heat - 1) * .15) * (head ? 1.25 : 1) * (e.gold > 0 ? 5 : 1) * (e.vip ? 3 : 1)); e.worth = val; this.hero.onKill(e, kind); this.dumpChips(v1.set(x, y + e.h * .5, z), c.boss ? 46 : Math.min(16, 3 + c.chips / 6 | 0), 0, val);
    const p = this.player; if (this.has('H11')) this.heal(3); if (this.has('S12') && kind !== 'chain') { this.fx.explosion(v1.set(x, y + 1, z), 2.6, PAL.pink); this.sfx('explode', e.pos, .4); for (const o of [...this.enemies]) if (!o.dead && Math.hypot(o.pos.x - x, o.pos.z - z) < 2.8 + o.r) this.damage(o, Math.min(e.maxHp * .35, 40 * this.dmgMul()), 'chain'); }
    const low = p.hp < this.stat.maxHp * .4; if (!c.boss && !this.modIs('happy') && Math.random() < (low ? .2 : .07) * (this.kit.has('soda') ? 2 : 1)) this.drop('drink', x, z); else if (Math.random() < .03 || (c.boss)) this.drop('die', x, z); if (c.boss) { this.drop('drink', x + 1.5, z); this.drop('drink', x - 1.5, z); }
    if (c.boss) { this.boss = null; this.slow(.25, .5); this.shakeAt(e.pos, 1.5); this.world.pulse(2); this.show?.clear(); this.show = null; const last = this.wave === LAST_WAVE; if (last) this.beat = true; exitScene(this, e, last, () => { if (last) this.world.setMood('jackpot'); this.fx.enemyPop(v1.set(e.pos.x, .5, e.pos.z), 3, POP[e.type] || POP.stacker); this.ui.announce(last ? 'You broke the House' : 'Boss busted', last ? 'The casino is yours' : 'The pot just got fat', 'gold'); }); if (this.lanes) for (const L of this.lanes) L.T = 0; this.quietK = true; for (const o of [...this.enemies]) if (!o.dead) this.damage(o, 1e6, 'burn'); this.quietK = false; this.queue.length = 0; }
  }
  // ----------------------------------------------------------------- chips, drops, machines
  dumpChips(p, n, each, total) { for (let i = 0; i < n; i++) { const c = this.chipFree.pop(); if (!c) { this.pot += PAY * (total ? total / n : each); continue; } c.p.copy(p); c.v.set(rnd(-1, 1) * 3.4, rnd(3, 7), rnd(-1, 1) * 3.4); c.val = total ? total / n : each; c.t = 0; c.home = false; c.spin = Math.random() * 6; c.c = CHIP_COL[0][1]; for (const [v, k] of CHIP_COL) if (c.val >= v) c.c = k; this.chips.push(c); } }
  updChips(dt) {
    const p = this.player, tx = p.pos.x, ty = p.pos.y + 1, tz = p.pos.z, all = this.magnet > 0 || this.has('D12'), R = all ? 99 : 4.6; const im = this.chipMesh; let n = 0;
    for (let i = this.chips.length - 1; i >= 0; i--) { const c = this.chips[i]; c.t += dt; const dx = tx - c.p.x, dy = ty - c.p.y, dz = tz - c.p.z, d = Math.hypot(dx, dy, dz);
      if (!c.home && c.t > .45 && (d < R || c.t > 14)) c.home = true;
      if (c.home) { c.hs = Math.min(34, (c.hs || 4) + dt * 46); const k = c.hs / (d || 1); c.v.set(dx * k, dy * k, dz * k); c.p.addScaledVector(c.v, dt); if (d < .7 || c.hs * dt > d) { c.hs = 0; this.chips.splice(i, 1); this.chipFree.push(c); this.collect(c.val); continue; } }
      else { c.v.y -= 18 * dt; c.p.addScaledVector(c.v, dt); const g = .06 + (this.space.base || 0); if (c.p.y < g) { c.p.y = g; c.v.y = Math.abs(c.v.y) > 1.4 ? -c.v.y * .42 : 0; c.v.x *= .6; c.v.z *= .6; } const b = this.world.bounds; c.p.x = clamp(c.p.x, b.minX + .3, b.maxX - .3); c.p.z = clamp(c.p.z, b.minZ + .3, b.maxZ - .3); }
      const flat = !c.home && c.v.y === 0; e4.set(flat ? 0 : c.t * 9 + c.spin, c.spin + c.t * 2, 0); q4.setFromEuler(e4); m4.compose(c.p, q4, v1.setScalar(1)); im.setMatrixAt(n, m4); im.setColorAt(n, c.c); n++; }
    im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }
  collect(v) {
    let k = this.stat.chips; if (this.modIs('double')) k *= 2; if (this.modIs('rush')) k *= 1.5; if (this.modIs('blackout')) k *= 1.75; k = BAL.tip(k) * PAY * this.rooms.pay; this.pot += v * k; this.chipT = 1; this.chipPitch = Math.min(24, this.chipPitch + 1);
    this.sfx('chip', null, .5, scalePitch(this.chipPitch * .5 | 0)); if (this.has('D12')) this.heal(.3); this.kit.onChip(); this.items.chip(v * k);
  }
  drop(kind, x, z) { if (this.rooms.dry && kind !== 'die') return; const obj = createPickup(kind), b = this.world.bounds; x = clamp(x, b.minX + 1, b.maxX - 1); z = clamp(z, b.minZ + 1, b.maxZ - 1); obj.position.set(x, .8, z); this.scene.add(obj); this.pickups.push({ kind, obj, x, z, y: this.space.groundAt(x, z, .2, 1.2), t: 0 }); }
  updPickups(dt) {
    const p = this.player; for (let i = this.pickups.length - 1; i >= 0; i--) { const k = this.pickups[i]; k.t += dt; { const q = Math.min(1, k.t * 3.2), o = q - 1; k.obj.scale.setScalar(Math.max(.01, 1 + 2.7 * o * o * o + 1.7 * o * o)); const dx = p.pos.x - k.x, dz = p.pos.z - k.z, l = Math.hypot(dx, dz), ok = (k.kind !== 'drink' && k.kind !== 'heart') || p.hp < this.stat.maxHp; if (l < 3.4 && l > .1 && ok && k.t > .35 && Math.abs(p.pos.y - k.y) < 2) { k.pull = Math.min(12, (k.pull || 0) + dt * 26); k.x += dx / l * Math.min(l, k.pull * dt); k.z += dz / l * Math.min(l, k.pull * dt); } else k.pull = 0; } k.obj.position.set(k.x, k.y + .75 + Math.sin(k.t * 2.6) * .12, k.z); k.obj.rotation.y += dt * (1.8 + (k.pull || 0)); k.obj.visible = k.t < 17 || (k.t * 6 | 0) % 2 === 0; const d = Math.hypot(p.pos.x - k.x, p.pos.z - k.z);
      const need = (k.kind !== 'drink' && k.kind !== 'heart') || p.hp < this.stat.maxHp; if (d < 1.5 && p.pos.y - k.y < 2 && need) { k.kind === 'drink' || k.kind === 'heart' ? this.drink(k.kind === 'heart') : this.powerDie(k); this.scene.remove(k.obj); this.pickups.splice(i, 1); } else if (k.t > 21) { this.scene.remove(k.obj); this.pickups.splice(i, 1); } }
  }
  heal(n) { const p = this.player; p.hp = Math.min(this.stat.maxHp, p.hp + n * this.compMul.heal); }
  drink(heart) { const n = (heart ? 25 : 30) * (this.stake > 2 ? .5 : 1); this.kit.onDrink(); this.heal(n); this.sfx('drink'); this.ui.toast((heart ? '+' : 'On the house. +') + Math.round(n * this.compMul.heal) + ' health', 'good'); this.fx.sparkle(this.front(v1, 1.5), PAL.teal); }
  powerDie() {
    const n = 1 + (Math.random() * 6 | 0), B = this.buffs; this.sfx('dice_roll'); this.world.pulse(.6); this.fx.text3d(this.front(v1, 3), 'Rolled ' + n, PAL.mustard);
    if (n === 1) { this.dumpChips(this.front(v1, 2), 16, 3 + this.wave * .6); this.ui.toast('Rolled a 1: loose change', 'gold'); } if (n === 2) { this.heal(999); this.ui.toast('Rolled a 2: full health', 'good'); } if (n === 3) { B.speed = 12; this.ui.toast('Rolled a 3: quick feet for 12 seconds', 'good'); }
    if (n === 4) { B.dmg = 12; this.ui.toast('Rolled a 4: double damage for 12 seconds', 'gold'); } if (n === 5) { B.freeze = 7; this.ui.toast('Rolled a 5: the room slows down', 'info'); } if (n === 6) this.goLoaded(8);
  }
  machineCost(m) { return 60 + this.wave * 25 + m.uses * 40; }
  nearMachine() { for (const m of this.world.machines) if (m.cd <= 0) { const fx = m.front.x, fz = m.front.z, p = this.player.pos; if (Math.min(Math.hypot(fx - p.x, fz - p.z), Math.hypot(m.x - p.x, m.z - p.z)) < 1.9) return m; } return null; }
  useMachine() {
    const m = this.nearMachine(); if (!m) return; const cost = this.machineCost(m); if (this.pot < cost) { this.sfx('deny'); this.ui.toast(`You need ${cost} chips in the pot`, 'bad'); return; }
    this.pot -= cost; this.tr.pulls++; m.uses++; m.cd = 99; m.setSpinning(true); this.sfx('dice_roll', m); let r = Math.random() * 100, out = 'gem'; for (const [k, w] of [['bar', 36], ['cherry', 18], ['bell', 14], ['clover', 13], ['gem', 11], ['seven', 4], ['none', 4]]) { out = k; if ((r -= w) < 0) break; }
    const world = this.world; this.after(1.1, () => { m.setSpinning(false); m.cd = 2.5; const syms = out === 'none' ? ['cherry', 'bar', 'gem'] : [out, out, out]; m.setReels(syms); if (this.world !== world) return; this.sfx(out === 'none' ? 'deny' : 'pair'); let title = '', tone = 'good';
      if (out === 'bar') { const own = this.slots.map(s => s.id), id = pick([...weaponsOf(this.hero.def.id), ...(this.hero.def.id === 'lucky' ? [] : [this.hero.def.start])].filter(w => !own.includes(w) && !(w === 'sword' && own[0] === w))) || own[0]; this.giveGun(id); title = 'New gun: ' + WEAPONS[id].name; } if (out === 'cherry') { this.heal(999); this.sfx('drink'); title = 'Full health'; } if (out === 'bell') { const n = Math.round(cost * 2.5); this.dumpChips(v1.set(m.x + Math.sin(m.yaw) * 1.2, 1.2, m.z + Math.cos(m.yaw) * 1.2), 20, n / 20 / this.stat.chips); title = 'Pays ' + n; tone = 'gold'; this.sfx('chip_burst', m); } if (out === 'clover') { this.powerDie(); title = 'Lucky roll'; } if (out === 'gem') { this.buffs.dmg = 20; title = 'Double damage, 20 seconds'; } if (out === 'seven') { this.goLoaded(14); title = 'Loaded'; tone = 'gold'; } if (out === 'none') { this.pot += Math.round(cost / 2); title = 'No match. Half back'; tone = 'info'; }
      this.ui.machine({ reels: syms, title, tone }); });
  }
  // a painted lane from a boss to where the hit will land. It follows you, then locks (e.lockY) just before the attack
  lane(o) {
    const P = this.lanes ||= []; let L = P.find(q => !q.m.visible); if (!L) { if (P.length > 47) return null; const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(48), 3)); G.setAttribute('color', new THREE.BufferAttribute(new Float32Array(64), 4)); G.setIndex([0, 4, 8, 12].flatMap(i => [i, i + 1, i + 2, i + 1, i + 3, i + 2])); const m = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ vertexColors: true, forceSinglePass: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -5 })); m.frustumCulled = false; m.renderOrder = 3; m.visible = false; this.scene.add(m); P.push(L = { m }); }
    Object.assign(L, { at: null, off: 0, len: 14, w0: .6, w1: .6, T: 1, t: 0, keep: false, yaw: null, color: PAL.red }, o); L.m.visible = true; v1.set(0, 0, 0); (this._lc ||= new THREE.Color()).set(L.color); L.c = [this._lc.r, this._lc.g, this._lc.b]; this.poseLane(L, 0); return L;
  }
  poseLane(L, dt) {
    const e = L.e; L.t += dt; if (L.t >= L.T || e.dead || e.open > 0 || e.stun > 0 || (!L.keep && e.mode !== 'windup')) { L.m.visible = false; return; }
    const pl = this.player.pos, locked = e.lockY != null, y = L.yaw ?? (e.lockY ?? Math.atan2(pl.x - e.pos.x, pl.z - e.pos.z)) + L.off, k = clamp(L.t / L.T, 0, 1), r0 = L.at ? 0 : e.r * .6, P = L.m.geometry.attributes.position, C = L.m.geometry.attributes.color, blink = locked ? .30 + .16 * Math.sin(L.t * 40) : .22;
    const quad = (i, z1, al) => { const w = L.w0 + (L.w1 - L.w0) * (z1 / L.len); P.setXYZ(i, -L.w0 / 2, 0, r0); P.setXYZ(i + 1, L.w0 / 2, 0, r0); P.setXYZ(i + 2, -w / 2, 0, r0 + z1); P.setXYZ(i + 3, w / 2, 0, r0 + z1); for (let q = 0; q < 4; q++) C.setXYZW(i + q, ...L.c, al); };
    quad(0, L.len, blink); quad(4, L.len * k, .42); for (const s of [-1, 1]) { const i = s < 0 ? 8 : 12, t = .07 * s; P.setXYZ(i, L.w0 / 2 * s - t, 0, r0); P.setXYZ(i + 1, L.w0 / 2 * s + t, 0, r0); P.setXYZ(i + 2, L.w1 / 2 * s - t, 0, r0 + L.len); P.setXYZ(i + 3, L.w1 / 2 * s + t, 0, r0 + L.len); for (let q = 0; q < 4; q++) C.setXYZW(i + q, 1, .93, .75, locked ? .95 : .55); } P.needsUpdate = C.needsUpdate = true; L.m.position.set((L.at || e.pos).x, .09 + (L.at ? L.at.y : 0), (L.at || e.pos).z); L.m.rotation.y = y;
  }
  after(t, f) { (this.timers ||= []).push({ t, f }); }
  addHeat(n) { const o = this.heat; if (o >= 9) this.after(0, () => this.kit.onHeat()); this.heatP += n / (1 + (this.heat - 1) * .12); while (this.heatP >= 1 && this.heat < 10) { this.heatP -= 1; this.heat++; } if (this.heat >= 10) this.heatP = Math.min(1, this.heatP); this.heatT = 4.4 - this.heat * .2; this.bestHeat = Math.max(this.bestHeat, this.heat); if (this.heat > o && this.heat % 5 === 0) { this.ui.toast(this.heat === 10 ? 'Heat 10. The room is yours' : 'Heat ' + this.heat, 'gold'); this.world.pulse(.8); } }
  // ----------------------------------------------------------------- hostile fire
  getShot(kind) { const m = this.shotPool[kind]?.pop() || createProjectile(kind); this.scene.add(m); m.visible = true; const s = { kind, m, pos: V(), vel: V(), dmg: 0, life: 4, r: .3, g: 0, mine: false, t: 0 }; this.shots.push(s); return s; }
  freeShot(s) { this.scene.remove(s.m); s.m.scale.setScalar(1); (this.shotPool[s.kind] ||= []).push(s.m); }
  enemyShot(kind, pos, vel, dmg) { if (this.shots.length > 110) return; const s = this.getShot(kind); s.by = this.by; s.pos.copy(pos); s.vel.copy(vel); s.dmg = dmg; s.life = 4; s.r = kind === 'ball' || kind === 'chip' ? .34 : .28; if (this.by && !this.by.cfg.boss) s.m.scale.setScalar(1.3); s.m.position.copy(pos); }
  mortar(x, z, R, t, dmg, from) { if (this.shots.length > 105) return; const b = this.world.bounds; x = clamp(x, b.minX + .5, b.maxX - .5); z = clamp(z, b.minZ + .5, b.maxZ - .5); this.fx.telegraph(x, z, R, t); const s = this.getShot('die'); s.by = this.by; s.mortar = true; s.pos.set(from.pos.x, from.pos.y + 4.6, from.pos.z); s.g = 18; s.vel.set((x - s.pos.x) / t, (-s.pos.y + .5 * 18 * t * t) / t, (z - s.pos.z) / t); s.life = t; s.R = R; s.dmg = dmg; }
  updShots(dt, edt) {
    const p = this.player, tiny = this.stat.tiny ? .6 : 1, cy = p.pos.y + .95 * tiny; for (let i = this.shots.length - 1; i >= 0; i--) { const s = this.shots[i], d = s.mine ? dt : edt; s.life -= d; s.t += d; s.vel.y -= s.g * d; const l = s.vel.length(), st = l * d; let dead = false;
      if (s.mortar) { s.pos.addScaledVector(s.vel, d); if (s.life <= 0) { dead = true; this.fx.explosion(v1.copy(s.pos).setY(.4), s.R, PAL.red); this.sfx('explode', s.pos, .55); this.shakeAt(s.pos, .4); if (Math.hypot(p.pos.x - s.pos.x, p.pos.z - s.pos.z) < s.R && p.pos.y < 2.2) this.by = s.by, this.hurtPlayer(s.dmg, s.pos, .8); } }
      else if (s.pin || s.boom) { if (this.updMine(s, d)) { dead = true; this.items.carry(s); if (s.pin) this.items.end(s.pos, s.vel, s.dmg * this.dmgMul(), true); if (s.pin) this.fx.sparkle(s.pos, PAL.cream); } s.m.position.copy(s.pos); if (!dead) continue; }
      else { const h = this.space.ray(s.pos.x, s.pos.y, s.pos.z, s.vel.x / l, s.vel.y / l, s.vel.z / l, st + .05), hit = h.solid, nx = h.nx, ny = h.ny, nz = h.nz;
        if (s.mine) { this.items.fly(s, s.pos, s.vel, d, .25); v1.copy(s.vel).divideScalar(l); const e = this.castEnemy(s.pos, v1, Math.min(st, h.t), null, .25); if (e.e || s.life <= 0) { dead = true; s.pos.addScaledVector(v1, e.e ? e.t : st); this.dieBoom(s); } else if (hit) { s.pos.set(h.x + nx * .1, h.y + ny * .1, h.z + nz * .1); const dn = s.vel.x * nx + s.vel.y * ny + s.vel.z * nz; s.vel.x -= 1.55 * dn * nx; s.vel.y -= 1.55 * dn * ny; s.vel.z -= 1.55 * dn * nz; s.vel.multiplyScalar(.75); s.life -= .25; this.sfx('dice_roll', s.pos, .25); } else s.pos.addScaledVector(s.vel, d); }
        else { s.pos.addScaledVector(s.vel, d); const dx = p.pos.x - s.pos.x, dz = p.pos.z - s.pos.z; if (Math.hypot(dx, dz) < s.r + .34 * tiny * tiny && Math.abs(s.pos.y - cy) < tiny) { if (p.dashT > 0 || p.inv > .2) { if (!s.dodged && (p.dashT > 0 || this.time - (this.lastHurt ?? -9) > .9)) { s.dodged = true; this.tr.slick++; if (p.dashT > 0) this.perfect(v4.copy(s.pos).addScaledVector(s.vel, -.1)); } } else { dead = true; this.by = s.by; this.hurtPlayer(s.dmg, v1.copy(s.pos).addScaledVector(s.vel, -1), .5); } } else if (hit) { dead = true; this.fx.impact(v1.set(h.x, h.y, h.z), v2.set(nx, ny, nz), PAL.cream); } else if (!s.near && Math.hypot(dx, dz) < 1.25 && dx * s.vel.x + dz * s.vel.z < 0 && Math.abs(s.pos.y - cy) < 1.1) { s.near = true; if (this.time > (this.whT || 0)) { this.whT = this.time + .12; this.sfx('whoosh', s.pos, .8, rnd(.92, 1.1)); } } if (s.life <= 0) dead = true; } }
      if (dead) { this.shots.splice(i, 1); this.freeShot(s); continue; }
      s.m.position.copy(s.pos); if (s.kind === 'die') { s.m.rotation.x += d * 9; s.m.rotation.y += d * 6; } else { s.m.rotation.set(0, s.kind === 'laser' ? Math.atan2(s.vel.x, s.vel.z) : s.t * 16, 0); } }
  }
  // a dash right through a boss's hit: time stops for a blink and the house pays
  nice() { if (this.time - (this.niT ?? -9) < .5) return; this.niT = this.time; this.sfx('perfect', null, .35, 1.5); this.addHeat(.3); }
  hurtPlayer(dm, from, k = .5) {
    const p = this.player; if (p.dead || this.cine || this.state === 'between' || (this.state === 'clear' && !this.boss)) return; if (p.dashT > 0) { this.perfect(from); return; } if (p.inv > 0) return; if (this.modIs('glass')) dm *= 2; dm *= BAL.sting(this.wave, this.boss); dm *= this.compMul.hurt * (this.boss ? this.stake > 6 ? 1.25 : 1 : this.stake > 7 ? 1.25 : 1); if (this.kit.block()) return; { const k = this.items.guard(dm); if (k <= 0) return; dm *= k; } if (this.has('H10')) dm *= .8; dm = Math.min(dm, this.stat.maxHp * .6); if (this.boss && this.wave <= 5) dm = Math.min(dm, 14); p.hp -= dm; this.tr.waveHurt += dm; this.kit.onHurt(dm); this.items.hurt(dm); this.hero.onHurt(dm); p.inv = this.boss ? .8 : .22; this.lastHurt = this.time; gloat(this, from);
    const a = Math.atan2(from.x - p.pos.x, from.z - p.pos.z), rel = Math.PI - (a - p.yaw); this.ui.hurtFrom(rel, clamp(dm / 30, .3, 1)); this.sfx('hurt', null, .9); this.addShake(.5 + k); this.kickP -= .02 * k; this.buzz(30);
    if (this.heat > 1) { this.heatT = Math.min(this.heatT, 1.2); } if (p.hp > 0 && p.hp < this.stat.maxHp * .28 && this.scareW !== this.wave) { this.scareW = this.wave; this.focusT = Math.max(this.focusT || 0, .6); this.sfx('last_kill', null, .7, .8); } // one breath, once a round
    if (this.has('H14')) { this.fx.ring(v1.copy(p.pos).setY(p.pos.y + .2), 6, PAL.red, .4); this.sfx('explode', null, .4); for (const e of [...this.enemies]) if (!e.dead && Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < 6) { this.damage(e, 60 * this.dmgMul(), 'normal'); if (!e.cfg.boss) { e.vel.x += Math.sin(Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z)) * 9; e.vel.z += Math.cos(Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z)) * 9; } } }
    if (p.hp <= 0) { if (this.has('H12') && this.mercy) { this.mercy = false; p.hp = this.stat.maxHp * .35; p.inv = 1.6; this.ui.toast("The Queen shows mercy", 'gold'); this.sfx('mega', null, .5); this.fx.confetti(this.front(v1, 2), 40); } else if (!this.kit.save()) this.die(); }
  }
  die() { const p = this.player; p.hp = 0; p.dead = true; p.deadT = 0; this.state = 'dead'; this.sfx('death'); this.slow(.25, 1.6); this.audio.setLoaded(false); this.input.setActive(false); this.after(2.2, () => this.finish(false)); }
  async finish(won) {
    if (this.over) return; this.over = true; this.running = false; this.kit.clear(); this.kit.showCompanions(false); const s = this.save, pot = Math.round(this.pot), kept = won ? 1 : .35, payout = Math.round(pot * this.ride * kept * stakePay(this.stake)), newBest = this.wave > s.best.wave || payout > s.best.pot;
    s.bank += payout; s.best.wave = Math.max(s.best.wave, this.wave); s.best.pot = Math.max(s.best.pot, payout); s.runs++; const T = this.tr; T.cash = won ? payout : 0; T.heat = this.bestHeat; T.charms = Math.max(T.charms, this.kit.owned.length); const prog = award(s, T); this.persist(); this.input.setActive(false); this.ui.hideHud(); this.audio.setLoaded(false); this.audio.setLowHealth(0); this.audio.setMusic(won ? 'win' : 'lose'); this.sfx(won ? 'cashout' : 'lose'); this.world.setMood(won ? 'jackpot' : 'calm');
    const r = await this.ui.results({ won, beat: this.beat, wave: this.wave, pot, ride: this.ride, kept, payout, kills: this.stats.kills, headshots: this.stats.headshots, jackpots: this.stats.jackpots, bestHeat: this.bestHeat, time: this.stats.time, bank: s.bank, newBest, hand: this.hand, charms: this.kit.owned, prog, stake: this.stake }); this.onEnd(r);
  }
  warm(left = 3) { // builds guns you may win next while the menu between rounds is up, never during play
    setTimeout(() => { if (this.state !== 'between' || !this.running) return; const k = weaponsOf(this.hero.def.id).find(w => !this.models[w + '|' + this.save.skin]); if (!k) return; this.models[k + '|' + this.save.skin] = createWeaponModel(k, this.save.skin); if (left > 1) this.warm(left - 1); }, 500);
  }
  async betweenWaves() {
    this.warm(); this.state = 'between'; this.input.setActive(false); this.mod = null; this.hud.mod = null; const boss = !!bossAt(this.wave), next = Math.round((this.ride + (boss ? BAL.ride.boss : BAL.ride.round)) * 100) / 100; let choices = dealChoices(this.hand); const reroll = () => { const c = this.rerollCost(); if (this.pot < c) return null; this.pot -= c; if (this.freeDeal) this.freeDeal = 0; else this.rerolls++; choices = dealChoices(this.hand); data.pot = Math.round(this.pot); data.payout = Math.round(this.pot * this.ride); data.rerollCost = this.rerollCost(); data.canReroll = this.pot >= data.rerollCost; return choices; };
    const data = { wave: this.wave, pot: Math.round(this.pot), ride: this.ride, nextRide: next, payout: Math.round(this.pot * this.ride), choices, hand: this.hand, nextBoss: !!bossAt(this.wave + 1), bossName: bossAt(this.wave + 1) ? ENEMIES[bossAt(this.wave + 1).type].name : '', last: this.wave + 1 === LAST_WAVE, rerollCost: this.rerollCost(), canReroll: this.pot >= this.rerollCost(), on: { reroll } };
    this.audio.setMusic('shop'); this.world.setMood('calm'); this.kit.clear(); this.kit.showCompanions(false); const kind = this.rooms.visit(this.wave); if (kind) { await this.visit(kind); if (!this.running) return; this.audio.setMusic('shop'); data.cards = kind !== 'boss'; data.pot = Math.round(this.pot); data.payout = Math.round(this.pot * this.ride); data.rerollCost = this.rerollCost(); data.canReroll = this.pot >= data.rerollCost; } const r = await this.ui.between(data); if (!this.running) return;
    if (r.pick != null && choices[r.pick]) { const old = this.stat.hand.mult, c = choices[r.pick], h = this.hand.slice(); if (h.length >= 5) { if (r.discard != null) h.splice(r.discard, 1, c); } else h.push(c); const hp0 = this.stat.maxHp; this.hand = h; this.recalc(); if (this.stat.maxHp > hp0) this.player.hp += this.stat.maxHp - hp0; this.player.hp = Math.min(this.player.hp, this.stat.maxHp); if (this.stat.hand.mult > old) { this.ui.toast(`${this.stat.hand.name}: ×${this.stat.hand.mult} damage`, 'gold'); } }
    if (r.action === 'cash') return this.finish(true); this.ride = next; this.heal(this.stat.maxHp * .25); this.input.setActive(true); this.input.lock(); this.nextWave();
    if (this.changedMap) { this.changedMap = false; }
  }
  /** what comes between the round and the cards, one thing at most: an item to pick, a trader, or a hand at a table */
  async visit(kind) {
    const w = this.wave, S = this.save, R = this.rooms, table = kind === 'boss' || kind === 'side'; this.audio.setMusic(table ? 'table' : 'shop');
    if (kind === 'shop' || kind === 'deal') { const d = R.stand.visit(kind); if (d) await this.ui.trader(d); }
    else if (table) { const boss = kind === 'boss', pays = stakes(w), T = this.tr, { r, info } = await this.ui.table({ wave: w, boss, host: boss ? ENEMIES[bossAt(w).type].name : null, pot: Math.round(this.pot), edge: this.edge, pays }); if (!this.running) return; this.edge++; if (r > 1) T.tableWins++; if (r > 2) T.tableBig++; if (r > 1 && info?.total === 21) T.t21++; if (boss) { this.audio.setMusic('shop'); const z = prizeFor(r); await this.pickItem(['The house pays up', 'Call it even', 'You won a prize', 'You won big'][r], z.n, [1, 2, 3].map(t => +(t === z.tier))); } else this.pot += pays[r]; }
    else if (kind === 'box') { const b = R.box; R.box = null; await this.pickItem('From the chest', b.n, b.tiers); }
    else await this.pickItem('Pick an item', 3, tiersAt(w));
    if (!this.running) return; this.tr.charms = Math.max(this.tr.charms, this.kit.owned.length); this.claim();
  }
  async pickItem(title, n, tiers) {
    const S = this.save, own = this.kit.owned, ids = rollItems(S, this.hero.def.id, this.kit.set, n + (n > 2 && startOn(S, 'slot') ? 1 : 0), tiers); if (!ids.length) return; const skip = Math.round(worth(this.wave) * .025) * 10;
    const { take } = await this.ui.pick({ title, ids, picks: this.kit.has('coupon') ? 2 : 1, skip, own: own.slice(), pot: Math.round(this.pot) }); if (!this.running) return; for (const id of take) this.kit.add(id); if (!take.length) this.pot += skip;
  }
  rerollCost() { return this.freeDeal ? 0 : 40 + this.wave * 10 + this.rerolls * 30; }
  // house jobs finished during the run are paid on the spot
  claim() { const T = this.tr; T.heat = this.bestHeat; for (const j of settle(this.save, T)) { T.pickups.push(j); const r = reward(j); this.ui.toast(`Job done: ${j.name}. ${r.title}`, 'gold'); } }
  // ----------------------------------------------------------------- frame
  sfx(name, at, vol = 1, pitch = 1) {
    if (!at) return this.audio.play(name, { vol, pitch }); const p = this.player, dx = at.x - p.pos.x, dz = at.z - p.pos.z, d = Math.hypot(dx, dz), v = vol / (1 + Math.max(0, d - 3) * .09); if (v < .03) return; this.audio.play(name, { vol: v, pitch, pan: clamp((dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw)) / (d + 2), -1, 1) * .8 });
  }
  addShake(k) { this.shake = Math.min(2, this.shake + k * .5); } shakeAt(at, k) { this.addShake(k * Math.max(0, 1 - Math.hypot(at.x - this.player.pos.x, at.z - this.player.pos.z) / 18)); }
  update(raw) {
    if (!this.running) return; let dt = raw; if (this.slowT > 0) { this.slowT -= raw; const k = this.slowT < .25 ? 1 - (1 - this.slowK) * Math.max(0, this.slowT) / .25 : this.slowK; dt *= k; } if (this.hitstop > 0) { this.hitstop -= raw; dt *= .12; }
    const pdt = this.hitstop > 0 ? dt / .12 * .75 : dt; /* a hit freezes them, not you */ this.time += dt; this.dt = dt; if (this.state !== 'between') this.stats.time += raw; const B = this.buffs, edt = dt * (B.freeze > 0 ? .35 : 1) * (this.kit.has('clock') && this.reloading && this.state === 'fight' ? .3 : 1) * (this.modIs('rush') ? 1.12 : 1) * this.focus(raw) * this.items.time();
    if (this.timers) for (let i = this.timers.length - 1; i >= 0; i--) if ((this.timers[i].t -= raw) <= 0) this.timers.splice(i, 1)[0].f();  if (!this.running) return;
    for (const k of ['dmg', 'speed', 'freeze']) B[k] = Math.max(0, B[k] - dt); if (B.loaded > 0) { B.loaded -= dt; if (B.loaded <= 0) { B.loaded = 0; this.audio.setLoaded(false); this.world.setMood(this.modIs('blackout') || this.modIs('spots') ? 'blackout' : this.boss ? this.show?.tone || 'boss' : 'fight'); this.gun.ammo = 0; this.beginReload(true); } }
    if (this.heat > 1 || this.heatP > 0) { this.heatT -= dt; if (this.heatT <= 0 && this.state === 'fight') { this.heatP = 0; this.heat = Math.max(1, this.heat - 1); this.heatT = 1.1; } } if ((this.chipT -= dt * 1.4) < 0) this.chipPitch = 0; this.magnet = Math.max(0, this.magnet - dt);
    this.updPlayer(pdt, raw); this.updReload(dt); this.updWaves(dt); if (!this.running) return; this.updEnemies(edt); this.show?.update(edt); this.hero.update(dt, raw); this.updSwoosh(); if (this.lanes) for (const L of this.lanes) if (L.m.visible) this.poseLane(L, edt); this.kit.update(dt); this.items.update(dt, raw); this.rooms.update(dt, raw); if (!this.running) return; this.updShots(dt, edt); this.updChips(dt); this.updPickups(dt); for (const m of this.world.machines) if (m.cd > 0) m.cd -= dt; this.world.live?.update(this, dt); this.walk.update(); this.updHud(raw); this.tutorial(raw);
  }
  // time hangs for everyone but you
  focus(raw) { if (!(this.focusT > 0)) return 1; this.focusT -= raw; return 1 - .75 * clamp(this.focusT / .16, 0, 1); }
  /** you slipped through an attack at the last moment. from: where it came from. True when it counted */
  perfect(from) {
    const p = this.player; if (p.dead || this.time < (this.perfT || 0)) return false; this.perfT = this.time + .9; this.items.dodge(from); const X = from?.x, Z = from?.z, big = this.time > (this.perfBig || 0); if (big) { this.perfBig = this.time + 2.5; this.focusT = Math.max(this.focusT || 0, .5); this.zoom = Math.max(this.zoom || 0, .35); p.dashCd += .5; if (this.boss) { this.heal(this.stat.maxHp * .03); this.dumpChips(this.front(v1, 2.5), 6, 2 + this.wave * .4); this.fx.ring(v1.copy(p.pos).setY(p.pos.y + .2), 4, PAL.teal, .35); } }
    this.addHeat(big ? .6 : .35); this.sfx('perfect', null, big ? 1 : .6); this.buzz(18); this.front(v1, 2.5); v1.y += .8; this.fx.text3d(v1, big ? 'Perfect' : 'Slick', PAL.teal); if (from) this.fx.sparkle(v1.copy(p.pos).setY(p.pos.y + 1).lerp(v2.set(X, p.pos.y + 1, Z), Math.min(1, 1.2 / (Math.hypot(X - p.pos.x, Z - p.pos.z) || 1))), PAL.teal); return true;
  }
  // every kill lands. Bigger guests and quick strings land harder
  punch(e, head, kind) {
    const c = e.cfg, t = this.time; if (c.boss || this.quietK) return; this.hitstop = Math.max(this.hitstop, Math.min(.07, .02 + c.cost * .006 + (head ? .014 : 0) + (e.vip ? .015 : 0)));
    this.multi = t < (this.multiT || 0) ? this.multi + 1 : 1; this.multiT = t + 1.1; const n = this.multi, still = this.S.reduceFlash; this.sfx('kill_punch', null, .5 + Math.min(.4, c.cost * .08), 1 + Math.min(5, n - 1) * .06); this.buzz(head || c.cost > 3 ? 18 : 9); this.addShake(.1 + Math.min(.2, c.cost * .04));
    if (n >= 3) { this.sfx('kill_combo', null, .7, scalePitch(n * 2)); if (kind !== 'chain' || n === 3 || n === 5) this.fx.text3d(v1.set(e.pos.x, e.pos.y + e.h + 1, e.pos.z), MULTI[Math.min(6, n)], PAL.mustard); if (!still) this.world.pulse(Math.min(1, .2 * n)); this.addHeat(.15); }
    if (this.state === 'fight' && !this.boss && !this.queue.length && !this.enemies.some(o => !o.dead)) { this.slow(.16, .85); this.zoom = 1; this.sfx('last_kill'); this.buzz(45); } // the last one of the round
  }
  updWaves(dt) {
    if (this.state === 'intro') { this.introT -= dt; if (!this.walk.hold(dt) && this.introT <= 0) { this.state = 'fight'; this.items.emit('round', { w: this.wave }); if (this.pendingMod && !this.mod) this.applyMod(this.pendingMod); this.rooms.fight(); } return; }
    if (this.state !== 'fight') { if (this.state === 'clear' && !this.cine) { this.clearT -= dt; if (this.beat && (this.fxT -= dt) <= 0) { this.fxT = .4; const q = Math.random() * 6.28, r = rnd(3, 11); v4.set(Math.sin(q) * r, rnd(3, 7), Math.cos(q) * r); this.fx.explosion(v4, rnd(2, 3.5), pick([PAL.red, PAL.mustard, PAL.pink, PAL.teal])); this.fx.confetti(v4, 50); this.fx.coinFountain(v4.setY(0), 1.5); this.sfx('explode', v4, .5, rnd(1, 1.5)); this.world.pulse(1); } if (this.clearT <= 0 && !this.rooms.busy && (this.beat || !this.reloading)) { if (this.beat) { this.ride += BAL.ride.end; this.finish(true); } else this.betweenWaves(); } } return; }
    let alive = 0; for (const e of this.enemies) if (!e.dead) alive++;
    // nobody hides at the end of a round: the last few come to you
    if (!this.queue.length && alive && alive <= 3 && !this.boss) for (const e of this.enemies) { if (e.dead || e.cfg.treat || e.held || e.mode === 'cups' || e.type === 'cup' || e.s.data.asleep) continue; const near = e.seen && e.d < 16; e.lost = near ? 0 : (e.lost || 0) + dt; if (e.lost > 6) { e.lost = 0; if (this.teleport(e)) this.sfx('enemy_tp', e.pos); } }
    this.spawnT -= dt; if (this.queue.length && alive < this.maxAlive && this.spawnT <= 0 && !this.show?.game?.quiet) { const q = this.queue.shift(), t = q.replace('+', ''); this.spawn(t); this.spawnT = ENEMIES[t].boss ? 6 : this.boss ? 3.2 : q !== t ? .16 : BAL.gap(this.wave) * (alive < 3 ? .4 : 1); }
    else if (!this.queue.length && !alive) { this.state = 'clear'; this.clearT = this.beat ? 4.5 : 2.1; this.magnet = 3; if (this.beat) { this.fxT = 0; this.sfx('mega'); this.magnet = 8; for (const s of this.shots) s.life = 0; return; } if (this.slowT <= 0) this.slow(.35, .7); if (this.wave > 3 && !this.tr.waveHurt && !bossAt(this.wave)) this.tr.clean++; this.claim(); this.rooms.cleared(); this.kit.onClear(); this.sfx('wave_clear'); if (!this.cine) this.ui.announce('Wave ' + this.wave + ' cleared', '', 'good'); this.audio.setIntensity(.2); for (const s of this.shots) s.life = 0; }
  }
  updEnemies(dt) {
    const p = this.player.pos; this.space.flood(p.x, p.z, this.player.grounded ? this.player.pos.y : Math.max(0, this.player.pos.y - .5)); const E = this.enemies, head = this.modIs('heads') ? 1.9 : 1;
    for (let i = E.length - 1; i >= 0; i--) { const e = E[i]; if (e.dead) { e.deadT += dt; if (!e.cfg.boss) { const q = Math.exp(-5 * dt); e.vel.x *= q; e.vel.z *= q; const x = e.pos.x + e.vel.x * dt, z = e.pos.z + e.vel.z * dt; if (this.space.hgt[this.space.idx(x, z)] <= e.pos.y + .3) { e.pos.x = x; e.pos.z = z; } } const T = e.cfg.boss ? e.deathT || 1.6 : .5; if (e.cfg.boss) this.cine?.run?.(dt); if (e.deadT > T) { this.freeEnemy(e); E.splice(i, 1); continue; } e.s.mode = 'dead'; e.s.p = Math.min(1, e.deadT / T); this.sync(e, dt); continue; }
      if (e.gold > 0) { e.gold -= dt; if ((e.goldT -= dt) <= 0) { e.goldT = .22; this.fx.sparkle(v1.set(e.pos.x + rnd(-.4, .4), e.pos.y + e.h * rnd(.2, 1), e.pos.z + rnd(-.4, .4)), PAL.mustard); } e.vel.x = e.vel.z = 0; e.model.root.position.copy(e.pos); if (e.gold <= 0) this.kit.ungild(e); if (e.dmgT > 0 && (e.dmgT -= dt) <= 0 && e.dmgAcc >= 1) { this.fx.damageNumber(v1.set(e.pos.x, e.pos.y + e.h + .1, e.pos.z), Math.round(e.dmgAcc), 'normal'); e.dmgAcc = 0; } continue; }
      if (e.ice > 0) { e.vel.x = e.vel.z = 0; e.hurt = Math.max(0, e.hurt - dt * 7); e.model.root.position.set(e.pos.x + (e.ice < .5 ? Math.sin(e.ice * 70) * .05 : 0), e.pos.y, e.pos.z); if (e.dmgT > 0 && (e.dmgT -= dt) <= 0 && e.dmgAcc >= 1) { this.fx.damageNumber(v1.set(e.pos.x, e.pos.y + e.h + .1, e.pos.z), Math.round(e.dmgAcc), 'normal'); e.dmgAcc = 0; } continue; }
      if (e.dance > 0) { e.dance -= dt; e.vel.x = e.vel.z = 0; e.yaw += dt * 7; e.model.root.position.set(e.pos.x, e.pos.y + Math.abs(Math.sin(e.dance * 9)) * .35, e.pos.z); e.model.root.rotation.set(0, e.yaw, Math.sin(e.dance * 9) * .25); if (e.dance <= 0) e.model.root.rotation.z = 0; continue; }
      e.spawnT += dt * (e.cfg.boss ? this.cine ? 1.06 / this.cine.T : .8 : 1.8); e.speed = e.cfg.speed * (e.cfg.boss ? 1.1 : 1 + Math.min(.45, this.wave * .018)) * (this.modIs('rush') ? 1.25 : 1) * (e.shock > 0 ? .6 : 1) * (1 - .55 * Math.min(1, e.frost || 0)) * (this.modIs('blackout') ? .9 : 1) * (e.vip === 'fast' ? 1.35 : 1) * (this.stake > 1 && !e.cfg.boss ? 1.12 : 1) * this.rooms.pace(e); e.dmg = e.cfg.dmg * (e.vip === 'tough' ? 1.2 : 1); e.shock = Math.max(0, e.shock - dt * 2); e.hurt = Math.max(0, e.hurt - dt * 7);
      if (e.spawnT > 1) think(e, this, dt); if (e.dead) continue;
      for (let j = i - 1; j >= 0; j--) { const o = E[j]; if (o.dead || o.hover !== e.hover || o.held || e.held) continue; const dx = e.pos.x - o.pos.x, dz = e.pos.z - o.pos.z, m = e.r + o.r, d2 = dx * dx + dz * dz; if (d2 < m * m && d2 > 1e-5) { const d = Math.sqrt(d2), k = (m - d) / d * .5, w = e.cfg.boss ? 0 : o.cfg.boss ? 2 : 1; e.pos.x += dx * k * w; e.pos.z += dz * k * w; if (!o.cfg.boss) { o.pos.x -= dx * k * (2 - w); o.pos.z -= dz * k * (2 - w); } } }
      { const dx = e.pos.x - p.x, dz = e.pos.z - p.z, m = e.r + (e.cfg.boss ? 1.25 : .6), d = Math.hypot(dx, dz); if ((!e.hover || e.cfg.boss) && d < m && d > .01 && e.dy < 1.6) { e.pos.x = p.x + dx / d * m; e.pos.z = p.z + dz / d * m; } }
      if (e.hover) { e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt; const b = this.world.bounds; e.wall = false; if (e.pos.x < b.minX + 1 || e.pos.x > b.maxX - 1 || e.pos.z < b.minZ + 1 || e.pos.z > b.maxZ - 1) { e.wall = true; e.pos.x = clamp(e.pos.x, b.minX + 1, b.maxX - 1); e.pos.z = clamp(e.pos.z, b.minZ + 1, b.maxZ - 1); } if (this.walk.on && this.space.pushOut(e.pos, e.r + .1, e.h)) e.wall = true; } else this.space.move(e, Math.min(e.r, .8), Math.min(e.h, 2), this.gravity, dt);
      if (!Number.isFinite(e.pos.x + e.pos.y + e.pos.z)) { const s = this.spawnPoint(); e.pos.set(s.x, 0, s.z); e.vel.set(0, 0, 0); }
      if (e.burnT > 0) { e.burnT -= dt; e.burnTick -= dt; e.fireT = (e.fireT || 0) - dt; if (e.fireT <= 0) { e.fireT = .1; this.fx.fire(v1.set(e.pos.x + rnd(-.3, .3), e.pos.y + e.h * rnd(.3, .8), e.pos.z + rnd(-.3, .3)), e.cfg.boss ? 1.6 : .8); } if (e.burnTick <= 0) { e.burnTick = .3; this.damage(e, e.burn * .16, 'burn'); if (e.dead) continue; } if (e.burnT <= 0) e.burn = 0; }
      if (e.dmgT > 0) { e.dmgT -= dt; if (e.dmgT <= 0 && e.dmgAcc >= 1) { this.fx.damageNumber(v1.set(e.pos.x + rnd(-.25, .25), e.pos.y + e.h + .1, e.pos.z), Math.round(e.dmgAcc), numKind(e)); e.dmgAcc = 0; } }
      const s = e.s; s.speed = Math.hypot(e.vel.x, e.vel.z); s.mode = e.mode === 'move' ? (s.speed > .3 ? 'move' : 'idle') : e.mode; s.p = Math.min(1, e.st / e.stT); s.hp = Math.max(0, e.hp / e.maxHp); s.hurt = e.hurt * (e.cfg.boss ? .35 : .65); s.spawn = Math.min(1, e.spawnT); s.burn = e.burnT > 0 && !e.dead ? e.cfg.boss ? .25 : 1 : 0; s.shock = e.shock; s.air = !e.grounded; const hk = e.model.head.scale.x + (head - e.model.head.scale.x) * Math.min(1, dt * 6); e.model.head.scale.setScalar(hk); this.sync(e, dt); }
    let n = 0; const S = this.shadow; for (const e of E) if (n < 90 && e.spawnT > .3 && !(e.dead && e.deadT > .3)) { S[n * 4] = e.pos.x; S[n * 4 + 1] = this.space.groundAt(e.pos.x, e.pos.z, .2, e.pos.y) + .03; S[n * 4 + 2] = e.pos.z; S[n * 4 + 3] = e.r * (e.hover ? .9 : 1.25); n++; } for (const k of this.pickups) if (n < 95) { S[n * 4] = k.x; S[n * 4 + 1] = k.y + .03; S[n * 4 + 2] = k.z; S[n * 4 + 3] = .4; n++; } this.fx.setShadows(S, n);
  }
  sync(e, dt) { e.s.t += dt; const r = e.model.root; r.position.copy(e.pos); r.rotation.y = e.yaw; const wob = (e.open > 0 || e.daze > 0) && !e.dead && !e.s.data.piglet ? 1 : 0; e.wob = (e.wob || 0) + (wob - (e.wob || 0)) * Math.min(1, dt * 6); if (e.cfg.boss) { r.rotation.z = Math.sin(this.time * 5) * .13 * e.wob; r.rotation.x = Math.cos(this.time * 4) * .08 * e.wob; const k = e.size || 1; e.k += (k - e.k) * Math.min(1, dt * 2.5); r.scale.setScalar(e.k); e.h = e.cfg.height * e.k; e.r = e.cfg.radius * e.k; e.s.data.stun = wob; } else this.lean(e, r, dt);
    // near ones move on every other frame, far ones less often. A little stagger keeps the cost level
    e.acc = (e.acc ?? 1) + dt; const near = (e.d || 0) < 13 || e.cfg.boss; if (e.acc >= (near ? 1 / 32 : 1 / 20) || e.lastMode !== e.s.mode) { e.model.animate(Math.min(.1, e.acc), e.s); e.acc = 0; e.lastMode = e.s.mode; } }
  // whole-body weight: lean into speed, rock away from hits, squash on landing, topple the way they were shot
  lean(e, r, dt) {
    const L = e.L ||= { x: 0, z: 0, vx: 0, vz: 0, px: 0, pz: 0, q: 0, vq: 0, air: false, wx: 0, wz: 0 }; if (dt <= 0) return; const h = Math.min(dt, .033), sn = Math.sin(e.yaw), cs = Math.cos(e.yaw), K = e.type === 'bouncer' ? .5 : 1;
    L.wx += (clamp((e.vel.x - L.px) / h, -30, 30) - L.wx) * Math.min(1, h * 8); L.wz += (clamp((e.vel.z - L.pz) / h, -30, 30) - L.wz) * Math.min(1, h * 8); L.px = e.vel.x; L.pz = e.vel.z;
    if (e.hx || e.hz) { L.vx += e.hx * 3.4 * K; L.vz += e.hz * 3.4 * K; L.vq -= Math.min(3, Math.hypot(e.hx, e.hz) * 1.3); e.hx = e.hz = 0; }
    const f = e.dead || e.hover ? 0 : clamp(((e.d || 9) - 1.2) * .8, 0, 1), tx = clamp(e.vel.x * .012 + L.wx * .006, -.2, .2) * f * K, tz = clamp(e.vel.z * .012 + L.wz * .006, -.2, .2) * f * K; if (e.dead) { const q = clamp(e.deadT * 3.2, 0, 1) * .5, l = Math.hypot(e.vel.x, e.vel.z); if (l > .4) { L.vx += e.vel.x / l * q * 40 * h; L.vz += e.vel.z / l * q * 40 * h; } }
    L.vx += (tx - L.x) * 150 * h; L.vz += (tz - L.z) * 150 * h; const c = Math.exp(-13 * h); L.vx *= c; L.vz *= c; L.x = clamp(L.x + L.vx * h, -.7, .7); L.z = clamp(L.z + L.vz * h, -.7, .7);
    const air = !e.grounded && !e.hover; if (L.air && !air) L.vq -= 3.2; L.air = air; L.vq += -L.q * 260 * h; L.vq *= Math.exp(-14 * h); L.q = clamp(L.q + L.vq * h, -.28, .28);
    // lean is in world space; turn it into the body's own pitch and roll
    r.rotation.order = 'YXZ'; r.rotation.x = L.x * sn + L.z * cs; r.rotation.z = -(L.x * cs - L.z * sn); const y = 1 + L.q, w = 1 / Math.sqrt(y); r.scale.set(w * e.k, y * e.k, w * e.k);
  } // the film grain still runs on twos; the people do not
  updPlayer(dt, raw) {
    const p = this.player, I = this.input, st = I.st, cam = this.camera; I.poll(raw); if (I.take('pause') && st.active) { this.onPause(); return; } this.cine?.hold(st);
    if (p.dead) { p.deadT += raw; p.eye += (.35 - p.eye) * Math.min(1, raw * 4); }
    // look
    let lx = st.lookX, ly = st.lookY; st.lookX = st.lookY = 0; const touch = st.device === 'touch', A = this._ay ||= { dy: 0, dp: 0 }; v3.set(p.pos.x, p.ey === undefined ? p.pos.y + p.eye : p.ey + p.eye - (p.crouch || 0), p.pos.z);
    A.dy = -lx; A.dp = ly * (this.S.invertY ? 1 : -1); if (st.active && raw > 0 && !this.cine) this.aimHelp(raw, A, v3); p.yaw += A.dy; p.pitch = clamp(p.pitch + A.dp, -1.45, 1.45);
    // move: quick to start, quicker to stop, and speed above a run is carried instead of thrown away
    const sp = 6.3 * this.stat.speed * (this.buffs.speed > 0 ? 1.4 : 1) * (this.buffs.loaded > 0 ? 1.12 : 1), sn = Math.sin(p.yaw), cs = Math.cos(p.yaw), mx = p.dead ? 0 : st.mx, mz = p.dead ? 0 : st.mz, wx = (mx * cs + mz * sn) * sp, wz = (-mx * sn + mz * cs) * sp; p.slideT = Math.max(0, (p.slideT || 0) - dt); if (!p.slideArm || (p.slideArm -= dt) < 0) p.slideArm = 0;
    if (p.dashT > 0) { p.dashT = Math.max(0, p.dashT - dt); const u = p.dashT / DASH.t, w = Math.hypot(wx, wz); if (w > 1) { const q = Math.min(1, dt * 3.5); p.dx += (wx / w - p.dx) * q; p.dz += (wz / w - p.dz) * q; const n = Math.hypot(p.dx, p.dz) || 1; p.dx /= n; p.dz /= n; } const q = DASH.end + (DASH.top - DASH.end) * u * u * (3 - 2 * u); p.vel.x = p.dx * q; p.vel.z = p.dz * q; if (p.dashT <= 0) { if (p.grounded) p.slideT = DASH.slide; else p.slideArm = .5; } }
    else { const now = Math.hypot(p.vel.x, p.vel.z), want = Math.hypot(wx, wz), with_ = want > .5 && now > .5 ? (p.vel.x * wx + p.vel.z * wz) / (now * want) : 0, fast = now > Math.max(sp, 1) * 1.02;
      const k = p.slideT > 0 ? 3.2 : p.grounded ? (want < .1 ? 24 : with_ < 0 ? 22 : fast ? 9 : 19) : want < .1 ? 1.6 : fast && with_ > .3 ? 1.1 : 7.5, ex = wx - p.vel.x, ez = wz - p.vel.z, e = Math.hypot(ex, ez), stp = Math.min(e, e * (1 - Math.exp(-k * dt)) + (p.grounded && p.slideT <= 0 ? 16 : 3) * dt); if (e > 1e-4) { p.vel.x += ex / e * stp; p.vel.z += ez / e * stp; } }
    p.inv = Math.max(0, p.inv - dt); p.coyote = p.grounded ? .11 : p.coyote - dt; p.jumpBuf -= dt; if (I.take('jump')) p.jumpBuf = .16; if (p.jumpBuf > 0 && p.coyote > 0 && !p.dead) { const leap = p.dashT > 0 || p.slideT > .06; p.vel.y = this.modIs('moon') ? 6.4 : 7.9; p.grounded = false; p.coyote = p.jumpBuf = 0; p.rise = .2; if (leap) { const n = Math.hypot(p.vel.x, p.vel.z) || 1, q = Math.max(n, 11.5) / n; p.vel.x *= q; p.vel.z *= q; p.slideT = 0; this.fovK = Math.max(this.fovK, .7); this.sfx('dash', null, .3, 1.35); } this.sfx('jump', null, .5, leap ? 1.12 : 1); this.vmPunch(0, -.35, .1, -.9, 0, 0); this.items.jump(); this.did('jump'); } else if (p.jumpBuf > 0 && !p.grounded && p.coyote <= 0 && this.kit.airJump()) p.jumpBuf = 0;
    if (p.dashes < this.stat.dashMax) { p.dashCd += dt / 1.9 * this.compMul.dash; if (p.dashCd >= 1) { p.dashCd = 0; p.dashes++; } } else p.dashCd = 0; p.dashes = Math.min(p.dashes, this.stat.dashMax);
    // a dash remembers when it was pressed and which way the stick pointed, so it is never lost
    if (I.take('dash')) { p.dashBuf = .3; p.bx = st.dashX; p.bz = st.dashZ; st.dashX = null; } else p.dashBuf = Math.max(0, (p.dashBuf || 0) - raw);
    if (p.dashBuf > 0 && p.dashes > 0 && p.dashT <= 0 && !p.dead) { p.dashBuf = 0; p.dashes--; p.dashT = DASH.t; p.slideT = 0; p.slideArm = 0; this.stepUp = this.time + 2; const b = p.bx != null && Math.hypot(p.bx, p.bz) > .25, qx = b ? (p.bx * cs + p.bz * sn) * sp : wx, qz = b ? (-p.bx * sn + p.bz * cs) * sp : wz, l = Math.hypot(qx, qz), ux = l > .5 ? qx / l : -sn, uz = l > .5 ? qz / l : -cs; p.dx = ux; p.dz = uz; p.vel.x = ux * DASH.top; p.vel.z = uz * DASH.top; { const f = -(ux * sn + uz * cs), l2 = ux * cs - uz * sn; this.vmPunch(-l2 * .9, -.15, f * 1.1, f * .5, -l2 * 1.2, -l2 * 2.2); } if (p.vel.y < 1) p.vel.y = Math.max(p.vel.y, 0); this.sfx('dash', null, .7); this.lineT = .045; this.fovK = 1; this.hero.onDash(); this.items.dash(); this.did('dash'); if (this.has('C12')) for (const e of [...this.enemies]) if (!e.dead && e.d < 4) this.damage(e, 55 * this.dmgMul(), 'normal'); }
    // hold jump to float a little higher; hang at the top, drop with some weight
    p.rise = p.vel.y > 0 && st.jumpHeld ? Math.max(0, (p.rise || 0) - dt) : 0; p.climb = !p.dead && (mx || mz) ? 1 : 0; p.climbed = Math.max(0, (p.climbed || 0) - dt); const G0 = this.gravity, grav = p.dashT > 0 && p.vel.y <= 0 ? 0 : G0 * (p.rise > 0 ? .55 : Math.abs(p.vel.y) < 1.3 ? .8 : p.vel.y < 0 ? 1.3 : 1);
    const land = this.space.move(p, .38, 1.75, grav, dt); if (p.climbed > .28) { this.vmPunch(-.2, -.9, .2, -1.6, 0, .9); this.sfx('step', null, .4, .8); } if (p.grounded && p.slideArm > 0) { p.slideArm = 0; if (Math.hypot(p.vel.x, p.vel.z) > sp * 1.02) p.slideT = DASH.slide; } if (land > 3) this.items.land(land); if (land > 1) this.vmPunch(0, -Math.min(1.7, land * .15), 0, -Math.min(1.4, land * .11), 0, 0); if (p.grounded && this.kit.air) this.kit.onLand(Math.max(land, 3)); if (land > 3) { p.land = Math.min(1, land / 12); this.sfx('land', null, clamp(land / 14, .15, .7)); }
    if (p.grounded) for (const a of this.world.pads) if (Math.hypot(p.pos.x - a.x, p.pos.z - a.z) < a.r) { p.vel.y = a.power * (this.modIs('moon') ? .72 : 1); p.grounded = false; p.coyote = 0; this.sfx('pad'); this.fx.ring(v1.set(a.x, p.pos.y + .1, a.z), 1.6, PAL.teal, .4); }
    const v = Math.hypot(p.vel.x, p.vel.z); if (p.slideT > 0 && p.grounded) { if ((this.slideFx = (this.slideFx || 0) - dt) <= 0) { this.slideFx = .05; this.fx.smoke(v1.set(p.pos.x - p.vel.x * .04, p.pos.y + .1, p.pos.z - p.vel.z * .04), .45); } } else if (p.grounded && v > 1) { p.bob += dt * v * 1.55; p.stepT -= dt * v; if (p.stepT < 0) { p.stepT = 2.5; this.sfx('step', null, .22, rnd(.9, 1.1)); } }
    if (this.lineT > 0 && (this.lineT -= raw) <= 0 && v > 13) this.fx.dashLines(this.S.reduceFlash ? .4 : .85); // only when you really move
    // fire. The camera moves first: shots go where you look now, not where you looked a frame ago
    cam.position.set(p.pos.x, p.ey === undefined ? p.pos.y + p.eye : p.ey + p.eye - (p.crouch || 0), p.pos.z); cam.rotation.set(p.pitch + (this.kP || 0), p.yaw + (this.kY || 0), p.lean || 0, 'YXZ'); cam.updateMatrixWorld(); v3.copy(cam.position); const d = this._ld ||= V(), cp = Math.cos(p.pitch); d.set(-Math.sin(p.yaw) * cp, Math.sin(p.pitch), -Math.cos(p.yaw) * cp);
    this.fireCd = (this.fireCd || 0) - dt; const g = this.gun; let want = false; if (st.active && !p.dead && this.state !== 'between' && !this.cine) { want = g.cfg.auto || this.buffs.loaded > 0 ? st.fire : st.firePressed || (st.fire && this.fireCd < -.09); if (touch && this.S.autoFire && !want) want = this.auto(v3, d, g, dt); }
    if (want && this.fireCd <= 0) { if (g.ammo > 0 || this.buffs.loaded > 0) { if (!this.reloading) { this.fire(); st.firePressed = false; } } else { if (!this.reloading) this.beginReload(); st.firePressed = false; } } if (st.firePressed && this.fireCd < -.2) st.firePressed = false;
    if (this.echoT > 0) { this.echoT -= dt; if (this.echoT <= 0) { this.sfx('shot_' + g.id, null, .5, 1.2); this.recoil = 1; this.echoing = true; this.volley(g.cfg, g); this.echoing = false; } } if (this.autoRl > 0) { this.autoRl -= dt; if (this.autoRl <= 0 && g.ammo <= 0) this.beginReload(); }
    st.spinning = this.reloading; if (I.take('reload')) { if (this.reloading && this.rlT <= .12 && !this.hero.def.deck) this.tapQ = .2; else { this.tapReload(); this.did('reload'); } } else if (this.tapQ > 0 && (this.tapQ -= raw, !this.reloading || this.rlT > .12)) { this.tapQ = 0; if (this.reloading) this.tapReload(); } if (I.take('swap')) this.swap(); if (I.take('use')) this.rooms.use() || this.useMachine();
    // camera
    this.spread = Math.max(0, (this.spread || 0) - dt * 3.2); this.kickP *= Math.exp(-raw * 9); this.kickY = (this.kickY || 0) * Math.exp(-raw * 9); this.recoil = Math.max(0, this.recoil - dt * (g.cfg.melee ? SWING.rate * this.stat.rate : Math.min(9, g.cfg.rpm / 60 * .95 + 2))); this.shake = Math.max(0, this.shake - raw * 2.6); p.land = Math.max(0, p.land - raw * 5); this.fovK = Math.max(0, this.fovK - raw * 4);
    const K = this.S.shake, calm = Math.min(1, K), gr = p.grounded && !p.dead, ease = (a, b, k) => a + (b - a) * (1 - Math.exp(-k * raw));
    p.ey = p.ey === undefined || Math.abs(p.ey - p.pos.y) > 1.6 ? p.pos.y : gr || p.climbed > 0 ? ease(p.ey, p.pos.y, 17) : ease(p.ey, p.pos.y, 60); const sh = this.shake * this.shake * .035 * K, T = performance.now() * .001;
    p.walk = ease(p.walk || 0, gr && p.slideT <= 0 && p.dashT <= 0 ? Math.min(1.1, v / 6.3) : 0, 9); p.crouch = ease(p.crouch || 0, p.dashT > 0 && gr ? .16 : p.slideT > 0 && gr ? .42 : 0, p.slideT > 0 || p.dashT > 0 ? 15 : 10); p.dip = ease(p.dip || 0, p.land, 26);
    // the camera's own weight: a step every half cycle, a lean into strafes and slides, kicks with a short attack
    const side = p.vel.x * cs - p.vel.z * sn, fwd = -(p.vel.x * sn + p.vel.z * cs); p.lean = ease(p.lean || 0, -clamp(side / 6.3, -1.6, 1.6) * .019 * calm - (p.slideT > 0 && gr ? .035 * calm : 0), 9); this.kP = ease(this.kP || 0, this.kickP, 45); this.kY = ease(this.kY || 0, this.kickY, 45);
    const bobY = Math.sin(p.bob * 2) * .024 * p.walk * calm, bobX = Math.cos(p.bob) * .014 * p.walk * calm;
    cam.position.set(p.pos.x + cs * bobX, p.ey + p.eye + bobY - p.dip * .17 - p.crouch, p.pos.z - sn * bobX);
    cam.rotation.set(p.pitch + this.kP + Math.sin(T * 61) * sh, p.yaw + this.kY + Math.sin(T * 53 + 1) * sh, p.lean + Math.cos(p.bob) * .0022 * p.walk * calm + Math.sin(T * 47 + 2) * sh * .8 + (p.dead ? Math.min(1, p.deadT * 1.5) * .5 : 0), 'YXZ'); cam.updateMatrixWorld(); this.cine?.frame(raw);
    const still = this.S.reduceFlash ? .35 : 1; this.fovS = ease(this.fovS || 0, (this.fovK * 9 + (p.slideT > 0 ? 3 : 0) + clamp((v - 6.6) * .7, 0, 3)) * still, this.fovK > .6 ? 24 : 9);
    this.fovB = (this.fovB || 0) + ((this.boss && !this.boss.dead ? 1.01 : 0) - (this.fovB || 0)) * Math.min(1, raw * 1.6); this.fovL = ease(this.fovL || 0, this.buffs.loaded > 0 ? 5 : 0, 6); this.zoom = Math.max(0, (this.zoom || 0) - raw * 1.5); this.zoomS = ease(this.zoomS || 0, this.zoom, 16); this.fovAdd = this.fovS + this.fovL - this.zoomS * 9 * calm + (this.cine?.fov || 0);
    this.poseVM(raw, { lx, ly, side, fwd, sp: v }); const r = this.vm.root;
    if (g.cfg.melee && !g.cfg.own && this.recoil > 0) { const w = swing(1 - this.recoil), h = this._sh ||= V(), f = this._sf ||= V(), up = this._su ||= V(), M = this._sm ||= new THREE.Matrix4(), Q = this._sq ||= new THREE.Quaternion(); this.swingAt(w.q, h, f, up); f.negate(); M.makeBasis(v1.crossVectors(up, f).normalize(), up, f); r.quaternion.slerp(Q.setFromRotationMatrix(M), w.env); r.position.lerp(h, w.env); } if (g.cfg.melee && !g.cfg.own && this.recoil > 0) { const u = 1 - this.recoil, f = Math.sin(clamp((u - .42) / .58, 0, 1) * Math.PI), S = this._spr; r.position.x += S.x[0] * .8 - (this.swS || 1) * .035 * f; r.position.y -= .045 * f; r.rotation.z += S.x[5] * .8; }
    const a = this._as ||= {}; a.t = this.time; a.recoil = this.recoil; a.reload = this.reloading ? Math.min(1, this.rlT / 1.6 * this.rlSpeed) : -1; a.bobX = 0; a.bobY = 0; a.ammo = g.ammo / g.max; a.loaded = this.buffs.loaded > 0; a.g = this; this.vm.animate(dt, a);
  }
  // ---- the thing in your hands hangs on six damped springs. Every hero's weapon gets this for free.
  // punch: sudden velocity on x, y, z (hands) and pitch, yaw, roll. Units are roughly "metres per second" for the hands
  vmPunch(x, y, z, rx, ry, rz) { const s = this._spr ||= SPR(), v = s.v; v[0] += x; v[1] += y; v[2] += z; v[3] += rx; v[4] += ry; v[5] += rz; }
  poseVM(raw, m) {
    const p = this.player, g = this.gun, S = this._spr ||= SPR(), t = S.t, r = this.vm.root, b = this.vmBase, R0 = this.vmRot, K = Math.min(1, this.S.shake + .25), inv = 1 / Math.max(raw, 1 / 240), lx = clamp(m.lx * inv, -9, 9), ly = clamp(m.ly * inv, -7, 7), busy = this.recoil > 0 || this.reloading || this.swapT > 0;
    S.ax += (clamp(m.side - S.ps, -3, 3) - S.ax) * Math.min(1, raw * 14); S.az += (clamp(m.fwd - S.pf, -3, 3) - S.az) * Math.min(1, raw * 14); S.ps = m.side; S.pf = m.fwd; // how hard you are changing speed
    S.quiet = busy ? 0 : S.quiet + raw; const run = p.grounded && S.quiet > .35 ? clamp((m.sp - 5.2) / 1.6, 0, 1) : 0, slide = p.slideT > 0 && p.grounded ? 1 : 0, sx = clamp(m.side / 6.3, -1.6, 1.6), air = p.grounded ? 0 : clamp(-p.vel.y * .0045, -.035, .045);
    t[0] = clamp(-lx * .0075, -.05, .05) - sx * .008 - S.ax * .010; t[1] = clamp(ly * .006, -.038, .038) + air - run * .010 - slide * .020; t[2] = S.az * .016 + (p.dashT > 0 ? .035 : 0) + run * .012;
    t[3] = clamp(ly * .011, -.07, .07) + air * 1.4 - run * .030 + S.az * .02; t[4] = clamp(-lx * .013, -.09, .09) + run * .045; t[5] = clamp(lx * .012, -.09, .09) - sx * .050 + run * .050 + slide * .20;
    const N = Math.max(1, Math.ceil(raw / .009)), h = raw / N; for (let i = 0; i < N; i++) for (let k = 0; k < 6; k++) { S.v[k] += ((t[k] * (k < 3 ? K : K)) - S.x[k]) * (k < 3 ? 210 : 170) * h; S.v[k] *= Math.exp(-(k < 3 ? 19 : 15.5) * h); S.x[k] += S.v[k] * h; }
    for (let k = 0; k < 6; k++) { const c = k < 3 ? .13 : .42; if (!(Math.abs(S.x[k]) < c)) { S.x[k] = Number.isFinite(S.x[k]) ? Math.sign(S.x[k]) * c : 0; S.v[k] = 0; } }
    // walk: the hands swing a figure of eight and drop on each foot
    const w = p.walk * (1 + run * .35), c1 = Math.cos(p.bob), s1 = Math.sin(p.bob), drop = Math.pow(Math.abs(s1), 1.5), x = S.x, dead = p.dead ? p.deadT * .5 : 0;
    // swap: the old one is gone by now, the new one swings up from the hip, rolls and settles a touch past its mark
    this.swapT = Math.max(0, this.swapT - raw * 2.9); const u = 1 - this.swapT, out = this.vmOut ? 1 : 0, q = clamp((u - .30) / .70, 0, 1), o = 1 - q, back = this.swapT > 0 ? 1 - (1 + 2.3 * -o * o * o + 1.3 * o * o) : 0; if (this.vmOut) { const f = clamp(u / .30, 0, 1); this.vmOut.root.position.set(b.x - .04 * f, b.y - .52 * f * f, b.z + .05 * f); this.vmOut.root.rotation.set(R0.x - 1.0 * f * f, R0.y + .5 * f, R0.z + .6 * f); if (f >= 1) this.dropOut(); } r.visible = !this.vmOut;
    r.position.set(b.x + x[0] + c1 * .012 * w + back * .06, b.y + x[1] - drop * .013 * w - p.dip * .030 - back * .40 - dead, b.z + x[2] + back * .05);
    r.rotation.set(R0.x + x[3] - drop * .012 * w - back * 1.05, R0.y + x[4] + c1 * .010 * w - back * .35, R0.z + x[5] + c1 * .016 * w + back * .95 + p.lean * 1.2);
  }
  dropOut() { if (!this.vmOut) return; this.vmOut.root.visible = true; if (this.vmOut !== this.vm) this.vmRoot.remove(this.vmOut.root); this.vmOut = null; }
  did(k) { (this.done ||= {})[k] = true; if (!this.over && k === 'reload' && this.reloading) this.done.stop = (this.done.stop || 0) + 1; }
  tutorial(dt) {
    if (this.tut >= 99) return; const t = this.input.st.device === 'touch', p = this.player; this.tutT += dt; this.done ||= {}; if (this.tut === 0) this.tut0 ||= { x: p.pos.x, z: p.pos.z };
    const steps = [[t ? 'Drag on the left to walk' : 'Walk with W A S D', () => Math.hypot(p.pos.x - this.tut0.x, p.pos.z - this.tut0.z) > 2.5], [t ? 'Drag on the right to aim. It fires by itself' : 'Aim with the mouse, click to shoot', () => this.stats.kills > 0], [t ? 'Tap the reels to reload' : 'Press R to spin the reels', () => this.gun.cfg.melee || this.done.reload && this.tutT > .3], [t ? 'Tap to stop each reel' : 'Press R to stop each reel', () => (this.done.stop || 0) >= 3 || this.tutT > 14], ['Matching symbols load better shots', () => this.tutT > 5], [t ? 'Dash goes through attacks' : 'Shift dashes through attacks', () => (this.done.dash && this.tutT > 1) || this.tutT > 12]];
    if (this.tut >= steps.length) { this.tut = 99; this.save.tutorial = true; this.persist(); this.tutMsg = null; return; } this.tutMsg = steps[this.tut][0]; if (steps[this.tut][1]()) { this.tut++; this.tutT = 0; this.done = {}; this.sfx('ui_tap', null, .5, 1.3); }
  }
  /** one short line, the first time ever */
  once(k, text, tone = 'gold') { const m = this.save.met ||= {}; if (m[k]) return false; m[k] = 1; this.persist(); this.ui.toast(text, tone); return true; }
  // is it outside the picture right now
  offView(e) { const p = this.player, c = this.camera, x = e.pos.x - p.pos.x, z = e.pos.z - p.pos.z, d = Math.hypot(x, z) || 1, f = -(x * Math.sin(p.yaw) + z * Math.cos(p.yaw)) / d; return f < Math.cos(Math.min(1.4, Math.atan(Math.tan(c.fov * Math.PI / 360) * c.aspect) * .92)); }
  // an arrow for every swing that starts where you cannot see it. The three nearest
  warnings(h) {
    const W = h.warn ||= [{ on: 0, a: 0 }, { on: 0, a: 0 }, { on: 0, a: 0 }], p = this.player; for (const q of W) q.on = 0; if (p.dead) return; let n = 0;
    for (const e of this.enemies) { if (n > 2) break; if (e.dead || e.cfg.boss || !e.cfg.dmg || e.d > 24 || !(e.mode === 'windup' || e.mode === 'attack' && (e.type === 'roly' || e.next === 'charge')) || !this.offView(e)) continue; const q = W[n++]; q.on = 1; q.a = Math.PI - (Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z) - p.yaw); }
  }
  updHud(raw) {
    const h = this.hud, p = this.player, g = this.gun, m = this.nearMachine(); h.hp = Math.max(0, p.hp); h.maxHp = this.stat.maxHp; h.pot = Math.round(this.pot); h.ride = this.ride; h.heat = this.heat; h.heatFrac = this.heat >= 10 ? 1 : this.heatP; h.wave = this.wave; this.hushT = this.state === 'fight' ? (this.hushT || 0) + raw : 0; h.hush = this.hushT > 5; let n = this.queue.length; for (const e of this.enemies) if (!e.dead && e.type !== 'cup') n++; h.left = n; this.warnings(h); h.ammo = g.ammo; h.mag = g.max; h.reloading = this.reloading; const L = this.buffs.loaded > 0; for (const k in h.effects) h.effects[k] = this.reloading ? 0 : L ? Math.max(2, g.eff[k]) : g.eff[k]; h.loaded = L ? this.buffs.loaded / this.buffs.loadedMax : 0;
    if (this.boss) { h.boss = this._bh ||= {}; h.boss.name = this.boss.cfg.name; h.boss.text = this.show?.text || ''; h.boss.cue = this.boss.open > 0 || !(this.time < this.boss.cueT) ? '' : this.boss.cue || ''; h.boss.guard = !!this.boss.guard; h.boss.open = this.boss.open > 0; h.boss.frac = Math.max(0, this.boss.hp / this.boss.maxHp); } else h.boss = null; h.spread = 5 + (this.spread || 0) * 13 + g.cfg.spread * 260; h.dash = p.dashes + p.dashCd; h.dashMax = this.stat.dashMax; h.second = this.slots[1] ? (this._sec ||= {}, this._sec.id = this.slots[this.cur ^ 1].id, this._sec.name = this.slots[this.cur ^ 1].cfg.name, this._sec) : null; const rp = this.rooms.prompt; h.canUse = (!!m || !!rp) && this.state !== 'between';
    h.prompt = rp || (m ? `${this.input.st.device === 'touch' ? 'Pull' : 'E: pull'} the lever for ${this.machineCost(m)}` : (this.state === 'fight' && this.tutMsg) || this.walk.line || null); h.near = this.state === 'clear' && !!rp; h.way = this.walk.hud; h.heroId = this.hero.def.id; this.hero.hud(h); h.low = clamp(1 - p.hp / (this.stat.maxHp * .35), 0, 1); if (h.low > 0 && !this.S.reduceFlash) { this.beatK = ((this.beatK || 0) + raw / (1.05 - .4 * h.low)) % 1; h.beat = .7 + .3 * Math.exp(-this.beatK * 4); } else h.beat = 1; this.ui.hud(h);
    this.audio.setStage(this.show ? this.show.allIn ? 3 : this.show.stage | 0 : 0); this.audio.setIntensity(this.state === 'fight' ? clamp(.25 + this.heat * .075, 0, 1) : .2); if (this._low !== (h.low * 10 | 0)) { this._low = h.low * 10 | 0; this.audio.setLowHealth(p.dead ? 0 : h.low); }
  }
}
const numKind = e => e.dmgKind === 'crit' || e.dmgKind === 'head' ? 'crit' : e.dmgKind === 'burn' || e.dmgKind === 'shock' ? e.dmgKind : 'normal';
const MEET = { waiter: 'Waiter. He heals the others', roly: 'Roulette Ball. Stay off its line', shark: 'Card Shark. Hit it when it lands', balloon: 'Bomb Balloon. Pop it over the crowd', wheelie: 'Prize Wheel. Watch the pointer', mimic: 'That heap of chips just blinked', magician: 'Magician. Remember his cup', twin: 'The Pair. Drop them together' }; // said once, the first time ever
const TREAT = { bandit: 'Bandit loose. Shoot the chips out of it', pig: 'Golden piggy. Break it open', duck: 'Duck shoot. Hit all five', bubbly: 'Bubbly is here. Pop him in the crowd' };
const SQUADS = [
  ['bouncer', 'waiter', 'stacker'], ['waiter', 'stacker', 'stacker', 'dicer'], ['roly', 'dealer', 'dealer'], ['shark', 'stacker', 'stacker'], ['shark', 'dealer', 'eye'], ['balloon', 'stacker', 'stacker', 'stacker'], ['balloon', 'dealer', 'dealer'], ['wheelie', 'roly', 'waiter'], ['wheelie', 'shark'], ['mimic', 'joker'], ['magician', 'waiter', 'dealer'], ['twin', 'waiter'], ['twin', 'balloon'], ['bouncer', 'shark', 'waiter'], ['magician', 'roly', 'roly'],
  ['stacker', 'stacker', 'stacker', 'dealer'], ['dicer', 'dicer', 'stacker'], ['dealer', 'dealer', 'dicer'], ['eye', 'eye', 'dealer'], ['bouncer', 'dealer', 'dealer'], ['joker', 'dicer', 'dicer'], ['bouncer', 'eye', 'eye']];
const POP = { waiter: [PAL.red, PAL.cream, PAL.teal], roly: [PAL.cream, PAL.red, PAL.ink], shark: [PAL.teal, PAL.cream, PAL.ink], wheelie: [PAL.red, PAL.mustard, '#27b36a', PAL.cream], mimic: [PAL.mustard, PAL.orange, PAL.red], balloon: [PAL.red, PAL.pink, PAL.teal], magician: [PAL.ink, PAL.red, PAL.mustard], cup: [PAL.red, PAL.mustard, PAL.cream], twin: [PAL.cream, PAL.red, PAL.ink], pig: [PAL.mustard, PAL.orange, PAL.cream], duck: [PAL.mustard, PAL.red, PAL.cream], bubbly: [PAL.mustard, PAL.cream, '#2f9a5c'], stacker: [PAL.red, PAL.cream, PAL.mustard], dealer: [PAL.ink, PAL.cream, '#19b37a'], dicer: [PAL.cream, PAL.red, PAL.ink], eye: [PAL.brass, PAL.mustard, PAL.red], bouncer: [PAL.ink, PAL.wine, PAL.brass], joker: [PAL.pink, PAL.teal, PAL.cream], bandit: [PAL.mustard, PAL.cream, PAL.orange], pitboss: [PAL.red, PAL.mustard, PAL.cream, PAL.ink], slim: ['#2a9d94', '#f08a2e', PAL.cream, PAL.mustard], nine: ['#8f2036', '#c9d2c4', PAL.ink, PAL.mustard], jack: [PAL.red, '#37a7c8', PAL.cream, PAL.mustard], lou: [PAL.teal, PAL.mustard, PAL.cream, '#b5652f'], onearm: [PAL.red, PAL.mustard, PAL.cream, PAL.teal], queen: [PAL.red, PAL.cream, PAL.ink, PAL.mustard], piggy: [PAL.pink, PAL.mustard, PAL.cream, PAL.brass], house: [PAL.cream, PAL.red, PAL.mustard, PAL.ink] };
