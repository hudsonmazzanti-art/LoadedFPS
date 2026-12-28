// Big Bones: dice in the hands, dice in the world, and the shop drawings.
import * as THREE from 'three';
import { Kit, loungeMaterial, xf, ball, torus, lathe, plate, hose } from '../weapons/kit.js';
import { addDie } from '../weapons/guns.js';
import { sleeve } from '../weapons/hands.js';
import { eyes, hump } from '../weapons/critters.js';

const PI = Math.PI, clamp = (x, a, b) => x < a ? a : x > b ? b : x, ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, back = x => { x = clamp(x, 0, 1) - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; };
// which number sits on each side of every die in this game. Opposite sides add to seven, like real ones
export const FACES = [[0, 0, 1, 5], [0, 0, -1, 2], [1, 0, 0, 3], [-1, 0, 0, 4], [0, 1, 0, 6], [0, -1, 0, 1]].map(([x, y, z, n]) => ({ v: new THREE.Vector3(x, y, z), n }));
const F = { pz: 5, nz: 2, px: 3, nx: 4, py: 6, ny: 1 };
const LOOK = { red: ['red', 'ivory'], ivory: ['ivory', 'red'], gold: ['mustard', 'ink'], teal: ['teal', 'ivory'] };
const geos = {};
/** a die 1 m across, centred, faces as in FACES */
export function dieMesh(look) {
  const c = geos[look] ||= (() => { const K = new Kit('house'), [a, b] = LOOK[look]; addDie(K, 'body', [0, 0, 0], .5, F, a, b, [0, 0, 0], { s: 2, em: .4, pem: .75, pr: .2 }); const m = K.flat(loungeMaterial('house', { fog: true })); m.geometry.computeBoundingSphere(); return m; })();
  return new THREE.Mesh(c.geometry, c.material);
}

// What the hero is doing with those hands right now. roller.js writes it, the models read it
export const HANDS = { thr: 9, side: 0, busy: false, back: 1, cash: 9, win: 9, out: 9, hot: 0, held: 0 };

/** an open, gloved, upturned palm. s: +1 right, -1 left. Centre of the palm at x,y,z */
function palm(K, part, s, x, y, z, r = 1) {
  const A = (g, f = 'glove') => K.add(part, xf(xf(g, 0, 0, 0, 0, -.18 * s, .10 * s, r), x, y, z), f), P = (w, ...q) => A(hose(q.map(a => [a[0] * s, a[1], a[2]]), w, 7, 3));
  A(xf(ball(.046, 14, 9), 0, -.018, .006, 0, 0, 0, 1.12, .52, 1.12));
  for (let i = 0; i < 3; i++) { const q = -.032 + i * .032; P([.0175, .0170, .0162, .0142], [q, -.014, -.030], [q * 1.22, -.006, -.066], [q * 1.28, .014, -.090], [q * 1.16, .040, -.094]); }
  P([.0185, .0178, .0165, .0145], [-.040, -.016, .016], [-.068, -.002, .000], [-.080, .020, -.016], [-.070, .042, -.026]); // thumb points to the middle
  for (let i = -1; i < 2; i++) K.add(part, xf(xf(hose([[i * .018, -.0415, -.004], [i * .017, -.0425, .014], [i * .015, -.0405, .032]], [.0013, .0027, .0013], 5, 2, 1), 0, 0, 0, 0, -.18 * s, .10 * s, r), x, y, z), 'gloveD');
  const to = [x + .097 * s, y - .20, z + .30], arm = 'a' + (s > 0 ? 'R' : 'L'); K.part(arm, ...to); sleeve(K, part, arm, [x + .012 * s, y - .022 * r, z + .036 * r], to, 1.12 * r); K.spot(s > 0 ? 'handR' : 'handL', part, x + .046 * s, y - .02, z + .02); K.spot(s > 0 ? 'ringR' : 'ringL', part, x + .036 * s, y + .004, z - .062);
}
// the tap target: never drawn, only its bounds are used
const tapBox = (K, w, h) => { K.part('reels', 0, .045, 0); for (const s of [-1, 1]) K.add('reels', xf(new THREE.PlaneGeometry(.0004, .0004), s * w / 2, .045 + s * h / 2, 0), 'glove'); };
const pose = (aspect, out, p) => { out.position.set(.020 + .185 * p, -.205 + .020 * p, -.560 + .110 * p); out.rotation.set(.10, .02 + .08 * p, 0); };

