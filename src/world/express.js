// The Midnight Express, a casino train flat out through canyon country. Four cars in a line: saloon, open wagon, casino car, engine.
// The twist: the train leans into bends (loose carts roll across the car, everyone is nudged the same way) and dives through tunnels.
import * as THREE from 'three';
import { PAL } from '../config.js';
import { mix, mul, rng, three } from './kit.js';
import * as T from './textures.js';
import * as P from './props.js';
import { parts } from './parts.js';
const { BR, BRD, WD, WDD, CR, GOLD } = P, TAU = Math.PI * 2, HP = Math.PI / 2;
const COP = '#c8693a', COPD = '#6a2c1c', PLUM = '#4a1f44', EM = '#0f6a50', EMD = '#083a30', IRON = '#2c2a38', IRL = '#5a5870', RED = '#b8281c', NAVY = '#1c2450';
const SPEED = 44, HALF = 11, X0 = -50, X1 = 50;

// ------------------------------------------------------------------ paint
const rug = () => T.canvasTex(512, 512, (x, S) => { x.fillStyle = '#3c1636'; x.fillRect(0, 0, S, S); const h = S / 2, c = (a, b, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); };
  const wheel = (a, b) => { c(a, b, 118, '#8a3d28'); c(a, b, 100, '#3c1636'); c(a, b, 88, '#5e2448'); x.strokeStyle = '#b8713a'; x.lineWidth = 13; for (let i = 0; i < 8; i++) { const q = i / 8 * TAU; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(q) * 92, b + Math.sin(q) * 92); x.stroke(); } c(a, b, 30, '#c98a42'); c(a, b, 15, '#3c1636'); };
  for (const [a, b] of [[0, 0], [S, 0], [0, S], [S, S], [h, h]]) wheel(a, b); for (const [a, b] of [[h, 0], [0, h], [h, S], [S, h]]) { x.fillStyle = '#7a3040'; x.beginPath(); x.moveTo(a, b - 74); x.lineTo(a + 74, b); x.lineTo(a, b + 74); x.lineTo(a - 74, b); x.fill(); x.fillStyle = '#c98a42'; x.beginPath(); x.moveTo(a, b - 34); x.lineTo(a + 34, b); x.lineTo(a, b + 34); x.lineTo(a - 34, b); x.fill(); } });
const fans = () => T.canvasTex(512, 512, (x, S) => { x.fillStyle = '#0a3a30'; x.fillRect(0, 0, S, S); const w = S / 4; for (let row = 9; row >= -1; row--) for (let i = -1; i <= 4; i++) { const a = (i + (row & 1 ? .5 : 0) + .5) * w, b = S - row * w * .5; ['#0f5a46', '#c08a34', '#0a3a30', '#17735a', '#0a3a30', '#c9973e'].forEach((c, k) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, w * .5 * (1 - [0, .1, .16, .4, .6, .8][k]), Math.PI, 0); x.fill(); }); } });
const plate = () => T.canvasTex(512, 512, (x, S) => { x.fillStyle = '#4a3e52'; x.fillRect(0, 0, S, S); const h = S / 2; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { x.fillStyle = i + j & 1 ? '#5a4a5e' : '#4a3c50'; x.fillRect(i * h + 5, j * h + 5, h - 10, h - 10); x.strokeStyle = i + j & 1 ? '#7a6678' : '#66546a'; x.lineWidth = 7; x.lineCap = 'round'; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const X = i * h + 40 + a * 58, Y = j * h + 40 + b * 58, s = (a + b & 1 ? 1 : -1) * 13; x.beginPath(); x.moveTo(X - 13, Y - s); x.lineTo(X + 13, Y + s); x.stroke(); } x.fillStyle = '#a8763a'; for (const [a, b] of [[20, 20], [h - 20, 20], [20, h - 20], [h - 20, h - 20]]) { x.beginPath(); x.arc(i * h + a, j * h + b, 8, 0, TAU); x.fill(); } } });
// inlaid panels: four to a tile, with a sunray in each
const panel = () => T.canvasTex(512, 512, (x, S) => { x.fillStyle = '#6a3018'; x.fillRect(0, 0, S, S); const w = S / 2; for (let i = 0; i < 2; i++) { const a = i * w; x.fillStyle = '#4a1e10'; x.fillRect(a, 0, 10, S); x.fillStyle = '#8a4422'; x.beginPath(); x.roundRect(a + 24, 22, w - 40, S - 44, 26); x.fill(); x.save(); x.clip(); for (let k = 0; k < 13; k++) { const q = Math.PI + (k + .5) / 13 * Math.PI, d = .1; x.fillStyle = k & 1 ? '#a85a2a' : '#743618'; x.beginPath(); x.moveTo(a + w / 2 + 4, S - 60); x.arc(a + w / 2 + 4, S - 60, 520, q - d, q + d); x.fill(); } x.restore(); x.strokeStyle = '#d29a4a'; x.lineWidth = 6; x.beginPath(); x.roundRect(a + 24, 22, w - 40, S - 44, 26); x.stroke(); x.fillStyle = '#e0a850'; x.beginPath(); x.arc(a + w / 2 + 4, S - 60, 42, Math.PI, 0); x.fill(); } });
// the night over the canyon, all the way round, with a moon that is enjoying the ride
const night = () => T.canvasTex(2048, 1024, (x, W, H) => { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0a0e34'); g.addColorStop(.45, '#1a2a78'); g.addColorStop(.72, '#5a3f9a'); g.addColorStop(.86, '#d8637a'); g.addColorStop(1, '#ffb06a'); x.fillStyle = g; x.fillRect(0, 0, W, H); const r = rng(7);
  for (let i = 0; i < 520; i++) { const a = r() * W, b = r() * H * .66, s = 1 + r() * 2.6; x.fillStyle = `rgba(255,240,205,${.35 + r() * .6})`; x.beginPath(); for (let k = 0; k < 8; k++) x.lineTo(a + Math.cos(k * TAU / 8) * (k & 1 ? s * .5 : s * 1.7), b + Math.sin(k * TAU / 8) * (k & 1 ? s * .5 : s * 1.7)); x.fill(); }
  const moon = (a, b, R) => { for (const k of [2.1, 1.65, 1.3]) { x.fillStyle = 'rgba(255,230,170,.09)'; x.beginPath(); x.arc(a, b, R * k, 0, TAU); x.fill(); } x.fillStyle = '#ffedc0'; x.strokeStyle = '#1a1236'; x.lineWidth = 7; x.beginPath(); x.arc(a, b, R, 0, TAU); x.fill(); x.stroke(); x.fillStyle = '#f2cf8a'; for (const [u, v, q] of [[-.5, .5, .15], [.55, -.45, .11], [.1, -.7, .08]]) { x.beginPath(); x.arc(a + u * R, b + v * R, q * R, 0, TAU); x.fill(); } for (const s of [-1, 1]) { x.fillStyle = '#fffdf4'; x.beginPath(); x.ellipse(a + s * R * .27, b - R * .14, R * .19, R * .29, 0, 0, TAU); x.fill(); x.lineWidth = 5; x.stroke(); x.fillStyle = '#1a1236'; x.beginPath(); x.moveTo(a + s * R * .27 + 5, b - 6); x.arc(a + s * R * .27 + 5, b - 6, R * .13, -.4, TAU - 1.3); x.fill(); } x.lineWidth = 7; x.beginPath(); x.arc(a, b + R * .14, R * .42, .2, Math.PI - .2); x.stroke(); };
  moon(W * .24, H * .44, 96); moon(W * .74, H * .40, 96);
  for (let i = 0; i < 12; i++) { const a = r() * W, b = H * (.5 + r() * .25), l = 120 + r() * 220; x.fillStyle = `rgba(255,170,150,${.12 + r() * .16})`; x.beginPath(); x.moveTo(a, b); x.bezierCurveTo(a + l * .3, b - 20, a + l * .7, b - 16, a + l, b); x.bezierCurveTo(a + l * .6, b + 7, a + l * .3, b + 7, a, b); x.fill(); } }, { aniso: 2 });
