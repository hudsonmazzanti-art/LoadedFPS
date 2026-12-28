// Arena factory. See CONTRACT.md. Extra: machines[].front = {x,z} is a clear standing point facing the machine.
import * as THREE from 'three';
import { Kit, lin } from './world/kit.js';
import { zoneMap, buildGates, Way } from './world/gates.js';
import { Live } from './world/live.js';
import { symbolStrip } from './world/textures.js';
import lounge from './world/lounge.js';
import vault from './world/vault.js';
import rooftop from './world/rooftop.js';
import hotel from './world/hotel.js';
import express from './world/express.js';
import deepend from './world/deepend.js';
import midway from './world/midway.js';
import { wheelroom, slotroom, cardroom, bankroom, stage } from './world/bossrooms.js';
import { paddock } from './alts/lou-room.js';
import { playfield } from './alts/jack-room.js';
import { midnight } from './alts/nine-room.js';
import { studio } from './alts/slim-room.js';

// two levels that may not be here yet: a missing file only means that room is never picked
const showboat = (() => { try { return require('./world/showboat.js').default; } catch { return null; } })(), backhouse = (() => { try { return require('./world/backhouse.js').default; } catch { return null; } })();
const BUILD = { lounge, vault, rooftop, wheelroom, slotroom, cardroom, bankroom, stage, paddock, playfield, midnight, studio, hotel, showboat, backhouse, express, deepend, midway };
export const hasMap = id => !!BUILD[id];
// amb/key multiply the baked ambient and lamp light. hemi/dir drive the lights that the characters and gun see.
const MOODS = {
  calm:     { amb: [.92, .90, .92], key: [.95, .92, .88], glow: 1,    bulb: .95, chase: .35, hemi: .95, dir: .9,  fog: [1, 1, 1],        tint: [1, 1, 1] },
  fight:    { amb: [1.06, 1.0, .97], key: [1.12, 1.03, .95], glow: 1.08, bulb: 1.1, chase: .9, hemi: 1,   dir: 1,   fog: [1.1, 1, 1],      tint: [1, 1, 1] },
  boss:     { amb: [1.05, .44, .46], key: [1.5, .52, .36], glow: 1.05, bulb: 1.1, chase: 1.7, hemi: .92, dir: 1.1, fog: [1.5, .5, .55],   tint: [1.08, .82, .78] },
  jackpot:  { amb: [1.45, 1.12, .66], key: [1.75, 1.35, .68], glow: 1.25, bulb: 1.5, chase: 2.6, hemi: 1.12, dir: 1.15, fog: [1.6, 1.2, .8],  tint: [1.08, 1, .84] },
  blackout: { amb: [.17, .30, .52], key: [.27, .22, .21], glow: .72, bulb: .9, chase: .3, hemi: .78, dir: .62, fog: [.30, .45, .7],   tint: [.86, .96, 1.12] },
};
const KEYS = ['amb', 'key', 'fog', 'tint'], NUMS = ['glow', 'bulb', 'chase', 'hemi', 'dir'];

