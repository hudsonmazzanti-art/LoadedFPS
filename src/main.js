import * as THREE from 'three';
import * as ITEMSX from './items/index.js';
const { ALL, COMBOS } = ITEMSX;
import { Rooms as ROOMSX } from './rooms/index.js';
import { ENEMIES, PAL, WEAPONS, SKINS, SKINS as SK, RARITY, COMPS, compCost, DIP_COST, MAPS } from './config.js';
import { loadSave, store, DEFAULT_SETTINGS } from './save.js';
import { createAudio } from './audio.js';
import { createUI } from './ui.js';
import { createFX } from './fx.js';
import { worldSteps } from './world.js';
import { Space } from './physics.js';
import { createWarm, standIns } from './warm.js';
import { paper } from './items/paper.js';
import { bossProps } from './boss-games.js';
import { createInput } from './input.js';
import { createWeaponModel } from './weapons-art.js';
import { createEnemyModel, templateSteps } from './enemies-art.js';
import { Game } from './game.js';
import { HEROES } from './heroes/index.js';
import { heroRank, perkCost, perkOpen, stakeOpen, weaponOpen, compOpen } from './progress.js';
import * as PROG from './progress.js';
import { prewarmProps, GEOprewarmPropspropMeshes } from './charm-kit.js';
import { createPickup, createProjectile } from './weapons-art.js';
import { weaponsOf } from './heroes/index.js';
import * as CARDS from './cards.js';
import { charmSVG } from './ui/charmart.js';
import * as CFGX from './config.js';
import * as CHARMSX from './charms.js';
import { createFilm } from './film.js';

