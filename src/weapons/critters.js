// The passengers. Every weapon carries one funny thing that is alive: how they are built and how they behave.
import * as THREE from 'three';
import { box, hardBox, ball, torus, lathe, plate, xf, hose } from './kit.js';
import { sculpt, stroke, lump } from '../sculpt.js';

const PI = Math.PI, TAU = PI * 2, cl = x => x < 0 ? 0 : x > 1 ? 1 : x;
export const ease = x => { x = cl(x); return x * x * (3 - 2 * x); }, hump = x => x <= 0 || x >= 1 ? 0 : Math.sin(x * PI), hold = (k, a = .22, b = .78) => ease(k / a) * (1 - ease((k - b) / (1 - b)));
/** a named spring kept on the weapon's own state: pull it toward a target, it overshoots and settles */
export function spr(st, n, to, k, d, dt, kick = 0) { const S = st.S[n] ||= { x: to, v: 0 }; S.v += kick; const N = dt > .012 ? 3 : 1, h = dt / N; for (let i = 0; i < N; i++) { S.v += (to - S.x) * k * h; S.v *= Math.exp(-d * h); S.x += S.v * h; } if (!(Math.abs(S.x) < 50)) { S.x = to; S.v = 0; } return S.x; }
/** everything built in f is drawn k times as big around x, y, z: passengers stay below the crosshair on a tall phone */
export function small(K, k, x, y, z, f) { const was = K.post, q = new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(-x, -y, -z)); K.post = was ? was.clone().multiply(q) : q; f(K); K.post = was; }
const M = new THREE.Matrix4(), E = new THREE.Euler();
/** drawn facing +Z at the origin, then turned and put in place */
const face = (x, y, z, ry = 0, rx = 0, k = 1) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(E.set(rx, ry, 0, 'YXZ')), new THREE.Vector3(k, k, k)); return g => g.applyMatrix4(m); };
/** pie-cut eyes. The part they are on can be squashed in y to blink */
export function eyes(K, part, put, r, gap, y = 0, z = 0, o = {}) {
  for (const s of [-1, 1]) { K.add(part, put(xf(ball(r, 10, 8), s * gap, y, z, 0, 0, 0, 1, o.tall ?? 1.3, .55)), 'white', { ao: .1 }); K.add(part, put(xf(new THREE.CircleGeometry(r * .60, 12, s > 0 ? 1.15 : .35, 5.15), s * gap - s * r * .16, y - r * .12, z + r * .56, 0, 0, 0, 1, 1.3, 1)), 'pupil', { ao: 0 }); }
}
/** pie-cut eyes on the sides of a head that is seen in profile */
export function sideEyes(K, part, x, y, z, r, lean = .4, up = 0) { for (const s of [-1, 1]) { const q = face(s * x, y, z, s * (PI / 2 + lean), 0); K.add(part, q(xf(ball(r, 10, 8), 0, 0, 0, 0, 0, 0, 1, 1.3, .42)), 'white', { ao: .1 }); K.add(part, q(xf(new THREE.CircleGeometry(r * .62, 12, s > 0 ? 1.1 : .3, 5.1), 0, -r * .1 + up, r * .43, 0, 0, 0, 1, 1.3, 1)), 'pupil', { ao: 0 }); } }
const CEL = .0088;
const blink = (e, s, st, seed) => { const t = (s.t * .37 + seed) % 1, shut = t < .035 || (t > .06 && t < .09); e.scale.y = st.wide ? 1.25 : shut ? .12 : 1; };

