// The Sharp's deck: card faces painted once into an atlas, card meshes, poker reading, and the gloved hands that hold the fan.
import * as THREE from 'three';
import { rankLabel, SUITS, HANDS } from '../cards.js';
import { xf, ball, lathe, plate, rrShape } from '../weapons/kit.js';
import { limb } from '../weapons/hands.js';

// ------------------------------------------------------------------ faces
const CW = 128, CH = 180, COLS = 14, S4 = 'SHCD', INK = '#211510', PAPER = '#fbf0d6', SC = { S: '#211510', H: '#c4301f', C: '#1f6b4c', D: '#d9691a' };
export const GLOW = { S: '#5a7fd0', H: '#ff5a5a', C: '#37c98a', D: '#ffb347', J: '#ff7fa5' };
let mats = null;
function round(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function suitPath(c, s, x, y, k) {
  c.save(); c.translate(x, y); c.scale(k, k); c.beginPath();
  if (s === 'H') { c.moveTo(0, 9); c.bezierCurveTo(-14, -1, -10, -11, -5, -10); c.bezierCurveTo(-2, -10, 0, -7, 0, -5); c.bezierCurveTo(0, -7, 2, -10, 5, -10); c.bezierCurveTo(10, -11, 14, -1, 0, 9); }
  if (s === 'S') { c.moveTo(0, -11); c.bezierCurveTo(3, -5, 11, -1, 9, 5); c.bezierCurveTo(7, 9, 2, 8, 1, 4); c.lineTo(4, 11); c.lineTo(-4, 11); c.lineTo(-1, 4); c.bezierCurveTo(-2, 8, -7, 9, -9, 5); c.bezierCurveTo(-11, -1, -3, -5, 0, -11); }
  if (s === 'D') { c.moveTo(0, -11); c.quadraticCurveTo(3, -4, 8, 0); c.quadraticCurveTo(3, 4, 0, 11); c.quadraticCurveTo(-3, 4, -8, 0); c.quadraticCurveTo(-3, -4, 0, -11); }
  if (s === 'C') { c.arc(0, -5.5, 5, 0, 7); c.moveTo(0, 2); c.arc(-5, 2, 5, 0, 7); c.moveTo(10, 2); c.arc(5, 2, 5, 0, 7); c.moveTo(1, 2); c.lineTo(4, 11); c.lineTo(-4, 11); c.lineTo(-1, 2); }
  c.fill(); c.restore();
}
function atlas() {
  if (mats) return mats; const cv = document.createElement('canvas'); cv.width = CW * COLS; cv.height = CH * 4; const c = cv.getContext('2d'); c.lineJoin = 'round';
  const cell = (i, j, f) => { c.save(); c.translate(i * CW, j * CH); round(c, 3, 3, CW - 6, CH - 6, 15); c.fillStyle = PAPER; c.fill(); c.save(); c.clip(); f(); c.restore(); round(c, 4, 4, CW - 8, CH - 8, 14); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.restore(); };
  for (let j = 0; j < 4; j++) for (let r = 2; r <= 14; r++) cell(r - 2, j, () => {
    const s = S4[j], big = r > 10; if (big) { c.fillStyle = SC[s]; c.globalAlpha = .16; c.beginPath(); for (let a = 0; a < 12; a += 2) { c.moveTo(84, 118); c.arc(84, 118, 150, a * Math.PI / 6, (a + 1) * Math.PI / 6); } c.fill(); c.globalAlpha = 1; }
    c.fillStyle = SC[s]; c.font = `${r === 10 ? 50 : 62}px "Spicy Rice", serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(r === 10 ? 34 : 32, 37); if (r === 10) c.scale(.84, 1); c.fillText(rankLabel(r), 0, 0); c.restore();
    suitPath(c, s, 32, 86, 1.75); suitPath(c, s, 84, 122, big ? 3.6 : 3.1);
    if (r === 11 || r === 12 || r === 13) { c.fillStyle = '#e2ad45'; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(58, 82); c.lineTo(54, 52); c.lineTo(70, 66); c.lineTo(84, 46); c.lineTo(98, 66); c.lineTo(114, 52); c.lineTo(110, 82); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff'; for (const q of [-1, 1]) { c.beginPath(); c.ellipse(84 + q * 10, 116, 7, 10, 0, 0, 7); c.fill(); c.stroke(); } c.fillStyle = INK; for (const q of [-1, 1]) { c.beginPath(); c.arc(85 + q * 9, 119, 4, 0, 7); c.fill(); } }
  });
  cell(13, 0, () => { c.fillStyle = '#a5281c'; c.fillRect(0, 0, CW, CH); c.strokeStyle = '#e2ad45'; c.lineWidth = 5; for (let i = -8; i < 16; i++) { c.beginPath(); c.moveTo(i * 22, 0); c.lineTo(i * 22 + CH, CH); c.moveTo(i * 22, 0); c.lineTo(i * 22 - CH, CH); c.stroke(); } c.fillStyle = PAPER; c.strokeStyle = INK; c.beginPath(); c.arc(CW / 2, CH / 2, 32, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#a5281c'; suitPath(c, 'S', CW / 2, CH / 2, 1.9); });
  cell(13, 1, () => { c.fillStyle = '#ff7fa5'; c.font = '62px "Spicy Rice", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#d8327a'; c.fillText('★', 33, 40); c.font = '22px "Spicy Rice", serif'; c.fillText('WILD', 38, 84); ['#c4301f', '#e2ad45', '#0fa3a0'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.moveTo(62 + i * 14, 128); c.quadraticCurveTo(48 + i * 26, 74, 54 + i * 30, 92); c.lineTo(84 + i * 10, 128); c.fill(); }); c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(84, 138, 24, 0, 7); c.fill(); c.stroke(); c.fillStyle = INK; for (const q of [-1, 1]) { c.beginPath(); c.arc(84 + q * 8, 133, 4, 0, 7); c.fill(); } c.beginPath(); c.arc(84, 140, 12, .2, 2.9); c.stroke(); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return mats = { tex: t, vm: new THREE.MeshBasicMaterial({ map: t, alphaTest: .5, fog: false }), world: new THREE.MeshBasicMaterial({ map: t, alphaTest: .5, side: THREE.DoubleSide }), glow: new THREE.MeshBasicMaterial({ color: '#37e08c', fog: false }), hot: new THREE.MeshBasicMaterial({ color: '#ffc93f', fog: false }), trail: {} };
}
export const cardMats = atlas;
export const trailMat = s => atlas().trail[s] ||= new THREE.MeshBasicMaterial({ color: GLOW[s], transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false, fog: false });
const geos = {};
/** plane 1 wide, 1.4 tall, facing +Z, showing a card id, 'back' or 'joker' */
export function cardGeo(id) {
  if (geos[id]) return geos[id]; const g = new THREE.PlaneGeometry(1, 1.4), u = g.attributes.uv, [i, j] = id === 'back' ? [13, 0] : id === 'joker' ? [13, 1] : [+id.slice(1) - 2, S4.indexOf(id[0])];
  for (let k = 0; k < 4; k++) u.setXY(k, (i + .015 + u.getX(k) * .97) / COLS, 1 - (j + .012 + (1 - u.getY(k)) * .976) / 4); return geos[id] = g;
}
let rimG = null; export const rimGeo = () => rimG ||= new THREE.ShapeGeometry(rrShape(1.14, 1.54, .16), 5);

// ------------------------------------------------------------------ deck and hand reading
export function freshDeck(joker, rnd = Math.random) { const d = []; for (const s of S4) for (let r = 2; r <= 14; r++) d.push({ id: s + r, rank: r, suit: s }); if (joker) d.push({ id: 'joker', rank: 14, suit: 'J', w: true }); for (let i = d.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [d[i], d[j]] = [d[j], d[i]]; } return d; }
const out = (i, use) => ({ i, id: HANDS[i].id, name: HANDS[i].name, use });
function run(cs, need) { const by = {}; for (const c of cs) { by[c.rank] ||= c; if (c.rank === 14) by[1] ||= c; } for (let hi = 14; hi >= need; hi--) { const u = []; for (let k = 0; k < need && by[hi - k]; k++) u.push(by[hi - k]); if (u.length === need) { u.hi = hi; return u; } } return null; }
function plain(cs, need) {
  if (!cs.length) return out(0, []); const by = {}, su = {}; for (const c of cs) { (by[c.rank] ||= []).push(c); (su[c.suit] ||= []).push(c); }
  const g = Object.values(by).sort((a, b) => b.length - a.length || b[0].rank - a[0].rank), fl = Object.values(su).find(a => a.length >= need);
  if (fl) { const s = run(fl, need); if (s) return out(s.hi === 14 && need === 5 ? 9 : 8, s); }
  if (g[0].length >= 4) return out(7, g[0].slice(0, 4)); const p2 = g.find((a, i) => i && a.length >= 2); if (g[0].length === 3 && p2) return out(6, [...g[0], ...p2.slice(0, 2)]);
  if (fl) return out(5, fl.sort((a, b) => b.rank - a.rank).slice(0, 5)); const s = run(cs, need); if (s) return out(4, s);
  if (g[0].length === 3) return out(3, g[0]); if (g[0].length === 2 && p2) return out(2, [...g[0], ...p2]); if (g[0].length === 2) return out(1, g[0]); return out(0, [g[0][0]]);
}
/** best poker hand inside any number of cards. Wild ones (c.w) stand in for whatever helps most */
export function readHand(cs, need = 5) {
  const W = cs.filter(c => c.w), n = W.length, R = cs.filter(c => !c.w); if (!n || !R.length) return plain(cs, need); const by = {}, su = {}; for (const c of R) { (by[c.rank] ||= []).push(c); (su[c.suit] ||= []).push(c); }
  const g = Object.values(by).sort((a, b) => b.length - a.length || b[0].rank - a[0].rank), [x, y = []] = g, fill = (u, m) => [...u, ...W.slice(0, Math.max(0, m - u.length))];
  const line = a => { const r = {}; for (const c of a) { r[c.rank] ||= c; if (c.rank === 14) r[1] ||= c; } for (let hi = 14; hi >= need; hi--) { const u = []; for (let k = 0; k < need; k++) if (r[hi - k]) u.push(r[hi - k]); if (u.length + n >= need) { const o = fill(u, need); o.hi = hi; return o; } } return null; };
  let f = null; for (const s in su) if (su[s].length + n >= need) { const l = line(su[s]); if (l && !(f?.hi >= l.hi)) f = l; } if (f) return out(f.hi === 14 && need === 5 ? 9 : 8, f);
  if (x.length + n >= 4) return out(7, fill(x.slice(0, 4), 4)); if (y.length && Math.max(0, 3 - x.length) + Math.max(0, 2 - y.length) <= n) return out(6, fill([...x.slice(0, 3), ...y.slice(0, 2)], 5));
  const fl = Object.values(su).find(a => a.length + n >= need); if (fl) return out(5, fill(fl.sort((a, b) => b.rank - a.rank).slice(0, 5), need)); const l = line(R); if (l) return out(4, l); return x.length + n >= 3 ? out(3, fill(x, 3)) : out(1, fill(x, 2));
}
/** the cards worth keeping: the made hand, or four towards a flush or straight while there are still cards to come */
export function keep(cs, h, need, more) {
  if (h.i > 1 || !more) return h.use; for (const s of S4) { const f = cs.filter(c => c.suit === s || c.w); if (f.length === need - 1) return f; } if (h.i === 0) { const r = run(cs, need - 1); if (r) return r; } return h.use;
}

// ------------------------------------------------------------------ gloved hands
function arm(K, part, from, to) {
  const D = new THREE.Vector3(...to).sub(new THREE.Vector3(...from)), L = D.length(), m = new THREE.Matrix4().compose(new THREE.Vector3(...from), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), D.normalize()), new THREE.Vector3(1, 1, 1)), A = (g, f) => K.add(part, g.applyMatrix4(m), f);
  A(lathe([[.026, .050], [.032, .044], [.032, .030], [.026, .022], [.022, 0]], 14), 'glove'); A(lathe([[.034, .066], [.037, .062], [.037, .044], [.028, .040]], 14), 'ivory'); A(lathe([[.054, L], [.043, .066], [.039, .058], [.032, .058]], 14), 'teal');
}
/** left hand cupping the bottom of the fan, right hand ready to flick. Fan pivot is the origin */
export function buildHands(K, tint) {
  const A = (p, g, f = 'glove') => K.add(p, g, f);
  A('body', xf(ball(.034, 12, 8), .000, -.012, -.030, 0, 0, 0, 1.15, 1, .75)); for (let i = 0; i < 4; i++) { const x = -.036 + i * .024; A('body', limb([x, -.020, -.030], [x * 1.25, .034, -.020], .0125)); }
  A('body', xf(ball(.024, 10, 7), -.030, -.016, .004)); A('body', limb([-.034, -.018, .012], [-.010, .010, .022], .0135)); A('body', limb([-.010, .010, .022], [.016, .026, .017], .0115)); arm(K, 'body', [-.012, -.036, -.020], [-.075, -.27, .13]);
  K.part('right', .150, .030, .050); const o = [.150, .030, .050], q = (x, y, z) => [o[0] + x, o[1] + y, o[2] + z];
  A('right', xf(ball(.031, 12, 8), ...q(0, 0, 0), 0, 0, 0, .95, 1.1, .85)); A('right', limb(q(-.010, .020, -.010), q(-.030, .046, -.024), .0125)); A('right', limb(q(-.030, .046, -.024), q(-.052, .042, -.030), .0112)); A('right', limb(q(-.020, .000, .008), q(-.046, .024, -.016), .0125));
  for (let i = 0; i < 3; i++) { A('right', limb(q(.004 + i * .013, .020 - i * .008, -.012), q(.002 + i * .013, .040 - i * .013, -.034), .0115)); A('right', limb(q(.002 + i * .013, .040 - i * .013, -.034), q(-.010 + i * .012, .018 - i * .010, -.040), .0108)); }
  arm(K, 'right', q(.006, -.026, .010), q(.075, -.20, .16));
}
/** a plain fan for the shop, where there is no live hand */
export function buildShopFan(K, n, spread, style) {
  const sh = s => { const S = new THREE.Shape(); if (s) { S.moveTo(0, .02); S.lineTo(.014, 0); S.lineTo(0, -.02); S.lineTo(-.014, 0); } else { S.moveTo(0, -.018); S.bezierCurveTo(-.03, .002, -.018, .022, 0, .010); S.bezierCurveTo(.018, .022, .03, .002, 0, -.018); } return S; };
  for (let i = 0; i < n; i++) { const a = -(i - (n - 1) / 2) * spread, P = (g, x, y, z) => xf(xf(g, x, .175 + y, z), 0, 0, i * .008, 0, 0, a); K.add('body', xf(P(plate(rrShape(.100, .142, .013), .003, .001), 0, 0, 0), 0, 0, 0, 0, -Math.PI / 2, 0), style); K.add('body', xf(P(plate(sh(i & 1), .002, .001), 0, 0, .0042), 0, 0, 0, 0, -Math.PI / 2, 0), i & 1 ? 'red' : 'ink'); }
}
