// Nine guns and a greatsword. Every builder fills a Kit; parts other than 'body' are bones of the one mesh. Each gun carries a passenger from critters.js.
import * as THREE from 'three';
import { box, hardBox, ball, torus, lathe, profile, plate, decal, decalDisc, xf, hose } from './kit.js';
import { rng } from './skins.js';
import { buildHousing, buildLever } from './reels.js';
import { handLeft, handRight, limb, mirrored } from './hands.js';
import { cobra, cobraAct, pig, pigAct, bull, bullAct, jack, jackAct, nag, nagAct, flamingo, flamingoAct, king, kingAct, spr, ease, hump } from './critters.js';

const PI = Math.PI, TAU = PI * 2;
const cylZ = (r0, r1, z0, z1, seg = 16) => lathe([[0, z0], [r0, z0], [r1, z1], [0, z1]], seg, .5);
const tube = (r, ri, z0, z1, seg = 18, lip = .003) => lathe([[r - lip, z0], [r, z0 - lip], [r, z1 + lip], [r - lip, z1], [ri + lip * .6, z1], [ri, z1 + lip], [ri, z1 + .03]], seg, .6);
const bore = (r, z) => xf(new THREE.CircleGeometry(r, 14), 0, 0, z, 0, PI, 0);
const at = (g, x, y, z) => g.translate(x, y, z);

/** pips on a die centred at c, half size h. faces: {px,nx,py,ny,pz,nz: count} */
const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] };
export function dieGeos(h, faces, pr = .19, big1 = true) {
  const out = [], R = { pz: [0, 0], nz: [0, PI], px: [0, PI / 2], nx: [0, -PI / 2], py: [-PI / 2, 0], ny: [PI / 2, 0] };
  for (const f in faces) for (const [a, b] of PIPS[faces[f]]) {
    const r = h * (faces[f] === 1 && big1 ? pr * 1.7 : pr), g = new THREE.CircleGeometry(r, 9); g.translate(a * h * .52, b * h * .52, h * 1.004); out.push(xf(g, 0, 0, 0, R[f][0], R[f][1], 0));
  }
  return out;
}
function addDie(K, part, c, h, faces, fin, pip, rot = [0, 0, 0], o = {}) {
  K.add(part, xf(box(h * 2, h * 2, h * 2, h * .3, o.s ?? 1), ...c, ...rot), fin, { ao: .22, ...o });
  for (const g of dieGeos(h, faces, o.pr)) K.add(part, xf(g, ...c, ...rot), pip, { ao: 0, em: o.pem });
}
const BN = ['b0', 'b1', 'b2'], DN = ['d0', 'd1', 'd2'], suit = (kind, s) => { const S = new THREE.Shape();
  if (kind === 'spade') { S.moveTo(0, s); S.bezierCurveTo(-.25 * s, .5 * s, -.95 * s, .2 * s, -.8 * s, -.35 * s); S.bezierCurveTo(-.65 * s, -.75 * s, -.2 * s, -.6 * s, -.1 * s, -.35 * s); S.lineTo(-.36 * s, -.95 * s); S.lineTo(.36 * s, -.95 * s); S.lineTo(.1 * s, -.35 * s); S.bezierCurveTo(.2 * s, -.6 * s, .65 * s, -.75 * s, .8 * s, -.35 * s); S.bezierCurveTo(.95 * s, .2 * s, .25 * s, .5 * s, 0, s); }
  else { S.moveTo(0, s); S.lineTo(.72 * s, 0); S.lineTo(0, -s); S.lineTo(-.72 * s, 0); S.closePath(); } return S; };
/** suit badge on the side of the gun */
const sideBadge = (K, part, kind, s, x, y, z, fin) => { for (const q of [-1, 1]) K.add(part, xf(plate(suit(kind, s), .003, .001, 3), q * x, y, z, 0, q * PI / 2, 0), fin); };
const namePlate = (K, id, x, y, z, w) => { K.spot('side', 'body', -x - .003, y + .030, z); for (const q of [-1, 1]) { K.add('body', xf(hardBox(.004, w * .19, w * 1.04), q * x, y, z), 'engrave'); K.add('body', xf(decal('name_' + id, w, w * .16), q * (x + .0024), y, z, 0, q * PI / 2, 0), 'decal'); } };
const grip = (K, hands, o = {}) => {
  K.add('body', profile([[-.030, .010, .01], [.030, .012, .01], [.018, -.050, .02], [.004, -.112, .012], [-.050, -.112, .014], [-.044, -.045, .03]], .040, .009), 'grip');
  K.add('body', xf(box(.047, .012, .066, .005), 0, -.113, .024, .06), 'brass');
  for (const q of [-1, 1]) K.add('body', xf(lathe([[0, .004], [.008, .003], [.0095, 0]], 10), q * .0205, -.03, .008, 0, q * PI / 2, 0), 'brass');
  K.add('body', xf(torus(.027, .0045, 6, 14, PI), 0, -.004, -.055, 0, PI / 2, PI), 'metal'); // trigger guard
  K.add('body', xf(box(.008, .026, .007, .003), 0, -.012, -.048, .3), 'accent');
  if (hands) handRight(K, 'body', 0, -.048, .012, o);
  K.spot('butt', 'body', .026, -.100, .036); K.post = FRONT; // everything ahead of the grip is drawn chunkier so it reads past the reel housing
};

const FS = 1.2; export const FRONT = new THREE.Matrix4().makeTranslation(0, .040, -.06).multiply(new THREE.Matrix4().makeScale(FS, FS, 1.04)).multiply(new THREE.Matrix4().makeTranslation(0, -.040, .06));

// Greatsword swing. u: 0 pressed, 1 back at rest. env: how far out of the rest pose, q: +1 wound up on one side, -1 swung through to the other
export const SWING = { rate: 1.7, hit: .30, tip: 1.30 }, swing = u => ({ env: ease(u / .10) * (1 - ease((u - .64) / .36)), q: 1.12 * ease(u / .15) - 2.12 * ease((u - .15) / .30) - .16 * hump((u - .45) / .24) });
// Four cuts and a finisher. [rise at the middle, rise per q, sideways reach, how the flat of the blade leans]. The fifth comes straight down
const CUTS = [[.16, .20, 1, 0], [.20, -.50, .86, .62], [.13, .72, .84, -.62], [.04, .06, 1.12, .12], [.10, 1.5, .22, 0]];
/** where the greatsword is at swing position q, in viewmodel space: hands in h, along the blade in f, its flat side in up. kind 0..3 are sweeps, 4 is the heavy one */
export function swordAt(q, s, kind, aspect, h, f, up) {
  const t = Math.max(.55, Math.min(1, aspect / 1.5)), C = CUTS[kind] || CUTS[0], a = q * s * (.55 + .77 * t) * C[2], low = .05 * (1 - t) / .45, far = .20 * (1 - t) / .45;
  if (kind === 4) { const e = C[0] + q * (q > 0 ? 1.25 : .75); f.set(Math.sin(a) * .8 + .05 * s, Math.sin(e), -Math.cos(e)).normalize(); h.set(.02 + q * s * .05, -.205 + .13 * q - low, -.46 - .10 * Math.min(0, q) - far); up.set(s * .92, .30, .26); }
  else { f.set(Math.sin(a), C[0] + C[1] * q, -Math.cos(a)).normalize(); h.set(q * s * .17 * t * C[2] + .02, -.235 + .05 * q * (C[1] < 0 ? -1 : 1) - low, -.46 - (kind === 3 ? .05 : 0) - far); up.set(C[3] * s, .80, .60); }
  up.addScaledVector(f, -up.dot(f)).normalize();
}

