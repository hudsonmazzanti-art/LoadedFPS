// Lady Twenty-One, The Piggy Banker, The House
import * as K from './kit.js';
import { feel, face as mug, plaster, crack, sector } from './bosskit.js';
import { arm, step, card, SIDES, RED, BLACK, CREAM, TEAL, GOLD, PINK } from './crowd.js';
const { FRONT, SHELL, bbox, ball, blob, onBlob, lathe, cyl, torus, tube, plate, disc, suit, cap, eyes, crosses, grin, glove, shoe, chip, chipPaint, lerp, smooth, ramp, strike, outBack, outCubic, bounceOut, spring, newSpring, TAU } = K;
const { sin, cos, abs, max, min, PI, floor } = Math;
const SX = { L: 1, R: -1 }, FLOOR = '#c9302a';

// shared acting: walk, wind up, hit, fall silly, keel over. o: rise, L (leg), A/H (stride), lean per attack
function act(r, dt, s, st, o) {
  const F = feel(r, dt, s, st, o.feel), t = st.t, m = st.mv, ph = st.ph, W = st.windup, A = st.attack, D = st.dead, sp = st.spawn, d = s.data || {}, kind = d.attack || '', stun = st.stun = (st.stun || 0) + ((d.stun || 0) - (st.stun || 0)) * min(1, dt * 8);
  const up = max(smooth(W * 1.5), A > 0 && A < 0.05 ? 1 : 0), h = strike(A, 0.14, 0.6), on = A > 0 ? 1 - ramp(A, 0.85, 1) : 0, go = max(up, on), br = sin(t * 1.7), bob = -abs(sin(ph)) * 0.10 * m;
  const sq = min(1, sp * (o.quick || 1.7)), tau = max(F.tau, ramp(sp, 0.72, 0.8) * (1 - ramp(sp, 0.95, 1))); if (o.rise) { r.P('base', 0, (1 - outBack(sq, 0.9)) * -o.rise, 0); r.R('base', 0, (1 - outCubic(sq)) * 9.4, 0); } r.setRate('base', 26);
  const ty = tau * abs(sin(t * 7)) * 0.12 + bob - up * (o.crouch || 0.14) + br * 0.012 - stun * 0.12; r.P('pelvis', 0, -r.sink, 0); r.P('pelvis', sin(ph) * 0.10 * m, ty, 0); r.R('pelvis', 0, sin(ph) * 0.12 * m, -sin(ph) * 0.06 * m);
  r.R('chest', 0.03 + m * 0.08 - st.hurt * 0.08 - up * 0.12 + h * 0.14 + stun * 0.16, -sin(ph) * 0.18 * m + sin(t * 0.7) * 0.05 * (1 - m), sin(ph) * 0.08 * m + stun * sin(t * 4) * 0.14); r.setRate('chest', 18); r.S('chest', 1 + br * 0.012 + up * 0.03, 1 + br * 0.012, 1 + br * 0.018 + up * 0.03);
  r.R('neck', -m * 0.05 - up * 0.08 + stun * 0.2 - D * 0.3, sin(ph) * 0.10 * m + sin(t * 0.6) * 0.16 * (1 - m) * (1 - go) + stun * sin(t * 3.1) * 0.4, sin(t * 0.43) * 0.05 + stun * cos(t * 3.1) * 0.3 + D * 0.4);
  const talk = go * (0.5 + 0.5 * sin(t * 24)); r.P('jaw', 0, -0.012 * (1 + sin(t * 5)) - W * 0.05 - h * 0.05 - talk * 0.03 - stun * 0.05 - D * 0.08, 0); r.R('jaw', W * 0.08 + h * 0.12 + talk * 0.03, 0, 0);
  const out = D > 0.02 || stun > 0.4; if (out) r.hide('pupils', 0); else { r.hide('dead', 0); r.S('eyes', 1 + W * 0.06, st.blink * (0.92 + W * 0.2), 1); } r.P('pupils', sin(t * 0.6) * 0.022 * (1 - go), -0.004, 0);
  for (const q of SIDES) { r.P('brow' + q, 0, -W * 0.05 + st.hurt * 0.05 + stun * 0.1 + D * 0.12, 0); r.R('brow' + q, 0, 0, SX[q] * (W * 0.14 - (D + stun) * 0.5)); }
  for (const q of SIDES) step(r, q, ph, o.L, o.A * m, o.H * m, 0, (o.splay || 0.06) + go * 0.08 + D * 0.1, -ty);
  st.charge = 0.75 + 0.35 * sin(t * 2.4) + W * 0.8;
  return { M: F, tau, sp, t, m, ph, W, A, D, kind, up, h, on, go, br, stun, sw: sin(ph) * 0.45 * m, limp: max(ramp(D, 0.05, 0.35), stun * 0.8), k: (...n) => n.includes(kind) ? 1 : 0 };
}
const spin = (r, a, n) => { r.R('base', 0, smooth(a) * TAU * n, 0); r.setRate('base', 400); };
const fall = (r, D, squash = 0.7) => { if (!D) return; const stag = sin(min(1, D / 0.3) * PI * 3) * 0.10 * (1 - ramp(D, 0.22, 0.34)), air = ramp(D, 0.45, 0.9), fl = sin(D * 60) * 0.05 * ramp(D, 0.42, 0.5) * (1 - air); r.R('base', stag * 0.6, outCubic((D - 0.1) / 0.55) * TAU * 3, stag + fl); r.S('base', 1 + air * 0.3, 1 - air * squash, 1 + air * 0.3); };
const face = (b, H, E, brow) => { b.bone('neck', 'chest', [0, H.n, 0]); b.bone('head', 'neck', [0, H.n, 0]); b.bone('jaw', 'head', H.jaw); b.bone('eyes', 'head', [0, E.y, E.z]); b.bone('pupils', 'eyes', [0, E.y, E.z]); b.bone('dead', 'head', [0, E.y, E.z]); for (const s of SIDES) b.bone('brow' + s, 'head', [SX[s] * E.x, brow, E.z]); };