// ---------------------------------------------------------------- the cobra on Snake Eyes. Two pips on the back of the hood
export function cobra(K) {
  const X = [0, .090, -.146], coil = [], up0 = K.post; if (up0) K.post = up0.clone().multiply(new THREE.Matrix4().makeTranslation(0, .078, -.150)).multiply(new THREE.Matrix4().makeScale(.68, .66, .74)).multiply(new THREE.Matrix4().makeTranslation(0, -.082, .150));
  for (let i = 0; i <= 9; i++) { const a = 1.9 + i * .74, z = -.350 + i * .0200; coil.push([Math.cos(a) * .062, .070 + Math.sin(a) * .045, z]); } coil.push([-.022, .108, -.158], [0, .096, -.144], [0, .106, -.147]);
  K.part('hood', ...X); K.add('body', hose(coil, [.007, .012, .0155, .0175, .018, .018, .018, .018, .018, .018, .017, .016, .015], 8, 2), 'jade', { chain: ['body', 'body', 'body', 'body', 'body', 'hood'] });
  K.part('tail', ...coil[0]); K.add('tail', hose([[coil[0][0], coil[0][1], coil[0][2]], [coil[0][0] + .006, coil[0][1] - .016, coil[0][2] - .014], [coil[0][0] + .012, coil[0][1] - .030, coil[0][2] - .020]], [.0095, .0110, .0020], 8, 2), 'mustard');
  K.add('hood', sculpt([stroke([[0, .092, -.146], [0, .114, -.146], [0, .140, -.150], [0, .154, -.158]], [.0155, .0165, .0150, .0140]), lump([0, .121, -.146], [.043, .030, .0115])], { cell: CEL, melt: .018 }), 'jade'); // hood and neck, one leaf
  K.add('hood', xf(new THREE.CircleGeometry(.0120, 4), 0, .121, -.1280, -.04, 0, 0, 1, 1.45, 1), 'mustard', { ao: 0 });
  K.part('head', 0, .150, -.156, 'hood'); K.add('head', sculpt([stroke([[0, .157, -.146], [0, .161, -.168], [0, .152, -.196], [0, .149, -.206]], [.0165, .0205, .0140, .0125]), lump([0, .160, -.166], [.0245, .0165, .0210])], { cell: CEL, melt: .014 }), 'jade');
  K.part('jaw', 0, .146, -.158, 'head'); K.add('jaw', sculpt([stroke([[0, .145, -.156], [0, .142, -.180], [0, .140, -.200]], [.0125, .0125, .0095])], { cell: CEL }), 'belly');
  K.part('eye', 0, .168, -.172, 'head'); sideEyes(K, 'eye', .0205, .168, -.172, .0092);
  K.part('tongue', 0, .145, -.198, 'head'); K.add('tongue', hose([[0, .145, -.190], [0, .143, -.216], [0, .149, -.236]], [.0042, .0040, .0030], 6, 2, 1), 'red', { em: .3 }); for (const s of [-1, 1]) K.add('tongue', hose([[0, .149, -.234], [s * .008, .156, -.248]], [.0032, .0014], 5, 2, 1), 'red', { em: .3 }); K.post = up0;
}
export function cobraAct(p, s, st, dt) {
  const f = st.fi === 1 ? hold(st.fk) : 0, joy = st.joy, hit = spr(st, 'bite', 0, 420, 15, dt, st.fired ? (st.last ? 34 : 24) : 0), flare = spr(st, 'flare', s.recoil > .3 || joy > .05 ? 1 : 0, 210, 14, dt), back = Math.max(f, joy > .1 && joy < .75 ? 1 : 0) * PI, y = spr(st, 'turn', back, 130, 15, dt), dance = joy + st.win * .8;
  const h = p.hood, sw = Math.sin(s.t * 1.9) * (1 - f * .6), H = st.home.hood; h.position.set(H.x + sw * .003 - st.lx * .05 + Math.sin(s.t * 11) * .010 * dance, H.y - .020 * st.lowK + st.ly * .05 + Math.abs(Math.sin(s.t * 11)) * .010 * dance, H.z - .020 * hit); h.rotation.set(-.35 * hit + .18 * st.lowK + sw * .03 - .20 * st.open, y, -sw * .10 - st.lx * 1.6 + Math.sin(s.t * 11) * .28 * dance);
  h.scale.set(1 + .26 * flare - .22 * st.lowK, 1 + .06 * flare, 1); p.head.rotation.set(.12 * Math.sin(s.t * 1.3) - .28 * hit + .30 * f, sw * .20 + 1.05 * (1 - y / PI), 0); p.jaw.rotation.x = Math.max(0, .75 * Math.min(1.2, hit * 1.7) + .5 * joy + (st.fi === 1 && st.fk > .5 && st.fk < .62 ? .3 : 0));
  const fl = (s.t * .45) % 1 < .16 || (f > .5 && Math.sin(s.t * 17) > 0) || hit > .25 ? 1 : 0, T = spr(st, 'lick', fl, 900, 34, dt); p.tongue.scale.set(1, 1, Math.max(.02, T)); p.tongue.rotation.x = Math.sin(s.t * 48) * .30 * T; st.wide = hit > .3 || st.lowK > .5; blink(p.eye, s, st, .3);
  p.tail.rotation.set(Math.sin(s.t * 71) * .5 * Math.min(1, s.recoil * 1.6 + joy + st.lowK * .5), 0, Math.cos(s.t * 63) * .4 * Math.min(1, s.recoil * 1.6 + joy));
}