const strata = (x, pts, H, top, cols, seed) => { const r = rng(seed); x.save(); x.beginPath(); x.moveTo(pts[0][0], H); for (const p of pts) x.lineTo(p[0], p[1]); x.lineTo(pts[pts.length - 1][0], H); x.closePath(); x.clip(); let y = top; let i = 0; while (y < H) { const h = 14 + r() * 30; x.fillStyle = cols[i++ % cols.length]; x.beginPath(); x.moveTo(0, y); for (let a = 0; a <= 1024; a += 64) x.lineTo(a, y + Math.sin(a / 1024 * TAU * 2 + y) * 5); x.lineTo(1024, y + h + 30); x.lineTo(0, y + h + 30); x.fill(); y += h; } x.restore(); };
// far tables of rock. Tiles left to right
const mesas = () => T.canvasTex(1024, 512, (x, W, H) => { x.clearRect(0, 0, W, H); const M = (a, w, h, s) => strata(x, [[a - w * .62, H], [a - w * .5, H - h * .7], [a - w * .44, H - h], [a + w * .40, H - h], [a + w * .47, H - h * .66], [a + w * .64, H]], H, H - h, ['#c25a5a', '#a8464e', '#d8755c', '#8e3a50'], s); M(170, 240, 330, 1); M(440, 130, 210, 2); M(700, 300, 400, 3); M(920, 110, 260, 4); M(330, 70, 440, 5); strata(x, [[0, 452], [200, 440], [420, 456], [700, 436], [1024, 452]], H, 430, ['#7a3450', '#6a2c48'], 6); });
// what whips past the window: boulders, cactus, a pole now and then
const near = () => T.canvasTex(1024, 512, (x, W, H) => { x.clearRect(0, 0, W, H); const r = rng(3), rock = (a, w, h, s) => strata(x, [[a - w / 2, H], [a - w * .46, H - h * .5], [a - w * .28, H - h * .92], [a + w * .05, H - h], [a + w * .33, H - h * .78], [a + w * .5, H]], H, H - h, ['#5a2440', '#47193a', '#6c2f46'], s);
  rock(130, 230, 170, 11); rock(520, 180, 100, 12); rock(860, 260, 240, 13); rock(690, 90, 70, 14); const cac = (a, h) => { x.strokeStyle = '#1f4a4a'; x.lineCap = 'round'; x.lineWidth = 30; x.beginPath(); x.moveTo(a, H); x.lineTo(a, H - h); x.stroke(); x.lineWidth = 20; x.beginPath(); x.moveTo(a, H - h * .45); x.lineTo(a + 40, H - h * .45); x.lineTo(a + 40, H - h * .75); x.moveTo(a, H - h * .35); x.lineTo(a - 38, H - h * .35); x.lineTo(a - 38, H - h * .6); x.stroke(); }; cac(330, 180); cac(610, 130);
  x.fillStyle = '#1a1030'; x.fillRect(396, 30, 14, H); x.fillRect(346, 60, 114, 12); x.fillRect(356, 96, 94, 10); x.fillStyle = '#ffd98a'; for (const a of [350, 376, 430, 452]) x.fillRect(a, 48, 7, 14); x.fillStyle = '#3a1634'; x.fillRect(0, H - 22, W, 22); void r; });
const track = () => T.canvasTex(256, 512, (x, W, H) => { const r = rng(5); x.fillStyle = '#4a2a4a'; x.fillRect(0, 0, W, H); for (let i = 0; i < 1600; i++) { x.fillStyle = ['#5e3a58', '#3a2040', '#70485e'][r() * 3 | 0]; const s = 3 + r() * 7; x.fillRect(r() * W, r() * H, s, s * .7); } for (const c of [H * .5]) { for (let i = 0; i < 4; i++) { x.fillStyle = '#2a1428'; x.fillRect(i * 64 + 14, c - 92, 30, 184); } for (const s of [-1, 1]) { x.fillStyle = '#e8b890'; x.fillRect(0, c + s * 58 - 6, W, 12); x.fillStyle = '#7a4a5a'; x.fillRect(0, c + s * 58 + 6, W, 5); } } });

/** where the ride is at second t: lean -1..1, how dark the tunnel is 0..1, and the tunnel's place along the line */
export function ride(t, S) {
  const B = 17, k = Math.floor(t / B), u = t - k * B, dir = k % 2 ? -1 : 1, e = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }; S.lean = k > 0 || u > 8 ? dir * e((u - 8) / 1.3) * (1 - e((u - 12.6) / 1.4)) : 0; S.bend = k * 2 + (u > 7.4 ? 1 : 0);
  // carts roll to the low side and stay there until the next bend
  const from = k ? -dir : 0; S.slide = from + (dir - from) * e((u - 8.6) / 2.6);
  const D = 41, q = (t + D - 15) % D, T0 = 5.6; S.tun = 260 - q * 74; S.inT = Math.floor((t + D - 15) / D); S.dark = q < 9 ? e((q - 1.6) / .7) * (1 - e((q - T0 - .1) / .8)) : 0; return S; }

