// LOADED weapon art: first-person guns, display models, projectiles, chips. See CONTRACT.md.
import * as THREE from 'three';
import { WEAPONS, STRIP } from './config.js';
import { Kit, loungeMaterial, glassMaterial, shared } from './weapons/kit.js';
import { GUNS, FRONT } from './weapons/guns.js';
import { HOUSE, drumGeometry, drumMaterial } from './weapons/reels.js';
import { pickupProp, projectileProp, chipInstanced } from './weapons/props.js';
import { HEROES } from './heroes/index.js';
for (const h in HEROES) Object.assign(GUNS, HEROES[h].models || {}); // hero weapons use the same builder shape as GUNS, plus pose(aspect, out, p) and fingers of their own
export { drawSymbol, SYMBOL_ATLAS } from './symbols.js';
export { getSkinCanvas } from './weapons/skins.js';

const N = STRIP.length, clamp = (x, a, b) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

/** Recommended root pose in camera space. aspect = width / height. Writes into out {position, rotation}-like (an Object3D works). */
export function viewPose(weaponId, aspect, out) {
  const p = ss(.55, 1.5, aspect); // 0 = phone portrait, 1 = landscape
  if (GUNS[weaponId]?.pose) { GUNS[weaponId].pose(aspect, out, p); return out; }
  if (weaponId === 'sword') { out.position.set(.100 + .215 * p, -.310 + .030 * p, -.640 + .02 * p); out.rotation.set(1.10, -.42 + .16 * p, .10); return out; } // held upright in both hands, blade leaning out of the way
  out.position.set(.026 + .184 * p, -.243 + .040 * p, -.545 + .130 * p);
  out.rotation.set(.015 + .015 * p, .02 + .10 * p, -.03 * p);
  return out;
}

const _c = new THREE.Color();
export function createWeaponModel(weaponId, skinId = 'house', { hands = true, fog = false } = {}) {
  const def = GUNS[weaponId] || GUNS.snake, K = new Kit(skinId); K.part('body'); def.build(K, hands);
  const mat = loungeMaterial(K.skinId, { fog });
  const root = new THREE.Group(), rig = new THREE.Group(); root.name = 'weapon_' + weaponId; root.add(rig);
  const p = {}, home = {}, geos = [];
  for (const name in K.parts) { const m = K.mesh(name, name === 'glass' ? glassMaterial(fog) : mat); if (!m) continue; if (name === 'glass') m.renderOrder = 2; p[name] = m; home[name] = m.position.clone(); geos.push(m.geometry); rig.add(m); }
  const dm = drumMaterial(), drums = new THREE.Mesh(drumGeometry(), dm); drums.name = 'reels'; drums.frustumCulled = false; drums.position.set(HOUSE.x, HOUSE.y, HOUSE.z); drums.rotation.set(-HOUSE.tilt, HOUSE.yaw, 0, 'YXZ'); if (!def.plain) rig.add(drums);
  const muzzle = new THREE.Object3D(); muzzle.position.set(...def.muzzle).applyMatrix4(FRONT); rig.add(muzzle);

  const U = dm.uniforms, pos = [0, 0, 0], last = [0, 0, 0], G = [U.uG0.value, U.uG1.value, U.uG2.value], glow = [0, 0, 0];
  const st = { fired: false, a: 0, b: 0, c: 1, v: 0, lvl: 1, open: 0, home, prev: 0, lever: 0, lv: 0, side: 1, seen: false, idle: 0, tick: 0, tv: 0, spun: [0, 0, 0], fl: 0 };
  const S = { t: 0, recoil: 0, reload: -1, bobX: 0, bobY: 0, ammo: 1, loaded: false };
  const kick = def.kick;
  const api = {
    root, muzzle, rig, drums, weaponId, skinId: K.skinId,
    setReel(i, v) { v = ((v % N) + N) % N; pos[i] = v; U.uPos.value.setComponent(i, v); },
    setReelGlow(i, hex) { if (hex === null || hex === undefined) glow[i] = 0; else { G[i].copy(_c.set(hex)); glow[i] = 1; } },
    animate(dt, s) {
      dt = Math.min(dt || 0, .1); S.t = s.t || 0; S.recoil = clamp(s.recoil || 0, 0, 1); S.reload = s.reload ?? -1; S.ammo = s.ammo ?? 1; S.loaded = !!s.loaded;
      shared.uTime.value = S.t % 600; shared.uHot.value += ((S.loaded ? 1 : 0) - shared.uHot.value) * Math.min(1, dt * 6);
      st.fired = S.recoil > st.prev + .12; st.prev = S.recoil; if (st.fired) st.side = -st.side;
      st.open = S.reload < 0 ? st.open * Math.max(0, 1 - dt * 14) : ss(0, .15, S.reload) * (1 - ss(.80, .97, S.reload));
      // reels: motion blur from real speed, glow easing
      for (let i = 0; i < 3; i++) {
        let d = Math.abs(pos[i] - last[i]); d = Math.min(d, N - d); last[i] = pos[i];
        const sp = dt > 0 ? d / dt : 0; if (st.seen && st.spun[i] > 3 && sp < .4 && S.reload >= 0) { st.tv += 1.5; st.tilt = (i - 1); } st.spun[i] = sp < .4 ? 0 : Math.max(sp, st.spun[i] * .9);
        const b = st.seen && dt > 0 ? clamp(d / dt * .012 - .02, 0, .55) : 0; U.uBlur.value.setComponent(i, b);
        const ga = U.uGlowA.value.getComponent(i), tg = glow[i] * (.78 + .22 * Math.sin(S.t * 9 + i)); U.uGlowA.value.setComponent(i, ga + (tg - ga) * Math.min(1, dt * 14));
      }
      st.seen = true;
      // lever: yanked at the start of a reload, springs back
      const lv = S.reload < 0 ? 0 : ss(0, .07, S.reload) * (1 - ss(.10, .30, S.reload)); { const h = dt / 2; for (let i = 0; i < 2; i++) { st.lv += (lv - st.lever) * (lv > .5 ? 1500 : 420) * h; st.lv *= Math.exp(-(lv > .5 ? 60 : 13) * h); st.lever = clamp(st.lever + st.lv * h, -.28, 1.1); } } if (p.lever) p.lever.rotation.x = st.lever * 1.25;
      def.anim(p, S, st, dt);
      // body: hard snap back + climb, small roll; reload tucks the gun up and in so the drums face you
      { const h = dt / 2; for (let i = 0; i < 2; i++) { st.tv += -st.tick * 520 * h; st.tv *= Math.exp(-17 * h); st.tick = clamp(st.tick + st.tv * h, -.12, .12); } } // each reel that lands thumps the gun
      st.idle = S.recoil > 0 || S.reload >= 0 ? 0 : st.idle + dt; const iq = st.idle > 6 ? (st.idle - 6) % 9 / 1.5 : 2, fl = iq < 1 ? Math.sin(iq * Math.PI) ** 2 : 0; st.fl += (fl - st.fl) * Math.min(1, dt * (S.recoil > 0 ? 40 : 14)); const F = st.fl, tl = st.tilt || 0;
      const r = S.recoil, k = kick * r * r, o = st.open, wob = r * r * r * st.side;
      rig.position.set((s.bobX ? clamp(s.bobX, -1, 1) : 0) * .012 + wob * .004 * kick - .014 * o - .012 * F, (s.bobY ? clamp(s.bobY, -1, 1) : 0) * .012 + Math.sin(S.t * 1.7) * .0016 + .005 * k + .022 * o - .10 * st.tick + .010 * F, .046 * k + .020 * o);
      rig.rotation.set(.118 * k + .05 * o + Math.sin(S.t * 1.3) * .004 + .35 * st.tick + .10 * F, wob * .02 * kick + Math.sin(S.t * .9) * .003 + .22 * F, wob * .040 * kick + .05 * o - .55 * st.tick * tl - .26 * F);
      if (S.reload >= 0) { const q = ss(0, .06, S.reload) * (1 - ss(.06, .16, S.reload)); rig.position.y -= .016 * q; rig.rotation.x -= .06 * q; } // the pull
    },
    dispose() { geos.forEach(g => g.dispose()); dm.dispose(); root.removeFromParent(); },
  };
  api.animate(0, S); st.seen = false;
  return api;
}