// ---------------------------------------------------------------- the piggy bank on Penny Slots
export function pig(K) {
  const c = [0, .112, -.170]; K.part('pig', c[0], .086, c[2]); const P = (g, x, y, z, ...q) => xf(g, c[0] + x, c[1] + y, c[2] + z, ...q);
  const L = (x, z) => stroke([[x, -.010, z], [x * 1.05, -.036, z * 1.05]], [.0160, .0105]);
  K.add('pig', P(sculpt([lump([0, .002, .006], [.043, .037, .046]), lump([0, .008, -.040], [.030, .029, .027]), stroke([[0, .003, -.050], [0, .001, -.070]], [.0170, .0150]), L(.022, .026), L(-.022, .026), L(.020, -.022), L(-.020, -.022)], { cell: .0102, melt: .016 }), 0, 0, 0), 'hogpink', { gloss: .9 });
  K.add('pig', P(lathe([[0, 0], [.0170, -.001], [.0170, -.007], [0, -.008]], 16, .5), 0, .001, -.081), 'pink'); for (const s of [-1, 1]) K.add('pig', P(xf(new THREE.CircleGeometry(.0034, 8), 0, 0, 0, 0, 0, 0, 1, 1.4, 1), s * .0062, .001, -.0894, 0, PI, 0), 'pupil');
  K.add('pig', P(hardBox(.0070, .0060, .034), 0, .0380, .008), 'ink'); // the slot
  for (const s of [-1, 1]) { const n = 'ear' + (s > 0 ? 'R' : 'L'); K.part(n, s * .017, c[1] + .032, c[2] - .036, 'pig'); K.add(n, sculpt([stroke([[s * .017, c[1] + .026, c[2] - .034], [s * .024, c[1] + .038, c[2] - .040], [s * .034, c[1] + .036, c[2] - .054]], [.0125, .0110, .0030])], { cell: .0077 }), 'pink'); }
  K.part('curl', 0, c[1] + .010, c[2] + .048, 'pig'); K.add('curl', hose([[0, 0, -.004], [.004, .010, .006], [-.007, .015, .012], [-.010, .003, .017], [.003, .000, .022], [.008, .011, .026]].map(([x, y, z]) => [x, c[1] + .010 + y, c[2] + .048 + z]), [.0052, .0048, .0044, .0040, .0034, .0020], 7, 4, 1), 'pink');
  K.part('eye', 0, c[1] + .020, c[2] - .050, 'pig'); sideEyes(K, 'eye', .0235, c[1] + .021, c[2] - .050, .0088, .5);
  K.part('coin', 0, c[1] + .038, c[2] + .004); K.add('coin', P(new THREE.CylinderGeometry(.0175, .0175, .0044, 18), 0, .038, .004, 0, 0, PI / 2), 'copper', { em: .15 });
}
export function pigAct(p, s, st, dt) {
  const f = st.fi === 1 ? hold(st.fk) : 0, r = s.recoil, dance = st.joy + st.win, y = spr(st, 'turn', f > .02 || (st.joy > .15 && st.joy < .8) ? PI * .9 : 1.0, 150, 13, dt), sq = spr(st, 'sq', 0, 520, 17, dt, st.fired ? 5.5 : 0), sneeze = st.fi === 1 && st.fk > .55 ? hump((st.fk - .55) / .1) : 0, H = st.home.pig;
  p.pig.position.set(H.x + Math.sin(s.t * 13) * .006 * dance, H.y + Math.abs(Math.sin(s.t * 13)) * .014 * dance + .010 * hump(st.fi === 1 ? st.fk * 3 : 0) + .012 * st.open * Math.abs(Math.sin(s.t * 19)), H.z); p.pig.rotation.set(.10 * sq + .35 * sneeze + st.ly * .8, y, -st.lx * 1.2 + Math.sin(s.t * 13) * .18 * dance + Math.sin(s.t * 57) * .05 * st.lowK * (s.reload < 0 ? 1 : 0)); p.pig.scale.set(1 + .20 * sq, 1 - .26 * sq, 1 + .10 * sq);
  p.curl.rotation.z = .3 * Math.sin(s.t * 3) + .9 * Math.sin(s.t * 34) * Math.min(1, r + dance + st.open); p.curl.scale.z = 1 + .5 * r; const flap = Math.sin(s.t * 40) * Math.min(1, r * 1.3 + dance) * .5; p.earL.rotation.set(-.3 * r, 0, flap + .06 * Math.sin(s.t * 2.3)); p.earR.rotation.set(-.3 * r, 0, -flap);
  if (st.fired) st.c = 0; st.c = Math.min(1, st.c + dt * 5.5); const e = st.c, C = p.coin, Q = st.home.coin; // a penny jumps out of the slot on every shot; on the spin they pour back in
  if (s.reload >= 0) { const q = (s.t * 4.4) % 1; C.visible = st.open > .3; C.position.set(Q.x + .010 * Math.sin((s.t * 4.4 | 0) * 2.1), Q.y + .055 * (1 - q * q), Q.z); C.rotation.set(0, q * 3, 0); C.scale.setScalar(1); }
  else { C.visible = e < 1 && st.dry < .5; C.position.set(Q.x + .070 * e, Q.y + .11 * e - .14 * e * e, Q.z + .02 * e); C.rotation.set(e * 9, e * 3, 0); C.scale.setScalar(1 - .25 * e); }
  st.wide = st.lowK > .5 || r > .8; blink(p.eye, s, st, .6);
}

