// What makes the three old arenas live: set pieces that move, things worth shooting, more to see behind the walls. No colliders in here, so their floor plans stay as they were.
// Each returns anim(dt, t, m) to run next to the room's own.
import * as THREE from 'three';
import { PAL } from '../config.js';
import { mix, mul, rng, three } from './kit.js';
import * as P from './props.js';
const { BR, BRD, WD, WDD, CR, GOLD } = P, TAU = Math.PI * 2, HP = Math.PI / 2;
const rig = (K, n, x, y, z, f, ry = 0) => { K.batch(n, { rig: true, origin: [x, y, z], ry }); K.use(n, f); };
const plate = (K, x, y, z, r, d, c, o = {}) => K.add(three(new THREE.CylinderGeometry(r, r, d, o.seg || 28)), x, y, z, c, { rx: HP, ...o });
const star = (K, r, q, d, c, n = 5) => { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI + HP, R = i & 1 ? q : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); } s.closePath(); K.extrude(s, d, 0, 0, -d / 2, c, { bevel: .03, glow: .45, gloss: .3 }); };
const arch = r => { const s = new THREE.Shape(); s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, 2.1); s.absarc(0, 2.1, r, 0, Math.PI); s.closePath(); return s; };

// a tall window onto the strip at night: sky, moon, three depths of houses, a light sweeping behind the nearest ones. Wall-local, sill at y0
export function nightWindow(K, name, y0, seed) {
  const r = rng(seed), G = { glow: .9 };
  K.extrude(arch(1.86), .22, 0, y0 - .06, .02, [mul(PAL.mustard, .6), PAL.mustard], { curve: 12, gloss: .3 }); K.extrude(arch(1.6), .05, 0, y0, .24, PAL.red, { curve: 12 }); K.extrude(arch(1.46), .03, 0, y0, .3, (x, y) => mix('#c23a5a', '#141c4a', Math.min(1, (y - y0) / 2.6)), { curve: 12, ...G });
  plate(K, .5 - (seed % 3) * .5, y0 + 2.55, .345, .36, .02, '#ffe6a8', { glow: 1 }); for (let i = 0; i < 9; i++) { const a = r() * Math.PI, q = .5 + r() * .8; K.box(Math.cos(a) * q, y0 + 2.1 + Math.sin(a) * q, .345, .035, .035, .01, '#fff0c8', { glow: 1, b: .004 }); }
  const row = (z, c, lo, hi, n, lit) => { const w = 2.84 / n; for (let i = 0; i < n; i++) { const x = -1.42 + (i + .5) * w, h = lo + r() * (hi - lo); K.box(x, y0, z, w * (.8 + r() * .2), h, .02, c, { b: .004, glow: .8 }); if (r() < .3) K.box(x, y0 + h, z, .03, .28, .015, c, { b: .004, glow: .8 }); if (lit) for (let y = .16; y < h - .12; y += .2) for (const s of [-1, 0, 1]) if (r() < .42) K.box(x + s * w * .24, y0 + y, z + .014, w * .13, .09, .01, r() < .8 ? '#ffc860' : '#7fe8dc', { b: .003, glow: 1 }); } };
  row(.35, '#3a2a68', .9, 2.3, 8, 0); row(.41, '#241a50', .5, 1.7, 7, 1); row(.47, '#120c2c', .25, 1.0, 5, 1);
  const c = r() < .5 ? '#ff7fa5' : '#7fe8dc'; K.box(-.7 + r() * 1.2, y0 + .5, .49, .16, .9, .03, c, { glow: 1, b: .01 }); for (const s of [-1, 1]) K.box(s * .5, y0, .5, .07, 3.4, .06, BR, { b: .015, gloss: .7 }); K.box(0, y0 + 1.7, .5, 3.0, .07, .06, BR, { b: .015, gloss: .7 }); K.box(0, y0 - .2, .32, 3.9, .18, .62, BR, { b: .05, gloss: .7 });
}
const beam = (K, L, w, c) => K.add({ pos: [-.03, 0, 0, .03, 0, 0, w, L, 0, -w, L, 0], nor: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], idx: [0, 1, 2, 0, 2, 3] }, 0, 0, 0, c, { glow: .8 });

