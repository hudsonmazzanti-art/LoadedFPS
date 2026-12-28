// Auntie Bingo's hardware: the crank cage, the raffle drum, the big dauber, and the balls they throw.
import * as THREE from 'three';
import { sculpt, stroke, lump } from '../sculpt.js';
import { box, ball, torus, lathe as lathe0, plate, rrShape, hardBox, xf, hose } from '../weapons/kit.js';
import { handLeft, handRight, mirrored } from '../weapons/hands.js';
import { eyes, spr, hump } from '../weapons/critters.js';

const lathe = (p, ...a) => lathe0(p[0][1] < p.at(-1)[1] ? [...p].reverse() : p, ...a); // profiles must run back to front
const PI = Math.PI, TAU = PI * 2, INK = '#211510';
export const COLS = ['#d8321f', '#0fa3a0', '#e89a1c'], OFF = '#a08a72', GOLD = '#ffc531';
export const HAND = { rack: 0, rk: 0, line: 0, call: 0, stab: 9, side: 1, tight: 0, bag: 0, bagA: 0, tong: 9, reach: 2.6, pour: 0, cat: 0 }; // what the hero is doing, read by the models
const cylX = (r, x0, x1, seg = 18) => xf(lathe([[0, x0], [r, x0], [r, x1], [0, x1]], seg, .5), 0, 0, 0, 0, PI / 2, 0);