/** shared hand motion. t: seconds since the throw. returns how far the dice are back in the palms, 0 gone, 1 there */
function hands(p, s, st, spread) {
  const H = HANDS, t = H.thr, wind = t < .34 ? Math.sin(clamp(t / .34, 0, 1) * PI) : 0, reach = t < .12 ? ease(t / .06) : 1 - ease((t - .12) / .24), win = H.win < .9 ? Math.sin(clamp(H.win / .9, 0, 1) * PI) : 0, cash = H.cash < .42 ? Math.sin(clamp(H.cash / .42, 0, 1) * PI) : 0, sad = H.busy ? ease(Math.min(H.out / .25, 1)) : 0;
  for (const [k, q] of [['rh', 1], ['lh', -1]]) { const h = p[k]; if (!h) continue; const lead = spread ? 1 : H.side === q ? 1 : .55, fl = Math.sin(s.t * 2.1 + (q > 0 ? 0 : 1.6)) * .004;
    const o = st.home[k]; h.position.set(o.x - q * .035 * cash + q * .018 * win, o.y + fl + .055 * reach * lead + .075 * win + .020 * cash - .060 * sad + (win ? Math.sin(H.win * 46) * .010 * win : 0), o.z - .125 * reach * lead - .030 * cash); h.rotation.set(.50 * reach * lead - .30 * wind * lead * (1 - reach) - .30 * sad + .15 * win, 0, q * (.80 * cash + .15 * win - .35 * sad)); h.scale.setScalar(1 + .10 * wind * lead); }
  return H.busy ? 0 : H.back;
}
function juggled(m, home, k, ph, s, amp, sz = 1) { // a die that keeps hopping in the palm, and pops back up out of the sleeve after a throw
  m.visible = k > .02; if (!m.visible) return; const T = s.t * 3.1 + ph, u = (T / PI) % 1, hop = Math.sin(u * PI), live = HANDS.riding ? 1 : .55, e = back(k), q = Math.floor(T / PI);
  m.position.set(home.x, home.y + amp * hop * live * k - .16 * (1 - e) + (HANDS.win < .9 ? .075 * Math.sin(HANDS.win / .9 * PI) : 0), home.z); m.scale.setScalar(sz * Math.max(.05, Math.min(1.12, e)) * (1 + (hop < .12 && k >= 1 ? .05 : 0))); const spin = ease(u); m.rotation.set((q + spin) * PI / 2 * (live > .9 ? 1 : 0) + .18, .42 + ph * .2, .10 * Math.sin(T)); if (k < 1) m.rotation.x += (1 - k) * 7; return k >= 1 && live > .9 ? Math.max(0, 1 - hop * 3.2) : 0;
}
const glowUp = p => { if (p.halo) { p.halo.visible = HANDS.hot > 0; p.halo.scale.setScalar(1 + .06 * Math.sin(performance.now() * .012)); } };

