// Painted, seamlessly tiling skin textures + the shared decal atlas (cards, wheel, coin, name plates).
import * as THREE from 'three';
import { SKINS, STRIP, WEAPONS, WEAPON_IDS, PAL } from '../config.js';
import { drawSymbol } from '../symbols.js';

const TAU = Math.PI * 2;
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function hexMix(a, b, t) { const c = new THREE.Color(a).lerp(new THREE.Color(b), t); return '#' + c.getHexString(); }

const S = 512;
// draw fn at x,y and again at every wrapped position so the tile has no seam
function wrap(ctx, x, y, r, fn) {
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const px = x + i * S, py = y + j * S;
    if (px + r < 0 || px - r > S || py + r < 0 || py - r > S) continue;
    ctx.save(); ctx.translate(px, py); fn(ctx); ctx.restore();
  }
}
function scatter(R, n, minD) { // toroidal poisson-ish
  const out = []; let tries = 0;
  while (out.length < n && tries++ < n * 60) {
    const x = R() * S, y = R() * S;
    if (out.every(p => { let dx = Math.abs(p[0] - x), dy = Math.abs(p[1] - y); dx = Math.min(dx, S - dx); dy = Math.min(dy, S - dy); return dx * dx + dy * dy > minD * minD; })) out.push([x, y]);
  }
  return out;
}