function cradle(K, hands, C, wide) { // the stand, crank, bell and front horn shared by both cages
  K.add('body', xf(box(wide * 2 + .035, .034, .175, .012), 0, -.022, C[2] + .005), 'skin'); K.add('body', xf(box(wide * 2 + .05, .010, .19, .005), 0, -.041, C[2] + .005), 'brass');
  for (const s of [-1, 1]) { K.add('body', xf(plate(rrShape(.044, C[1] + .032, .016), .010, .003, 3), s * wide - .005, C[1] / 2 - .002, C[2], 0, PI / 2, 0), 'accent'); K.add('body', xf(ball(.017, 10, 7), s * (wide + .010), C[1], C[2]), 'brass'); }
  // number cup: the next ball sits here, facing you
  K.add('body', xf(box(.088, .022, .046, .009), 0, -.026, C[2] + .112), 'accent'); K.add('body', xf(torus(.034, .0055, 7, 20), 0, -.012, C[2] + .112, PI / 2), 'brass');
  K.part('crank', wide + .012, C[1], C[2]); K.add('crank', cylX(.011, -(wide + .046), -(wide + .008)).applyMatrix4(new THREE.Matrix4().makeTranslation(0, C[1], C[2])), 'steel'); K.add('crank', xf(box(.012, .070, .018, .005), wide + .040, C[1] + .028, C[2]), 'steel'); K.add('crank', xf(ball(.013, 10, 7), wide + .040, C[1] + .058, C[2]), 'red');
  K.part('fist', wide + .060, C[1] + .058, C[2]); K.add('fist', xf(box(.040, .020, .020, .009), wide + .058, C[1] + .058, C[2]), 'red'); if (hands) handRight(K, 'fist', wide + .066, C[1] + .058, C[2], { r: .021, rx: -.1 });
  K.part('bell', -wide, C[1] + .042, C[2]); K.add('bell', xf(lathe([[0, .030], [.016, .026], [.022, .006], [.030, -.008], [0, -.008]], 16), -wide, C[1] + .050, C[2], -PI / 2), 'brass'); K.add('bell', xf(ball(.008, 8, 6), -wide, C[1] + .040, C[2]), 'red');
}
const tumble = (K, C, n, r, spread) => { for (const part of ['tumA', 'tumB']) K.part(part, ...C); const F = ['red', 'teal', 'mustard', 'pink', 'ivory']; for (let i = 0; i < n; i++) { const a = i * 2.4, q = spread * (.55 + .4 * ((i * 7) % 5) / 5), x = ((i % 4) - 1.5) * spread * .42, y = Math.sin(a) * q, z = Math.cos(a) * q, p = i % 2 ? 'tumA' : 'tumB', l = Math.hypot(y, z) || 1; K.add(p, xf(ball(r, 12, 8), C[0] + x, C[1] + y, C[2] + z), F[i % 5], { ao: .15 }); const g = new THREE.CircleGeometry(r * .62, 12); g.translate(0, 0, r * 1.01); g.applyMatrix4(new THREE.Matrix4().lookAt(new THREE.Vector3(0, y / l, z / l), new THREE.Vector3(), new THREE.Vector3(1, 0, 0))); K.add(p, g.translate(C[0] + x, C[1] + y, C[2] + z), 'ivory', { ao: 0 }); K.add(p, xf(hardBox(r * .22, r * .62, .002), 0, 0, r * 1.03).applyMatrix4(new THREE.Matrix4().lookAt(new THREE.Vector3(0, y / l, z / l), new THREE.Vector3(), new THREE.Vector3(1, 0, 0))).translate(C[0] + x, C[1] + y, C[2] + z), 'ink'); } };
function canary(K, x, y, z) { // lives on the cage post. Reads every number out loud
  K.part('bird', x, y, z); K.part('beak', x, y + .033, z + .012, 'bird'); K.part('wing', x, y + .020, z, 'bird'); K.part('eye', x, y + .040, z + .011, 'beak');
  K.add('bird', sculpt([lump([x, y + .018, z + .002], [.0190, .0205, .0210], [-.2, 0, 0]), stroke([[x, y + .016, z - .010], [x, y + .010, z - .030], [x, y + .013, z - .050]], [.0130, .0065, .0050])], { cell: .0077, melt: .012 }), 'mustard');
  K.add('beak', sculpt([lump([x, y + .043, z + .004], [.0190, .0175, .0175]), stroke([[x, y + .056, z + .002], [x + .003, y + .067, z], [x + .011, y + .068, z - .004]], [.0060, .0045, .0016])], { cell: .0074, melt: .008 }), 'mustard'); K.add('beak', xf(new THREE.ConeGeometry(.0072, .017, 9), x, y + .037, z + .026, PI / 2), 'red');
  eyes(K, 'eye', g => xf(g, x, y + .046, z + .0175), .0060, .0078, 0, 0); for (const s of [-1, 1]) K.add('wing', hose([[x + s * .017, y + .026, z + .004], [x + s * .022, y + .017, z - .008], [x + s * .021, y + .012, z - .024]], [.0060, .0075, .0016], 7, 2, 1), 'copper');
}
function canaryAct(p, s, st, dt) {
  const fun = Math.max(HAND.line, HAND.call, st.win, st.fi === 1 ? hump(st.fk) : 0), h = spr(st, 'hop', 0, 380, 9, dt, st.fired ? 1.1 : 0), H = st.home.bird; p.bird.position.set(H.x, H.y + Math.abs(h) * .5 + .022 * fun * Math.abs(Math.sin(s.t * 11)), H.z); p.bird.scale.set(1 - h * 2, 1 + h * 3, 1 - h * 2); p.bird.rotation.z = -st.lx * .8;
  p.beak.rotation.set(-.10 + .22 * Math.max(0, Math.sin(s.t * 17)) * fun, -.45 * Math.sign(Math.sin(s.t * .8)) * (1 - fun), .16 * Math.sin(s.t * 1.3)); p.wing.scale.set(1 + .55 * fun * Math.abs(Math.sin(s.t * 24)) + .3 * Math.min(1, Math.abs(h) * 20), 1, 1); p.eye.scale.y = (s.t * .41) % 1 < .04 ? .12 : 1;
}
function spin(p, s, st, dt, gain) { // the crank is flicked by every shot and whirls while racking
  st.w = (st.w || 0) * Math.exp(-dt * 5) + (st.fired ? gain : 0); if (HAND.rack > 0) st.w = Math.max(st.w, 15); st.ang = (st.ang || 0) + st.w * dt + dt * .25; const a = st.ang, R = .058;
  p.cage.rotation.x = -a; p.tumA.rotation.x = -a * 1.35 + Math.sin(s.t * 3) * .06; p.tumB.rotation.x = a * .8 + Math.sin(s.t * 2.2) * .08; const j = Math.min(1, st.w / 12) * .006; p.tumA.position.y = st.home.tumA.y + Math.sin(s.t * 47) * j; p.tumB.position.y = st.home.tumB.y + Math.cos(s.t * 41) * j;
  p.crank.rotation.x = -a; p.fist.position.set(st.home.fist.x, st.home.fist.y - R + Math.cos(a) * R, st.home.fist.z - Math.sin(a) * R);
  const l = HAND.line; p.bell.rotation.z = Math.sin(s.t * 26) * .5 * l + Math.sin(s.t * 40) * HAND.call * .7; p.bell.scale.setScalar(1 + .35 * l + .5 * HAND.call); if (p.horn) { const q = s.recoil * s.recoil; p.horn.scale.set(1 + .16 * q, 1 + .16 * q, 1 - .14 * q); }
}
export const models = {
  cage: { muzzle: [0, .05, -.36], kick: .8, plain: true,
    pose(aspect, out, p) { out.position.set(.012 + .185 * p, -.262 + .035 * p, -.63 + .14 * p); out.rotation.set(.05, .02 + .10 * p, -.02); },
    build(K, hands) {
      const C = [0, .092, -.115], R = .094; cradle(K, hands, C, .106); K.part('cage', ...C);
      for (const x of [-.066, -.024, .024, .066]) K.add('cage', xf(torus(Math.sqrt(R * R - x * x), .0042, 5, 26), x, C[1], C[2], 0, PI / 2, 0), 'brass'); for (let i = 0; i < 4; i++) K.add('cage', xf(torus(R, .0042, 5, 26), 0, C[1], C[2], i * PI / 4, 0, 0), 'brass'); for (const s of [-1, 1]) K.add('cage', xf(ball(.015, 10, 7), s * R, C[1], C[2]), 'accent');
      tumble(K, C, 11, .0265, .056);
      K.part('horn', 0, .03, -.21); K.add('horn', xf(lathe([[.026, .10], [.032, .10], [.032, .02], [.040, -.05], [.066, -.115], [.074, -.120], [.070, -.126], [.058, -.112], [.030, -.045], [.022, .02]], 20, .7), 0, .03, -.205), 'skin'); K.add('horn', xf(torus(.071, .006, 7, 24), 0, .03, -.327), 'brass'); K.add('horn', xf(new THREE.CircleGeometry(.05, 16), 0, .03, -.30, 0, PI, 0), 'ink');
      canary(K, .112, C[1] + .016, C[2]); K.spot('barrel', 'body', .072, .030, -.310); K.spot('top', 'cage', 0, C[1] + R, C[2]); K.spot('side', 'body', -.130, .03, C[2]); K.spot('butt', 'body', -.08, -.02, .05);
      if (hands) handLeft(K, 'body', -.004, .002, -.232, { r: .034 });
    }, anim(p, s, st, dt) { spin(p, s, st, dt, 11); canaryAct(p, s, st, dt); } },
  raffle: { muzzle: [0, .05, -.35], kick: .3, plain: true,
    pose(aspect, out, p) { out.position.set(.012 + .185 * p, -.262 + .035 * p, -.63 + .14 * p); out.rotation.set(.05, .02 + .10 * p, -.02); },
    build(K, hands) {
      const C = [0, .092, -.115], R = .088; cradle(K, hands, C, .112); K.part('cage', ...C);
      for (let i = 0; i < 6; i++) { const a = i * PI / 3; K.add('cage', xf(xf(box(.176, .010, .056, .003), 0, R - .004, 0), 0, 0, 0, a).translate(...C), i % 2 ? 'skin' : 'ivory'); K.add('cage', xf(xf(ball(.007, 8, 6), .062, R + .003, 0), 0, 0, 0, a).translate(...C), 'brass'); K.add('cage', xf(xf(ball(.007, 8, 6), -.062, R + .003, 0), 0, 0, 0, a).translate(...C), 'brass'); }
      for (const s of [-1, 1]) { K.add('cage', xf(torus(R - .004, .008, 6, 24), s * .090, C[1], C[2], 0, PI / 2, 0), 'accent'); for (let i = 0; i < 3; i++) K.add('cage', xf(xf(box(.008, R * 1.9, .014, .003), 0, 0, 0), s * .090, C[1], C[2], i * PI / 3), 'accent'); }
      tumble(K, C, 14, .021, .058);
      K.part('horn', 0, .03, -.21); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + PI / 2, x = Math.cos(a) * .024, y = .034 + Math.sin(a) * .024; K.add('horn', xf(lathe([[.017, .10], [.021, .10], [.021, -.115], [.025, -.118], [.025, -.132], [.017, -.132]], 14), x, y, -.215), 'metal'); K.add('horn', xf(new THREE.CircleGeometry(.018, 12), x, y, -.33, 0, PI, 0), 'ink'); } K.add('horn', xf(torus(.046, .007, 6, 20), 0, .034, -.27), 'brass');
      K.part('tick', -.082, -.014, C[2] + .094); K.add('body', xf(box(.052, .016, .022, .005), -.082, -.012, C[2] + .092), 'engrave'); for (let i = 0; i < 4; i++) { K.add('tick', xf(box(.038, .024, .003, .001), -.082, -.032 - i * .026, C[2] + .106 + i * .004, -.16), i & 1 ? 'mustard' : 'ivory'); K.add('tick', xf(box(.020, .007, .0036, .001), -.082, -.032 - i * .026, C[2] + .1065 + i * .004, -.16), 'red'); } // it sticks its tickets out at you
      K.spot('barrel', 'body', .052, .036, -.300); K.spot('top', 'cage', 0, C[1] + R, C[2]); K.spot('side', 'body', -.130, .03, C[2]); K.spot('butt', 'body', .08, -.02, .05);
      if (hands) handLeft(K, 'body', -.004, .006, -.225, { r: .040 });
    }, anim(p, s, st, dt) { spin(p, s, st, dt, 6); const q = spr(st, 'tick', HAND.rack > 0 ? 1.25 : .55 + (st.fi === 1 ? .8 * hump(st.fk) : 0) + .5 * HAND.call, 240, 9, dt, st.fired ? 7 : 0); p.tick.scale.y = Math.max(.1, q); p.tick.rotation.x = -.10 * q + .12 * Math.sin(s.t * 9) * (st.win + HAND.line); } },
  // the big dauber: an ink bottle the size of a boot on a long handle. Runs along -Z like the greatsword, sponge toward -Y
  dauber: { muzzle: [0, 0, -.62], kick: 0, plain: true,
    pose(aspect, out, p) { out.position.set(.095 + .205 * p, -.285 + .025 * p, -.62 + .02 * p); out.rotation.set(1.02, -.30 + .06 * p, .15); },
    build(K, hands) {
      K.add('body', xf(lathe([[0, .18], [.020, .18], [.020, -.46], [0, -.46]], 14, .5), 0, 0, 0), 'grip'); for (let i = 0; i < 8; i++) K.add('body', xf(torus(.0205, .0033, 5, 14), 0, 0, .14 - i * .036, .25), 'dark'); K.add('body', xf(ball(.034, 14, 10), 0, 0, .19), 'brass');
      const up = g => xf(g, 0, 0, 0, PI / 2), Z = -.52; const L = (pts, f, o) => K.add('body', up(lathe(pts, 24, .6)).translate(0, 0, Z), f, o); // lathe axis turned to Y
      L([[0, -.150], [.070, -.150], [.078, -.140], [.078, .060], [.066, .078], [0, .078]], 'pink'); L([[.0785, -.095], [.081, -.095], [.081, .020], [.0785, .020]], 'ivory'); L([[.055, .075], [.060, .078], [.060, .108], [.052, .112], [0, .112]], 'accent'); L([[0, .108], [.046, .112], [.050, .126], [.040, .142], [0, .150]], 'red'); L([[0, -.185], [.030, -.182], [.040, -.150], [0, -.150]], 'brass');
      for (const s of [-1, 1]) { if (s < 0) K.add('body', xf(new THREE.CircleGeometry(.036, 20), 0, .038, Z + s * .0822, 0, PI), 'red', { ao: 0 }); K.add('body', xf(new THREE.CircleGeometry(.011, 14), s * .047, .026, Z + .0690, 0, s * .62), 'hogpink', { ao: 0 }); } K.part('eye', 0, .064, Z + .080); eyes(K, 'eye', g => xf(g, 0, .064, Z + .0800), .0125, .0175, 0, 0); K.add('body', xf(ball(.0085, 9, 6), 0, .044, Z + .083), 'red'); // it enjoys its work too much
      K.add('body', xf(torus(.026, .012, 8, 18), 0, 0, Z + .085), 'brass');
      if (hands) { handLeft(K, 'body', 0, 0, .100, { r: .0185, ry: 0, wrap: .85, elbow: [-.17, -.10, .46] }); handLeft(mirrored(K), 'body', 0, 0, -.060, { name: 'rh', r: .0185, ry: 0, wrap: .85, elbow: [-.22, -.12, .36] }); }
    }, anim(p, s, st, dt) { if (p.eye) p.eye.scale.y = s.recoil > .2 ? .3 : (s.t * .36) % 1 < .04 ? .12 : 1; } },
};

