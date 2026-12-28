// Big Bones' seven other weapons: what he holds, what flies about in the room, and the shop drawings. What they do is in roller-arms.js
import * as THREE from 'three';
import { Kit, loungeMaterial, xf, box, ball, torus, lathe, plate, hose } from '../weapons/kit.js';
import { addDie } from '../weapons/guns.js';
import { glove, handRight, mirrored, sleeve } from '../weapons/hands.js';
import { sculpt, lump, stroke } from '../sculpt.js';
import { hump } from '../weapons/critters.js';
import { FACES, HANDS, F, palm, tapBox, pose, hands, dieMesh, pips } from './roller-art.js';

const PI = Math.PI, TAU = PI * 2, clamp = (x, a, b) => x < a ? a : x > b ? b : x, ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, back = x => { x = clamp(x, 0, 1) - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; };
const PIP = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] };
/** pips as flat dots in the XY plane, facing +Z. q: how far apart, r: how big */
const dots = (n, q, r, seg = 9) => PIP[n].map(([x, y]) => new THREE.CircleGeometry(n === 1 ? r * 1.5 : r, seg).translate(x * q, y * q, 0));

// ------------------------------------------------------------ shapes shared by the hand and the room. T puts them in place
export const TOP_SIDES = [1, 2, 3, 6, 5, 4].map((n, i) => { const t = (i + .5) * PI / 3; return { n, t, v: new THREE.Vector3(Math.sin(t), 0, Math.cos(t)) }; });
/** a six-sided top, 1 tall, tip at the origin */
function top(K, part, T, c = 'red', pc = 'ivory') {
  const hex = (r0, r1, h, y) => { const g = new THREE.CylinderGeometry(r0, r1, h, 6).toNonIndexed(); g.computeVertexNormals(); return T(g.translate(0, y, 0)); };
  K.add(part, hex(.42, .42, .38, .52), c); K.add(part, hex(.42, .05, .32, .17), 'mustard'); K.add(part, hex(.30, .42, .06, .74), c === 'red' ? 'ivory' : 'red');
  K.add(part, T(xf(lathe([[.0, 0], [.062, 0], [.050, -.13], [.095, -.17], [.095, -.23], [0, -.26]], 10), 0, .76, 0, -PI / 2 + PI)), 'walnut');
  for (const s of TOP_SIDES) for (const g of dots(s.n, .105, .046, 8)) K.add(part, T(g.translate(0, .52, .3665).rotateY(s.t)), pc, { ao: 0, em: .4 });
}
/** a yo-yo 1 across that shows a die on both sides, axle along X */
function yoyo(K, part, T, c = 'red', faces = true) {
  K.add(part, T(lathe([[0, .27], [.33, .27], [.45, .235], [.50, .16], [.46, .07], [.15, .045], [.15, -.045], [.46, -.07], [.50, -.16], [.45, -.235], [.33, -.27], [0, -.27]], 22).rotateY(PI / 2)), c);
  for (const s of [1, -1]) { K.add(part, T(new THREE.CircleGeometry(.335, 20).translate(0, 0, .274).rotateY(s * PI / 2)), c === 'red' ? 'ivory' : 'red', { ao: 0 }); if (faces) for (const g of dots(s > 0 ? 5 : 4, .145, .058)) K.add(part, T(g.translate(0, 0, .278).rotateY(s * PI / 2)), c === 'red' ? 'red' : 'ivory', { ao: 0 }); }
}
/** a domino, 1 tall, standing on its front edge at the origin, dots on the back (-Z), so they look up when it has fallen */
function domino(K, part, T, a, b, c = 'ivory') {
  K.add(part, T(box(.52, 1, .13, .035).translate(0, .5, -.065)), c, { ao: .15 }); K.add(part, T(box(.38, .024, .01, .003).translate(0, .5, -.131)), 'ink'); const pc = c === 'ivory' ? 'ink' : 'ivory';
  if (a) half(K, part, T, a, .745, pc); if (b) half(K, part, T, b, .255, pc);
}
const half = (K, part, T, n, y, pc) => { for (const g of dots(n, .125, .052, 8)) K.add(part, T(g.rotateY(PI).translate(0, y, -.1325)), pc, { ao: 0 }); };
/** a round bomb with dots, 1 across */
function bomb(K, part, T, seg = 18) {
  K.add(part, T(new THREE.SphereGeometry(.46, seg, Math.round(seg * .7))), 'ink', { gloss: .9 }); const D = [[0, 0, 5], [PI / 2, 0, 3], [PI, 0, 2], [-PI / 2, 0, 4], [0, PI / 2, 1]];
  for (const [y, x, n] of D) for (const [u, v] of PIP[n]) K.add(part, T(new THREE.CircleGeometry(n === 1 ? .085 : .062, 9).translate(0, 0, .468).rotateX(-v * .36 + x).rotateY(y + u * .36)), 'ivory', { ao: 0, em: .3 });
  K.add(part, T(xf(lathe([[0, .02], [.15, .02], [.15, -.08], [0, -.08]], 12), 0, .43, 0, PI / 2)), 'mustard');
}
const ID = g => g, meshes = {};
const solid = (key, f) => meshes[key] ||= (() => { const K = new Kit('house'); K.part('body'); f(K); const m = K.flat(loungeMaterial('house', { fog: true })); m.geometry.computeBoundingSphere(); return m; })();
const BUILD = {
  top: K => top(K, 'body', ID), topw: K => top(K, 'body', ID, 'ivory', 'red'), yo: K => yoyo(K, 'body', ID), yow: K => yoyo(K, 'body', ID, 'teal'), bomb: K => { bomb(K, 'body', ID); K.add('body', hose([[0, .5, 0], [.03, .62, .02], [.12, .68, .02]], [.03, .028, .024], 6, 3), 'ivory'); },
  tile: K => domino(K, 'body', ID, 4, 3), link: K => K.add('body', torus(.07, .024, 6, 14).scale(2.3, 1, 1), 'mustard'), bigtile: K => domino(K, 'body', ID, 0, 0, 'red'), string: K => K.add('body', new THREE.CylinderGeometry(1, 1, 1, 5, 1, true), 'ivory', { ao: 0, em: .6 }),
};
/** something of his for the room. Geometry and paint are shared */
export function toyMesh(look) {
  if (look === 'die') return dieMesh('red'); if (look !== 'tile') { const m = solid(look, BUILD[look]); return new THREE.Mesh(m.geometry, m.material); }
  const B = solid('bigtile', BUILD.bigtile), G = new THREE.Group(), H = [.745, .255].map(() => new THREE.Mesh(B.geometry, B.material)); G.add(new THREE.Mesh(B.geometry, B.material), ...H); G.show = (x, y) => [x, y].forEach((n, i) => { H[i].geometry = solid('half' + n + i, K => half(K, 'body', ID, n, i ? .255 : .745, 'ivory')).geometry; }); return G;
}
export function toyMany(look, n) { const m = solid(look, BUILD[look]), I = new THREE.InstancedMesh(m.geometry, m.material, n); I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); I.count = 0; I.frustumCulled = false; return I; }

