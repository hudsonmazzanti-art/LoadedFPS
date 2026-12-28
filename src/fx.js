// LOADED effects. Cut-paper 70s shapes, everything pooled, 8 draw calls, motion evaluated on the GPU.
// Calls write a handful of floats and return; nothing here allocates after createFX (first use of a new
// colour string is cached). Notes for callers:
//   fire()/smoke()/sparkle() are single short puffs: call fire() every ~0.08 s while something burns.
//   beam() is one record: for a tracking laser call it each frame with seconds ~0.05.
//   telegraph(x,z,r,sec,y=0) and all other extra trailing args are optional.
import * as THREE from 'three';
import { PAL } from './config.js';
import { Pool } from './fx/pool.js';
import * as S from './fx/shaders.js';
import { createGlyphAtlas, ICON } from './fx/glyphs.js';

const { T, B } = S;
const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const MAX_SHADOWS = 64;

// ---- colour cache: hex string/number -> linear rgb triple, stable references
const colorCache = new Map();
const _c = new THREE.Color();
function col(hex, fallback) {
  if (hex === undefined || hex === null || hex === '') hex = fallback || PAL.mustard;
  let c = colorCache.get(hex);
  if (!c) {
    if (colorCache.size > 512) colorCache.clear();
    _c.set(hex);
    c = new Float32Array([_c.r, _c.g, _c.b]);
    colorCache.set(hex, c);
  }
  return c;
}
const INK = col(PAL.ink), WINE = col(PAL.wine), RED = col(PAL.red), ORANGE = col(PAL.orange), MUSTARD = col(PAL.mustard),
  CREAM = col(PAL.cream), TEAL = col(PAL.teal), PINK = col(PAL.pink), BROWN = col('#a8683c'), TAN = col('#e2b77c'), HOTPINK = col('#ff4f86'), BUTTER = col('#ffd970'), EMBER = col('#ffa04d');
const CONFETTI = [RED, ORANGE, MUSTARD, CREAM, TEAL, PINK];
const CHIP_A = [RED, TEAL, MUSTARD, INK, ORANGE], CHIP_B = [CREAM, CREAM, CREAM, MUSTARD, CREAM];

const ok = (p) => p && Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z);
const num = (v, d) => (Number.isFinite(v) ? v : d);