export const GUNS = {
  // ------------------------------------------------ ACE OF BLADES: a real two-handed sword. Runs along -Z from the grip at the origin, edges to +-X, flats to +-Y. No reels, no trigger
  sword: {
    muzzle: [0, 0, -1.2], kick: 0, plain: true, draw: 'sword',
    build(K, hands) {
      const G = -.150, st = [[G, .064, .013], [G - .09, .056, .013], [G - .16, .064, .013], [G - .84, .050, .010], [G - 1.02, .034, .007], [G - 1.15, .0005, .0005]], P = [], q = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d), rows = (f, s) => { for (let i = 0; i < 5; i++) { const [z0, w0, t0] = st[i], [z1, w1, t1] = st[i + 1]; f(s, z0, w0, t0, z1, w1, t1); } };
      const fin = (o, f, g) => { P.length = 0; for (const s of [-1, 1]) rows(f, s); const B = new THREE.BufferGeometry(); B.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); B.computeVertexNormals(); K.add('body', B, o, g); };
      const face = (x0, y0, x1, y1) => (s, z0, w0, t0, z1, w1, t1) => { for (const m of [-1, 1]) { const a = [m * w0 * x0, s * t0 * y0, z0], b = [m * w0 * x1, s * t0 * y1, z0], c = [m * w1 * x1, s * t1 * y1, z1], d = [m * w1 * x0, s * t1 * y0, z1]; m * s > 0 ? q(a, b, c, d) : q(d, c, b, a); } };
      fin('#e9e4d6', face(0, 1, .62, .82), { ao: .1, gloss: 1, metal: .75 }); fin('#fffaf0', face(.62, .82, 1, 0), { ao: 0, gloss: 1, metal: .5 }); // broad flats, then the bright ground edge
      for (const s of [-1, 1]) { K.add('body', xf(hardBox(.036, .002, .66), 0, s * .0128, G - .42), 'ink'); K.add('body', xf(hardBox(.029, .003, .65), 0, s * .0130, G - .42), 'engrave', { ao: .1 }); for (let i = 0; i < 3; i++) K.add('body', xf(plate(suit(i & 1 ? 'diamond' : 'spade', .019), .003, .001, 4), 0, s * .0140, G - .24 - i * .19, -s * PI / 2, 0, 0), i & 1 ? 'ruby' : 'ink'); K.add('body', xf(plate(suit('spade', .034), .003, .001, 5), 0, s * .0110, G - .82, -s * PI / 2, 0, 0), 'ink'); }
      // crossguard: two sceptre arms that sweep toward the blade and end in a spade
      for (const s of [-1, 1]) { K.add('body', hose([[s * .030, 0, G + .004], [s * .090, 0, G + .012], [s * .150, 0, G + .002], [s * .198, 0, G - .030]], [.0200, .0155, .0165, .0130], 10, 4), 'engrave'); K.add('body', xf(plate(suit('spade', .034), .018, .004, 5), s * .206, .009, G - .052, -PI / 2, 0, -s * .55), 'engrave'); K.add('body', xf(torus(.0175, .0052, 6, 16), s * .118, 0, G + .009, 0, PI / 2, 0), 'ruby'); }
      K.add('body', xf(box(.092, .048, .076, .012), 0, 0, G), 'accent'); king(K, G);
      // wrapped grip and a pommel like a crown jewel
      K.add('body', cylZ(.0215, .0195, .165, G + .02, 14), 'grip'); K.add('body', hose(Array.from({ length: 58 }, (_, i) => [Math.cos(i * .8) * .0212, Math.sin(i * .8) * .0212, -.105 + i * .0046]), .0036, 4, 1, 0), 'mustard'); K.add('body', xf(torus(.022, .006, 6, 16), 0, 0, .162), 'engrave');
      K.add('body', xf(ball(.041, 16, 11), 0, 0, .200), 'engrave'); K.add('body', xf(new THREE.OctahedronGeometry(.027, 1), 0, 0, .232), 'ruby', { metal: .4, em: .12 }); K.spot('butt', 'body', .030, 0, .206); K.spot('barrel', 'body', .068, 0, G - .20); K.spot('side', 'body', .206, .012, G - .03); K.spot('top', 'king', 0, .045, G - .085); K.spot('eject', 'body', 0, 0, G);
      if (hands) { handLeft(K, 'body', 0, 0, .092, { r: .0185, ry: 0, elbow: [-.17, -.10, .46] }); handLeft(mirrored(K), 'body', 0, 0, -.052, { name: 'rh', r: .0185, ry: 0, elbow: [-.22, -.12, .36] }); }
    },
    anim(p, s, st, dt) { kingAct(p, s, st, dt); },
  },
  // ------------------------------------------------ SNAKE EYES: two barrels, each ending in an ivory die showing one pip (the bore)
  snake: {
    muzzle: [0, .07, -.50], kick: 1,
    build(K, hands) {
      const put = buildHousing(K, 'body', { bezel: 'jade', cheek: 'skin', hub: 'engrave', deco: (p) => { for (const x of [-1, 1]) for (const y of [-1, 1]) K.add('body', p(xf(new THREE.CircleGeometry(.0052, 10), x * .0885, y * .034, .0462)), 'red'); } }); buildLever(K, put); grip(K, hands);
      K.add('body', profile([[.03, .010, .01], [.03, .088, .01], [.080, .084, .01], [.092, .096, .006], [.205, .100, .01], [.215, .02, .01], [.12, -.006, .02]], .050, .005, [[[.099, .012], [.099, .108], [.186, .108], [.186, .012]]]), 'skin');
      namePlate(K, 'snake', .0255, .010, -.145, .085);
      K.part('cyl', 0, .060, -.142);
      { const S = new THREE.Shape(); const n = 6; for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, r = .046 - .0085 * Math.pow(Math.max(0, Math.cos(a * n)), 3); i ? S.lineTo(Math.cos(a) * r, Math.sin(a) * r) : S.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
        K.add('cyl', at(plate(S, .074, .003, 1), 0, .060, -.179), 'metal');
        for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU, x = Math.cos(a) * .030, y = .060 + Math.sin(a) * .030; K.add('cyl', at(new THREE.CircleGeometry(.0095, 10), x, y, -.1016), i ? 'brass' : 'red'); K.add('cyl', at(new THREE.CircleGeometry(.004, 8), x, y, -.1012), 'ink'); } }
      for (const s of [-1, 1]) { const x = s * .031;
        K.add('body', at(tube(.0225, .012, -.195, -.40), x, .070, 0), 'metal');
        for (const z of [-.235, -.345]) K.add('body', at(lathe([[.0225, z + .010], [.0265, z + .007], [.0265, z - .007], [.0225, z - .010]], 16), x, .070, 0), 'accent');
        // the die: bore is the single pip
        const c = [x, .070, -.432], h = .0305; addDie(K, 'body', c, h, { py: s < 0 ? 3 : 5, ny: 4, px: 2, nx: 4 }, 'ivory', 'ink', [0, 0, 0], { s: 2, pr: .17 });
        K.add('body', at(lathe([[.010, -.4605], [.0145, -.4635], [.0175, -.4635], [.0185, -.462]], 16), x, .070, 0), 'red');
        K.add('body', at(bore(.0148, -.4637), x, .070, 0), 'ink');
      }
      K.add('body', profile([[.20, .046, .004], [.39, .046, .004], [.375, .018, .012], [.21, .012, .01]], .046, .006), 'skin');
      K.add('body', xf(plate(suit('diamond', .012), .006, .001), 0, .110, -.432), 'red', { em: .4 }); cobra(K); K.spot('barrel', 'body', .054, .062, -.345); K.spot('top', 'hood', 0, .160, -.150); K.spot('eject', 'body', .050, .080, -.142);
      if (hands) handLeft(K, 'body', 0, .030, -.285, { r: .026 });
    },
    fid: [1.5, 2.2, 1.3], draw: 'twirl',
    anim(p, s, st, dt) {
      if (st.fired) st.a += TAU / 6; if (s.reload >= 0) st.a += dt * (s.reload < .8 ? 22 : 6);
      st.b += (st.a - st.b) * Math.min(1, dt * 22); p.cyl.rotation.z = st.b; p.cyl.position.x = st.home.cyl.x - .050 * st.open; p.cyl.position.y = st.home.cyl.y + .012 * st.open;
      cobraAct(p, s, st, dt);
    },
  },

  // ------------------------------------------------ PENNY SLOTS: gumball-glass coin hopper feeding a stubby coin chute
  penny: {
    muzzle: [0, .052, -.44], kick: .6,
    build(K, hands) {
      const put = buildHousing(K, 'body', { bezel: 'hogpink', cheek: 'copper', pointer: 'mustard' }); buildLever(K, put); grip(K, hands);
      K.add('body', profile([[.03, .004, .01], [.03, .092, .012], [.29, .092, .02], [.315, .062, .02], [.305, .018, .02], [.2, .002, .015]], .066, .009), 'skin');
      for (const x of [-.0335, .0335]) for (let i = 0; i < 4; i++) K.add('body', xf(hardBox(.003, .034, .007), x, .058, -.225 - i * .016, .3), 'ink');
      namePlate(K, 'penny', .0335, .028, -.15, .11);
      // chute barrel: ribbed copper with a coin-slot flare
      K.add('body', at(lathe([[.022, -.29], [.026, -.30], [.026, -.312], [.021, -.316], [.026, -.324], [.026, -.334], [.021, -.338], [.026, -.346], [.026, -.356], [.021, -.36], [.023, -.385], [.035, -.425], [.035, -.432], [.028, -.434], [.018, -.41]], 20, .55), 0, .052, 0), 'copper');
      K.add('body', at(bore(.0185, -.411), 0, .052, 0), 'ink'); K.add('body', xf(box(.007, .042, .004, .0015), 0, .052, -.420), 'mustard', { em: .5 });
      // the pig stands on a copper turntable; the tray beside it holds what is left in the magazine
      K.add('body', xf(lathe([[0, .010], [.046, .010], [.050, .005], [.050, -.004], [0, -.006]], 22, .5), 0, .080, -.170, PI / 2), 'copper'); pig(K);
      K.add('body', xf(box(.038, .010, .038, .004), -.052, .070, -.140), 'copper'); for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) K.add('body', xf(new THREE.CylinderGeometry(.0024, .0024, .068, 6), -.052 + x * .0150, .106, -.140 + z * .0150), 'engrave');
      K.part('coins', -.052, .0755, -.140); for (let i = 0; i < 9; i++) K.add('coins', xf(new THREE.CylinderGeometry(.0165, .0165, .0055, 13), -.052 + (i % 3 - 1) * .0012, .0785 + i * .0064, -.140 + (i % 2) * .0012), i % 3 === 2 ? 'brass' : 'copper', { metal: .45, em: .12 });
      K.spot('barrel', 'body', .028, .040, -.335); K.spot('top', 'pig', 0, .150, -.170); K.spot('eject', 'pig', .010, .150, -.166);
      // paper-wrapped penny roll as the foregrip
      K.add('body', xf(new THREE.CylinderGeometry(.0205, .0205, .105, 14), 0, -.048, -.262, .12), 'ivory');
      K.add('body', xf(new THREE.CylinderGeometry(.0212, .0212, .030, 14), 0, -.050, -.262, .12), 'red'); K.add('body', xf(new THREE.CylinderGeometry(.017, .017, .012, 14), 0, -.104, -.269, .12), 'copper');
      K.part('bolt'); K.add('bolt', xf(box(.022, .012, .020, .004), .040, .074, -.115), 'metal'); K.add('bolt', xf(ball(.009, 9, 6), .054, .074, -.115), 'accent');
      if (hands) handLeft(K, 'body', 0, -.018, -.262, { r: .020, ry: .1, elbow: [-.12, -.22, .0] });
    },
    anim(p, s, st, dt) {
      const r = s.recoil; p.bolt.position.z = .045 * r; if (s.reload >= 0) p.bolt.position.z = .05 * st.open;
      st.lvl += ((s.reload >= 0 ? .1 + .9 * s.reload : Math.min(1.08, s.ammo)) - st.lvl) * Math.min(1, dt * 12); p.coins.scale.y = Math.max(.02, st.lvl); p.coins.position.y = st.home.coins.y + .003 * r * Math.abs(Math.sin(s.t * 71)); pigAct(p, s, st, dt);
    },
  },

  // ------------------------------------------------ DOUBLE DOWN: enormous side-by-side, walnut, poker-chip muzzles
  double: {
    muzzle: [0, .066, -.545], kick: 1.25,
    build(K, hands) {
      const put = buildHousing(K, 'body', { bezel: 'walnut', bezelOpt: { gloss: 1 }, hub: 'red' }); buildLever(K, put); grip(K, hands);
      K.add('body', profile([[.03, .002, .01], [.03, .090, .014], [.105, .096, .014], [.135, .096, .006], [.135, .016, .01], [.09, -.008, .015]], .108, .012), 'metal');
      sideBadge(K, 'body', 'diamond', .024, .053, .052, -.10, 'red');
      K.part('brl', 0, .008, -.128);
      for (const s of [-1, 1]) { const x = s * .0375;
        K.add('brl', at(tube(.0355, .024, -.132, -.50, 18), x, .066, 0), 'skin', { cyl: [x, .066, .0355] });
        for (const z of [-.150, -.330]) K.add('brl', at(lathe([[.035, z + .009], [.0395, z + .006], [.0395, z - .006], [.035, z - .009]], 16), x, .066, 0), 'brass');
        // chip-stack muzzle
        for (let i = 0; i < 3; i++) { const z = -.476 - i * .0165, n = 12; for (let j = 0; j < n; j++) K.add('brl', at(lathe([[.035, z], [.0425, z - .001], [.0425, z - .015], [.035, z - .016]], 2, .9, j / n * TAU + i * .3, TAU / n), x, .066, 0), j % 3 === 0 ? 'ivory' : ['red', 'mustard', 'teal'][i]); }
        K.add('brl', at(lathe([[.0425, -.5255], [.036, -.529], [.026, -.529], [.024, -.50]], 16), x, .066, 0), 'steel');
        K.add('brl', at(bore(.0255, -.502), x, .066, 0), 'ink');
        K.add('brl', at(new THREE.CircleGeometry(.033, 16), x, .066, -.1315), 'steel');
      }
      K.add('brl', xf(box(.016, .012, .36, .004), 0, .100, -.315), 'engrave'); K.add('brl', xf(ball(.0085, 10, 7), 0, .112, -.485), 'red', { em: .5 });
      K.add('brl', profile([[.15, .036, .006], [.375, .036, .02], [.36, .000, .02], [.17, -.012, .02]], .094, .016), 'walnut');
      for (const x of [-.0475, .0475]) for (let i = 0; i < 3; i++) K.add('brl', xf(hardBox(.003, .005, .12), x, .010 + i * .0085, -.26), 'dark');
      K.part('shell', 0, 0, 0); for (const s of [-1, 1]) { K.add('shell', at(cylZ(.021, .021, -.120, -.180, 14), s * .0375, .066, 0), 'red'); K.add('shell', at(cylZ(.0245, .0245, -.114, -.1285, 14), s * .0375, .066, 0), 'brass'); K.add('shell', at(new THREE.CircleGeometry(.007, 8), s * .0375, .066, -.1135), 'copper'); }
      bull(K); K.spot('barrel', 'brl', .080, .058, -.330); K.spot('top', 'bull', 0, .152, -.070); K.spot('eject', 'body', .040, .090, -.120);
      if (hands) handLeft(K, 'body', 0, .022, -.265, { on: 'brl', r: .050, sq: .72, elbow: [-.22, -.30, .20] });
    },
    anim(p, s, st, dt) {
      const o = st.open; p.brl.rotation.x = -.62 * o; p.shell.rotation.x = -.62 * o; // break open round the hinge
      const c = Math.cos(-.62 * o), n = Math.sin(-.62 * o), hy = st.home.brl.y, hz = st.home.brl.z; p.shell.position.set(0, hy - (hy * c - hz * n), hz - (hy * n + hz * c));
      const e = s.reload >= 0 && s.reload < .5 ? Math.max(0, (s.reload - .14) / .3) : 0; p.shell.position.z += e * .26; p.shell.position.x += e * e * .16; p.shell.position.y += e * (1 - e) * .30; p.shell.rotation.z = -e * 1.2; p.shell.visible = !(e > .85 || (s.reload > .5 && s.reload < .72));
      bullAct(p, s, st, dt);
    },
  },

  // ------------------------------------------------ BLACKJACK: a dealer's card shoe is the magazine
  black: {
    muzzle: [0, .068, -.68], kick: .7,
    build(K, hands) {
      const put = buildHousing(K, 'body', { bezel: 'felt', bezelOpt: { gloss: .5 }, cheek: 'ink', pointer: 'mustard' }); buildLever(K, put); grip(K, hands);
      K.add('body', profile([[.03, .002, .01], [.03, .094, .012], [.27, .094, .016], [.31, .080, .01], [.31, .030, .012], [.22, .010, .02], [.10, -.002, .01]], .054, .008), 'skin');
      namePlate(K, 'black', .0275, .034, -.245, .105);
      K.add('body', profile([[.300, .086, .006], [.475, .080, .012], [.470, .050, .01], [.300, .034, .012]], .046, .010), 'felt', { gloss: .3 });
      for (let i = 0; i < 4; i++) for (const x of [-.0235, .0235]) K.add('body', xf(plate(suit('diamond', .009), .002, .0008), x, .064, -.335 - i * .034, 0, Math.sign(x) * PI / 2, 0), 'mustard');
      K.add('body', at(tube(.0135, .008, -.46, -.60, 14), 0, .068, 0), 'metal');
      K.add('body', at(lathe([[.014, -.590], [.021, -.597], [.021, -.612], [.016, -.616], [.021, -.620], [.021, -.632], [.016, -.636], [.021, -.640], [.021, -.654], [.015, -.660], [.009, -.655]], 16), 0, .068, 0), 'metal'); K.add('body', at(bore(.0095, -.656), 0, .068, 0), 'ink');
      // spade front sight on a stalk
      K.add('body', xf(box(.010, .018, .016, .003), 0, .084, -.545), 'metal'); K.add('body', xf(plate(suit('spade', .0165), .006, .0015, 4), 0, .108, -.548), 'accent', { em: .25 });
      // the shoe: leans off the right side with its face to the player, a jack in the box on the left
      const sh = (g) => xf(xf(g, 0, 0, 0, -.62, -.30, -.40), .052, .088, -.175);
      K.add('body', sh(box(.082, .108, .046, .007)), 'walnut'); K.add('body', sh(xf(box(.088, .012, .052, .004), 0, -.052, .002)), 'engrave'); K.add('body', sh(xf(box(.088, .010, .052, .004), 0, .053, .002)), 'engrave');
      for (const s of [-1, 1]) K.add('body', sh(xf(box(.009, .108, .014, .003), s * .0375, 0, .026)), 'engrave');
      for (let i = 0; i < 3; i++) K.add('body', sh(xf(hardBox(.064, .092, .0022), 0, 0, .0235 + i * .0028)), i % 2 ? '#e3c79a' : 'ivory');
      K.add('body', sh(xf(decal('king', .064, .092), 0, 0, .0325)), 'decal');
      K.part('card', .052, .088, -.175); K.add('card', sh(xf(decal('ace', .064, .092), .002, .003, .0350)), 'decal'); K.add('card', sh(xf(xf(decal('back', .064, .092), 0, 0, 0, 0, PI), .002, .003, .0346)), 'decal'); jack(K);
      K.spot('barrel', 'body', .022, .056, -.560); K.spot('top', 'jack', -.048, .158, -.150); K.spot('eject', 'body', .070, .110, -.175);
      K.part('bolt'); K.add('bolt', xf(box(.020, .014, .040, .004), -.032, .076, -.140), 'metal'); K.add('bolt', xf(ball(.0095, 9, 6), -.046, .076, -.132), 'accent');
      if (hands) handLeft(K, 'body', 0, .058, -.385, { r: .024, elbow: [-.17, -.27, .02] });
    },
    anim(p, s, st, dt) {
      p.bolt.position.z = .055 * (s.reload >= 0 ? st.open : s.recoil); jackAct(p, s, st, dt);
      if (st.fired) st.c = 0; st.c = Math.min(1, st.c + dt * 7.5); const e = st.c; // the ace is dealt off the shoe, next one slides up
      if (s.reload >= 0) { const q = (s.t * 9) % 1; p.card.position.set(st.home.card.x + .02 * st.open * Math.sin(q * PI), st.home.card.y + .03 * st.open * Math.sin(q * PI), st.home.card.z); p.card.rotation.set(0, 0, 0); p.card.scale.setScalar(1); return; }
      if (e < .55) { const q = e / .55; p.card.position.set(st.home.card.x + q * .16, st.home.card.y + q * .07 - q * q * .05, st.home.card.z + .055 * q); p.card.rotation.set(0, 0, -q * 1.1); p.card.scale.setScalar(1 - q * .4); }
      else { const q = (e - .55) / .45, k = 1 - (1 - q) * (1 - q); p.card.position.set(st.home.card.x, st.home.card.y - .012 * (1 - k), st.home.card.z + .004 * (1 - k)); p.card.rotation.set(0, 0, 0); p.card.scale.setScalar(.6 + .4 * k); }
    },
  },

  // ------------------------------------------------ HIGH ROLLER: twin rails threaded through spinning roulette-wheel coils
  roller: {
    muzzle: [0, .058, -.76], kick: 1.35,
    build(K, hands) {
      const put = buildHousing(K, 'body', { bezel: 'engrave', cheek: 'pearl', pointer: 'red' }); buildLever(K, put); grip(K, hands);
      K.add('body', profile([[.03, .004, .01], [.03, .096, .012], [.13, .100, .014], [.185, .086, .01], [.185, .024, .012], [.10, -.002, .01]], .068, .010), 'skin');
      namePlate(K, 'roller', .0345, .030, -.110, .09);
      for (const s of [-1, 1]) { K.add('body', xf(box(.016, .026, .60, .004), s * .019, .058, -.455), 'metal'); K.add('body', xf(profile([[-.03, -.015, .004], [.03, -.007, .004], [.03, .007, .004], [-.03, .015, .004]], .018, .003), s * .019, .058, -.765), 'accent'); }
      K.add('body', xf(hardBox(.020, .007, .60), 0, .058, -.455), 'glowTeal');
      // static wooden bowls hold each wheel
      const W = [[-.235, .088], [-.385, .064], [-.510, .047]];
      K.part('wheel', 0, .058, 0); for (let i = 0; i < 3; i++) K.part('w' + i, 0, .058, W[i][0]);
      for (const [n, [z, r]] of W.entries()) { const wh = 'w' + n;
        K.add('body', at(lathe([[r * .97, z + .010], [r * 1.05, z + .013], [r * 1.10, z + .008], [r * 1.10, z - .012], [r * 1.02, z - .016], [r * .97, z - .010]], 22, .6), 0, .058, 0), n === 1 ? 'pearl' : 'walnut', { gloss: 1 });
        K.add('body', at(lathe([[r * 1.10, z + .003], [r * 1.125, z + .001], [r * 1.125, z - .006], [r * 1.10, z - .008]], 22, .6), 0, .058, 0), 'engrave');
        K.add(wh, at(decalDisc('wheel', r * .36, r * .985, 22), 0, .058, z + .004), 'decal'); K.add(wh, at(xf(decalDisc('wheel', r * .36, r * .985, 22), 0, 0, 0, 0, PI), 0, .058, z - .006), 'decal');
        K.add(wh, at(lathe([[r * .40, z + .004], [r * .52, z + .013], [r * .40, z + .020], [r * .34, z + .016], [r * .34, z - .014], [r * .44, z - .008]], 13, .6), 0, .058, 0), 'brass');
        for (let i = 0; i < (r > .08 ? 4 : 0); i++) { const a = i * PI / 2 + .4; K.add(wh, at(limb([Math.cos(a) * r * .45, Math.sin(a) * r * .45, z + .016], [Math.cos(a) * r * .66, Math.sin(a) * r * .66, z + .012], r * .035, 5), 0, .058, 0), 'brass'); }
      }
      K.add('body', profile([[.17, .040, .004], [.215, .036, .004], [.205, .006, .01], [.17, .010, .006]], .05, .006), 'grip');
      K.add('body', profile([[.255, .038, .006], [.355, .038, .006], [.350, .006, .01], [.262, .000, .012]], .046, .009), 'grip');
      K.part('ball', 0, .058, 0); K.add('ball', xf(ball(.0085, 10, 7), .088 * .84, .058, -.222), 'ivory', { em: .5, ao: .1 });
      K.part('flap', .066, .122, -.226); K.add('flap', xf(box(.007, .036, .012, .003), .066, .138, -.222, 0, 0, -.72), 'red'); K.add('body', xf(ball(.0085, 10, 7), .078, .130, -.230), 'engrave'); // the clacker the pegs tick against
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; K.add('w0', xf(ball(.0036, 6, 5), Math.cos(a) * .0800, .058 + Math.sin(a) * .0800, -.224), 'pearl'); }
      K.part('pulse', 0, .058, -.30); for (let i = 0; i < 3; i++) K.add('pulse', xf(torus(.030 - i * .003, .0038, 6, 18), 0, .058, -.300 - i * .022), 'glowTeal'); K.spot('barrel', 'body', .030, .050, -.640); K.spot('top', 'flap', .066, .150, -.222); K.spot('eject', 'body', .050, .080, -.180);
      K.add('body', limb([0, .066, -.735], [0, .112, -.735], .0045, 6), 'brass'); K.add('body', xf(torus(.013, .003, 5, 12), 0, .118, -.735), 'brass'); K.add('body', xf(ball(.0085, 9, 6), 0, .118, -.735), 'glowTeal');
      if (hands) handLeft(K, 'body', 0, .024, -.312, { r: .028, ry: .05, elbow: [-.16, -.2, -.02] });
    },
    anim(p, s, st, dt) {
      const want = s.reload >= 0 ? 15 : s.recoil > .05 ? 30 * s.recoil + 2 : s.loaded ? 7 : .9; st.v += (want - st.v) * Math.min(1, dt * (want > st.v ? 14 : 1.6)); st.a += st.v * dt; st.b -= (st.v * 1.6 + .5) * dt;
      const k = spr(st, 'coil', 0, 260, 9, dt, st.fired ? 1.9 : 0), dance = st.joy + st.win, F = st.fi === 1 ? ease(st.fk * 4) * (1 - ease((st.fk - .7) / .3)) : 0; if (st.fi === 1 && st.fk < .1) st.v = 22;
      p.w0.rotation.z = st.a; p.w1.rotation.z = -st.a * 1.35; p.w2.rotation.z = st.a * 1.8; for (let i = 0; i < 3; i++) { const w = p['w' + i]; w.position.z = st.home['w' + i].z + k * (.055 - i * .010) + .010 * dance * Math.sin(s.t * 12 + i * 1.4); w.scale.setScalar(1 + .05 * dance * Math.max(0, Math.sin(s.t * 12 + i * 1.4))); } p.wheel.visible = false; // the coils spring like a slinky
      p.ball.rotation.z = st.b; p.ball.position.y = st.home.ball.y + .004 * Math.abs(Math.sin(st.b * 3)) * Math.min(1, st.v * .1); const tick = Math.abs((st.a * 14 / TAU) % 1); p.flap.rotation.z = Math.min(1, st.v * .22) * .75 * (1 - tick) - .15 * F; p.flap.rotation.y = 0;
      const e = 1 - Math.min(1, s.recoil * 1.02), sh = s.recoil > .02 ? 1 : s.reload >= 0 ? .6 : 0; p.pulse.visible = sh > 0; p.pulse.position.z = st.home.pulse.z - (s.reload >= 0 ? (s.t * 1.7) % 1 : e) * .42; p.pulse.scale.setScalar(1 + .3 * hump(e));
    },
  },

  // ------------------------------------------------ CRAPS: leather dice cup on a launcher, dice queued on the rack
  craps: {
    muzzle: [0, .062, -.50], kick: 1.2,
    build(K, hands) {
      const put = buildHousing(K, 'body', { bezel: 'red', pointer: 'mustard', deco: (p) => { for (const x of [-1, 1]) for (const y of [-1, 1]) K.add('body', p(xf(new THREE.CircleGeometry(.0052, 10), x * .0885, y * .034, .0462)), 'ivory'); } }); buildLever(K, put); grip(K, hands);
      K.add('body', profile([[.03, .004, .01], [.03, .086, .012], [.17, .086, .012], [.21, .080, .01], [.21, .020, .015], [.10, -.002, .01]], .074, .010), 'skin');
      namePlate(K, 'craps', .0375, .040, -.125, .10);
      K.part('cup', 0, .062, -.30);
      const O = (g) => at(g, 0, .062, 0);
      K.add('cup', O(lathe([[.030, -.205], [.046, -.212], [.052, -.222], [.0535, -.245]], 24)), 'grip');
      K.add('cup', O(lathe([[.0535, -.245], [.0735, -.425]], 24)), 'skin', { cyl: [0, .062, .064] });
      K.add('cup', O(lathe([[.0735, -.425], [.0785, -.430], [.0800, -.445], [.0785, -.462], [.0740, -.466], [.0680, -.462], [.046, -.24], [0, -.24]], 24)), 'grip', { ao: .15 });
      for (const [z, r] of [[-.250, .0545], [-.418, .0732]]) K.add('cup', O(lathe([[r, z + .008], [r + .0045, z + .005], [r + .0045, z - .005], [r, z - .008]], 24)), 'brass');
      for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; K.add('cup', xf(hardBox(.010, .0022, .0035), Math.cos(a) * .0803, .062 + Math.sin(a) * .0803, -.446, 0, 0, a + PI / 2), 'mustard'); }
      addDie(K, 'cup', [.022, .046, -.405], .021, { nz: 5, py: 3, px: 6, nx: 4 }, 'red', 'ivory', [.3, .5, .2], { em: .25, pem: .4 }); addDie(K, 'cup', [-.024, .058, -.385], .021, { nz: 6, py: 2, px: 1, nx: 5 }, 'red', 'ivory', [-.4, -.5, .5], { em: .25, pem: .4 });
      // rack: brass gutter with the next three dice
      const rk = (g) => xf(xf(g, 0, 0, 0, .10), 0, .098, -.158);
      K.add('body', rk(xf(hardBox(.050, .006, .150), 0, -.006, 0)), 'brass'); for (const s of [-1, 1]) { K.add('body', rk(xf(hardBox(.005, .022, .150), s * .0245, .004, 0)), 'brass'); }
      const f = [{ pz: 3, py: 6, px: 5, nx: 2 }, { pz: 1, py: 5, px: 4, nx: 3 }, { pz: 2, py: 4, px: 1, nx: 6 }], D0 = new THREE.Vector3();
      for (let i = 0; i < 3; i++) { D0.set(0, .018, .047 - i * .0455).applyEuler(new THREE.Euler(.10, 0, 0)); K.part('d' + i, D0.x, D0.y + .098, D0.z - .158); K.add('d' + i, rk(xf(box(.041, .041, .041, .008, 2), 0, .018, .047 - i * .0455)), 'ruby', { em: .16, ao: .15 }); for (const g of dieGeos(.0205, { ...f[i], ny: 7 - f[i].py, nz: 7 - f[i].pz }, .20)) K.add('d' + i, rk(xf(g, 0, .018, .047 - i * .0455)), 'ivory', { ao: 0, em: .4 }); }
      // fuzzy dice, because of course
      K.add('body', hose([[-.034, .070, -.150], [-.070, .100, -.170], [-.088, .124, -.190]], [.0075, .0065, .0055], 8, 3), 'engrave'); K.add('body', xf(ball(.0095, 10, 7), -.090, .126, -.192), 'engrave');
      for (const [n, l, c, x] of [['fz1', .046, 'teal', -.006], ['fz2', .066, 'hogpink', .010]]) { K.part(n, -.090, .122, -.192); K.add(n, hose([[-.090, .122, -.192], [-.090 + x, .122 - l + .014, -.192 + x]], .0019, 5, 1, 1), 'ivory'); addDie(K, n, [-.090 + x, .122 - l, -.192 + x], .0165, { nz: 6, pz: l > .05 ? 3 : 5, px: 4, nx: 2, py: 1, ny: 6 }, c, 'ivory', [.1, x * 30, .12], { s: 2, pr: .23, pem: .5 }); }
      K.spot('barrel', 'cup', .078, .052, -.390); K.spot('top', 'body', 0, .100, -.215); K.spot('eject', 'body', .040, .120, -.150);
      if (hands) handLeft(K, 'body', 0, .030, -.185, { r: .036, sq: .9 });
    },
    anim(p, s, st, dt) {
      if (st.fired) st.c = 0; st.c = Math.min(1, st.c + dt * 3.2);
      const r = s.recoil; p.cup.position.z = st.home.cup.z + .055 * r; const q = 1 + .10 * Math.sin(r * PI); p.cup.scale.set(q, q, 1 - .12 * r); p.cup.rotation.z = s.reload >= 0 ? Math.sin(s.t * 34) * .16 * st.open : 0; p.cup.rotation.x = s.reload >= 0 ? Math.sin(s.t * 27) * .05 * st.open : 0;
      // the rack: the front die has gone into the cup, the other two roll up a quarter turn each, a fresh one drops in at the back
      const live = s.reload < 0, c = st.c, joy = Math.max(st.joy, Math.min(1, st.win * 2), st.fi === 1 ? hump(st.fk) : 0);
      for (let i = 0; i < 3; i++) { const d = p[DN[i]], H = st.home[DN[i]]; let y = 0, z = 0, a = 0, k = 1;
        if (!live) { const q = s.t * 15 + i * 2; y = .018 * st.open * Math.abs(Math.sin(q)); a = q * st.open; } else if (i) { const e = ease((c - (2 - i) * .08) / .42); z = .0473 * (1 - e); y = .012 * hump(e); a = PI / 2 * (1 - e); } else { const e = ease((c - .12) / .34); y = .075 * (1 - e) + .010 * hump((c - .46) / .25); k = Math.max(.01, e); }
        if (joy > .02) { y += .026 * joy * Math.abs(Math.sin(s.t * 9 - i * .9)); a += joy * Math.sin(s.t * 9 - i * .9) * .7; } d.position.set(H.x, H.y + y, H.z + z); d.rotation.x = a; d.scale.setScalar(k); }
      const w = spr(st, 'fz', -st.lx * 9, 46, 1.7, dt, (st.fired ? 2.6 * st.side : 0)), v = spr(st, 'fy', -st.ly * 6 + st.run * .25, 52, 2.0, dt, st.fired ? -3.2 : 0), tw = .05 * Math.sin(s.t * 1.7) + (st.joy + st.win) * .6 * Math.sin(s.t * 7); p.fz1.rotation.set(v, w * .6, w * .8 + tw); p.fz2.rotation.set(v * .8, -w * .5, w * .62 - tw * .8);
    },
  },
};