const PATTERN = {
  plain(c, k, R) {
    // enamel with a fine sparkle and a soft two-tone sweep
    c.fillStyle = k.body; c.fillRect(0, 0, S, S);
    for (let i = 0; i < 900; i++) { c.fillStyle = R() < .6 ? 'rgba(255,240,210,.10)' : 'rgba(29,15,12,.09)'; const r = 1 + R() * 1.8; c.beginPath(); c.arc(R() * S, R() * S, r, 0, TAU); c.fill(); }
  },
  wood(c, k, R) {
    c.fillStyle = k.body; c.fillRect(0, 0, S, S);
    const dark = hexMix(k.body, PAL.ink, .55), light = hexMix(k.body, '#d98a4a', .5);
    const knots = [[130, 170, 34], [390, 390, 26]];
    const bend = (x, y) => { let o = 0; for (const [kx, ky, kr] of knots) for (const s of [-S, 0, S]) for (const q of [-S, 0, S]) { const dx = (x - kx - q) / 90, dy = y - ky - s; o += Math.exp(-dx * dx) * kr * Math.sign(dy || 1) * Math.exp(-Math.abs(dy) / 60); } return o; };
    for (let i = 0; i < 46; i++) {
      const y0 = (i + .5) * S / 46 + (R() - .5) * 5, ph = R() * 6;
      c.strokeStyle = i % 4 === 0 ? dark : i % 3 === 0 ? light : hexMix(k.body, PAL.ink, .28); c.globalAlpha = i % 4 === 0 ? .85 : .55; c.lineWidth = 1.5 + R() * 5;
      for (const oy of [-S, 0, S]) { c.beginPath(); for (let x = 0; x <= S; x += 8) { const y = y0 + bend(x, y0) + Math.sin(x / S * TAU + ph) * 5 + Math.sin(x / S * TAU * 2 + ph * 2) * 2.5 + oy; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
    }
    c.globalAlpha = 1;
    for (const [x, y, r] of knots) for (let j = 4; j > 0; j--) { c.strokeStyle = j % 2 ? dark : light; c.lineWidth = 4; c.beginPath(); c.ellipse(x, y, r * j * .27 * 1.7, r * j * .2, 0, 0, TAU); c.stroke(); }
  },
  stripes(c, k) {
    const seq = [[k.body, 150], [k.metal, 38], [k.accent, 74], ['#f3b63a', 30], [k.body, 108], [k.metal, 20], ['#d8321f', 72], [k.metal, 20]];
    c.fillStyle = k.body; c.fillRect(0, 0, S, S);
    for (const off of [-S, 0, S]) { let x = off; for (const [col, w] of seq) { c.fillStyle = col; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + w + 1, 0); c.lineTo(x + w + 1 + S, S); c.lineTo(x + S, S); c.fill(); c.beginPath(); c.moveTo(x - S, 0); c.lineTo(x - S + w + 1, 0); c.lineTo(x + w + 1, S); c.lineTo(x, S); c.fill(); x += w; } }
  },
  terrazzo(c, k, R) {
    c.fillStyle = k.body; c.fillRect(0, 0, S, S);
    const cols = [k.metal, k.metal, k.accent, '#f3b63a', '#0a5f66', '#7fe0d4', '#f2762e'];
    scatter(R, 95, 40).forEach(([x, y], i) => {
      const n = 4 + (R() * 3 | 0), r = 9 + R() * R() * 26, pts = []; let a = R() * TAU;
      for (let j = 0; j < n; j++) { const aa = a + (j + (R() - .5) * .5) / n * TAU, rr = r * (.7 + R() * .5); pts.push([Math.cos(aa) * rr, Math.sin(aa) * rr * .8]); }
      wrap(c, x, y, r * 1.5, g => { g.fillStyle = cols[i % cols.length]; g.beginPath(); pts.forEach((p, j) => j ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill(); });
    });
  },
  checker(c, k) {
    c.fillStyle = k.body; c.fillRect(0, 0, S, S);
    const n = 8, q = S / n; c.fillStyle = k.accent;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i + j) % 2) c.fillRect(i * q, j * q, q, q);
    c.fillStyle = hexMix(k.body, '#fff0d2', .35);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (!((i + j) % 2)) c.fillRect(i * q + 5, j * q + 5, q - 10, 7);
  },
  hibiscus(c, k, R) {
    c.fillStyle = k.body; c.fillRect(0, 0, S, S);
    const leaf = (g, l, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .45, -l * .42, l, 0); g.quadraticCurveTo(l * .45, l * .42, 0, 0); g.fill(); g.strokeStyle = 'rgba(255,240,210,.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(8, 0); g.lineTo(l * .85, 0); g.stroke(); };
    const fl = [[125, 120, 92, '#fff0d2', '#e5283c'], [385, 330, 98, '#f3b63a', '#d8321f'], [120, 385, 74, '#ff9db8', '#a3122e'], [380, 85, 66, '#fff0d2', '#f2762e']];
    fl.forEach(([x, y, r], i) => { for (let j = 0; j < 4; j++) { const a = i + j * 1.62 + .4; wrap(c, x, y, r * 2, g => { g.rotate(a); g.translate(r * .55, 0); leaf(g, r * 1.05, j % 2 ? '#19b37a' : '#0c6b52'); }); } });
    fl.forEach(([x, y, r, col, mid], i) => wrap(c, x, y, r * 1.2, g => {
      g.rotate(i * 1.1);
      for (let p = 0; p < 5; p++) { g.save(); g.rotate(p / 5 * TAU); g.fillStyle = col; g.strokeStyle = 'rgba(29,15,12,.55)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(r * .2, -r * .62, r * 1.02, -r * .72, r, 0); g.bezierCurveTo(r * 1.02, r * .5, r * .3, r * .42, 0, 0); g.fill(); g.stroke(); g.strokeStyle = mid; g.globalAlpha = .6; g.lineWidth = 4; g.beginPath(); g.moveTo(r * .1, 0); g.lineTo(r * .7, 0); g.stroke(); g.restore(); }
      g.fillStyle = mid; g.beginPath(); g.arc(0, 0, r * .2, 0, TAU); g.fill();
      g.strokeStyle = '#f3b63a'; g.lineCap = 'round'; g.lineWidth = r * .1; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r * .3, -r * .1, r * .55, -r * .4); g.stroke();
      g.fillStyle = PAL.ink; for (let q = 0; q < 3; q++) { g.beginPath(); g.arc(r * (.42 + q * .08), -r * (.36 + (q % 2) * .1), 3.5, 0, TAU); g.fill(); }
    }));
  },
  leopard(c, k, R) {
    c.fillStyle = k.body; c.fillRect(0, 0, S, S);
    scatter(R, 60, 52).forEach(([x, y]) => {
      const r = 20 + R() * 13, a = R() * TAU, seg = 2 + (R() * 2 | 0), sq = .72 + R() * .3;
      wrap(c, x, y, r * 1.6, g => {
        g.rotate(a); g.scale(1, sq);
        g.fillStyle = '#b5651d'; g.beginPath(); g.arc(0, 0, r * .72, 0, TAU); g.fill();
        g.strokeStyle = PAL.ink; g.lineCap = 'round'; g.lineWidth = r * .5;
        for (let i = 0; i < seg; i++) { g.beginPath(); g.arc(0, 0, r * .85, i / seg * TAU, (i + .62) / seg * TAU); g.stroke(); }
      });
    });
    scatter(R, 90, 30).forEach(([x, y]) => { if (R() < .45) wrap(c, x, y, 10, g => { g.fillStyle = PAL.ink; g.beginPath(); g.ellipse(0, 0, 5, 3.4, R() * 3, 0, TAU); g.fill(); }); });
  },
  flames(c, k) {
    // licks trail back along +u (from muzzle towards the grip)
    c.fillStyle = k.body; c.fillRect(0, 0, S, S);
    const tongues = [[0, 1], [.24, .62], [.46, .92], [.72, .7]];
    const layer = (scale, col, inset) => {
      for (const base of [0, S / 2]) for (const oy of [-S, 0, S]) for (const ox of [-S, 0, S]) {
        c.fillStyle = col; c.save(); c.translate(ox + (base ? 256 : 0), oy + base);
        for (const [f, l] of tongues) {
          const y = f * 256, L = 330 * l * scale, w = 38 * scale + 4;
          c.beginPath(); c.moveTo(-20, y - w); c.bezierCurveTo(L * .35, y - w * 1.25, L * .5, y + w * .75, L, y - w * .35); c.bezierCurveTo(L * .72, y + w * .95, L * .35, y + w * 1.15, -20, y + w); c.fill();
          c.beginPath(); c.arc(-14 + inset, y, w, 0, TAU); c.fill();
        }
        c.restore();
      }
    };
    layer(1.08, '#fff0d2', 0); layer(1, '#d8321f', 0); layer(.76, '#f2762e', 0); layer(.48, '#f3b63a', 0);
  },
  mirror(c, k, R) {
    const n = 16, q = S / n; c.fillStyle = '#6f7b84'; c.fillRect(0, 0, S, S);
    const cols = ['#ffffff', '#cfd8dc', '#a9b7bf', '#dfe8ea', '#8fa0aa', '#bcd6da', '#ffd0dc', '#ffe6b0', '#eef6f7'];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const col = cols[R() * cols.length | 0]; const x = i * q + 1.8, y = j * q + 1.8, w = q - 3.6;
      c.fillStyle = col; c.fillRect(x, y, w, w); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x, y + w); c.fill();
    }
  },
  gold(c, k) {
    c.fillStyle = k.body; c.fillRect(0, 0, S, S);
    const spiral = (g, r, dir) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * TAU * 1.35 * dir, rr = r * (1 - t * .88); const x = Math.cos(a) * rr, y = Math.sin(a) * rr; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); };
    const engrave = (g, off, col) => { g.save(); g.translate(off, off); g.strokeStyle = col; g.fillStyle = col; g.lineCap = 'round';
      g.lineWidth = 9; spiral(g, 74, 1); g.save(); g.translate(128, 0); g.scale(-1, -1); spiral(g, 60, 1); g.restore();
      for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * .62 - 2.6); g.beginPath(); g.ellipse(94, 0, 17, 7, .3, 0, TAU); g.fill(); g.restore(); }
      g.save(); g.translate(128, 128); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(18, 0, 15, 7, 0, 0, TAU); g.fill(); } g.restore(); g.restore(); };
    for (const [x, y] of [[128, 128], [384, 128], [128, 384], [384, 384]]) wrap(c, x, y, 250, g => { if ((x > 200) !== (y > 200)) g.scale(1, -1); engrave(g, 3, '#fff3c0'); });
    for (const [x, y] of [[128, 128], [384, 128], [128, 384], [384, 384]]) wrap(c, x, y, 250, g => { if ((x > 200) !== (y > 200)) g.scale(1, -1); engrave(g, 0, '#a85f12'); });
  },
  lava(c, k, R) {
    // voronoi plates: hot cracks between dark crust
    const pts = scatter(R, 24, 72), img = c.createImageData(S, S), d = img.data;
    const crust = new THREE.Color('#5c0b16').convertLinearToSRGB(), cc = [0x74, 0x0d, 0x1a], ck = [0x2a, 0x08, 0x0c];
    void crust;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const wx = x + Math.sin(y / S * TAU * 3) * 9, wy = y + Math.sin(x / S * TAU * 2 + 1) * 11;
      let a = 1e9, b = 1e9, id = 0;
      for (let i = 0; i < pts.length; i++) { let dx = Math.abs(pts[i][0] - wx) % S, dy = Math.abs(pts[i][1] - wy) % S; dx = Math.min(dx, S - dx); dy = Math.min(dy, S - dy); const q = Math.sqrt(dx * dx + dy * dy); if (q < a) { b = a; a = q; id = i; } else if (q < b) b = q; }
      const e = b - a, o = (y * S + x) * 4; let r, g, bl;
      if (e < 5) { r = 255; g = 236; bl = 150; } else if (e < 11) { r = 255; g = 150; bl = 30; } else if (e < 17) { r = 226; g = 58; bl = 20; }
      else { const m = (id * 37 % 10) / 14 + (e < 26 ? .25 : 0); r = ck[0] + (cc[0] - ck[0]) * m; g = ck[1] + (cc[1] - ck[1]) * m; bl = ck[2] + (cc[2] - ck[2]) * m; }
      d[o] = r; d[o + 1] = g; d[o + 2] = bl; d[o + 3] = 255;
    }
    c.putImageData(img, 0, 0);
  },
};

