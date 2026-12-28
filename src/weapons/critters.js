// The passengers. Every weapon carries one funny thing that is alive: how they are built and how they behave.
import * as THREE from 'three';
import { box, hardBox, ball, torus, lathe, plate, xf, hose } from './kit.js';

const PI = Math.PI, TAU = PI * 2, cl = x => x < 0 ? 0 : x > 1 ? 1 : x;
export const ease = x => { x = cl(x); return x * x * (3 - 2 * x); }, hump = x => x <= 0 || x >= 1 ? 0 : Math.sin(x * PI), hold = (k, a = .22, b = .78) => ease(k / a) * (1 - ease((k - b) / (1 - b)));
/** a named spring kept on the weapon's own state: pull it toward a target, it overshoots and settles */
export function spr(st, n, to, k, d, dt, kick = 0) { const S = st.S[n] ||= { x: to, v: 0 }; S.v += kick; const N = dt > .012 ? 3 : 1, h = dt / N; for (let i = 0; i < N; i++) { S.v += (to - S.x) * k * h; S.v *= Math.exp(-d * h); S.x += S.v * h; } if (!(Math.abs(S.x) < 50)) { S.x = to; S.v = 0; } return S.x; }
const M = new THREE.Matrix4(), E = new THREE.Euler();
/** drawn facing +Z at the origin, then turned and put in place */
const face = (x, y, z, ry = 0, rx = 0, k = 1) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(E.set(rx, ry, 0, 'YXZ')), new THREE.Vector3(k, k, k)); return g => g.applyMatrix4(m); };
/** pie-cut eyes. The part they are on can be squashed in y to blink */
export function eyes(K, part, put, r, gap, y = 0, z = 0, o = {}) {
  for (const s of [-1, 1]) { K.add(part, put(xf(ball(r, 10, 8), s * gap, y, z, 0, 0, 0, 1, o.tall ?? 1.3, .55)), 'white', { ao: .1 }); K.add(part, put(xf(new THREE.CircleGeometry(r * .60, 12, s > 0 ? 1.15 : .35, 5.15), s * gap - s * r * .16, y - r * .12, z + r * .56, 0, 0, 0, 1, 1.3, 1)), 'pupil', { ao: 0 }); }
}
const blink = (e, s, st, seed) => { const t = (s.t * .37 + seed) % 1, shut = t < .035 || (t > .06 && t < .09); e.scale.y = st.wide ? 1.25 : shut ? .12 : 1; };

