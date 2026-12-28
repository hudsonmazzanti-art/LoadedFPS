// The Sharp's other seven ways to hold a hand of cards: numbers, models, shop drawings. How they behave is in sharp-arms.js.
import * as THREE from 'three';
import { Kit, loungeMaterial, xf, box, ball, torus, lathe, plate, profile, hose, rrShape } from '../weapons/kit.js';
import { handLeft, handRight, limb, mirrored } from '../weapons/hands.js';
import { spr, ease, hump, small } from '../weapons/critters.js';
import { cupHand, flickHand, suitShape, buildShopFan } from './sharp-cards.js';

const PI = Math.PI, clamp = (v, l, h) => Math.max(l, Math.min(h, v));
const base = { pellets: 1, spread: 0, auto: true, falloff: 60, silent: true, cards: 5, fan: .235 };
const SIDE = [[-.078, -.012, .004, .80]]; // the fan moves over when the other hand has something to hold
export const gear = {
  cut:   { ...base, name: 'Paper Cut',     kind: 'Razor fan',      arm: 'cut',   dmg: 62, rpm: 118, mag: 7,  kick: .5,  range: 5,  close: 4.7, price: 1000, edge: true, at: [[.006, .012, .004, 1]],
    desc: 'Swing the whole hand like a blade. Everyone you cut hands you a new card.' },
  monte: { ...base, name: 'Three Card Monte', kind: 'Quick hands', arm: 'monte', dmg: 26, rpm: 250, mag: 3,  kick: .4,  range: 50, speed: 54, price: 1800, cards: 3, tray: true, quick: .5, hand: .46, at: [[0, .010, .010, 1]],
    desc: 'Only three cards, so hands come fast and small. Each one played in a row hits harder.' },
  ace:   { ...base, name: 'Up the Sleeve', kind: 'Pocket pistol',  arm: 'ace',   dmg: 68, rpm: 200, mag: 6,  kick: 1.5, range: 70, speed: 130, price: 3200, high: true, at: SIDE,
    desc: 'Two quick barrels that fire your highest loose card. Every hand you play slips an ace up your sleeve.' },
  rake:  { ...base, name: 'House Rake',    kind: 'Long rake',      arm: 'rake',  dmg: 78, rpm: 82,  mag: 6,  kick: .5,  range: 11, close: 9.6, price: 4200, at: SIDE,
    desc: 'Drags far guests and their chips up to you. Then shoves whoever is close into the rest.' },
  pin:   { ...base, name: 'Calling Card',  kind: 'Card crossbow',  arm: 'pin',   dmg: 31, rpm: 145, mag: 8,  kick: .9,  range: 60, speed: 78, price: 5200, pin: 50, at: SIDE,
    desc: 'Pins cards to people. They all go off when you play your hand. Better hands, bigger bangs.' },
  ring:  { ...base, name: 'Full Circle',   kind: 'Card magnet',    arm: 'ring',  dmg: 33, rpm: 260, mag: 9,  kick: .35, range: 45, price: 7800, load: 6, at: SIDE,
    desc: 'Cards circle you, cut whoever comes close and stop shots. When the ring is full they all fly out.' },
  duo:   { ...base, name: 'Double Dealer', kind: 'Two hands',      arm: 'duo',   dmg: 27, rpm: 270, mag: 6,  kick: .5,  range: 60, falloff: 45, price: 10000, two: true, at: [[-.092, -.010, .004, .74], [.092, -.010, .004, .74]],
    desc: 'Play two hands at once. A finished one waits for the other, and together they hit harder.' },
};

// ------------------------------------------------------------------ models
const cyl = (r0, r1, z0, z1, seg = 14) => lathe([[0, z0], [r0, z0], [r1, z1], [0, z1]], seg, .5);
/** the hand with the fan, where cfg.at says it is */
const fanHand = (K, id, i = 0) => { const [x, y, z, k] = gear[id].at[i], was = K.post; K.post = new THREE.Matrix4().makeTranslation(x, y, z - .004).multiply(new THREE.Matrix4().makeScale(k, k, k)); cupHand(i ? mirrored(K) : K, i ? 'la2' : 'la'); K.post = was; };
const spots = K => { K.spot('barrel', 'body', -.03, -.040, .030); K.spot('top', 'body', 0, .02, .034); K.spot('butt', 'body', -.02, -.07, .02); K.spot('handL', 'body', -.11, -.012, .030); K.spot('ringL', 'body', -.050, .006, -.010); };
const suitOn = (K, part, x, y, z, s, fin, rx = 0, ry = 0, rz = 0, em = .3) => K.add(part, xf(plate(suitShape(s), .003, .0008, 4), x, y, z, rx, ry, rz), fin, { em });
const heart = s => { const S = new THREE.Shape(); S.moveTo(0, -s); S.bezierCurveTo(-1.5 * s, .1 * s, -.95 * s, 1.15 * s, 0, .5 * s); S.bezierCurveTo(.95 * s, 1.15 * s, 1.5 * s, .1 * s, 0, -s); return S; };