export function lounge(K) {
  // the sky goes round the chandelier: stars, moons and suits, each worth a shot
  const N = 10, R = 6.35, C = [PAL.mustard, '#ff9a5a', PAL.cream, PAL.pink, '#5ad0c0'];
  for (let i = 0; i < N; i++) K.target('duck', 'orb' + i, 0, 7, 0, .42, () => { K.cyl(0, .3, 0, .014, 1.2, BR, { seg: 4 }); const c = C[i % 5]; if (i % 2) star(K, .46, .2, .1, c, i % 4 === 1 ? 5 : 8); else { const s = new THREE.Shape(); s.absarc(0, 0, .42, .6, TAU - .6); s.absarc(.2, 0, .27, TAU - .9, .9, true); s.closePath(); K.extrude(s, .1, 0, 0, -.05, c, { bevel: .03, curve: 14, glow: .45, gloss: .3 }); } }, { back: 14, col: C[i % 5], pay: 3 });
  rig(K, 'fan', 0, 4.35, -17.42, () => { for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, b = a + TAU / 40, q = (k, r) => [Math.cos(k) * r, Math.sin(k) * r, 0], n = i % 2 ? 3.35 : 3.7; K.add({ pos: [...q(a, .8), ...q(a - .02, n), ...q(b + .02, n), ...q(b, .8)], nor: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], idx: [0, 1, 2, 0, 2, 3] }, 0, 0, 0, i % 2 ? '#e0641e' : '#ffb03a', { glow: .55 }); } });
  rig(K, 'rball', 0, .98, -1, () => K.ball(0, 0, 0, .1, CR, { seg: 12, vseg: 8, gloss: .8, glow: .3 }));
  for (const [i, z] of [-5.6, 0, 5.6].entries()) rig(K, 'sweep' + i, -17.93 + .385, 2.9, z, () => beam(K, 1.35, .16, i & 1 ? '#a87ab0' : '#c88a9a'), HP);
  return (dt, t, m) => {
    for (let i = 0; i < N; i++) { const a = t * .16 + i / N * TAU, o = m['orb' + i]; o.position.set(Math.cos(a) * R, 6.75 + Math.sin(t * .8 + i * 1.7) * .22, -1 + Math.sin(a) * R); o.rotation.y = -a + Math.sin(t * .7 + i) * .5 + HP; }
    m.fan.rotation.z = -t * .12; m.burst.rotation.z = Math.sin(t * .5) * .06; const a = -t * 1.7; m.rball.position.set(Math.cos(a) * 2.02, .97, -1 + Math.sin(a) * 2.02); for (let i = 0; i < 3; i++) m['sweep' + i].rotation.z = Math.sin(t * .45 + i * 2) * .5;
  };
}