// ---------------------------------------------------------------- the cobra on Snake Eyes. Two pips on the back of the hood
export function cobra(K) {
  const X = [0, .096, -.150], up0 = K.post; if (up0) K.post = up0.clone().multiply(new THREE.Matrix4().makeTranslation(0, .078, -.150)).multiply(new THREE.Matrix4().makeScale(.86, .84, .92)).multiply(new THREE.Matrix4().makeTranslation(0, -.082, .150));
  const coil = []; for (let i = 0; i <= 13; i++) { const a = -.6 + i * .78, z = -.375 + i * .0155; coil.push([Math.cos(a) * (.060 + .006 * Math.sin(i)), .070 + Math.sin(a) * .044, z]); } coil.push([-.020, .112, -.158], [0, .100, -.140], [0, .112, -.148]);
  K.part('hood', ...X); K.add('body', hose(coil, [.006, .010, .0125, .0135, .014, .014, .014, .014, .014, .014, .014, .014, .014, .014, .014, .014, .013], 6, 2), 'jade', { chain: ['body', 'body', 'body', 'body', 'body', 'hood'] });
  K.part('tail', ...coil[0]); for (let i = 0; i < 3; i++) K.add('tail', xf(ball(.0095 - i * .0015, 8, 5), coil[0][0] + i * .004, coil[0][1] - i * .010, coil[0][2] - .010 - i * .006), i & 1 ? 'mustard' : 'ivory');
  const HP = [[0, -.044, 0], [0, -.026, 0], [0, -.006, 0], [0, .014, 0], [0, .027, 0]]; for (const [q, f, z] of [[1, 'jade', 0], [.80, 'belly', -.0045]]) K.add('hood', xf(hose(HP, [.012, .034, .043, .029, .015].map(r => r * q), 14, 3, 1), 0, .124, -.150 + z, -.10, 0, 0, 1, 1, .27), f);
  for (const s of [-1, 1]) { K.add('hood', xf(new THREE.CircleGeometry(.0110, 16), s * .0165, .122, -.1366, -.10, s * .10, 0), 'pupil', { ao: 0 }); K.add('hood', xf(new THREE.CircleGeometry(.0074, 14), s * .0165, .122, -.1361, -.10, s * .10, 0), 'white', { ao: 0, em: .6 }); } // snake eyes: a pair of ones
  K.part('head', 0, .142, -.160, 'hood'); const H = face(0, .146, -.172, PI);
  K.add('head', H(xf(ball(.0225, 13, 9), 0, .002, .002, .15, 0, 0, 1.02, .66, 1.28)), 'jade'); K.part('jaw', 0, .141, -.158, 'head'); K.add('jaw', H(xf(ball(.0200, 12, 7), 0, -.0095, .004, .1, 0, 0, .96, .32, 1.22)), 'belly'); K.add('jaw', H(xf(ball(.0165, 10, 5), 0, -.0060, .005, .1, 0, 0, .9, .22, 1.15)), 'ruby');
  for (const s of [-1, 1]) K.add('head', H(xf(new THREE.ConeGeometry(.0034, .012, 7), s * .0085, -.010, .0245, PI)), 'white');
  K.part('eye', 0, .158, -.176, 'head'); eyes(K, 'eye', face(0, .154, -.184, PI), .0080, .0110, 0, 0, { tall: 1.15 }); for (const s of [-1, 1]) K.add('head', H(xf(ball(.0092, 8, 5), s * .0112, .0070, -.0010, 0, 0, 0, 1, .95, .8)), 'jade');
  K.part('tongue', 0, .140, -.188, 'head'); K.add('tongue', hose([[0, .140, -.180], [0, .138, -.205], [0, .142, -.222]], [.0032, .0030, .0024], 5, 2, 1), 'red', { em: .3 }); for (const s of [-1, 1]) K.add('tongue', hose([[0, .142, -.220], [s * .006, .146, -.232]], [.0024, .0012], 5, 2, 1), 'red', { em: .3 }); K.post = up0;
}
export function cobraAct(p, s, st, dt) {
  const f = st.fi === 1 ? hold(st.fk) : 0, joy = st.joy, hit = spr(st, 'bite', 0, 420, 15, dt, st.fired ? (st.last ? 34 : 24) : 0), flare = spr(st, 'flare', s.recoil > .3 || joy > .05 ? 1 : 0, 210, 14, dt), back = Math.max(f, joy > .1 && joy < .75 ? 1 : 0) * PI, y = spr(st, 'turn', back, 130, 15, dt), dance = joy + st.win * .8;
  const h = p.hood, sw = Math.sin(s.t * 1.9) * (1 - f * .6), H = st.home.hood; h.position.set(H.x + sw * .003 - st.lx * .05 + Math.sin(s.t * 11) * .010 * dance, H.y - .020 * st.lowK + st.ly * .05 + Math.abs(Math.sin(s.t * 11)) * .010 * dance, H.z - .020 * hit); h.rotation.set(-.35 * hit + .18 * st.lowK + sw * .03 - .20 * st.open, y, -sw * .10 - st.lx * 1.6 + Math.sin(s.t * 11) * .28 * dance);
  h.scale.set(1 + .26 * flare - .22 * st.lowK, 1 + .06 * flare, 1); p.head.rotation.set(.12 * Math.sin(s.t * 1.3) - .28 * hit + .30 * f, sw * .20, 0); p.jaw.rotation.x = Math.max(0, .75 * Math.min(1.2, hit * 1.7) + .5 * joy + (st.fi === 1 && st.fk > .5 && st.fk < .62 ? .3 : 0));
  const fl = (s.t * .45) % 1 < .16 || (f > .5 && Math.sin(s.t * 17) > 0) || hit > .25 ? 1 : 0, T = spr(st, 'lick', fl, 900, 34, dt); p.tongue.scale.set(1, 1, Math.max(.02, T)); p.tongue.rotation.x = Math.sin(s.t * 48) * .30 * T; st.wide = hit > .3 || st.lowK > .5; blink(p.eye, s, st, .3);
  p.tail.rotation.set(Math.sin(s.t * 71) * .5 * Math.min(1, s.recoil * 1.6 + joy + st.lowK * .5), 0, Math.cos(s.t * 63) * .4 * Math.min(1, s.recoil * 1.6 + joy));
}