// ---------------------------------------------------------------- the house bull at the breech of Double Down. His horns are the hammers
export function bull(K) {
  const F = face(0, .124, -.066, 0, -.12); K.part('bull', 0, .100, -.075);
  K.add('bull', F(sculpt([lump([0, .008, -.008], [.036, .027, .025]), stroke([[0, .010, -.004], [0, -.012, .008]], [.0290, .0225]), ...[-1, 1].map(s => stroke([[s * .020, .014, -.008], [s * .034, .015, -.010]], [.0150, .0120]))], { cell: CEL, melt: .016 })), 'mustard', { gloss: .5 });
  K.add('bull', F(sculpt([stroke([[-.014, -.021, .016], [0, -.0185, .021], [.014, -.021, .016]], [.0150, .0165, .0150])], { cell: CEL })), 'ivory', { gloss: .5 }); for (const s of [-1, 1]) K.add('bull', F(xf(new THREE.CircleGeometry(.0052, 10), s * .0115, -.0175, .0345, 0, s * .25, 0, .8, 1.3, 1)), 'pupil', { ao: 0 });
  K.part('eye', 0, .134, -.040, 'bull'); eyes(K, 'eye', face(0, .1345, -.0425, 0, -.12), .0092, .0130);
  K.part('brow', 0, .143, -.036, 'bull'); K.add('brow', F(hose([[-.024, .0275, .0200], [-.011, .0205, .0265], [0, .0185, .0275], [.011, .0205, .0265], [.024, .0275, .0200]], [.0030, .0052, .0040, .0052, .0030], 6, 3, 1)), '#4a2010', { paper: 1 });
  for (const s of [-1, 1]) { const n = s > 0 ? 'hornR' : 'hornL'; K.part(n, s * .028, .138, -.072, 'bull'); K.add(n, hose([[s * .028, .138, -.074], [s * .054, .139, -.074], [s * .075, .150, -.066], [s * .078, .170, -.056]], [.0140, .0130, .0096, .0016], 10, 3), 'ivory'); K.part('ear' + n, s * .032, .126, -.074, 'bull'); K.add('ear' + n, hose([[s * .030, .126, -.072], [s * .046, .122, -.070], [s * .058, .113, -.066]], [.0070, .0100, .0022], 8, 2, 1), 'copper'); }
  K.part('ring', 0, .1015, -.030, 'bull'); K.add('ring', xf(torus(.0135, .0034, 6, 18), 0, .088, -.0275, -.15), 'brass');
}
export function bullAct(p, s, st, dt) {
  const f = st.fi === 1 ? hold(st.fk) : 0, r = s.recoil, dance = st.joy + st.win, snap = spr(st, 'horn', r > .82 ? 1 : 0, 700, 20, dt), mad = spr(st, 'mad', Math.max(r > .1 ? 1 : 0, f * .8), 200, 16, dt), H = st.home.bull, toss = f * Math.sin(st.fk * 26) + dance * Math.sin(s.t * 12);
  p.bull.position.set(H.x, H.y + .006 * dance * Math.abs(Math.sin(s.t * 12)), H.z + .004 * r); p.bull.rotation.set(-.22 * snap + .16 * f + .42 * st.open + st.ly * .5, st.lx * 1.4, toss * .22 - st.lx); for (const s1 of [-1, 1]) { const h = p[s1 > 0 ? 'hornR' : 'hornL']; h.rotation.set(-1.05 * snap + .55 * st.open, 0, s1 * (.12 * mad)); const e = p[s1 > 0 ? 'earhornR' : 'earhornL']; e.rotation.z = -s1 * (.35 * mad + .25 * Math.max(0, Math.sin(s.t * 1.7 + s1)) * ((s.t * .3) % 1 < .3 ? 1 : 0)) - s1 * .5 * st.lowK; }
  p.brow.position.y = st.home.brow.y - .0045 * mad + .005 * st.lowK; p.brow.scale.x = 1 - .12 * mad; const v = spr(st, 'nose', -st.lx * 5, 120, 4, dt, (st.fired ? 7 : 0) + st.ly * 2); p.ring.rotation.set(Math.abs(v) * .25 + .4 * r, 0, v * .5); st.wide = st.lowK > .5 || st.open > .4; blink(p.eye, s, st, .1);
}

