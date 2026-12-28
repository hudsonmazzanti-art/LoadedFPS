// The Sharp's deck: card faces painted once into an atlas, card meshes, poker reading, and the gloved hands that hold the fan.
import * as THREE from 'three';
import { rankLabel, SUITS, HANDS } from '../cards.js';
import { xf, box, ball, torus, plate, rrShape, hose } from '../weapons/kit.js';
import { sleeve, glove, stitch } from '../weapons/hands.js';
import { spr, ease, hump } from '../weapons/critters.js';

// ------------------------------------------------------------------ faces
const PI = Math.PI;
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
export const trailMat = s => atlas().trail[s] ||= new THREE.MeshBasicMaterial({ color: GLOW[s], forceSinglePass: true, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false, fog: false });
const geos = {};
/** plane 1 wide, 1.4 tall, facing +Z, showing a card id, 'back' or 'joker' */
export function cardGeo(id) {
  if (geos[id]) return geos[id]; const g = new THREE.PlaneGeometry(1, 1.4, 4, 1), u = g.attributes.uv, P = g.attributes.position, [i, j] = id === 'back' ? [13, 0] : id === 'joker' ? [13, 1] : [+id.slice(1) - 2, S4.indexOf(id[0])];
  for (let k = 0; k < u.count; k++) { P.setZ(k, .10 * (.5 - 2 * P.getX(k) ** 2)); u.setXY(k, (i + .015 + u.getX(k) * .97) / COLS, 1 - (j + .012 + (1 - u.getY(k)) * .976) / 4); } g.computeVertexNormals(); return geos[id] = g; // real cards are never flat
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

// ------------------------------------------------------------------ gloved hands, and what each deck comes out of
/** left hand cupping the bottom of the fan, right hand ready to flick. Fan pivot is the origin */
export function cupHand(K, arm = 'la') { // the hand that holds the fan
  const A = (p, g, f = 'glove', o) => K.add(p, g, f, o);
  A('body', glove([[0, -.014, -.028], [.042, .036, .025]], [[-.004, -.022, -.024], [-.012, -.034, -.016], [-.022, -.058, .006]], [-1, 0, 1].map(i => [[i * .026, -.018, -.030], [i * .033, .010, -.031], [i * .036, .030, -.027], [i * .037, .048, -.016]]), [[-.024, -.026, -.002], [-.050, -.012, .018], [-.041, .012, .024], [-.018, .026, .020]]));
  K.part(arm, -.085, -.27, .15); sleeve(K, 'body', arm, [-.012, -.034, -.016], [-.085, -.27, .15], .92);
}
export function flickHand(K) { // the hand that throws
  const A = (p, g, f = 'glove', o) => K.add(p, g, f, o);
  K.part('right', .150, .030, .050); const o = [.150, .030, .050], q = (x, y, z) => [o[0] + x, o[1] + y, o[2] + z];
  A('right', glove([q(0, -.002, 0), [.032, .036, .028]], [q(0, -.008, .002), q(.006, -.024, .010), q(.022, -.048, .028)], [[q(-.004, .016, -.008), q(-.024, .046, -.020), q(-.042, .050, -.028), q(-.058, .042, -.032)], [q(.012, .016, -.010), q(.006, .040, -.034), q(-.004, .032, -.048), q(-.010, .014, -.046)], [q(.024, .002, -.008), q(.024, .022, -.036), q(.014, .014, -.050), q(.006, -.002, -.046)]], [q(-.014, -.002, .012), q(-.038, .006, .006), q(-.050, .018, -.006), q(-.056, .028, -.020)]));
  stitch(K, 'right', [0, 1, 2].map(i => [q(.014 + i * .008, .022 - i * .012, .016 + i * .001), q(.017 + i * .008, .012 - i * .012, .0225 - i * .003), q(.020 + i * .007, .002 - i * .011, .0245 - i * .004)]));
  K.part('ra', .235, -.19, .25); sleeve(K, 'right', 'ra', q(.006, -.024, .010), [.235, -.19, .25], .95); K.spot('handR', 'right', ...q(.034, .004, .014)); K.spot('ringR', 'right', ...q(-.030, .058, -.022));
}
export function buildHands(K, id) {
  const A = (p, g, f = 'glove', o) => K.add(p, g, f, o); cupHand(K); flickHand(K);
  K.spot('handL', 'body', -.044, -.004, .034); K.spot('ringL', 'body', .034, .018, -.012); K.spot('barrel', 'body', .046, -.040, .030); K.spot('top', 'body', 0, .02, .034); K.spot('butt', 'body', -.02, -.07, .02);
  if (id === 'flick') { // the tuck box the deck came in. Its lid snaps at every throw
    const C = [.012, -.022, .018]; A('body', xf(box(.076, .058, .034, .005), ...C), 'red'); A('body', xf(box(.078, .010, .036, .003), C[0], C[1] - .016, C[2]), 'engrave'); A('body', xf(plate(suitShape(.017), .003, .001, 5), C[0], C[1] + .010, C[2] + .0175), 'ivory', { em: .3 });
    K.part('lid', C[0], C[1] + .029, C[2] + .017); A('lid', xf(box(.074, .026, .005, .002), C[0], C[1] + .036, C[2] + .024, .9), 'red'); A('lid', xf(box(.040, .010, .0055, .002), C[0], C[1] + .044, C[2] + .034, .9), 'ivory');
  } else if (id === 'riffle') { // a brass shuffler with a little crank
    const C = [.008, -.022, .020]; A('body', xf(box(.090, .060, .040, .010), ...C), 'engrave'); for (const s of [-1, 1]) { A('body', xf(box(.004, .046, .030, .001), C[0] + s * .020, C[1] + .022, C[2], 0, 0, -s * .22), 'ivory'); A('body', xf(box(.0055, .046, .031, .001), C[0] + s * .0255, C[1] + .021, C[2], 0, 0, -s * .22), 'red'); } A('body', xf(box(.050, .020, .003, .001), C[0], C[1] - .006, C[2] + .0205), 'ink'); A('body', xf(plate(suitShape(.009), .002, .0008, 4), C[0], C[1] - .006, C[2] + .022), 'red', { em: .4 });
    K.part('crank', C[0] - .052, C[1], C[2] + .004); A('crank', xf(torus(.017, .0038, 6, 18), C[0] - .053, C[1], C[2] + .004, 0, PI / 2), 'steel'); for (let i = 0; i < 2; i++) A('crank', xf(box(.004, .034, .006, .001), C[0] - .053, C[1], C[2] + .004, i * PI / 2), 'steel'); A('crank', xf(ball(.0085, 9, 6), C[0] - .061, C[1] + .017, C[2] + .004), 'red');
  } else { // a spur rowel holds the seven together, and spins like one
    const C = [.004, -.014, .040]; K.part('spur', ...C); const S = new THREE.Shape(); for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2 + PI / 2, r = i & 1 ? .021 : .043; i ? S.lineTo(Math.cos(a) * r, Math.sin(a) * r) : S.moveTo(Math.cos(a) * r, Math.sin(a) * r); } S.closePath(); A('spur', xf(plate(S, .007, .0025, 1), ...C), 'engrave'); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2 + PI / 2; A('spur', xf(ball(.0048, 7, 5), C[0] + Math.cos(a) * .043, C[1] + Math.sin(a) * .043, C[2] + .003), 'pearl'); }
    A('body', xf(ball(.0125, 11, 7), C[0], C[1], C[2] + .006, 0, 0, 0, 1, 1, .6), 'ruby', { em: .2 }); A('body', hose([[C[0], C[1], C[2] - .010], [C[0] + .030, C[1] - .022, C[2] - .018], [C[0] + .034, C[1] - .040, C[2] - .030]], [.009, .008, .007], 7, 3), 'steel');
  }
}
export const suitShape = s => { const S = new THREE.Shape(); S.moveTo(0, s * 1.2); S.bezierCurveTo(s * .3, s * .7, s, s * .3, s * .9, -s * .3); S.bezierCurveTo(s * .8, -s * .7, s * .3, -s * .7, s * .12, -s * .35); S.lineTo(s * .4, -s); S.lineTo(-s * .4, -s); S.lineTo(-s * .12, -s * .35); S.bezierCurveTo(-s * .3, -s * .7, -s * .8, -s * .7, -s * .9, -s * .3); S.bezierCurveTo(-s, s * .3, -s * .3, s * .7, 0, s * 1.2); return S; };
export function deckAct(p, s, st, dt) {
  const f = st.fi === 1 ? st.fk : -1, joy = st.win + st.joy;
  if (p.lid) p.lid.rotation.x = -.15 - Math.max(-.2, spr(st, 'lid', joy > .1 ? .9 + .5 * Math.sin(s.t * 13) : f >= 0 ? 1.1 * Math.max(0, Math.sin(f * 25)) : 0, 260, 9, dt, st.fired ? 20 : 0)); // snap
  if (p.crank) { const v = spr(st, 'spin', joy > .1 ? 14 : f >= 0 ? 16 * hump(f) : .5, 22, 7, dt, st.fired ? 30 : 0); st.a -= v * dt; p.crank.rotation.x = st.a; }
  if (p.spur) { const v = spr(st, 'spin', joy > .1 ? 12 : f >= 0 ? 18 * hump(f) : .25, 14, 4, dt, st.fired ? 26 : 0); st.a -= v * dt; p.spur.rotation.z = st.a; p.spur.scale.setScalar(1 + .10 * ease(Math.abs(v) / 18)); }
}
/** a plain fan for the shop, where there is no live hand */
export function buildShopFan(K, n, spread, style) {
  const sh = s => { const S = new THREE.Shape(); if (s) { S.moveTo(0, .02); S.lineTo(.014, 0); S.lineTo(0, -.02); S.lineTo(-.014, 0); } else { S.moveTo(0, -.018); S.bezierCurveTo(-.03, .002, -.018, .022, 0, .010); S.bezierCurveTo(.018, .022, .03, .002, 0, -.018); } return S; };
  for (let i = 0; i < n; i++) { const a = -(i - (n - 1) / 2) * spread, P = (g, x, y, z) => xf(xf(g, x, .175 + y, z), 0, 0, i * .008, 0, 0, a); K.add('body', xf(P(plate(rrShape(.100, .142, .013), .003, .001), 0, 0, 0), 0, 0, 0, 0, -Math.PI / 2, 0), style); K.add('body', xf(P(plate(sh(i & 1), .002, .001), 0, 0, .0042), 0, 0, 0, 0, -Math.PI / 2, 0), i & 1 ? 'red' : 'ink'); }
}