/** a room, all at once */
export function createWorld(id, o) { const g = worldSteps(id, o); let r; do r = g.next(); while (!r.done); return r.value; }
/** a room, a few ms at a time: call next() until done */
export function* worldSteps(mapId, { quality = 'high' } = {}) {
  yield 'big'; const K = new Kit({ quality }), sym = K.track(symbolStrip());
  let def = (BUILD[mapId] || lounge)(K, sym); if (def.next) def = yield* def; yield;
  const bounds = def.bounds || { minX: -18, maxX: 18, minZ: -18, maxZ: 18 }, zones = def.zones || null; let gates = [];
  if (def.bounds) K.area = def.bounds;
  if (zones) { gates = buildGates(K, def.gates, K.colliders); K.zoneAt = zoneMap(bounds, zones, K.colliders.concat(gates.map(g => g.box))); }
  yield* K.steps(); for (const m of K.machines) m._bind();
  const U = K.uniforms, group = K.group, meshes = K.meshes; group.name = 'world:' + mapId;
  const bg = lin(def.bg), amb = lin(def.amb), key = lin(def.key), background = new THREE.Color().setRGB(...bg), fog = new THREE.Fog(background.clone(), def.fog[0], def.fog[1]);
  U.uFogN.value = def.fog[0]; U.uFogF.value = def.fog[1];
  const hemi = new THREE.HemisphereLight(def.hemi[0], def.hemi[1], def.hemi[2]), dir = new THREE.DirectionalLight(def.dir[0], def.dir[1]);
  dir.position.set(...def.dir[2]).multiplyScalar(20); group.add(hemi, dir, dir.target);
  const hc = hemi.color.clone(), dc = dir.color.clone();
  const cur = JSON.parse(JSON.stringify(MOODS.calm)); let want = MOODS.calm, mood = 'calm', moving = 1, pulse = 0, clock = 0;

  const apply = () => {
    const flick = mood === 'jackpot' ? .10 * Math.sin(clock * 9) : mood === 'boss' ? .07 * Math.sin(clock * 3.2) : 0, p = 1 + pulse * .28 + flick;
    U.uAmb.value.setRGB(amb[0] * cur.amb[0], amb[1] * cur.amb[1], amb[2] * cur.amb[2]);
    U.uKey.value.setRGB(key[0] * cur.key[0] * p, key[1] * cur.key[1] * p, key[2] * cur.key[2] * p);
    U.uGlow.value = cur.glow * (1 + pulse * .25); U.uBulb.value = cur.bulb; U.uShaft.value = (.7 + pulse * .5) * cur.glow; U.uPulse.value = pulse;
    background.setRGB(bg[0] * cur.fog[0], bg[1] * cur.fog[1], bg[2] * cur.fog[2]); fog.color.copy(background);
    hemi.intensity = def.hemi[2] * cur.hemi; dir.intensity = def.dir[1] * cur.dir * (1 + pulse * .15);
    hemi.color.setRGB(hc.r * cur.tint[0], hc.g * cur.tint[1], hc.b * cur.tint[2]); dir.color.setRGB(dc.r * cur.tint[0], dc.g * cur.tint[1], dc.b * cur.tint[2]);
  };
  const strip = c => ({ minX: c.minX, minY: c.minY, minZ: c.minZ, maxX: c.maxX, maxY: c.maxY, maxZ: c.maxZ }), solid = c => { const o = strip(c); if (c.mv) { o.sw = c.sw; o.mv = c.mv; c.mv.box.push(o); c.mv.src.push(strip(c)); } return o; };
  const way = zones && new Way(group), V4 = new THREE.Vector4(), M4 = new THREE.Matrix4(); let wayK = 0, shown = '';
  const doors = (dt, t) => {
    for (const g of gates) { const to = g.open ? 1 : 0; g.v += ((to - g.k) * 95 - g.v * 10.5) * Math.min(dt, .033); g.k = Math.max(0, Math.min(1.08, g.k + g.v * Math.min(dt, .033))); for (const s of 'ab') { const m = meshes['gate' + g.i + s]; m.scale.x = 1 - .87 * g.k; m.scale.z = 1 + g.k * .5; }
      const w = way.G === g; g.lit += ((w ? 1.5 + .5 * Math.sin(t * 6) : g.open ? .55 : .1) - g.lit) * Math.min(1, dt * 6); U.uGroup.value[5 + g.i] = g.lit; }
    wayK += ((way.G ? 1 : 0) - wayK) * Math.min(1, dt * 6); way.update(t, wayK);
  };
  const world = {
    id: mapId, group, background, fog, colliders: K.colliders.map(solid), bounds, spins: def.spins,
    playerSpawn: def.playerSpawn, bossSpawn: def.bossSpawn || null, spawnPoints: def.spawnPoints.map(p => ({ x: p[0], z: p[1] })), pads: K.pads, machines: K.machines, lights: { hemi, dir },
    setMood(m) { if (!MOODS[m] || m === mood) return; mood = m; want = def.moods?.[m] || MOODS[m]; moving = 1; },
    pulse(s = 1) { pulse = Math.min(1.6, Math.max(pulse, s)); },
    // ---- levels only: zones, doors and what can be seen from here
    zones: zones && zones.map(z => ({ name: z.name, start: z.start, spawnPoints: z.spawnPoints.map(p => ({ x: p[0], z: p[1] })) })), gates, zoneAt: K.zoneAt,
    openGate(i, now) { const g = gates[i], c = world.colliders, k = c.indexOf(g.box); if (k >= 0) c.splice(k, 1); g.open = true; if (now) { g.k = 1; g.v = 0; } },
    shutGates() { for (const g of gates) { g.open = false; g.k = g.v = 0; if (!world.colliders.includes(g.box)) world.colliders.push(g.box); } way?.aim(null); },
    showWay(i, from) { const g = gates[i] || null; if (way && way.G !== g) way.aim(g, from); },
    // from a zone you see that zone, plus the next ones along while an open doorway is on screen
    cull(cam) {
      if (!zones) return; let a = K.zoneAt(cam.position.x, cam.position.z), b = a, R; const P = cam.position; M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      const see = g => { if (!g.open && g.k < .02) return false; const q = g.box; if (Math.max(q.minX - P.x, P.x - q.maxX) < 1.3 && Math.max(q.minZ - P.z, P.z - q.maxZ) < 1.3) return true;
        let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let i = 0; i < 8; i++) { V4.set(i & 1 ? q.minX : q.maxX, i & 2 ? 0 : q.maxY, i & 4 ? q.minZ : q.maxZ, 1).applyMatrix4(M4); if (V4.w < .1) { V4.x *= 1e4; V4.y *= 1e4; V4.w = .1; } const x = V4.x / V4.w, y = V4.y / V4.w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        R[0] = Math.max(R[0], x0); R[1] = Math.min(R[1], x1); R[2] = Math.max(R[2], y0); R[3] = Math.min(R[3], y1); return R[0] < R[1] && R[2] < R[3]; }; // only what fits through the last doorway
      R = [-1, 1, -1, 1]; while (b < 3 && see(gates[b])) b++; R = [-1, 1, -1, 1]; while (a > 0 && see(gates[a - 1])) a--; const key = a + '' + b; if (key === shown) return; shown = key;
      for (const n in meshes) { const m = meshes[n], c = m.userData.cut, g = /^gate(\d)/.exec(n); if (g) { m.visible = +g[1] <= b && +g[1] >= a - 1; continue; } if (!c) continue; const s = c[a], l = c[b + 1] - s; m.visible = l > 0; m.geometry.setDrawRange(s, l); }
    },
    update(dt, t) {
      dt = Math.min(dt, .1); clock = t; U.uTime.value = t;
      if (moving > .002) { const k = 1 - Math.exp(-dt * 5); moving *= 1 - k; for (let i = 0; i < 4; i++) { const a = cur[KEYS[i]], b = want[KEYS[i]]; for (let j = 0; j < 3; j++) a[j] += (b[j] - a[j]) * k; } for (let i = 0; i < 5; i++) { const n = NUMS[i]; cur[n] += (want[n] - cur[n]) * k; } }
      U.uChase.value = (U.uChase.value + dt * cur.chase * (1 + pulse * 2)) % 1000; if (pulse > 0) { pulse *= Math.exp(-dt * 3.2); if (pulse < .004) pulse = 0; }
      apply(); if (way) doors(dt, t); if (def.anim) def.anim(dt, t, meshes, cur); K.poseRig(); for (let i = 0; i < K.machines.length; i++) K.machines[i]._update(dt, t);
    },
    dispose() { way?.dispose(); K.dispose(); hemi.dispose(); dir.dispose(); },
  };
  world.live = new Live(world, K, def); if (zones) world.shutGates(); apply(); return world;
}