// ---------------------------------------------------------------- the jack in the box who deals for Blackjack
export function jack(K) {
  const X = -.048, Z = -.150; K.add('body', xf(box(.054, .036, .054, .005), X, .082, Z), 'ruby'); K.part('lid', X, .101, Z - .026); K.add('lid', xf(box(.056, .006, .056, .002), X, .117, Z - .036, 1.25), 'mustard');
  K.part('jack', X, .118, Z); const sp = []; for (let i = 0; i <= 14; i++) { const a = i * 1.2; sp.push([X + Math.cos(a) * .0125, .088 + i * .0022, Z + Math.sin(a) * .0125]); } K.add('body', hose(sp, .0036, 6, 2, 1), 'brass', { chain: ['body', 'jack'] });
  const F = face(X, .130, Z); K.add('jack', F(xf(lathe([[0, .006], [.026, .003], [.031, 0], [.026, -.003], [0, -.004]], 9, .3), 0, -.0145, 0, PI / 2)), 'white');
  K.add('jack', F(sculpt([lump([0, .003, 0], [.0215, .0205, .0195]), ...[-1, 1].map(s => lump([s * .0095, -.0065, .0095], [.0095, .0080, .0085])), lump([0, -.0150, .0070], [.0090, .0070, .0085])], { cell: .0074, melt: .010 })), 'ivory'); K.add('jack', F(xf(ball(.0066, 10, 7), 0, -.001, .0220)), 'red');
  K.add('jack', F(hose([[-.0110, -.0075, .0185], [0, -.0125, .0195], [.0110, -.0075, .0185]], [.0008, .0022, .0008], 5, 3, 1)), 'pupil'); K.part('eye', X, .134, Z + .018, 'jack'); eyes(K, 'eye', face(X, .1355, Z + .0165), .0066, .0080);
  K.add('jack', F(xf(lathe([[0, .017], [.0125, .0135], [.0215, .003], [.0238, -.006], [.0215, -.009], [0, -.009]], 16, 1.1), 0, .0125, -.0025, -PI / 2 - .18)), 'red');
  for (const s of [-1, 1]) { const n = s > 0 ? 'capR' : 'capL'; K.part(n, X + s * .012, .146, Z, 'jack'); K.add(n, hose([[X + s * .004, .143, Z], [X + s * .017, .163, Z], [X + s * .038, .153, Z + .004]], [.0145, .0115, .0030], 9, 3), s > 0 ? 'pupil' : 'red'); K.add(n, xf(ball(.0062, 9, 6), X + s * .039, .150, Z + .005), 'mustard'); }
}
export function jackAct(p, s, st, dt) {
  const r = s.recoil, dance = st.joy + st.win, f = st.fi === 1 ? hold(st.fk) : 0, duck = s.reload >= 0 && s.reload < .16 ? 1 : f > .5 && st.fk < .5 ? 1 : 0, y = spr(st, 'up', duck ? -1 : 0, duck ? 500 : 230, duck ? 30 : 7.5, dt, st.fired ? -2.6 : 0), tx = spr(st, 'tx', -st.lx * 1.6, 90, 5, dt, st.fired ? st.side * 2.4 : 0), J = p.jack, H = st.home.jack;
  J.position.set(H.x + tx * .035 + Math.sin(s.t * 10) * .008 * dance, Math.max(H.y + y * .034 + .012 * dance * Math.abs(Math.sin(s.t * 10)), H.y - .040), H.z - .008 * r); J.rotation.set(.35 * y - .2 * r, spr(st, 'turn', r > .02 ? PI * .82 : st.lowK > .5 ? .35 * Math.sin(s.t * 9) : 0, 190, 15, dt), -tx * .7 + .05 * Math.sin(s.t * 2.2) + .25 * dance * Math.sin(s.t * 10)); J.scale.setScalar(y < -.75 ? Math.max(.4, 1.9 + y * 1.2) : 1); p.lid.rotation.x = .35 * Math.min(0, y) * -3.2;
  p.capL.rotation.z = .5 * y + tx + .12 * Math.sin(s.t * 3.1); p.capR.rotation.z = -.5 * y + tx - .12 * Math.sin(s.t * 3.1 + 1); st.wide = r > .4 || st.lowK > .5; blink(p.eye, s, st, .8);
}

