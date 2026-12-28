// LOADED enemies. createEnemyModel(type): one skinned draw call per character (the one-armed bandit adds three reel drums).
//
// model = { type, root, muzzle, head, animate(dt, s), reset(), dispose(), mesh, material, materials[] }
//  - root is never touched here: position/rotate/scale it freely.
//  - head.scale is never written by animate(), so "big heads" can set it once. reset() puts it back to 1.
//  - dicer: head pivots at the ground, so a scaled die still sits on the floor. eye: head pivots at the eye centre.
//  - s.data is optional. dicer {roll}, eye {charge}, pitboss {attack:'slam'|'spin'|'cards'}, onearm {spin}.
//  - onearm also has setReels([a,b,c] symbol ids | null).
import { ENEMIES } from './config.js';
import * as K from './enemies/kit.js';
import { stacker, dealer, dicer, eye } from './enemies/crowd.js';
import { bouncer, joker, bandit } from './enemies/heavies.js';
import { waiter, roly, shark, wheelie } from './enemies/tables.js';
import { mimic, balloon, magician, cup, twin } from './enemies/tricks.js';
import { pig, duck, bubbly } from './enemies/treats.js';
import { pitboss, onearm } from './enemies/bosses.js';
import { queen, piggy, house } from './enemies/headliners.js';
import { lou } from './alts/lou-art.js';
import { jack } from './alts/jack-art.js';
import { nine } from './alts/nine-art.js';
import { slim } from './alts/slim-art.js';

const { THREE, Rig, Builder, makeMaterial, clamp, smooth, TAU } = K;
const DEFS = { stacker, dealer, dicer, eye, bouncer, joker, bandit, waiter, roly, shark, wheelie, mimic, balloon, magician, cup, twin, pig, duck, bubbly, pitboss, onearm, queen, piggy, house, lou, jack, nine, slim };
const TPL = {};
const EMPTY = {};
const BEAT = 124 / 60; // everybody bounces to the band
let seq = 0;

export const enemyTemplate = (type) => {
  if (TPL[type]) return TPL[type];
  const D = DEFS[type], b = new Builder(); K.setDetail(D.detail || 1); D.build(b); const L = b.buildLooks(D.looks || [{}]); K.setDetail(1); L[0].looks = L; return (TPL[type] = L[0]);
};
const turn = {}; // looks are dealt in turn so a crowd is never all the same
/** the same work in two bites, for building behind the title */
export function* templateSteps(type) {
  if (TPL[type]) return; const D = DEFS[type], b = new Builder(); K.setDetail(D.detail || 1); D.build(b); K.setDetail(1); yield 'big'; if (TPL[type]) return;
  K.setDetail(D.detail || 1); const L = b.buildLooks(D.looks || [{}]); K.setDetail(1); L[0].looks = L; TPL[type] = L[0]; yield;
}