const canvas = document.getElementById('view'), save = loadSave(), S = save.settings, persist = () => store(save);
const coarse = matchMedia('(pointer:coarse)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !coarse || devicePixelRatio < 2.5, alpha: true, powerPreference: 'high-performance', stencil: false });
renderer.autoClear = false; renderer.setClearColor(0x000000, 0);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(75, 1, .06, 260);
camera.rotation.order = 'YXZ'; scene.add(camera);
const vmScene = new THREE.Scene(), vmCam = new THREE.PerspectiveCamera(70, 1, .01, 10), vmRoot = new THREE.Group();
vmScene.add(vmRoot, new THREE.HemisphereLight('#fff2dc', '#8a4030', 2.1)); { const d = new THREE.DirectionalLight('#ffe9c4', 2.2); d.position.set(-1.2, 2.4, 1.6); vmScene.add(d); }

const audio = createAudio(), ui = createUI(document.getElementById('ui'), { play: (n, o) => audio.play(n, o) });
const quality = () => S.quality === 'high' ? 'high' : S.quality === 'low' ? 'low' : coarse ? 'low' : 'high';
const fx = createFX(scene, camera, { quality: quality() });
const input = createInput(canvas, ui, S); ui.setDevice(input.st.device);
let world = null;
// the next room is built and uploaded a few ms at a time while you still play in this one
let next = null;
function* ahead(n) { n.world = yield* worldSteps(n.id, { quality: n.q }); n.world.id = n.id; const nav = new Space(n.world, true); yield; yield* nav.nav(); n.world.nav = nav; yield* warm.touch([n.world.group], { fog: n.world.fog, lit: true }); }
function prepare(id) { if (!id || id === world?.id || next?.id === id && next.q === quality()) return; if (next) { warm.drop(next.g); next.world?.dispose(); } next = { id, q: quality(), world: null }; next.g = warm.add(ahead(next)); }
function setWorld(id) {
  if (world?.id === id) return world; let w = null; if (next) { const n = next; next = null; warm.drop(n.g); if (n.id === id && n.q === quality()) { while (!n.world) n.g.next(); w = n.world; } else n.world?.dispose(); }
  if (!w) { const g = worldSteps(id, { quality: quality() }); let r; do r = g.next(); while (!r.done); w = r.value; w.id = id; } if (world) { scene.remove(world.group); world.dispose(); } world = w; scene.add(world.group); scene.background = world.background; scene.fog = world.fog; return world;
}
const game = new Game({ scene, camera, vmRoot, fx, audio, ui, input, save, persist, setWorld }); game.lowEnd = coarse; game.onAhead = prepare; game.onMount = () => onMount();

const warm = createWarm(renderer, camera, () => S.film !== 'off'); renderer.debug.checkShaderErrors = __DEV__;
const film = createFilm(renderer, { samples: coarse ? 0 : 4 }), filmSet = () => film.set({ mode: S.film, calm: S.reduceFlash });
function draw(gun) {
  world.cull(camera);
  if (S.film !== 'off') return film.render(scene, camera, gun ? vmScene : null, vmCam, T);
  renderer.clear(); renderer.render(scene, camera); if (gun) { renderer.clearDepth(); renderer.render(vmScene, vmCam); }
}
const touchSet = () => { ui.setTouchScale?.(S.buttonSize); ui.setFireButton?.(S.fireButton || !S.autoFire); if (game.vm) onMount(); };
// ------------------------------------------------------------------ sizing and adaptive resolution
let T = 0, pr = 1, prMax = 1, W = 1, H = 1;
function applyQuality() { const d = devicePixelRatio || 1; prMax = S.quality === 'low' ? Math.min(d, 1) : S.quality === 'high' ? Math.min(d, 2) : Math.min(d, coarse ? 1.6 : 1.75); pr = prMax; resize(); }
// sharpness alone: the buttons and the gun stay where they are
function sharp(v) { pr = Math.round(Math.max(.7, Math.min(prMax, v)) * 50) / 50; renderer.setPixelRatio(pr); }
function resize() {
  if (innerWidth === W && innerHeight === H && renderer.getPixelRatio() === pr && camera.userData.a === W / H) return; W = Math.max(1, innerWidth); H = Math.max(1, innerHeight); renderer.setPixelRatio(pr); renderer.setSize(W, H, false); const a = W / H;
  camera.aspect = vmCam.aspect = a; vmCam.fov = a < 1 ? 70 : 62; vmCam.updateProjectionMatrix(); fov(0); if (game.vm) { game.placeVM(); game.onMount(); }
}
const onMount = () => { vmCam.fov = W < H ? 70 : 62; vmCam.updateProjectionMatrix(); let r = game.reelRect(vmCam, W, H);
  // wide touch screens: slide the gun left until the thumb buttons no longer cover the drums
  if (r && input.st.device === 'touch' && W > H) for (let i = 0; i < 3; i++) { const over = r.x + r.w - (W - 130); if (over <= 1) break; game.vmBase.x -= over / W * 2 * Math.tan(vmCam.fov * Math.PI / 360) * vmCam.aspect * .42; r = game.reelRect(vmCam, W, H); }
  if (r) { r.prop = game.hero.def.id !== 'lucky'; ui.setReelRect?.(r); } (rest ||= {}).r = r; rest.x = game.vmBase.x; rest.y = game.vmBase.y; rest.k = 0; };
// Boss fights: the gun shrinks toward its own corner so the floor stays clear. The buttons hold still and the reload button follows the drums.
let rest = null;
function bossGun() {
  const k = Math.round(Math.min(1, game.fovB || 0) * 50) / 50; if (!rest?.r || k === rest.k) return;  rest.k = k; const a = W / H, b = game.vmBase, R = rest.r; b.x = rest.x; b.y = rest.y;
  vmCam.fov = (a < 1 ? 70 : 62) + (a < 1 ? 15 : 11) * k; vmCam.updateProjectionMatrix(); const u = Math.tan(vmCam.fov * Math.PI / 360) * .9; let r = game.reelRect(vmCam, W, H);
  if (k) for (let i = 0; i < 4; i++) { b.y += (r.y + r.h - R.y - R.h + (a < 1 ? 12 * k : 0)) / H * u; if (a > 1) b.x -= (r.x + r.w - R.x - R.w) / W * u * a; r = game.reelRect(vmCam, W, H); }
  ui.setReelRect?.(r, true);
}
let fovNow = 0;
function fov(add) { const a = W / H; add += (game.fovB || 0) * THREE.MathUtils.clamp(26 - a * 12, 8, 20); /* boss fights: much taller phones get much more room */ const h = S.fov * Math.PI / 180, v = THREE.MathUtils.clamp(2 * Math.atan(Math.tan(h / 2) / a) * 180 / Math.PI, 58, 84) + add; if (Math.abs(v - fovNow) > .05 || camera.userData.a !== a) { fovNow = v; camera.userData.a = a; camera.fov = v; camera.updateProjectionMatrix(); } }
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 120));