export const models = {
  // a die in each hand
  bones: {
    muzzle: [0, .10, -.18], kick: .25, plain: true, pose,
    build(K, on) {
      if (on) { K.part('rh', .088, 0, .02); palm(K, 'rh', 1, .088, 0, 0); K.part('lh', -.088, 0, .02); palm(K, 'lh', -1, -.088, 0, 0); }
      K.part('d1', .088, .052, -.012); addDie(K, 'd1', [.088, .052, -.012], .043, F, 'skin', 'ivory', [0, 0, 0], { s: 2, pr: .2, pem: .4 });
      K.part('d2', -.088, .052, -.012); addDie(K, 'd2', [-.088, .052, -.012], .043, { pz: 6, nz: 1, px: 2, nx: 5, py: 3, ny: 4 }, 'skin', 'ivory', [0, 0, 0], { s: 2, pr: .2, pem: .4 });
      tapBox(K, .265, .160);
    },
    anim(p, s, st) { const k = hands(p, s, st, true); const a = juggled(p.d1, st.home.d1, k, 0, s, .055), b = juggled(p.d2, st.home.d2, k, PI * .5, s, .055); if (p.rh) { p.rh.position.y -= .011 * a; p.lh.position.y -= .011 * b; p.rh.rotation.x += .10 * a; p.lh.rotation.x += .10 * b; } // the palms give under the weight
      if (st.fi === 1 && k >= 1) { const c = Math.cos(st.fk * PI * 2), h = Math.abs(Math.sin(st.fk * PI * 2)); p.d1.position.x = st.home.d1.x * c; p.d2.position.x = st.home.d2.x * c; p.d1.position.y += .058 * h; p.d2.position.y += .012 * h; p.d2.position.z -= .05 * h; } // cascade: hand to hand and home again
      if (p.reels) p.reels.visible = false; },
  },
  // both hands round a leather cup heaped with dice
  fistful: {
    muzzle: [0, .14, -.20], kick: .7, plain: true, pose: (a, o, p) => { pose(a, o, p); o.position.y -= .012; },
    build(K, on) {
      K.part('cup', 0, .01, .02); const O = g => xf(g, 0, .02, 0, PI / 2 - .32); // mouth tips forward and up
      K.add('cup', O(lathe([[0, .070], [.055, .070], [.062, .060], [.066, 0], [.082, -.075], [.088, -.080], [.088, -.092], [.080, -.096], [.070, -.085], [.056, 0], [0, .02]], 24)), 'grip'); for (const [z, r] of [[.050, .0645], [-.066, .0815]]) K.add('cup', O(xf(torus(r, .0050, 6, 26), 0, 0, z)), 'engrave');
      { const S = new THREE.Shape(); S.moveTo(0, .026); S.lineTo(.019, 0); S.lineTo(0, -.026); S.lineTo(-.019, 0); S.closePath(); K.add('cup', xf(plate(S, .004, .0015), 0, .010, .0745, -.30, 0, 0, .7, .50, 1), 'skin'); }
      K.part('eye', 0, .048, .083, 'cup'); eyes(K, 'eye', g => xf(g, 0, .048, .083, -.32), .0135, .0195, 0, 0); for (const q of [-1, 1]) K.add('cup', hose([[q * .036, .070, .082], [q * .020, .078, .086], [q * .006, .072, .086]], [.0030, .0055, .0030], 6, 3), 'dark'); // it has opinions
      if (on) { palm(K, 'cup', 1, .098, -.040, .030, .95); palm(K, 'cup', -1, -.098, -.040, .030, .95); }
      K.part('d1', 0, .10, -.03); const D = [[.030, .108, -.040, 'red', .4], [-.032, .112, -.030, 'red', -.5], [.004, .134, -.058, 'ivory', .2], [.036, .118, .004, 'ivory', 1.1], [-.022, .120, .012, 'ivory', -.9]]; for (const [x, y, z, f, r] of D) addDie(K, 'd1', [x, y, z], .0255, F, f, f === 'red' ? 'ivory' : 'red', [r, r * 1.3, .3], { pr: .21, pem: .4 });
      tapBox(K, .265, .185);
    },
    anim(p, s, st) {
      const H = HANDS, t = H.thr, r = t < .1 ? ease(t / .06) : 1 - ease((t - .1) / .28), win = H.win < .9 ? Math.sin(H.win / .9 * PI) : 0, cash = H.cash < .42 ? Math.sin(H.cash / .42 * PI) : 0, sad = H.busy ? ease(Math.min(1, H.out / .25)) : 0, k = H.busy ? 0 : H.back, sh = k > .3 && t > .4 ? (H.riding ? 1 : .35) : 0;
      p.cup.position.set(st.home.cup.x + Math.sin(s.t * 21) * .004 * sh, st.home.cup.y + .05 * r + .06 * win - .05 * sad + Math.sin(s.t * 27) * .003 * sh - .05 * cash, st.home.cup.z - .10 * r - .05 * cash); p.cup.rotation.set(-.62 * r - .30 * sad - .35 * cash, 0, Math.sin(s.t * 19) * .05 * sh + .2 * win * Math.sin(H.win * 30));
      if (st.fi === 1) { const q = hump(st.fk); p.cup.rotation.x += .22 * q * Math.sin(st.fk * 26); p.cup.position.y += .02 * q; } const t2 = (s.t * .33) % 1; p.eye.scale.y = r > .2 || win ? 1.25 : t2 < .035 || H.busy ? .14 : 1; p.eye.position.x = st.home.eye.x + .003 * Math.sin(s.t * .9);
      p.d1.visible = k > .02; const e = back(k); p.d1.position.set(p.cup.position.x, st.home.d1.y + Math.abs(Math.sin(s.t * 13)) * .010 * sh - .10 * (1 - e) + p.cup.position.y - st.home.cup.y, st.home.d1.z + p.cup.position.z - st.home.cup.z); p.d1.rotation.set(p.cup.rotation.x, Math.sin(s.t * 9) * .2 * sh, p.cup.rotation.z); p.d1.scale.setScalar(Math.max(.05, e)); if (p.reels) p.reels.visible = false;
    },
  },
  // one enormous die, carried like a boulder
  boulder: {
    muzzle: [0, .12, -.25], kick: .5, plain: true, pose: (a, o, p) => { pose(a, o, p); o.position.y -= .030; },
    build(K, on) {
      if (on) { K.part('rh', .118, 0, .02); palm(K, 'rh', 1, .118, .012, .012, 1.05); K.part('lh', -.118, 0, .02); palm(K, 'lh', -1, -.118, .012, .012, 1.05); }
      K.part('d1', 0, .085, -.030); addDie(K, 'd1', [0, .085, -.030], .088, F, 'skin', 'ivory', [0, 0, 0], { s: 3, pr: .2, pem: .4 });
      for (const [x, y] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) for (const z of [-1, 1]) K.add('d1', xf(ball(.0185, 10, 7), x * .0755, .085 + y * .0755, -.030 + z * .0755), 'engrave');
      for (let i = 0; i < 2; i++) K.add('d1', xf(plate((() => { const S = new THREE.Shape(); S.moveTo(-.026, -.007); S.lineTo(.026, -.007); S.lineTo(.026, .007); S.lineTo(-.026, .007); S.closePath(); return S; })(), .002, .001, 1), .040, .085 + .054, .0585, 0, 0, .5 + i * PI / 2), 'tan'); // it has been dropped before
      tapBox(K, .265, .200);
    },
    anim(p, s, st) {
      const k = hands(p, s, st, true), m = p.d1, e = back(k), h = HANDS.held; m.visible = k > .02; m.position.set(0, st.home.d1.y + Math.sin(s.t * 2.1) * .004 - .24 * (1 - e) + (h ? Math.abs(Math.sin(s.t * 5)) * .012 : 0), st.home.d1.z); const w = st.fi === 1 ? st.fk : 0, land = h && k >= 1 ? Math.max(0, 1 - Math.abs(Math.sin(s.t * 5)) * 3) : 0; m.position.y += .035 * hump(w); if (p.rh) { p.rh.position.y -= .012 * land; p.lh.position.y -= .012 * land; } m.scale.set(1 + .05 * land, 1 - .07 * land, 1 + .05 * land).multiplyScalar(Math.max(.05, e)); m.rotation.set(.22 + (1 - k) * 5, .45 + Math.sin(s.t * .9) * .06 + ease(w) * PI * 2, .05 * Math.sin(s.t * 1.7)); if (p.reels) p.reels.visible = false;
    },
  },
};