// ---------------------------------------------------------------- the piggy bank on Penny Slots
export function pig(K) {
  const c = [0, .112, -.170]; K.part('pig', c[0], .086, c[2]); const P = (g, x, y, z, ...q) => xf(g, c[0] + x, c[1] + y, c[2] + z, ...q);
  K.add('pig', P(ball(.043, 18, 12), 0, 0, 0, 0, 0, 0, 1, .84, 1.12), 'hogpink'); K.add('pig', P(ball(.0275, 14, 9), 0, .006, -.044, 0, 0, 0, 1, .96, .9), 'hogpink'); K.add('pig', P(lathe([[.013, 0], [.0145, -.003], [.0145, -.012], [0, -.013]], 14), 0, .001, -.062), 'pink');
  for (const s of [-1, 1]) { K.add('pig', P(ball(.0195, 11, 8), s * .025, -.010, .026, 0, 0, 0, .9, 1, .9), 'hogpink'); for (const z of [.024, -.022]) K.add('pig', P(new THREE.CylinderGeometry(.0085, .0075, .018, 9), s * .023, -.031, z), 'dark'); K.add('pig', P(new THREE.CircleGeometry(.0028, 8), s * .005, .001, -.0752, 0, PI, 0), 'dark'); }
  K.add('pig', P(box(.012, .0045, .040, .002), 0, .0355, .004), 'engrave'); K.add('pig', P(hardBox(.0052, .0050, .031), 0, .0362, .004), 'ink'); // the slot
  for (const s of [-1, 1]) { K.part('ear' + (s > 0 ? 'R' : 'L'), s * .020, c[1] + .026, c[2] - .038, 'pig'); K.add('ear' + (s > 0 ? 'R' : 'L'), P(new THREE.ConeGeometry(.0115, .025, 9), s * .023, .034, -.038, -.25, 0, -s * .45, 1, 1, .5), 'pink'); }
  const t = []; for (let i = 0; i <= 14; i++) { const a = i * .95; t.push([Math.cos(a) * .0085 - .003, c[1] + .008 + Math.sin(a) * .0085, c[2] + .046 + i * .0021]); } K.part('curl', 0, c[1] + .008, c[2] + .046, 'pig'); K.add('curl', hose(t, .0030, 6, 1, 1), 'pink');
  K.part('eye', 0, c[1] + .016, c[2] - .062, 'pig'); eyes(K, 'eye', face(0, c[1] + .017, c[2] - .0625, PI, -.15), .0078, .0095);
  K.part('coin', 0, c[1] + .038, c[2] + .004); K.add('coin', P(new THREE.CylinderGeometry(.0165, .0165, .0036, 16), 0, .038, .004, 0, 0, PI / 2), 'copper', { em: .15 }); K.add('coin', P(new THREE.CylinderGeometry(.0112, .0112, .0042, 12), 0, .038, .004, 0, 0, PI / 2), 'brass', { em: .15 });
}
export function pigAct(p, s, st, dt) {
  const f = st.fi === 1 ? hold(st.fk) : 0, r = s.recoil, dance = st.joy + st.win, y = spr(st, 'turn', f > .02 || (st.joy > .15 && st.joy < .8) ? PI : 0, 150, 13, dt), sq = spr(st, 'sq', 0, 520, 17, dt, st.fired ? 5.5 : 0), sneeze = st.fi === 1 && st.fk > .55 ? hump((st.fk - .55) / .1) : 0, H = st.home.pig;
  p.pig.position.set(H.x + Math.sin(s.t * 13) * .006 * dance, H.y + Math.abs(Math.sin(s.t * 13)) * .014 * dance + .010 * hump(st.fi === 1 ? st.fk * 3 : 0) + .012 * st.open * Math.abs(Math.sin(s.t * 19)), H.z); p.pig.rotation.set(.10 * sq + .35 * sneeze + st.ly * .8, y, -st.lx * 1.2 + Math.sin(s.t * 13) * .18 * dance + Math.sin(s.t * 57) * .05 * st.lowK * (s.reload < 0 ? 1 : 0)); p.pig.scale.set(1 + .20 * sq, 1 - .26 * sq, 1 + .10 * sq);
  st.a += dt * (1.2 + 34 * r + 20 * dance + 12 * st.open); p.curl.rotation.z = st.a; p.curl.scale.z = 1 + .5 * r; const flap = Math.sin(s.t * 40) * Math.min(1, r * 1.3 + dance) * .5; p.earL.rotation.set(-.3 * r, 0, flap + .06 * Math.sin(s.t * 2.3)); p.earR.rotation.set(-.3 * r, 0, -flap);
  if (st.fired) st.c = 0; st.c = Math.min(1, st.c + dt * 5.5); const e = st.c, C = p.coin, Q = st.home.coin; // a penny jumps out of the slot on every shot; on the spin they pour back in
  if (s.reload >= 0) { const q = (s.t * 4.4) % 1; C.visible = st.open > .3; C.position.set(Q.x + .010 * Math.sin((s.t * 4.4 | 0) * 2.1), Q.y + .055 * (1 - q * q), Q.z); C.rotation.set(0, q * 3, 0); C.scale.setScalar(1); }
  else { C.visible = e < 1 && st.dry < .5; C.position.set(Q.x + .070 * e, Q.y + .11 * e - .14 * e * e, Q.z + .02 * e); C.rotation.set(e * 9, e * 3, 0); C.scale.setScalar(1 - .25 * e); }
  st.wide = st.lowK > .5 || r > .8; blink(p.eye, s, st, .6);
}