// ------------------------------------------------------------------ menus
let screen = 'boot', paused = false, cast = [], prev = null;
const vols = () => audio.setVolumes({ master: 1, sfx: S.sfx, music: S.music });
function setCast(on) {
  for (const c of cast) scene.remove(c.m.root); cast = []; if (!on) return;
  const p = world.playerSpawn; // a small line-up in front of the title camera
  const list = [['stacker', -2.4, 5.2], ['bouncer', 2.9, 7.6], ['dealer', -1.1, 7.4], ['dicer', 1.2, 4.7], ['joker', -3.9, 8.2], ['bandit', 3.5, 5.2]];
  const s = Math.sin(p.yaw || 0), c = Math.cos(p.yaw || 0);
  for (const [t, x, z] of list) { const m = createEnemyModel(t); m.reset(); m.root.position.set(p.x + x * c - z * s, 0, p.z - x * s - z * c); m.root.userData.cast = 1; m.root.rotation.y = Math.atan2(p.x - m.root.position.x, p.z - m.root.position.z); scene.add(m.root); cast.push({ m, s: { t: Math.random() * 9, speed: 0, mode: 'idle', p: 0, hp: 1, hurt: 0, spawn: 1, burn: 0, shock: 0, air: false, data: {} } }); }
}
function title() {
  screen = 'title'; paused = false; game.running = false; game.clearAll(); game.updChipsHide?.(); if (game.vm) vmRoot.remove(game.vm.root); setWorld('lounge'); world.setMood('fight'); audio.setLoaded(false); audio.setLowHealth(0); audio.setMusic('menu'); setCast(true); input.setActive(false); ui.hideHud();
  ui.title({ bank: save.bank, best: save.best, weapon: { id: save.heroes[save.hero].weapon, name: WEAPONS[save.heroes[save.hero].weapon].name }, settings: S, hero: save.hero, rank: heroRank(save, save.hero), stake: save.heroes[save.hero].stake, first: save.runs === 0, canContinue: false, on: { play, shop, heroes, jobs, book, settings: () => settings(title), how: () => { screen = 'how'; ui.how({ hero: save.hero, on: { back: title } }); } } });
}
async function play() {
  audio.unlock(); await ui.fade(true); setCast(false); ui.hideAll(); screen = 'game'; paused = false; try { game.start(); } catch (e) { console.error(e); throw e; } for (const t = performance.now(); warm.busy && performance.now() - t < (early ? 1100 : 4000);) { warm.run(24, true); await new Promise(r => setTimeout(r, 0)); } if (game.running && screen === 'game' && !paused) input.lock(); ui.fade(false);
}
game.onEnd = async r => { if (r === 'again') play(); else { await ui.fade(true); title(); ui.fade(false); } };
game.onPause = () => { if (paused || !game.running) return; paused = true; input.setActive(false); audio.setMusic('off'); audio.setLowHealth(0); pauseMenu(); };
const resume = () => { ui.hideAll(); paused = false; if (game.state === 'between') audio.setMusic('shop'); else game.tune(); input.setActive(true); input.lock(); clock = performance.now(); };
const pauseMenu = () => { screen = 'pause'; ui.pause({ hero: save.hero, pot: Math.round(game.pot), wave: game.wave, hand: game.hand, charms: game.kit.owned, combos: game.items.combos.map(id => ({ ...COMBOS[id], ids: ITEMSX.parts(COMBOS[id], i => game.items.has(i)) })), on: { resume: () => { screen = 'game'; resume(); }, settings: () => settings(pauseMenu), quit: () => { ui.hideAll(); paused = false; screen = 'game'; game.finish(false); } } }); };
function settings(back) {
  screen = 'settings'; ui.settings({ values: S, on: { change: (k, v) => { S[k] = v; if (k === 'sfx' || k === 'music') vols(); if (k === 'quality') applyQuality(); if (k === 'fov') fov(0); if (k === 'reduceFlash') { fx.setReduceFlash(v); filmSet(); } if (k === 'film') filmSet(); if (k === 'buttonSize' || k === 'fireButton' || k === 'autoFire') touchSet(); persist(); }, reset: () => { Object.assign(S, DEFAULT_SETTINGS); vols(); applyQuality(); filmSet(); touchSet(); fx.setReduceFlash(S.reduceFlash); persist(); settings(back); }, back } });
}
const view = () => ({ bank: save.bank, save: { hero: save.hero, heroes: save.heroes, jobs: save.jobs, counts: save.counts, best: save.best, totals: save.totals, weapons: save.weapons, weapon: save.heroes[save.hero].weapon, skins: save.skins, skin: save.skin, comps: save.comps } });
const pay = n => { if (save.bank < n) return false; save.bank -= n; return true; };
const wield = id => { save.heroes[save.hero].weapon = id; if (save.hero === 'lucky') save.weapon = id; persist(); preview(id, save.skin); return view(); }, held = () => save.heroes[save.hero].weapon;
function heroes() {
  screen = 'heroes'; audio.setMusic('shop'); ui.heroes({ ...view(), on: {
    buy: id => { const h = save.heroes[id]; if (h.owned || !pay(HEROES[id].price)) return null; h.owned = true; save.hero = id; persist(); return view(); },
    pick: id => { if (!save.heroes[id]?.owned) return null; save.hero = id; persist(); return view(); },
    stake: k => { save.heroes[save.hero].stake = Math.max(0, Math.min(stakeOpen(save, save.hero), k)); persist(); return view(); },
    play, back: title } });
}
const book = () => { screen = 'book'; ui.book({ hero: save.hero, book: save.book, items: ALL, combos: Object.values(COMBOS), on: { back: title } }); };
const jobs = () => { screen = 'jobs'; ui.jobs({ ...view(), on: { back: title } }); };
function shop() {
  screen = 'shop'; audio.setMusic('shop'); preview(held(), save.skin);
  ui.shop({ ...view(), on: {
    buyWeapon: id => { if (save.weapons[id] || !weaponOpen(save, id) || !pay(WEAPONS[id].price)) return null; save.weapons[id] = true; return wield(id); },
    equipWeapon: id => save.weapons[id] ? wield(id) : null,
    buyPerk: id => { const p = HEROES[save.hero].perks[id], q = save.heroes[save.hero].perks, l = q[id] || 0; if (!p || l >= p.max || !perkOpen(save, save.hero, id) || !pay(perkCost(p, l))) return null; q[id] = l + 1; persist(); return view(); },
    buyComp: id => { const l = save.comps[id] || 0; if (l >= COMPS[id].max || !compOpen(save, id) || !pay(compCost(id, l))) return null; save.comps[id] = l + 1; persist(); return view(); },
    dip: () => { if (!pay(DIP_COST)) return null; let r = Math.random(), rar = 'common'; for (const k in RARITY) { rar = k; if ((r -= RARITY[k].odds) < 0) break; } const pool = Object.keys(SK).filter(k => SK[k].rarity === rar), id = pool[Math.random() * pool.length | 0], dupe = !!save.skins[id], refund = dupe ? 150 : 0; save.skins[id] = true; save.bank += refund; persist(); return { result: id, dupe, refund, data: view() }; },
    equipSkin: id => { if (!save.skins[id]) return null; save.skin = id; persist(); preview(held(), id); return view(); },
    preview, back: () => { if (prev) { vmRoot.remove(prev.root); prev = null; } title(); } } });
}
const previews = {};
function preview(w, s) { if (prev) vmRoot.remove(prev.root); const k = w + '|' + s; prev = previews[k] ||= createWeaponModel(w, s, { hands: false }); vmRoot.add(prev.root); prev.root.position.set(0, 0, 0); prev.root.rotation.set(0, 0, w === 'sword' ? 1.2 : 0); [10, 10, 10].forEach((p, i) => { prev.setReel(i, p); prev.setReelGlow(i, null); }); }
const box = new THREE.Box3(), ctr = new THREE.Vector3(), sz = new THREE.Vector3(), pvCam = new THREE.PerspectiveCamera(30, 1, .01, 20);
function drawPreview(t) {
  const el = document.getElementById('gun-preview'); if (!el || !prev) return; const cv = el instanceof HTMLCanvasElement ? el : el.querySelector('canvas') || el.appendChild(Object.assign(document.createElement('canvas'), { style: 'width:100%;height:100%;display:block' })), r = cv.getBoundingClientRect(); if (r.width < 4) return;
  const w = Math.min(r.width, W), h = Math.min(r.height, H), cw = Math.round(w * pr), ch = Math.round(h * pr); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
  prev.animate(.016, { t, recoil: 0, reload: -1, bobX: 0, bobY: 0, ammo: 1, loaded: false }); vmRoot.rotation.set(0, 0, 0); vmRoot.position.set(0, 0, 0); box.setFromObject(prev.root); box.getCenter(ctr); box.getSize(sz); const a = w / h, R = Math.max(sz.z / a, sz.y) * .62 / Math.tan(.262) + sz.x, an = -Math.PI / 2 - .35 + Math.sin(t * .5) * .75; pvCam.aspect = a; pvCam.position.set(ctr.x + Math.sin(an) * R, ctr.y + R * .28, ctr.z + Math.cos(an) * R * .9 + 0); pvCam.lookAt(ctr); pvCam.updateProjectionMatrix();
  renderer.setViewport(0, H - h, w, h); renderer.setScissor(0, H - h, w, h); renderer.setScissorTest(true); renderer.autoClear = true; renderer.render(vmScene, pvCam); renderer.autoClear = false; renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); const g = cv.getContext('2d'); g.clearRect(0, 0, cw, ch); g.drawImage(canvas, 0, 0, cw, ch, 0, 0, cw, ch);
}
// ------------------------------------------------------------------ loop
// Frame times: the screen ticks evenly even when the callback does not, so small wobble is rounded to whole ticks and the rest is carried over.
const TICKS = [1 / 144, 1 / 120, 1 / 90, 1 / 60, 1 / 50, 1 / 40, 1 / 30]; let clock = performance.now(), tick = 1 / 60, carry = 0, near0 = 0, slowF = 0, fastF = 0, cool = 0, wantDown = false; const gaps = new Float32Array(31), sorted = new Float32Array(31); let gi = 0;
function even(dt) {
  gaps[gi++ % 31] = dt; if (gi % 30 === 0) { sorted.set(gaps); sorted.sort(); const m = sorted[10]; let b = 0; for (const t of TICKS) if (Math.abs(t - m) < t * .07) b = t; near0 = b; } if (!near0) { carry = 0; return dt; }
  tick = near0; const n = Math.max(1, Math.round((dt + carry) / tick)), q = n * tick; carry += dt - q; if (Math.abs(carry) > tick * .9 || n > 4) { carry = 0; return dt; } return q;
}
function frame(now) {
  requestAnimationFrame(frame); input.holds(performance.now()); const real = (now - clock) / 1000; clock = now; if (real <= 0) return; const dt = Math.min(even(real), .05); T += dt;
  if (screen === 'game' && !paused && real < .3 && S.quality === 'auto') {
    cool -= real; if (real > .0225) slowF += 1; else slowF = Math.max(0, slowF - .5); if (real < .0175) fastF++; else fastF = Math.max(0, fastF - 20);
    // a step down is small and waits for a moment that hides it: a kill, a quick turn, a shake. A step up only happens between rounds
    if (cool < 0 && slowF > 40 && pr > .7) wantDown = true; if (wantDown && (slowF > 90 || game.hitstop > 0 || game.shake > .5 || game.state !== 'fight' || Math.hypot(game._look?.y || 0, game._look?.p || 0) > 2)) { wantDown = false; sharp(pr * (slowF > 90 ? .86 : .92)); slowF = 0; cool = 1.2; }
    else if (cool < 0 && fastF > 600 && pr < prMax && game.state !== 'fight') { sharp(pr * 1.08); fastF = 0; cool = 4; }
  }
  step(dt);
}
let warmN = 0; function step(dt) { const t0 = performance.now(); play1(dt); if (warm.busy) { const used = performance.now() - t0; const calm = screen !== 'game' || paused || game.state === 'between' || !game.running; if (calm) warm.run(9, true); else if (++warmN % 3 === 0) warm.run(Math.max(1, Math.min(4, 11 - used))); } }
function play1(dt) {
  if (paused) { draw(!!game.vm); return; }
  if (screen === 'shop') { renderer.clear(); drawPreview(T); }
  if (game.running) { bossGun(); game.update(dt); fov(game.fovAdd || 0); world.update(game.dt ?? dt, T); fx.update(game.dt ?? dt, camera); }
  else { world.update(dt, T); fx.update(dt, camera); if (screen !== 'game') { const p = world.playerSpawn, y = p.yaw || 0; camera.position.set(p.x + Math.cos(y) * Math.sin(T * .16) * 1.1, 1.75 + Math.sin(T * .23) * .15, p.z - Math.sin(y) * Math.sin(T * .16) * 1.1); camera.rotation.set(-.03 + Math.sin(T * .19) * .02, y + Math.sin(T * .16) * -.14, 0, 'YXZ'); fov(0); for (const c of cast) { c.s.t += dt; c.acc = (c.acc || 0) + dt; if (c.acc >= 1 / 15) { c.m.animate(c.acc, c.s); c.acc = 0; } } } }
  draw(screen === 'game' && game.running && !!game.vm && !game.cine);
}
addEventListener('pointerdown', () => audio.unlock(), true); addEventListener('keydown', () => audio.unlock(), true); addEventListener('touchend', () => audio.unlock(), true);
document.addEventListener('visibilitychange', () => { if (document.hidden) audio.suspend(); else audio.resume(); });
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (game.running) game.onPause(); }); canvas.addEventListener('webglcontextrestored', () => applyQuality());
vols(); applyQuality(); fx.setReduceFlash(S.reduceFlash); filmSet(); touchSet();
// first use of every guest, shot, pick-up and gun happens here, not in the middle of a fight
// The title does not wait for it: guests are shaped behind the title in the order they turn up, and Play waits only for the first four kinds
let early = false; function first() { warm.add((function* () {
  const L = Object.keys(ENEMIES).sort((a, b) => (ENEMIES[a].from || 99) - (ENEMIES[b].from || 99)), F = { fog: world.fog }; for (const t of L) { if (!early && !(ENEMIES[t].from <= 4)) early = true; if (game.pool[t]?.length) continue; if (early) yield 'big'; yield* templateSteps(t); const m = createEnemyModel(t); m.reset(); yield; yield* warm.touch([m.root], F); (game.pool[t] ||= []).push(m); }
  for (const f of [['drink', 'heart', 'die'].map(k => () => createPickup(k)), ['die', 'ball', 'chip', 'card', 'laser', 'shoe'].map(k => () => createProjectile(k))].flat()) { let o = null; try { o = f(); } catch {} yield; if (o) yield* warm.touch([o], F); }
  yield* warm.touch([fx.group || scene, game.chipMesh, ...game.ringPool], F); yield* warm.touch([fx.pools.near.mesh]);
  for (const f of propMeshes()) { const m = f(); yield; yield* warm.touch([m], F); }
  for (const [m, fog] of standIns(paper)) yield* warm.touch([m], fog ? F : {});
  for (const f of bossProps(camera)) { const m = f(); yield; yield* warm.touch([m], F); }
})()); }
let gunsFor = ''; game.onRun = () => { warm.add((function* () { ui.wheelReady(PROG.modsFor(save, save.hero)); yield; })()); const k = save.hero + save.skin; if (k === gunsFor) return; gunsFor = k; const ids = weaponsOf(save.hero); warm.add((function* () { for (const id of ids) { const key = id + '|' + save.skin; if (!game.models[key]) { const m = createWeaponModel(id, save.skin); yield; game.models[key] ||= m; } yield* warm.touch([game.models[key].root]); } })()); };
const boot = () => { title(); first(); const b = document.getElementById('boot'); b.dataset.done = 1; b.style.opacity = 0; setTimeout(() => b.remove(), 400); requestAnimationFrame(t => { clock = t; frame(t); }); };
(document.fonts?.load ? Promise.race([Promise.all(['italic 40px Spicy Rice', '40px Spicy Rice', '40px "Bowlby One"', '600 20px "Grandstander"'].map(f => document.fonts.load(f, 'Loaded 0123'))).catch(() => {}), new Promise(r => setTimeout(r, 2500))]) : Promise.resolve()).then(() => setTimeout(boot, 30));
if (__DEV__) Object.assign(window, { WARM: warm, NEXT: () => next, PR: () => pr, ITEMSX: { ...ITEMSX, GEO, CHARMS: CHARMSX.CHARMS, badge: charmSVG }, ROOMS: ROOMSX, PLAY: play, PROG, CARDS, CHARMSX, CFGX, FILM: filmSet, G: game, UI: ui, R: renderer, SV: save, step, IN: input, AU: audio, CAM: camera, SCN: scene });
