// Arena factory. See CONTRACT.md. Extra: machines[].front = {x,z} is a clear standing point facing the machine.
import * as THREE from 'three';
import { Kit, lin } from './world/kit.js';
import { symbolStrip } from './world/textures.js';
import lounge from './world/lounge.js';
import vault from './world/vault.js';
import rooftop from './world/rooftop.js';
import backhouse from './world/backhouse.js';
import { wheelroom, slotroom, cardroom, bankroom, stage } from './world/bossrooms.js';

const BUILD = { lounge, vault, rooftop, backhouse, wheelroom, slotroom, cardroom, bankroom, stage };
// amb/key multiply the baked ambient and lamp light. hemi/dir drive the lights that the characters and gun see.
const MOODS = {
  calm:     { amb: [.92, .90, .92], key: [.95, .92, .88], glow: 1,    bulb: .95, chase: .35, hemi: .95, dir: .9,  fog: [1, 1, 1],        tint: [1, 1, 1] },
  fight:    { amb: [1.06, 1.0, .97], key: [1.12, 1.03, .95], glow: 1.08, bulb: 1.1, chase: .9, hemi: 1,   dir: 1,   fog: [1.1, 1, 1],      tint: [1, 1, 1] },
  boss:     { amb: [1.05, .44, .46], key: [1.5, .52, .36], glow: 1.05, bulb: 1.1, chase: 1.7, hemi: .92, dir: 1.1, fog: [1.5, .5, .55],   tint: [1.08, .82, .78] },
  jackpot:  { amb: [1.45, 1.12, .66], key: [1.75, 1.35, .68], glow: 1.25, bulb: 1.5, chase: 2.6, hemi: 1.12, dir: 1.15, fog: [1.6, 1.2, .8],  tint: [1.08, 1, .84] },
  blackout: { amb: [.17, .30, .52], key: [.27, .22, .21], glow: .72, bulb: .9, chase: .3, hemi: .78, dir: .62, fog: [.30, .45, .7],   tint: [.86, .96, 1.12] },
};
const KEYS = ['amb', 'key', 'fog', 'tint'], NUMS = ['glow', 'bulb', 'chase', 'hemi', 'dir'];

export function createWorld(mapId, { quality = 'high' } = {}) {
  const K = new Kit({ quality }), sym = K.track(symbolStrip());
  const def = (BUILD[mapId] || lounge)(K, sym);
  K.build(); for (const m of K.machines) m._bind();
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
  const strip = c => ({ minX: c.minX, minY: c.minY, minZ: c.minZ, maxX: c.maxX, maxY: c.maxY, maxZ: c.maxZ });
  const world = {
    id: mapId, group, background, fog, colliders: K.colliders.map(strip), bounds: def.bounds || { minX: -18, maxX: 18, minZ: -18, maxZ: 18 }, zones: def.zones, gates: def.gates,
    playerSpawn: def.playerSpawn, bossSpawn: def.bossSpawn || null, spawnPoints: def.spawnPoints.map(p => ({ x: p[0], z: p[1] })), pads: K.pads, machines: K.machines, lights: { hemi, dir },
    setMood(m) { if (!MOODS[m] || m === mood) return; mood = m; want = def.moods?.[m] || MOODS[m]; moving = 1; },
    pulse(s = 1) { pulse = Math.min(1.6, Math.max(pulse, s)); },
    update(dt, t) {
      dt = Math.min(dt, .1); clock = t; U.uTime.value = t;
      if (moving > .002) { const k = 1 - Math.exp(-dt * 5); moving *= 1 - k; for (let i = 0; i < 4; i++) { const a = cur[KEYS[i]], b = want[KEYS[i]]; for (let j = 0; j < 3; j++) a[j] += (b[j] - a[j]) * k; } for (let i = 0; i < 5; i++) { const n = NUMS[i]; cur[n] += (want[n] - cur[n]) * k; } }
      U.uChase.value = (U.uChase.value + dt * cur.chase * (1 + pulse * 2)) % 1000; if (pulse > 0) { pulse *= Math.exp(-dt * 3.2); if (pulse < .004) pulse = 0; }
      apply(); if (def.anim) def.anim(dt, t, meshes, cur); for (let i = 0; i < K.machines.length; i++) K.machines[i]._update(dt, t);
    },
    dispose() { K.dispose(); hemi.dispose(); dir.dispose(); },
  };
  apply(); return world;
}
