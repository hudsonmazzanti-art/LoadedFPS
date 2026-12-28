// What every weapon does with its weight: fidgets, sprint, dash, jump, landing, the lever hand, jackpots and the pose at the end of a round.
// Layers add up on top of the springs in game.js. Nothing here delays a shot: firing cuts every flourish in one or two frames.
import * as THREE from 'three';
import { HOUSE } from './reels.js';
import { spr, ease, hump, hold } from './critters.js';

const clamp = (x, a, b) => x < a ? a : x > b ? b : x, ball = new THREE.Vector3(), at = new THREE.Vector3(), to = new THREE.Vector3(), MI = new THREE.Matrix4();
const band = (x, a, b, c, d) => ease((x - a) / (b - a)) * (1 - ease((x - c) / (d - c)));

export function rigMotion({ rig, p, home, st, def, id, bits, hands }) {
  const fid = def.fid || [1.5, 1.9, 1.2], calm = def.calm ?? 1, slot = !def.plain, L = home.lever, H = home.rh; let idle = 0, next = 0, joyT = 0, joyD = 1, winT = 0, was = -1, land = 0, air = false, cheer = 0, wave = 0, eject = bits.eject || null, clearT = 0;
  return {
    fidget(i) { st.fi = i; st.fk = 0; }, cheer() { cheer = 2.4; },
    read(S, dt) {
      const g = S.g, P = g?.player, X = g?._spr?.x; if (st.fired) { idle = 0; st.fi = -1; st.last = !!g?.gun.last; cheer = 0; }
      st.lx += ((X ? clamp(X[4] + X[0] * 1.5, -.3, .3) : 0) - st.lx) * Math.min(1, dt * 30); st.ly = X ? clamp(X[1] * 1.5 + X[3] * .4, -.12, .12) : 0;
      if (g && g.gun.cfg.melee) st.side = g.swS || 1; const sp = P ? Math.hypot(P.vel.x, P.vel.z) : 0; st.run += ((P?.grounded && sp > 4 && S.recoil <= 0 ? Math.min(1, sp / 6.3) : 0) - st.run) * Math.min(1, dt * 9);
      st.dry = S.ammo <= 0 ? 1 : 0; st.lowK += ((slot && S.reload < 0 && S.ammo > 0 && S.ammo <= .25 ? 1 : 0) - st.lowK) * Math.min(1, dt * 9);
      if (was >= 0 && S.reload < 0 && g && (g.gun.tier === 'jackpot' || g.gun.tier === 'mega')) joyT = joyD = g.gun.tier === 'mega' ? 2.4 : 1.25; was = S.reload; joyT = Math.max(0, joyT - dt); st.joy = joyT / joyD * (S.recoil > 0 ? .45 : 1);
      cheer = Math.max(0, cheer - dt); clearT = g?.state === 'clear' ? clearT + dt : 0; const won = cheer > 0 || (clearT > 0 && clearT < 2.8 && !P.dead); winT = won ? winT + dt : 0; st.win += ((won ? 1 : 0) - st.win) * Math.min(1, dt * (won ? 9 : 16));
      // restless hands: three different things to do, one at a time
      idle = S.recoil > 0 || S.reload >= 0 || won || sp > 1.2 || (g && g.swapT > 0) ? 0 : idle + dt; if (idle > 5.5 && st.fi < 0) { st.fi = next; st.fk = 0; next = (next + 1) % 3; idle = 0; }
      if (st.fi >= 0) { st.fk += dt / fid[st.fi]; if (st.fk >= 1 || S.recoil > 0 || S.reload >= 0) { st.fi = -1; st.fk = 0; } }
      if (st.fired && g?.fx.eject && eject && !(g.gun.cfg.melee)) { eject.getWorldPosition(at); at.multiplyScalar(1.1).applyQuaternion(g.camera.quaternion).add(g.camera.position); to.set(1, 0, 0).applyQuaternion(g.camera.quaternion); g.fx.eject(id, at, to, P.pos.y); }
    },
    pose(S, dt, kick) {
      const g = S.g, P = g?.player, r = S.recoil, o = st.open, t = S.t, f0 = st.fi === 0 ? hold(st.fk, .2, .74) * calm : 0, f2 = st.fi === 2 ? st.fk : 0, joy = st.joy, win = st.win;
      // recoil: all of it on the first frame, then past the mark and back
      const tall = g ? clamp((g.camera.aspect - .5) / .9, 0, 1) : 1, kr = .070 + .058 * tall; // a phone held upright has no room for muzzle climb: the kick goes backward instead
      const k = kick * (st.last ? 1.45 : 1) * (r > .34 ? ((r - .34) / .66) ** 1.7 : r > 0 ? -.17 * Math.sin(r / .34 * Math.PI) : 0), side = r > .34 ? st.side * (r - .34) / .66 : 0;
      let q = 0; if (P) { const up = !P.grounded; if (up && !air && P.vel.y > 3) q += 1.1; air = up; if (P.land > land + .05) q -= Math.min(2.4, 1 + P.land); land = P.land; } const sq = spr(st, 'squash', 0, 330, 13, dt, q), fall = air ? clamp(-P.vel.y * .012, -.09, .10) : 0, fl = spr(st, 'fall', fall, 150, 13, dt), dash = spr(st, 'dash', P && P.dashT > 0 ? 1 : 0, 420, 24, dt);
      const room = .35 + .65 * tall, beat = Math.sin(t * 12), hop = Math.abs(beat), lift = win * room * (.030 + .022 * hop) + joy * .020 * hop, pump = win * ease(winT * 5) * (1 - ease((winT - .16) / .3)), fun = f2 && !slot ? hump(f2) * calm : 0; wave += (Math.min(1, win * 1.1) - wave) * Math.min(1, dt * 10);
      const bob = Math.sin(t * 1.7), near = st.lowK * Math.sin(t * 46) * .0009;
      rig.position.set(clamp(S.bobX || 0, -1, 1) * .012 + side * .005 * kick - .014 * o - .030 * f0 + near + dash * .010, bob * .0016 + (-.012 + .017 * tall) * k + .022 * o - .10 * st.tick + .012 * f0 + lift + .07 * room * pump + .035 * fun - .10 * fl - .012 * dash - (st.dry && slot && S.reload < 0 && r <= 0 ? .008 : 0), .058 * k + .020 * o + .040 * dash + .030 * f0 - .03 * pump);
      rig.rotation.set(kr * k + .05 * o + Math.sin(t * 1.3) * .004 + .35 * st.tick + .10 * f0 + .22 * room * pump + fl * .9 + .06 * dash - .05 * joy * beat, side * .03 * kick + Math.sin(t * .9) * .003 + (def.plain ? .30 : .46) * f0, side * .060 * kick + .05 * o - .55 * st.tick * (st.tilt || 0) - .34 * f0 + .10 * beat * joy + .055 * win * Math.sin(t * 6) - .10 * dash);
      rig.scale.set(1 - .045 * sq, 1 + .07 * sq, 1 - .02 * sq + .05 * dash);
      if (S.reload >= 0) { const w = band(S.reload, .012, .06, .065, .17); rig.position.y -= .020 * w; rig.rotation.x -= .07 * w; rig.rotation.z -= .05 * w; } // the pull
      if (g?.fx.look) g.fx.look(id, g.vm);
      if (!hands) return;
      if (def.plain && p.lhe && p.rhe && g) { rig.updateWorldMatrix(true, false); MI.copy(rig.matrixWorld).invert(); p.lhe.position.set(-.27, -.50, .06).applyMatrix4(MI); p.rhe.position.set(.27, -.50, .06).applyMatrix4(MI); } // shoulders stay put, the hoses stretch
      // right hand: leaves the grip, hooks a thumb over the lever and yanks. One finger always looks after the trigger
      if (p.trig) p.trig.rotation.x = -.55 * Math.min(1, r * 1.6);
      if (slot && H && L) {
        const flick = f2 ? band(f2, .05, .28, .62, .92) : 0, w = Math.max(S.reload >= 0 ? band(S.reload, -.012, .022, .135, .26) : 0, flick); if (flick) p.lever.rotation.x += .55 * hump((f2 - .3) / .2);
        const a = p.lever.rotation.x, y0 = .076, z0 = .046, c = Math.cos(a), n = Math.sin(a); ball.set(HOUSE.x + .120, HOUSE.y + y0 * c - z0 * n, HOUSE.z + y0 * n + z0 * c); p.rh.position.set(H.x + (ball.x - H.x + .010) * w + .050 * Math.sin(w * Math.PI), H.y + (ball.y - H.y + .022) * w, H.z + (ball.z - H.z + .022) * w); p.rh.rotation.set(-.35 * w + a * .30 * w, .30 * w, -.50 * w + (flick ? .2 * Math.sin(t * 20) * flick : 0));
        if (p.ra) p.ra.position.set(home.ra.x + .09 * w, home.ra.y + .06 * w, home.ra.z);
      }
      // left hand: slides with the kick, floats off in the air, waves when the round is won
      if (p.lh && slot) { const h = home.lh, b = wave, tap = f2 ? Math.max(0, Math.sin(f2 * 30)) * hump(f2) : 0; p.lh.position.set(h.x - .085 * b, h.y + .060 * b - .018 * tap + .012 * clamp(fl * 8, 0, 1), h.z + .018 * k + .05 * b); p.lh.rotation.set(.12 * tap - .6 * b, 0, (.55 + .40 * Math.sin(t * 13)) * b); }
    },
  };
}