// ================================================================== LADY TWENTY-ONE: a playing card in a ballgown
const SKIN = '#ffd9b8', HAIR = '#170f0d';
export const queen = {
  detail: 0.92, muzzle: ['chest', 0.5, 2.9, 1.2], beats: 0.5, dip: 0.12,
  build(b) {
    b.bone('pelvis', 'base', [0, 1.55, 0]); b.bone('chest', 'pelvis', [0, 2.0, 0]); face(b, { n: 3.42, jaw: [0, 3.78, 0.4] }, { x: 0.19, y: 4.08, z: 0.47 }, 4.36); b.bone('crown', 'head', [0, 4.52, 0]); b.bone('skirt', 'pelvis', [0, 1.75, 0]);
    // bell skirt: sixteen painted panels
    const N = 16; b.add(lathe([[1.55, 0.36], [1.58, 0.44], [1.30, 0.86], [0.86, 1.42], [0.52, 1.86], [0.42, 2.02]], 64), 'skirt', { fc: (x, y, z) => { const k = floor((Math.atan2(x, z) / TAU + 1) * N + 0.5) % N; return y < 0.52 ? GOLD : k % 4 === 0 ? CREAM : k % 2 ? BLACK : RED; }, gloss: 0.1 });
    b.add(torus(1.5, 0.10, 6, 32), 'skirt', { c: '#fffdf0', p: [0, 0.40, 0], r: [PI / 2, 0, 0] });
    for (let i = 0; i < 4; i++) { const a = i * PI / 2, kind = ['heart', 'spade', 'diamond', 'spade'][i]; b.add(plate(suit(kind, 0.42), 0.04, 0, 4), 'skirt', { c: i % 2 ? BLACK : RED, p: [sin(a) * 1.14, 1.05, cos(a) * 1.14], r: [-0.62 * cos(a), a, 0] }); }
    for (const s of SIDES) { const x = SX[s]; b.hose('th' + s, 'pelvis', 'ft' + s, [0.36 * x, 1.45, 0], 1.12, 0.12, 0.10, { c: BLACK, seg: 8 }); shoe(b, 'ft' + s, [0.38 * x, 0, 0.04], 0.24, { c: RED, sole: GOLD }); }
    // the card she wears
    b.add(bbox(1.42, 1.72, 0.34, 0.12, 1.12, 1), 'chest', { c: '#fffaf0', p: [0, 2.72, 0] }); for (const [w, h, z] of [[1.24, 1.5, 0.185]]) { for (const y of [-1, 1]) b.add(bbox(w, 0.045, 0.03, 0.01), 'chest', { c: RED, p: [0, 2.72 + y * h / 2, z] }); for (const x of [-1, 1]) b.add(bbox(0.045, h, 0.03, 0.01), 'chest', { c: RED, p: [x * w / 2, 2.72, z] }); }
    b.add(plate(suit('heart', 0.62), 0.07, 0.02, 5), 'chest', { c: RED, p: [0, 2.72, 0.21] }); for (const [x, y, q] of [[-0.43, 3.24, 0], [0.43, 2.2, PI]]) b.add(plate(suit('heart', 0.24), 0.03, 0, 4), 'chest', { c: RED, p: [x, y, 0.19], r: [0, 0, q] });
    b.add(lathe([[0.30, 3.36], [0.62, 3.52], [0.86, 3.70], [0.80, 3.66], [0.40, 3.44]], 20), 'chest', { c: '#fffdf0', fc: (x, y, z) => (floor((Math.atan2(x, z) / TAU + 1) * 20) % 2 ? '#fffdf0' : GOLD) }); // ruff
    for (const s of SIDES) { const x = SX[s]; b.add(blob(0.30, 0.26, 0.28, 0.9, 12, 7), 'chest', { c: RED, p: [0.80 * x, 3.30, 0] }); b.hose('sh' + s, 'chest', 'ha' + s, [0.90 * x, 3.24, 0], 1.18, 0.13, 0.11, { c: SKIN, seg: 9 }); b.add(cyl(0.17, 0.15, 0.30, 12, 0.03), 'ha' + s, { c: BLACK, p: [0.90 * x, 2.20, 0] }); glove(b, 'ha' + s, [0.90 * x, 2.06, 0], 0.36, x, { pose: 'open', c: BLACK }); }
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.34; card(b, 'haL', { p: [0.92 + sin(a) * 0.52, 1.60 - cos(a) * 0.52, 0.12 + i * 0.02], r: [0, 0, a + PI], w: 0.44, kind: i % 2 ? 'spade' : 'heart' }); }
    // head: long face, black bob, gold crown
    b.add(cyl(0.16, 0.15, 0.36, 10, 0.02), 'neck', { c: SKIN, p: [0, 3.52, 0] }); b.add(blob(0.47, 0.56, 0.44, 0.92, 18, 12), 'head', { c: SKIN, p: [0, 4.02, 0.04] });
    b.add(blob(0.62, 0.62, 0.50, 0.82, 18, 11), 'head', { c: HAIR, p: [0, 4.12, -0.16] }); for (const s of [1, -1]) { b.add(blob(0.20, 0.42, 0.30, 0.8, 10, 8), 'head', { c: HAIR, p: [0.50 * s, 3.90, 0.02] }); b.add(tube([[0.48 * s, 3.58, 0.12], [0.46 * s, 3.50, 0.24], [0.36 * s, 3.52, 0.34]], [0.09, 0.07, 0.03], 7), 'head', { c: HAIR }); b.add(ball(0.07, 9, 6), 'head', { c: GOLD, p: [0.56 * s, 3.50, 0.08], glow: 0.4 }); b.add(blob(0.09, 0.055, 0.03, 0.9, 8, 5), 'head', { c: '#f2736a', p: [0.31 * s, 3.88, 0.42] }); }
    b.add(tube([[-0.42, 4.44, 0.26], [0, 4.52, 0.42], [0.42, 4.44, 0.26]], [0.10, 0.13, 0.10], 8), 'head', { c: HAIR });
    eyes(b, { x: 0.185, y: 4.08, z: 0.40, r: 0.125, ry: 1.45, d: 0.55, tilt: 0.22, asym: 1, rim: 0.03 }); crosses(b, 'dead', { x: 0.185, y: 4.08, z: 0.52, r: 0.12 });
    for (const s of SIDES) { const x = SX[s]; b.add(tube([[0.08 * x, 4.33, 0.50], [0.20 * x, 4.38, 0.48], [0.32 * x, 4.33, 0.40]], [0.018, 0.03, 0.012], 5), 'brow' + s, { c: HAIR }); b.add(tube([[0.27 * x, 4.18, 0.44], [0.36 * x, 4.26, 0.42]], [0.022, 0.008], 5), 'eyes', { c: HAIR }); }
    b.add(blob(0.055, 0.045, 0.06, 0.9, 7, 5), 'head', { c: '#f0a98a', p: [0, 3.93, 0.50] }); grin(b, 'jaw', { y: 3.80, z: 0.485, w: 0.20, h: 0.13, up: 0.30, wrap: 0.7, teeth: 6, rows: 1, cheeks: false }); b.add(ball(0.022, 6, 4), 'head', { c: HAIR, p: [0.24, 3.76, 0.43] });
    b.add(lathe([[0.40, 4.52], [0.42, 4.60], [0.40, 4.66]], 20), 'crown', { c: GOLD, gloss: 0.4 }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; b.add(lathe([[0.12, 0], [0.07, 0.18], [0.0, 0.34]], 7), 'crown', { c: GOLD, p: [sin(a) * 0.37, 4.62, cos(a) * 0.37], r: [cos(a) * 0.25, 0, -sin(a) * 0.25], gloss: 0.4 }); b.add(ball(0.062, 8, 6), 'crown', { c: i % 2 ? RED : '#ffffff', p: [sin(a) * 0.45, 4.98, cos(a) * 0.45], glow: 0.7 }); }
    // a peacock collar of the whole suit. She sheds cards as she loses
    b.bone('fan', 'chest', [0, 3.3, -0.3]); for (const [n, q] of [['z1fan', 'fan'], ['z2fan', 'fan'], ['a1rip', 'skirt'], ['a2tear', 'head'], ['a1hurt', 'head'], ['a2rip', 'chest'], ['z2ruff', 'chest']]) b.bone(n, q, b.at(q).slice());
    for (let i = 0; i < 11; i++) { const a = (i - 5) * 0.31, bn = i > 7 || i === 2 ? 'z1fan' : i < 4 || i === 6 ? 'z2fan' : 'fan', R = 1.62 - abs(i - 5) * 0.03; card(b, bn, { p: [sin(a) * R, 3.45 + cos(a) * R, -0.34 - abs(i % 2) * 0.07], r: [-0.12, 0, -a], w: 0.66, kind: ['heart', 'spade'][i % 2], glow: 0.2 }); if (i % 2) b.add(ball(0.09, 8, 6), bn, { c: GOLD, p: [sin(a) * (R + 0.58), 3.45 + cos(a) * (R + 0.58), -0.40], glow: 0.7 }); }
    b.add(torus(0.74, 0.07, 5, 20, PI), 'fan', { c: GOLD, p: [0, 3.45, -0.30] });
    for (const [a, w] of [[0.5, 0.34], [2.2, 0.4], [4.4, 0.36]]) b.add(plate([[-w, 0.5], [w * 0.2, 0.62], [w, 0.48], [w * 0.5, 0], [0.05, -0.34], [-w * 0.5, 0.1]], 0.05), 'a1rip', { c: '#fff6df', p: [sin(a) * 1.30, 0.86, cos(a) * 1.30], r: [-0.55 * cos(a), a, 0.2] });
    crack(b, 'a2rip', [[0.62, 3.30, 0.20], [0.40, 3.0, 0.21], [0.55, 2.8, 0.21], [0.30, 2.5, 0.27], [0.42, 2.2, 0.21]], 0.05); plaster(b, 'a1hurt', [0.24, 4.38, 0.42], [-0.35, 0.3], 0.7);
    for (const s of SIDES) { const x = SX[s]; b.add(tube([[0.17 * x, 3.98, 0.485], [0.19 * x, 3.86, 0.488], [0.17 * x, 3.74, 0.47]], [0.03, 0.022, 0.008], 5), 'a2tear', { c: '#4a2a5a' }); b.add(tube([[0.50 * x, 4.3, 0.1], [0.72 * x, 4.36, 0.16], [0.80 * x, 4.18, 0.2]], [0.05, 0.03, 0.01], 5), 'a2tear', { c: HAIR }); }
    mug(b, { x: 0.185, y: 4.08, z: 0.40, r: 0.125, ry: 1.45, d: 0.55, c: '#b5568a', top: 4.5, w: 0.72 });
  },
  init(st) { st.a = newSpring(); st.b = newSpring(); }, reset(st) { st.a.fill(0); st.b.fill(0); st.stun = 0; st.fanv = 0; },
  animate(r, dt, s, st) {
    const q = act(r, dt, s, st, { rise: 0, L: 1.12, A: 0.34, H: 0.2 }), { t, m, ph, W, A, D, up, h, on, go, br, sw, limp } = q, fan = q.k('fan'), wall = q.k('wall'), rain = q.k('spikes', 'tiles', 'castle'), glide = q.k('glide');
    if (wall && A > 0) spin(r, A, 3); if (glide) { r.R('chest', -up * 0.25 + on * 0.75, 0, 0); r.R('neck', -on * 0.5, 0, 0); r.P('base', 0, on * 0.12, 0); }
    // she arrives as a card: drops, spins edge on, then opens up. She leaves the same way
    { const sp = q.sp; if (sp < 1) { const f = min(1, sp * 2.6), flat = 1 - outBack(ramp(sp, 0.36, 0.58), 1.6); r.P('base', 0, (1 - f) * (1 - f) * 9, 0); r.R('base', 0, (1 - f) * 16 + flat * 1.2, (1 - f) * 0.7); r.S('base', 1, 1 + flat * 0.05, 1 - flat * 0.95); r.setRate('base', 400); } }
    const k9 = q.M.k; st.fanv = 1 + go * 0.12 + q.tau * 0.2 + sin(t * 1.6) * 0.03; r.S('fan', st.fanv, st.fanv, 1); r.R('fan', -go * 0.12, 0, sin(t * 1.3) * 0.04 + sin(ph) * 0.05 * m); if (k9 > 1) { r.R('crown', 0.10, 0, 0.42); r.P('crown', 0.12, -0.03, 0); }
    r.R('skirt', spring(st.a, sin(ph * 2) * 0.05 * m + on * glide * -0.35, 60, 6, dt), sin(ph) * 0.18 * m, spring(st.b, sin(ph) * 0.10 * m, 60, 6, dt)); r.S('skirt', 1 + (wall ? on * 0.18 : 0) + br * 0.01, 1 - (wall ? on * 0.12 : 0), 1 + (wall ? on * 0.18 : 0) + br * 0.01); r.P('crown', 0, abs(sin(t * 3)) * 0.02 + h * 0.08 + D * 0.4 + q.stun * 0.06, 0); r.R('crown', 0, t * 0.4 * q.stun, q.stun * 0.25);
    for (const k of SIDES) { const d = SX[k], beat = sin(A * TAU * 3 + (d > 0 ? 0 : PI)); let F = 0.25 - sw * d, O = 0.34 + br * 0.03, T = 0, B = 0.75;
      if (k === 'L' && !go) { F = 0.95 + sin(t * 5) * 0.16; B = 1.35; O = 0.16; } // fans herself
      F += fan * (up * 0.8 + on * (0.8 + beat * 0.6)); B += fan * (up * 0.6 - on * beat * 0.5); O += wall * go * 1.15; B -= wall * go * 0.5; F += rain * go * 2.0; O += rain * go * 0.35; F -= glide * go * 0.9; O += glide * go * 0.6; B -= glide * go * 0.5;
      if (q.tau && k === 'R') { F += q.tau * 1.3; B += q.tau * 1.2; O += q.tau * (0.3 + sin(t * 7) * 0.2); } if (q.M.panic > 0.05) { F += q.M.panic * 1.9; B += q.M.panic * 0.9; O += q.M.panic * 0.4 + sin(t * 21 + d) * 0.1; }
      arm(r, k, lerp(F, 0.1, limp), lerp(O, 0.7, limp), T, max(0.05, lerp(B, 0.2, limp))); }
    if (D) { const f = ramp(D, 0.22, 0.36), dn = ramp(D, 0.36, 0.80), lay = ramp(D, 0.66, 0.80); r.setRate('base', 400); r.R('base', lay * -PI / 2, D * D * 26 * (1 - lay), sin(D * 30) * 0.35 * (1 - lay) * f + sin(D * 50) * 0.08 * (1 - f)); r.S('base', 1, 1, 1 - f * 0.95); r.P('base', sin(D * 14) * 0.8 * f * (1 - lay), sin(f * PI / 2) * 2.4 * (1 - dn) + 0.08, 0); }
  },
};

