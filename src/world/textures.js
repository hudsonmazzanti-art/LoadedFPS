// Canvas-painted patterns. Everything tiles unless noted.
import * as THREE from 'three';
import { PAL, SYMBOL_IDS } from '../config.js';
import { drawSymbol } from '../symbols.js';
import { rng } from './kit.js';

export const FONT = "'Spicy Rice','Cooper Black','Bowlby One',Georgia,serif";
export const FONT_NUM = "'Bowlby One','Arial Black',Impact,sans-serif";
const TAU = Math.PI * 2;

export function canvasTex(w, h, draw, { repeat = true, aniso = 8 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.lineJoin = 'round';
  draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const disc = (x, cx, cy, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); };
const wrap9 = (x, S, fn) => { for (const a of [-S, 0, S]) for (const b of [-S, 0, S]) { x.save(); x.translate(a, b); fn(); x.restore(); } };
const fibre = (x, S, n, a, seed = 5) => { const r = rng(seed); for (let i = 0; i < n; i++) { x.fillStyle = r() < .5 ? `rgba(0,0,0,${a * r()})` : `rgba(255,220,180,${a * .6 * r()})`; x.fillRect(r() * S, r() * S, 2 + r() * 2, 2 + r() * 3); } };

// Main lounge carpet: interlocking orbs and spears. Loud in shape, quiet in value.
export const carpetOrbs = () => canvasTex(512, 512, (x, S) => {
  x.fillStyle = '#3b1012'; x.fillRect(0, 0, S, S);
  const h = S / 2;
  const orb = (cx, cy) => { x.save(); x.translate(cx, cy);
    const pet = (r, w, c) => { x.fillStyle = c; for (let i = 0; i < 4; i++) { x.save(); x.rotate(i * TAU / 4); x.beginPath(); x.moveTo(0, -r); x.bezierCurveTo(w, -r * .72, w, -r * .28, 0, 0); x.bezierCurveTo(-w, -r * .28, -w, -r * .72, 0, -r); x.fill(); x.restore(); } };
    pet(h * .99, h * .62, '#6e1c18'); pet(h * .86, h * .46, '#a33a1d'); pet(h * .72, h * .30, '#4a1414'); pet(h * .56, h * .17, '#b8722a');
    x.restore(); };
  wrap9(x, S, () => { orb(0, 0); orb(h, h); });
  const dot = (cx, cy) => { disc(x, cx, cy, h * .27, '#250b0c'); disc(x, cx, cy, h * .20, '#93301b'); disc(x, cx, cy, h * .12, '#c08434'); disc(x, cx, cy, h * .055, '#3b1012'); };
  wrap9(x, S, () => { dot(h, 0); dot(0, h); });
  fibre(x, S, 9000, .13);
});
// Terrace carpet: stacked arcs in browns and rust.
export const carpetWaves = () => canvasTex(512, 512, (x, S) => {
  x.fillStyle = '#4a2314'; x.fillRect(0, 0, S, S); const n = 2, w = S / n, cols = ['#7a2c16', '#9a5a22', '#5a1a16', '#74391a', '#381210'];
  for (let row = 5; row >= -1; row--) for (let i = -1; i <= n; i++) { const cx = (i + (row & 1 ? .5 : 0) + .5) * w, cy = S - row * w * .5; cols.forEach((c, k) => { x.fillStyle = c; x.beginPath(); x.arc(cx, cy, w * .5 * (1 - k * .19), Math.PI, 0); x.fill(); }); }
  fibre(x, S, 8000, .13, 8);
});
export const parquet = () => canvasTex(512, 512, (x, S) => {
  const r = rng(3), n = 4, w = S / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
    const v = (i + j) & 1, l = 30 + r() * 9; x.fillStyle = `hsl(${20 + r() * 5},${50 + r() * 8}%,${l * .78}%)`; const a = k * w / 4; if (v) x.fillRect(i * w, j * w + a, w, w / 4); else x.fillRect(i * w + a, j * w, w / 4, w);
    x.strokeStyle = 'rgba(30,8,4,.55)'; x.lineWidth = 2; if (v) x.strokeRect(i * w, j * w + a, w, w / 4); else x.strokeRect(i * w + a, j * w, w / 4, w); }
});
// Walnut panelling, 4 planks wide, grain painted
export const walnut = () => canvasTex(512, 512, (x, S) => {
  const r = rng(11); for (let i = 0; i < 4; i++) { const w = S / 4, l = [25, 29, 23, 27][i]; const g = x.createLinearGradient(i * w, 0, i * w + w, 0); g.addColorStop(0, `hsl(19,58%,${l * .7}%)`); g.addColorStop(.12, `hsl(20,56%,${l * 1.12}%)`); g.addColorStop(.88, `hsl(20,56%,${l}%)`); g.addColorStop(1, `hsl(18,58%,${l * .5}%)`); x.fillStyle = g; x.fillRect(i * w, 0, w + 1, S);
    x.save(); x.beginPath(); x.rect(i * w + 6, 0, w - 12, S); x.clip(); for (let k = 0; k < 14; k++) { x.strokeStyle = `rgba(${r() < .6 ? '30,8,3' : '190,110,55'},${.12 + r() * .2})`; x.lineWidth = 1.5 + r() * 4; const bx = i * w + r() * w, am = 5 + r() * 10, ph = r() * 6; x.beginPath(); for (let y = 0; y <= S; y += 16) x.lineTo(bx + Math.sin(y / S * TAU + ph) * am, y); x.stroke(); }
    x.restore(); x.fillStyle = 'rgba(20,5,2,.8)'; x.fillRect(i * w - 2, 0, 4, S); }
});
// 70s arches wallpaper
export const wallpaper = () => canvasTex(512, 512, (x, S) => {
  const c = ['#d2542a', '#f0a03c', '#ffe2b0', '#0f7f7e', '#0a4a4e', '#f2762e'];
  x.fillStyle = '#7a2218'; x.fillRect(0, 0, S, S); const w = S / 2;
  for (let row = 3; row >= -1; row--) for (let i = -1; i < 3; i++) { const cx = (i + .5 + (row & 1) * .5) * w, cy = S - (row - .5) * w * .5 * 1; x.save(); c.forEach((k, q) => { const R = w * .5 * (1 - q * .155); x.fillStyle = k; x.beginPath(); x.arc(cx, cy, R, Math.PI, 0); x.lineTo(cx + R, cy + w); x.lineTo(cx - R, cy + w); x.fill(); }); x.restore(); }
});
// Count-room terrazzo with brass inlay
export const terrazzoGreen = () => canvasTex(512, 512, (x, S) => {
  x.fillStyle = '#113c38'; x.fillRect(0, 0, S, S); const h = S / 2; x.fillStyle = '#0d2f2e'; x.fillRect(0, 0, h, h); x.fillRect(h, h, h, h);
  const r = rng(21), cs = ['#2a6a5e', '#7d6a45', '#0a2422', '#8a3f28', '#3d8074', '#a8977a']; for (let i = 0; i < 520; i++) { x.fillStyle = cs[(r() * cs.length) | 0]; const a = r() * S, b = r() * S, q = 2 + r() * 5; wrap9(x, S, () => { if (a < -20) return; x.beginPath(); x.moveTo(a, b - q); x.lineTo(a + q, b); x.lineTo(a + q * .3, b + q); x.lineTo(a - q, b + q * .2); x.fill(); }); }
  const inl = (cx, cy) => { x.fillStyle = '#9a6c2a'; x.beginPath(); const R = 46; x.moveTo(cx, cy - R); x.lineTo(cx + R, cy); x.lineTo(cx, cy + R); x.lineTo(cx - R, cy); x.fill(); x.fillStyle = '#5b1a18'; x.beginPath(); const q = 30; x.moveTo(cx, cy - q); x.lineTo(cx + q, cy); x.lineTo(cx, cy + q); x.lineTo(cx - q, cy); x.fill(); };
  x.strokeStyle = '#7d5824'; x.lineWidth = 6; x.strokeRect(0, 0, S, S); x.beginPath(); x.moveTo(h, 0); x.lineTo(h, S); x.moveTo(0, h); x.lineTo(S, h); x.stroke();
  wrap9(x, S, () => { inl(0, 0); inl(h, h); inl(h, 0); inl(0, h); });
});
export const depositBoxes = () => canvasTex(512, 512, (x, S) => {
  const n = 4, m = 6, w = S / n, h = S / m, r = rng(9); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const X = i * w, Y = j * h, l = 34 + r() * 8; x.fillStyle = '#2a120a'; x.fillRect(X, Y, w, h);
    const g = x.createLinearGradient(X, Y, X, Y + h); g.addColorStop(0, `hsl(35,58%,${l + 9}%)`); g.addColorStop(1, `hsl(28,60%,${l - 8}%)`); x.fillStyle = g; x.beginPath(); x.roundRect(X + 4, Y + 4, w - 8, h - 8, 7); x.fill();
    x.strokeStyle = 'rgba(255,220,140,.45)'; x.lineWidth = 2; x.beginPath(); x.roundRect(X + 11, Y + 11, w - 22, h - 22, 4); x.stroke();
    disc(x, X + w * .74, Y + h * .5, 11, '#3a1a0c'); disc(x, X + w * .74, Y + h * .5, 7, '#e8b85a'); x.fillStyle = '#20100a'; x.fillRect(X + w * .74 - 1.5, Y + h * .5 - 4, 3, 8);
    x.fillStyle = '#f0dcae'; x.fillRect(X + 20, Y + h * .34, 40, h * .32); x.fillStyle = '#3a1a10'; x.font = `700 20px ${FONT_NUM}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(100 + ((j * 7 + i * 13) * 17) % 900), X + 40, Y + h * .52); }
});
export const cash = () => canvasTex(256, 256, (x, S) => { // stacked note edges with paper bands. one tile = 2 bundles wide, 4 high
  const r = rng(4); for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { const X = i * 128, Y = j * 64; x.fillStyle = '#5f8f5a'; x.fillRect(X, Y, 128, 64); for (let k = 0; k < 9; k++) { x.fillStyle = k & 1 ? '#8fb67c' : '#3f6f4a'; x.fillRect(X, Y + 5 + k * 6 + r() * 2, 128, 2.5); }
    x.fillStyle = '#f0ddb2'; x.fillRect(X + 48, Y + 3, 32, 58); x.fillStyle = ['#d8321f', '#d8321f', '#e08a2a', '#0c6b52'][j]; x.fillRect(X + 48, Y + 24, 32, 16); x.fillStyle = 'rgba(12,30,20,.85)'; x.fillRect(X, Y + 60, 128, 4); x.fillRect(X + 125, Y, 3, 64); } });
export const belt = () => canvasTex(128, 256, (x, w, h) => { x.fillStyle = '#26150f'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { x.fillStyle = '#4a2a1a'; x.fillRect(0, i * 64, w, 8); x.fillStyle = '#c98a2b'; x.beginPath(); x.moveTo(w * .3, i * 64 + 44); x.lineTo(w * .5, i * 64 + 26); x.lineTo(w * .7, i * 64 + 44); x.lineTo(w * .7, i * 64 + 54); x.lineTo(w * .5, i * 64 + 36); x.lineTo(w * .3, i * 64 + 54); x.fill(); } });
// Rooftop deck: dusky terracotta hex-star tile
export const deckTile = () => canvasTex(512, 512, (x, S) => {
  x.fillStyle = '#6a3a44'; x.fillRect(0, 0, S, S); const h = S / 2, r = rng(17);
  const star = (cx, cy, R, c) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = i & 1 ? R * .42 : R; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.fill(); };
  wrap9(x, S, () => { x.fillStyle = '#5a2e3e'; x.beginPath(); x.moveTo(h, 0); x.lineTo(S, h); x.lineTo(h, S); x.lineTo(0, h); x.fill(); star(h, h, h * .8, '#7e4648'); star(h, h, h * .5, '#a8644c'); disc(x, h, h, h * .11, '#46203a'); star(0, 0, h * .8, '#744046'); star(0, 0, h * .5, '#4e2440'); disc(x, 0, 0, h * .11, '#a8644c'); });
  x.strokeStyle = 'rgba(50,16,24,.6)'; x.lineWidth = 4; x.beginPath(); x.moveTo(h, 0); x.lineTo(S, h); x.lineTo(h, S); x.lineTo(0, h); x.closePath(); x.stroke();
  const cs = ['#c08a68', '#4a2028', '#94523e']; for (let i = 0; i < 500; i++) { x.globalAlpha = .5; disc(x, r() * S, r() * S, 1 + r() * 2.4, cs[(r() * 3) | 0]); } x.globalAlpha = 1;
});
export const deckWood = () => canvasTex(256, 512, (x, w, h) => { const r = rng(31); for (let i = 0; i < 4; i++) { x.fillStyle = `hsl(${12 + r() * 5},38%,${27 + r() * 6}%)`; x.fillRect(i * 64, 0, 64, h); x.fillStyle = 'rgba(255,190,130,.10)'; x.fillRect(i * 64 + 5, 0, 5, h); for (let k = 0; k < 7; k++) { x.fillStyle = `rgba(35,10,14,${.1 + r() * .16})`; x.fillRect(i * 64 + r() * 60, 0, 2, h); } x.fillStyle = '#2a0f16'; x.fillRect(i * 64 - 2, 0, 5, h); x.fillRect(i * 64, (i & 1) * 256 + 100, 64, 4); } });

// Six reel symbols on cream stacked vertically. cell i occupies v from 1-(i+1)/6 to 1-i/6
export const symbolStrip = () => canvasTex(256, 1536, (x) => {
  SYMBOL_IDS.forEach((id, i) => { x.fillStyle = '#fff3da'; x.fillRect(0, i * 256, 256, 256); x.fillStyle = '#e6bf78'; x.fillRect(0, i * 256 - 4, 256, 8); x.fillStyle = 'rgba(150,80,30,.22)'; x.fillRect(0, i * 256, 14, 256); x.fillRect(242, i * 256, 14, 256); drawSymbol(x, id, 128, i * 256 + 128, 206); });
}, { aniso: 4 });
export const symRect = i => [0.02, 1 - (i + .98) / 6, .98, 1 - (i + .02) / 6];

// Sign sheet: list of {text, bg, fg, w, h, style}. Returns texture plus uv rects, so every sign in a map is one draw call.
export function signSheet(list, W = 1024) {
  let y = 0; const rects = {}; for (const s of list) { s.y = y; y += s.h; } const H = Math.pow(2, Math.ceil(Math.log2(y)));
  const t = canvasTex(W, H, x => { for (const s of list) { x.save(); x.beginPath(); x.rect(0, s.y, s.w, s.h); x.clip(); x.translate(0, s.y);
    if (s.draw) s.draw(x, s.w, s.h); else {
      x.fillStyle = s.bg; x.fillRect(0, 0, s.w, s.h); x.textAlign = 'center'; x.textBaseline = 'middle'; let fs = s.h * (s.size || .66); x.font = `${s.wt || 400} ${fs}px ${s.num ? FONT_NUM : FONT}`; const mw = x.measureText(s.text).width; if (mw > s.w * .88) { fs *= s.w * .88 / mw; x.font = `${s.wt || 400} ${fs}px ${s.num ? FONT_NUM : FONT}`; }
      if (s.sh) { x.fillStyle = s.sh; for (let k = 1; k <= 6; k++) x.fillText(s.text, s.w / 2 + k * fs * .012, s.h * .52 + k * fs * .012); }
      x.fillStyle = s.fg; x.fillText(s.text, s.w / 2, s.h * .52); }
    x.restore(); rects[s.id] = [0 + 2 / W, 1 - (s.y + s.h - 2) / H, (s.w - 2) / W, 1 - (s.y + 2) / H]; } }, { repeat: false });
  return { t, rects };
}
// Playing-surface felts, card back etc: painted disc tops
export const rouletteTop = () => canvasTex(1024, 1024, (x, S) => { const c = S / 2, N = 38; disc(x, c, c, c, '#4a1f10'); 
  for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU; x.fillStyle = i % 19 === 0 ? '#0f8a62' : i & 1 ? '#c42a1c' : '#1f110e'; x.beginPath(); x.arc(c, c, c * .985, a, b); x.arc(c, c, c * .56, b, a, true); x.fill(); x.strokeStyle = '#e0a640'; x.lineWidth = 5; x.beginPath(); x.moveTo(c + Math.cos(a) * c * .56, c + Math.sin(a) * c * .56); x.lineTo(c + Math.cos(a) * c * .985, c + Math.sin(a) * c * .985); x.stroke();
    x.save(); x.translate(c, c); x.rotate((a + b) / 2 + Math.PI / 2); x.fillStyle = '#fff0d2'; x.font = `48px ${FONT_NUM}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i % 19 === 0 ? 0 : (i * 7) % 36 + 1), 0, -c * .885); x.restore(); }
  for (const r of [.985, .78, .56]) { x.strokeStyle = '#e0a640'; x.lineWidth = r === .78 ? 6 : 12; x.beginPath(); x.arc(c, c, c * r, 0, TAU); x.stroke(); }
  for (let i = 0; i < 16; i++) { x.fillStyle = i & 1 ? '#7a3b1c' : '#a85a24'; x.beginPath(); x.moveTo(c, c); x.arc(c, c, c * .545, i / 16 * TAU, (i + 1) / 16 * TAU); x.fill(); } }, { repeat: false });