export default function* express(K, sym) {
  K.pads = []; K.machines = []; K.aoTop = [5, 10, .3]; K.white = .3;
  const sheet = T.signSheet([
    { id: 'machine', text: 'Lucky pull', bg: '#ffe9c4', fg: '#c42a1c', sh: '#f3b63a', w: 512, h: 160 },
    { id: 'name', text: 'The Midnight Express', bg: '#1c2450', fg: '#ffdf9a', sh: '#c8693a', w: 1024, h: 180, size: .72 },
    { id: 'saloon', text: 'Saloon', bg: '#4a1f44', fg: '#ffcf8a', sh: '#c8693a', w: 640, h: 170 },
    { id: 'casino', text: 'Place your bets', bg: '#083a30', fg: '#ffdf9a', sh: '#8a5418', w: 1024, h: 170 },
    { id: 'hot', text: 'Very hot', bg: '#f3b63a', fg: '#5a1420', w: 512, h: 150 },
    { id: 'boss', text: 'End of the line', bg: '#b8281c', fg: '#fff0d2', sh: '#4a0f18', w: 1024, h: 170 },
    { id: 'frag', text: 'Do not drop', bg: '#ffe9c4', fg: '#b8281c', w: 640, h: 150 },
    { id: 'gauge', w: 256, h: 256, draw: (x, w) => { const c = w / 2; x.fillStyle = '#fff0d2'; x.fillRect(0, 0, w, w); x.lineWidth = 22; for (const [a, b, k] of [[.75, 1.4, '#0f8a62'], [1.4, 1.9, '#f3b63a'], [1.9, 2.25, '#d8321f']]) { x.strokeStyle = k; x.beginPath(); x.arc(c, c, 86, a * Math.PI, b * Math.PI); x.stroke(); } x.strokeStyle = '#1d0f0c'; x.lineWidth = 12; x.lineCap = 'round'; x.beginPath(); x.moveTo(c, c); x.lineTo(c + 62, c - 34); x.stroke(); x.fillStyle = '#1d0f0c'; x.beginPath(); x.arc(c, c, 16, 0, TAU); x.fill(); } },
  ]); K.rects = sheet.rects; K.track(sheet.t);
  yield;
  const tR = (yield 'big', K.track(rug())), tF = (yield 'big', K.track(fans())), tP = (yield 'big', K.track(plate())), tW = (yield 'big', K.track(T.deckWood())), tN = (yield 'big', K.track(panel())), tS = (yield 'big', K.track(night())), tM = (yield 'big', K.track(mesas())), tC = (yield 'big', K.track(near())), tT = (yield 'big', K.track(track())), rou = (yield 'big', K.track(T.rouletteTop()));
  const V = () => ({ value: new THREE.Vector2() }), sM = V(), sC = V(), sT = V(), ALL = { zone: 'all', noFog: true };
  K.batch('rug', { map: tR, floor: true }).batch('fans', { map: tF, floor: true }).batch('plate', { map: tP, floor: true }).batch('boards', { map: tW, floor: true }).batch('panel', { map: tN })
    .batch('sky', { map: tS, side: THREE.BackSide, ...ALL }).batch('mesa', { map: tM, cut: true, side: THREE.DoubleSide, scroll: sM, ...ALL, origin: [0, 0, 0] }).batch('near', { map: tC, cut: true, side: THREE.DoubleSide, scroll: sC, ...ALL, origin: [0, 0, 0] }).batch('track', { map: tT, scroll: sT, ...ALL })
    .batch('sign', { map: sheet.t }).batch('sym', { map: sym }).batch('leaf', { side: THREE.DoubleSide });
  const { block, wall, step, portal, ceil, bottles, coupe, disc, face, crate } = parts(K);
  yield;

  // ================================================================ outside
  { const pts = []; for (let i = 0; i <= 12; i++) { const a = -.12 + i / 12 * (HP + .12); pts.push([Math.max(0, Math.cos(a)) * 230, Math.sin(a) * 230]); } K.use('sky', () => K.lathe(0, -6, 0, pts, '#ffffff', { seg: 40, glow: .95 })); }
  K.use('mesa', () => { for (const s of [-1, 1]) K.quad([-s * 215, -7, s * 92], [s * 430, 0, 0], [0, 52, 0], 1, 1, '#ffffff', { glow: .92, uvr: s > 0 ? [0, 0, 3.2, 1] : [3.7, 0, .5, 1] }); });
  K.use('near', () => { for (const s of [-1, 1]) K.quad([-s * 200, -2.6, s * 25], [s * 400, 0, 0], [0, 9.6, 0], 1, 1, '#ffffff', { glow: .9, uvr: s > 0 ? [0, 0, 16, 1] : [16.4, 0, .4, 1] }); });
  K.use('track', () => { for (let i = -3; i <= 3; i++) K.quad([-215, -1.9 - Math.abs(i) * .02, i * 26 + 13], [430, 0, 0], [0, 0, -26], 1, 1, i ? '#d8a8b0' : '#ffffff', { glow: .85, uvr: i ? [0, .02, 33, .24] : [0, 0, 33, 1] }); });
  // tunnel: a real tube of rock that the train runs into
  K.batch('tunnel', { origin: [0, 0, 0], side: THREE.DoubleSide, ...ALL }); K.use('tunnel', () => { const L = 190, sec = [[13.4, -2], [14, 4], [12, 9], [7, 12.6], [0, 13.8], [-7, 12.6], [-12, 9], [-14, 4], [-13.4, -2]], n = 38, r = rng(9);
    for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) { const a = sec[k], b = sec[k + 1], x = i * L / n, j = .8 + r() * .4; K.quad([x, a[1], a[0]], [L / n, 0, 0], [0, b[1] - a[1], b[0] - a[0]], 1, 1, mul(i % 2 ? '#3a2244' : '#2e1a3a', j), { glow: 1 }); }
    for (let i = 0; i < 16; i++) for (const s of [-1, 1]) { K.box(6 + i * 12, 4.2, s * 13.2, 1.9, .7, .3, '#ffb04a', { glow: 1, b: .05 }); K.box(6 + i * 12, 2.2, s * 13.5, 7, .5, .1, '#8a4a3a', { glow: 1, b: .02 }); }
    for (const e of [0, L]) { for (let k = 0; k < 8; k++) { const a = sec[k], b = sec[k + 1], o = 1.5; K.quad([e, a[1], a[0]], [0, a[1] * (o - 1) + 1, a[0] * (o - 1)], [0, b[1] - a[1], b[0] - a[0]], 1, 1, k & 1 ? '#c8705a' : '#a8505a', { glow: 1 }); } K.box(e, 13.2, 0, 1.6, 3.4, 3, '#ffcf80', { glow: 1, b: .2 }); } });
  // a signal bridge with lanterns, over in a blink
  K.batch('gantry', { origin: [0, 0, 0], ...ALL }); K.use('gantry', () => { for (const s of [-1, 1]) { K.box(0, -2, s * 13.6, .7, 13.4, .7, '#4a2038', { glow: 1, b: .06 }); K.box(0, 9.4, s * 11.5, .4, 3.4, .4, '#4a2038', { glow: 1, rx: s * .8, b: .04 }); } K.box(0, 11, 0, 1.1, .9, 28, '#4a2038', { glow: 1, b: .08 }); for (let i = 0; i < 7; i++) { K.box(0, 9.5, -9 + i * 3, .8, 1.3, .8, ['#ff6a4a', '#ffcf6a', '#5fe0a0'][i % 3], { glow: 1, b: .12 }); } });
  yield;

  // ================================================================ the body of the train
  block(X0, -HALF - 1, X1, -HALF); block(X0, HALF, X1, HALF + 1); block(X0 - 1, -12, X0, 12); block(X1, -12, X1 + 1, 12); K.colliders.length -= 2; K.colliders.length -= 2;
  for (const [a, b] of [[X0, -25.3], [.3, X1]]) for (const s of [-1, 1]) block(a, s > 0 ? HALF : -HALF - 1, b, s > 0 ? HALF + 1 : -HALF); for (const s of [-1, 1]) K.solid(-12.5, 0, s * (HALF - .1), 25, 1.12, .5);
  block(X0 - 1, -12, X0, 12); block(X1, -12, X1 + 1, 12);
  const GZ = [-4.5, 5, -4.5], GX = [-25, 0, 25]; GX.forEach((x, i) => { const z = GZ[i]; block(x - .3, -HALF, x + .3, z - 2.5); block(x - .3, z + 2.5, x + .3, HALF); block(x - .3, z - 2.5, x + .3, z + 2.5, 3.4); });
  yield;
  const roof = (x0, x1, cols, rib, q = 2.5) => { const sec = [[5.4, -11], [6.7, -7.4], [7.3, -3.6], [8.5, -3.5], [8.6, 3.5], [7.3, 3.6], [6.7, 7.4], [5.4, 11]], n = Math.round((x1 - x0) / q), L = (x1 - x0) / n; for (let i = 0; i < n; i++) for (let k = 0; k < 7; k++) { const a = sec[k], b = sec[k + 1], lit = k === 2 || k === 4; K.quad([x0 + i * L, a[0], a[1]], [L, 0, 0], [0, b[0] - a[0], b[1] - a[1]], 1, 2, lit ? '#3f5ab0' : cols[(i + (k > 3 ? 1 : 0)) % cols.length], { glow: lit ? .5 : 0 }); }
    for (let i = 0; i <= n; i++) { const x = x0 + i * L; for (let k = 0; k < 7; k++) { const a = sec[k], b = sec[k + 1], w = Math.hypot(b[0] - a[0], b[1] - a[1]); K.box(x, (a[0] + b[0]) / 2 - .12, (a[1] + b[1]) / 2, .2, .2, w, rib, { b: .03, gloss: .5, rx: -Math.atan2(b[0] - a[0], b[1] - a[1]) }); } } for (const s of [-1, 1]) { K.box((x0 + x1) / 2, 7.15, s * 3.5, x1 - x0, .22, .3, BR, { b: .05, gloss: .8 }); K.box((x0 + x1) / 2, 5.2, s * 10.85, x1 - x0, .34, .36, BR, { b: .06, gloss: .7 }); } };
  const WT = 4.4, WS = 1.25; // window top and sill
  const sash = (x, w, c, cur) => { for (const s of [-1, 1]) K.box(x + s * (w / 2 + .05), WS - .1, .05, .18, WT - WS + .2, .3, c, { b: .05, gloss: .4 }); K.box(x, WS - .16, .1, w + .5, .16, .46, c, { b: .05, gloss: .5 }); K.box(x, WT, .06, w + .4, .2, .34, c, { b: .05, gloss: .5 }); K.box(x, WS, .0, .09, WT - WS, .1, c, { b: .02, gloss: .5 }); K.box(x, 3.5, .0, w, .08, .1, c, { b: .02, gloss: .5 }); if (cur) for (const s of [-1, 1]) P.curtain(K, x + s * (w / 2 - .1), WS + .1, .24, .8, WT - WS + .1, 3, cur, { amp: .07, gather: .35, side: -s, ny: 4 }); };
  // both long sides of a car. xs: window centres, w: how wide
  const sides = (x0, x1, H, o, xs, w, c, cur) => { for (const s of [-1, 1]) { const m = (x0 + x1) / 2, u = xs.map(x => s < 0 ? x - m : m - x); wall(m, s * HALF, s < 0 ? 0 : Math.PI, x1 - x0, H, { ...o, gaps: u.map(v => [v - w / 2, v + w / 2, WT, WS]) }, () => { for (const v of u) sash(v, w, c, cur); }); } };
  const ends = (x, z, ry, H, o, gz) => wall(x, 0, ry, HALF * 2, H, gz == null ? o : { ...o, gaps: [[(ry > 0 ? -gz : gz) - 2.5, (ry > 0 ? -gz : gz) + 2.5, 3.4]] });
  const badge = c => () => { K.torus(0, .3, 0, .62, .09, GOLD, { stand: true, seg: 22, gloss: .85 }); disc(0, .3, .02, .58, .08, c); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; K.box(Math.cos(a) * .3, .3 + Math.sin(a) * .3 - .03, .08, .56, .07, .05, GOLD, { rz: a, b: .02, gloss: .8 }); } K.ball(0, .3, .1, .16, GOLD, { gloss: .85 }); };
  portal(-25, GZ[0], HP, COP, badge(PLUM)); portal(0, GZ[1], HP, COP, badge(EM)); portal(25, GZ[2], HP, RED, badge(IRON));
  yield;
  // lamps on long rods that swing with the train. One batch a car
  for (let z = 0; z < 4; z++) K.batch('sway' + z, { rig: true, origin: [-37.5 + z * 25, 0, 0], zone: z });
  const swing = (z, x, y, zz, top, c, r = .5, i = 1.3, lr = 7) => { const cx = -37.5 + z * 25; K.use('sway' + z, () => P.pendant(K, x - cx, y, zz, top, c, r)); K.halo(x, y - .05, zz, r * 2.8, '#ffc46a', .35); K.lamp(x, y, zz, lr, '#ffc888', i); };
  // loose carts. They roll from one side to the other when the train leans
  const roll = (name, x, z, amp, w, d, h, fn) => K.mover(name, x, 0, z, (t, o, S) => { o.z = (S?.slide || 0) * amp; }, [0, 0, -amp, 0, 0, amp], (k, solid) => { fn(); solid(0, 0, 0, w, h, d); });
  const LUG = [PAL.red, EM, PAL.orange, '#8a4420', PLUM, PAL.teal, '#c98a2b'];
  const trunk = (x, y, z, w, h, d, i, ry = 0) => K.at(x, y, z, ry, () => { const c = LUG[i % 7]; K.box(0, 0, 0, w, h, d, [mul(c, .6), c], { b: .07, gloss: .15 }); for (const s of [-1, 1]) K.box(s * w * .28, 0, 0, .07, h + .02, d + .02, [WDD, WD], { b: .012 }); K.box(0, h * .62, d / 2, .12, .1, .04, GOLD, { b: .01, gloss: .8 }); });
  const wheels = (w, d) => { for (const a of [-1, 1]) for (const b of [-1, 1]) K.add(three(new THREE.CylinderGeometry(.16, .16, .09, 12)), a * (w / 2 - .2), .16, b * (d / 2 - .06), '#241412', { rz: 0, rx: HP }); };
  const cart = sd => () => { wheels(1.9, 1.2); K.box(0, .26, 0, 1.9, .12, 1.2, BR, { b: .04, gloss: .85 }); trunk(-.42, .38, 0, .95, .56, .9, sd); trunk(.52, .38, .04, .7, .8, .8, sd + 1); trunk(-.4, .94, 0, .74, .36, .6, sd + 2, .12); for (const a of [-1, 1]) K.torus(a * .92, .4, 0, .5, .035, BR, { stand: true, ry: HP, arc: Math.PI, seg: 12, gloss: .85 }); };
  yield 'big';

  // ================================================================ 1. the saloon, x -50..-25
  K.use('rug', () => K.floor(-50, -11, -25, 11, 0, 3.2, '#d8c0c8'));
  const oS = { dado: 1.0, low: PLUM, tex: 'panel', sc: 4.2, tint: '#e8c0c0', base: COPD, rail: COP };
  sides(-50, -25, 5.6, oS, [-46.6, -42.4, -38.2, -34, -29.8], 2.7, COP, '#a8324a'); ends(-25.3, 0, -HP, 8.6, oS, GZ[0]); roof(-50, -25, ['#5a2650', '#6a2e50'], COP);
  yield;
  // the great round window at the back of the train
  { const R = 3.05, cy = 3.75; const s = new THREE.Shape(); s.moveTo(-11, 0); s.lineTo(11, 0); s.lineTo(11, 8.6); s.lineTo(-11, 8.6); s.closePath(); const h = new THREE.Path(); h.absarc(0, cy, R, 0, TAU, true); s.holes.push(h);
    K.at(-50, 0, 0, HP, () => { K.extrude(s, .12, 0, 0, -.1, (x, y) => mix(PLUM, '#7a3050', Math.min(1, y / 8)), { curve: 16 }); K.torus(0, cy, .1, R + .1, .24, COP, { stand: true, seg: 44, tseg: 8, gloss: .85 }); K.torus(0, cy, .16, R + .52, .09, GOLD, { stand: true, seg: 44, gloss: .85 }); for (let i = 0; i < 4; i++) K.box(0, cy - .05, 0, R * 2, .1, .12, COP, { rz: i * Math.PI / 4, b: .03, gloss: .7 }); K.torus(0, cy, .02, 1.1, .07, COP, { stand: true, seg: 28, gloss: .85 }); for (let i = 0; i < 32; i++) { const a = i / 32 * TAU; K.bulb(Math.cos(a) * (R + .34), cy + Math.sin(a) * (R + .34), .24, .07, '#ffc65a', { phase: i / 4 % 1 }); }
      for (const q of [-1, 1]) { P.curtain(K, q * 4.6, .7, .4, 1.7, 6.4, 5, '#a8324a', { amp: .13, gather: .3, side: -q }); K.box(q * 7.6, 1.0, .1, 2.6, 4.6, .16, [COPD, '#8a4a2a'], { b: .06, gloss: .2 }); P.globe(K, q * 7.6, 3.6, .5, .26); K.box(q * 7.6, 3.2, .3, .2, .2, .3, BR, { b: .04, gloss: .8 }); } K.box(0, 7.1, .5, 12, .4, .4, COP, { b: .1, gloss: .6 }); }); }
  yield;
  step(-49.9, -6.6, -45.2, 6.6, .7, 'rug', 2.6, '#c8a0a8', [COPD, COP]); step(-45.2, -5, -44.4, 5, .35, 'rug', 2.6, '#c8a0a8', [COPD, COP]); step(-49.9, 6.6, -45.2, 7.4, .35, 'rug', 2.6, '#c8a0a8', [COPD, COP]); step(-49.9, -7.4, -45.2, -6.6, .35, 'rug', 2.6, '#c8a0a8', [COPD, COP]);
  const sofa = (x, y, z, ry, c, w = 2.6) => K.at(x, y, z, ry, () => { K.box(0, .1, .05, w, .34, 1.0, [mul(c, .45), mul(c, .9)], { b: .13 }); K.box(0, .2, -.42, w + .1, .95, .3, [mul(c, .5), c], { b: .14 }); for (let i = 0; i < 2; i++) K.box((i - .5) * w / 2.1, .4, .08, w / 2.15, .16, .86, mul(c, 1.12), { b: .07 }); for (const s of [-1, 1]) K.box(s * (w / 2 + .02), .1, .05, .32, .66, 1.05, [mul(c, .5), c], { b: .14 }); K.solid(0, 0, -.05, w + .4, .8, 1.15); });
  sofa(-48.9, .7, -3.6, HP, '#c8693a'); sofa(-48.9, .7, 3.6, HP, '#c8693a'); K.drum(-48.6, .7, 0, .5, .62, [WDD, WD], { seg: 16 }); K.drum(-48.6, 1.32, 0, .62, .07, COP, { seg: 20, gloss: .6 }); P.globe(K, -48.6, 1.66, 0, .2); K.solid(-48.6, .7, 0, 1.1, .7, 1.1);
  yield;
  // the bar, with a way round behind it
  K.at(-38.4, 0, -10.96, 0, () => { K.box(0, 0, .3, 8.2, 1.0, .5, [WDD, WD], { b: .05, gloss: .15 }); K.box(0, 1, .32, 8.4, .09, .6, COPD, { b: .03, gloss: .4 }); for (const s of [-2.1, 2.1]) { K.box(s, 1.1, .1, 1.2, 3.2, .14, ['#ff9a4a', '#ffd488'], { glow: .75, b: .03 }); for (let k = 0; k < 2; k++) { K.box(s, 1.95 + k * .9, .3, 1.24, .06, .34, WD, { b: .02 }); bottles(s, 2.01 + k * .9, .3, 5, .23, 5 + k + s * 3 | 0); } bottles(s, 1.09, .34, 5, .23, 20 + s | 0); K.torus(s, 4.3, .16, .66, .07, COP, { stand: true, arc: Math.PI, seg: 18, gloss: .8 }); } K.solid(0, 0, .3, 8.4, 1.1, .7); K.solid(0, 1.1, .1, 8.2, 3.4, .3);
    const Z = 3.5; for (let i = 0; i < 9; i++) { const x = -3.6 + i * .9; K.box(x, .1, Z, .88, .9, .7, [mul(COP, .5), COP], { b: .05, gloss: .15 }); K.torus(x, .56, Z + .37, .24, .035, GOLD, { stand: true, seg: 14, gloss: .8 }); disc(x, .56, Z + .36, .2, .05, i & 1 ? PLUM : RED, { seg: 14 }); } K.box(0, 0, Z, 8.1, .14, .82, BR, { b: .04, gloss: .85 }); K.box(0, .98, Z, 8.4, .12, 1.0, '#3a1820', { b: .05, gloss: .5 }); K.box(0, .14, Z + .52, 8.1, .05, .05, BR, { b: .02, gloss: .85 }); K.solid(0, 0, Z, 8.3, 1.1, .95); for (let i = 0; i < 5; i++) { P.stool(K, -3.2 + i * 1.6, 0, Z + 1.0, i & 1 ? PAL.mustard : RED, .76); if (i & 1) coupe(-3 + i * 1.5, 1.1, Z); } K.bulbLine([[-4, .92, Z + .52], [4, .92, Z + .52]], .3, .035, '#ffc65a'); P.sign(K, 'saloon', 0, 5.15, .5, 2.8, .74, 0, { bulbs: .22 }); K.lamp(0, 3, 2, 7, '#ffb068', 1.6, { shadow: false }); });
  yield;
  const table = (x, z, r, felt, n, sd) => { P.roundTable(K, x, z, r, .92, felt); K.round(x, 0, z, r, .95); for (let i = 0; i < n; i++) { const a = i / n * TAU + sd; P.stool(K, x + Math.cos(a) * (r + .1), 0, z + Math.sin(a) * (r + .1), i & 1 ? COP : PLUM, .7); P.miniChips(K, x + Math.cos(a) * r * .66, .92, z + Math.sin(a) * r * .66, sd * 7 + i | 0); P.card(K, x + Math.cos(a + .3) * r * .5, .9, z + Math.sin(a + .3) * r * .5, -a, i & 1); } coupe(x + .2, .92, z + .1, PAL.mustard); };
  table(-39.4, 2.2, 1.25, PAL.felt, 6, .3); table(-32.2, 6.2, 1.25, '#7a1f3a', 6, 1.3); swing(0, -39.4, 3.7, 2.2, 7.4, COP, .58); swing(0, -32.2, 3.7, 6.2, 6.9, COP, .58); swing(0, -32.4, 3.9, -3.4, 7.2, PLUM, .5, 1.2, 8); swing(0, -45, 4.6, 0, 8.4, COP, .6, 1.4, 9);
  for (let i = 0; i < 5; i++) P.decoSlot(K, -43 + i * .84, 0, 10.3, Math.PI, i); K.solid(-41.3, 0, 10.35, 4.3, 1.85, .8);
  yield;
  // upright piano: shoot it and it plays
  K.at(-27.4, 0, 3.2, -HP, () => K.react('piano', 0, .9, 0, .8, () => { K.box(0, 0, -.1, 1.9, 1.5, .62, ['#3a1420', '#7a2f3a'], { b: .07, gloss: .35 }); K.box(0, 1.48, -.1, 2.04, .1, .74, COP, { b: .04, gloss: .6 }); K.box(0, .7, .36, 1.8, .1, .4, '#3a1420', { b: .03 }); K.box(0, .8, .38, 1.66, .04, .28, '#fffaf0', { b: .01 }); for (let i = 0; i < 14; i++) if (i % 7 !== 2 && i % 7 !== 6) K.box(-.76 + i * .115, .83, .32, .055, .03, .16, PAL.ink, { b: .008 }); K.box(0, .98, .2, 1.3, .4, .03, CR, { b: .01, rx: -.15 }); for (const s of [-1, 1]) { K.box(s * .8, 0, .4, .12, .7, .12, COP, { b: .03 }); K.cyl(s * .6, 1.58, -.05, .05, .3, IRON, { seg: 6 }); } }, { vol: 1 })); K.at(-27.4, 0, 3.2, -HP, () => { K.solid(0, 0, 0, 1.95, 1.55, .95); P.stool(K, 0, 0, 1.0, RED, .5); }); P.globe(K, -27.3, 1.95, 2.6, .15); P.globe(K, -27.3, 1.95, 3.8, .15);
  roll('cartA', -35.6, .6, 2.6, 1.9, 1.2, 1.3, cart(0)); roll('cartB', -29.2, -.8, 2.2, 1.9, 1.2, 1.3, cart(3));
  P.pad(K, -45.6, 9.4, .8, 11, PAL.orange); P.machine(K, -30.4, -10.35, 0, 0, sym);
  for (const [x, z] of [[-47, -8.6], [-47, 8.6], [-27, 8.8], [-28.6, -7.6], [-43, -5]]) K.lamp(x, 4.2, z, 7, '#ff9f6a', .9, { shadow: false });
  yield 'big';

  // ================================================================ 2. the open wagon, x -25..0, nothing above you but the night
  K.use('boards', () => K.floor(-25, -11, 0, 11, 0, 2.8, '#a8a0c8'));
  const oW = { dado: 1.4, low: NAVY, tex: 'panel', sc: 4.2, tint: '#8a90d0', base: IRON, rail: COP, crown: COP };
  ends(-24.7, 0, HP, 8.2, oW, GZ[0]); ends(-.3, 0, -HP, 8.2, oW, GZ[1]);
  for (const [x, f] of [[-24.7, 1], [-.3, -1]]) { K.at(x, 0, 0, f * HP, () => { K.add(three(new THREE.CylinderGeometry(8.2, 8.2, .5, 30, 1, false, HP, Math.PI)), 0, 5.6, -.4, [NAVY, '#3a4a98'], { rx: HP, sy: .5 }); K.torus(0, 8.1, 0, 5.6, .16, COP, { stand: true, arc: Math.PI, seg: 30, sy: .34, gloss: .8 }); if (f < 0) { P.sign(K, 'name', 4, 5.4, .2, 8.4, 1.3, 0, { bulbs: .3 }); } else P.sign(K, 'name', -4.6, 5.4, .2, 8.4, 1.3, 0, { bulbs: .3 }); for (const s of [f > 0 ? 9.2 : -9.2]) { for (let i = 0; i < 16; i++) K.cyl(s, .5 + i * .45, .22, .03, .7, BR, { mid: true, rz: HP, seg: 6, gloss: .8 }); for (const q of [-.35, .35]) K.cyl(s + q, 0, .22, .04, 7.6, BR, { seg: 6, gloss: .8 }); } }); }
  yield;
  // side rails with lanterns
  for (const s of [-1, 1]) { const z = s * 10.8; K.box(-12.5, 0, z, 24.4, .24, .34, IRON, { b: .04, gloss: .3 }); for (const y of [.55, 1.0]) K.box(-12.5, y, z, 24.4, .13, .16, COP, { b: .05, gloss: .8 }); for (let i = 0; i < 9; i++) { const x = -24.2 + i * 2.93; K.box(x, 0, z, .22, 1.16, .3, [IRON, IRL], { b: .05, gloss: .3 }); if (i % 2 === 1) { K.cyl(x, 1.1, z, .05, 1.8, IRON, { seg: 6 }); K.torus(x, 2.9, z - s * .16, .18, .03, IRON, { stand: true, ry: HP, arc: Math.PI, seg: 8 }); P.globe(K, x, 2.7, z - s * .36, .22, '#ffb860', { halo: 5 }); K.lamp(x, 2.9, z - s * .8, 6.4, '#ffa850', 1.35, { shadow: false }); } } }
  for (const [x, z] of [[-19, -4], [-6, 4], [-12.5, 6], [-12.5, -6], [-20, 6], [-4, -6]]) K.lamp(x, 7, z, 11, '#7f9cff', .85, { shadow: false });
  yield;
  // the cargo: one enormous golden die, tied down and not happy about it
  step(-15.6, -2.9, -9.4, 2.9, .35, 'boards', 2.4, '#a890b0', [WDD, '#8a5a3a'], IRON);
  K.at(-12.5, .35, 0, .32, () => { const s = 3.1, o = s / 2 + .01; K.box(0, 0, 0, s, s, s, ['#c8841e', '#ffcf5a'], { b: .34, gloss: .85 }); for (const f of [0, 1, 2, 3]) K.at(0, 0, 0, f * HP, () => { if (f % 2 === 0) { face(0, s * .58, o, 2.3, { ink: '#5a1420' }); K.torus(0, s * .46, o + .02, .62, .1, '#5a1420', { stand: true, arc: Math.PI, rz: f ? 0 : Math.PI, seg: 16 }); } else for (const [a, b] of f === 1 ? [[-.7, .7], [0, 0], [.7, -.7]] : [[-.7, .7], [.7, .7], [-.7, -.7], [.7, -.7], [0, 0]]) disc(a, s / 2 + b, o, .3, .06, '#5a1420', { seg: 18 }); });
    for (const [a, b] of [[-.8, -.8], [.8, .8], [-.8, .8], [.8, -.8], [0, 0]]) K.cyl(a, s, b, .3, .03, '#5a1420', { seg: 18 }); for (const q of [-1, 1]) { K.box(q * 1.02, -.02, 0, .16, s + .1, s + .1, WD, { b: .03 }); K.torus(q * 1.02, .4, s / 2 + .12, .14, .04, IRL, { stand: true, seg: 10, gloss: .7 }); } }); K.solid(-12.5, .35, 0, 3.7, 3.1, 3.1); K.solid(-12.5, .35, 0, 3.0, 3.1, 3.8, { noShadow: true }); K.lamp(-12.5, 6.5, 0, 9, '#ffd08a', 1.3);
  yield;
  // crates to climb and hide behind
  crate(-19.6, 0, 8.2, 1.5, .0, '#a8683a', { mark: RED }); crate(-18.0, 0, 8.6, 1.5, .0, '#8a5a4a', { h: .8 }); crate(-19.6, 1.5, 8.2, 1.0, .3, '#b8783a', { h: .8, mark: PAL.teal }); crate(-5.2, 0, -8.6, 1.6, 0, '#a8683a', { h: 1.5, mark: PAL.teal }); crate(-6.9, 0, -8.6, 1.5, 0, '#8a5a4a', { h: .8 }); crate(-5.2, 0, -7.0, 1.4, 0, '#b8783a', { h: .8, mark: PAL.mustard });
  crate(-20.2, 0, -.6, 1.3, .0, '#a8683a', { h: 1.0, mark: PAL.mustard }); crate(-4.8, 0, .2, 1.3, 0, '#8a5a4a', { h: 1.0, mark: RED }); crate(-16.4, 0, 5.4, 1.2, 0, '#b8783a', { h: 1.0 }); crate(-8.8, 0, -5.4, 1.2, 0, '#a8683a', { h: 1.0, mark: PAL.teal }); K.at(-19.6, .75, 8.97, 0, () => K.use('sign', () => K.quad([-.6, .3, .02], [1.2, 0, 0], [0, .3, 0], 1, 1, '#ffffff', { uvr: K.rects.frag, glow: .3 })));
  yield;
  // raised load deck on the north side, with barrels
  step(-19.6, -10.5, -10.4, -7.4, .7, 'boards', 2.4, '#b0a0c0', [IRON, NAVY], COP); step(-20.4, -10.5, -19.6, -7.4, .35, 'boards', 2.4, '#b0a0c0', [IRON, NAVY], COP); step(-10.4, -10.5, -9.6, -7.4, .35, 'boards', 2.4, '#b0a0c0', [IRON, NAVY], COP);
  const barrel = (x, y, z, c = '#9a5a30') => { K.lathe(x, y, z, [[.4, 0], [.5, .3], [.52, .55], [.5, .8], [.4, 1.1], [.36, 1.1], [0, 1.08]], [mul(c, .6), c], { seg: 14 }); for (const h of [.22, .88]) K.torus(x, y + h, z, .475, .035, IRL, { seg: 14, gloss: .7 }); K.solid(x, y, z, .95, 1.1, .95); }; barrel(-15, .7, -9.9); barrel(-14, .7, -9.9, '#8a3a3a'); barrel(-22.6, 0, -9.4); barrel(-22.6, 0, 2.6, '#8a3a3a'); barrel(-2.2, 0, 9.3); barrel(-3.3, 0, 9.6, '#8a3a3a'); barrel(-9, 0, 9.7); trunk(-17.6, .7, -9.8, 1.2, .8, .8, 1); K.solid(-17.6, .7, -9.8, 1.2, .8, .85);
  for (const [n, x, z] of [['hand0', -17.6, 2.4], ['hand1', -7.4, 1.6]]) { for (const s of [-1, 1]) K.box(x + s * .6, 0, z, .1, .05, 8.4, IRL, { b: .02, gloss: .8 }); roll(n, x, z, 3, 1.7, 1.5, .98, () => { wheels(1.5, 1.5); K.box(0, .26, 0, 1.7, .14, 1.5, [WD, '#a8683a'], { b: .04 }); K.box(0, .4, 0, 1.5, .5, 1.3, [mul(RED, .5), RED], { b: .1, gloss: .15 }); K.box(0, .88, 0, 1.6, .1, 1.4, COP, { b: .04, gloss: .7 }); }); }
  P.pad(K, -21.6, -6.2, .8, 11, PAL.pink); P.pad(K, -3.6, -3.4, .8, 11, PAL.mustard); P.machine(K, -13.2, 10.0, Math.PI, 1, sym);
  yield 'big';

  // ================================================================ 3. the casino car, x 0..25: green, gold, and the floor is a wheel
  K.use('fans', () => K.floor(0, -11, 25, 11, 0, 3.4, '#c8d0c0'));
  const oC = { dado: 1.0, low: EM, tex: 'panel', sc: 4.2, tint: '#7ad0a0', base: EMD, rail: GOLD };
  sides(0, 25, 5.6, oC, [3, 7.7, 12.4, 17.1, 21.8], 2.9, GOLD, '#c9973e'); ends(.3, 0, HP, 8.6, oC, GZ[1]); ends(24.7, 0, -HP, 8.6, oC, GZ[2]); roof(0, 25, ['#0c5040', '#126a52'], GOLD);
  yield;
  { const x = 12.5, R = 4.3; K.cyl(x, 0, 0, R + .1, .34, [EMD, EM], { seg: 48 }); K.torus(x, .33, 0, R + .06, .06, GOLD, { seg: 56, gloss: .85 }); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; K.bulb(x + Math.cos(a) * (R + .12), .17, Math.sin(a) * (R + .12), .055, i & 1 ? '#ffc65a' : '#7fe0b0', { phase: i / 5 % 1 }); }
    K.batch('rtop', { map: rou, origin: [x, .35, 0] }).batch('hub', { rig: true, origin: [x, .35, 0] }); K.use('rtop', () => K.floorDisc(0, 0, R, 0, '#d8d0c8', { gloss: .1, seg: 56 })); K.use('hub', () => { K.lathe(0, 0, 0, [[1.1, 0], [1.05, .14], [.7, .3], [.4, .9], [.3, 1.5], [.56, 1.8], [.32, 2.1], [.2, 2.5], [.36, 2.8], [.2, 3.1], [0, 3.2]], GOLD, { seg: 22, gloss: .9 }); for (let i = 0; i < 4; i++) { const a = i * HP; K.cyl(Math.cos(a) * .9, 1.8, Math.sin(a) * .9, .09, 1.3, GOLD, { seg: 8, mid: true, rz: HP, ry: -a, gloss: .9 }); K.ball(Math.cos(a) * 1.62, 1.8, Math.sin(a) * 1.62, .22, RED, { gloss: .3 }); } K.ball(3.0, .22, .5, .22, CR, { gloss: .4 }); });
    K.round(x, 0, 0, R, .35, { walk: true }); K.solid(x, .35, 0, 1.7, 3.0, 1.7, { noShadow: true });
    // chandelier straight above
    K.use('sway2', () => K.at(0, 6.1, 0, 0, () => { K.cyl(0, 1, 0, .05, 1.6, GOLD, { seg: 7, gloss: .8 }); [[2.2, .2, 14], [1.3, .75, 9]].forEach(([r, y, n], q) => { K.torus(0, y, 0, r, .07, GOLD, { seg: 32, gloss: .9 }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + q; K.cyl(Math.cos(a) * r / 2, y, Math.sin(a) * r / 2, .03, r, GOLD, { seg: 5, mid: true, rz: HP, ry: -a, gloss: .8 }); } for (let i = 0; i < n; i++) { const a = i / n * TAU; K.lathe(Math.cos(a) * r, y - .36, Math.sin(a) * r, [[0, 0], [.09, .12], [.05, .3], [.1, .5]], i & 1 ? '#ffe2a0' : '#8affc8', { seg: 7, glow: .9 }); } }); K.ball(0, -.1, 0, .3, '#ffe2a0', { glow: 1 }); })); K.halo(x, 6.2, 0, 4, '#ffd070', .45); K.lamp(x, 6.2, 0, 14, '#ffe0a0', 1.9); }
  yield;
  for (const x of [5.2, 19.8]) for (const z of [-5.2, 5.4]) { K.drum(x, 0, z, .5, .3, EMD, { seg: 16 }); K.cyl(x, .3, z, .26, 6, (a, y) => mix(GOLD, BRD, Math.sin(y * 9 + a * 6) > 0 ? .1 : .7), { seg: 14, hs: 16, gloss: .6 }); K.lathe(x, 5.7, z, [[.28, 0], [.4, .2], [1.0, .9], [1.05, 1.1]], [GOLD, EM], { seg: 16, gloss: .4 }); K.solid(x, 0, z, .62, 8, .62); K.lamp(x, 4.2, z, 7, '#ffd08a', 1); for (const s of [-1, 1]) { K.box(x + s * .4, 3.5, z, .4, .07, .1, GOLD, { b: .02, gloss: .8 }); P.globe(K, x + s * .62, 3.74, z, .2, '#c8ffd8', { hc: '#8affc0' }); } }
  // north balcony with booths
  step(4.4, -10.9, 20.6, -7.6, .7, 'fans', 2.6, '#a8c0b0', [EMD, EM], GOLD); step(3.6, -10.9, 4.4, -7.6, .35, 'fans', 2.6, '#a8c0b0', [EMD, EM], GOLD); step(20.6, -10.9, 21.4, -7.6, .35, 'fans', 2.6, '#a8c0b0', [EMD, EM], GOLD); step(10.4, -7.6, 14.6, -6.8, .35, 'fans', 2.6, '#a8c0b0', [EMD, EM], GOLD);
  yield;
  for (const x of [7.6, 17.4]) { sofa(x, .7, -10.2, 0, '#c9973e', 2.8); K.at(x, .7, -8.05, 0, () => { K.box(0, 0, 0, 2.6, .86, .22, [EMD, EM], { b: .05 }); K.box(0, .84, 0, 2.7, .1, .32, GOLD, { b: .04, gloss: .8 }); for (let i = 0; i < 5; i++) disc(-1 + i * .5, .44, .12, .16, .04, i & 1 ? RED : GOLD, { seg: 12 }); K.solid(0, 0, 0, 2.7, .95, .34); }); K.lamp(x, 3.4, -9, 5.5, '#ffcf80', 1.1, { shadow: false }); }
  // south side: cashier and card tables
  K.at(12.5, 0, 10.9, Math.PI, () => { K.box(0, 0, .5, 6.4, 1.1, .9, [EMD, EM], { b: .06, gloss: .15 }); K.box(0, 1.08, .55, 6.6, .1, 1.1, '#5a2412', { b: .04, gloss: .4 }); K.box(0, 1.2, .14, 6.2, 2.0, .1, ['#ffb85a', '#e07a2a'], { glow: .7, b: .02 }); for (let i = 0; i <= 22; i++) if (i % 8 !== 3 && i % 8 !== 4) K.cyl(-3.1 + i * .282, 1.18, .5, .03, 2.0, GOLD, { seg: 6, gloss: .85 }); K.box(0, 3.15, .4, 6.6, .24, .7, GOLD, { b: .08, gloss: .8 }); K.solid(0, 0, .5, 6.6, 3.4, 1.1); P.sign(K, 'casino', 0, 4.15, .45, 5.6, .94, 0, { bulbs: .25 }); K.lamp(0, 3, 2.4, 7, '#ffcf80', 1.4, { shadow: false }); });
  yield;
  const half = (x, z, ry, sd) => K.at(x, 0, z, ry, () => { K.box(0, 0, 0, 1.5, .8, .5, [WDD, WD], { b: .06 }); K.add(three(new THREE.CylinderGeometry(1.3, 1.24, .14, 26, 1, false, -HP, Math.PI)), 0, .86, -.4, '#8f2416', { gloss: .2 }); K.add(three(new THREE.CylinderGeometry(1.18, 1.18, .03, 26, 1, false, -HP, Math.PI)), 0, .945, -.4, '#0f7a58'); K.box(0, .8, -.42, 2.6, .16, .18, '#8f2416', { b: .05 }); for (let i = 0; i < 4; i++) { const a = .4 + i * .78; P.miniChips(K, Math.cos(a) * .85, .96, -.4 + Math.sin(a) * .85, sd + i); P.stool(K, Math.cos(a) * 1.6, 0, -.4 + Math.sin(a) * 1.6, i & 1 ? GOLD : EM, .72); } P.card(K, -.2, .965, -.1, .2, 1); P.card(K, .15, .965, -.1, -.1, 0); K.solid(0, 0, .1, 2.6, .98, 1.1); });
  half(4.6, -2.2, HP, 3); half(20.4, 1.2, -HP, 9);
  roll('rackA', 5.4, 1.4, 1.5, 1.7, 1.0, 1.25, () => { wheels(1.7, 1); K.box(0, .28, 0, 1.7, .9, .9, [EMD, EM], { b: .06 }); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) K.cyl(-.62 + i * .31, .42, s * .46, .13, .62, [RED, CR, GOLD, PAL.teal, PAL.orange][i], { seg: 10 }); K.box(0, 1.16, 0, 1.8, .1, 1.0, GOLD, { b: .04, gloss: .8 }); });
  roll('rackB', 18.4, 7.8, 1.2, 1.7, 1.0, 1.25, () => { wheels(1.7, 1); K.box(0, .28, 0, 1.6, .5, .86, BR, { b: .05, gloss: .8 }); K.box(0, .78, 0, 1.7, .08, .96, CR, { b: .03 }); for (const [a, r] of [[-.42, .32], [.36, .26]]) { K.drum(a, .86, 0, r + .08, .03, '#e8e0d0', { seg: 16, gloss: .7 }); K.add(three(new THREE.SphereGeometry(r, 14, 7, 0, TAU, 0, HP)), a, .89, 0, '#f0e6d0', { gloss: .85 }); K.ball(a, .9 + r, 0, .05, GOLD, { gloss: .8 }); } });
  P.pad(K, 2.6, -8.2, .8, 11, PAL.teal); P.pad(K, 22.6, 5.6, .8, 11, PAL.mustard); P.machine(K, 6.2, 10.35, Math.PI, 2, sym);
  for (const [x, z] of [[2.6, 9], [22.6, 8.6], [22.6, -7], [2.6, -5]]) K.lamp(x, 4.4, z, 7, '#ffd890', .9, { shadow: false });
  yield 'big';

  // ================================================================ 4. the engine, x 25..50: black iron, red paint and a fire with a face
  K.use('plate', () => K.floor(25, -11, 50, 11, 0, 3.0, '#e8c8c8'));
  const oE = { dado: 1.0, low: '#6a2430', sc: 4.2, tint: '#6a5a80', base: '#1c1a26', rail: COP };
  { const xs = [29.2, 35, 40.8], w = 4.2; sides(25, 50, 5.6, oE, xs, w, RED, null); } ends(25.3, 0, HP, 8.6, oE, GZ[2]); roof(25, 50, ['#4a4262', '#5a4e70'], RED, 3.125);
  for (const s of [-1, 1]) for (let i = 0; i < 26; i++) K.ball(25.6 + i * .97, .9, s * 10.86, .07, COP, { seg: 6, vseg: 4, gloss: .7 });
  yield;
  // the firebox: a boiler front with eyes, a nose for a valve and a furnace for a mouth
  K.at(49.95, 0, 0, -HP, () => { K.slab(0, 0, -.1, 22, 8.6, .3, ['#5a2a30', '#6a4a78'], { q: 1.4 }); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { K.box(s * (4.7 + (i % 3) * 2.1), .3 + (i / 3 | 0) * 2.4, .1, 1.96, 2.26, .12, [mul(IRL, .6), i % 2 ? IRL : '#7a5a78'], { b: .05, gloss: .15 }); for (const a of [-1, 1]) K.ball(s * (4.7 + (i % 3) * 2.1) + a * .8, .5 + (i / 3 | 0) * 2.4, .18, .07, COP, { seg: 6, vseg: 4 }); } disc(0, 4.2, .5, 4.1, 1.4, [IRON, IRL], { seg: 44, gloss: .25 }); K.torus(0, 4.2, 1.2, 4.05, .22, RED, { stand: true, seg: 48, tseg: 8, gloss: .3 }); K.torus(0, 4.2, 1.24, 3.55, .08, GOLD, { stand: true, seg: 48, gloss: .85 }); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; if (Math.sin(a) < -.75) continue; K.ball(Math.cos(a) * 3.8, 4.2 + Math.sin(a) * 3.8, 1.26, .13, COP, { seg: 8, vseg: 5, gloss: .8 }); }
    for (const s of [-1, 1]) { K.ball(s * 1.3, 5.6, 1.15, 1.0, '#fff4d8', { sz: .35, sy: 1.25, glow: .8 }); K.ball(s * 1.18, 5.4, 1.42, .5, PAL.ink, { sz: .3, sy: 1.25 }); K.ball(s * 1.18 + .16, 5.72, 1.56, .15, '#fffaf0', { sz: .3, glow: 1 }); K.box(s * 1.35, 6.75, 1.3, 1.9, .34, .4, RED, { b: .12, rz: s * -.26 }); K.halo(s * 1.3, 5.6, 1.9, 1.7, '#ffe0a0', .25); }
    K.torus(0, 4.15, 1.35, .46, .13, COP, { stand: true, seg: 20, gloss: .85 }); disc(0, 4.15, 1.35, .3, .3, RED); for (let i = 0; i < 4; i++) K.box(0, 4.1, 1.45, .92, .1, .08, COP, { rz: i * Math.PI / 4, b: .03, gloss: .8 });
    // mouth
    const m = new THREE.Shape(); m.moveTo(-2.7, 3.0); m.bezierCurveTo(-2.4, .4, 2.4, .4, 2.7, 3.0); m.bezierCurveTo(1.6, 2.45, -1.6, 2.45, -2.7, 3.0); K.extrude(m, .2, 0, 0, 1.15, (x, y) => mix('#ffe07a', '#ff5a1a', Math.min(1, Math.abs(x) / 2.6 + (y - 1.2) * .2)), { glow: 1, curve: 14 }); K.extrude(m, .12, 0, -.02, 1.02, COP, { bevel: .2, curve: 14, gloss: .8 }); for (const x of [-1.7, -.85, 0, .85, 1.7]) K.box(x, .95 + Math.abs(x) * .2, 1.4, .14, 1.75, .12, IRON, { b: .04, gloss: .5 });
    K.halo(0, 1.9, 2.0, 4.2, '#ff7a20', .5); K.lamp(0, 2.0, 3.4, 15, '#ff7a2a', 2.4, { shadow: true }); K.solid(0, 0, .6, 8.6, 8.4, 1.7); P.sign(K, 'boss', 0, 8.05, .9, 5, .8, 0, { bulbs: .26 }); });
  yield;
  // stoker's platform
  step(43.6, -5.4, 47.7, 5.4, .7, 'plate', 2.4, '#d0b0a8', ['#1c1a26', RED], COP); step(42.8, -4.2, 43.6, 4.2, .35, 'plate', 2.4, '#d0b0a8', ['#1c1a26', RED], COP); step(43.6, 5.4, 47.7, 6.2, .35, 'plate', 2.4, '#d0b0a8', ['#1c1a26', RED], COP); step(43.6, -6.2, 47.7, -5.4, .35, 'plate', 2.4, '#d0b0a8', ['#1c1a26', RED], COP);
  // great wheels and rods, turning in the side bays
  for (const [i, s] of [[0, -1], [1, 1]]) { const z = s * 9.7; for (const [k, x] of [[0, 32.1], [1, 37.9]]) { K.batch('fly' + i + k, { rig: true, origin: [x, 2.05, z] }); K.use('fly' + i + k, () => { K.torus(0, 0, 0, 1.75, .2, RED, { stand: true, seg: 34, tseg: 8, gloss: .25 }); K.torus(0, 0, 0, 1.98, .09, IRL, { stand: true, seg: 34, gloss: .8 }); for (let q = 0; q < 8; q++) K.box(Math.cos(q * TAU / 8) * .95, Math.sin(q * TAU / 8) * .95 - .09, 0, 1.4, .18, .16, RED, { rz: q * TAU / 8, b: .05 }); disc(0, 0, 0, .5, .4, COP, { gloss: .8 }); disc(.95, 0, -s * .16, .2, .3, GOLD, { gloss: .8 }); K.box(-1.1, -.55, 0, .7, 1.1, .2, '#8a1c14', { b: .1 }); }); K.box(x, 0, z, 1.0, .5, .9, IRON, { b: .08 }); K.solid(x, 0, z, 3.9, 4, .9); }
    K.batch('rod' + i, { rig: true, origin: [35, 2.05, z - s * .36] }); K.use('rod' + i, () => { K.box(0, -.14, 0, 6.3, .28, .14, COP, { b: .06, gloss: .85 }); for (const q of [-2.9, 2.9]) { disc(q, 0, 0, .3, .2, COP, { gloss: .85 }); disc(q, 0, -s * .1, .14, .12, RED, {}); } }); }
  yield 'big';
  // coal, in heaps you can climb
  const coal = (x, z, list, sd) => { const r = rng(sd); for (const [dx, dz, q, h] of list) { K.lathe(x + dx, 0, z + dz, [[q, 0], [q * .9, h * .5], [q * .6, h * .92], [0, h]], ['#14121c', '#38344a'], { seg: 12 }); for (let i = 0; i < 16; i++) { const a = r() * TAU, k = Math.sqrt(r()) * q * .8; K.box(x + dx + Math.cos(a) * k, h * (1 - (k / q) ** 2 * .75) - .1, z + dz + Math.sin(a) * k, .34, .28, .32, ['#1c1a26', '#4a465c'], { b: .08, ry: r() * 6, rx: r(), gloss: .3 }); } K.round(x + dx, 0, z + dz, q * .84, h); } };
  coal(46.4, 9.0, [[0, 0, 1.5, 1.5], [-2.0, .4, 1.2, .85]], 3); coal(46.4, -9.0, [[0, 0, 1.5, 1.5], [-2.0, -.4, 1.2, .85]], 8); coal(29.6, 1.8, [[0, 0, 1.3, .9]], 5);
  for (const [x, z, h] of [[33.4, -3.4, 1.05], [33.4, 4.4, 1.05], [38.6, 1.0, 1.05]]) { K.box(x, 0, z, 1.9, h, 1.3, [IRON, RED], { b: .08, gloss: .15 }); K.box(x, h, z, 2.0, .1, 1.4, COP, { b: .04, gloss: .8 }); for (let i = 0; i < 4; i++) K.ball(x - .72 + i * .48, .55, z + .67, .07, GOLD, { seg: 7, vseg: 4 }); K.solid(x, 0, z, 1.95, h + .08, 1.35); }
  yield;
  // boiler barrels, pipes and gauges
  const pipe = (pts, r, c = COP) => K.tube(pts, r, c, { seg: 9, n: pts.length * 5, gloss: .75 }); for (const s of [-1, 1]) { pipe([[26, 6.1, s * 7.4], [34, 6.2, s * 7.4], [42, 6.1, s * 7.2], [47, 5.6, s * 5], [49, 5, s * 4]], .24); pipe([[26, 5.5, s * 9.2], [38, 5.5, s * 9.2], [45, 5.2, s * 9], [49.4, 4.4, s * 7.6]], .15, RED); for (const x of [30, 36, 42]) K.torus(x, 6.15, s * 7.4, .3, .07, GOLD, { stand: true, ry: HP, seg: 14, gloss: .85 });
    for (const [x, y] of [[44.4, 3.0], [46.4, 3.5], [48.2, 2.7]]) K.at(x, y, s * 10.7, s > 0 ? Math.PI : 0, () => { K.react('globe', 0, 0, .2, .4, () => { K.use('sign', () => K.quad([-.36, -.36, .16], [.72, 0, 0], [0, .72, 0], 1, 1, '#ffffff', { uvr: K.rects.gauge, glow: .8 })); K.halo(0, 0, .4, .8, '#ffd890', .4); }); K.torus(0, 0, .12, .46, .1, GOLD, { stand: true, seg: 22, gloss: .9 }); K.cyl(0, -1.4, .06, .06, 1.0, COP, { seg: 7, gloss: .8 }); }); }
  P.sign(K, 'hot', 41.9, 4.2, -10.6, 2.2, .66, 0, { bulbs: .22 }); K.at(26, 0, 7, 0, () => {});
  for (const [x, z] of [[29.4, -2.6], [36, -.8], [36, 6.4], [41, -6.8]]) swing(3, x, 4.4, z, 7.2, RED, .55, 1.25, 7.5); for (const [x, z] of [[27, 8.6], [27, -8.6], [44, 8], [44, -8]]) K.lamp(x, 4, z, 7, '#ff9050', 1.0, { shadow: false }); for (const [x, z] of [[35, -9], [35, 9]]) K.lamp(x, 4, z - Math.sign(z) * 1.2, 7, '#8aa0ff', .8, { shadow: false });
  roll('coalA', 40.8, 4.6, 1.8, 1.7, 1.3, 1.1, () => { wheels(1.7, 1.3); K.box(0, .3, 0, 1.7, .62, 1.2, [mul(RED, .5), RED], { b: .08, gloss: .15 }); const r = rng(2); for (let i = 0; i < 12; i++) K.box((r() - .5) * 1.2, .8 + r() * .1, (r() - .5) * .8, .34, .28, .32, ['#1c1a26', '#4a465c'], { b: .08, ry: r() * 6, gloss: .3 }); });
  P.pad(K, 31.4, 7.2, .8, 11, PAL.orange); P.pad(K, 40.6, -3.4, .8, 11, PAL.teal); P.machine(K, 26.0, 2.4 + 1.4, HP, 3, sym);
  yield;

  const zones = [
    { name: 'The Saloon', start: { x: -42.8, z: -2.6, yaw: -HP }, spawnPoints: [[-28, -4.6], [-37, 7.4], [-33.4, -4.4], [-28, 7.6], [-47.8, -7.9 + 17], [-42.4, 6.6], [-35.4, -5.2], [-47.4, -9.2], [-34.4, 9.2]] },
    { name: 'The Open Wagon', start: { x: -22.6, z: -3.2, yaw: -HP }, spawnPoints: [[-2.2, 4.4], [-2.2, -6], [-11.4, 7.6], [-22.6, 5.2], [-15.6, -5], [-6, 7.2], [-22.8, 9], [-2.4, -9.2], [-23, .2]] },
    { name: 'The Casino Car', start: { x: 2.4, z: 5, yaw: -HP }, spawnPoints: [[22.6, -4.4], [22.6, 9], [16.6, -5.2], [8.4, -5.2], [2.4, -5.4], [17.4, 5], [9, 7.4], [15.6, 8], [23, -9.4]] },
    { name: 'The Engine', start: { x: 27.6, z: -4.5, yaw: -HP }, spawnPoints: [[41.6, 0 + 1.4], [41.6, -9], [36.4, -5.6], [36, 3.6], [42.2, 8], [30.6, 4.8], [44, 7.2], [28, 9], [42, -6.6]] },
  ];
  const S = ride(0, { lean: 0, slide: 0, dark: 0, tun: 300 }); let ran = -1;
  return {
    bounds: { minX: X0, maxX: X1, minZ: -HALF, maxZ: HALF }, zones, gates: GX.map((x, i) => ({ x, z: GZ[i], w: 5, h: 3.4, axis: 'z' })), playerSpawn: zones[0].start, spawnPoints: zones[0].spawnPoints,
    bg: '#1c1a40', fog: [34, 110], amb: '#b0a2b8', key: '#ffffff', hemi: ['#ffe4c4', '#4a4068', 1.55], dir: ['#ffdcb0', 1.6, [.35, 1, .5]], state: S,
    spins: [{ x: 12.5, z: 0, r: 4.3, y0: .3, y1: .6, w: .32 }],
    live(g, dt, t, S) { // the ride itself: the part you feel
      const was = S.bend, tun = S.inT; ride(t, S); ran = t; const L = S.lean;
      if (was !== undefined && S.bend !== was && S.bend & 1) { g.sfx('w_rush', null, .6, 1.25); g.addShake(.25); }
      if (tun !== undefined && S.inT !== tun) { g.sfx('w_whistle', null, .7); g.after(1.3, () => g.world.id === 'express' && g.sfx('w_rush', null, 1)); }
      if (Math.abs(L) > .02) { const d = L * 1.15 * dt; if (g.player.grounded && !(t - g.player.rode < .1)) g.player.pos.z += d; for (const e of g.enemies) if (e.grounded && !e.dead && !(t - e.rode < .1)) e.pos.z += d; }
      if ((S.clack = (S.clack || 0) - dt) < 0) { S.clack = 1.05; g.sfx('w_rail', null, .7); } S.gan = (S.gan || 0) + dt;
      if ((S.steam = (S.steam || 0) - dt) < 0 && g.walk.here === 3) { S.steam = .5; const s = Math.random() < .5 ? -1 : 1; g.fx.smoke(V0.set(33 + Math.random() * 8, 4.6, s * 8.6), 1); } },
    anim(dt, t, m, c) { if (t - ran > 60 || ran < 0) ride(t + 9, S); const L = S.lean, U = K.uniforms, D = S.dark, d = t * SPEED;
      sM.value.x = d / 134 % 1; sC.value.x = d / 25 % 1; sT.value.x = d / 13 % 1; const lift = 1 - D * .55; U.uAmb.value.multiplyScalar(lift); U.uKey.value.multiplyScalar(1 - D * .12 + D * .16 * Math.sin(t * 38.7));
      m.mesa.rotation.x = -L * .035; m.near.rotation.x = -L * .05; const T = m.tunnel, x = S.tun; T.visible = x < 235 && x > -260; T.position.x = x; if (m.gantry) { const q = (t % 9.5) * 62; m.gantry.position.x = 200 - q; m.gantry.visible = q < 400 && !D; }
      const w = L * .16 + Math.sin(t * 2.1) * .025; for (let i = 0; i < 4; i++) { m['sway' + i] && (m['sway' + i].position.z = w * (i === 2 ? 1.4 : 1)); }
      m.rtop.rotation.y = m.hub.rotation.y = m.rtop.rotation.y + dt * .32; for (const i of [0, 1]) { const a = -t * 5; m['fly' + i + 0].rotation.z = m['fly' + i + 1].rotation.z = a; m['rod' + i].position.x = 35 + Math.cos(a) * .95; m['rod' + i].position.y = 2.05 + Math.sin(a) * .95; } void c; void ceil; },
  };
  yield;
}
const V0 = new THREE.Vector3();