export function createEnemyModel(type, look) {
  const def = DEFS[type]; if (!def) throw new Error('unknown enemy ' + type);
  const cfg = ENEMIES[type], L = enemyTemplate(type).looks, lk = look ?? (turn[type] = (turn[type] ?? (Math.random() * 9 | 0)) + 1), tpl = L[lk % L.length], rig = new Rig(tpl), material = makeMaterial();
  const mesh = new THREE.SkinnedMesh(tpl.geometry, material), root = new THREE.Group();
  root.name = type; mesh.scale.setScalar(tpl.k); mesh.add(rig.bones[0]); mesh.bind(new THREE.Skeleton(rig.bones, tpl.inv), new THREE.Matrix4());
  // fixed generous cull sphere: poses, spawns and falls all stay inside
  const R = cfg.height * 1.15 + 0.6; mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, cfg.height * 0.55, 0), R); root.add(mesh);
  const muzzle = new THREE.Object3D(), mz = def.muzzle, mb = tpl.bones[tpl.index[mz[0]]].pos; muzzle.position.set(mz[1] - mb[0], mz[2] - mb[1], mz[3] - mb[2]); rig.get(mz[0]).add(muzzle);
  const head = rig.get('head'), id = seq++;
  const st = { t: 0, ph: 0, mv: 0, windup: 0, attack: 0, dead: 0, spawn: 1, hurt: 0, blink: 1, charge: 0.6, chase: 0.8, glow: 0, dip: 0, snap: true, fresh: true, ow: 0, flash: 0, wait: 0, was: 0, scare: 0, joy: 0, daze: 0, boo: 0 };
  const model = { type, look: lk % L.length, root, muzzle, head, rig, mesh, material, materials: [material] };
  if (def.init) def.init(st, model);
  rig.freeHips = tpl.index.thL !== undefined && tpl.bones[tpl.index.thL].parent === 0;
  const cadence = (def.beats || 1) * BEAT * TAU, dipH = def.dip || 0, seed = (id * 0.618034) % 1;

  model.reset = () => {
    st.t = seed * 9; st.ph = 0; st.mv = 0; st.windup = st.attack = st.dead = st.hurt = st.glow = st.up = 0; st.ow = st.flash = st.wait = st.was = st.scare = st.joy = st.daze = st.boo = 0; st.spawn = 1; st.blink = 1; st.charge = 0.6; st.chase = 0.8; st.snap = st.fresh = true;
    if (def.reset) def.reset(st);
    rig.cur.fill(0); rig.snap = true; head.scale.set(1, 1, 1);
    model.animate(0, EMPTY); rig.snap = st.snap = st.fresh = true; st.t = seed * 9;
  };

  model.animate = (dt, s) => {
    dt = dt > 0 ? (dt > 0.1 ? 0.1 : dt) : 0;
    const mode = s.mode || 'idle', p = clamp(s.p || 0), speed = s.speed || 0;
    st.t += dt; const t = st.t;
    const mvT = mode === 'windup' || mode === 'dead' ? 0 : clamp(speed / (cfg.speed * 0.75)); st.mv = st.snap ? mvT : st.mv + (mvT - st.mv) * (1 - Math.exp(-11 * dt));
    st.ph = (st.ph + cadence * dt * (speed > 0.2 ? clamp(speed / cfg.speed, 0.3, 2) : 0)) % (TAU * 4);
    st.windup = mode === 'windup' ? Math.max(p, 0.001) : 0; st.attack = mode === 'attack' ? Math.max(p, 0.001) : 0; st.dead = mode === 'dead' ? Math.max(p, 0.001) : 0;
    st.spawn = s.spawn === undefined ? 1 : clamp(s.spawn); st.hurt = clamp(s.hurt || 0); st.glow = 0;
    const bp = (t * 0.31 + seed) % 1; st.blink = bp < 0.05 && mode !== 'windup' ? Math.max(0.1, Math.abs(bp - 0.025) / 0.025) : 1;
    const burn = clamp(s.burn || 0), shock = clamp(s.shock || 0), hurt = st.hurt;

    // reactions every face shares. s.data: joy, daze, boo are 0..1 from the game
    const dt0 = s.data || EMPTY, near = (a, b, k) => a + (b - a) * (1 - Math.exp(-k * dt)); if (hurt > st.was + .2 || (hurt > .55 && st.wait <= 0)) { st.ow = 1.5; if (st.wait <= 0) { st.flash = 1; st.wait = .26; } } st.was = hurt; st.wait -= dt; st.ow = Math.max(0, st.ow - dt * 4.6); st.flash = Math.max(0, st.flash - dt * (st.flash > .8 ? 5 : 11));
    st.scare = near(st.scare, (s.hp ?? 1) < .34 && !st.dead ? 1 : 0, 8); st.joy = near(st.joy, dt0.joy > 0 ? 1 : 0, 16); st.daze = near(st.daze, dt0.daze > 0 ? 1 : 0, 16); st.boo = near(st.boo, dt0.boo > 0 ? 1 : 0, 22);

    // knees dip on every beat; hoses answer a moment later
    const alive = 1 - clamp(st.dead * 4), bph = t * BEAT * TAU, dn = 0.5 + 0.5 * Math.cos(bph); st.dip = dn * dn * alive * (1 - st.windup * 0.8) * (1 - st.attack * 0.5); rig.sink = st.dip * dipH * (1 - st.mv * 0.55); rig.wob = Math.sin(bph - 1.1) * (0.11 + st.mv * 0.06) * alive;

    rig.begin();
    def.animate(rig, dt, s, st);
    { const q = 1.025 - st.dip * 0.075, w = 1 / Math.sqrt(q); rig.S('base', w, q, w); }
    // shared reactions: hit flinch, electric jitter, airborne stretch, final shrink into the pop
    if (hurt) { rig.S('base', 1 + hurt * 0.13, 1 - hurt * 0.17, 1 + hurt * 0.13); }
    if (shock) { rig.P('base', Math.sin(t * 83) * 0.03 * shock, 0, Math.cos(t * 71) * 0.03 * shock); rig.R('base', 0, Math.sin(t * 97) * 0.06 * shock, Math.sin(t * 61) * 0.05 * shock); }
    st.up = (st.up || 0) + ((s.air ? 1 : 0) - (st.up || 0)) * (1 - Math.exp(-14 * dt)); if (st.up > .01) rig.S('base', 1 - .045 * st.up, 1 + .09 * st.up, 1 - .045 * st.up);
    if (st.boo > .01) { rig.S('base', 1 - st.boo * .1, 1 + st.boo * .12, 1 - st.boo * .1); rig.P('base', Math.sin(t * 50) * .02 * st.boo, st.boo * .16 * !cfg.flying, 0); }
    if (st.joy > .01) { rig.P('base', 0, Math.abs(Math.sin(t * 11)) * .07 * st.joy, 0); rig.R('base', -.10 * st.joy, 0, Math.sin(t * 11) * .05 * st.joy); }
    if (st.daze > .01 && !st.dead) rig.R('base', Math.cos(t * 4) * .09 * st.daze, 0, Math.sin(t * 5) * .15 * st.daze);
    if (st.scare > .01) rig.P('base', Math.sin(t * 43) * .012 * st.scare, 0, 0);
    if (st.windup) { const q = Math.sin(Math.min(1, st.windup * 1.25) * Math.PI * .5) * .075; rig.S('base', 1 + q * .5, 1 - q, 1 + q * .5); } // gather before the swing
    if (st.attack) { const q = Math.max(0, 1 - st.attack * 3.5) * .10; rig.S('base', 1 - q * .5, 1 + q, 1 - q * .5); }
    if (st.dead > 0.86) { const k = 1 - smooth((st.dead - 0.86) / 0.14) * 0.92; rig.S('base', k, k, k); }
    if (st.spawn < 0.02) rig.hide('base', 0);
    rig.end(dt); st.snap = st.fresh = false;

    // tints, all through emissive: white-hot hurt > flickering burn > cyan shock > windup heat
    const fb = burn * (0.26 + 0.12 * Math.sin(t * 19) + 0.08 * Math.sin(t * 31)), fs = shock * (Math.sin(t * 47) > 0 ? 0.42 : 0.12), f = Math.min(1, st.flash * st.flash * 1.15) * (cfg.boss ? .5 : .62), g = st.glow * (0.55 + 0.25 * Math.sin(t * 26));
    const r = f + fb * 1.0 + fs * 0.15 + g * 0.8, gg = f + fb * 0.30 + fs * 0.75 + g * 0.16, b = f * 0.94 + fs * 0.9;
    for (let i = 0; i < model.materials.length; i++) { const m = model.materials[i]; m.emissive.setRGB(r, gg, b); m.userData.u.charge.value = st.charge; m.userData.u.time.value = (m.userData.u.time.value + dt * st.chase) % 1; }
  };
  model.dispose = () => { mesh.skeleton.dispose(); for (const m of model.materials) m.dispose(); };
  model.reset();
  return model;
}