const D2 = (x, y, r, w, n, c, k = '#fff0d2') => { const q = w * .27, P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] }[n]; return `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="${-w / 2}" y="${-w / 2}" width="${w}" height="${w}" rx="${w * .2}" fill="${c}"/><g fill="${k}" stroke="none">${P.map(([a, b]) => `<circle cx="${a * q}" cy="${b * q}" r="${w * .1}"/>`).join('')}</g></g>`; };
export const pips = D2;
export const art = {
  bones: (s, b) => D2(66, 56, -14, 58, 5, b) + D2(134, 44, 12, 58, 2, b) + `<path d="M30 92q36 8 72 0M98 80q36 8 72 0" fill="none" stroke-width="4"/>`,
  fistful: (s, b) => `<path d="M58 40h84l-10 52q-32 10-64 0z" fill="${s.grip}"/><path d="M62 58q38 10 76 0" stroke="#e0a03a" stroke-width="5" fill="none"/>` + D2(74, 30, -18, 27, 3, b) + D2(126, 28, 16, 27, 4, b) + D2(100, 21, 6, 27, 6, '#fff0d2', '#d8321f') + `<path d="M56 38q44 14 88 0" fill="none" stroke-width="6"/><ellipse cx="91" cy="68" rx="6" ry="8.100000000000001" fill="#fff" stroke-width="2"/><circle cx="92.2" cy="69.2" r="3.5999999999999996" fill="#211510" stroke="none"/><ellipse cx="109" cy="68" rx="6" ry="8.100000000000001" fill="#fff" stroke-width="2"/><circle cx="110.2" cy="69.2" r="3.5999999999999996" fill="#211510" stroke="none"/><path d="M100 76l6 6-6 6-6-6z" fill="${b}"/>`,
  boulder: (s, b) => D2(100, 48, -10, 82, 5, b) + `<path d="M20 84q14-10 28 4M152 90q14-12 28 0" fill="none" stroke-width="5"/>`,
};