// ---------------------------------------------------------------- the carousel horse on the Horseshoe
export function nag(K) {
  K.part('neck', 0, .082, -.105); K.part('nag', 0, .138, -.142, 'neck'); K.add('neck', sculpt([stroke([[0, .070, -.096], [0, .104, -.108], [0, .138, -.138]], [.0310, .0245, .0190])], { cell: .0110 }), 'ivory'); K.add('neck', xf(torus(.0285, .0055, 7, 20), 0, .092, -.104, 1.25), 'brass');
  K.add('nag', sculpt([stroke([[0, .134, -.130], [0, .140, -.156], [0, .123, -.188], [0, .114, -.206]], [.0190, .0215, .0140, .0145]), ...[-1, 1].map(s => lump([s * .008, .131, -.144], [.0125, .0165, .0160]))], { cell: .0093, melt: .016 }), 'ivory'); K.add('nag', xf(torus(.0170, .0036, 6, 18), 0, .1235, -.184, .42), 'red'); K.part('eye', 0, .145, -.158, 'nag'); sideEyes(K, 'eye', .0190, .145, -.158, .0088, .3);
  for (const s of [-1, 1]) { const n = s > 0 ? 'earR' : 'earL'; K.part(n, s * .010, .154, -.140, 'nag'); K.add(n, hose([[s * .010, .152, -.140], [s * .013, .168, -.138], [s * .012, .182, -.142]], [.0055, .0070, .0014], 7, 2, 1), 'ivory'); K.add('nag', xf(new THREE.CircleGeometry(.0026, 8), s * .0118, .118, -.2125, 0, PI - s * .75, 0, 1, 1.5, 1), 'pupil'); }
  K.part('mane', 0, .13, -.12, 'neck'); K.add('mane', hose([[0, .164, -.138], [0, .152, -.114], [0, .126, -.096], [0, .100, -.082], [0, .086, -.076]], [.007, .0155, .0175, .0140, .004], 8, 3), 'red'); K.add('nag', hose([[0, .156, -.140], [0, .168, -.156], [0, .152, -.174]], [.0095, .0090, .0016], 8, 2), 'red');
}
export function nagAct(p, s, st, dt) {
  const f = st.fi === 1 ? hold(st.fk) : 0, dance = st.joy + st.win, rear = spr(st, 'rear', 0, 130, 8, dt, st.fired ? 9 : 0), y = spr(st, 'turn', f * 2.6, 110, 14, dt), trot = Math.sin(s.t * 13) * Math.min(1, st.run + dance), H = st.home.neck;
  p.neck.position.set(H.x, H.y + .008 * Math.abs(trot), H.z); p.neck.rotation.set(.40 * rear + .16 * trot - .12 * st.lowK, 1.0 + y * .3, -st.lx * 1.1 + .12 * dance * Math.sin(s.t * 6)); p.nag.rotation.set(-.35 * rear + .06 * Math.sin(s.t * 1.6) - .22 * trot + (st.fi === 1 && st.fk > .45 && st.fk < .7 ? .22 * Math.sin(s.t * 34) : 0) - .20 * st.lowK, .30 + y * .4, .04); p.nag.scale.setScalar(1.12);
  const w = spr(st, 'mane', -rear * .5 - st.ly * 3, 70, 5, dt); p.mane.rotation.set(w, 0, .20 * Math.sin(s.t * 2.6) - st.lx * 4); for (const n of ['earL', 'earR']) p[n].rotation.x = -.55 * Math.min(1, s.recoil * 1.5) + ((s.t * .31 + (n === 'earL' ? .4 : 0)) % 1 < .1 ? .5 * Math.sin(s.t * 40) : 0); st.wide = s.recoil > .5; p.eye.scale.y = st.wide ? 1.2 : 1;
}

