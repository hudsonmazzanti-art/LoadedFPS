import * as THREE from 'three';
import * as W from '../src/weapons-art.js';
import { WEAPON_IDS, SKINS, STRIP } from '../src/config.js';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); document.body.appendChild(r.domElement); r.setPixelRatio(1);
function bg() { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, '#7a2a18'); l.addColorStop(.5, '#d9702e'); l.addColorStop(.52, '#6b2417'); l.addColorStop(1, '#8c3a20'); g.fillStyle = l; g.fillRect(0, 0, 64, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const BG = bg();
function scene() { const s = new THREE.Scene(); s.background = BG; s.add(new THREE.HemisphereLight('#ffe9c8', '#7a3b2c', 2.0)); const d = new THREE.DirectionalLight('#fff0d2', 2.2); d.position.set(3, 6, 4); s.add(d); return s; }
const S = (o = {}) => ({ t: 1.3, recoil: 0, reload: -1, bobX: 0, bobY: 0, ammo: 1, loaded: false, ...o });
const info = {};
function run(m, o) { // settle, then replay the pose with small steps
  const base = S({ ...o, recoil: 0 }); if (base.reload > 0) for (let q = 0; q < base.reload; q += .02) m.animate(.02, { ...base, reload: q, t: q });
  for (let i = 0; i < 20; i++) m.animate(.016, base); if (o && o.recoil) { m.animate(.004, S({ ...o, recoil: 1 })); m.animate(.012, S(o)); } }
const cam = new THREE.PerspectiveCamera(70, 1, .01, 100);
function view(sc, w, id, skin, vx, vy, vw, vh, o = {}) {
  const m = W.createWeaponModel(id, skin); W.viewPose(id, vw / vh, m.root); const h = new THREE.Group(); h.add(m.root); sc.add(h);
  (o.reels || [10, 0, 5]).forEach((p, i) => m.setReel(i, p)); if (o.glow) o.glow.forEach((g, i) => m.setReelGlow(i, g)); run(m, o.s);
  if (o.spin) { for (let k = 0; k < 6; k++) { [0, 1, 2].forEach(i => m.setReel(i, 3 + k * .35 + i * 2)); m.animate(.016, S(o.s)); } }
  cam.fov = 70; cam.aspect = vw / vh; cam.position.set(0, 0, 0); cam.rotation.set(0, 0, 0); cam.updateProjectionMatrix();
  r.setViewport(vx, vy, vw, vh); r.setScissor(vx, vy, vw, vh); r.setScissorTest(true); r.info.autoReset = false; r.info.reset(); r.render(sc, cam);
  info[id] = { calls: r.info.render.calls, tris: r.info.render.triangles };
  if (o.probe) o.probe(m, cam);
  sc.remove(h); m.dispose();
}
function grid(n, cols, vw, vh, fn) { const rows = Math.ceil(n / cols); r.setSize(cols * vw, rows * vh); const sc = scene(); for (let i = 0; i < n; i++) fn(sc, i, (i % cols) * vw, (rows - 1 - (i / cols | 0)) * vh); }
function obj(sc, o, vx, vy, vw, vh, p, look, fov = 30) { sc.add(o); cam.fov = fov; cam.aspect = vw / vh; cam.position.set(...p); cam.lookAt(...look); cam.updateProjectionMatrix(); r.setViewport(vx, vy, vw, vh); r.setScissor(vx, vy, vw, vh); r.setScissorTest(true); r.render(sc, cam); sc.remove(o); }
const X = window.X = {
  info,
  portrait: (o) => grid(10, 10, 390, 844, (sc, i, x, y) => view(sc, 0, WEAPON_IDS[i], 'house', x, y, 390, 844, o)),
  land: (o) => grid(10, 4, 844, 390, (sc, i, x, y) => view(sc, 0, WEAPON_IDS[i], 'house', x, y, 844, 390, o)),
  one: (id, skin, w, h, o) => { r.setSize(w, h); view(scene(), 0, id, skin, 0, 0, w, h, o); },
  states: (id, w, h) => { const q = [{}, { s: { recoil: 1 } }, { s: { recoil: .6 } }, { s: { recoil: .25, ammo: .5 } }, { s: { reload: .05 }, spin: 1 }, { s: { reload: .3 }, spin: 1 }, { s: { reload: .6 }, spin: 1 }, { s: { loaded: true }, reels: [10, 10, 10], glow: ['#ff3b5c', '#ff3b5c', '#ff3b5c'] }]; grid(8, 4, w, h, (sc, i, x, y) => view(sc, 0, id, 'house', x, y, w, h, q[i])); },
  skins: (id, n0) => { const k = Object.keys(SKINS); grid(12, 4, 480, 400, (sc, i, x, y) => obj(sc, W.createPickup('gun_' + (id || WEAPON_IDS[i % 6]), k[i]), x, y, 480, 400, [-1.1, .75, 1.6], [0, 0, 0], 32)); },
  side: (back) => grid(10, 4, 700, 420, (sc, i, x, y) => obj(sc, W.createPickup('gun_' + WEAPON_IDS[i]), x, y, 700, 420, back ? [1.5, .7, 1.5] : [-1.0, .45, 1.9], [0, 0, 0], 29)),
  props: () => { const L = [['p', 'drink'], ['p', 'die'], ['j', 'card'], ['j', 'chip'], ['j', 'laser'], ['j', 'die'], ['j', 'ball'], ['j', 'coin']]; grid(8, 4, 420, 420, (sc, i, x, y) => { const [k, n] = L[i], o = k === 'p' ? W.createPickup(n) : W.createProjectile(n); const d = k === 'p' ? 1 : .55; obj(sc, o, x, y, 420, 420, [.9 * d, (n === 'drink' ? .75 : .8) * d, 1.5 * d], [0, n === 'drink' ? .29 : 0, 0], 28); }); },
  chips: () => { r.setSize(900, 500); const sc = scene(), m = W.getChipInstanced(200), M = new THREE.Matrix4(), C = new THREE.Color(), cs = ['#d8321f', '#0fa3a0', '#f3b63a', '#0c6b52', '#ff7fa5', '#1d0f0c']; let n = 0; for (let i = 0; i < 6; i++) for (let j = 0; j < 4 + i; j++) { M.makeRotationY(j * 1.3).setPosition((i - 2.5) * .34, .02 + j * .042, 0); m.setMatrixAt(n, M); m.setColorAt(n++, C.set(cs[i])); } m.count = n; info.chipTris = m.geometry.attributes.position.count / 3; obj(sc, m, 0, 0, 900, 500, [0, 1.3, 2.4], [0, .15, 0], 40); },
  // Numeric reel check: for each integer pos find the strip cell under the payline ray from the eye
  verify: () => { const out = []; for (const [w, h] of [[390, 844], [844, 390]]) for (const id of WEAPON_IDS) { const sc = scene(); r.setSize(w, h); view(sc, 0, id, 'house', 0, 0, w, h, { probe: (m) => { m.root.updateWorldMatrix(true, true); const n = new THREE.Vector3(0, 0, 1).transformDirection(m.drums.matrixWorld), px = (x, a) => { const v = new THREE.Vector3(x, Math.sin(a) * .05, Math.cos(a) * .05).applyMatrix4(m.drums.matrixWorld).project(cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; }; const e = new THREE.Vector3(0, 0, .05).applyMatrix4(m.drums.matrixWorld).negate().normalize(); const c = px(0, 0), L = px(-.0245, 0), R = px(.0245, 0), T = px(0, .46), B = px(0, -.46); out.push([id, w + 'x' + h, 'payline y%', (c[1] / h * 100).toFixed(0), 'cell px', (R[0] - L[0]).toFixed(0) + 'x' + (B[1] - T[1]).toFixed(0), 'x', px(-.08, 0)[0].toFixed(0) + '..' + px(.08, 0)[0].toFixed(0), 'eye angle', (Math.acos(n.dot(e)) * 57.3).toFixed(0)].join(' ')); } }); } return out; },
  nan: () => { const o = []; const chk = (n, r) => r.traverse(x => { if (x.geometry) for (const k in x.geometry.attributes) if (x.geometry.attributes[k].array.some(v => !Number.isFinite(v))) o.push(n + ':' + x.name + ':' + k); }); for (const id of WEAPON_IDS) { chk(id, W.createWeaponModel(id, 'house').root); chk('p' + id, W.createPickup('gun_' + id)); } for (const k of ['drink', 'die']) chk(k, W.createPickup(k)); for (const k of ['card', 'chip', 'laser', 'die', 'ball', 'coin']) chk(k, W.createProjectile(k)); chk('inst', W.getChipInstanced(3)); return o; },
  strip: () => { grid(13, 13, 150, 340, (sc, i, x, y) => { const m = W.createWeaponModel('snake', 'house', { hands: false }); [0, 1, 2].forEach(k => m.setReel(k, i < 12 ? i + (k - 1) * .25 : 11.999)); m.animate(0, S()); m.root.updateMatrixWorld(true); const c = new THREE.Vector3(0, .052, .012), n = new THREE.Vector3(0, 0, 1).transformDirection(m.drums.matrixWorld); obj(sc, m.root, x, y, 150, 340, c.clone().addScaledVector(n, .5).toArray(), c.toArray(), 26); m.dispose(); }); return STRIP; },
  tris: () => { const o = {}; for (const id of WEAPON_IDS) { const m = W.createWeaponModel(id, 'house'), n = W.createWeaponModel(id, 'house', { hands: false }); const T = (m) => { let t = 0, c = 0; m.root.traverse(x => { if (x.isMesh) { c++; t += (x.geometry.index || x.geometry.attributes.position).count / 3; } }); return [c, t]; }; o[id] = [...T(m), 'nohands ' + T(n)[1]].join(' '); } return o; },
};
import { getDecals } from '../src/weapons/skins.js';
X.atlas = () => { const i = getDecals().image; r.setSize(1024, 1024); const s = new THREE.Scene(); const c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2); c.position.z = 1; s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: getDecals() }))); r.setViewport(0, 0, 1024, 1024); r.setScissorTest(false); r.render(s, c); void i; };
window.READY = true;