function finish(c, srgb = true) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
const skinTex = new Map();
export function getSkinCanvas(skinId) {
  const k = SKINS[skinId] || SKINS.house; const [c, g] = canvas(S, S);
  (PATTERN[k.pattern] || PATTERN.plain)(g, k, rng(77 + skinId.length * 13)); return c;
}
export function getSkinTexture(skinId) {
  if (!skinTex.has(skinId)) skinTex.set(skinId, finish(getSkinCanvas(skinId)));
  return skinTex.get(skinId);
}

// ------------------------------------------------------------------ reel strip
// alpha: 0 = paper, 1 = printed symbol (lets the shader draw the payline behind the art)
let stripTex = null;
export function getStripTexture() {
  if (stripTex) return stripTex;
  const C = 256, W = 256, [c, g] = canvas(W, C * 12);
  for (let i = 0; i < 12; i++) drawSymbol(g, STRIP[i], W / 2, C * 12 - (i + .5) * C, 214);
  stripTex = finish(c); stripTex.anisotropy = 8; stripTex.premultiplyAlpha = true; return stripTex;
}

// ------------------------------------------------------------------ decal atlas
export const DECAL = { wheel: [0, 0, 512, 512], ace: [516, 4, 176, 248], king: [700, 4, 176, 248], back: [516, 260, 176, 248], coin: [700, 260, 180, 180], umbrella: [516, 516, 248, 248], chip: [772, 516, 248, 248] };
WEAPON_IDS.forEach((id, i) => { DECAL['name_' + id] = i < 6 ? [4, 516 + i * 84, 504, 80] : [516, 774 + (i - 6) * 84, 504, 80]; });
let decalTex = null;
const spade = (g, x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(0, -1); g.bezierCurveTo(.25, -.5, .95, -.2, .8, .35); g.bezierCurveTo(.65, .75, .2, .6, .1, .35); g.quadraticCurveTo(.12, .8, .38, .95); g.lineTo(-.38, .95); g.quadraticCurveTo(-.12, .8, -.1, .35); g.bezierCurveTo(-.2, .6, -.65, .75, -.8, .35); g.bezierCurveTo(-.95, -.2, -.25, -.5, 0, -1); g.fill(); g.restore(); };
const heart = (g, x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(0, 1); g.bezierCurveTo(-.4, .4, -1, .1, -1, -.4); g.bezierCurveTo(-1, -1, -.2, -1, 0, -.45); g.bezierCurveTo(.2, -1, 1, -1, 1, -.4); g.bezierCurveTo(1, .1, .4, .4, 0, 1); g.fill(); g.restore(); };
const NUMS = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
export function getDecals() {
  if (decalTex) return decalTex;
  const [c, g] = canvas(1024, 1024); g.fillStyle = '#fff0d2'; g.fillRect(0, 0, 1024, 1024);
  const F = '"Bowlby One","Arial Black",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  // roulette wheel, 18 fat pockets (legible at phone size) with a zero
  g.save(); g.fillStyle = PAL.wood; g.fillRect(0, 0, 512, 512); g.translate(256, 256);
  const n = 18;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, b = (i + 1) / n * TAU;
    g.fillStyle = i === 0 ? '#19a06b' : i % 2 ? '#d8321f' : PAL.ink; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 246, a, b); g.fill();
    g.strokeStyle = PAL.mustard; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 246, Math.sin(a) * 246); g.stroke();
    g.save(); g.rotate((a + b) / 2 + Math.PI / 2); g.fillStyle = PAL.cream; g.font = `46px ${F}`; g.fillText(NUMS[i], 0, -208); g.restore();
  }
  g.lineWidth = 12; g.strokeStyle = PAL.mustard; for (const r of [246, 172]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
  g.fillStyle = '#a4521f'; g.beginPath(); g.arc(0, 0, 118, 0, TAU); g.fill(); g.stroke(); g.restore();
  // cards
  const card = (x, fn) => { g.save(); g.translate(x, 0); g.fillStyle = '#fff8e6'; g.fillRect(512, 0, 184, 256); g.strokeStyle = PAL.ink; g.lineWidth = 7; g.strokeRect(518, 6, 172, 244); fn(); g.restore(); };
  const corner = (t, col, pip) => { for (const f of [0, 1]) { g.save(); if (f) { g.translate(1208, 256); g.rotate(Math.PI); } g.fillStyle = col; g.font = `52px ${F}`; g.fillText(t, 546, 40); pip(g, 546, 82, 14); g.restore(); } };
  card(0, () => { corner('A', PAL.ink, spade); g.fillStyle = PAL.ink; spade(g, 604, 132, 52); g.fillStyle = PAL.mustard; spade(g, 604, 136, 20); });
  card(184, () => { corner('K', '#d8321f', heart); g.fillStyle = '#d8321f'; heart(g, 604, 134, 46); g.fillStyle = PAL.mustard; g.beginPath(); g.moveTo(576, 146); g.lineTo(572, 112); g.lineTo(590, 126); g.lineTo(604, 104); g.lineTo(618, 126); g.lineTo(636, 112); g.lineTo(632, 146); g.fill(); });
  g.fillStyle = PAL.cream; g.fillRect(512, 256, 184, 256); g.fillStyle = '#d8321f'; g.fillRect(524, 268, 160, 232); g.save(); g.beginPath(); g.rect(524, 268, 160, 232); g.clip();
  for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) { g.fillStyle = (i + j) % 2 ? PAL.mustard : PAL.cream; g.save(); g.translate(524 + i * 32, 268 + j * 29); g.rotate(.785); g.fillRect(-8, -8, 16, 16); g.restore(); } g.restore();
  // coin
  g.save(); g.fillStyle = '#c9702e'; g.fillRect(696, 256, 190, 190); g.translate(790, 350); g.fillStyle = '#e8954a'; g.beginPath(); g.arc(0, 0, 90, 0, TAU); g.fill(); g.strokeStyle = '#8f4316'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 73, 0, TAU); g.stroke(); g.fillStyle = '#8f4316'; g.font = `96px ${F}`; g.fillText('1', 0, 6); g.restore();
  // umbrella wedges
  g.save(); g.translate(640, 640); for (let i = 0; i < 12; i++) { g.fillStyle = [PAL.pink, PAL.cream, PAL.teal, PAL.cream][i % 4]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 128, i / 12 * TAU, (i + 1) / 12 * TAU); g.fill(); } g.strokeStyle = PAL.red; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 92, 0, TAU); g.stroke(); g.restore();
  // chip face
  g.save(); g.translate(896, 640); g.fillStyle = PAL.red; g.fillRect(-128, -128, 256, 256); g.fillStyle = PAL.cream; for (let i = 0; i < 8; i++) { g.save(); g.rotate(i / 8 * TAU); g.fillRect(-20, -130, 40, 38); g.restore(); } g.beginPath(); g.arc(0, 0, 76, 0, TAU); g.fill(); g.fillStyle = PAL.red; g.beginPath(); g.arc(0, 0, 62, 0, TAU); g.fill(); g.fillStyle = PAL.cream; spade(g, 0, 0, 40); g.restore();
  // name plates
  WEAPON_IDS.forEach((id, i) => { const y = i < 6 ? 512 + i * 84 : 770 + (i - 6) * 84; g.save(); if (i > 5) g.translate(512, 0); g.fillStyle = PAL.ink; g.fillRect(0, y, 512, 84); g.strokeStyle = PAL.mustard; g.lineWidth = 6; g.strokeRect(10, y + 9, 492, 66); g.fillStyle = PAL.cream; g.font = `52px Spicy Rice,"Cooper Black",${F}`; let w = g.measureText(WEAPONS[id].name).width; g.save(); g.translate(256, y + 45); g.scale(Math.min(1, 440 / w), 1); g.fillText(WEAPONS[id].name, 0, 0); g.restore(); g.restore(); });
  decalTex = finish(c); return decalTex;
}