export function vault(K) {
  // a claw takes money bags along a rail over the south hall. Shoot the bag and it bursts
  const Z = 11.4, Y = 7.7; for (const s of [-.3, .3]) K.box(0, Y + .1, Z + s, 24, .16, .1, BR, { b: .03, gloss: .7 }); for (let x = -11; x <= 11; x += 2) K.box(x, Y + .02, Z, .12, .08, .7, BRD, { b: .02 }); for (const x of [-11.8, 0, 11.8]) K.box(x, Y + .2, Z, .2, .8, .9, WDD, { b: .04 });
  rig(K, 'claw', 0, Y, Z, () => { K.box(0, -.35, 0, 1.1, .4, .8, [mul(PAL.orange, .6), PAL.orange], { b: .08, gloss: .15 }); for (const s of [-1, 1]) K.add(three(new THREE.CylinderGeometry(.16, .16, .1, 12)), s * .36, .08, .3, CR, { rx: HP }); K.cyl(0, -2.4, 0, .035, 2.1, CR, { seg: 6 }); K.drum(0, -2.62, 0, .26, .26, BR, { seg: 14, gloss: .8 }); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5, c = Math.cos(a), s = Math.sin(a); K.tube([[c * .2, -2.55, s * .2], [c * .75, -2.75, s * .75], [c * .78, -3.2, s * .78], [c * .35, -3.55, s * .35]], .06, BR, { seg: 6, gloss: .8 }); } });
  K.target('crate', 'bag', 0, 4, Z, .72, () => { K.ball(0, -.12, 0, .68, (x, y) => mix('#a8783a', '#f0d090', y * .5 + .55), { sy: .92, seg: 16, vseg: 10 }); K.lathe(0, .42, 0, [[.3, 0], [.18, .12], [.34, .36]], '#e8c480', { seg: 14 }); K.torus(0, .54, 0, .19, .045, PAL.red, { seg: 14 }); for (const ry of [0, Math.PI]) K.at(0, -.12, 0, ry, () => { plate(K, 0, 0, .6, .3, .1, PAL.red); K.at(0, 0, .67, 0, () => star(K, .2, .09, .03, PAL.cream)); }); }, { back: 12, col: PAL.mustard, pay: 6, bits: 22 });
  // drawers left open, with a glow inside
  const r = rng(77); let n = 0; for (const [x, z, ry, us] of [[-17.96, 0, HP, [-13.6, -12, -8.8, 8.4, 12.2, 13.9]], [17.96, 0, -HP, [-13.8, -8.6, -6.6, 6.8, 9, 12.6]], [0, 17.96, Math.PI, [-14.2, -12.6, -8, 7.6, 8.8, 13.4]], [0, -17.96, 0, [-15.2, -13.7, 12.6, 14.8]]]) K.at(x, 0, z, ry, () => { for (const u of us) { const y = 2.9 + (r() * 5 | 0) * .52, d = .5 + r() * .35, c = [PAL.mustard, '#7fe0c8', PAL.pink][n++ % 3]; K.react('crate', u, y + .2, d * .6, .42, () => { K.box(u, y, d / 2, .84, .4, d, [mul(BR, .45), BR], { b: .04, gloss: .6 }); K.box(u, y - .03, d, .92, .48, .08, ['#8a5a22', '#e8b24e'], { b: .03, gloss: .7 }); K.torus(u, y + .16, d + .06, .1, .025, CR, { stand: true, seg: 12, gloss: .8 }); for (let i = 0; i < 4; i++) K.box(u - .28 + i * .19, y + .34, d * .45, .15, .1 + r() * .16, d * .6, i & 1 ? c : '#ffd062', { b: .03, glow: .5 }); }, { col: c, pay: 2 }); } });
  // two eyes in the corners
  for (const [i, [x, z]] of [[-16.6, -16.6], [16.6, 16.6]].entries()) { K.box(x, 6.9, z, .5, .3, .5, BR, { b: .06, gloss: .7 }); K.target('lamp', 'eye' + i, x, 6.6, z, .45, () => { K.cyl(0, 0, 0, .06, .4, CR, { seg: 6 }); K.box(0, -.35, .15, .44, .44, .9, [mul(PAL.red, .55), PAL.red], { b: .08, gloss: .2 }); plate(K, 0, -.13, .64, .17, .12, PAL.ink); plate(K, 0, -.13, .71, .09, .04, '#ff5040', { glow: 1 }); }, { back: 20 }); }
  rig(K, 'gear', 0, 4.35, -16.44, () => { K.torus(0, 0, 0, 2.02, .07, BR, { stand: true, seg: 40, gloss: .85 }); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; K.box(Math.cos(a) * 2.12, Math.sin(a) * 2.12 - .09, 0, .3, .18, .14, GOLD, { b: .03, rz: a, gloss: .8 }); } });
  return (dt, t, m) => { const x = Math.sin(t * .23) * 9.4, v = Math.cos(t * .23), sw = -v * .1 + Math.sin(t * 1.9) * .035; m.claw.position.x = x; m.claw.rotation.z = sw; m.bag.position.set(x + Math.sin(sw) * 3.35, Y - Math.cos(sw) * 3.35, Z); m.bag.rotation.set(0, Math.sin(t * .5) * .7, sw); m.gear.rotation.z = -Math.sin(t * .4) * 1.6; m.eye0.rotation.y = Math.PI / 4 + Math.sin(t * .6) * .6; m.eye1.rotation.y = -Math.PI * .75 + Math.sin(t * .5 + 1) * .6; };
}

