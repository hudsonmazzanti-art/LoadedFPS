// Count Nine: a tall bell of a cape, a collar cut like two spades, and a very small bat at the end of it
import * as K from '../enemies/kit.js';
import { face as mug, plaster, crack, sector, mold, mitt, boot, stroke, lump } from '../enemies/bosskit.js';
import { act, face } from '../enemies/headliners.js';
import { arm, SIDES, RED, BLACK, GOLD } from '../enemies/crowd.js';
const { SHELL, bbox, ball, blob, lathe, cyl, torus, tube, plate, eyes, crosses, grin, lerp, smooth, ramp, outBack, spring, newSpring, TAU } = K, { sin, cos, abs, max, min, PI, floor } = Math, SX = { L: 1, R: -1 };
const SKIN = '#cfd9cc', SKIN2 = '#b5c3b4', NIGHT = '#63407c', BLOOD = '#b32a44', IV = '#fff6df', VEST = '#7b2338';
const HY = 3.92;
const PROF = [[1.30, 0.42], [1.22, 0.75], [1.02, 1.4], [0.84, 2.1], [0.80, 2.7], [0.70, 3.12]];
const WING = s => [[0, 1.05], [0.5, 1.5], [1.5, 1.75], [2.55, 1.35], [2.2, 0.95], [2.05, 0.2], [1.62, 0.55], [1.30, -0.25], [0.9, 0.2], [0.42, -0.55], [0, -0.2]].map(([x, y]) => [x * s, y]);
const NINE = () => { const o = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU; o.push([sin(a) * 0.15, 0.12 + cos(a) * 0.16]); } return o; };
export const nine = {
  detail: 0.84, muzzle: ['chest', 0, 2.5, 0.9], beats: 0.55, dip: 0.10,
  build(b) {
    b.bone('pelvis', 'base', [0, 1.3, 0]); b.bone('chest', 'pelvis', [0, 1.7, 0]); b.bone('cape', 'chest', [0, 2.9, 0]); face(b, { n: 3.2, jaw: [0, 3.60, 0.25] }, { x: 0.23, y: HY, z: 0.52 }, 4.26);
    for (const s of SIDES) b.bone('w' + s, 'chest', [0.62 * SX[s], 2.75, -0.18]); b.bone('col', 'chest', [0, 3.05, -0.1]); b.bone('imp', 'base', [0, 1.9, 0]); b.bone('impL', 'imp', [0.16, 1.95, 0]); b.bone('impR', 'imp', [-0.16, 1.95, 0]);
    for (const [n, q] of [['z1cape', 'cape'], ['z2col', 'col'], ['a1tear', 'cape'], ['a1hurt', 'head'], ['a2hurt', 'head'], ['a2hair', 'head'], ['a2vest', 'chest']]) b.bone(n, q, b.at(q).slice());
    for (const s of SIDES) { const x = SX[s]; b.hose('th' + s, 'pelvis', 'ft' + s, [0.30 * x, 1.3, 0], 0.98, 0.19, 0.15, { c: BLACK, seg: 8 }); boot(b, 'ft' + s, [0.33 * x, 0, 0.10], 0.30, { c: BLACK, sole: BLOOD }); }
    // slim body, white shirt front with his number on it
    mold(b, 'chest', [stroke([[0, 1.45, 0.02], [0, 2.2, 0.05], [0, 2.85, 0.0]], [0.50, 0.52, 0.56], { per: 2 }), stroke([[-0.48, 2.86, -0.02], [0.48, 2.86, -0.02]], [0.28, 0.28])], { c: VEST, cell: 0.13, melt: 0.3 });
    b.add(blob(0.36, 0.78, 0.16, 0.8, 16, 10), 'chest', { c: IV, p: [0, 2.30, 0.48], r: [-0.04, 0, 0] }); { const R = NINE(); b.add(tube([...R].map(([x, y]) => [x, 2.44 + y * 1.0, 0.665]), R.map(() => 0.042), 5), 'chest', { c: BLOOD }); b.add(tube([[0.15, 2.56, 0.665], [0.145, 2.36, 0.67], [0.05, 2.14, 0.665]], [0.042, 0.042, 0.03], 5), 'chest', { c: BLOOD }); }
    for (const s of [1, -1]) b.add(plate([[0.05 * s, 3.02], [0.34 * s, 0.0 + 2.95], [0.42 * s, 2.45], [0.24 * s, 1.75], [0.18 * s, 2.45]], 0.07, 0.02), 'chest', { cull: SHELL, c: BLACK, p: [0, 0, 0.52], r: [0, 0.22 * s, 0] });
    b.add(plate([[-0.30, 0.17], [-0.05, 0.05], [0.05, 0.05], [0.30, 0.17], [0.30, -0.17], [0.05, -0.05], [-0.05, -0.05], [-0.30, -0.17]], 0.12, 0.03), 'chest', { c: GOLD, p: [0, 3.06, 0.56], r: [-0.2, 0, 0] });
    // the cape: night outside, blood inside, open in front, a hem in points
    { const g = lathe(PROF, 36, 1, 0.92), g2 = lathe(PROF.map(([r, y]) => [r - 0.05, y + 0.02]), 30, 1, 0.92), A = PI * 0.24, B = PI * 1.76; for (const [bn, u, v] of [['cape', A, PI * 1.30], ['z1cape', PI * 1.30, B]]) { b.add(sector(g, u, v), bn, { c: NIGHT, p: [0, 0, -0.06] }); b.add(sector(g2, u, v), bn, { c: BLOOD, p: [0, 0, -0.06] }); }
      for (let i = 0; i < 9; i++) { const a = A + (i + 0.5) / 9 * (B - A), x = sin(a), z = cos(a); b.add(plate([[-0.36, 0.12], [0.36, 0.12], [0.0, -0.36]], 0.05, 0.01), a > PI * 1.3 - 0.3 ? 'z1cape' : 'cape', { c: NIGHT, p: [x * 1.27, 0.44, z * 1.17 - 0.06], r: [0, a, 0] }); }
      for (const a of [A, B]) b.add(tube(PROF.map(([r, y]) => [sin(a) * r, y, cos(a) * r * 0.92 - 0.06]), PROF.map(() => 0.055), 6), a > PI ? 'z1cape' : 'cape', { c: GOLD }); b.add(plate([[-0.3, 0.5], [0.1, 0.35], [0.28, 0.6], [0.34, -0.2], [0.05, -0.5], [-0.2, -0.15]], 0.05, 0.01), 'a1tear', { c: NIGHT, p: [-0.95, 2.2, 0.35], r: [0, -1.0, 0.3] }); }
    // collar: two halves of a spade
    for (const s of [1, -1]) { const q = [[0.18 * s, 0], [0.62 * s, 0.12], [1.10 * s, 0.98], [1.18 * s, 1.72], [0.78 * s, 1.22], [0.52 * s, 0.98], [0.30 * s, 0.6]], bn = s > 0 ? 'col' : 'z2col'; b.add(plate(q, 0.08, 0.02), bn, { cull: SHELL, c: NIGHT, p: [0, 3.0, -0.24], r: [-0.12, -0.30 * s, 0] }); b.add(plate(q.map(([x, y]) => [0.62 * s + (x - 0.62 * s) * 0.80, 0.78 + (y - 0.78) * 0.80]), 0.06, 0.01), bn, { cull: SHELL, c: BLOOD, p: [0, 3.0, -0.18], r: [-0.12, -0.30 * s, 0] }); }
    // arms and wings
    for (const s of SIDES) { const x = SX[s]; b.hose('sh' + s, 'chest', 'ha' + s, [0.66 * x, 2.84, 0.06], 1.24, 0.17, 0.135, { c: BLACK, seg: 10 }); b.add(cyl(0.19, 0.175, 0.17, 14, 0.03), 'ha' + s, { c: IV, p: [0.66 * x, 1.70, 0.06] }); mitt(b, 'ha' + s, [0.66 * x, 1.56, 0.06], 0.42, x, { pose: 'open' });
      const W = WING(x); b.add(plate(W, 0.07, 0.015), 'w' + s, { cull: SHELL, c: NIGHT, p: [0.62 * x, 2.3, -0.24] }); b.add(plate(W.map(([X, Y]) => [X * 0.9 + 0.08 * x, 0.55 + (Y - 0.55) * 0.82]), 0.05, 0.01), 'w' + s, { cull: SHELL, c: BLOOD, p: [0.62 * x, 2.3, -0.17] }); }
    // long gentle head, tiny button nose, widow's peak, soft ears
    mold(b, 'head', [lump([0, 4.02, 0.0], [0.52, 0.52, 0.50]), lump([0, 3.72, 0.08], [0.44, 0.34, 0.44]), lump([0, 3.78, 0.56], [0.095, 0.08, 0.08], [0, 0, 0], { melt: 0.04 })], { c: SKIN, cell: 0.10, melt: 0.16 });
    for (const s of [1, -1]) { b.add(plate([[0, -0.16], [0.12 * s, -0.14], [0.36 * s, 0.24], [0.12 * s, 0.18], [0, 0.10]], 0.10, 0.03), 'head', { c: SKIN2, p: [0.46 * s, 3.94, 0], r: [0, -0.25 * s, 0] }); }
    b.add(tube([[0, 3.28, 0.06], [0, 3.02, 0.02]], [0.20, 0.23], 10), 'neck', { c: SKIN2 });
    mold(b, 'jaw', [lump([0, 3.50, 0.12], [0.36, 0.22, 0.38]), lump([0, 3.36, 0.32], [0.17, 0.12, 0.13])], { c: SKIN2, cell: 0.10, melt: 0.12 }); grin(b, 'jaw', { y: 3.60, z: 0.525, w: 0.30, h: 0.13, up: 0.13, wrap: 0.72, teeth: 8, gold: 1 });
    for (const s of [1, -1]) b.add(plate([[-0.055, 0.02], [0.055, 0.02], [0.0, -0.19]], 0.05, 0.01), 'jaw', { c: '#ffffff', p: [0.145 * s, 3.60, 0.535], r: [0, 0.28 * s, 0] });
    mold(b, 'head', [lump([0, 4.36, -0.10], [0.52, 0.30, 0.48]), lump([0, 4.12, -0.26], [0.50, 0.46, 0.34]), stroke([[0, 4.44, 0.30], [0, 4.22, 0.50]], [0.17, 0.03])], { c: BLACK, cell: 0.10, melt: 0.14 }); b.add(tube([[0.24, 4.52, 0.26], [0.20, 4.60, -0.05], [0.22, 4.52, -0.35]], [0.02, 0.05, 0.02], 5), 'head', { c: '#6d4a86' });
    mold(b, 'a2hair', [0, 1, 2].map(i => stroke([[-0.15 + i * 0.16, 4.52, 0.1], [-0.28 + i * 0.26, 4.90 - (i % 2) * 0.1, 0.16]], [0.08, 0.015])), { c: BLACK, cell: 0.06 });
    eyes(b, { x: 0.20, y: HY, z: 0.43, r: 0.155, ry: 1.35, d: 0.5, tilt: 0.16, asym: 0.94, rim: 0.02, seg: 16 }); crosses(b, 'dead', { x: 0.20, y: HY, z: 0.55, r: 0.13 }); for (const s of SIDES) { const x = SX[s]; b.add(tube([[0.07 * x, 4.13, 0.52], [0.24 * x, 4.24, 0.48], [0.44 * x, 4.30, 0.32]], [0.03, 0.05, 0.015], 6), 'brow' + s, { c: BLACK }); }
    // damage
    plaster(b, 'a1hurt', [0.22, 4.12, 0.46], [-0.2, 0.3], 0.8); b.add(blob(0.22, 0.26, 0.06, 0.9, 12, 6), 'a2hurt', { c: '#8a6aa8', p: [-0.20, HY - 0.02, 0.41], r: [0, -0.2, 0] }); crack(b, 'a2vest', [[-0.2, 2.9, 0.62], [0.0, 2.72, 0.67], [-0.1, 2.55, 0.68], [0.12, 2.3, 0.68]], 0.03);
    // what he really is: a small round bat
    b.add(ball(0.34, 14, 10), 'imp', { c: NIGHT, p: [0, 1.9, 0] }); b.add(blob(0.25, 0.22, 0.12, 0.9, 12, 7), 'imp', { c: SKIN, p: [0, 1.90, 0.25] }); for (const s of [1, -1]) { b.add(plate([[-0.10, 0], [0.10, 0], [0.05 * s, 0.30]], 0.06, 0.02), 'imp', { c: NIGHT, p: [0.18 * s, 2.14, 0] }); b.add(ball(0.055, 8, 6), 'imp', { c: BLACK, p: [0.10 * s, 1.94, 0.37] }); b.add(plate([[-0.03, 0], [0.03, 0], [0, -0.09]], 0.03, 0.005), 'imp', { c: '#ffffff', p: [0.05 * s, 1.83, 0.37] }); b.add(plate([[0, 0.1], [0.3 * s, 0.32], [0.75 * s, 0.22], [0.62 * s, 0.0], [0.42 * s, 0.04], [0.28 * s, -0.12], [0, -0.08]], 0.05, 0.015), s > 0 ? 'impL' : 'impR', { cull: SHELL, c: BLOOD, p: [0.26 * s, 1.92, -0.05] }); }
    mug(b, { x: 0.20, y: HY, z: 0.43, r: 0.155, ry: 1.35, d: 0.5, asym: 0.94, c: SKIN2, top: 4.22, w: 0.8 });
  },
  init(st) { st.a = newSpring(); st.b = newSpring(); }, reset(st) { st.a.fill(0); st.b.fill(0); st.stun = 0; st.w = 0; },
  animate(r, dt, s, st) {
    const q = act(r, dt, s, st, { rise: 0, L: 0.86, A: 0.18, H: 0.10, crouch: 0.10, splay: 0.02 }), { t, m, ph, A, D, up, h, on, go, br, sw, limp, tau, sp, W } = q, bt = q.k('bats'), co = q.k('coffins'), sh = q.k('shadow'), mo = q.k('moon'), te = q.k('teeth');
    let wing = max(bt * go, mo * go * 0.9, tau * 0.8, co * up * 0.6), wrap = 0;
    // he hangs from the ceiling wrapped up like a parcel, comes down turning, and opens
    if (sp < 1) { const T = sp * 3.1, down = smooth((T - 0.7) / 1.25), flip = smooth((T - 1.35) / 0.65), open = outBack(ramp(T, 2.05, 2.45), 1.5); r.setRate('base', 400); r.P('base', 0, lerp(7.2, 0, down) + (1 - flip) * 4.4 * (down < 1 ? 1 : 1) * (1 - flip * 0.0), 0); r.R('base', PI * (1 - flip), down * TAU * 2 + (1 - down) * sin(T * 3) * 0.2, 0); wrap = 1 - min(1, open); wing = max(0, open) * (1 - ramp(T, 2.75, 3.05)); }
    st.w += (wing - st.w) * min(1, dt * 12); const fl = st.w > 0.05 ? sin(t * 9) * 0.16 * st.w : 0; for (const k of SIDES) { const d = SX[k], z = max(0.02, st.w); r.setRate('w' + k, 400); r.S('w' + k, z * 1.25, (0.25 + 0.75 * z) * 1.2, 1); r.R('w' + k, 0, d * (0.25 - fl), d * fl * 0.8); if (st.w < 0.03) r.hide('w' + k, 0); else r.show?.('w' + k); }
    // the cape is a bell: it swings behind him
    const lag = spring(st.a, sin(ph) * 0.10 * m + st.hurt * 0.10 + bt * on * 0.10, 60, 5, dt), swell = spring(st.b, 1 + m * 0.05 + up * 0.10 + tau * abs(sin(t * 6)) * 0.12 - wrap * 0.25, 90, 7, dt); r.S('cape', swell, 1, swell); r.R('cape', lag * 0.6 + m * 0.06, 0, lag); r.R('col', -up * 0.12 + st.hurt * 0.2, 0, lag * 0.4); r.S('col', 1, 1 + sin(t * 1.6) * 0.012 + up * 0.08, 1);
    r.R('neck', -m * 0.03 + up * -0.10 + te * on * abs(sin(t * 16)) * 0.12, sin(t * 0.7) * 0.22 * (1 - m) * (1 - go), sin(t * 0.9) * 0.05 + q.stun * sin(t * 5) * 0.25);
    let sink = 0; if (sh) { sink = s.attack && A <= 0 ? smooth((W - 0.55) / 0.45) : A > 0 ? (A < 0.785 ? 1 : 1 - outBack(min(1, (A - 0.785) / 0.10), 1.2)) : 0; } if (sink > 0.001 || st.sunk) { st.sunk = sink > 0.001; r.setRate('pelvis', 400); r.P('pelvis', 0, sink * -4.35 - (sink > 0.9 ? sin(t * 5) * 0.08 : 0), 0); r.R('pelvis', 0, sink * t * 0, 0); }
    if (mo) r.P('pelvis', 0, go * 0.45 + sin(t * 3) * 0.08 * go, 0);
    for (const k of SIDES) { const d = SX[k]; let F = 0.42 - sw * d * 0.5, O = 0.22 + br * 0.03, B = 1.15 + (d > 0 ? 0.25 : 0); // one hand rests on the shirt front
      F += bt * go * 0.3; O += bt * (up * 0.7 + on * 0.95); B -= bt * go * 0.95; F += mo * go * 1.5; O += mo * go * 0.75; B -= mo * go * 0.9; F += co * (up * 1.6 - on * 0.3); O += co * up * 0.3; B += co * (up * -0.4); F += te * (up * 0.5 + on * 0.9); B += te * (0.2 * up - on * 0.6); O += te * go * 0.15; F += wrap * 0.5; B += wrap * 1.0;
      if (tau) { F += tau * 0.6; O += tau * 0.8; B -= tau * 0.5; } if (q.M.panic > 0.05) { F += q.M.panic * 1.6; O += q.M.panic * 0.6; B += sin(t * 23 + d) * 0.2; } arm(r, k, lerp(F, 0.1, limp), lerp(O, 0.6, limp), 0, max(0.05, lerp(B, 0.2, limp))); }
    // his end: the cape falls in on itself and something small flies off, and does not look where it goes
    r.setRate('imp', 400); if (!D) r.hide('imp', 0); else { const fall = ramp(D, 0.36, 0.46), f = ramp(D, 0.44, 0.78), T = (D - 0.44) * 3.9; r.setRate('pelvis', 400); r.P('pelvis', 0, -fall * 1.4, 0); const c = max(0.02, 1 - fall); r.S('pelvis', c, c, c); if (fall > 0.97) r.hide('pelvis', 0);
      if (fall > 0.3) { r.show?.('imp'); const bonk = D > 0.775, a = f * TAU * 1.25, R = sin(f * PI) * 2.1 + f * 0.3; r.setRate('impL', 200); r.setRate('impR', 200); r.P('imp', sin(a) * R, bonk ? lerp(3.0, -1.7, min(1, (D - 0.775) / 0.08) ** 2) : f * 3.0 + sin(T * 9) * 0.15, cos(a) * R * 0.5 + 0.3); r.S('imp', 1.5, bonk ? 1.5 * (1 - 0.5 * sin(min(1, (D - 0.775) * 30) * PI)) : 1.5, 1.5); r.R('imp', bonk ? D * 30 : 0, bonk ? 0 : cos(a) * 0.9, sin(T * 6) * 0.2); const w = bonk ? 0.6 : sin(T * 30) * 0.8; r.R('impL', 0, 0, w); r.R('impR', 0, 0, -w); if (D > 0.86) r.hide('imp', 0); } else r.hide('imp', 0); }
  },
};