// ------------------------------------------------------------ hands
/** a closed fist, knuckles forward, seen from behind. s: 1 right, -1 left */
function fist(K, part, s, x, y, z, r = 1, el = null) {
  const M = q => [q[0] * s, q[1], q[2]], fs = [-1, 0, 1].map(i => [[i * .028, .014, -.030], [i * .030, .010, -.066], [i * .029, -.022, -.072], [i * .026, -.034, -.044]].map(M));
  K.add(part, xf(glove([[0, -.006, .004], [.048, .030, .046]], [[0, -.006, .018], [.002, -.012, .046], [.008, -.030, .084]].map(M), fs, [[-.040, -.012, .012], [-.054, -.022, -.016], [-.038, -.036, -.046], [-.010, -.038, -.060]].map(M), 1.08), x, y, z, 0, 0, 0, r), 'glove');
  const to = el || [x + .097 * s, y - .20, z + .30], arm = 'a' + (s > 0 ? 'R' : 'L'); K.part(arm, ...to); sleeve(K, part, arm, [x + .004 * s, y - .018 * r, z + .060 * r], to, 1.12 * r); K.spot(s > 0 ? 'handR' : 'handL', part, x, y + .02, z - .06); K.spot(s > 0 ? 'ringR' : 'ringL', part, x + .03 * s, y + .012, z - .064);
}
/** one finger out, for flicking */
function flick(K, part, s, x, y, z, r = 1) {
  const M = q => [q[0] * s, q[1], q[2]];
  K.add(part, xf(glove([[0, -.004, .006], [.044, .030, .044]], [[0, -.006, .018], [.004, -.012, .046], [.010, -.030, .084]].map(M), [[[.030, .008, -.028], [.034, .004, -.058], [.030, -.024, -.060], [.024, -.032, -.036]], [[.002, .012, -.030], [.004, .008, -.064], [.002, -.022, -.068], [0, -.034, -.044]], [[-.026, .012, -.028], [-.032, .020, -.062], [-.036, .024, -.094], [-.038, .024, -.118]]].map(q => q.map(M)), [[-.036, -.014, .014], [-.052, -.020, -.012], [-.044, -.028, -.040], [-.022, -.030, -.056]].map(M), 1.06), x, y, z, 0, .30 * s, 0, r), 'glove');
  const to = [x + .097 * s, y - .20, z + .30]; K.part('aR', ...to); sleeve(K, part, 'aR', [x + .010 * s, y - .018 * r, z + .060 * r], to, 1.12 * r); K.spot('handR', part, x + .02, y, z); K.spot('ringR', part, x + .03, y + .010, z - .05);
}
/** a hand builder with other part names, so both hands can come out of the same recipe */
const named = (K, map) => { const N = n => map[n] || n; return { wear: K.wear, part: (n, x, y, z, u) => K.part(N(n), x, y, z, u && N(u)), spot: (n, p, x, y, z) => K.spot(N(n), N(p), x, y, z), add: (p, g, f, o) => K.add(N(p), g, f, o?.chain ? { ...o, chain: o.chain.map(N) } : o) }; };
const place = (x, y, z, s, rx = 0, ry = 0, rz = 0) => g => xf(g, x, y, z, rx, ry, rz, s), DIR = new THREE.Vector3(0, .34, 1).normalize(), QF = FACES.reduce((o, f) => (o[f.n] = new THREE.Quaternion().setFromUnitVectors(f.v, DIR), o), {}), QS = new THREE.Quaternion(), AX = new THREE.Vector3(.9, .35, .2).normalize();
const wave = (t, a, b) => t > a && t < b ? Math.sin((t - a) / (b - a) * PI) : 0, mood = H => ({ win: H.win < .9 ? wave(H.win, 0, .9) : 0, cash: H.cash < .42 ? wave(H.cash, 0, .42) : 0, sad: H.busy ? ease(H.out / .25) : 0 });
const lay = (h, o, x, y, z, rx = 0, ry = 0, rz = 0) => { h.position.set(o.x + x, o.y + y, o.z + z); h.rotation.set(rx, ry, rz); };
const noBox = p => { if (p.reels) p.reels.visible = false; };