const gunCache = {};
/** one merged display model: side-on (barrel to -X), centred on the origin, ~1 m long */
function gunPickup(id, skinId) {
  const key = id + skinId; let c = gunCache[key];
  if (!c) { const K = new Kit(skinId); K.part('body'); GUNS[id].build(K, false); const glass = K.parts.glass && K.mesh('glass', glassMaterial(true)); const m = K.flat(loungeMaterial(K.skinId, { fog: true }), ['glass']); const dm = drumMaterial(); dm.uniforms.uPos.value.set(10, 10, 10); m.geometry.computeBoundingBox(); c = gunCache[key] = { geo: m.geometry, glass: glass && { geo: glass.geometry, pos: glass.position.clone() }, dm, box: m.geometry.boundingBox.clone(), mat: m.material }; }
  const root = new THREE.Group(), inner = new THREE.Group(), body = new THREE.Mesh(c.geo, c.mat); inner.add(body);
  const d = new THREE.Mesh(drumGeometry(), c.dm); d.position.set(HOUSE.x, HOUSE.y, HOUSE.z); d.rotation.set(-HOUSE.tilt, HOUSE.yaw, 0, 'YXZ'); if (!GUNS[id].plain) inner.add(d);
  if (c.glass) { const g = new THREE.Mesh(c.glass.geo, glassMaterial(true)); g.position.copy(c.glass.pos); g.renderOrder = 2; inner.add(g); }
  const ctr = c.box.getCenter(new THREE.Vector3()), k = 1 / Math.max(.62, c.box.max.z - c.box.min.z) * .95; inner.position.set(-ctr.x, -ctr.y, -ctr.z); const h = new THREE.Group(); h.add(inner); h.scale.setScalar(k); h.rotation.set(0, Math.PI / 2, GUNS[id].plain ? 1.25 : 0, 'YXZ'); root.add(h); root.name = 'gun_' + id; return root;
}
export function createPickup(kind, skinId = 'house') { if (kind.startsWith('gun_')) { const id = kind.slice(4); return gunPickup(WEAPONS[id] ? id : 'snake', skinId); } return pickupProp(kind); }
export const createProjectile = (kind) => projectileProp(kind);
export const getChipInstanced = (capacity) => chipInstanced(capacity);
