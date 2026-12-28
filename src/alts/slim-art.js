// Slim Chance: all legs, all hair, all teeth. A microphone he never puts down
import * as K from '../enemies/kit.js';
import { face as mug, plaster, crack, mold, mitt, boot, stroke, lump } from '../enemies/bosskit.js';
import { act, face } from '../enemies/headliners.js';
import { arm, SIDES, RED, BLACK, GOLD } from '../enemies/crowd.js';
const { SHELL, ball, blob, lathe, cyl, torus, tube, plate, eyes, crosses, grin, lerp, smooth, ramp, outBack, spring, newSpring, TAU } = K, { sin, cos, abs, max, min, PI, floor } = Math, SX = { L: 1, R: -1 };
const SKIN = '#ffe2c0', SKIN2 = '#f2c79c', SUIT = '#2fa79d', SUIT2 = '#22857e', IV = '#fff6df', PANT = '#5c3350', HAIR = '#e8822e', HAIR2 = '#c9641c';
const HY = 4.22;
export const slim = {
  detail: 0.84, muzzle: ['chest', 0, 3.0, 0.7], beats: 0.6, dip: 0.12,
  build(b) {
    b.bone('pelvis', 'base', [0, 2.15, 0]); b.bone('chest', 'pelvis', [0, 2.4, 0]); face(b, { n: 3.45, jaw: [0, 3.86, 0.2] }, { x: 0.22, y: HY, z: 0.46 }, 4.5);
    b.bone('hair', 'head', [0, 4.55, 0]); b.bone('tail', 'chest', [0, 2.5, -0.2]); b.bone('hook', 'base', [0, 3.5, 0]); b.bone('tie', 'chest', [0, 3.35, 0.4]);
    for (const [n, q] of [['z1tail', 'tail'], ['z2hair', 'hair'], ['a2bald', 'hair'], ['a1patch', 'chest'], ['a1hurt', 'head'], ['a2hurt', 'head'], ['a2shirt', 'chest']]) b.bone(n, q, b.at(q).slice());
    // stilts in flared trousers
    for (const s of SIDES) { const x = SX[s]; b.hose('th' + s, 'pelvis', 'ft' + s, [0.24 * x, 2.18, 0], 1.72, 0.19, 0.15, { c: PANT, seg: 12 }); b.add(lathe([[0.42, 0.26], [0.30, 0.52], [0.18, 0.95]], 18, 1, 1.0), 'ft' + s, { c: PANT, p: [0.30 * x, 0, 0.04] }); b.add(torus(0.41, 0.04, 5, 18), 'ft' + s, { c: GOLD, p: [0.30 * x, 0.30, 0.04], r: [PI / 2, 0, 0] }); boot(b, 'ft' + s, [0.32 * x, 0, 0.16], 0.34, { c: IV, sole: BLACK }); }
    // jacket: narrow waist, wide shoulders
    mold(b, 'chest', [stroke([[0, 2.18, 0], [0, 2.7, 0.02], [0, 3.15, 0.0]], [0.34, 0.36, 0.46], { per: 2 }), stroke([[-0.58, 3.20, -0.02], [0, 3.26, 0], [0.58, 3.20, -0.02]], [0.23, 0.32, 0.23], { per: 2 })], { c: SUIT, cell: 0.11, melt: 0.24 });
    b.add(blob(0.20, 0.52, 0.12, 0.85, 14, 9), 'chest', { c: IV, p: [0, 2.92, 0.33], r: [-0.05, 0, 0] }); for (const y of [2.7, 2.9]) b.add(ball(0.04, 8, 5), 'chest', { c: GOLD, p: [0, y, 0.46] });
    for (const s of [1, -1]) b.add(plate([[0.05 * s, 3.36], [0.40 * s, 3.52], [0.74 * s, 3.24], [0.50 * s, 3.12], [0.56 * s, 3.02], [0.10 * s, 2.42]], 0.07, 0.02), 'chest', { cull: SHELL, c: HAIR, p: [0, 0, 0.36], r: [-0.05, 0.34 * s, 0] });
    b.add(plate([[-0.36, 0.22], [-0.05, 0.05], [0.05, 0.05], [0.36, 0.22], [0.36, -0.22], [0.05, -0.05], [-0.05, -0.05], [-0.36, -0.22]], 0.10, 0.03), 'tie', { c: RED, p: [0, 3.40, 0.46], r: [-0.15, 0, 0] });
    // long coat tails
    for (const s of [1, -1]) b.add(plate([[0.02 * s, 0], [0.40 * s, 0], [0.50 * s, -0.8], [0.34 * s, -1.65], [0.10 * s, -1.0]], 0.07, 0.02), s > 0 ? 'tail' : 'z1tail', { cull: SHELL, c: SUIT, p: [0, 2.46, -0.30], r: [0.10, 0.10 * -s, 0] });
    // arms
    for (const s of SIDES) { const x = SX[s]; b.hose('sh' + s, 'chest', 'ha' + s, [0.66 * x, 3.18, 0], 1.42, 0.17, 0.13, { c: SUIT, seg: 12 }); b.add(cyl(0.20, 0.18, 0.16, 14, 0.03), 'ha' + s, { c: IV, p: [0.66 * x, 1.86, 0] }); mitt(b, 'ha' + s, [0.66 * x, 1.72, 0], 0.42, x, { pose: s === 'R' ? 'fist' : 'open' }); }
    b.bone('mic', 'haR', [-0.66, 1.62, 0.06]); { const p = [-0.66, 1.56, 0.20]; b.add(cyl(0.085, 0.12, 0.70, 12, 0.02), 'mic', { c: BLACK, p: [p[0], p[1], p[2] + 0.10], r: [PI / 2, 0, 0] }); b.add(ball(0.24, 14, 10), 'mic', { c: '#cfd6da', p: [p[0], p[1], p[2] + 0.56], gloss: 0.6 }); b.add(torus(0.235, 0.035, 5, 16), 'mic', { c: GOLD, p: [p[0], p[1], p[2] + 0.54] }); b.add(tube([[p[0], p[1], -0.16], [p[0], p[1] - 0.3, -0.5], [p[0] - 0.1, p[1] - 0.75, -0.35]], [0.035, 0.035, 0.03], 5), 'mic', { c: RED }); }
    // long face with a chin like a shovel
    b.add(tube([[0, 3.74, 0.02], [0, 3.36, 0]], [0.155, 0.18], 10), 'neck', { c: SKIN2 });
    mold(b, 'head', [lump([0, 4.32, 0.0], [0.45, 0.46, 0.44]), lump([0, 4.02, 0.06], [0.42, 0.32, 0.42]), lump([0, 4.04, 0.56], [0.10, 0.12, 0.15], [0, 0, 0], { melt: 0.05 })], { c: SKIN, cell: 0.095, melt: 0.14 });
    mold(b, 'jaw', [lump([0, 3.78, 0.12], [0.38, 0.24, 0.38]), lump([0, 3.58, 0.30], [0.27, 0.16, 0.20])], { c: SKIN2, cell: 0.095, melt: 0.12 }); grin(b, 'jaw', { y: 3.86, z: 0.51, w: 0.36, h: 0.20, up: 0.16, wrap: 0.70, teeth: 9, gold: -1 });
    for (const s of [1, -1]) b.add(blob(0.09, 0.15, 0.09, 0.9, 10, 6), 'head', { c: SKIN2, p: [0.44 * s, 4.10, 0] });
    eyes(b, { x: 0.18, y: HY, z: 0.38, r: 0.145, ry: 1.35, d: 0.5, tilt: -0.08, asym: 0.94, rim: 0.02, seg: 16 }); crosses(b, 'dead', { x: 0.18, y: HY, z: 0.50, r: 0.12 }); for (const s of SIDES) { const x = SX[s]; b.add(tube([[0.07 * x, 4.46, 0.43], [0.20 * x, 4.54, 0.40], [0.36 * x, 4.45, 0.28]], [0.03, 0.045, 0.02], 6), 'brow' + s, { c: HAIR2 }); }
    // the hair: one great wave, and a quiff that falls off first
    mold(b, 'hair', [lump([0, 4.66, -0.12], [0.50, 0.28, 0.46]), stroke([[-0.36, 4.70, 0.05], [-0.10, 5.02, 0.10], [0.30, 5.18, 0.06], [0.62, 5.06, 0.02]], [0.26, 0.36, 0.32, 0.12], { per: 3 }), stroke([[0, 4.5, -0.36], [0, 4.1, -0.40]], [0.34, 0.20])], { c: HAIR, cell: 0.11, melt: 0.16 });
    mold(b, 'z2hair', [stroke([[-0.44, 4.66, 0.26], [-0.40, 5.06, 0.40], [0.0, 5.32, 0.42], [0.40, 5.26, 0.36], [0.56, 5.02, 0.32]], [0.16, 0.27, 0.32, 0.24, 0.07], { per: 3 })], { c: HAIR, cell: 0.11, melt: 0.14 }); b.add(tube([[-0.34, 4.90, 0.62], [-0.05, 5.22, 0.75], [0.34, 5.22, 0.62]], [0.02, 0.05, 0.02], 5), 'z2hair', { c: '#ffb45e' });
    b.add(tube([[-0.2, 4.70, 0.30], [-0.26, 4.98, 0.36], [-0.12, 5.08, 0.40]], [0.03, 0.03, 0.015], 5), 'a2bald', { c: HAIR2 }); b.add(tube([[0.12, 4.70, 0.32], [0.10, 4.95, 0.40]], [0.03, 0.015], 5), 'a2bald', { c: HAIR2 });
    // damage
    plaster(b, 'a1hurt', [0.24, 3.98, 0.42], [0, 0.4], 0.75); b.add(blob(0.20, 0.24, 0.05, 0.9, 12, 6), 'a2hurt', { c: '#a45bbd', p: [-0.18, HY - 0.02, 0.36], r: [0, -0.2, 0] }); b.add(plate([[-0.18, 0.12], [0.05, 0.18], [0.19, 0.0], [0.10, -0.18], [-0.14, -0.14]], 0.03, 0.01), 'a1patch', { c: GOLD, p: [0.30, 2.62, 0.30], r: [0, 0.6, 0.2] }); crack(b, 'a2shirt', [[-0.12, 3.2, 0.44], [0.04, 3.0, 0.47], [-0.06, 2.8, 0.47], [0.08, 2.62, 0.44]], 0.03);
    // the hook from the wings
    { const P = [[9, 3.52, 0.1]]; for (let i = 0; i <= 10; i++) { const a = i / 10 * PI * 1.25; P.push([-0.02 - sin(a) * 0.46, 3.52 - 0.0 + (cos(a) - 1) * 0.0 + (1 - cos(a)) * -0.44, 0.1 + 0]); } b.add(tube([[9, 3.96, 0.32], [4.5, 3.96, 0.32], [0.2, 3.96, 0.32], ...Array.from({ length: 9 }, (_, i) => { const a = i / 8 * PI * 1.1; return [0.0 - sin(a) * 0.52, 3.46 + cos(a) * 0.50, 0.32]; })], Array(12).fill(0.11), 8), 'hook', { c: '#c98a4a' }); for (let i = 0; i < 5; i++) b.add(cyl(0.125, 0.125, 0.5, 8), 'hook', { c: RED, p: [1.4 + i * 1.6, 3.96, 0.32], r: [0, 0, PI / 2] }); }
    mug(b, { x: 0.18, y: HY, z: 0.38, r: 0.145, ry: 1.35, d: 0.5, asym: 0.94, c: '#f0c79e', top: 4.5, w: 0.8 });
  },
  init(st) { st.a = newSpring(); st.b = newSpring(); }, reset(st) { st.a.fill(0); st.b.fill(0); st.stun = 0; },
  animate(r, dt, s, st) {
    const q = act(r, dt, s, st, { rise: 0, L: 1.60, A: 0.34, H: 0.22, crouch: 0.30, splay: 0.03 }), { t, m, ph, A, D, up, h, on, go, br, sw, limp, tau, sp } = q, cd = q.k('cord'), so = q.k('spots'), cu = q.k('curtain'), bu = q.k('buzzers'), ca = q.k('cash');
    // knee slide out of the wings, then up, far too far, and back
    let knees = 0; if (sp < 1) { const T = sp * 3.1, sl = 1 - Math.pow(1 - min(1, T / 0.85), 3), rise = ramp(T, 1.0, 1.35); knees = 1 - rise; r.setRate('base', 400); r.P('base', lerp(-9.5, 0, sl), 0, 0); const k = T > 1.1 ? 1 + 0.30 * Math.exp(-(T - 1.35) * (T - 1.35) * 22) : 1; r.S('base', 2 - k, lerp(0.62, k, rise), 1); r.R('base', 0, (1 - sl) * 0.9, -0.28 * (1 - sl)); }
    const wob = spring(st.a, sin(ph) * 0.12 * m + sin(t * 1.3) * 0.03 + st.hurt * 0.2 + tau * sin(t * 7) * 0.12, 60, 4, dt), bob = spring(st.b, abs(sin(ph)) * 0.08 * m + h * 0.2 + st.hurt * 0.25, 90, 5, dt);
    r.R('tail', -m * 0.35 - abs(wob) * 0.8 - up * 0.15, 0, wob * 0.8); r.R('hair', bob * -0.5 + m * -0.06, 0, wob * 0.55); r.S('hair', 1, 1 + bob * 0.4 + tau * abs(sin(t * 9)) * 0.08, 1); r.R('tie', 0, 0, tau * sin(t * 20) * 0.4 + go * sin(t * 14) * 0.06);
    r.R('neck', m * 0.05 + up * -0.14 + knees * -0.3, sin(t * 0.8) * 0.25 * (1 - m) * (1 - go), wob * -0.6 + q.stun * sin(t * 5) * 0.3 + so * go * sin(t * 3) * 0.12);
    if (cd) r.R('chest', 0.04, on * A * TAU * 0.0 + go * sin(t * 5) * 0.25, go * sin(t * 5) * 0.12); if (cu) { r.R('chest', go * 0.55 * (on ? 1 : 0.2), 0, 0); }
    for (const k of SIDES) { const d = SX[k], R = d < 0; let F = R ? 0.72 : 0.15 - sw * d * 0.8, O = R ? 0.34 : 0.30 + br * 0.03, B = R ? 1.45 : 0.35; // the right hand keeps the microphone at his mouth
      const w = R ? 0 : 1; F += knees * (R ? 0 : 1.9); O += knees * w * 0.5;
      if (cd) { if (R) { F = lerp(F, 2.7 + sin(t * 11) * 0.25, go); O = lerp(O, 0.35 + cos(t * 11) * 0.25, go); B = lerp(B, 0.25, go); } else { O += go * 0.7; } }
      if (so) { if (!R) { F = lerp(F, 2.6, go); O = lerp(O, 0.5 + sin(t * 4) * 0.2, go); B = lerp(B, 0.1, go); } } if (cu) { F = lerp(F, 1.1, go); O = lerp(O, up ? 1.35 : 0.2 + 1.1 * (1 - smooth(A * 2)), go); B = lerp(B, on ? 0.9 : 0.1, go); }
      if (bu) { if (!R) { F = lerp(F, up ? 2.7 : 1.0, go); O = lerp(O, 0.15, go); B = lerp(B, 0.1, go); } } if (ca) { if (!R) { const f = sin(A * PI * 6); F = lerp(F, 1.5, go); O = lerp(O, 0.5 + (on ? f * 0.7 : -0.5 * up), go); B = lerp(B, up ? 1.4 : 0.3 + max(0, f) * 0.6, go); } }
      if (tau) { F += tau * (R ? 0 : 1.4); O += tau * w * 0.8; B += tau * w * sin(t * 13) * 0.4; } if (q.M.panic > 0.05) { F = lerp(F, 2.3, q.M.panic); O += q.M.panic * 0.4; B = lerp(B, 0.5 + sin(t * 23 + d) * 0.3, q.M.panic); } arm(r, k, lerp(F, 0.1, limp), lerp(O, 0.5, limp), 0, max(0.05, lerp(B, 0.15, limp))); }
    // the hook: it comes in, waits, taps him, and takes him
    r.setRate('hook', 400); if (!D) r.hide('hook', 0); else { const inn = ramp(D, 0.16, 0.30), tug = ramp(D, 0.34, 0.37) * 0.3, go2 = ramp(D, 0.45, 0.62), x = go2 * go2 * 17; r.setRate('base', 400); r.S('hook', 1, 1, 1); r.P('hook', (1 - inn) * 9 + tug, 0, 0); r.P('base', x, abs(sin(D * 60)) * go2 * 0.3, 0); r.R('base', 0, 0, go2 * 0.5 + tug * 0.12); r.S('base', 1 + go2 * 0.25, 1 - go2 * 0.12, 1); if (go2 >= 1) r.hide('base', 0); }
  },
};