// ================================================================ LUCKY'S UNLOCKS: three slot guns opened by rank
Object.assign(GUNS, {
  // ------------------------------------------------ TILT: a slice of pinball table. Plunger at the back, three lit bumpers on top, a ball lane down the middle
  pinball: {
    muzzle: [0, .070, -.50], kick: .9,
    build(K, hands) {
      const put = buildHousing(K, 'body', { bezel: 'teal', cheek: 'steel', pointer: 'red' }); buildLever(K, put); grip(K, hands);
      K.add('body', profile([[.03, .000, .01], [.03, .088, .012], [.40, .066, .012], [.45, .050, .01], [.45, .018, .012], [.12, -.008, .015]], .118, .010), 'skin');
      const top = (g, z, y = 0) => at(g, 0, .098 - (z - .03) * .060 + y, -z), slope = .060;
      K.add('body', xf(hardBox(.100, .004, .36), 0, .083, -.235, slope), 'felt'); for (const s of [-1, 1]) K.add('body', xf(box(.013, .036, .40, .004), s * .056, .084, -.235, slope), 'brass');
      for (const [i, x, z, c] of [[0, -.026, .135, 'red'], [1, .026, .205, 'mustard'], [2, -.022, .285, 'hogpink']]) { const n = 'b' + i, y = .098 - (z - .03) * .060; K.part(n, x, y, -z); const T = g => at(xf(g, 0, 0, 0, -PI / 2), x, y, -z); // three mushrooms with a star on top. They pop when the ball comes by
        K.add('body', T(lathe([[.027, .004], [.029, .001], [.029, -.006], [.024, -.008]], 18)), 'steel'); K.add(n, T(lathe([[0, .038], [.012, .037], [.022, .031], [.0255, .023], [.0225, .017], [.0125, .014], [.0125, -.004], [0, -.004]], 18)), c, { em: .35 }); { const S = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + .314, r = k & 1 ? .0056 : .0125; k ? S.lineTo(Math.cos(a) * r, Math.sin(a) * r) : S.moveTo(Math.cos(a) * r, Math.sin(a) * r); } S.closePath(); K.add(n, T(at(plate(S, .003, .0008, 1), 0, 0, .0365)), 'white', { em: .7 }); } }
      for (const s of [-1, 1]) { const n = s > 0 ? 'flR' : 'flL', y = .098 - .355 * .060 + .006; K.part(n, s * .044, y, -.385); K.add(n, hose([[s * .044, y, -.385], [s * .008, y, -.372]], [.0105, .0062], 9, 3), 'red', { em: .2 }); K.add(n, xf(ball(.0062, 9, 6), s * .044, y + .008, -.385), 'ivory'); }
      K.add('body', xf(box(.128, .036, .010, .005), 0, .100, -.438, .2), 'engrave'); K.add('body', xf(torus(.020, .0045, 6, 16, PI), 0, .112, -.440), 'engrave');
      K.add('body', at(tube(.036, .025, -.43, -.485, 20), 0, .040, 0), 'metal'); K.add('body', at(lathe([[.036, -.445], [.043, -.449], [.043, -.462], [.036, -.466]], 20), 0, .040, 0), 'accent'); K.add('body', at(bore(.026, -.470), 0, .040, 0), 'ink');
      K.part('ball', 0, 0, 0); K.add('ball', top(ball(.0150, 14, 9), .34, .010), 'steel', { em: .35, metal: .9 });
      K.part('plunger', 0, 0, 0); K.add('body', hose([[-.040, .070, -.150], [-.080, .088, -.150], [-.098, .100, -.135]], [.011, .011, .013], 8, 3), 'steel'); K.add('body', xf(torus(.0125, .0050, 6, 16), -.098, .100, -.118), 'engrave'); K.add('plunger', xf(cylZ(.0055, .0055, .085, -.135, 10), -.098, .100, 0), 'steel'); K.add('plunger', xf(ball(.016, 12, 8), -.098, .100, -.062), 'red'); for (let i = 0; i < 4; i++) K.add('plunger', xf(torus(.0098, .0024, 5, 12), -.098, .100, -.112 + i * .012), 'brass'); // the plunger hangs off the left, where you can see it being pulled
      K.spot('barrel', 'body', .064, .050, -.370); K.spot('top', 'b1', .026, .126, -.205); K.spot('eject', 'body', .050, .090, -.200);
      if (hands) handLeft(K, 'body', 0, .012, -.285, { r: .046, sq: .75, elbow: [-.2, -.28, .1] });
    },
    anim(p, s, st, dt) {
      if (st.fired) st.c = 0; st.c = Math.min(1, st.c + dt * 2.6); const e = st.c, r = s.recoil; p.plunger.position.z = s.reload >= 0 ? .055 * st.open : .05 * r * (1 - r) * 3; // pulled back, then let go
      const q = 1 - e, roll = st.fi === 1 ? hump(st.fk) : st.win > .05 ? .5 + .5 * Math.sin(s.t * 5) : 0; p.ball.position.set(Math.sin(e * 15) * .034 * q + Math.sin(s.t * 6) * .026 * roll, .004 * Math.abs(Math.sin(e * 22)) * q, .21 * q + .16 * roll + (s.reload >= 0 ? .10 + .10 * Math.sin(s.t * 9) : 0)); p.ball.rotation.x = s.t * 6;
      for (let i = 0; i < 3; i++) { const n = BN[i], hit = (st.fired && i === 0) || (e > .10 + i * .10 && e - dt * 2.6 <= .10 + i * .10), k = spr(st, n, 0, 700, 13, dt, hit ? 13 : (s.reload >= 0 || st.joy > .05 || st.win > .05) && Math.sin(s.t * 9 - i * 2.1) > .97 ? 5 : 0); p[n].scale.set(1 + .55 * k, 1 - .55 * k, 1 + .55 * k); p[n].position.y = st.home[n].y + .012 * k; }
      const fl = spr(st, 'flip', 0, 460, 14, dt, st.fired ? 19 : 0) + (st.fi === 1 ? .7 * Math.max(0, Math.sin(st.fk * 40)) : 0) + (st.joy + st.win > .05 ? .6 * Math.max(0, Math.sin(s.t * 16)) : 0); p.flL.rotation.y = -fl; p.flR.rotation.y = fl;
    },
  },
  // ------------------------------------------------ HORSESHOE: a forked launcher with the next shoe hanging ready between brass prongs
  shoe: {
    muzzle: [0, .080, -.46], kick: 1.1,
    build(K, hands) {
      const put = buildHousing(K, 'body', { bezel: 'walnut', cheek: 'sky', pointer: 'red' }); buildLever(K, put); grip(K, hands); nag(K);
      K.add('body', profile([[.03, .004, .01], [.03, .080, .012], [.16, .092, .014], [.24, .070, .012], [.33, .064, .01], [.33, .024, .012], [.20, .004, .015]], .066, .010), 'skin');
      sideBadge(K, 'body', 'diamond', .020, .034, .050, -.115, 'red');
      for (const s of [-1, 1]) { K.add('body', limb([s * .020, .046, -.30], [s * .074, .062, -.375], .0125, 8), 'engrave'); K.add('body', limb([s * .074, .062, -.375], [s * .078, .070, -.475], .0115, 8), 'engrave'); K.add('body', xf(ball(.0175, 12, 8), s * .078, .070, -.480), 'accent'); }
      for (const z of [-.19, -.225, -.26]) K.add('body', xf(box(.074, .010, .013, .003), 0, .088 + (z + .19) * .25, z), 'brass');
      K.part('shoe', 0, .092, -.400); { const S = new THREE.Shape(); S.absarc(0, 0, .072, -.95, PI + .95, false); S.absarc(0, 0, .042, PI + .95, -.95, true); S.closePath(); const f = g => xf(g, 0, .092, -.400, -PI / 2 + .10); K.add('shoe', f(xf(plate(S, .014, .004, 8), 0, 0, -.007)), 'steel', { em: .12 }); for (let i = 0; i < 7; i++) { const a = -.55 + i * (PI + 1.1) / 6; K.add('shoe', f(xf(new THREE.CircleGeometry(.0052, 8), Math.cos(a) * .057, Math.sin(a) * .057, .0122)), 'ink'); } for (const s of [-1, 1]) K.add('shoe', f(xf(box(.030, .018, .020, .003), s * .034, -.048, 0)), 'mustard'); }
      K.spot('barrel', 'body', .084, .058, -.420); K.spot('top', 'nag', 0, .162, -.150); K.spot('eject', 'body', .050, .085, -.140);
      if (hands) handLeft(K, 'body', 0, .020, -.245, { r: .033, elbow: [-.18, -.26, .08] });
    },
    anim(p, s, st, dt) {
      if (st.fired) st.c = 0; st.c = Math.min(1, st.c + dt * 1.9); const e = Math.max(0, (st.c - .45) / .55), k = s.reload >= 0 ? 1 : e; p.shoe.visible = k > .02; p.shoe.scale.setScalar(Math.max(.02, k * (1 + .25 * Math.sin(k * PI)))); // gone until the next one drops in
      p.shoe.rotation.y = s.reload >= 0 ? s.t * 11 * st.open : (1 - k) * 5 + Math.sin(s.t * 1.8) * .10; p.shoe.position.y = st.home.shoe.y + .004 * Math.sin(s.t * 2.4); nagAct(p, s, st, dt);
    },
  },
  // ------------------------------------------------ NEON SIGN: a motel arrow bent out of glowing tube, wired to a transformer box
  neon: {
    muzzle: [0, .066, -.60], kick: .35,
    build(K, hands) {
      const put = buildHousing(K, 'body', { bezel: 'ink', cheek: 'royal', pointer: 'mustard', tube: 'glowPink' }); buildLever(K, put); grip(K, hands);
      K.add('body', profile([[.03, .002, .01], [.03, .094, .012], [.24, .094, .016], [.27, .080, .01], [.27, .022, .012], [.12, -.004, .015]], .078, .010), 'skin');
      for (const x of [-.0395, .0395]) for (let i = 0; i < 5; i++) K.add('body', xf(hardBox(.003, .036, .006), x, .052, -.17 - i * .015), 'ink');
      // the sign: a dark arrow plate with bulbs round the edge
      { const S = new THREE.Shape(); S.moveTo(-.034, .26); S.lineTo(.034, .26); S.lineTo(.034, .46); S.lineTo(.072, .46); S.lineTo(0, .60); S.lineTo(-.072, .46); S.lineTo(-.034, .46); S.closePath(); K.add('body', xf(plate(S, .024, .005, 2), 0, .052, 0, -PI / 2), 'ink'); }
      K.part('tube', 0, 0, 0); const T = [[-.022, .27], [-.022, .472], [-.050, .474], [0, .572], [.050, .474], [.022, .472], [.022, .27]].map(([x, z]) => [x, .092, -z]); for (let i = 0; i < T.length - 1; i++) K.add('tube', limb(T[i], T[i + 1], .0062, 8), 'glowPink'); for (const q of T) K.add('tube', xf(ball(.0062, 8, 6), ...q), 'glowPink'); K.add('tube', limb([0, .092, -.285], [0, .092, -.52], .0050, 8), 'glowTeal');
      K.part('bulbs', 0, 0, 0); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) K.add('bulbs', xf(ball(.0070, 8, 6), s * .040, .070, -.285 - i * .032), 'bulb', { em: 1.02 + ((i + (s > 0 ? 3 : 0)) % 6) / 7 });
      K.add('body', at(lathe([[.010, -.575], [.019, -.590], [.022, -.612], [.016, -.616], [.008, -.60]], 16), 0, .066, 0), 'steel');
      for (const s of [-1, 1]) K.add('body', hose([[s * .034, .080, -.13], [s * .050, .094, -.20], [s * .024, .096, -.268]], .0045, 6, 4), 'red'); flamingo(K); K.spot('barrel', 'body', .040, .040, -.450); K.spot('top', 'bird', .020, .160, -.135); K.spot('eject', 'body', .040, .100, -.135);
      if (hands) handLeft(K, 'body', 0, .010, -.215, { r: .040, sq: .85, elbow: [-.18, -.28, .1] });
    },
    anim(p, s, st, dt) { const on = s.recoil > .05; p.tube.position.set(on ? Math.sin(s.t * 91) * .0014 : 0, on ? Math.cos(s.t * 77) * .0014 : 0, 0); p.tube.visible = s.reload < 0 || Math.sin(s.t * 43) > -.2; flamingoAct(p, s, st, dt); }, // flickers while it warms up
  },
});
export { addDie, suit };