const models = {
  // ------------------------------------------------ PAPER CUT: a lacquered fan stick with a brass clip. The live hand is the blade
  cut: {
    muzzle: [.02, .12, -.10],
    build(K, hands) {
      K.part('grip', .006, -.02, .006); const G = (g, f, o) => K.add('grip', g, f, o), up = g => xf(g, 0, 0, 0, -PI / 2); // up: things turned round Z now stand up
      G(xf(up(lathe([[0, -.128], [.012, -.128], [.0205, -.118], [.0205, -.104], [.0150, -.098], [.0180, -.060], [.0165, -.020], [.0200, .016], [.0185, .030], [0, .030]], 14, .9)), .006, 0, .006), 'red');
      for (const y of [-.101, .018]) G(xf(torus(.0185, .0048, 6, 14), .006, y, .006, PI / 2), 'engrave');
      { const S = new THREE.Shape(); S.moveTo(-.020, .008); S.quadraticCurveTo(-.066, .030, -.074, .070); S.quadraticCurveTo(-.052, .062, -.040, .080); S.quadraticCurveTo(-.022, .066, 0, .086); S.quadraticCurveTo(.022, .066, .040, .080); S.quadraticCurveTo(.052, .062, .074, .070); S.quadraticCurveTo(.066, .030, .020, .008); S.closePath(); G(xf(plate(S, .008, .0025, 5), .006, 0, .026), 'engrave'); } // the shell that clips the cards together
      suitOn(K, 'grip', .006, .048, .037, .019, 'red'); for (const s of [-1, 1]) G(xf(ball(.0060, 9, 6), .006 + s * .050, .052, .036), 'pearl');
      K.part('tassel', .006, -.128, .006); K.add('tassel', hose([[.006, -.126, .006], [.010, -.142, .010], [.006, -.156, .012]], .0030, 5, 3), 'mustard'); K.add('tassel', xf(ball(.0095, 9, 6), .006, -.160, .012), 'mustard'); K.add('tassel', xf(up(lathe([[0, -.062], [.0150, -.060], [.0085, -.006], [.0060, 0], [0, 0]], 12, .5)), .006, -.162, .012), 'red');
      if (hands) handRight(K, 'grip', .006, -.034, .006, { rx: -.10, r: .021 }); spots(K); K.spot('handR', 'grip', .046, -.04, .03);
    },
    anim(p, s, st, dt) { const w = spr(st, 'tw', -st.lx * 7, 60, 2.4, dt, st.fired ? 8 * st.side : 0), v = spr(st, 'tv', -st.ly * 5, 60, 2.6, dt); p.tassel.rotation.set(v, 0, w + .08 * Math.sin(s.t * 1.9) + st.win * .5 * Math.sin(s.t * 8)); },
  },
  // ------------------------------------------------ THREE CARD MONTE: a little folding table on one palm
  monte: {
    muzzle: [.05, .10, -.10],
    build(K, hands) {
      const T = g => xf(g, 0, -.010, .010, .30), B = (g, f, o) => K.add('body', T(g), f, o);
      B(xf(box(.268, .016, .112, .005), 0, .004, 0), 'walnut'); B(xf(box(.250, .004, .094, .002), 0, .0135, 0), 'felt'); B(xf(box(.272, .007, .012, .003), 0, .015, .052), 'engrave'); B(xf(box(.272, .007, .012, .003), 0, .015, -.052), 'engrave'); // felt in a walnut frame, brass rails that stop the cards sliding off
      for (const s of [-1, 1]) { B(xf(box(.012, .009, .112, .003), s * .130, .014, 0), 'engrave'); B(xf(ball(.0085, 10, 7), s * .130, .021, .052), 'red'); B(xf(ball(.0085, 10, 7), s * .130, .021, -.052), 'red'); }
      { const S = new THREE.Shape(); S.moveTo(-.132, .006); S.lineTo(.132, .006); S.lineTo(.132, -.018); for (let i = 5; i > -6; i--) { S.quadraticCurveTo(i * .024 - .0 + .012 - .006, -.044, i * .024 - .012, -.020); } S.lineTo(-.132, -.018); S.closePath(); B(xf(plate(S, .004, .0012, 3), 0, 0, .056), 'red'); } // a scalloped cloth in front
      for (let i = -2; i < 3; i++) B(xf(plate(i & 1 ? heart(.0065) : suitShape(.0075), .002, .0006, 3), i * .048, -.012, .061), i & 1 ? 'mustard' : 'ivory', { em: .2 });
      if (hands) { handLeft(K, 'body', -.010, -.022, .006, { r: .020, sq: .55, elbow: [-.115, -.27, .16], ry: .0 }); const was = K.post; K.post = new THREE.Matrix4().makeTranslation(.032, -.030, .02); flickHand(K); K.post = was; } spots(K);
    },
    anim(p, s, st, dt) { if (p.lh) { const k = spr(st, 'lift', 0, 220, 12, dt, st.fired ? -.4 : 0); p.lh.position.y = st.home.lh.y; void k; } },
  },
  // ------------------------------------------------ UP THE SLEEVE: a fat little two storey pistol with letterbox barrels
  ace: {
    muzzle: [.075, .105, -.17], kick: .8,
    build(K, hands) {
      const X = .096; small(K, .92, X, 0, 0, K => { K.part('gun', X, -.02, .02); const G = (g, f, o, part = 'gun') => K.add(part, xf(g, X, .010, 0, 0, .10, 0), f, o);
        G(profile([[-.034, .014, .012], [.020, .016, .010], [.016, -.040, .02], [.010, -.090, .018], [-.044, -.096, .022], [-.050, -.040, .03]], .040, .010), 'ivory'); for (const q of [-1, 1]) G(xf(plate(heart(.0125), .003, .0008, 4), q * .0195, -.040, .018, 0, q * PI / 2), 'red', { em: .3 });
        G(profile([[-.040, .012, .012], [-.032, .064, .014], [.030, .076, .010], [.040, .010, .012]], .046, .009), 'engrave'); G(xf(torus(.021, .0045, 6, 14, PI), 0, .004, -.044, 0, PI / 2, PI), 'engrave'); G(xf(box(.008, .022, .007, .003), 0, -.006, -.036, .3), 'steel');
        K.part('brk', X, .086, -.036, 'gun'); for (let i = 0; i < 2; i++) { const y = .028 + i * .030; G(xf(box(.066, .0265, .150, .008, 2), 0, y, -.112), i ? 'red' : 'engrave', {}, 'brk'); G(xf(box(.0725, .0325, .012, .006), 0, y, -.186), i ? 'engrave' : 'red', {}, 'brk'); G(xf(box(.052, .010, .002, .001), 0, y, -.1925), 'ink', {}, 'brk'); }
        suitOn(K, 'brk', X + .010, .0852, -.104, .024, 'ivory', -PI / 2, .10); G(xf(plate(heart(.0090), .005, .001, 4), 0, .084, -.183), 'ivory', { em: .3 }, 'brk'); G(xf(cyl(.0075, .0075, .028, -.028, 10), 0, .074, -.034, 0, PI / 2), 'steel', {}, 'brk');
        K.part('ham', X, .056, .036, 'gun'); G(xf(plate(suitShape(.016), .010, .002, 4), 0, .082, .040, -.35), 'steel', {}, 'ham'); G(xf(box(.010, .032, .010, .003), 0, .060, .038, -.3), 'steel', {}, 'ham');
        K.spot('load', 'brk', X + .012, .0905, -.100); if (hands) handRight(K, 'gun', X, -.034, .020, { r: .026, rx: -.12 }); });
      if (hands) fanHand(K, 'ace'); spots(K);
    },
    anim(p, s, st, dt) {
      const H = s.g?.hero, b = H?.breakT ?? 9, t = b < .52 ? b / .52 : 1, open = b < .52 ? ease(t / .22) * (1 - ease((t - .70) / .30)) : st.win > .1 || st.fi === 1 ? .5 * Math.max(0, Math.sin(s.t * 6)) * Math.max(st.win, st.fi === 1 ? hump(st.fk) : 0) : 0;
      p.brk.rotation.x = .85 * open; const k = spr(st, 'gun', open * .35, 260, 15, dt, st.fired ? 4.2 : 0); p.gun.rotation.set(k + .30, .06, .10 + .35 * open + .02 * Math.sin(s.t * 1.7)); p.gun.position.set(st.home.gun.x - .010 * open, st.home.gun.y + .012 * open, st.home.gun.z + .030 * Math.max(0, k)); p.ham.rotation.x = spr(st, 'ham', .55, 340, 16, dt, st.fired ? -30 : 0);
    },
  },
  // ------------------------------------------------ HOUSE RAKE: the croupier's own, walnut and brass
  rake: {
    muzzle: [.055, .06, -.55],
    build(K, hands) {
      K.part('tool', .132, -.012, .060); K.part('rod', .136, -.016, .080, 'tool'); const A = [.146, -.030, .200], B = [.040, .040, -.660], W = (g, f, o) => K.add('rod', g, f, o);
      W(limb(A, B, .0105, 9), 'walnut'); W(xf(ball(.0165, 10, 7), ...A), 'engrave'); for (const t of [.42, .47, .93]) W(limb(A.map((v, i) => v + (B[i] - v) * t), A.map((v, i) => v + (B[i] - v) * (t + .022)), .0145, 9), 'engrave');
      { const S = new THREE.Shape(); S.moveTo(-.170, -.036); S.quadraticCurveTo(-.182, .010, -.160, .026); S.quadraticCurveTo(-.080, .018, -.040, .040); S.quadraticCurveTo(0, .062, .040, .040); S.quadraticCurveTo(.080, .018, .160, .026); S.quadraticCurveTo(.182, .010, .170, -.036); S.quadraticCurveTo(0, -.060, -.170, -.036); S.closePath(); const f = g => xf(g, B[0], B[1], B[2], -.16, .10, .02); W(f(xf(plate(S, .014, .004, 6), 0, 0, -.007)), 'engrave'); W(f(xf(plate(suitShape(.020), .003, .0008, 4), 0, .004, .011)), 'red', { em: .3 }); for (const s of [-1, 1]) for (let i = 1; i < 3; i++) W(f(xf(new THREE.CircleGeometry(.0080, 10), s * (.022 + i * .050), -.012, .0125)), 'red'); }
      if (hands) { handLeft(mirrored(K), 'tool', -.134, -.020, .082, { name: 'rh', r: .012, ry: -.12, elbow: [-.215, -.27, .24] }); fanHand(K, 'rake'); } spots(K);
    },
    anim(p, s, st, dt) { // out of sight while the real thing is out on the floor
      const H = s.g?.hero, q = H?.rakeU ?? 1, e = q < 1 ? ease(q / .16) * (1 - ease((q - .72) / .28)) : 0, A = clamp((s.camera?.aspect ?? s.g?.camera.aspect ?? .5) - .5, 0, .9) / .9, wob = spr(st, 'wob', 0, 150, 9, dt, st.fired ? 2 : 0); p.rod.scale.setScalar(q > .06 && q < .86 ? .0001 : 1); p.tool.position.set(st.home.tool.x + .055 * A + .010 * e, st.home.tool.y - .015 * e + .006 * Math.sin(s.t * 1.8) * (1 - e), st.home.tool.z - .07 * e + .06 * (H?.rakeShove ? hump(q) : -hump(q) * .4)); p.tool.rotation.set(.10 * e - .10 * wob + .25 * st.win * Math.abs(Math.sin(s.t * 6)), .05 * wob - .20 * A, .03 * Math.sin(s.t * 1.3) + (st.fi === 1 ? .35 * hump(st.fk) * Math.sin(st.fk * 18) : 0));
    },
  },
  // ------------------------------------------------ CALLING CARD: a brass bow on a walnut stock. The next card lies on the string
  pin: {
    muzzle: [.070, .09, -.36], kick: .7,
    build(K, hands) {
      const X = .092; small(K, .92, X, 0, 0, K => { K.part('gun', X, -.02, .02); const G = (g, f, o, part = 'gun') => K.add(part, xf(g, X, 0, 0, 0, .12, 0), f, o), V = (x, y, z) => { const c = Math.cos(.12), n = Math.sin(.12); return [X + x * c + z * n, y, z * c - x * n]; };
        G(profile([[-.034, .040, .012], [.020, .044, .010], [.018, -.045, .02], [.006, -.098, .018], [-.046, -.100, .022], [-.050, -.042, .03]], .040, .010), 'walnut'); G(profile([[-.060, .040, .010], [-.050, .074, .010], [.230, .072, .010], [.265, .062, .010], [.258, .044, .010], [.06, .030, .02], [-.03, .020, .014]], .036, .008), 'walnut'); G(xf(box(.014, .006, .300, .002), 0, .0765, -.090), 'engrave'); G(xf(torus(.021, .0045, 6, 14, PI), 0, .002, -.042, 0, PI / 2, PI), 'engrave'); 
        G(xf(box(.060, .036, .034, .008, 2), 0, .058, -.236), 'engrave'); G(xf(plate(heart(.0125), .004, .001, 4), 0, .092, -.236), 'red', { em: .3 });
        for (const s of [-1, 1]) { const n = s > 0 ? 'bR' : 'bL', q = V(s * .026, .060, -.236); K.part(n, ...q, 'gun'); G(hose([[s * .018, .060, -.238], [s * .060, .064, -.262], [s * .104, .064, -.236], [s * .140, .062, -.186]], [.0190, .0165, .0130, .0085], 8, 5), 'red', {}, n); G(xf(ball(.0115, 9, 6), s * .141, .062, -.184), 'engrave', {}, n); }
        K.part('nock', ...V(0, .083, -.186), 'gun'); for (const s of [-1, 1]) G(hose([[s * .140, .064, -.186], [s * .070, .074, -.186], [0, .083, -.186]], .0026, 5, 2, 1), 'ivory', { chain: [s > 0 ? 'bR' : 'bL', 'nock'] }, 'gun');
        K.spot('load', 'nock', ...V(0, .087, -.232)); if (hands) handRight(K, 'gun', X, -.034, .020, { r: .026, rx: -.12 }); });
      if (hands) fanHand(K, 'pin'); spots(K);
    },
    anim(p, s, st, dt) { // drawn all the way back, let go, twang, drawn again
      if (st.fired) st.c = 0; st.c = Math.min(1, st.c + dt * 3.4); const back = ease((st.c - .30) / .62), tw = spr(st, 'str', 0, 900, 10, dt, st.fired ? -1.6 : 0) * (1 - back); st.pull = back;
      p.nock.position.z = st.home.nock.z + .105 * back + tw; p.bR.rotation.y = -.20 * back; p.bL.rotation.y = .20 * back; const k = spr(st, 'gun', 0, 240, 15, dt, st.fired ? 2.4 : 0); p.gun.rotation.set(k + .44, .04, .05 + .02 * Math.sin(s.t * 1.6) + (st.fi === 1 ? .5 * hump(st.fk) : 0) + .15 * st.win * Math.sin(s.t * 7)); p.gun.position.set(st.home.gun.x, st.home.gun.y - .012, st.home.gun.z + .03 * Math.max(0, k));
    },
  },
  // ------------------------------------------------ FULL CIRCLE: a big horseshoe magnet. Iron in the ink, one supposes
  ring: {
    muzzle: [.105, .15, -.10],
    build(K, hands) {
      const X = .100; K.part('mag', X, -.03, .02); const T = g => xf(xf(g, 0, 0, 0, 0, 0, 0, .84, .84, .84), X, .088, -.026, -.42, .16, -.10), G = (g, f, o, part = 'mag') => K.add(part, T(g), f, o);
      { const S = new THREE.Shape(), R = .066, r = .031, h = .058; S.moveTo(R, h); S.lineTo(R, 0); S.absarc(0, 0, R, 0, -PI, true); S.lineTo(-R, h); S.lineTo(-r, h); S.lineTo(-r, 0); S.absarc(0, 0, r, -PI, 0, false); S.lineTo(r, h); S.closePath(); G(xf(plate(S, .034, .005, 8), 0, 0, -.017), 'red'); }
      for (const s of [-1, 1]) { G(xf(box(.0385, .038, .038, .004), s * .0485, .076, 0), 'ivory'); G(xf(box(.0420, .008, .0415, .003), s * .0485, .055, 0), 'engrave'); G(xf(plate(s < 0 ? heart(.0085) : suitShape(.0095), .002, .0006, 4), s * .0485, .076, .0195), s < 0 ? 'red' : 'ink'); }
      G(xf(plate(suitShape(.013), .003, .0008, 4), 0, -.049, .0175), 'ivory', { em: .3 }); G(xf(lathe([[0, .046], [.024, .044], [.027, .030], [.021, .012], [0, .012]], 14, .6), 0, -.046, 0, PI / 2), 'engrave'); // a brass foot between magnet and handle
      K.add('mag', xf(xf(lathe([[0, .040], [.016, .040], [.0195, .032], [.0170, .010], [.0200, -.034], [0, -.034]], 14, .9), 0, 0, 0, -PI / 2), X, .018, .008, -.22), 'walnut'); K.add('mag', xf(torus(.0195, .0050, 6, 14), X, -.052, .022, PI / 2 - .22), 'engrave');
      K.part('zap', X, .150, -.055, 'mag'); { const S = new THREE.Shape(), z = [[-.030, .076], [-.016, .092], [-.008, .070], [.006, .094], [.014, .072], [.030, .080]], w = .0042; z.forEach(([x, y], i) => i ? S.lineTo(x, y + w) : S.moveTo(x, y + w)); [...z].reverse().forEach(([x, y]) => S.lineTo(x, y - w)); S.closePath(); G(plate(S, .003, 0, 1), 'glowTeal', {}, 'zap'); }
      K.spot('load', 'mag', X + .010, .150, -.055); if (hands) { handRight(K, 'mag', X, -.026, .014, { r: .023, rx: -.16 }); fanHand(K, 'ring'); } spots(K);
    },
    anim(p, s, st, dt) {
      const on = s.recoil > .08 || st.win > .1 || (st.fi === 1 && st.fk < .8), H = s.g?.hero, n = H?.ring?.length || 0, k = spr(st, 'mag', 0, 300, 9, dt, st.fired ? 2.2 : 0); p.zap.visible = on || (n > 0 && Math.sin(s.t * 23) > .55); p.zap.scale.set(1, .8 + .6 * Math.abs(Math.sin(s.t * 47)), 1);
      p.mag.rotation.set(-.25 * k, .10 * Math.sin(s.t * 1.4), .10 * k * st.side + (on ? Math.sin(s.t * 60) * .008 : 0) + .02 * Math.sin(s.t * 1.7) + .2 * st.win * Math.sin(s.t * 7)); p.mag.position.y = st.home.mag.y + .003 * Math.sin(s.t * 1.7) + .02 * Math.max(0, k);
    },
  },
  // ------------------------------------------------ DOUBLE DEALER: a fan in each fist, each with its own band
  duo: {
    muzzle: [0, .10, -.10],
    build(K, hands) {
      if (!hands) { for (const s of [-1, 1]) { const was = K.post; K.post = new THREE.Matrix4().makeTranslation(0, s < 0 ? -.03 : .02, s * .085); buildShopFan(K, 5, .235, s < 0 ? 'ivory' : 'pink'); K.post = was; } return; }
      for (const i of [0, 1]) { fanHand(K, 'duo', i); const s = i ? 1 : -1, C = [s * .092, -.030, .022], f = i ? 'red' : 'teal'; K.add('body', xf(box(.060, .046, .030, .006, 2), ...C), f); K.add('body', xf(box(.062, .009, .032, .003), C[0], C[1] - .012, C[2]), 'engrave'); K.add('body', xf(plate(i ? heart(.0125) : suitShape(.0140), .003, .001, 4), C[0], C[1] + .008, C[2] + .0155), 'ivory', { em: .3 }); }
      spots(K); K.spot('handR', 'body', .125, -.012, .030);
    },
    anim() {},
  },
};
/** the shop looks at things from the side: turn these to face it, with their cards */
for (const id of ['cut', 'monte', 'ring']) { const b = models[id].build; models[id].build = (K, hands) => { if (hands) return b(K, true); const was = K.post; K.post = new THREE.Matrix4().makeRotationY(PI / 2); b(K, false); if (id !== 'ring') { K.post = new THREE.Matrix4().makeTranslation(0, id === 'cut' ? .03 : -.05, 0); buildShopFan(K, id === 'cut' ? 5 : 3, .235, 'ivory'); } K.post = was; }; }
export const gearModels = pose => Object.fromEntries(Object.entries(models).map(([id, m]) => [id, { kick: .12, plain: true, pose: gear[id].at === SIDE ? (asp, o, p) => { pose(asp, o, p); o.position.x -= .085 * p; } : pose, ...m }]));

