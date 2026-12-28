// What The Sharp's special weapons do. sharp.js keeps the poker: hands, draws, thrown cards. Each entry here may bring
//   send(H, cards, o, d, w, k, first)  throw these cards your own way
//   stroke(H, w, gun, card)            something held close: take the cards yourself once you know who was hit. card: an echo, takes nothing
//   lift(H, level) -> times, played(H, level, k)   a hand is being played
//   pose(H, vm, dt)                    after the model has moved
import * as THREE from 'three';
import { cardGeo, cardMats, GLOW } from './sharp-cards.js';
import { bigRake, swish } from './sharp-gear.js';
import { PAL } from '../config.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), a = V(), b = V(), c = V(), PI = Math.PI, clamp = (v, l, h) => Math.max(l, Math.min(h, v)), ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const ok = e => !e.dead && e.spawnT > .25;
const live = (H, u) => H.g.running && !H.g.player.dead && H.g.gun === u && H.g.state !== 'between';
/** one card meets one person at arm's length. Same rules as a thrown card: suit, rank, items, upgrades */
function touch(H, w, u, fx, card, e, k, first) {
  const g = H.g, p = g.player.pos, dx = e.pos.x - p.x, dz = e.pos.z - p.z, l = Math.hypot(dx, dz) || 1; b.set(dx / l, 0, dz / l);
  const q = { w, card, gun: u, first, k: H.power(card, w, k), hit: [], dist: l, fx: fx.fx, fk: fx.fk, pos: V(e.pos.x - b.x * e.r, clamp(p.y + 1.4, e.pos.y + .3, e.pos.y + e.h * .85), e.pos.z - b.z * e.r) }; H.strike(q, e, false, 0, b.clone());
}
/** cards on tables and other things to hit during a boss game: the one you face */
function prop(H, w, reach) {
  const g = H.g; if (!g.props.length) return false; const o = g.camera.position, d = c.set(0, 0, -1).applyQuaternion(g.camera.quaternion); let best = null, bk = .35;
  for (const q of g.props) { a.copy(q.pos).setY(q.pos.y + 1.3).sub(o); const l = a.length(), k = a.dot(d) / l - (g.bust(q) ? .3 : 0); if (l < reach + 1.5 && k > bk) { bk = k; best = q; } } if (!best) return false; g.volleyId = (g.volleyId || 0) + 1; g.hitProp(best, w); return true;
}
const inLane = (H, e, len, wide) => { // in the strip of floor in front of you, nothing in between. Returns how far
  const g = H.g, p = g.player, o = g.camera.position, x = e.pos.x - p.pos.x, z = e.pos.z - p.pos.z, sn = -Math.sin(p.yaw), cs = -Math.cos(p.yaw), f = x * sn + z * cs, s = Math.abs(x * cs - z * sn); if (f < 0 || f - e.r > len || s > wide + e.r || Math.abs(e.pos.y - p.pos.y) > 3.2) return 0;
  const l = Math.hypot(x, z) || 1, r = Math.min(e.r, l); return g.space.los(o.x, o.y, o.z, e.pos.x - x / l * r, Math.max(.4, Math.min(o.y, e.pos.y + e.h * .7)), e.pos.z - z / l * r) ? Math.max(.1, f) : 0;
};
const meshFor = (H, card) => { let q = H.stuck?.pop(); if (!q) { q = new THREE.Mesh(cardGeo('back'), cardMats().world); q.frustumCulled = false; } q.geometry = cardGeo(card.id); q.visible = true; H.g.scene.add(q); return q; };
const drop = (H, m) => { H.g.scene.remove(m); (H.stuck ||= []).push(m); };