export const sunDisc = (cols, n = 24) => canvasTex(1024, 1024, (x, S) => { const c = S / 2; disc(x, c, c, c, cols[0]); for (let i = 0; i < n; i++) { x.fillStyle = cols[1 + (i % (cols.length - 3))]; const a = i / n * TAU, w = TAU / n * .5; x.beginPath(); x.moveTo(c + Math.cos(a - w) * c * .34, c + Math.sin(a - w) * c * .34); x.lineTo(c + Math.cos(a) * c * (i & 1 ? .80 : .93), c + Math.sin(a) * c * (i & 1 ? .80 : .93)); x.lineTo(c + Math.cos(a + w) * c * .34, c + Math.sin(a + w) * c * .34); x.fill(); }
  x.lineWidth = 14; x.strokeStyle = cols[cols.length - 1]; x.beginPath(); x.arc(c, c, c - 9, 0, TAU); x.stroke(); disc(x, c, c, c * .36, cols[cols.length - 1]); disc(x, c, c, c * .33, cols[0]); fibre(x, S, 12000, .12, 77); }, { repeat: false });
export const chipDisc = () => canvasTex(1024, 1024, (x, S) => { const c = S / 2; disc(x, c, c, c, '#5a1c18'); for (let i = 0; i < 16; i++) { x.fillStyle = i & 1 ? '#8a7048' : '#5a1c18'; x.beginPath(); x.arc(c, c, c * .98, (i - .42) / 16 * TAU, (i + .42) / 16 * TAU); x.arc(c, c, c * .76, (i + .42) / 16 * TAU, (i - .42) / 16 * TAU, true); x.fill(); } disc(x, c, c, c * .74, '#9a6c2a'); disc(x, c, c, c * .71, '#0d2f2e'); disc(x, c, c, c * .52, '#9a6c2a'); disc(x, c, c, c * .50, '#123f3a');
  const r = rng(6); const cs = ['#2a6a5e', '#7d6a45', '#0a2422']; for (let i = 0; i < 900; i++) { x.globalAlpha = .55; disc(x, r() * S, r() * S, 1 + r() * 3, cs[(r() * 3) | 0]); } x.globalAlpha = 1; }, { repeat: false });