// ---------------------------------------------------------------- the house bull at the breech of Double Down. His horns are the hammers
export function bull(K) {
  const F = face(0, .124, -.066, 0, -.12); K.part('bull', 0, .100, -.075);
  K.add('bull', F(xf(ball(.033, 16, 11), 0, 0, -.006, 0, 0, 0, 1.08, 1, .82)), 'engrave'); K.add('bull', F(xf(ball(.0225, 14, 9), 0, -.019, .017, 0, 0, 0, 1.18, .72, .8)), 'copper'); for (const s of [-1, 1]) K.add('bull', F(xf(ball(.0046, 8, 6), s * .0105, -.017, .0335, 0, 0, 0, 1, 1.25, .5)), 'pupil');
  K.part('eye', 0, .134, -.040, 'bull'); eyes(K, 'eye', face(0, .1335, -.0415, 0, -.12), .0086, .0125);
  K.part('brow', 0, .143, -.036, 'bull'); for (const s of [-1, 1]) K.add('brow', F(xf(box(.020, .0062, .009, .0028), s * .0125, .0215, .0230, 0, 0, s * .38)), 'dark');
  for (const s of [-1, 1]) { const n = s > 0 ? 'hornR' : 'hornL'; K.part(n, s * .028, .138, -.072, 'bull'); K.add(n, hose([[s * .024, .137, -.074], [s * .050, .140, -.074], [s * .069, .149, -.066], [s * .074, .164, -.056]], [.0120, .0110, .0082, .0022], 9, 3), 'ivory'); K.add(n, xf(torus(.0125, .0030, 6, 14), s * .031, .1385, -.074, 0, PI / 2, 0), 'red'); K.part('ear' + n, s * .032, .126, -.074, 'bull'); K.add('ear' + n, xf(ball(.0125, 9, 6), s * .043, .124, -.072, 0, 0, -s * .5, 1.25, .6, .5), 'copper'); }
  K.part('ring', 0, .1015, -.030, 'bull'); K.add('ring', xf(torus(.0125, .0030, 6, 18), 0, .090, -.0275, -.15), 'mustard', { metal: .6 });
}
export function bullAct(p, s, st, dt) {
  const f = st.fi === 1 ? hold(st.fk) : 0, r = s.recoil, dance = st.joy + st.win, snap = spr(st, 'horn', r > .82 ? 1 : 0, 700, 20, dt), mad = spr(st, 'mad', Math.max(r > .1 ? 1 : 0, f * .8), 200, 16, dt), H = st.home.bull, toss = f * Math.sin(st.fk * 26) + dance * Math.sin(s.t * 12);
  p.bull.position.set(H.x, H.y + .006 * dance * Math.abs(Math.sin(s.t * 12)), H.z + .004 * r); p.bull.rotation.set(-.22 * snap + .16 * f + .42 * st.open + st.ly * .5, st.lx * 1.4, toss * .22 - st.lx); for (const s1 of [-1, 1]) { const h = p[s1 > 0 ? 'hornR' : 'hornL']; h.rotation.set(-1.05 * snap + .55 * st.open, 0, s1 * (.12 * mad)); const e = p[s1 > 0 ? 'earhornR' : 'earhornL']; e.rotation.z = -s1 * (.35 * mad + .25 * Math.max(0, Math.sin(s.t * 1.7 + s1)) * ((s.t * .3) % 1 < .3 ? 1 : 0)) - s1 * .5 * st.lowK; }
  p.brow.position.y = st.home.brow.y - .0045 * mad + .005 * st.lowK; p.brow.scale.x = 1 - .12 * mad; const v = spr(st, 'nose', -st.lx * 5, 120, 4, dt, (st.fired ? 7 : 0) + st.ly * 2); p.ring.rotation.set(Math.abs(v) * .25 + .4 * r, 0, v * .5); st.wide = st.lowK > .5 || st.open > .4; blink(p.eye, s, st, .1);
}