// ================================================================== THE PIGGY BANKER: a china pig with other people's money in it
const PIG = '#f59ab2', PIG2 = '#ffd0da', PIG3 = '#e0708f';
const kindPin = s => s.data?.attack === 'pinball';
export const piggy = {
  detail: 0.92, muzzle: ['jaw', 0, 2.75, 1.9], beats: 0.5, dip: 0.16,
  build(b) {
    b.bone('pelvis', 'base', [0, 1.0, 0]); b.bone('chest', 'pelvis', [0, 1.5, 0]); face(b, { n: 2.62, jaw: [0, 2.62, 0.9] }, { x: 0.30, y: 3.38, z: 0.86 }, 3.76); b.bone('earL', 'head', [0.55, 3.75, 0.1]); b.bone('earR', 'head', [-0.55, 3.75, 0.1]); b.bone('hat', 'head', [0, 3.92, 0]); b.bone('belly', 'chest', [0, 1.75, 0.2]); b.bone('tail', 'pelvis', [0, 1.6, -1.5]); b.bone('coin', 'hat', [0, 4.62, 0]);
    for (const s of SIDES) { const x = SX[s]; b.hose('th' + s, 'pelvis', 'ft' + s, [0.72 * x, 1.05, 0], 0.72, 0.30, 0.26, { c: PIG, seg: 10 }); b.add(cyl(0.40, 0.34, 0.34, 14, 0.05), 'ft' + s, { c: BLACK, p: [0.74 * x, 0.17, 0.08] }); b.add(bbox(0.05, 0.3, 0.1, 0.01), 'ft' + s, { c: PIG3, p: [0.74 * x, 0.18, 0.44] }); }
    const BE = [0, 1.78, 0.02], BR = [1.62, 1.22, 1.45, 0.92];
    b.add(blob(...BR, 28, 16), 'belly', { c: PIG, p: BE }); for (const [az, el, k, rr] of [[2.2, 0.35, 0, 0.26], [-2.3, 0.1, 1, 0.3], [2.7, -0.3, 2, 0.2], [-1.75, 0.55, 0, 0.18]]) { const p = onBlob(BE, ...BR, az, el, 1.0); b.add(blob(rr, rr, 0.07, 1, 10, 6), 'belly', { c: PIG3, p, r: [0, az, 0] }); }
    for (const [n, q] of [['z2hat', 'hat'], ['z1ear', 'earL'], ['z1mono', 'eyes'], ['z2vest', 'belly'], ['a1crack', 'belly'], ['a2hole', 'belly'], ['a2pants', 'belly'], ['a1hurt', 'head'], ['a2hurt', 'head'], ['z1sack', 'chest']]) b.bone(n, q, b.at(q).slice());
    // waistcoat
    b.add(lathe([[1.60, -0.52], [1.70, 0], [1.60, 0.42], [1.34, 0.80], [1.06, 1.02]], 60), 'z2vest', { p: BE, s: [1.045, 1.05, 0.955], fc: (x, y, z) => { const a = abs(Math.atan2(x, z)); return a < 0.21 ? '#fffaf0' : floor((Math.atan2(x, z) / TAU + 1) * 30) % 2 ? '#1c8a62' : '#17704f'; } });
    for (let i = 0; i < 3; i++) b.add(ball(0.10, 10, 7), 'belly', { c: GOLD, p: [0, 1.42 + i * 0.36, 1.60 - abs(i - 1) * 0.07], glow: 0.35 }); { const g = []; for (let i = 0; i <= 8; i++) { const a = lerp(-0.1, 1.0, i / 8); g.push([sin(a) * 1.74, 1.62 - sin(i / 8 * PI) * 0.26, cos(a) * 1.63]); } b.add(tube(g, g.map(() => 0.045), 6), 'belly', { c: GOLD, glow: 0.3 }); }
    b.add(plate([[-0.42, 0.16], [-0.06, 0.05], [0.06, 0.05], [0.42, 0.16], [0.42, -0.20], [0.06, -0.06], [-0.06, -0.06], [-0.42, -0.20]], 0.14, 0.03), 'chest', { c: RED, p: [0, 2.40, 1.50], r: [-0.35, 0, 0], s: [1.1, 1.1, 1] });
    for (const s of SIDES) { const x = SX[s]; b.add(blob(0.42, 0.36, 0.40, 0.9, 12, 8), 'chest', { c: '#fffaf0', p: [1.34 * x, 2.36, 0] }); b.hose('sh' + s, 'chest', 'ha' + s, [1.46 * x, 2.30, 0], 1.02, 0.24, 0.20, { c: '#fffaf0', seg: 10 }); b.add(cyl(0.26, 0.26, 0.16, 14, 0.03), 'ha' + s, { c: GOLD, p: [1.46 * x, 1.36, 0] }); glove(b, 'ha' + s, [1.46 * x, 1.24, 0], 0.46, x, { pose: 'fist' }); }
    // head
    b.add(blob(0.98, 0.86, 0.86, 0.92, 24, 14), 'head', { c: PIG, p: [0, 3.18, 0.10] }); for (const s of [1, -1]) { b.add(blob(0.30, 0.26, 0.20, 0.95, 12, 7), 'head', { c: PIG2, p: [0.62 * s, 2.92, 0.70] }); b.add(plate([[-0.26, 0], [0.26, 0], [0.12, 0.5], [0.02, 0.6]], 0.12, 0.05), s > 0 ? 'z1ear' : 'earR', { c: PIG3, p: [0.60 * s, 3.70, 0.06], r: [0.5, 0, -0.5 * s] }); }
    b.add(cyl(0.40, 0.37, 0.36, 18, 0.07), 'head', { c: PIG2, p: [0, 3.04, 1.02], r: [PI / 2, 0, 0], s: [1.15, 1, 0.9] }); for (const s of [1, -1]) b.add(blob(0.075, 0.13, 0.05, 1, 9, 6), 'head', { c: '#7a2338', p: [0.16 * s, 3.05, 1.20] });
    eyes(b, { x: 0.30, y: 3.42, z: 0.80, r: 0.21, ry: 1.3, d: 0.5, tilt: 0.20, asym: 0.9, rim: 0.03 }); crosses(b, 'dead', { x: 0.30, y: 3.42, z: 0.95, r: 0.18 }); b.add(torus(0.29, 0.035, 5, 20), 'z1mono', { c: GOLD, p: [-0.30, 3.42, 0.93], r: [0, -0.2, 0], s: [1, 1.2, 1] }); b.add(tube([[-0.58, 3.36, 0.86], [-0.80, 3.0, 0.72], [-0.88, 2.62, 0.6]], [0.022, 0.022, 0.022], 4), 'z1mono', { c: GOLD });
    for (const s of SIDES) { const x = SX[s]; b.add(tube([[0.12 * x, 3.70, 0.90], [0.32 * x, 3.80, 0.84], [0.54 * x, 3.72, 0.68]], [0.05, 0.075, 0.035], 6), 'brow' + s, { c: BLACK }); }
    grin(b, 'jaw', { y: 2.72, z: 0.98, w: 0.44, h: 0.20, up: 0.32, wrap: 0.42, teeth: 7, gold: 2 }); b.add(blob(0.50, 0.24, 0.34, 0.9, 14, 8), 'jaw', { c: PIG, p: [0, 2.50, 0.62] });
    // top hat with a coin slot
    b.add(cyl(0.86, 0.86, 0.09, 26, 0.03), 'z2hat', { c: BLACK, p: [0, 3.94, 0.02] }); b.add(lathe([[0.52, 3.98], [0.50, 4.30], [0.56, 4.62], [0.52, 4.66], [0, 4.66]], 24), 'z2hat', { c: BLACK, gloss: 0.4 }); b.add(cyl(0.55, 0.53, 0.18, 24, 0.03), 'z2hat', { c: GOLD, p: [0, 4.08, 0] }); b.add(bbox(0.62, 0.03, 0.14, 0.01), 'z2hat', { c: GOLD, p: [0, 4.67, 0], glow: 0.5 }); b.add(chip(0.32, 0.08, 20), 'coin', { c: GOLD, p: [0, 4.80, 0], r: [PI / 2, 0, 0], glow: 0.45 });
    b.add(tube([[0, 1.6, -1.4], [0.18, 1.72, -1.62], [0.02, 1.88, -1.72], [-0.14, 1.74, -1.8], [0.04, 1.62, -1.92]], [0.09, 0.08, 0.07, 0.06, 0.04], 6), 'tail', { c: PIG3 });
    // china breaks: cracks, then a hole with other people's money in it, and spotted shorts under the waistcoat
    const on = (az, el, k = 1.05) => onBlob(BE, ...BR, az, el, k); for (const L of [[[0.55, 0.9], [0.75, 0.6], [0.55, 0.35], [0.8, 0.1], [0.7, -0.2]], [[0.75, 0.6], [1.05, 0.62], [1.25, 0.4]], [[-0.7, 0.7], [-0.95, 0.4], [-0.75, 0.15]]]) crack(b, 'a1crack', L.map(([a, e]) => on(a, e, 1.09)), 0.055);
    { const [x, y, z] = on(0.72, 0.42, 1.0); b.add(blob(0.44, 0.40, 0.12, 0.8, 12, 7), 'a2hole', { c: BLACK, p: [x, y, z], r: [-0.4, 0.72, 0] }); for (let i = 0; i < 5; i++) b.add(cyl(0.16, 0.16, 0.05, 10, 0.01), 'a2hole', { c: GOLD, p: [x + 0.10 + (i % 3 - 1) * 0.17, y - 0.12 + (i > 2 ? 0.14 : 0), z + 0.10], r: [1.1, 0.72 + i, 0.3], glow: 0.35 }); }
    b.add(lathe([[0.9, -1.0], [1.42, -0.72], [1.66, -0.3], [1.68, 0.02]], 40), 'a2pants', { p: BE, s: [1.01, 1.05, 0.93], fc: (x, y, z) => floor((Math.atan2(x, z) / TAU + 1) * 20) % 2 ? '#fffaf0' : RED }); b.add(lathe([[1.70, -0.02], [1.72, 0.06], [1.68, 0.14]], 40), 'a2pants', { c: '#fffaf0', p: BE, s: [1.01, 1.05, 0.93] });
    plaster(b, 'a1hurt', [0.58, 3.80, 0.52], [-0.5, 0.6], 1.4); b.add(blob(0.13, 0.12, 0.10, 1, 9, 6), 'a1hurt', { c: PIG3, p: [0.62, 3.80, 0.08] }); b.add(blob(0.30, 0.34, 0.07, 0.9, 12, 6), 'a2hurt', { c: '#a45bbd', p: [-0.32, 3.40, 0.78], r: [0, -0.3, 0] }); b.add(blob(0.24, 0.30, 0.24, 0.9, 10, 7), 'a2hurt', { c: RED, p: [0.1, 4.02, 0.15], gloss: 0.6 });
    b.add(blob(0.62, 0.72, 0.52, 0.85, 14, 9), 'z1sack', { c: '#d9b98a', p: [-1.0, 2.35, -1.25] }); b.add(torus(0.22, 0.07, 5, 12), 'z1sack', { c: RED, p: [-1.0, 3.02, -1.25], r: [PI / 2, 0, 0] }); b.add(plate([[-0.08, 0.26], [0.08, 0.26], [0.08, -0.26], [-0.08, -0.26]], 0.05), 'z1sack', { c: '#1c8a62', p: [-1.0, 2.35, -1.80], r: [0, PI, 0] }); b.add(tube([[-1.0, 2.9, -1.1], [-0.95, 3.0, -0.3], [-0.9, 2.7, 0.9]], [0.07, 0.06, 0.06], 5), 'z1sack', { c: '#8a5a2a' });
    mug(b, { x: 0.30, y: 3.42, z: 0.80, r: 0.21, ry: 1.3, d: 0.5, asym: 0.9, c: PIG3, top: 3.95, w: 1.05, zs: 0.2 });
  },
  init(st) { st.a = newSpring(); st.b = newSpring(); }, reset(st) { st.a.fill(0); st.b.fill(0); st.stun = 0; },
  animate(r, dt, s, st) {
    const q = act(r, dt, s, st, { rise: 0, feel: { bulge: 0.08 }, L: 0.72, A: 0.36, H: 0.26, splay: 0.08, crouch: 0.3 }), { t, m, ph, W, A, D, up, h, on, go, br, sw, limp } = q, leap = q.k('leap'), coins = q.k('coins'), charge = 0, burst = q.k('burst', 'flood'), shake = (coins + burst) * on * sin(t * 40) * 0.04;
    { const sp = q.sp; if (sp < 1) { const x = min(1, sp * 1.34); r.setRate('base', 400); r.P('base', 0, (1 - bounceOut(x)) * 11, 0); r.R('base', 0, (1 - outCubic(min(1, sp * 1.6))) * 7, 0); const sq = sp > 0.27 ? max(0, 1 - (sp - 0.27) * 9) : 0; r.S('base', 1 + sq * 0.3, 1 - sq * 0.35, 1 + sq * 0.3); } }
    if (s.data?.roll2) { const a = t * 15 % TAU, c = 1.75; r.setRate('base', 900); r.R('base', a, 0, 0); r.P('base', 0, c - c * cos(a), -c * sin(a)); } else if (kindPin(s) && W > 0) { r.P('base', 0, -W * 0.15, 0); r.S('base', 1 + W * 0.12 + sin(t * 40) * 0.02, 1 - W * 0.14, 1 + W * 0.12); }
    const jig = spring(st.a, sin(ph * 2) * 0.10 * m + up * 0.10 - h * leap * 0.22 + shake * 2, 90, 6, dt); r.S('belly', 1 - jig * 0.5 + br * 0.012, 1 + jig, 1 - jig * 0.5 + br * 0.02); r.R('belly', 0, 0, sin(ph) * 0.07 * m + shake);
    if (charge) { r.R('chest', up * -0.2 + on * 0.55, 0, 0); r.R('neck', on * 0.15, 0, 0); } if (coins || burst) { r.R('chest', -go * 0.22, 0, 0); r.P('jaw', 0, -on * 0.16, 0); r.S('jaw', 1, 1 + on * 0.5, 1); } if (leap && A > 0) { r.S('base', 1 - 0.06 * (1 - A), 1 + 0.10 * (1 - A), 1 - 0.06 * (1 - A)); r.R('base', 0, smooth(min(1, A * 1.35)) * TAU, 0); r.setRate('base', 400); }
    for (const k of SIDES) r.R('ear' + k, sin(t * 2.2) * 0.1 + spring(st.b, sin(ph * 2) * 0.12 * m - h * 0.3, 80, 6, dt), 0, SX[k] * (q.stun * 0.6 + D * 0.7 + st.hurt * 0.2)); r.P('hat', 0, abs(sin(ph)) * 0.05 * m + h * 0.10 + shake + D * 0.5, 0); r.R('hat', 0, 0, -0.08 + sin(t * 1.4) * 0.03 + q.stun * 0.25);
    r.P('coin', 0, max(0, sin(t * 2)) * 0.18 + (burst + coins) * on * abs(sin(t * 16)) * 0.6, 0); r.R('coin', 0, t * 4 % TAU, 0); r.setRate('coin', 400); r.R('tail', 0, 0, sin(t * 9) * 0.25);
    for (const k of SIDES) { const d = SX[k]; let F = 0.22 - sw * d, O = 0.42 + br * 0.03, B = 0.7; F += leap * (up * -0.6 + on * 2.2) + charge * go * 1.1 + burst * go * 2.3 + coins * go * 0.3; O += leap * on * 0.5 + coins * go * 0.8 + burst * go * 0.2; B += charge * go * 0.3 - (leap + burst) * go * 0.4; if (q.tau) { F += q.tau * 0.5; O += q.tau * 0.4; B += q.tau * (1.2 + sin(t * 14 + d) * 0.3); } if (q.M.panic > 0.05) { F += q.M.panic * 2.1; O += q.M.panic * 0.3; B += sin(t * 23 + d) * 0.2; } if (kindPin(s) && (W > 0 || A > 0)) { F = 1.2; O = 0.1; B = 1.6; } arm(r, k, lerp(F, 0.1, limp), lerp(O, 0.8, limp), 0, max(0.05, lerp(B, 0.2, limp))); }
    if (D) { const b0 = ramp(D, 0.05, 0.62), p = b0 * 0.45 + abs(sin(D * 42)) * 0.12 * b0, gone = ramp(D, 0.68, 0.71); r.setRate('base', 400); r.S('base', (1 + p) * (1 - gone * 0.97), (1 + p * 0.7) * (1 - gone * 0.97), (1 + p) * (1 - gone * 0.97)); r.P('base', 0, b0 * 0.9 + sin(D * 40) * 0.06, 0); r.R('base', 0, D * 5, sin(D * 34) * 0.16); }
  },
};