// ------------------------------------------------------------------ out in the room
let rakeM = null;
/** the head of the rake at full size, and a pole one metre long */
export function bigRake() {
  if (rakeM) return rakeM; const K = new Kit('house'), P = new Kit('house'), S = new THREE.Shape(); S.moveTo(-1.35, 0); S.quadraticCurveTo(-1.46, .26, -1.28, .36); S.quadraticCurveTo(-.7, .28, -.34, .42); S.quadraticCurveTo(0, .62, .34, .42); S.quadraticCurveTo(.7, .28, 1.28, .36); S.quadraticCurveTo(1.46, .26, 1.35, 0); S.closePath();
  K.add('body', xf(plate(S, .07, .02, 7), 0, 0, -.035), 'engrave'); K.add('body', xf(plate(suitShape(.15), .02, .004, 5), 0, .24, .045), 'red', { em: .3 }); for (const s of [-1, 1]) for (let i = 1; i < 4; i++) K.add('body', xf(new THREE.CircleGeometry(.062, 14), s * (.12 + i * .30), .18, .058), 'red');
  P.add('body', xf(cyl(.045, .045, .5, -.5, 10), 0, 0, 0), 'walnut'); const m = loungeMaterial('house', { fog: true }), G = new THREE.Group(), head = K.flat(m), pole = P.flat(m); head.frustumCulled = pole.frustumCulled = false; G.add(head, pole); return rakeM = { G, head, pole };
}
let swishM = null;
/** the arc a paper blade leaves behind, in camera space */
export function swish() {
  if (swishM) return swishM; const N = 22, P = [], I = [], C = []; for (let i = 0; i <= N; i++) { const a = -1.15 + 2.3 * i / N, w = .34 * Math.sin(i / N * PI) ** .8; for (const [r, c] of [[1.0, [1, .97, .88]], [1 - w * .30, [1, .97, .88]], [1 - w * .30, [.85, .20, .12]], [1 - w * .52, [.85, .20, .12]], [1 - w * .52, [1, .94, .80]], [1 - w, [1, .94, .80]]]) { P.push(Math.sin(a) * r, 0, -Math.cos(a) * r); C.push(...c); } if (i < N) for (const q of [0, 2, 4]) { const k = i * 6 + q; I.push(k, k + 1, k + 6, k + 1, k + 7, k + 6); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; m.renderOrder = 4; m.visible = false; m.N = N; return swishM = m;
}

// ------------------------------------------------------------------ shop drawings, 200 x 100
const R = '#d8321f', M = '#e0a03a', C = '#fff6e0', W = '#8a441f', K = '#211510', T = '#0fa3a0', SP = 'M0-12c-9 8-13 14-7 18 3 1 5-1 6-3 1 2 3 4 6 3 8-3 4-11-5-18z', HT = 'M0 9C-15-2-9-13-3-10-1-9 0-7 0-6 0-7 1-9 3-10 9-13 15-2 0 9z';
const cd = (x, y, r, w = 26, s = 0, bg = C) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="${-w / 2}" y="${-w * .7}" width="${w}" height="${w * 1.4}" rx="${w * .14}" fill="${bg}"/><path d="${s ? HT : SP}" transform="scale(${w / 34})" fill="${s ? R : K}" stroke="none"/></g>`, fan = (x, y, k = 1, n = 5, bg = C) => `<g transform="translate(${x} ${y}) scale(${k})">${Array.from({ length: n }, (_, i) => `<g transform="rotate(${(i - (n - 1) / 2) * 18})">${cd(0, -44, 0, 30, i & 1, bg)}</g>`).join('')}</g>`;
export const gearArt = {
  cut: () => `<path d="M26 58Q70-6 150 10 104 6 62 54z" fill="${R}"/><path d="M36 60Q76 8 150 10 108 18 70 58z" fill="${C}"/><g transform="translate(128 78) rotate(24)">${fan(0, 0, .92)}<path d="M-8-6h16l-3 36H-5z" fill="${R}"/><path d="M-26-22Q-8-6 0-26 8-6 26-22 20 2 0 2T-26-22z" fill="${M}"/><circle cx="0" cy="-8" r="4.500" fill="${R}"/></g>`,
  monte: () => `${cd(56, 38, -8, 36)}${cd(100, 32, 0, 36, 1)}${cd(144, 38, 8, 36)}<path d="M22 62h156l10 12H12z" fill="#0c6b52"/><path d="M12 74h176v8q-11 12-22 0-11 12-22 0-11 12-22 0-11 12-22 0-11 12-22 0-11 12-22 0-11 12-22 0-11 12-22 0z" fill="${R}"/><path d="M10 70h180v7H10z" fill="${M}"/><path d="M58 14Q78 0 96 8M142 14Q124 0 106 8" fill="none" stroke-width="4"/>`,
  ace: () => `<path d="M58 50Q38 60 34 94h34q0-22 16-36z" fill="${C}"/><path d="M54 72l0 0" /><path d="${HT}" transform="translate(54 76) scale(.9)" fill="${R}" stroke="none"/><path d="M46 24q16-12 40-6v42H56q-14-14-10-36z" fill="${M}"/><path d="M82 60q2 18 20 14l2-14" fill="none" stroke="${M}" stroke-width="6"/><rect x="80" y="14" width="86" height="22" rx="6" fill="${R}"/><rect x="80" y="38" width="86" height="22" rx="6" fill="${M}"/><rect x="160" y="10" width="12" height="28" rx="4" fill="${M}"/><rect x="160" y="36" width="12" height="28" rx="4" fill="${R}"/><path d="M44 24l-14-12q12-6 20 6z" fill="#e9e4d6"/><path d="${SP}" transform="translate(118 27) scale(.75)" fill="${C}" stroke="none"/><path d="M172 18h16v14h-16z" fill="${C}"/><path d="M178 48h14M180 56h10M180 40h10" stroke-width="3.500"/>`,
  rake: () => `<path d="M8 92L148 34" stroke-width="13" fill="none"/><path d="M8 92L148 34" stroke="${W}" stroke-width="8" fill="none"/><path d="M62 69l12-5M74 64l0 0" stroke="${M}" stroke-width="12"/><g transform="translate(152 33) rotate(66) scale(.98 .74)"><path d="M-46 14q-6-18 4-22 26 4 34-8 8-6 16 0 8 12 34 8 10 4 4 22-46 10-92 0z" fill="${M}"/><path d="${SP}" transform="translate(0 2) scale(.8)" fill="${R}" stroke="none"/><circle cx="-24" cy="6" r="4" fill="${R}"/><circle cx="24" cy="6" r="4" fill="${R}"/></g><g fill="${R}"><ellipse cx="96" cy="88" rx="14" ry="6"/><ellipse cx="98" cy="81" rx="14" ry="6" fill="${C}"/><ellipse cx="122" cy="84" rx="12" ry="5" fill="${T}"/></g>`,
  pin: () => `<path d="M10 40h42l98 0 10 8-10 9H74q-12 6-14 36H34q0-26 8-36H10z" fill="${W}"/><path d="M70 60q2 16 18 12l2-14" fill="none" stroke="${M}" stroke-width="5"/><path d="M146 50Q142 20 108 2M146 50q-4 30-38 46" fill="none" stroke-width="15" stroke-linecap="round"/><path d="M146 50Q142 20 108 2M146 50q-4 30-38 46" fill="none" stroke="${R}" stroke-width="9" stroke-linecap="round"/><path d="M108 3L62 38l46 57" fill="none" stroke="${C}" stroke-width="3"/><rect x="136" y="36" width="22" height="24" rx="5" fill="${M}"/><path d="M62 30h50v13H62z" fill="${C}"/><path d="${HT}" transform="translate(88 37) scale(.5)" fill="${R}" stroke="none"/><path d="M166 40h22v18h-22z" fill="${C}"/><path d="${SP}" transform="translate(177 49) scale(.55)" fill="${K}" stroke="none"/>`,
  ring: () => `<ellipse cx="100" cy="54" rx="88" ry="32" fill="none" stroke="${T}" stroke-width="4" stroke-dasharray="10 9"/><g transform="translate(100 46)"><path d="M-38-38h24v34a14 14 0 0028 0v-34h24v34a38 38 0 01-76 0z" fill="${R}"/><path d="M-38-38h24v14h-24zM14-38h24v14H14z" fill="${C}"/><path d="M-8 32h16l3 18h-22z" fill="${W}"/><path d="${SP}" transform="translate(0 22) scale(.7)" fill="${C}" stroke="none"/></g>${cd(20, 62, -24, 24)}${cd(52, 80, -10, 24, 1)}${cd(148, 80, 10, 24)}${cd(180, 60, 24, 24, 1)}<path d="M-8-30l6 8 4-9 6 9" transform="translate(99 26)" fill="none" stroke="${T}" stroke-width="4"/>`,
  duo: () => `${fan(56, 98, .98)}${fan(144, 98, .98, 5, '#ffc2d3')}<rect x="38" y="72" width="36" height="24" rx="4" fill="${T}"/><rect x="126" y="72" width="36" height="24" rx="4" fill="${R}"/><path d="${SP}" transform="translate(56 85) scale(.7)" fill="${C}" stroke="none"/><path d="${HT}" transform="translate(144 85) scale(.8)" fill="${C}" stroke="none"/>`,
};
void clamp;