export function createFX(scene, camera, { quality = 'high' } = {}) {
  const low = quality === 'low';
  const Q = low ? 0.55 : 1;                       // particle count multiplier
  const cap = (n) => Math.round(n * (low ? 0.55 : 1));
  const time = { value: 0 }, flash = { value: 1 };
  let now = 0;
  const cam = new THREE.Vector3();

  const group = new THREE.Group();
  group.name = 'fx'; group.matrixAutoUpdate = false;
  scene.add(group);

  // ---- geometry
  const quad = new THREE.PlaneGeometry(1, 1);
  const ribbon = new THREE.PlaneGeometry(1, 1, 1, 8);
  const chipGeo = new THREE.CylinderGeometry(1, 1, 1, low ? 10 : 14);
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const paperGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const atlas = createGlyphAtlas();

  // ---- pools (renderOrder keeps the transparent layers in a fixed, sensible stack)
  const TELE_SLOTS = 24;
  const shadows = new Pool({ name: 'shadows', geometry: quad, material: S.shadowMaterial(), layout: [['iA', 4]], capacity: MAX_SHADOWS, renderOrder: 1 });
  const ground = new Pool({ name: 'ground', geometry: quad, material: S.spriteMaterial(time, flash, true), layout: S.SPRITE_LAYOUT, capacity: 64, reserved: TELE_SLOTS, renderOrder: 2 });
  const beams = new Pool({ name: 'beams', geometry: ribbon, material: S.beamMaterial(time), layout: S.BEAM_LAYOUT, capacity: cap(192), renderOrder: 5 });
  const sprites = new Pool({ name: 'sprites', geometry: quad, material: S.spriteMaterial(time, flash, false), layout: S.SPRITE_LAYOUT, capacity: cap(720), renderOrder: 6 });
  const chips = new Pool({ name: 'chips', geometry: chipGeo, material: S.solidMaterial(time, 'CHIP'), layout: S.SOLID_LAYOUT, capacity: cap(260) });
  const chunks = new Pool({ name: 'chunks', geometry: boxGeo, material: S.solidMaterial(time), layout: S.SOLID_LAYOUT, capacity: cap(240) });
  const paper = new Pool({ name: 'confetti', geometry: paperGeo, material: S.solidMaterial(time, 'PAPER'), layout: S.SOLID_LAYOUT, capacity: cap(480) });
  const glyphs = new Pool({ name: 'glyphs', geometry: quad, material: S.glyphMaterial(time, atlas.texture), layout: S.GLYPH_LAYOUT, capacity: 360, renderOrder: 20 });
  const near = new Pool({ name: 'near', geometry: quad, material: S.spriteMaterial(time, flash, false), layout: S.SPRITE_LAYOUT, capacity: 48, renderOrder: 9 }); // muzzle flashes: drawn in the gun's own scene, in viewmodel space
  const timed = [ground, beams, sprites, chips, chunks, paper, glyphs, near];
  const all = [shadows, ...timed];
  for (const p of all) if (p !== near) group.add(p.mesh);

  // ---- record writers. Each returns the offset so callers can patch optional fields.
  // sprite fields: 4-6 vel/normal, 11 alpha, 15 param, 20 rot, 21 spin, 22 drag, 23 grav, 24 mode, 25 pull, 26 max screen ratio (<0: no near fade), 27 min screen ratio
  function sp(pool, type, x, y, z, delay, life, s0, s1, a, b, param, pri) {
    const birth = now + delay, o = pool.alloc(birth + life, pri), d = pool.data;
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = birth;
    d[o + 4] = 0; d[o + 5] = 0; d[o + 6] = 0; d[o + 7] = life;
    d[o + 8] = a[0]; d[o + 9] = a[1]; d[o + 10] = a[2]; d[o + 11] = 1;
    d[o + 12] = b[0]; d[o + 13] = b[1]; d[o + 14] = b[2]; d[o + 15] = param;
    d[o + 16] = type; d[o + 17] = s0; d[o + 18] = s1; d[o + 19] = Math.random();
    d[o + 20] = Math.random() * TAU; d[o + 21] = 0; d[o + 22] = 0; d[o + 23] = 0;
    d[o + 24] = 0; d[o + 25] = 0.25; d[o + 26] = 0.3; d[o + 27] = 0;
    return o;
  }
  function move(o, vx, vy, vz, drag, grav) {
    const d = sprites.data;
    d[o + 4] = vx; d[o + 5] = vy; d[o + 6] = vz; d[o + 22] = drag; d[o + 23] = grav;
    return o;
  }
  // velocity-aligned spark
  function streak(x, y, z, vx, vy, vz, delay, life, len, a, b, drag, grav, thin) {
    const o = sp(sprites, T.STREAK, x, y, z, delay, life, len, len * 0.8, a, b, thin);
    move(o, vx, vy, vz, drag, grav);
    sprites.data[o + 24] = 1; sprites.data[o + 27] = 0.007;
    return o;
  }
  function flat(type, x, y, z, delay, life, s0, s1, a, b, param, pri) {
    const o = sp(ground, type, x, y, z, delay, life, s0, s1, a, b, param, pri), d = ground.data;
    d[o + 5] = 1; d[o + 24] = 2;
    return o;
  }
  function rib(ax, ay, az, bx, by, bz, life, w, type, a, b, jag, minK, delay, style = 0) {
    const birth = now + delay, o = beams.alloc(birth + life), d = beams.data;
    d[o] = ax; d[o + 1] = ay; d[o + 2] = az; d[o + 3] = birth;
    d[o + 4] = bx; d[o + 5] = by; d[o + 6] = bz; d[o + 7] = life;
    d[o + 8] = a[0]; d[o + 9] = a[1]; d[o + 10] = a[2]; d[o + 11] = w;
    d[o + 12] = b[0]; d[o + 13] = b[1]; d[o + 14] = b[2]; d[o + 15] = type;
    d[o + 16] = Math.random(); d[o + 17] = jag; d[o + 18] = minK; d[o + 19] = style;
  }
  function solid(pool, x, y, z, vx, vy, vz, delay, life, sx, sy, sz, a, b, grav, bounce, floor) {
    const birth = now + delay, o = pool.alloc(birth + life), d = pool.data;
    d[o] = x; d[o + 1] = Math.max(y, floor + 0.02); d[o + 2] = z; d[o + 3] = birth;
    d[o + 4] = vx; d[o + 5] = vy; d[o + 6] = vz; d[o + 7] = life;
    d[o + 8] = a[0]; d[o + 9] = a[1]; d[o + 10] = a[2]; d[o + 11] = grav;
    d[o + 12] = b[0]; d[o + 13] = b[1]; d[o + 14] = b[2]; d[o + 15] = floor;
    d[o + 16] = sx; d[o + 17] = sy; d[o + 18] = sz; d[o + 19] = bounce;
    d[o + 20] = Math.random() * TAU; d[o + 21] = Math.random() * TAU; d[o + 22] = rnd(7, 16) * (Math.random() < .5 ? -1 : 1); d[o + 23] = Math.random();
  }
  function chip(x, y, z, vx, vy, vz, delay, life, gold) {
    const k = gold ? 2 : (Math.random() * CHIP_A.length) | 0, r = rnd(0.11, 0.14);
    solid(chips, x, y, z, vx, vy, vz, delay, life, r, 0.048, r, CHIP_A[k], CHIP_B[k], 15, 0.48, y < 0 ? y : 0);
  }
  function bit(x, y, z, vx, vy, vz, delay, life, c) {
    const s = rnd(0.07, 0.125);
    solid(paper, x, y, z, vx, vy, vz, delay, life, s, 1, s * rnd(0.5, 1), c, c, 3.1, 0, y < 0 ? y : 0);
  }

  // ---------------------------------------------------------------- whose shot is it: every weapon has its own drawing of a bang, a trail, a hit and what drops out of the side
  // c, d: its own colours, used when no effect was rolled. shape: what flashes and marks a hit. pts: points on the bang. trail: see BEAM_F. drop: chip coin scrap shell cork spark
  const LOOKS = {
    snake: { c: '#37c26f', d: PAL.cream, shape: T.PIPS, n: 1, pts: 7, trail: 1, w: 1.2, drop: 'shell', dc: '#1f9a63' }, penny: { c: '#ff9a4a', d: '#fff0d2', shape: T.COIN, n: 0, pts: 6, trail: 2, w: 1, k: .8, drop: 'coin' },
    double: { c: PAL.red, d: PAL.mustard, shape: T.HOOP, n: 0, pts: 13, trail: 3, w: 1, k: 1.35, drop: 'cork', puff: 2 }, black: { c: '#fff0d2', d: PAL.red, shape: 15, n: 2, pts: 8, trail: 4, w: 1.25, k: .85, drop: 'scrap' },
    roller: { c: '#2ff0e0', d: PAL.cream, shape: T.HOOP, n: 0, pts: 16, trail: 5, w: 1.6, k: 1.2, drop: 'chip' }, craps: { c: PAL.red, d: PAL.cream, shape: T.PIPS, n: 5, pts: 9, trail: 0, k: 1.15, drop: 'chip', puff: 2 },
    pinball: { c: PAL.mustard, d: PAL.red, shape: T.HOOP, n: 0, pts: 5, trail: 0, k: 1, drop: 'spark' }, shoe: { c: PAL.mustard, d: '#fff0d2', shape: T.SHOE, n: 0, pts: 8, trail: 0, k: 1.05, drop: 'spark', puff: 2 }, neon: { c: '#ff5a8c', d: '#2ff0e0', shape: T.HOOP, n: 0, pts: 6, trail: 0, k: .6, drop: '' },
    sword: { c: PAL.cream, d: PAL.mustard, shape: 15, n: 2, pts: 12, trail: 0 }, flick: { c: '#fff0d2', d: PAL.red, shape: 15, n: -1, pts: 7, trail: 0 }, riffle: { c: PAL.mustard, d: PAL.red, shape: 15, n: -1, pts: 7, trail: 0 }, stud: { c: PAL.teal, d: '#fff0d2', shape: 15, n: -1, pts: 7, trail: 0 },
    cut: { c: '#fff0d2', d: PAL.red, shape: 15, n: -1, pts: 11, trail: 0 }, monte: { c: '#37c98a', d: '#fff0d2', shape: 15, n: -1, pts: 6, trail: 0 }, ace: { c: PAL.mustard, d: PAL.red, shape: 15, n: 0, pts: 9, trail: 4, w: 1.2, k: 1, drop: 'scrap' }, rake: { c: PAL.mustard, d: PAL.red, shape: T.HOOP, n: 0, pts: 8, trail: 0 }, pin: { c: PAL.red, d: '#fff0d2', shape: 15, n: -1, pts: 7, trail: 0 }, ring: { c: PAL.teal, d: PAL.red, shape: T.HOOP, n: 0, pts: 8, trail: 0 }, duo: { c: PAL.pink, d: '#fff0d2', shape: 15, n: -1, pts: 7, trail: 0 },
    bones: { c: PAL.red, d: '#fff0d2', shape: T.PIPS, n: 4, pts: 9, trail: 0 }, fistful: { c: '#fff0d2', d: PAL.red, shape: T.PIPS, n: 3, pts: 9, trail: 0 }, boulder: { c: PAL.red, d: PAL.mustard, shape: T.PIPS, n: 5, pts: 11, trail: 0 }, fists: { c: PAL.mustard, d: PAL.red, shape: T.PIPS, n: 2, pts: 9, trail: 0 }, tops: { c: PAL.mustard, d: PAL.red, shape: T.PIPS, n: 3, pts: 8, trail: 0, k: .8 }, sling: { c: PAL.red, d: PAL.mustard, shape: T.PIPS, n: 2, pts: 9, trail: 0 }, yoyos: { c: PAL.red, d: '#fff0d2', shape: T.HOOP, n: 0, pts: 9, trail: 0 }, dominoes: { c: '#fff0d2', d: PAL.red, shape: T.PIPS, n: 4, pts: 9, trail: 0 }, flail: { c: PAL.mustard, d: PAL.red, shape: T.PIPS, n: 5, pts: 9, trail: 0 }, mortar: { c: PAL.mustard, d: PAL.red, shape: T.PIPS, n: 6, pts: 12, trail: 0, k: 1.3, puff: 2 }, cage: { c: PAL.pink, d: '#fff0d2', shape: T.HOOP, n: 0, pts: 8, trail: 0 }, raffle: { c: PAL.teal, d: '#fff0d2', shape: T.HOOP, n: 0, pts: 6, trail: 0 }, dauber: { c: PAL.pink, d: PAL.red, shape: T.HOOP, n: 0, pts: 8, trail: 0 },
    needles: { c: PAL.pink, d: PAL.cream, shape: 15, n: 0, pts: 6, trail: 0 }, handbag: { c: PAL.mustard, d: PAL.red, shape: T.HOOP, n: 0, pts: 11, trail: 0 }, pipe: { c: PAL.teal, d: '#fff0d2', shape: T.HOOP, n: 0, pts: 7, trail: 0 }, stamp: { c: PAL.red, d: '#fff0d2', shape: T.HOOP, n: 0, pts: 8, trail: 0 }, megaphone: { c: PAL.red, d: PAL.cream, shape: T.HOOP, n: 0, pts: 12, trail: 0 }, trolley: { c: '#c06a26', d: '#fff0d2', shape: T.HOOP, n: 0, pts: 5, trail: 0 }, cat: { c: '#e8923a', d: '#fff0d2', shape: 15, n: 0, pts: 7, trail: 0 },
  };
  for (const k in LOOKS) { const L = LOOKS[k]; L.ca = col(L.c); L.cb = col(L.d); L.dc = L.dc ? col(L.dc) : RED; }
  let LK = null, hitT = -1, hitN = 0; const PLAIN = col(PAL.cream);
  let tip = null; const TP = new THREE.Vector3();
  function look(id, vm) { LK = LOOKS[id] || null; tip = vm ? vm.muzzle : null; const host = vm && vm.root.parent; if (host && near.mesh.parent !== host) host.add(near.mesh); if (tip && near.count) { const x = TP.x, y = TP.y, z = TP.z, D = near.data; tip.getWorldPosition(TP); for (let i = 0, o = 0; i < near.count; i++, o += near.stride) { D[o] += TP.x - x; D[o + 1] += TP.y - y; D[o + 2] += TP.z - z; } near.mark(0, near.count); } } // the flash rides the barrel through the kick
  const mark = (L, x, y, z, delay, life, s0, s1, c, d) => { const n = L.shape === 15 && L.n < 0 ? (Math.random() * 4) | 0 : L.n; return sp(sprites, L.shape, x, y, z, delay, life, s0, s1, c, L.shape === T.PIPS ? (c === CREAM || c === PLAIN ? RED : CREAM) : d, n); };
  /** what falls out of the side of the weapon in hand. at: where, side: unit vector to the right, floor: ground height */
  function eject(id, at, side, floor = 0) {
    const L = LOOKS[id]; if (!L || !L.drop || !ok(at) || !ok(side)) return; const x = at.x, y = at.y, z = at.z, n = L.drop === 'cork' ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const v = rnd(.9, 1.6), vx = side.x * v + rnd(-.25, .25), vz = side.z * v + rnd(-.25, .25), vy = rnd(1.5, 2.3), k = L.drop;
      if (k === 'scrap') { const o = sp(sprites, 15, x, y, z, 0, .42, .016, .024, Math.random() < .5 ? RED : INK, CREAM, (Math.random() * 4) | 0); move(o, vx, vy, vz, 1.5, 6); sprites.data[o + 21] = rnd(-9, 9); sprites.data[o + 25] = 0; sprites.data[o + 26] = -.05; solid(paper, x, y, z, vx * .7, vy, vz * .7, 0, .9, .055, 1, .078, CREAM, CREAM, 3.1, 0, floor); }
      else if (k === 'coin' || k === 'chip') { const o = sp(sprites, T.COIN, x, y, z, 0, .40, .020, .021, k === 'coin' ? BROWN : RED, k === 'coin' ? MUSTARD : CREAM, 0); move(o, vx, vy, vz, .6, 9); sprites.data[o + 25] = 0; sprites.data[o + 26] = -.06; }
      else if (k === 'spark') { const o = streak(x, y, z, vx * 2, vy, vz * 2, 0, .2, .05, MUSTARD, CREAM, 2, 8, .3); sprites.data[o + 25] = 0; sprites.data[o + 26] = -.1; sprites.data[o + 27] = 0; }
      else { const s = k === 'cork' ? .019 : .016; solid(chunks, x, y, z, vx, vy, vz, 0, .8, s, s * 1.7, s, L.dc, INK, 12, .45, floor); }
    }
  }

  // ---------------------------------------------------------------- effects
  function tracer(from, to, colorHex, width = 1) {
    if (!ok(from) || !ok(to)) return;
    const c = col(colorHex); const L = LK && Math.hypot(from.x - cam.x, from.y - cam.y, from.z - cam.z) < 1.8 ? LK : null;
    if (L) { const w = num(width, 1) * (L.w || 1); rib(from.x, from.y, from.z, to.x, to.y, to.z, 0.12, 0.024 * w, B.TRACER, c === PLAIN ? L.ca : c, CREAM, 0, 0.0029 * Math.min(w, 2), 0, L.trail); return; }
    rib(from.x, from.y, from.z, to.x, to.y, to.z, 0.12, 0.022 * num(width, 1), B.TRACER, c, CREAM, 0, 0.0026 * Math.min(num(width, 1), 2), 0);
  }

  function muzzle(pos, dir, colorHex, size = 1) {
    if (!ok(pos)) return;
    const c = col(colorHex); size = num(size, 1);
    let dx = 0, dy = 0, dz = 0;
    if (ok(dir)) { const l = Math.hypot(dir.x, dir.y, dir.z); if (l > 1e-5) { dx = dir.x / l; dy = dir.y / l; dz = dir.z / l; } }
    // first-person flashes sit 0.7 m from the eye; across the room they need to be bigger to read
    const dist = Math.hypot(pos.x - cam.x, pos.y - cam.y, pos.z - cam.z);
    const s = size * (0.076 + 0.03 * Math.min(dist, 14)), d = sprites.data;
    if (LK && tip && dist < 1.8) { // drawn for the eye behind the gun: it blooms round the barrel and stays under the crosshair
      const L = LK, q = c === PLAIN ? L.ca : c, S0 = Math.min(.088, (L.k || 1) * (.050 + .022 * Math.min(size, 1.5))), D = near.data, put = (type, life, delay, s0, s1, a, b, n, pull) => { const o = sp(near, type, TP.x, TP.y + up, TP.z - .02, delay, life, s0, s1, a, b, n); D[o + 25] = pull; D[o + 26] = -.2; return o; };
      tip.getWorldPosition(TP); const S1 = S0 * Math.min(1, -TP.z / 1.05), up = TP.z * (TP.z > -.95 ? .21 : .126) - TP.y; put(T.BANG, .075, 0, S1 * .80, S1 * 1.18, q, CREAM, L.pts, .16); put(T.DASHES, .12, 0, S1, S1 * 1.55, L.cb, CREAM, L.pts, .15);
      const hoop = L.shape === T.HOOP; let o = put(L.shape, .17, .014, S1 * .35, S1 * (hoop ? 1.4 : .60), hoop ? L.cb : q, L.shape === T.PIPS ? (q === CREAM ? RED : CREAM) : L.cb, L.shape === 15 && L.n < 0 ? (Math.random() * 4) | 0 : L.n, .18); D[o + 20] = rnd(-.35, .35); if (!hoop) { D[o + 4] = rnd(-.6, .6); D[o + 5] = -.15; D[o + 22] = 3; }
      if (L.puff && size > .7) for (let i = 0; i < L.puff; i++) { o = put(T.PUFF, .32, .03 + i * .02, S1 * .25, S1 * .62, TAN, CREAM, 0, .12); D[o + 4] = (i ? 1 : -1) * rnd(.25, .55); D[o + 5] = .05; D[o + 22] = 4; }
      return;
    }
    let o = sp(sprites, T.STAR, pos.x + dx * s * .3, pos.y + dy * s * .3, pos.z + dz * s * .3, 0, 0.085, s * 0.8, s * 1.25, c, CREAM, 7);
    d[o + 25] = 0; d[o + 26] = -0.2;
    if (dx || dy || dz) {
      for (let i = 0; i < 3; i++) {
        const j = i ? 0.55 : 0.12, v = i ? rnd(4, 8) : 5;
        o = streak(pos.x, pos.y, pos.z, (dx + rnd(-j, j)) * v, (dy + rnd(-j, j) + (i ? .15 : 0)) * v, (dz + rnd(-j, j)) * v, 0, i ? 0.14 : 0.075, s * (i ? 0.45 : 1.5), c, i ? MUSTARD : CREAM, 3, 0, i ? 0.22 : 0.3);
        d[o + 25] = 0; d[o + 26] = -0.2; d[o + 27] = 0;
      }
    }
  }

  function impact(pos, normal, colorHex) {
    if (!ok(pos)) return;
    const c = col(colorHex);
    let nx = 0, ny = 1, nz = 0;
    if (ok(normal)) { const l = Math.hypot(normal.x, normal.y, normal.z); if (l > 1e-5) { nx = normal.x / l; ny = normal.y / l; nz = normal.z / l; } }
    const x = pos.x + nx * .04, y = pos.y + ny * .04, z = pos.z + nz * .04;
    if (LK) { // a small inked whack with the weapon's own mark in it; a pellet storm only draws the first few
      if (now - hitT > .05) { hitT = now; hitN = 0; } if (hitN++ > 3) return; const L = LK, q = c === PLAIN ? L.ca : c, d = sprites.data; let o = sp(sprites, T.BANG, x, y, z, 0, .11, .10, .20, q, CREAM, L.pts); d[o + 27] = .013; o = sp(sprites, T.DASHES, x, y, z, 0, .17, .16, .33, q, CREAM, 7); d[o + 27] = .020;
      if (hitN < 3) { o = mark(L, x, y, z, .03, .30, .06, L.shape === T.HOOP ? .24 : .12, q, L.cb); d[o + 27] = .010; d[o + 20] = rnd(-.4, .4); if (L.shape !== T.HOOP) { move(o, nx * 1.2 + rnd(-.8, .8), 1.7, nz * 1.2 + rnd(-.8, .8), 2, 7); d[o + 21] = rnd(-5, 5); } }
      for (let i = 0; i < (low ? 1 : 2); i++) { const v = rnd(2.4, 4.6); streak(x, y, z, (nx + rnd(-.8, .8)) * v, (ny + rnd(-.4, .9)) * v, (nz + rnd(-.8, .8)) * v, 0, rnd(.14, .24), rnd(.1, .15), i & 1 ? q : MUSTARD, CREAM, 2, 9, .22); } return;
    }
    let o = sp(sprites, T.STAR, x, y, z, 0, 0.16, 0.12, 0.27, c, CREAM, 8);
    sprites.data[o + 27] = 0.016;
    const n = low ? 3 : 5;
    for (let i = 0; i < n; i++) {
      const v = rnd(2.4, 5.5);
      streak(x, y, z, (nx + rnd(-.8, .8)) * v, (ny + rnd(-.6, .9)) * v, (nz + rnd(-.8, .8)) * v, 0, rnd(.16, .3), rnd(.1, .17), i & 1 ? c : MUSTARD, CREAM, 2, 9, 0.2);
    }
    o = sp(sprites, T.PUFF, x, y, z, 0.03, 0.34, 0.06, 0.17, TAN, CREAM, 0);
    move(o, nx * 1.2, ny * 1.2 + .3, nz * 1.2, 4, 0);
  }

  function explosion(pos, radius, colorHex) {
    if (!ok(pos)) return;
    const R0 = Math.min(Math.max(num(radius, 2), 0.3), 12), R = R0 * Math.min(1, .22 + Math.hypot(pos.x - cam.x, pos.y - cam.y, pos.z - cam.z) / (R0 * 2.2 + 2)), // right on top of you it is drawn small: the floor ring still shows its true size
      c = col(colorHex, PAL.orange), x = pos.x, y = pos.y, z = pos.z, d = sprites.data;
    // puffs first so the star prints over them
    let n = Math.ceil(7 * Q);
    for (let i = 0; i < n; i++) {
      const a = (i + Math.random() * .7) / n * TAU, v = R * rnd(1.5, 2.4), dark = i % 3 === 0;
      const o = sp(sprites, T.PUFF, x + Math.cos(a) * R * .15, y + rnd(-.05, .2) * R, z + Math.sin(a) * R * .15, 0.03, rnd(.5, .78), R * .12, R * rnd(.24, .34), dark ? WINE : (i % 3 === 1 ? RED : c), dark ? RED : MUSTARD, 0);
      move(o, Math.cos(a) * v, rnd(.2, 1.1) * R, Math.sin(a) * v, 4.2, 0);
      d[o + 21] = rnd(-1.5, 1.5); d[o + 26] = 0.2;
    }
    let o = sp(sprites, T.STAR, x, y, z, 0, 0.4, R * .42, R * .92, WINE, RED, 13);
    d[o + 21] = .8; d[o + 25] = .3;
    const rot = d[o + 20];
    o = sp(sprites, T.STAR, x, y, z, 0, 0.32, R * .36, R * .74, c, MUSTARD, 11);
    d[o + 20] = rot + .2; d[o + 21] = -.8; d[o + 25] = .35; d[o + 26] = .25;
    o = sp(sprites, T.STAR, x, y, z, 0, 0.17, R * .3, R * .42, MUSTARD, CREAM, 9);
    d[o + 25] = .4; d[o + 26] = .15;
    n = Math.ceil(10 * Q);
    for (let i = 0; i < n; i++) {
      const a = (i + Math.random() * .5) / n * TAU, e = rnd(-.15, .9), v = R * rnd(4.5, 7);
      streak(x, y, z, Math.cos(a) * v, e * v, Math.sin(a) * v, 0, rnd(.24, .42), R * rnd(.12, .2), i & 1 ? MUSTARD : c, CREAM, 4.5, 6, .2);
    }
    n = Math.ceil(8 * Q);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = rnd(1.2, 2.4) * Math.sqrt(R), s = rnd(.05, .11) * Math.min(1.4, .6 + R * .2);
      solid(chunks, x, y, z, Math.cos(a) * v, rnd(3, 6.5), Math.sin(a) * v, 0, rnd(.9, 1.4), s, s * .8, s * 1.4, i % 3 ? INK : c, INK, 15, .42, 0);
    }
    if (y < R) { _r.x = x; _r.y = y < .5 ? y : 0; _r.z = z; ring(_r, R0, c, .38); }   // honest radius on the floor
  }

  const _r = { x: 0, y: 0, z: 0 };
  function ring(pos, radius, colorHex, seconds = .5) {
    if (!ok(pos)) return;
    const R = Math.max(num(radius, 1), .05), life = Math.max(num(seconds, .5), .05), c = colorHex instanceof Float32Array ? colorHex : col(colorHex);
    flat(T.RING, pos.x, pos.y + .02, pos.z, 0, life, R * .25, R, c, CREAM, .26);
  }

  function chipBurst(pos, count) {
    if (!ok(pos)) return;
    const n = Math.min(Math.max(num(count, 8) | 0, 0), 48) * Q;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = rnd(.8, 2.9);
      chip(pos.x, pos.y, pos.z, Math.cos(a) * v, rnd(3.2, 6.6), Math.sin(a) * v, Math.random() * .04, rnd(1.1, 1.7), false);
    }
    if (n > 0) sparkle(pos, PAL.mustard);
  }

  function enemyPop(pos, height, palette) {
    if (!ok(pos)) return;
    const h = Math.min(Math.max(num(height, 1.7), .3), 8), k = Math.sqrt(h / 1.8), x = pos.x, z = pos.z, y = pos.y, my = y + h * .55, d = sprites.data;
    const pl = palette && palette.length ? palette : null;
    const c0 = pl ? col(pl[0]) : RED, c1 = pl ? col(pl[1 % pl.length]) : MUSTARD;
    let n = Math.ceil(4 * Q) + 1;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + Math.random();
      const o = sp(sprites, T.PUFF, x, y + h * rnd(.15, .7), z, .02, rnd(.42, .6), .14 * k, .36 * k, i & 1 ? TAN : c0, CREAM, 0);
      move(o, Math.cos(a) * 2.6 * k, rnd(0, 1.4), Math.sin(a) * 2.6 * k, 4, 0); d[o + 26] = .16;
    }
    let o = sp(sprites, T.STAR, x, my, z, 0, .34, h * .5, h * .74, c0, c1, 12); d[o + 25] = .5; d[o + 26] = .24;
    o = sp(sprites, T.STAR, x, my, z, 0, .17, h * .36, h * .46, MUSTARD, CREAM, 8); d[o + 25] = .6; d[o + 26] = .15;
    o = sp(sprites, T.RING, x, my, z, .02, .34, h * .4, h * .95, CREAM, c1, .15); d[o + 25] = 1; d[o + 26] = .36;
    n = Math.ceil(15 * Q * Math.min(k, 2));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = rnd(1.2, 4) * k, f = i / n, s = rnd(.1, .23) * k, c = pl ? col(pl[i % pl.length]) : CONFETTI[i % 6];
      solid(chunks, x + Math.cos(a) * .2 * k, y + h * (.1 + .85 * f), z + Math.sin(a) * .2 * k, Math.cos(a) * v, rnd(1.5, 5.5), Math.sin(a) * v, 0, rnd(1, 1.6), s, s * rnd(.4, .9), s * rnd(.8, 1.5), c, c, 15, .45, y);
    }
    n = Math.ceil(7 * Q * Math.min(k, 2));
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = rnd(1, 2.8); chip(x, my, z, Math.cos(a) * v, rnd(3.5, 6.5), Math.sin(a) * v, 0, rnd(1.1, 1.6), false); }
    n = Math.ceil(16 * Q * Math.min(k, 2));
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = rnd(1.5, 6) * k; bit(x, my, z, Math.cos(a) * v, rnd(2, 8), Math.sin(a) * v, 0, rnd(1.3, 2.1), pl && i & 1 ? col(pl[i % pl.length]) : CONFETTI[(Math.random() * 6) | 0]); }
    // a hand of suits flies out
    for (let i = 0; i < 4; i++) {
      const a = (i + rnd(.2, .8)) / 4 * TAU, red = i < 2;
      o = sp(sprites, T.SUIT, x, my, z, .02, rnd(.65, .85), .1, .19 * k, red ? RED : INK, CREAM, i);
      move(o, Math.cos(a) * 3.2 * k, rnd(2.6, 4.4), Math.sin(a) * 3.2 * k, 2.2, 7);
      d[o + 20] = rnd(-.4, .4); d[o + 21] = rnd(-3, 3); d[o + 27] = .011;
    }
  }

  function coinFountain(pos, seconds = 2) {
    if (!ok(pos)) return;
    const s = Math.min(Math.max(num(seconds, 2), .1), 8), n = Math.min(Math.ceil(30 * s * Q), Math.floor(chips.cap * .55));
    for (let i = 0; i < n; i++) {
      const t = (i + Math.random()) / n * s, a = Math.random() * TAU, v = rnd(.5, 1.9);
      chip(pos.x, pos.y, pos.z, Math.cos(a) * v, rnd(5.2, 7.8), Math.sin(a) * v, t, 1.5, i % 3 !== 0);
      if (i % 5 === 0) {
        const o = sp(sprites, T.SPARK, pos.x + rnd(-.7, .7), pos.y + rnd(.3, 1.7), pos.z + rnd(-.7, .7), t, .35, .1, .2, MUSTARD, CREAM, 0);
        sprites.data[o + 20] = 0;
      }
    }
    let o = sp(sprites, T.STAR, pos.x, pos.y + .1, pos.z, 0, .3, .25, .7, MUSTARD, CREAM, 12); sprites.data[o + 26] = .2;
  }

  function shockArc(from, to) {
    if (!ok(from) || !ok(to)) return;
    rib(from.x, from.y, from.z, to.x, to.y, to.z, .28, .085, B.ARC, MUSTARD, CREAM, 1, .012, 0);
    let o = sp(sprites, T.STAR, to.x, to.y, to.z, 0, .18, .12, .3, MUSTARD, CREAM, 6); sprites.data[o + 25] = .5; sprites.data[o + 27] = .014;
    for (let i = 0; i < 3; i++) streak(to.x, to.y, to.z, rnd(-4, 4), rnd(-1, 4), rnd(-4, 4), 0, .22, .13, MUSTARD, CREAM, 3, 6, .22);
  }

  function fire(pos, scale = 1) {
    if (!ok(pos)) return;
    const s = Math.min(Math.max(num(scale, 1), .1), 6), d = sprites.data;
    for (let i = 0; i < 2; i++) {
      const o = sp(sprites, T.FLAME, pos.x + rnd(-.2, .2) * s, pos.y + rnd(0, .12) * s, pos.z + rnd(-.2, .2) * s, i * .03, rnd(.32, .5), .18 * s, rnd(.3, .44) * s, i ? RED : ORANGE, i ? ORANGE : BUTTER, 0);
      move(o, 0, rnd(.7, 1.3) * s, 0, 0, 0); d[o + 20] = rnd(-.15, .15); d[o + 25] = .4; d[o + 26] = .14;
    }
    streak(pos.x + rnd(-.2, .2) * s, pos.y + .2 * s, pos.z + rnd(-.2, .2) * s, rnd(-.5, .5), rnd(1.5, 2.6) * s, rnd(-.5, .5), .05, .4, .07 * s, ORANGE, BUTTER, .5, -1, .45);
  }

  function smoke(pos, scale = 1) {
    if (!ok(pos)) return;
    const s = Math.min(Math.max(num(scale, 1), .1), 6);
    for (let i = 0; i < 3; i++) {
      const o = sp(sprites, T.PUFF, pos.x + rnd(-.12, .12) * s, pos.y + rnd(0, .1) * s, pos.z + rnd(-.12, .12) * s, i * .05, rnd(.7, 1), .1 * s, rnd(.24, .36) * s, i ? TAN : BROWN, CREAM, 0);
      move(o, rnd(-.35, .35) * s, rnd(.7, 1.2) * s, rnd(-.35, .35) * s, 1.2, 0); sprites.data[o + 21] = rnd(-.8, .8); sprites.data[o + 26] = .15;
    }
  }

  function sparkle(pos, colorHex) {
    if (!ok(pos)) return;
    const c = col(colorHex);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU + rnd(-.3, .3), v = rnd(.7, 2);
      const o = sp(sprites, T.SPARK, pos.x, pos.y, pos.z, i * .025, rnd(.32, .5), .06, rnd(.1, .19), i % 3 === 2 ? CREAM : c, CREAM, 0);
      move(o, Math.cos(a) * v, Math.sin(a) * v + .5, Math.sin(a * 1.7) * v * .6, 3, 0);
      sprites.data[o + 20] = 0; sprites.data[o + 21] = rnd(-1.5, 1.5); sprites.data[o + 27] = .01;
    }
  }

  function telegraph(x, z, radius, seconds, y = 0, colorHex) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    const R = Math.max(num(radius, 1), .1), c = col(colorHex, PAL.red);
    const o = flat(T.TELE, x, num(y, 0) + .015, z, 0, Math.max(num(seconds, 1), .05), R, R, c, CREAM, 0, true);
    ground.data[o + 20] = 0;
  }

  function beam(from, to, colorHex, seconds = .3, width = .12) {
    if (!ok(from) || !ok(to)) return;
    rib(from.x, from.y, from.z, to.x, to.y, to.z, Math.max(num(seconds, .3), .03), Math.max(num(width, .12), .005) * .5, B.BEAM, col(colorHex, PAL.red), CREAM, 0, .0032, 0);
  }

  // Speed lines hugging the edge of the view, fixed to the camera. The middle stays clear.
  function dashLines(amount = 1) {
    const n = Math.round(22 * Math.min(num(amount, 1), 1.5) * (low ? .7 : 1));
    const aspect = Math.min(Math.max(camera.aspect || 1, .4), 2.4), th = 1 / (camera.projectionMatrix.elements[5] || 1.43);
    for (let i = 0; i < n; i++) {
      const a = (i + Math.random() * .8) / n * TAU, cx = Math.cos(a) * th * aspect, cy = Math.sin(a) * th;
      const r0 = rnd(.72, .86), r1 = 1.5, far = 1;
      rib(cx * r0 * far, cy * r0 * far, -far, cx * r1 * far, cy * r1 * far, -far, rnd(.16, .28), rnd(.009, .018), B.LINE, CREAM, CREAM, 0, 0, Math.random() * .07);
    }
  }

  function confetti(pos, count) {
    if (!ok(pos)) return;
    const n = Math.min(Math.max(num(count, 40) | 0, 0), 240) * Q;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = Math.sqrt(Math.random()) * 7;
      bit(pos.x, pos.y, pos.z, Math.cos(a) * v, rnd(4, 12.5), Math.sin(a) * v, Math.random() * .09, rnd(1.9, 3), CONFETTI[i % 6]);
    }
  }

  // ---------------------------------------------------------------- numbers and text
  // Rapid hits near the same spot share a cluster; each number takes the lowest free lane of a staggered column,
  // so streams stack like bricks instead of piling up. A lane is held for as long as the number is legible.
  // Crits keep clusters of their own because they are bigger. Everything is in em so spacing holds at any distance.
  const LANES = 12, CLUSTERS = 20, CRIT_FROM = 14;
  const cl = new Float32Array(CLUSTERS * 4);       // x,y,z,last use
  const laneT = new Float32Array(CLUSTERS * LANES);
  const laneX = [0, .5, -.5, 0, 1, -1, .5, -.5, 1.5, 1.5, 0, 1];     // times the run's width
  const laneY = [0, 1, 1, 2, 2, 2, 3, 3, 1, 3, 4, 0];
  const buf = new Uint8Array(40);
  const digits = new Uint8Array(12);
  let hitC = 0;                                    // cluster the last pickLane landed in

  function resetLanes() { cl.fill(0); for (let i = 0; i < CLUSTERS; i++) cl[i * 4 + 3] = -99; laneT.fill(-99); }
  resetLanes();

  function pickLane(p, hold, crit) {
    let best = -1, old = 0, oldT = Infinity;
    for (let i = crit ? CRIT_FROM : 0, e = crit ? CLUSTERS : CRIT_FROM; i < e; i++) {
      const o = i * 4, dx = cl[o] - p.x, dy = cl[o + 1] - p.y, dz = cl[o + 2] - p.z;
      if (now - cl[o + 3] < .9 && dx * dx + dy * dy + dz * dz < 2.2) { best = i; break; }
      if (cl[o + 3] < oldT) { oldT = cl[o + 3]; old = i; }
    }
    if (best < 0) { best = old; for (let j = 0; j < LANES; j++) laneT[best * LANES + j] = -99; cl[best * 4] = p.x; cl[best * 4 + 1] = p.y; cl[best * 4 + 2] = p.z; }
    cl[best * 4 + 3] = now;
    let lane = 0, soon = Infinity;
    for (let j = 0; j < LANES; j++) {
      const t = laneT[best * LANES + j];
      if (t <= now) { lane = j; break; }
      if (t < soon) { soon = t; lane = j; }
    }
    laneT[best * LANES + lane] = now + hold;
    hitC = best * 4;
    return lane;
  }

  function glyphRun(n, x, y, z, ox, oy, life, size, top, bottom, kind, rise, tilt, stagger, extra) {
    const tb = atlas.table, d = glyphs.data;
    let w = 0;
    for (let i = 0; i < n; i++) w += tb[buf[i] * 6 + 5];
    let cx = -w / 2;
    for (let i = 0; i < n; i++) {
      const g = buf[i] * 6, adv = tb[g + 5];
      if (tb[g + 4] > 0) {
        const o = glyphs.alloc(now + life);
        d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = now;
        d[o + 4] = cx + adv / 2; d[o + 5] = oy; d[o + 6] = tb[g + 4]; d[o + 7] = life;
        d[o + 8] = tb[g]; d[o + 9] = tb[g + 1]; d[o + 10] = tb[g + 2]; d[o + 11] = tb[g + 3];
        d[o + 12] = top[0]; d[o + 13] = top[1]; d[o + 14] = top[2]; d[o + 15] = size;
        d[o + 16] = bottom[0]; d[o + 17] = bottom[1]; d[o + 18] = bottom[2]; d[o + 19] = kind + Math.min((w / 2 + .15) / 64, .99);
        d[o + 20] = rise; d[o + 21] = tilt; d[o + 22] = i * stagger; d[o + 23] = ox + extra;
      }
      cx += adv;
    }
  }

  const WORD = .8;
  let dnT = 0, dnN = 0;
  function damageNumber(pos, amount, kind = 'normal') {
    { const t = performance.now(); if (t - dnT > 300) { dnT = t; dnN = 0; } if (++dnN > (kind === 'crit' ? 3 : 2)) return; } // a big blast shows a few numbers, not a wall of them
    if (!ok(pos) || !Number.isFinite(amount)) return;
    let v = Math.min(Math.max(Math.round(Math.abs(amount)), 0), 9999999), nd = 0, n = 0;
    do { digits[nd++] = v % 10; v = (v / 10) | 0; } while (v > 0);
    let top = CREAM, bot = BUTTER, size = .031, life = .6, k = 0;
    if (kind === 'crit') { top = PINK; bot = HOTPINK; size = .041; life = .7; k = 1; }
    else if (kind === 'burn') { top = BUTTER; bot = EMBER; size = .03; buf[n++] = ICON.flame; }
    else if (kind === 'shock') { top = BUTTER; bot = MUSTARD; size = .031; buf[n++] = ICON.bolt; }
    else if (kind === 'chips') { top = BUTTER; bot = MUSTARD; size = .037; life = 1; buf[n++] = ICON.chip; buf[n++] = 43; }
    while (nd > 0) buf[n++] = 48 + digits[--nd];
    if (k) buf[n++] = 33;
    const lane = pickLane(pos, life * .84, k);
    const lift = k ? .9 : kind === 'chips' ? 1.6 : .45;     // up and to the right of the hit, so the target stays visible
    let w = .4; for (let i = 0; i < n; i++) w += atlas.table[buf[i] * 6 + 5];
    const lx = k ? (lane % 3 - 1) * .3 + 1.4 : laneX[lane] * Math.max(w, 1.9) + 1.7, ly = k ? lane % 6 : laneY[lane];
    glyphRun(n, cl[hitC], cl[hitC + 1], cl[hitC + 2], lx + rnd(-.05, .05), lift + ly * 1.1, life, size, top, bot, k, k ? .5 : .45, k ? rnd(.03, .08) : 0, 0, 0);
  }

  // One word at a time. A second one waits its turn; if a third comes, the second is old news.
  let wordT = -9, held = null; const heldP = { x: 0, y: 0, z: 0 };
  function text3d(pos, string, colorHex) {
    if (!ok(pos) || string === undefined || string === null) return;
    if (now - wordT < WORD && now >= wordT) { heldP.x = pos.x; heldP.y = pos.y; heldP.z = pos.z; held = { s: string, c: colorHex, t: now }; return; }
    wordT = now; held = null;
    if (typeof string !== 'string') string = String(string);
    const n = Math.min(string.length, 28); let m = 0;
    for (let i = 0; i < n; i++) { const c = string.charCodeAt(i); if (c > 31 && c < 128) buf[m++] = c; }
    const c = col(colorHex);
    // long strings shrink so they fit a portrait phone
    let w = 0; for (let i = 0; i < m; i++) w += atlas.table[buf[i] * 6 + 5];
    const aspect = camera.aspect || 1;
    const size = Math.min(.042, .62 * aspect / Math.max(w, 1));
    glyphRun(m, pos.x, pos.y, pos.z, 0, .8, 1, size, c, c, 2, .9, 0, Math.min(.022, .3 / Math.max(m, 1)), 0);
  }

  // ---------------------------------------------------------------- shadows, frame, lifecycle
  function setShadows(arr, count) {
    const n = arr ? Math.min(Math.max(num(count, (arr.length / 4) | 0) | 0, 0), MAX_SHADOWS, (arr.length / 4) | 0) : 0, d = shadows.data;
    for (let i = 0; i < n * 4; i++) { const v = arr[i]; d[i] = v === v && v < 1e6 && v > -1e6 ? v : 0; }
    shadows.count = n; shadows.geo.instanceCount = n; shadows.mesh.visible = n > 0;
    if (n > 0) shadows.mark(0, n);
  }

  function readCam(c) { const e = c.matrixWorld.elements; cam.set(num(e[12], 0), num(e[13], 0), num(e[14], 0)); }
  readCam(camera);

  function update(dt, c) {
    if (c && c.isCamera) camera = c;
    readCam(camera);
    if (dt > 0 && dt < 10) now += dt;
    if (held && now - wordT >= WORD) { const h = held; held = null; if (now - h.t < WORD) text3d(heldP, h.s, h.c); }
    let busy = false;
    for (let i = 0; i < timed.length; i++) { timed[i].update(now); if (timed[i].count) busy = true; }
    if (!busy && now > 240) { now = 0; wordT = -9; held = null; resetLanes(); }   // rebase the clock while nothing is alive: keeps float32 times exact
    time.value = now;
  }

  function clear() {
    for (let i = 0; i < all.length; i++) all[i].clear();
    now = 0; time.value = 0; wordT = -9; held = null; resetLanes();
  }

  return {
    group, atlas, pools: { shadows, ground, beams, sprites, chips, chunks, confetti: paper, glyphs, near },
    look, eject, tracer, muzzle, impact, explosion, chipBurst, enemyPop, coinFountain, shockArc, fire, ring, telegraph, beam, dashLines, smoke, sparkle,
    damageNumber, text3d, confetti, setShadows, update, clear,
    setReduceFlash(on) { flash.value = on ? .45 : 1; },
    dispose() {
      scene.remove(group); near.mesh.removeFromParent();
      for (const p of all) { p.dispose(); p.mesh.material.dispose(); }
      quad.dispose(); ribbon.dispose(); chipGeo.dispose(); boxGeo.dispose(); paperGeo.dispose(); atlas.dispose();
    },
  };
}