// ---------------------------------------------------------------- balls in the world: a glossy sphere with a number that always faces you
const geo = {}, mats = {}, tex = {};
const G = (k, f) => geo[k] ||= f();
export const solid = c => mats[c] ||= new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: .35 });
export function face(n) { // cream disc, ink number
  return tex[n] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#fff6df'; x.beginPath(); x.arc(48, 48, 46, 0, TAU); x.fill(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke(); x.fillStyle = INK; x.font = `${String(n).length > 1 ? 58 : 70}px "Spicy Rice", serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 48, 52); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t, alphaTest: .5, fog: false }); })();
}
export function ballMesh() {
  const g = new THREE.Group(), s = new THREE.Mesh(G('s', () => new THREE.SphereGeometry(1, 18, 13)), solid(COLS[0])), d = new THREE.Mesh(G('d', () => { const q = new THREE.RingGeometry(0, .68, 22, 5), A = q.attributes.position; for (let i = 0; i < A.count; i++) A.setZ(i, Math.sqrt(1.06 - A.getX(i) ** 2 - A.getY(i) ** 2)); return q; }), face(1)); g.add(s, d); g.userData = { s, d }; g.frustumCulled = s.frustumCulled = d.frustumCulled = false; return g;
}
export const dress = (g, num, col) => { g.userData.s.material = solid(col); g.userData.d.material = face(num); return g; };
const mk = (gm, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(gm, solid(c)); m.position.set(x, y, z); return m; };
export function stamper() { const g = new THREE.Group(); g.add(mk(G('st1', () => new THREE.CylinderGeometry(.42, .42, 1.2, 18)), '#f27f9c', 0, 1.15), mk(G('st2', () => new THREE.CylinderGeometry(.435, .435, .55, 18)), '#fff0d2', 0, 1.15), mk(G('st3', () => new THREE.CylinderGeometry(.33, .30, .22, 18)), '#e2ad45', 0, .46), mk(G('st4', () => new THREE.SphereGeometry(.30, 14, 9)), '#d8321f', 0, .30)); return g; }
export function duck() { const g = new THREE.Group(), b = mk(G('s', () => new THREE.SphereGeometry(1, 18, 13)), '#ffc531', 0, .34); b.scale.set(.30, .27, .40); const h = mk(geo.s, '#ffc531', 0, .72, .24); h.scale.setScalar(.21); const k = mk(G('beak', () => new THREE.ConeGeometry(.09, .22, 10).rotateX(PI / 2)), '#f2762e', 0, .69, .50); g.add(b, h, k); for (const s of [-1, 1]) { const e = mk(geo.s, INK, s * .10, .79, .40); e.scale.setScalar(.045); g.add(e); } return g; }
export const splat = () => { const m = new THREE.Mesh(G('splat', () => { const S = new THREE.Shape(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, r = .84 + .12 * Math.sin(a * 5) + .07 * Math.sin(a * 11 + 1); i ? S.lineTo(Math.cos(a) * r, Math.sin(a) * r) : S.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(S).rotateX(-PI / 2); }), new THREE.MeshBasicMaterial({ color: '#f0527f', transparent: true, opacity: .75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); return m; };
export const bubble = () => { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const b = ballMesh(); b.scale.setScalar(.13); g.add(b); } return g; };

// ---------------------------------------------------------------- shop drawings and charm badges
const bs = (l) => l.map(([x, y, c, r = 7]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * .5}" fill="#fff6df" stroke="none"/>`).join('');
const stand = (s, b) => `<path d="M42 78h84l8 16H34z" fill="${b}"/><path d="M78 46h12v36H78z" fill="${s.accent}"/>`, horn = s => `<path d="M118 74h26l34-22v44l-34-8h-26z" fill="${s.metal}"/><ellipse cx="179" cy="74" rx="7" ry="24" fill="${s.accent}"/>`, crank = `<path d="M84 46L104 22" stroke-width="7" fill="none"/><path d="M84 46L104 22" stroke="#e8d9b8" stroke-width="3.500" fill="none"/><circle cx="105" cy="21" r="7" fill="#d8321f"/>`;
export const art = {
  cage: (s, b) => `${horn(s)}${stand(s, b)}<circle cx="84" cy="46" r="36" fill="#fff0d2" fill-opacity=".45"/>${bs([[66, 60, '#d8321f', 9], [84, 66, '#0fa3a0', 9], [102, 59, '#f3b63a', 9], [76, 45, '#ff7fa5', 9], [95, 42, '#d8321f', 9]])}<g fill="none" stroke="#e0a03a"><circle cx="84" cy="46" r="36" stroke-width="4"/><ellipse cx="84" cy="46" rx="14" ry="36"/><ellipse cx="84" cy="46" rx="36" ry="13"/><path d="M84 10v72M48 46h72"/></g>${crank}<circle cx="128" cy="52" r="8" fill="#f3b63a"/><circle cx="131" cy="41" r="7" fill="#f3b63a"/><path d="M137 40l7 2-7 3z" fill="#d8321f" stroke-width="1.500"/><ellipse cx="133" cy="39" rx="2.6" ry="3.5100000000000002" fill="#fff" stroke-width="2"/><circle cx="133.52" cy="39.52" r="1.56" fill="#211510" stroke="none"/>`,
  raffle: (s, b) => `<path d="M118 60h66v9h-66zM118 72h66v9h-66zM118 84h66v9h-66z" fill="${s.metal}"/>${stand(s, b)}<path d="M50 26l34-18 34 18v40L84 84 50 66z" fill="${b}"/><path d="M50 26l34 20 34-20M84 46v38" fill="none"/><path d="M58 38l18 10v18L58 56z" fill="#fff0d2"/>${bs([[67, 52, '#0fa3a0', 6]])}${crank}<path d="M46 86h16v12H46z" fill="#fff0d2"/><path d="M50 92h8" stroke="#d8321f" stroke-width="4"/>`,
  dauber: s => `<path d="M8 44h110v12H8z" fill="${s.grip}"/><path d="M20 44v12M32 44v12M44 44v12M56 44v12" /><circle cx="9" cy="50" r="8" fill="#e0a03a"/><rect x="116" y="8" width="44" height="60" rx="8" fill="#ff7fa5"/><rect x="116" y="24" width="44" height="28" fill="#fff0d2"/><ellipse cx="131" cy="34" rx="4.5" ry="6.075" fill="#fff" stroke-width="2"/><circle cx="131.9" cy="34.9" r="2.6999999999999997" fill="#211510" stroke="none"/><ellipse cx="145" cy="34" rx="4.5" ry="6.075" fill="#fff" stroke-width="2"/><circle cx="145.9" cy="34.9" r="2.6999999999999997" fill="#211510" stroke="none"/><circle cx="138" cy="44" r="3.500" fill="#d8321f"/><path d="M122 68h32v11h-32z" fill="${s.accent}"/><path d="M124 79h28q0 14-14 15-14-1-14-15z" fill="#d8321f"/><path d="M128 2h20v7h-20z" fill="#e0a03a"/>`,
};