// ---------------------------------------------------------------- the flamingo in the Neon Sign. Two drawn wings, one lit at a time, like every sign on the strip
export function flamingo(K) {
  const Z = -.135, T = (pts, part, f = 'glowPink', r = .0046) => K.add(part, hose(pts.map(([x, y]) => [x - .004, y, Z]), r, 7, 4, 1), f); K.add('body', xf(box(.110, .014, .030, .005), 0, .094, Z), 'ink'); K.add('body', xf(box(.090, .005, .034, .002), 0, .1015, Z), 'steel');
  K.part('bird', 0, .100, Z); K.part('beak', .030, .150, Z, 'bird');
  T([[-.036, .124], [-.016, .115], [.010, .118], [.020, .128], [.006, .136], [-.016, .134], [-.036, .124]], 'bird'); T([[.018, .130], [.034, .132], [.030, .142], [.020, .148], [.022, .158], [.033, .157]], 'beak'); K.add('beak', xf(ball(.0030, 8, 6), .026, .1545, Z + .003), 'bulb', { em: 1.02 }); T([[.033, .157], [.043, .150], [.040, .143]], 'beak', 'glowTeal', .0040);
  T([[-.006, .115], [-.005, .101]], 'bird', 'mustard', .0032); T([[.002, .115], [.012, .108], [.002, .106]], 'bird', 'mustard', .0032);
  K.part('wingA', -.010, .128, Z + .006, 'bird'); K.part('wingB', -.010, .128, Z + .006, 'bird'); K.add('wingA', hose([[-.004, .130, Z + .008], [-.018, .152, Z + .008], [-.034, .160, Z + .008], [-.030, .144, Z + .008], [-.020, .128, Z + .008]], .0040, 6, 4, 1), 'glowTeal'); K.add('wingB', hose([[-.004, .128, Z + .008], [-.020, .122, Z + .008], [-.040, .108, Z + .008], [-.032, .124, Z + .008], [-.016, .132, Z + .008]], .0040, 6, 4, 1), 'glowTeal');
}
export function flamingoAct(p, s, st, dt) {
  const dance = st.joy + st.win, r = s.recoil, rate = r > .05 ? 15 : dance > .05 ? 9 : st.fi === 1 ? 7 : 1.6, on = s.reload < 0 || Math.sin(s.t * 43) > -.2; st.a += dt * rate; const up = (st.a | 0) & 1, hop = dance * Math.abs(Math.sin(s.t * 11)) + (st.fi === 1 ? hump(st.fk) * .9 : 0); p.wingA.visible = on && !!up; p.wingB.visible = on && !up;
  p.bird.position.y = st.home.bird.y + .012 * hop + .003 * (r > .05 ? up : 0); p.bird.rotation.z = -st.lx * 1.2 + .15 * dance * Math.sin(s.t * 11); p.beak.rotation.z = .16 * Math.sin(s.t * 1.4) - (r > .05 ? .22 * up : 0) + (st.fi === 1 ? .7 * hump(st.fk) : 0); p.beak.scale.x = st.fi === 1 && st.fk > .3 && st.fk < .7 ? -1 : 1; p.bird.visible = on || Math.sin(s.t * 31) > 0;
}