// ---------------------------------------------------------------- the jack in the box who deals for Blackjack
export function jack(K) {
  const X = -.048, Z = -.150; K.add('body', xf(box(.052, .034, .052, .006), X, .082, Z), 'ruby'); K.add('body', xf(box(.057, .006, .057, .002), X, .099, Z), 'engrave'); K.part('lid', X, .101, Z - .026); K.add('lid', xf(box(.054, .005, .054, .002), X, .117, Z - .036, 1.25), 'ruby');
  K.part('jack', X, .118, Z); const sp = []; for (let i = 0; i <= 22; i++) { const a = i * .92; sp.push([X + Math.cos(a) * .0115, .088 + i * .00145, Z + Math.sin(a) * .0115]); } K.add('body', hose(sp, .0027, 5, 1, 1), 'steel', { chain: ['body', 'jack'] });
  const F = face(X, .130, Z); K.add('jack', F(xf(lathe([[0, .006], [.024, .003], [.028, 0], [.024, -.003], [0, -.004]], 12, .5), 0, -.0135, 0, PI / 2)), 'white'); K.add('jack', F(xf(ball(.0215, 14, 10), 0, 0, 0, 0, 0, 0, 1, 1.02, .95)), 'ivory'); K.add('jack', F(xf(ball(.0060, 9, 6), 0, -.002, .0215)), 'red', { em: .25 }); for (const s of [-1, 1]) K.add('jack', F(xf(ball(.0042, 8, 5), s * .0125, -.005, .0172, 0, 0, 0, 1, 1, .4)), 'pink');
  K.add('jack', F(hose([[-.0100, -.0070, .0190], [0, -.0125, .0195], [.0100, -.0070, .0190]], .0016, 5, 3, 1)), 'pupil'); K.part('eye', X, .134, Z + .018, 'jack'); eyes(K, 'eye', face(X, .1345, Z + .0165), .0062, .0078);
  K.add('jack', F(xf(ball(.0225, 13, 7), 0, .0075, -.0025, -.18, 0, 0, 1.02, .72, 1)), 'red');
  for (const s of [-1, 1]) { const n = s > 0 ? 'capR' : 'capL'; K.part(n, X + s * .012, .146, Z, 'jack'); K.add(n, hose([[X + s * .006, .141, Z], [X + s * .017, .158, Z], [X + s * .034, .150, Z + .004]], [.0135, .0095, .0040], 8, 3), s > 0 ? 'pupil' : 'red'); K.add(n, xf(ball(.0058, 9, 6), X + s * .037, .148, Z + .005), 'mustard', { em: .2 }); }
}
export function jackAct(p, s, st, dt) {
  const r = s.recoil, dance = st.joy + st.win, f = st.fi === 1 ? hold(st.fk) : 0, duck = s.reload >= 0 && s.reload < .16 ? 1 : f > .5 && st.fk < .5 ? 1 : 0, y = spr(st, 'up', duck ? -1 : 0, duck ? 500 : 230, duck ? 30 : 7.5, dt, st.fired ? -2.6 : 0), tx = spr(st, 'tx', -st.lx * 1.6, 90, 5, dt, st.fired ? st.side * 2.4 : 0), J = p.jack, H = st.home.jack;
  J.position.set(H.x + tx * .035 + Math.sin(s.t * 10) * .008 * dance, Math.max(H.y + y * .034 + .012 * dance * Math.abs(Math.sin(s.t * 10)), H.y - .040), H.z - .008 * r); J.rotation.set(.35 * y - .2 * r, spr(st, 'turn', r > .02 ? PI * .82 : st.lowK > .5 ? .35 * Math.sin(s.t * 9) : 0, 190, 15, dt), -tx * .7 + .05 * Math.sin(s.t * 2.2) + .25 * dance * Math.sin(s.t * 10)); J.scale.setScalar(y < -.75 ? Math.max(.4, 1.9 + y * 1.2) : 1); p.lid.rotation.x = .35 * Math.min(0, y) * -3.2;
  p.capL.rotation.z = .5 * y + tx + .12 * Math.sin(s.t * 3.1); p.capR.rotation.z = -.5 * y + tx - .12 * Math.sin(s.t * 3.1 + 1); st.wide = r > .4 || st.lowK > .5; blink(p.eye, s, st, .8);
}