// ================================================================== THE HOUSE: ringmaster with a loaded die for a head and a casino for a hat
const IV = '#fff6df', COAT = '#1f6f6a', H0 = 4.72, HS = 0.78;
export const house = {
  detail: 0.95, muzzle: ['chest', 0, 3.3, 1.2], beats: 0.5, dip: 0.12,
  build(b) {
    b.bone('pelvis', 'base', [0, 1.75, 0]); b.bone('chest', 'pelvis', [0, 2.2, 0]); face(b, { n: 3.78, jaw: [0, 4.32, 0.7] }, { x: 0.33, y: 4.94, z: 0.80 }, 5.32); b.bone('hat', 'head', [0, 5.46, 0]); b.bone('sign', 'hat', [0, 6.5, 0]); b.bone('tie', 'chest', [0, 3.62, 0.5]); b.bone('tails', 'pelvis', [0, 2.1, -0.4]);
    b.bone('cape', 'chest', [0, 3.5, -0.3]); for (const [n, q] of [['z1sign', 'sign'], ['z2top', 'hat'], ['z2cape', 'cape'], ['a1rip', 'cape'], ['a1crack', 'head'], ['a2crack', 'head'], ['a1hurt', 'head'], ['a2stump', 'hat'], ['a2tooth', 'jaw']]) b.bone(n, q, b.at(q).slice());
    for (const s of SIDES) {
      const x = SX[s]; b.hose('th' + s, 'pelvis', 'ft' + s, [0.30 * x, 1.72, 0], 1.40, 0.15, 0.13, { c: BLACK, seg: 9 }); shoe(b, 'ft' + s, [0.33 * x, 0, 0.04], 0.32, { spat: '#fffaf0', sole: GOLD });
      b.hose('sh' + s, 'chest', 'ha' + s, [0.86 * x, 3.44, 0], 1.46, 0.18, 0.15, { c: RED, seg: 10 }); b.add(cyl(0.22, 0.24, 0.24, 14, 0.03), 'ha' + s, { c: GOLD, p: [0.86 * x, 2.12, 0] }); glove(b, 'ha' + s, [0.86 * x, 1.96, 0], 0.46, x, { pose: s === 'R' ? 'fist' : 'open' });
      b.add(lathe([[0.40, 0], [0.42, 0.06], [0.30, 0.20], [0, 0.26]], 14), 'chest', { c: GOLD, p: [0.86 * x, 3.44, 0], s: [1, 0.9, 0.9] }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.add(blob(0.05, 0.13, 0.05, 1, 6, 5), 'chest', { c: GOLD, p: [0.86 * x + sin(a) * 0.38, 3.36, cos(a) * 0.34] }); } // epaulettes
    }
    // red tailcoat, ivory front, long tails
    b.add(lathe([[0.42, 1.72], [0.56, 1.95], [0.58, 2.25], [0.66, 2.75], [0.84, 3.25], [0.80, 3.52], [0.46, 3.74], [0, 3.78]], 48, 1, 0.80), 'chest', { fc: (x, y, z) => { const a = abs(Math.atan2(x, z)); return a < 0.42 + (y - 2.4) * 0.12 ? (a < 0.42 && y < 2.5 ? COAT : IV) : FLOOR; } });
    for (const d of [1, -1]) { b.add(plate([[0.16, 3.72], [0.50, 3.62], [0.74, 3.16], [0.52, 3.06], [0.56, 2.90], [0.22, 2.28]], 0.10, 0.03), 'chest', { cull: SHELL, c: BLACK, p: [0, 0, 0.54], s: [d, 1, 1], r: [0.02, d * 0.12, 0] }); }
    b.pair(plate([[0.05, 2.15], [0.62, 2.10], [0.72, 0.95], [0.40, 0.62], [0.18, 1.1]], 0.08, 0.03), 'tails', { c: FLOOR, p: [0, 0, -0.44], r: [0.10, 0, 0], mirror: true }); for (let i = 0; i < 3; i++) b.add(ball(0.055, 8, 6), 'chest', { c: GOLD, p: [0, 2.22 + i * 0.24, 0.49 + i * 0.045], glow: 0.4 });
    b.add(plate([[-0.40, 0.20], [-0.07, 0.07], [0.07, 0.07], [0.40, 0.20], [0.40, -0.22], [0.07, -0.08], [-0.07, -0.08], [-0.40, -0.22]], 0.12, 0.04), 'tie', { c: TEAL, p: [0, 3.60, 0.60] }); b.add(ball(0.11, 9, 6), 'tie', { c: GOLD, p: [0, 3.60, 0.70] });
    // the die: red, ivory pips. The two top pips on the front are his eyes
    b.add(cyl(0.18, 0.18, 0.34, 10, 0.02), 'neck', { c: BLACK, p: [0, 3.86, 0] }); b.add(blob(HS, HS, HS, 0.34, 28, 18), 'head', { c: RED, p: [0, H0, 0], gloss: 0.5 });
    const pip = (x, y, z, rx, ry, k = 0.15) => b.add(blob(k, k, 0.05, 1, 12, 5), 'head', { c: IV, p: [x, y, z], r: [rx, ry, 0], glow: 0.3 });
    for (const s of [1, -1]) for (const [y, z] of s > 0 ? [[-0.38, -0.38], [0.38, 0.38], [0, 0], [0.38, -0.38], [-0.38, 0.38]] : [[-0.38, -0.38], [0.38, 0.38], [0, 0]]) pip(s * HS * 0.985, H0 + y, z, 0, s * PI / 2); for (const x of [-0.36, 0.36]) for (const y of [-0.4, 0, 0.4]) pip(x, H0 + y, -HS * 0.985, 0, PI);
    eyes(b, { x: 0.33, y: 4.96, z: 0.73, r: 0.245, ry: 1.25, d: 0.42, tilt: 0.06, asym: 1, rim: 0.045 }); crosses(b, 'dead', { x: 0.33, y: 4.96, z: 0.86, r: 0.21, c: '#fff6df' });
    for (const s of SIDES) { const x = SX[s]; b.add(tube([[0.10 * x, 5.30, 0.84], [0.34 * x, 5.42, 0.82], [0.62 * x, 5.36, 0.74]], [0.045, 0.08, 0.03], 6), 'brow' + s, { c: BLACK }); }
    grin(b, 'jaw', { y: 4.46, z: 0.80, w: 0.50, h: 0.26, up: 0.26, wrap: 0.06, teeth: 8, gold: 5, cheeks: false }); b.add(blob(0.09, 0.08, 0.09, 1, 9, 6), 'head', { c: '#ff7a5a', p: [0, 4.72, 0.84] });
    // hat brim, then a tiny casino: columns, doors, marquee, dome and a flashing sign
    b.add(cyl(1.08, 1.08, 0.12, 30, 0.04), 'hat', { c: BLACK, p: [0, 5.50, 0] }); b.add(cyl(0.80, 0.80, 0.16, 26, 0.03), 'hat', { c: GOLD, p: [0, 5.62, 0] }); b.add(lathe([[0.60, 5.68], [0.60, 6.24]], 40), 'hat', { c: '#7a1c22' });
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.31; b.add(cyl(0.065, 0.055, 0.56, 8, 0.01), 'hat', { c: '#fffaf0', p: [sin(a) * 0.70, 5.97, cos(a) * 0.70] }); } b.add(bbox(0.34, 0.42, 0.10, 0.02), 'hat', { c: '#ffd070', p: [0, 5.90, 0.60], glow: 0.9 }); b.add(bbox(0.03, 0.42, 0.12, 0.01), 'hat', { c: BLACK, p: [0, 5.90, 0.61] });
    b.add(cyl(0.82, 0.82, 0.14, 26, 0.03), 'z2top', { c: RED, p: [0, 6.28, 0] }); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; b.add(ball(0.055, 7, 5), 'z2top', { c: '#fffbe0', p: [sin(a) * 0.83, 6.28, cos(a) * 0.83], glow: 1, dyn: 2 + (i % 4) / 4 + 0.001 }); } b.add(cap(0.62, PI / 2, 22, 7), 'z2top', { c: TEAL, p: [0, 6.34, 0], s: [1, 0.72, 1], gloss: 0.4 });
    b.add(cyl(0.03, 0.03, 0.34, 6, 0.005), 'z1sign', { c: GOLD, p: [0, 6.86, 0] }); b.add(plate(suit('diamond', 0.5), 0.09, 0.03), 'z1sign', { c: GOLD, p: [0, 7.18, 0], glow: 0.85, dyn: 1 }); b.add(plate(suit('diamond', 0.3), 0.14, 0.02), 'z1sign', { c: RED, p: [0, 7.18, 0], glow: 0.5 });
    // cane, held upright in the right fist
    b.bone('cane', 'haR', [-0.86, 1.6, 0.18]); b.add(cyl(0.055, 0.055, 2.5, 9, 0.01), 'cane', { c: BLACK, p: [-0.86, 1.30, 0.20] }); b.add(cyl(0.06, 0.06, 0.18, 9, 0.01), 'cane', { c: GOLD, p: [-0.86, 0.12, 0.20] }); b.add(blob(0.20, 0.20, 0.20, 0.35, 10, 8), 'cane', { c: IV, p: [-0.86, 2.62, 0.20], glow: 0.3 }); for (const [x, y] of [[0, 0], [0.08, 0.08], [-0.08, -0.08]]) b.add(ball(0.032, 6, 4), 'cane', { c: RED, p: [-0.86 + x, 2.62 + y, 0.40] });
    // ringmaster's cape: velvet outside, gold hem, a collar like two playing-card points
    { const cp = lathe([[1.62, 0.55], [1.46, 1.4], [1.16, 2.5], [0.92, 3.62]], 30, 1, 0.78); for (const [bn, q, w, d] of [['cape', PI * 0.62, PI * 1.38, 0], ['z2cape', PI * 0.36, PI * 0.62, 1], ['z2cape', PI * 1.38, PI * 1.64, -1]]) { b.add(sector(cp, q, w), bn, { fc: (x, y, z) => floor((Math.atan2(x, z) / TAU + 1) * 18) % 2 ? '#7a1c22' : '#941f26', p: [0, 0, -0.10] }); const H = []; for (let i = 0; i <= 8; i++) { const a = lerp(q, w, i / 8); H.push([sin(a) * 1.62, 0.56, cos(a) * 1.26 - 0.10]); } b.add(tube(H, H.map(() => 0.085), 5), bn, { c: GOLD }); } for (const d of [1, -1]) b.add(plate([[0.1, 3.4], [0.95, 3.5], [1.25, 4.75], [0.55, 4.05]], 0.08, 0.03), 'cape', { c: '#941f26', c2: GOLD, p: [0, 0, -0.42], s: [d, 1, 1], r: [0.10, 0, 0] }); }
    const zf = HS * 1.0; crack(b, 'a1crack', [[0.60, 5.42, zf - 0.06], [0.46, 5.20, zf], [0.60, 5.02, zf], [0.50, 4.78, zf + 0.01], [0.66, 4.58, zf]], 0.05); crack(b, 'a1crack', [[0.50, 4.78, zf + 0.01], [0.30, 4.66, zf + 0.01]], 0.035); crack(b, 'a2crack', [[-0.70, 5.35, zf - 0.06], [-0.55, 5.12, zf], [-0.68, 4.8, zf], [-0.45, 4.5, zf], [-0.62, 4.2, zf - 0.02], [-0.5, 4.02, zf - 0.08]], 0.065); crack(b, 'a2crack', [[-0.68, 4.8, zf], [-0.3, 4.68, zf + 0.01], [0.05, 4.62, zf + 0.02]], 0.045);
    plaster(b, 'a1hurt', [-0.52, 5.28, zf - 0.01], [0, 0], 1.3); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; b.add(lathe([[0.17, 0], [0, 0.34 + (i % 3) * 0.16]], 5), 'a2stump', { c: i % 2 ? '#7a1c22' : BLACK, p: [sin(a) * 0.42, 6.18, cos(a) * 0.42], r: [cos(a) * 0.3, 0, -sin(a) * 0.3] }); } for (const x of [-0.19, 0.31]) b.add(bbox(0.12, 0.13, 0.05, 0.01), 'a2tooth', { cull: FRONT, c: BLACK, p: [x, 4.40, 0.845] });
    mug(b, { x: 0.33, y: 4.96, z: 0.73, r: 0.245, ry: 1.25, d: 0.42, c: '#a8281c', top: 5.4, w: 0.98, zs: 0.4 });
  },
  init(st) { st.c = newSpring(); st.a = newSpring(); st.b = newSpring(); st.tum = 0; }, reset(st) { st.c.fill(0); st.pf = 0; st.a.fill(0); st.b.fill(0); st.stun = 0; st.tum = 0; },
  animate(r, dt, s, st) {
    const q = act(r, dt, s, st, { rise: 0, L: 1.40, A: 0.52, H: 0.36 }), { t, m, ph, W, A, D, up, h, on, go, br, sw, limp } = q, dice = q.k('dice', 'tumble'), spiral = q.k('curtain', 'towers', 'tiles', 'flood'), cane = q.k('cane', 'bars'), cross = q.k('cross'), snake = q.k('snake'), laugh = q.k('laugh') ? 1 : 0;
    // the hat rolls in first and grows a man underneath it
    { const sp = q.sp; if (sp < 1) { const u = outBack(ramp(sp, 0.42, 0.62), 1.5), f = min(1, sp / 0.24), y = 0.03 + u * 0.97; r.setRate('base', 400); r.S('base', 0.55 + 0.45 * u + (1 - u) * 0.2, y, 0.55 + 0.45 * u + (1 - u) * 0.2); r.P('base', 0, (1 - f * f) * 10 + max(0, sin(ramp(sp, 0.24, 0.36) * PI)) * 0.7, 0); r.R('base', 0, (1 - ramp(sp, 0, 0.62)) * 14, 0); } }
    const pf = st.pf = (st.pf || 0) + ((s.data?.puff || 0) - (st.pf || 0)) * min(1, dt * 5); { const bl = D ? ramp(D, 0.04, 0.54) : 0, thr = D ? abs(sin(D * D * 160)) * 0.22 * bl : pf * 0.04 * sin(t * 9), k = 1 + pf * 0.17 + bl * 0.75 + thr; r.S('neck', k, k * (1 - thr * 0.3), k); r.setRate('neck', 60); }
    r.R('cape', spring(st.c, 0.06 + m * 0.30 + go * 0.18 + q.tau * 0.3 + sin(t * 1.7) * 0.03, 40, 5, dt), 0, sin(ph) * 0.08 * m); r.setRate('cape', 60);
    // the head is a die, so it rolls: one full tumble on every wind-up, a slow roll when stunned
    const roll = dice || spiral || cross ? smooth(W * 1.1) * TAU * (W > 0 ? 1 : 0) : 0; r.R('head', roll, q.stun * sin(t * 2.2) * 0.5, laugh * sin(t * 13) * 0.10); r.P('head', 0, sin(min(1, W * 1.1) * PI) * (dice + spiral + cross) * 0.55 + laugh * abs(sin(t * 13)) * 0.10, 0); r.setRate('head', 400);
    if ((spiral || cross) && A > 0) spin(r, A, 4); r.R('chest', -laugh * 0.16 + snake * (up * -0.2 + on * 0.35) + cane * (up * -0.3 + h * 0.4), 0, 0);
    r.P('hat', 0, abs(sin(ph)) * 0.05 * m + h * 0.12 + laugh * abs(sin(t * 13)) * 0.12 + D * 0.7, 0); r.R('hat', 0, 0, -0.10 + spring(st.b, sin(ph) * 0.05 * m + q.stun * 0.2, 80, 6, dt)); r.R('sign', 0, t * 1.6 % TAU, 0); r.setRate('sign', 400);
    r.R('tails', spring(st.a, 0.12 + sin(ph * 2) * 0.12 * m + go * 0.35, 50, 5, dt), 0, sin(ph) * 0.08 * m); r.R('tie', sin(t * 3) * 0.05, 0, laugh * sin(t * 13) * 0.2); r.R('cane', cane * (up * 1.2 - h * 0.9), 0, (1 - go) * sin(t * 1.5) * 0.10 + (dice + cross + spiral) * go * t * 9 % TAU);
    for (const k of SIDES) { const d = SX[k], beat = sin(A * TAU * 4 + (d > 0 ? 0 : PI)); let F = 0.22 - sw * d, O = 0.30 + br * 0.03, B = 0.62;
      if (!go && k === 'L') { F = 0.5 + sin(t * 1.1) * 0.12; O = 0.75; B = 1.2; } F += dice * (up * 1.2 + on * (1.3 + beat * 0.8)) + cane * (d < 0 ? up * 2.4 + h * 0.9 : go * 0.3) + snake * go * 0.6; O += (spiral + cross) * go * 1.2 + snake * go * 0.7 + laugh * 0.5; B += -(spiral + cross) * go * 0.5 + laugh * 1.1 + snake * go * 0.9 - cane * h * 0.4;
      if (q.tau) { F += q.tau * 0.9; O += q.tau * 1.0; B += q.tau * 0.6; } if (q.M.panic > 0.05) { F += q.M.panic * 2; B += q.M.panic * 1.1; O += q.M.panic * 0.3; }
      arm(r, k, lerp(F, 0.1, limp), lerp(O, 0.8, limp), 0, max(0.05, lerp(B, 0.2, limp))); }
    if (D) { const sh = ramp(D, 0.02, 0.54) * (1 - ramp(D, 0.55, 0.56)), gone = ramp(D, 0.555, 0.575); r.setRate('base', 400); r.R('base', sin(D * 260) * 0.05 * sh, sin(D * 20) * 0.5 * sh, sin(D * 210) * 0.07 * sh); r.P('base', 0, ramp(D, 0.3, 0.54) * 0.9, 0); r.S('base', 1 - gone * 0.98, 1 - gone * 0.98, 1 - gone * 0.98); }
  },
};