export function rooftop(K) {
  const S = { flam: 0 };
  // the sky is busy: an airship, two balloons, a train along the skyline, lights sweeping up from the strip
  rig(K, 'ship', 0, 20, -50, () => { K.ball(0, 0, 0, 3.4, (x, y, z) => Math.floor((Math.atan2(y, z) / TAU + 1) * 10) & 1 ? '#ffe0b0' : '#e8402a', { sx: 2.3, seg: 40, vseg: 40, rz: 0, glow: .4 }); for (const a of [0, HP, Math.PI, -HP]) K.box(-6.7, Math.sin(a) * 1.9 - (a ? 0 : .1), Math.cos(a) * 1.9, 2.2, a === 0 || a === Math.PI ? .2 : 1.9, a === 0 || a === Math.PI ? 1.9 : .2, PAL.teal, { b: .05, glow: .3 }); K.box(.4, -4.5, 0, 3.4, 1.1, 1.3, [WDD, PAL.mustard], { b: .2, glow: .3 }); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) K.box(-.8 + i * .6, -4.1, s * .66, .36, .42, .05, '#fff0b0', { glow: 1, b: .02 }); for (const s of [-1, 1]) K.at(.6, .1, s * 3.42, s > 0 ? 0 : Math.PI, () => { plate(K, 0, 0, 0, 1.5, .1, PAL.cream, { glow: .5 }); K.at(0, 0, .12, 0, () => star(K, 1.1, .48, .1, PAL.red)); }); });
  for (const [i, c] of [PAL.teal, PAL.pink].entries()) rig(K, 'hot' + i, 0, 20, 0, () => { K.lathe(0, 0, 0, [[.5, 0], [1.6, 1.5], [2.5, 3.4], [2.3, 5.1], [1.3, 6.2], [0, 6.6]], (x, y, z) => Math.floor((Math.atan2(x, z) / TAU + 1) * 12 + .01) & 1 ? c : '#fff0d2', { seg: 24, glow: .4 }); K.box(0, -1.7, 0, .9, .8, .9, WD, { b: .1, glow: .2 }); for (const a of [-1, 1]) for (const b of [-1, 1]) K.cyl(a * .4, -1, b * .4, .03, 1.1, CR, { seg: 4 }); });
  K.batch('train', { origin: [0, 0, 0], noFog: true }); K.use('train', () => { for (let i = 0; i < 7; i++) { const a = i * .074; K.at(Math.sin(a) * 64, 9.3, -Math.cos(a) * 64, -a, () => { K.box(0, 0, 0, 4.5, 1.9, 1.2, i % 6 ? '#c43434' : '#ffb040', { b: .4, glow: .9 }); K.box(0, .75, .62, 3.9, .62, .06, '#fff0b0', { glow: 1, b: .02 }); }); } });
  K.use('city', () => { K.torus(0, 8.9, 0, 64, .2, '#5a1630', { seg: 72, tseg: 4, glow: 1 }); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; K.box(Math.cos(a) * 64, -26, Math.sin(a) * 64, .5, 35, .5, '#5a1630', { glow: 1, b: .02 }); } });
  // lanterns over the pool, ducks in it
  const lan = [PAL.red, PAL.mustard, PAL.teal, PAL.pink, PAL.orange]; for (const s of [-1, 1]) { const q = t => [s * 5.6 + s * t * 1.6, 5.2 - Math.sin(t * Math.PI) * 1.35 - t * .5, -13.4 + t * 27.4], pts = []; for (let i = 0; i <= 14; i++) pts.push(q(i / 14)); K.tube(pts, .02, WDD, { seg: 3, n: 28 }); K.box(s * 5.6, 4.1, -13.5, .12, 1.2, .12, WDD, { b: .02 }); K.cyl(s * 7.2, 0, 14.05, .07, 4.8, WDD, { seg: 6 });
    for (let i = 1; i < 13; i++) { const [x, y, z] = q(i / 13), c = lan[(i + (s > 0 ? 2 : 0)) % 5]; K.react('lamp', x, y - .4, z, .34, () => { K.lathe(x, y - .72, z, [[.12, 0], [.3, .14], [.34, .32], [.28, .52], [.12, .62]], (a, b) => mix(c, '#fff0c0', Math.max(0, .5 - Math.abs(b - (y - .4)) * 1.8)), { seg: 12, glow: .7 }); for (const e of [-.76, -.1]) K.drum(x, y + e, z, .13, .05, BR, { seg: 8 }); K.halo(x, y - .4, z, 1.1, c, .3); }, { col: c }); } }
  for (let i = 0; i < 5; i++) K.target('duck', 'dk' + i, 0, .2, 0, .34, () => { K.ball(0, .14, 0, .26, PAL.mustard, { sz: 1.25, sy: .8, gloss: .3, glow: .1 }); K.ball(0, .42, .2, .17, PAL.mustard, { gloss: .3, glow: .1 }); K.box(0, .37, .4, .15, .06, .14, PAL.orange, { b: .02 }); K.ball(0, .3, -.32, .1, '#ffd880', { rx: .6 }); for (const s of [-1, 1]) K.ball(s * .1, .47, .32, .035, PAL.ink, { seg: 6, vseg: 4 }); }, { oy: .25 });
  K.reacts.push({ kind: 'drum', x: .65, y: 2.6, z: -.1, r: .8, parts: [], bulbs: [0, 0], off: 0, mesh: 'flam', oy: 1.4, bits: 5, col: PAL.pink, on() { S.flam = 1; } });
  return (dt, t, m) => {
    const a = -.55 + Math.sin(t * .035) * .75; m.ship.position.set(Math.sin(a) * 52, 21 + Math.sin(t * .3) * .7, -Math.cos(a) * 52); m.ship.rotation.y = -a + (Math.cos(t * .035) < 0 ? Math.PI : 0) ; m.ship.rotation.z = Math.sin(t * .4) * .03;
    for (let i = 0; i < 2; i++) { const b = i ? 1.25 : -1.7; m['hot' + i].position.set(Math.sin(b) * 44 + Math.sin(t * .06 + i) * 5, 13 + i * 5 + Math.sin(t * .25 + i * 2) * 1.6, -Math.cos(b) * 44); m['hot' + i].rotation.y = t * .08; }
    m.train.rotation.y = -t * .09;
    for (let i = 0; i < 5; i++) { const b = t * .22 + i / 5 * TAU, o = m['dk' + i]; o.position.set(Math.cos(b) * 5.0, .1 + Math.sin(t * 2.2 + i) * .035, -1 + Math.sin(b) * 3.2); o.rotation.y = Math.atan2(-Math.sin(b) * 5, Math.cos(b) * 3.2); }
    S.flam = Math.max(0, S.flam - dt * 1.1); m.flam.rotation.z = Math.sin(t * .7) * .02 + Math.sin(t * 13) * .09 * S.flam;
  };
}