// ---------------------------------------------------------------- the carousel horse on the Horseshoe
export function nag(K) {
  K.part('neck', 0, .082, -.105); K.part('nag', 0, .138, -.142, 'neck'); K.add('neck', hose([[0, .074, -.098], [0, .106, -.112], [0, .138, -.142]], [.030, .0235, .0185], 11, 3), 'pearl'); K.add('neck', xf(torus(.0265, .0052, 6, 18), 0, .094, -.106, 1.25), 'engrave');
  K.add('nag', hose([[0, .134, -.134], [0, .136, -.158], [0, .122, -.190], [0, .115, -.204]], [.0190, .0205, .0140, .0135], 11, 3), 'pearl'); K.add('nag', xf(torus(.0165, .0032, 6, 16), 0, .1225, -.186, .42), 'red'); K.part('eye', 0, .142, -.160, 'nag'); for (const s of [-1, 1]) { const q = face(s * .0175, .141, -.160, s * PI / 2 + s * .45); K.add('eye', q(xf(ball(.0078, 10, 7), 0, 0, 0, 0, 0, 0, 1, 1.25, .5)), 'white'); K.add('eye', q(xf(new THREE.CircleGeometry(.0046, 10, .8, 5.2), 0, -.001, .0045, 0, 0, 0, 1, 1.25, 1)), 'pupil'); }
  for (const s of [-1, 1]) { const n = s > 0 ? 'earR' : 'earL'; K.part(n, s * .010, .150, -.140, 'nag'); K.add(n, xf(new THREE.ConeGeometry(.0075, .021, 8), s * .011, .158, -.140, -.12, 0, -s * .20, 1, 1, .6), 'pearl'); }
  K.part('mane', 0, .118, -.112, 'neck'); for (let i = 0; i < 5; i++) { const k = i / 4, y = .152 - k * .056, z = -.142 + k * .046; K.add('mane', hose([[0, y, z], [(i & 1 ? 1 : -1) * .008, y + .004, z + .014], [(i & 1 ? 1 : -1) * .017, y - .014, z + .019]], [.0100, .0085, .0022], 7, 2), 'red', { chain: ['neck', 'mane'] }); }
  K.add('nag', hose([[0, .152, -.142], [0, .164, -.156], [0, .150, -.170]], [.0085, .0078, .0020], 7, 2), 'red');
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
  K.add('king', F(xf(ball(.040, 16, 11), 0, 0, 0, 0, 0, 0, .98, 1.02, .56)), 'ivory'); K.add('king', F(xf(ball(.0095, 10, 7), 0, -.006, .026, 0, 0, 0, 1, 1.1, .9)), 'hogpink');
  const S = new THREE.Shape(); S.moveTo(-.046, .018); S.lineTo(-.056, .066); S.lineTo(-.028, .046); S.lineTo(0, .080); S.lineTo(.028, .046); S.lineTo(.056, .066); S.lineTo(.046, .018); S.quadraticCurveTo(0, .032, -.046, .018); K.add('king', F(xf(plate(S, .020, .004, 4), 0, 0, -.006)), 'engrave'); K.add('king', F(xf(ball(.0090, 9, 7), 0, .042, .017)), 'ruby'); for (const s of [-1, 1]) { K.add('king', F(xf(ball(.0066, 8, 6), s * .056, .068, .004)), 'pearl'); K.add('king', F(hose([[0, -.013, .025], [s * .016, -.010, .023], [s * .031, -.018, .012], [s * .036, -.006, .008]], [.0085, .0085, .0060, .0020], 7, 3)), 'mustard'); K.add('king', F(xf(ball(.012, 9, 6), s * .040, -.004, -.002, 0, 0, 0, .7, 1.2, .8)), 'mustard'); }
  K.add('king', F(xf(ball(.0080, 8, 6), 0, .080, .004)), 'pearl');
  for (let i = -2; i < 3; i++) K.add('kjaw', F(hose([[i * .013, -.026, .010 - Math.abs(i) * .003], [i * .0125, -.044, .010], [i * .009, -.064 + Math.abs(i) * .007, .006]], [.0125, .0110, .0030], 7, 2)), i & 1 ? 'brass' : 'mustard'); K.add('king', F(xf(ball(.012, 10, 7), 0, -.022, .0165, 0, 0, 0, 1.3, .8, .5)), 'pupil');
  eyes(K, 'eye', g => xf(g, 0, .030, G, -PI / 2), .0100, .0150, .010, .0190); K.part('brow', 0, .056, G - .020, 'king'); for (const s of [-1, 1]) K.add('brow', F(xf(box(.020, .0060, .008, .0028), s * .0150, .0265, .0215, 0, 0, s * .22)), 'mustard');
}
export function kingAct(p, s, st, dt) {
  const u = 1 - s.recoil, sw = s.recoil > 0, f = st.fi === 1 ? hold(st.fk) : 0, yell = sw && u > .12 && u < (st.last ? .75 : .5) ? (st.last ? 1.5 : .8) : st.joy + st.win > .1 ? .6 + .5 * Math.sin(s.t * 14) : f * (.5 + .5 * Math.sin(st.fk * 30)), j = spr(st, 'jaw', yell, 520, 22, dt); p.kjaw.position.z = st.home.kjaw.z + .015 * Math.max(0, j); p.kjaw.scale.z = 1 + .10 * j; p.eye.position.x = st.home.eye.x + spr(st, 'look', sw ? -st.side * .004 : .0035 * Math.sign(Math.sin(s.t * .7)), 300, 22, dt); p.brow.position.z = st.home.brow.z + (sw ? .004 : -.003 * f - .002 * st.lowK); p.brow.rotation.set(0, 0, 0); p.king.rotation.set(0, .14 * f * Math.sin(st.fk * 20), 0); st.wide = st.last && sw; const t = (s.t * .37) % 1; p.eye.scale.z = t < .035 ? .12 : st.wide ? 1.25 : 1;
}
void TAU;