export const ARMS = {
  // ------------------------------------------------ Paper Cut: a wide slash. As many new cards as people cut
  cut: {
    stroke(H, w, u, echo) {
      const g = H.g, first = u.first, fx = g.items.born({}); H.cutS = -(H.cutS || 1); H.cutU = 0; H.cutFx = fx.fx;
      g.after(.075 / g.stat.rate, () => {
        if (!live(H, u)) return; g.items.carry(fx); const L = g.enemies.filter(e => ok(e) && g.inSweep(e, w, .05)).sort((p, q) => p.d - q.d); let cards = [echo];
        if (!echo) { if (H.hold || !H.st.hand.length) return; if (!L.length && g.kit.has('bounce') && !g.props.length) H.st.draws++; cards = H.take(clamp(L.length, 1, 5)); H.read(); H.sync(); }
        g.volleyId = (g.volleyId || 0) + 1; L.forEach((e, i) => { touch(H, w, u, fx, cards[i % cards.length], e, echo ? .8 : 1, first); if (!e.dead) g.kit.push(e, g.player.pos.x, g.player.pos.z, 7, 2.6); }); g.items.carry(fx); g.items.swing(w, L);
        const hit = prop(H, w, w.close) || L.length; g.world.live?.blast(g, g.front(a, 2.4).setY(g.player.pos.y + 1.4), 2.6); if (hit) { g.hitstop = Math.max(g.hitstop, .035); g.addShake(.3); g.sfx('cut_hit', null, 1, .92 + Math.random() * .16); }
        if (L.length > 1 && !echo) g.fx.text3d(g.front(a, 3.4).setY(a.y + .5), `+${Math.min(5, L.length)} cards`, '#fff0d2');
      });
    },
    pose(H, vm, dt) {
      H.cutU = Math.min(1, (H.cutU ?? 1) + dt * 3.6 * H.g.stat.rate); const u = H.cutU, s = H.cutS || 1, m = swish(), R = vm.rig; if (m.parent !== vm.root.parent) vm.root.parent?.add(m);
      const wind = u < .12 ? ease(u / .12) : 1, sw = ease((u - .10) / .26), out = 1 - ease((u - .52) / .48), q = (1 - 2 * sw) * wind * out, up = wind * out, p = clamp((H.g.camera.aspect - .5) / .9, 0, 1); // q: +1 wound up on one side, -1 swung through to the other
      if (u < 1) { const E = a.set(.10, -.30, .22); Qd.setFromEuler(Ed.set(-up * .06, s * q * .40, -s * q * .72)); R.position.sub(E).applyQuaternion(Qd).add(E); R.quaternion.premultiply(Qd); R.position.x -= up * .10 * p; R.position.y += up * .05 + Math.sin(sw * PI) * .03; R.position.z -= up * .05; } // the arm swings from the elbow, which stays out of sight
      const k = (u - .10) / .36; m.visible = k > 0 && k < 1.3; if (m.visible) { const n = m.N * 18, head = ease(k), tail = ease((k - .55) / .75), i0 = Math.floor(tail * m.N) * 18, i1 = Math.floor(head * m.N) * 18; m.geometry.setDrawRange(i0, Math.max(0, i1 - i0)); m.position.set(0, -.40, -.05); m.rotation.set(.06, 0, .16 * s); const r = 1.28 * H.g.items.reach(); m.scale.set(-s * r, 1, r); void n; }
    },
  },
  // ------------------------------------------------ Three Card Monte: keep the hands coming
  monte: {
    lift(H, lvl) { if (lvl > 0) H.streak = H.streakT > 0 ? Math.min(6, H.streak + 1) : 0; else H.streak = 0; H.streakT = 6; return 1 + .12 * H.streak; },
    played(H, lvl) { if (H.streak > 1) H.g.fx.text3d(H.g.front(a, 4.2).setY(a.y + 1.15), `${H.streak + 1} in a row`, '#8ff0bd'); },
  },
  // ------------------------------------------------ Up the Sleeve: two barrels, break, two barrels. An ace after every hand
  ace: {
    send(H, sent, o, d, w, k, first) {
      const g = H.g; let card = sent[0]; const ace = H.sleeve > 0; if (ace) { H.sleeve = 0; card = { id: 'S14', rank: 14, suit: 'S' }; g.fx.text3d(g.front(a, 4).setY(a.y + .3), 'Ace!', '#ff7fa5'); g.sfx('cards_made', null, .9, 1.4); g.addShake(.35); }
      const q = H.toss(card, o, d, w, k * (ace ? 1.7 : 1), first); if (q && (ace || card.rank > 10)) q.pierce += ace ? 99 : 1; const mz = g.muzzleWorld(b); g.fx.muzzle(mz, d, ace ? PAL.pink : PAL.cream, 1.1); g.fx.tracer(mz, a.copy(o).addScaledVector(d, 16), ace ? PAL.pink : PAL.mustard, ace ? 2.2 : 1.1);
      if (!g.echoing && (H.barrel ^= 1) === 0) { g.fireCd += .50 / g.stat.rate; H.breakT = 0; g.after(.10, () => g.sfx('ace_break', null, .8)); }
    },
    played(H, lvl) { if (lvl > 0) { H.sleeve = 1; H.barrel = 0; H.breakT = .3; } },
    pose(H, vm, dt) { const s = H.st, L = vm.load; if (!L) return; const x = H.sleeve ? { c: { id: 'S14' } } : H.loose().at(-1), t = H.breakT, show = !!x && !(s.dealT > 0) && H.g.recoil < .5; L.visible = show; if (!show) return; const G = cardGeo(x.c.id); if (L.f.geometry !== G) { L.f.geometry = G; H.loadK = 0; } H.loadK = Math.min(1, (H.loadK || 0) + dt * 6); const k = ease(H.loadK); L.r.visible = !!H.sleeve; L.r.material = cardMats().hot; L.scale.setScalar(.058); L.position.set(0, .012 * (1 - k), .05 * (1 - k)); L.rotation.set(-PI / 2 + .25 * (1 - k), 0, 0); void t; },
  },
  // ------------------------------------------------ House Rake: far ones in, near ones out
  rake: {
    near: H => H.g.enemies.some(e => ok(e) && inLane(H, e, 4.3, 1.5)),
    stroke(H, w, u, echo) {
      const g = H.g, first = u.first, fx = g.items.born({}), shove = ARMS.rake.near(H); if (!echo) { H.rakeU = 0; H.rakeShove = shove; H.rakeYaw = g.player.yaw; H.rakeR = g.items.reach(); }
      g.after((shove ? .13 : .21) / Math.min(1.6, g.stat.rate), () => {
        if (!live(H, u)) return; g.items.carry(fx); const P = g.player, len = (shove ? 5 : w.close) * g.items.reach(), L = g.enemies.filter(e => ok(e) && inLane(H, e, len, 1.45)).sort((p, q) => p.d - q.d).slice(0, 9); let cards = [echo];
        if (!echo) { if (H.hold || !H.st.hand.length) return; if (!L.length && g.kit.has('bounce') && !g.props.length) H.st.draws++; cards = H.take(clamp(L.length, 1, 3)); H.read(); H.sync(); }
        g.volleyId = (g.volleyId || 0) + 1; const T = .40, sn = -Math.sin(P.yaw), cs = -Math.cos(P.yaw);
        L.forEach((e, i) => { touch(H, w, u, fx, cards[i % cards.length], e, (shove ? 1.35 : 1) * (echo ? .7 : 1), first); if (e.dead || e.cfg.boss || e.gold > 0) return; const s = e.type === 'bouncer' ? .6 : 1; e.ballistic = false; if (shove) { e.vel.set(sn * 15 * s, e.hover ? 0 : 4.2 * s, cs * 15 * s); H.sweeps.push({ e, t: .5, x: sn * 15 * s, z: cs * 15 * s, dm: w.dmg * .6 * g.dmgMul(), hit: [e] }); } else { const l = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z), v = Math.min(17, Math.max(0, l - 2.7) / T) * s, x = (P.pos.x - e.pos.x) / (l || 1), z = (P.pos.z - e.pos.z) / (l || 1); e.vel.set(x * v, e.hover ? 0 : .5 * g.gravity * T * .8, z * v); g.items.stun(e, .55 + T); e.dance = 0; e.dragT = T; H.sweeps.push({ e, t: T, x: x * v, z: z * v, drag: true, dizzy: .6 }); } if (!e.hover) e.grounded = false; });
        g.items.carry(fx); g.items.swing(w, L); prop(H, w, len); if (!shove) g.magnet = Math.max(g.magnet, .9); g.world.live?.blast(g, g.front(a, len * .5).setY(P.pos.y + .8), 1.6);
        for (let i = 1; i < 4; i++) g.fx.smoke(a.set(P.pos.x + sn * len * i / 4, P.pos.y + .15, P.pos.z + cs * len * i / 4), .7); g.sfx(L.length ? 'rake_hit' : 'rake_drag', null, 1, .94 + Math.random() * .12); if (L.length) { g.addShake(.35); g.hitstop = Math.max(g.hitstop, .03); }
      });
    },
    tick(H, dt) { // people on their way: dragged ones keep coming, shoved ones knock over whoever they meet
      const g = H.g; for (let i = H.sweeps.length - 1; i >= 0; i--) { const s = H.sweeps[i], e = s.e; s.t -= dt; if (e.dead || s.t <= 0) { H.sweeps.splice(i, 1); if (s.drag && !e.dead) { e.vel.x *= .15; e.vel.z *= .15; e.dance = 0; g.items.stun(e, s.dizzy); } continue; }
        { const k = s.drag ? 1 : .35 + 1.3 * s.t; e.vel.x = s.x * k; e.vel.z = s.z * k; } if (s.drag) continue; for (const o of g.enemies) if (ok(o) && !s.hit.includes(o) && Math.hypot(o.pos.x - e.pos.x, o.pos.z - e.pos.z) < o.r + e.r + .4 && Math.abs(o.pos.y - e.pos.y) < 1.6) { s.hit.push(o); g.fx.sparkle(a.set((o.pos.x + e.pos.x) / 2, e.pos.y + 1.2, (o.pos.z + e.pos.z) / 2), PAL.mustard); g.sfx('cards_slam', o.pos, .5, 1.5); if (!o.cfg.boss) g.kit.push(o, e.pos.x, e.pos.z, 8, 3); H.byHand = false; g.damage(o, s.dm, 'normal'); g.damage(e, s.dm * .5, 'normal'); if (e.dead) break; } }
      // the big rake on the floor
      const u = H.rakeU = Math.min(1, (H.rakeU ?? 1) + dt * 1.9 * Math.min(1.6, g.stat.rate)); if (u >= 1) { if (H.rakeOn) { H.rakeOn = false; g.scene.remove(bigRake().G); } return; }
      const M = bigRake(), P = g.player, y = H.rakeYaw = P.yaw, len = (H.rakeShove ? 4.6 : 9) * (H.rakeR || 1), k = H.rakeShove ? (u < .3 ? .32 + .68 * ease(u / .3) : 1 - .8 * ease((u - .5) / .5)) : u < .34 ? ease(u / .34) : 1 - .82 * ease((u - .40) / .55); if (!H.rakeOn) { H.rakeOn = true; g.scene.add(M.G); }
      const sn = -Math.sin(y), cs = -Math.cos(y), f = Math.max(1.5, len * k), x = P.pos.x + sn * f, z = P.pos.z + cs * f, gy = P.pos.y; M.head.position.set(x, gy + .02 + (H.rakeShove ? 0 : .55 * Math.max(0, 1 - u / .34)), z); M.head.rotation.set(H.rakeShove ? -.25 : .18, y, 0, 'YXZ'); M.head.scale.set(1, 1, 1);
      { const C = g.camera, q = clamp((C.aspect - .5) / .9, 0, 1); a.set(.17 + .30 * q, -.46, -.62).applyQuaternion(C.quaternion).add(C.position); } b.set(x, M.head.position.y + .36, z); M.pole.position.copy(a).lerp(b, .5); c.copy(b).sub(a); const l = c.length(); M.pole.scale.set(1, 1, l); M.pole.quaternion.setFromUnitVectors(FWD, c.divideScalar(l)); M.G.visible = true; if ((H.rakeDust = (H.rakeDust || 0) - dt) < 0 && u > .3 && u < .9) { H.rakeDust = .07; g.fx.smoke(a.set(x + cs * (Math.random() * 2 - 1), gy + .1, z - sn * (Math.random() * 2 - 1)), .5); }
    },
  },
  // ------------------------------------------------ Calling Card: pins that go off together
  pin: {
    /** pin a card on e, or on the wall when e is null */
    stick(H, q, e, at, n) {
      if (e?.dead) { return ARMS.pin.hop(H, { card: q.card, w: q.w, k: q.k, fx: q.fx, fk: q.fk }, at); } if (H.pins.length >= 18) ARMS.pin.pop(H, H.pins[0], 0, .6); const m = meshFor(H, q.card), p = { m, e, card: q.card, w: q.w, k: q.k, fx: q.fx, fk: q.fk, t: 0, at: V().copy(at), o: V(), r: 0 }; m.scale.setScalar(.36);
      if (e) { p.o.set(at.x - e.pos.x, clamp(at.y - e.pos.y, .4, e.h * .9), at.z - e.pos.z); const l = Math.hypot(p.o.x, p.o.z) || 1, R = e.r * .95; p.o.x *= R / l; p.o.z *= R / l; p.y0 = e.yaw || 0; p.r = Math.atan2(p.o.x, p.o.z); } else { p.at.addScaledVector(n, .06); a.copy(p.at).add(n); m.position.copy(p.at); m.lookAt(a); p.wall = 5; } p.z = Math.random() - .5; H.pins.push(p); H.g.sfx('pin_stick', at, .6, .95 + Math.random() * .15);
    },
    /** whoever wore it is gone: the card flies on to the next one */
    hop(H, p, at) { const g = H.g, n = g.nearest(at, 13, []); if (n && p.k > .25) { a.copy(at); H.toss(p.card, a, b.set(0, 1, 0), p.w, .6, false, n); } },
    pop(H, p, i, lvl) {
      const k = H.pins.indexOf(p); if (k < 0) return; H.pins.splice(k, 1); drop(H, p.m); const g = H.g; if (p.e) p.at.set(p.e.pos.x + p.o.x, p.e.pos.y + p.o.y, p.e.pos.z + p.o.z); g.items.carry({ fx: p.fx, fk: p.fk }); g.fx.explosion(a.copy(p.at), 1.9, GLOW[p.card.suit]); g.sfx('explode', p.at, .45, 1.25 + i * .04); H.area(b.set(p.at.x, p.at.y, p.at.z), 1.9, p.w.pin * p.k * (.8 + .16 * lvl), 1, lvl > 3, 3);
    },
    played(H, lvl) { const w = H.g.wave, L = [...H.pins]; if (L.length > 2) H.g.fx.text3d(H.g.front(a, 4.2).setY(a.y + 1.15), `${L.length} cards called`, '#8ff0bd'); L.forEach((p, i) => H.g.after(.18 + i * .055, () => { if (H.g.wave === w && H.g.running) this.pop(H, p, i, lvl); })); },
    tick(H, dt) { for (let i = H.pins.length - 1; i >= 0; i--) { const p = H.pins[i], e = p.e; p.t += dt; if (e) { if (e.dead) { H.pins.splice(i, 1); drop(H, p.m); this.hop(H, p, a.copy(p.m.position).clone()); continue; } const y = (e.yaw || 0) - p.y0, cs = Math.cos(y), sn = Math.sin(y), x = p.o.x * cs + p.o.z * sn, z = p.o.z * cs - p.o.x * sn; p.m.position.set(e.pos.x + x, e.pos.y + p.o.y, e.pos.z + z); p.m.rotation.set(-.15, p.r + y, p.z + .5 * Math.exp(-p.t * 7) * Math.sin(p.t * 40), 'YXZ'); p.m.scale.setScalar(.36 * (1 + .5 * Math.exp(-p.t * 9))); } else if ((p.wall -= dt) < 0) { H.pins.splice(i, 1); drop(H, p.m); } } },
    pose(H, vm, dt) { const s = H.st, L = vm.load; if (!L) return; const x = H.loose()[0], q = vm.st.pull ?? 1, show = !!x && !(s.dealT > 0) && q > .02; L.visible = show; if (!show) return; const G = cardGeo(x.c.id); if (L.f.geometry !== G) L.f.geometry = G; L.r.visible = false; L.scale.setScalar(.062 * ease(q * 2)); L.position.set(0, 0, 0); L.rotation.set(-PI / 2, 0, 0); void dt; },
  },
  // ------------------------------------------------ Full Circle: a ring of cards at your belt
  ring: {
    send(H, sent, o, d, w, k, first) { for (const x of sent) { if (H.ring.length >= w.load + 2) ARMS.ring.fly(H); const m = meshFor(H, x), F = H.g.items.born({}); H.ring.push({ card: x, m, w, k, first, u: H.g.gun, t: 0, fx: F.fx, fk: F.fk, hit: new Map() }); H.g.sfx('ring_add', null, .7, .9 + H.ring.length * .07); } if (H.ring.length >= w.load + (H.charm('triple') ? 2 : 0)) H.ringGo = .22; },
    fly(H) { // the whole ring leaves, one card after another, each to its own target
      const g = H.g, L = H.ring.splice(0), t = H.target(a, 45), T = g.enemies.filter(e => ok(e) && (e === t || e.d < 26)).sort((p, q) => (p === t ? -9 : p.d) - (q === t ? -9 : q.d)); H.ringGo = 0; if (!L.length) return; g.sfx('ring_go', null, 1); g.addShake(.25);
      L.forEach((r, i) => { const e = T.length ? T[t ? (i % 2 ? (i >> 1) % T.length : 0) : i % T.length] : null, p = r.m.position; drop(H, r.m); a.copy(p); b.set(p.x - g.player.pos.x, .8, p.z - g.player.pos.z).normalize(); if (!e) { b.set(0, 0, -1).applyQuaternion(g.camera.quaternion); } H.toss(r.card, a, b, r.w, 1.35 * r.k, r.first && !i, e); });
    },
    played(H) { if (H.ring.length) H.ringGo = Math.max(H.ringGo || 0, .05); },
    tick(H, dt) {
      const g = H.g, L = H.ring, P = g.player.pos, n = L.length; if (!n) return; H.ringA = (H.ringA || 0) + dt * (H.ringGo > 0 ? 13 : 5.2); const go = H.ringGo > 0; if (go && (H.ringGo -= dt) <= 0) return ARMS.ring.fly(H); H.ringR = (H.ringR ?? 2.5) + ((go ? 1.5 : 2.5) - (H.ringR ?? 2.5)) * Math.min(1, dt * 8);
      for (let i = n - 1; i >= 0; i--) { const r = L[i]; r.t += dt; const want = i / n * PI * 2; r.a = r.a === undefined ? want : r.a + (want - r.a) * Math.min(1, dt * 7); const w = H.ringA + r.a, e = ease(r.t * 4), R = H.ringR * e * (1 + r.fx.size * .1); r.m.position.set(P.x + Math.cos(w) * R, P.y + 1.02 + .16 * Math.sin(w * 2 + i) + .3 * (1 - e), P.z + Math.sin(w) * R); r.m.rotation.set(-PI / 2 + .75, -w - PI / 2, r.t * 11, 'YXZ'); r.m.scale.setScalar(.45 * e * (1 + r.fx.size * .3));
        for (const q of g.enemies) if (ok(q) && Math.hypot(q.pos.x - r.m.position.x, q.pos.z - r.m.position.z) < q.r + .5 && Math.abs(q.pos.y - P.y) < 2.4 && !(r.hit.get(q) > r.t - .45)) { r.hit.set(q, r.t); touch(H, r.w, r.u, r, r.card, q, .5, false); if (!q.dead) g.kit.push(q, P.x, P.z, 4, 0); }
        for (const s of g.shots) if (!s.mine && !s.mortar && s.life > 0 && Math.hypot(s.pos.x - r.m.position.x, s.pos.z - r.m.position.z) < .95 && Math.abs(s.pos.y - P.y - 1) < 1.9) { s.life = 0; g.fx.sparkle(s.pos, PAL.teal); g.sfx('ricochet', s.pos, .5, 1.5); drop(H, r.m); L.splice(i, 1); break; } }
    },
    pose(H, vm, dt) { const s = H.st, L = vm.load; if (!L) return; const x = H.loose()[0], show = !!x && !(s.dealT > 0); L.visible = show; if (!show) return; const G = cardGeo(x.c.id), T = H.t; if (L.f.geometry !== G) { L.f.geometry = G; H.loadK = 0; } H.loadK = Math.min(1, (H.loadK || 0) + dt * 7); L.r.visible = false; L.scale.setScalar(.050 * ease(H.loadK)); L.position.set(.004 * Math.sin(T * 9), .006 * Math.sin(T * 3), 0); L.rotation.set(-.3, T * 3.2, .15 * Math.sin(T * 2)); },
  },
  duo: {},
  /** every frame, whatever is in hand: cards already out in the room keep going */
  update(H, dt) { if (H.streakT > 0) H.streakT -= dt; if (H.pins.length) this.pin.tick(H, dt); if (H.ring.length) this.ring.tick(H, dt); if (H.sweeps.length || H.rakeOn || (H.rakeU ?? 1) < 1) this.rake.tick(H, dt); if (H.g.gun.cfg.arm !== 'cut') swish().visible = false; },
  clear(H) { for (const p of H.pins) drop(H, p.m); H.pins.length = 0; for (const r of H.ring) drop(H, r.m); H.ring.length = 0; H.sweeps.length = 0; H.ringGo = 0; H.rakeU = 1; if (H.rakeOn) { H.rakeOn = false; H.g.scene.remove(bigRake().G); } swish().visible = false; },
  /** autofire for the two that have no crosshair to wait for */
  wants(H, w) { const g = H.g, far = w.arm === 'rake'; for (const e of g.enemies) if (!e.dead && e.spawnT > .4 && !(e.guard && g.props.length) && (far ? inLane(H, e, w.close * .92, .9) : g.inSweep(e, w, .45))) return true; return false; },
};
const FWD = V(0, 0, 1), Qd = new THREE.Quaternion(), Ed = new THREE.Euler();