export const armModels = {
  // brass across the fingers, a big die on each fist
  knuckles: {
    muzzle: [0, .05, -.20], kick: .2, plain: true, pose, fid: [1.5, 1.4, 1.2],
    build(K, on) {
      for (const [h, d, s] of [['rh', 'd1', 1], ['lh', 'd2', -1]]) { const x = .098 * s; K.part(h, x, 0, .03); if (on) fist(K, h, s, x, 0, 0, 1.04); K.add(h, xf(box(.114, .020, .026, .008, 2), x, .028, -.062), 'brass'); for (const i of [-1, 0, 1]) K.add(h, xf(torus(.0175, .0062, 6, 14), x + i * .031, .008, -.062, PI / 2, 0, 0, 1, 1.05, 1), 'brass'); K.part(d, x, .072, -.066, h); addDie(K, d, [x, .072, -.066], .0375, F, 'skin', 'ivory', [0, 0, 0], { s: 2, pr: .2, pem: .4 }); }
      tapBox(K, .29, .165);
    },
    anim(p, s, st) {
      const H = HANDS, m = mood(H), T = clamp(H.cad * .9, .16, .34);
      for (const [k, d, q, n] of [['rh', 'd1', 1, 1], ['lh', 'd2', -1, 0]]) { const h = p[k], o = st.home[k]; if (!h) continue; const me = H.side === q, t = H.thr, r = me ? t < .07 ? ease(t / .06) : 1 - ease((t - .07) / (T - .06)) : 0, wind = !me && t < T ? wave(t, 0, T) : 0, fl = Math.sin(s.t * 2.6 + q) * .005, bob = Math.abs(Math.sin(s.t * 2.6 + (q > 0 ? 0 : 1.2))) * .006;
        lay(h, o, -q * .080 * r - q * .03 * m.cash + q * .012 * wind, fl + bob + .075 * r + .08 * m.win * (1 + .3 * Math.sin(H.win * 40 + q)) - .055 * m.sad - .012 * wind, -1.55 * r + .045 * wind - .02 * m.cash, .10 * r - .35 * m.sad - .5 * m.win, q * .16 * (1 - r), -q * .16 * (1 - r) + q * .5 * m.cash); h.scale.setScalar(1 + .9 * r);
        const D = p[d], f = me ? H.fT : 9, sp = f < .3 ? (1 - f / .3) ** 2 * 9 : 0; D.quaternion.copy(QF[H.f[n]]); if (sp) D.quaternion.premultiply(QS.setFromAxisAngle(AX, sp)); D.scale.setScalar(1 + (f < .3 ? .35 * wave(f, 0, .3) : 0)); }
      if (st.fi === 1) { const w = Math.sin(st.fk * PI * 6), e = hump(st.fk); if (p.rh) { p.rh.position.x -= .022 * e * Math.max(0, w); p.lh.position.x += .022 * e * Math.max(0, w); } } noBox(p); // knocks them together
    },
  },
  // a felt tray with three tops buzzing round on it
  tops: {
    muzzle: [0, .10, -.16], kick: .3, plain: true, pose: (a, o, p) => { pose(a, o, p); o.position.y -= .004; }, fid: [1.5, 1.6, 1.2],
    build(K, on) {
      const X = [0, .012, -.012], O = g => xf(g, ...X, -PI / 2, 0, 0); K.part('tray', ...X);
      K.add('tray', O(lathe([[0, -.012], [.098, -.012], [.116, .004], [.122, .024], [.115, .026], [.107, .010], [.098, .004]], 26).rotateX(PI)), 'walnut'); K.add('tray', xf(new THREE.CircleGeometry(.104, 26), X[0], X[1] + .006, X[2], -PI / 2), 'felt', { ao: 0 }); K.add('tray', O(torus(.1195, .0052, 6, 28).translate(0, 0, .024)), 'engrave');
      if (on) { palm(K, 'tray', 1, .118, -.026, .030, .95); palm(K, 'tray', -1, -.118, -.026, .030, .95); }
      [[.046, .020, 'red', 'ivory'], [-.046, .014, 'mustard', 'red'], [.002, -.052, 'red', 'ivory']].forEach(([x, z, c, pc], i) => { K.part('t' + i, X[0] + x, X[1] + .008, X[2] + z, 'tray'); top(K, 't' + i, place(X[0] + x, X[1] + .008, X[2] + z, .088), c === 'mustard' ? 'teal' : c, 'ivory'); });
      tapBox(K, .28, .17);
    },
    anim(p, s, st, dt) {
      const H = HANDS, m = mood(H), t = H.thr, r = t < .09 ? ease(t / .06) : 1 - ease((t - .09) / .26), w = st.fi === 1 ? hump(st.fk) : 0; if (st.fired) st.a = (st.a + 1) % 3; const k = H.busy ? 0 : H.back;
      lay(p.tray, st.home.tray, Math.sin(s.t * 1.3) * .003, .040 * r + .06 * m.win - .05 * m.sad - .03 * m.cash, -.09 * r, -.55 * r - .3 * m.sad + .05 * Math.sin(s.t * 1.1) + .16 * w * Math.sin(st.fk * 18), 0, .05 * Math.sin(s.t * 1.4) + .16 * w * Math.cos(st.fk * 18) + .3 * m.win * Math.sin(H.win * 26));
      for (let i = 0; i < 3; i++) { const q = p['t' + i], o = st.home['t' + i], u = s.t * (1.2 + i * .25) + i * 2.1, me = st.a === i, e = me ? back(k) : 1, tl = .10 + .16 * m.sad * 3; q.visible = e > .03 && !(H.busy && me); q.position.set(o.x + Math.sin(u) * .013, o.y + .10 * (1 - Math.min(1, e)) * (me ? 1 : 0) + .05 * m.win, o.z + Math.cos(u * 1.2) * .010); q.scale.setScalar(Math.max(.05, e)); q.rotation.set(tl * Math.cos(u * 2.3), s.t * 13 + i, tl * Math.sin(u * 2.3), 'XZY'); } noBox(p);
    },
  },
  // a forked branch, two rubber bands, two dice in the leather
  longshot: {
    muzzle: [0, .105, -.18], kick: .35, plain: true, pose: (a, o, p) => { pose(a, o, p); o.position.y -= .012; o.position.x -= .02 * p; }, fid: [1.4, 1.5, 1.2],
    build(K, on) {
      const Z = -.055; K.part('lh', -.004, -.05, Z + .02); if (on) handRight(named(mirrored(K), { rh: 'lh', ra: 'aL', trig: 'trL', handR: 'handL', ringR: 'ringL' }), 'body', .004, -.052, Z, { rx: -.16, r: .024 });
      K.add('lh', sculpt([stroke([[0, -.125, Z + .012], [0, -.05, Z], [0, .012, Z - .006], [0, .022, Z - .006]], [.0235, .0200, .0215, .0220]), stroke([[0, .012, Z - .006], [.052, .040, Z - .008], [.079, .086, Z - .004], [.080, .118, Z]], [.0215, .0185, .0165, .0180]), stroke([[0, .012, Z - .006], [-.052, .040, Z - .008], [-.079, .086, Z - .004], [-.080, .118, Z]], [.0215, .0185, .0165, .0180])], { melt: .016 }), 'walnut', { ink: 1 });
      for (const q of [-1, 1]) K.add('lh', xf(lathe([[.0165, .009], [.0205, .007], [.0205, -.007], [.0165, -.009]], 14), q * .080, .104, Z, PI / 2), 'red');
      K.part('pouch', 0, .092, Z + .070); for (const q of [-1, 1]) K.add('lh', hose([[q * .080, .105, Z + .014], [q * .055, .100, Z + .042], [q * .030, .093, Z + .072]], [.0062, .0050, .0056], 6, 5), 'red', { chain: ['lh', 'pouch'] });
      K.add('pouch', sculpt([lump([0, .083, Z + .078], [.040, .021, .017])], {}), 'grip', { ink: 1 }); K.part('d1', 0, .104, Z + .066, 'pouch'); addDie(K, 'd1', [.021, .106, Z + .062], .0205, F, 'skin', 'ivory', [.2, .3, .1], { s: 2, pr: .2, pem: .4 }); addDie(K, 'd1', [-.021, .108, Z + .060], .0205, { pz: 6, nz: 1, px: 2, nx: 5, py: 3, ny: 4 }, 'skin', 'ivory', [.1, -.4, -.1], { s: 2, pr: .2, pem: .4 });
      if (on) { K.part('rh', .040, .078, Z + .120); fist(K, 'rh', 1, .044, .074, Z + .148, .88, [.20, -.15, .36]); } tapBox(K, .24, .19);
    },
    anim(p, s, st) {
      const H = HANDS, m = mood(H), u = H.pull, t = H.thr, snap = t < .5 ? Math.exp(-t * 11) * Math.cos(t * 46) : 0, k = H.busy ? 0 : u > .01 ? 1 : clamp((t - .10) / .14, 0, 1), shake = u > .85 ? Math.sin(s.t * 70) * .0016 : 0, twang = st.fi === 1 ? hump(st.fk) * Math.sin(st.fk * 40) : 0;
      lay(p.lh, st.home.lh, shake, Math.sin(s.t * 2.1) * .004 + .06 * m.win - .05 * m.sad - .016 * u, -.035 * u + .02 * m.cash, .10 * u - .25 * m.sad, 0, -.10 * Math.sin(s.t * 1.2) * (1 - u) - .45 * m.cash + .3 * m.win * Math.sin(H.win * 30));
      const L = p.lh.position, h = st.home.lh; p.pouch.position.set(st.home.pouch.x + (L.x - h.x) + shake + .012 * u, st.home.pouch.y + (L.y - h.y) - .052 * u + .006 * twang, st.home.pouch.z + (L.z - h.z) + .150 * u - .060 * snap); p.pouch.rotation.set(-.30 * u + snap * .8, 0, 0); p.pouch.scale.set(1 - .12 * u, 1, 1 + .15 * u);
      p.d1.visible = k > .02 && t > .05; p.d1.scale.setScalar(Math.max(.05, back(k))); if (p.rh) { const o = st.home.rh, a = 1 - k, q = p.pouch.position; p.rh.position.set(o.x + q.x - st.home.pouch.x + .05 * a, o.y + q.y - st.home.pouch.y - .10 * a - .05 * m.sad, o.z + q.z - st.home.pouch.z + .05 * a); p.rh.rotation.set(-.16 * u - .5 * a, .25, .35 + .2 * a); } noBox(p);
    },
  },
  // a yo-yo in each palm with a loop round the finger
  yoyos: {
    muzzle: [0, .10, -.18], kick: .25, plain: true, pose, fid: [1.5, 1.7, 1.3],
    build(K, on) {
      [['rh', 'd1', 1, 1], ['lh', 'd2', -1, 0]].forEach(([h, d, s, j]) => { const x = .092 * s; K.part(h, x, 0, .02); if (on) palm(K, h, s, x, 0, 0); K.part(d, x, .050, -.006); const T = g => xf(xf(g, 0, 0, 0, 0, 0, PI / 2), x, .050, -.006, .72, -.16 * s, 0, .108); yoyo(K, d, T, 'red', false);
        for (let n = 1; n < 7; n++) { const f = d + 'f' + n; K.part(f, x, .050, -.006, d); for (const g of dots(n, .145, .060)) K.add(f, T(g.translate(0, 0, .280).rotateY(PI / 2)), 'red', { ao: 0 }); }
        if (on) K.add(h, xf(torus(.0185, .0040, 5, 14), x + s * .002, .022, -.084, .5, 0, 0, 1, 1.1, 1), 'ivory'); });
      tapBox(K, .28, .165);
    },
    anim(p, s, st) {
      const H = HANDS, m = mood(H); for (const [k, d, q, i] of [['rh', 'd1', 1, 1], ['lh', 'd2', -1, 0]]) { const h = p[k], D = p[d], out = H.yo[i], c = H.yoT[i], jolt = c < .3 ? wave(c, 0, .3) * (1 - c) : 0, thr = H.thr < .34 ? (H.thr < .07 ? ease(H.thr / .06) : 1 - ease((H.thr - .07) / .27)) : 0, tug = out ? .018 * Math.sin(s.t * 34 + q) : 0, w = st.fi === 1 ? hump(st.fk) : 0, flt = Math.sin(s.t * 2.1 + q) * .004;
        if (h) lay(h, st.home[k], q * .02 * m.win - q * .03 * m.cash, flt + .055 * thr + .07 * m.win - .06 * m.sad - .030 * jolt + tug * .3, -.12 * thr - .035 * out + .045 * jolt + tug, .5 * thr - .22 * out - .3 * m.sad + .15 * jolt, 0, q * (.7 * m.cash - .3 * m.sad)); const o = st.home[d], u = w * Math.abs(Math.sin(st.fk * PI * 3 + (q > 0 ? 0 : 1.5)));
        D.visible = !out && !H.busy; D.position.set(o.x + (h ? h.position.x - st.home[k].x : 0), o.y + (h ? h.position.y - st.home[k].y : 0) + .13 * u + Math.abs(Math.sin(s.t * 1.6 + q)) * .004, o.z + (h ? h.position.z - st.home[k].z : 0)); D.rotation.set(H.cash < .4 ? H.cash * 16 : 0, 0, u * 5 * q); D.scale.setScalar(c < .2 ? 1 + .22 * wave(c, 0, .2) : 1); for (let n = 1; n < 7; n++) p[d + 'f' + n].visible = n === H.f[i]; } noBox(p);
    },
  },
  // four dominoes on the left palm and one finger to flick them
  dominoes: {
    muzzle: [0, .08, -.20], kick: .25, plain: true, pose, fid: [1.5, 1.9, 1.3],
    build(K, on) {
      const X = -.062; const Y = -.62, sy = Math.sin(Y), cy = Math.cos(Y); K.part('lh', X, 0, .02); if (on) palm(K, 'lh', -1, X - .010, -.012, -.004, 1.12); K.add('lh', xf(box(.072, .012, .176, .005), X, .008, -.024, 0, Y), 'walnut'); K.add('lh', xf(box(.078, .005, .182, .002), X, .003, -.024, 0, Y), 'engrave');
      [[6, 1], [2, 5], [4, 3], [5, 5]].forEach(([a, b], i) => { const l = .060 - i * .046, x = X + sy * l, z = -.024 + cy * l; K.part('t' + i, x, .014, z, 'lh'); domino(K, 't' + i, place(x, .014, z, .100, 0, PI + Y), a, b, i === 3 ? 'red' : 'ivory'); });
      if (on) { K.part('rh', .100, .01, .03); flick(K, 'rh', 1, .102, .022, .040); } tapBox(K, .28, .18);
    },
    anim(p, s, st) {
      const H = HANDS, m = mood(H), t = H.thr, go = t < .16 ? ease(t / .05) : 1 - ease((t - .16) / .25), k = H.busy ? 0 : H.back, w = st.fi === 1 ? st.fk : 0;
      lay(p.lh, st.home.lh, 0, Math.sin(s.t * 2.1) * .004 + .06 * m.win - .05 * m.sad - .02 * go, -.05 * go, -.10 * go - .3 * m.sad, 0, -.5 * m.cash + .15 * m.win * Math.sin(H.win * 30)); if (p.rh) lay(p.rh, st.home.rh, -.085 * go + .02 * m.cash + .01 * Math.sin(s.t * 1.7), Math.sin(s.t * 2.1 + 1) * .004 + .035 * go + .07 * m.win - .06 * m.sad, -.03 * go, -.2 * m.sad, .5 * go, .15 * go);
      for (let i = 0; i < 4; i++) { const q = p['t' + i], f = clamp((t - .035 - i * .030) / .09, 0, 1) * (1 - ease(k * 5 - i * .55 - 1)), flop = w ? clamp(w * 7 - i * .6, 0, 1) * (1 - ease((w - .55 - i * .07) * 9)) : 0, a = Math.max(f * f, H.busy ? 1 : 0, flop * flop); q.rotation.set(0, -.62, 0); q.rotateX(-a * (i === 3 ? 1.5 : 1.0)); q.rotateY(.62); q.position.y = st.home['t' + i].y + .02 * m.win * Math.abs(Math.sin(H.win * 20 + i)) + .008 * hump(clamp((s.t * .5 + i * .06) % 1 * 5, 0, 1)); } noBox(p);
    },
  },
  // a wooden handle, a brass chain, two dice waiting in the other palm
  flail: {
    muzzle: [.04, .10, -.16], kick: .15, plain: true, pose, fid: [1.5, 1.7, 1.2],
    build(K, on) {
      const X = .092; K.part('rh', X, 0, 0); if (on) handRight(named(K, { ra: 'aR' }), 'rh', X, -.004, .006, { rx: -.10, r: .022 });
      const T = g => xf(g, X, -.004, .006, -.10); K.add('rh', T(lathe([[0, .092], [.020, .092], [.026, .080], [.021, .064], [.0195, 0], [.0215, -.058], [.027, -.066], [.027, -.080], [.018, -.088], [0, -.088]], 16).rotateX(PI / 2)), 'walnut'); for (const y of [.070, -.056]) K.add('rh', T(xf(torus(.0245, .0050, 6, 18), 0, y, 0, PI / 2)), 'engrave');
      K.part('st', X, .098, .002, 'rh'); K.add('st', xf(torus(.0125, .0042, 6, 14), X, .106, .002), 'mustard'); const link = (part, x, y, z, a, i) => K.add(part, xf(torus(.0092, .0033, 5, 12).scale(1.5, 1, 1), x, y, z, i & 1 ? PI / 2 : 0, 0, a), 'mustard');
      K.part('ch', X, .110, .002, 'rh'); const A = [X, .112, .002], B = [-.076, .060, -.006], n = 11; for (let i = 0; i < n; i++) { const u = (i + .5) / n, sag = u * (1 - u) * 4, x = A[0] + (B[0] - A[0]) * u, y = A[1] + (B[1] - A[1]) * u - .052 * sag, sl = (B[1] - A[1]) / n - .052 * 4 * (1 - 2 * u) / n; link('ch', x, y, A[2] + (B[2] - A[2]) * u - .018 * sag, Math.atan2(-sl, -(B[0] - A[0]) / n) , i); }
      if (on) { K.part('lh', -.092, 0, .02); palm(K, 'lh', -1, -.092, 0, 0); } K.part('d1', -.094, .044, -.010); addDie(K, 'd1', [-.066, .046, -.014], .032, F, 'skin', 'ivory', [.1, .3, 0], { s: 2, pr: .2, pem: .4 }); addDie(K, 'd1', [-.130, .044, -.008], .032, { pz: 6, nz: 1, px: 2, nx: 5, py: 3, ny: 4 }, 'skin', 'ivory', [.05, -.35, .06], { s: 2, pr: .2, pem: .4 }); for (const x of [-.066, -.130]) K.add('d1', xf(torus(.0085, .0032, 5, 12), x, .083, -.010), 'mustard');
      tapBox(K, .29, .17);
    },
    anim(p, s, st) {
      const H = HANDS, m = mood(H), f = H.fl, A = H.flA, idle = 1 - ease(f * 2.5), w = st.fi === 1 ? hump(st.fk) : 0;
      if (p.rh) lay(p.rh, st.home.rh, -.014 * f * Math.sin(A) + .03 * m.win, Math.sin(s.t * 2) * .004 + .060 * f + .07 * m.win - .055 * m.sad, -.03 * f - .016 * f * Math.cos(A), -.10 * f + .10 * f * Math.cos(A) - .3 * m.sad, 0, .16 * f * Math.sin(A) + .5 * m.cash); p.ch.visible = idle > .5 && !H.busy; p.st.rotation.y = A;
      if (p.lh) lay(p.lh, st.home.lh, -.05 * (1 - idle), Math.sin(s.t * 2 + 1) * .004 - .075 * (1 - idle) + .06 * m.win - .055 * m.sad + .02 * w * Math.abs(Math.sin(st.fk * 14)), .03 * (1 - idle), -.35 * (1 - idle) - .3 * m.sad, 0, -.5 * m.cash); const o = st.home.d1; p.d1.visible = idle > .05 && !H.busy; p.d1.scale.setScalar(Math.max(.05, back(idle))); p.d1.position.set(o.x, o.y + Math.sin(s.t * 2 + 1) * .004 + .06 * m.win + .05 * w * Math.abs(Math.sin(st.fk * 14)), o.z); noBox(p);
    },
  },
  // a striped circus mortar with a dotted bomb down its throat
  mortar: {
    muzzle: [0, .17, -.16], kick: 1, plain: true, pose: (a, o, p) => { pose(a, o, p); o.position.y -= .022; }, fid: [1.5, 1.6, 1.3],
    build(K, on) {
      K.part('gun', 0, .01, .02); const O = g => xf(g, 0, -.002, .006, PI / 2 - .56, 0, 0, .90), P = [[.052, .092], [.074, .070], [.078, .040], [.069, -.010], [.070, -.052], [.082, -.092]];
      for (let i = 0; i < 12; i++) K.add('gun', O(lathe(P, 24, .9, i * PI / 6, PI / 6)), i & 1 ? 'ivory' : 'skin'); K.add('gun', O(lathe([[0, .118], [.022, .116], [.026, .104], [.050, .098], [.062, .084], [.062, .078]], 20)), 'engrave');
      K.add('gun', O(lathe([[.080, -.086], [.096, -.092], [.100, -.104], [.094, -.116], [.076, -.116], [.072, -.104], [.066, -.080], [0, -.060]], 26)), 'engrave'); K.add('gun', O(xf(new THREE.CircleGeometry(.0735, 20), 0, 0, -.095, 0, PI, 0)), 'ink'); K.add('gun', O(xf(torus(.0745, .0052, 6, 26), 0, 0, .012)), 'engrave');
      { const S = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 + PI / 2, r = i & 1 ? .0115 : .0265; i ? S.lineTo(Math.cos(a) * r, Math.sin(a) * r) : S.moveTo(Math.cos(a) * r, Math.sin(a) * r); } S.closePath(); K.add('gun', xf(plate(S, .004, .0015), 0, .012, .0755, -.40, 0, 0), 'mustard'); }
      K.part('d1', 0, .105, -.052, 'gun'); bomb(K, 'd1', g => O(xf(g, 0, 0, -.142, -PI / 2 + .75, .3, 0, .150)), 14); K.part('fz', 0, .02, .10, 'gun'); K.add('fz', hose([[.038, -.012, .100], [.058, .006, .112], [.066, .034, .108], [.058, .052, .104]], [.0044, .0042, .0040, .0038], 6, 3), 'ivory');
      K.part('sp', .058, .054, .104, 'gun'); { const S = new THREE.Shape(); for (let i = 0; i < 12; i++) { const a = i * PI / 6, r = i & 1 ? .0075 : .0175; i ? S.lineTo(Math.cos(a) * r, Math.sin(a) * r) : S.moveTo(Math.cos(a) * r, Math.sin(a) * r); } S.closePath(); K.add('sp', xf(plate(S, .002, .0008), .058, .056, .106, -.35), 'glow'); }
      if (on) { palm(K, 'gun', 1, .100, -.030, .034, .98); palm(K, 'gun', -1, -.100, -.030, .034, .98); } tapBox(K, .27, .20);
    },
    anim(p, s, st) {
      const H = HANDS, m = mood(H), t = H.thr, r = t < .05 ? ease(t / .035) : 1 - ease((t - .05) / .34), k = H.busy ? 0 : H.back, w = st.fi === 1 ? hump(st.fk) : 0, sq = t < .4 ? Math.exp(-t * 12) * Math.cos(t * 40) : 0;
      lay(p.gun, st.home.gun, 0, Math.sin(s.t * 1.9) * .004 - .050 * r + .06 * m.win - .05 * m.sad - .04 * m.cash, .055 * r, .22 * r - .25 * m.sad + .2 * w * Math.sin(st.fk * 16) - .15 * m.win, 0, .12 * m.win * Math.sin(H.win * 28)); p.gun.scale.set(1 + .09 * sq, 1 - .13 * sq, 1 + .09 * sq);
      const e = back(k); p.d1.visible = k > .02; p.d1.position.set(st.home.d1.x, st.home.d1.y - .10 * (1 - e), st.home.d1.z + .045 * (1 - e)); p.d1.scale.setScalar(Math.max(.05, Math.min(1.1, e))); const f = 1 + .25 * Math.sin(s.t * 31); p.sp.scale.setScalar(f * (H.riding ? 1.25 : .9)); p.sp.rotation.z = s.t * 5; noBox(p);
    },
  },
};