// ---------------------------------------------------------------- the king in the hilt of the Ace of Blades. Face on the flat, crown toward the tip
export function king(K, G) {
  const F = g => xf(g, 0, .030, G, -PI / 2); K.part('king', 0, .030, G); K.part('kjaw', 0, .036, G + .012, 'king'); K.part('eye', 0, .046, G - .008, 'king');
  K.add('king', F(sculpt([lump([0, .004, 0], [.040, .038, .021]), ...[-1, 1].map(s => lump([s * .021, -.008, .009], [.0155, .0120, .0125])), stroke([[0, .010, .018], [0, -.004, .026]], [.0065, .0100])], { cell: .0093, melt: .012 })), 'ivory');
  const S = new THREE.Shape(); S.moveTo(-.044, .018); S.lineTo(-.060, .070); S.lineTo(-.029, .046); S.lineTo(0, .086); S.lineTo(.029, .046); S.lineTo(.060, .070); S.lineTo(.044, .018); S.quadraticCurveTo(0, .032, -.044, .018); K.add('king', F(xf(plate(S, .020, .004, 4), 0, 0, -.004)), 'brass'); K.add('king', F(xf(new THREE.OctahedronGeometry(.0100, 0), 0, .046, .018, 0, 0, 0, 1, 1.25, .6)), 'ruby');
  K.add('king', F(sculpt([-1, 1].map((s, i) => stroke([[s * .004, -.0145, .024], [s * .020, -.0165, .024], [s * .036, -.0145, .015], [s * .047, .000, .008]], [.0070, .0105, .0075, .0020], { id: i })), { cell: .0077 })), '#d9702c', { ink: 1 });
  K.add('kjaw', F(sculpt([-1, 0, 1].map((i, k) => stroke([[i * .021, -.018, .006], [i * .019, -.040, .012], [i * .011, -.064 + Math.abs(i) * .010, .006]], [.0165, .0150, .0020], { id: k })), { cell: .0090 })), '#d9702c', { ink: 1 }); K.add('king', F(xf(ball(.0125, 10, 7), 0, -.0235, .0150, 0, 0, 0, 1.3, .8, .5)), 'pupil');
  eyes(K, 'eye', g => xf(g, 0, .030, G, -PI / 2), .0104, .0150, .010, .0190); K.part('brow', 0, .056, G - .020, 'king'); for (const s of [-1, 1]) K.add('brow', F(hose([[s * .004, .0215, .0250], [s * .015, .0265, .0250], [s * .029, .0265, .0170]], [.0030, .0052, .0014], 6, 3, 1)), '#b9541f', { paper: 1 });
}
export function kingAct(p, s, st, dt) {
  const u = 1 - s.recoil, sw = s.recoil > 0, f = st.fi === 1 ? hold(st.fk) : 0, yell = sw && u > .12 && u < (st.last ? .75 : .5) ? (st.last ? 1.5 : .8) : st.joy + st.win > .1 ? .6 + .5 * Math.sin(s.t * 14) : f * (.5 + .5 * Math.sin(st.fk * 30)), j = spr(st, 'jaw', yell, 520, 22, dt); p.kjaw.position.z = st.home.kjaw.z + .015 * Math.max(0, j); p.kjaw.scale.z = 1 + .10 * j; p.eye.position.x = st.home.eye.x + spr(st, 'look', sw ? -st.side * .004 : .0035 * Math.sign(Math.sin(s.t * .7)), 300, 22, dt); p.brow.position.z = st.home.brow.z + (sw ? .004 : -.003 * f - .002 * st.lowK); p.brow.rotation.set(0, 0, 0); p.king.rotation.set(0, .14 * f * Math.sin(st.fk * 20), 0); st.wide = st.last && sw; const t = (s.t * .37) % 1; p.eye.scale.z = t < .035 ? .12 : st.wide ? 1.25 : 1;
}
void TAU;