// ------------------------------------------------------------ shop drawings, 200 x 100
const R = '#d8321f', C = '#fff0d2', G = '#efa52b', N = '#8a4a24', K0 = '#211510', T0 = '#0fa3a0';
const glv = (x, y, s, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-22 12q-8-22 6-28 4-8 13-4 6-7 14-1 9-3 11 6 8 12 0 27z" fill="${C}"/><path d="M-9-16q-4 9-2 16M5-17q-1 9 0 16" fill="none"/><path d="M-24 11q22 7 48 0l1 12q-26 7-50 0z" fill="${G}"/></g>`;
const chain = (pts) => pts.map(([x, y, a], i) => `<ellipse cx="${x}" cy="${y}" rx="${i & 1 ? 6 : 7.500}" ry="${i & 1 ? 2.600 : 4.500}" transform="rotate(${a} ${x} ${y})" fill="none" stroke="${K0}" stroke-width="6"/><ellipse cx="${x}" cy="${y}" rx="${i & 1 ? 6 : 7.500}" ry="${i & 1 ? 2.600 : 4.500}" transform="rotate(${a} ${x} ${y})" fill="none" stroke="${G}" stroke-width="2.800"/>`).join('');
const dom = (x, y, r, a, b, c = C, k = K0, s = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><rect x="-15" y="-29" width="30" height="58" rx="5" fill="${c}"/><path d="M-10 0h20" stroke="${k}"/><g fill="${k}" stroke="none">${[[a, -14.500], [b, 14.500]].map(([n, o]) => PIP[n].map(([u, v]) => `<circle cx="${u * 7}" cy="${o + v * 7}" r="2.700"/>`).join('')).join('')}</g></g>`;
const topS = (x, y, s, r, c, n) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-3-22h6v-16h-6z" fill="${N}"/><circle cx="0" cy="-40" r="6" fill="${N}"/><path d="M-24 2L0 34 24 2z" fill="${G}"/><path d="M-27-22h54V6h-54z" fill="${c}"/><path d="M-11-22V6M11-22V6" /><g fill="${C}" stroke="none">${PIP[n].map(([u, v]) => `<circle cx="${u * 6}" cy="${-8 + v * 7.500}" r="2.600"/>`).join('')}<circle cx="-19" cy="-8" r="2.600"/><circle cx="19" cy="-14" r="2.600"/><circle cx="19" cy="-2" r="2.600"/></g></g>`;
const yoS = (x, y, r, n) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${R}"/><circle cx="${x}" cy="${y}" r="${r * .7}" fill="${C}"/><g fill="${R}" stroke="none">${PIP[n].map(([u, v]) => `<circle cx="${x + u * r * .3}" cy="${y + v * r * .3}" r="${r * .12}"/>`).join('')}</g>`;
export const armArt = {
  knuckles: (s, b) => glv(56, 66, 1.35, 78) + glv(146, 66, 1.35, 78).replace('rotate(78)', 'rotate(-78) scale(-1 1)').replace(/^/, '') + `<rect x="84" y="36" width="12" height="54" rx="5" fill="${G}"/><rect x="106" y="36" width="12" height="54" rx="5" fill="${G}" opacity="0"/>` + pips(100, 40, 12, 50, 5, b),
  tops: (s, b) => topS(48, 58, .82, -12, T0, 3) + topS(152, 58, .82, 14, b, 2) + topS(100, 52, 1.18, 3, b, 5) + `<path d="M62 94q38 8 76 0M20 90q14 5 26 2M154 92q14 3 26-3" fill="none" stroke-width="3.500"/>`,
  longshot: (s, b) => `<path d="M92 96V66Q62 54 58 14h14q4 26 28 32 24-6 28-32h14q-4 40-34 52v30z" fill="${N}"/><path d="M60 26q-2 34 18 46M140 26q2 34-18 46" fill="none" stroke-width="9"/><path d="M60 26q-2 34 18 46M140 26q2 34-18 46" fill="none" stroke="${R}" stroke-width="4.500"/><path d="M72 66q28 22 56 0l-4 16q-24 14-48 0z" fill="${s.grip}"/>` + pips(88, 58, -10, 24, 4, b) + pips(113, 57, 12, 24, 3, b),
  yoyos: (s, b) => `<path d="M62 34Q58-2 92 8M138 56Q152 4 176 12" fill="none" stroke-width="7"/><path d="M62 34Q58-2 92 8M138 56Q152 4 176 12" fill="none" stroke="${C}" stroke-width="3"/>` + yoS(62, 54, 37, 5) + yoS(140, 62, 31, 2) + `<circle cx="96" cy="9" r="6" fill="none" stroke-width="4"/><circle cx="179" cy="13" r="6" fill="none" stroke-width="4"/>`,
  dominoes: (s, b) => dom(38, 55, 2, 2, 5) + dom(74, 55, 10, 6, 1) + dom(112, 57, 28, 4, 3) + dom(156, 70, 66, 5, 5, b, C, 1.12) + `<path d="M12 90h176" stroke-width="4"/>`,
  flail: (s, b) => `<path d="M22 90L62 44l10 9-40 46z" fill="${N}"/><circle cx="67" cy="46" r="8" fill="${G}"/>` + chain([[78, 36, -40], [90, 27, -28], [104, 22, -8], [118, 23, 10], [131, 29, 30], [78, 50, 20], [92, 56, 22], [105, 62, 20]]) + pips(154, 42, 14, 42, 5, b) + pips(126, 74, -12, 36, 3, b),
  mortar: (s, b) => `<g transform="rotate(28 100 60)"><circle cx="100" cy="14" r="25" fill="${K0}"/><g fill="${C}" stroke="none"><circle cx="90" cy="2" r="4"/><circle cx="110" cy="2" r="4"/><circle cx="100" cy="10" r="4"/></g><path d="M66 22h68l-6 56q-28 22-56 0z" fill="${C}"/><path d="M66 22h15l1 64q-6-3-10-8zM93 22h14v70q-7 1-14 0zM119 22h15l-6 56q-4 5-10 8z" fill="${b}"/><rect x="60" y="14" width="80" height="13" rx="6" fill="${G}"/><path d="M68 50q32 12 64 0" fill="none" stroke-width="8"/><path d="M68 50q32 12 64 0" fill="none" stroke="${G}" stroke-width="4"/></g><path d="M66 92q-16 2-18-12" fill="none" stroke-width="4"/><path d="M47 80l-9-3 6-5-3-9 8 4 6-6 1 9 8 3-8 4z" fill="${G}"/>`,
};
