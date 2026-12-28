import * as THREE from 'three';
import { createEnemyModel, enemyTemplate } from '../src/enemies-art.js';
import { ENEMIES } from '../src/config.js';
import { createFilm } from '../src/film.js';
const W = 1500, H = 1000;
const ren = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); ren.setPixelRatio(1); ren.setSize(W, H); document.body.style.margin = 0; document.body.append(ren.domElement);
const mkScene = () => { const s = new THREE.Scene(); s.background = new THREE.Color('#6e2b1c'); s.add(new THREE.HemisphereLight('#fff0d2', '#7a3b1c', 2.0)); const d = new THREE.DirectionalLight('#ffe2b8', 2.0); d.position.set(3, 7, 5); s.add(d);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshLambertMaterial({ color: '#a03a20' })); f.rotation.x = -Math.PI / 2; s.add(f); s.fl = f; return s; };
window.THREE = THREE; window.ENEMIES = ENEMIES; window.createEnemyModel = createEnemyModel; window.enemyTemplate = enemyTemplate; window.ren = ren; window.mkScene = mkScene;
const base = { t: 0, speed: 0, mode: 'idle', p: 0, hp: 1, hurt: 0, spawn: 1, burn: 0, shock: 0, air: false };
// run a model to a pose the way the game would: ramps p through the mode
const pose = window.pose = (m, o = {}) => {
  m.reset(); const D = o.data, s = { ...base, ...o }, dt = 1 / 15;
  const run = (n, fn) => { for (let i = 1; i <= n; i++) { fn && fn(i / n); m.animate(dt, s); } };
  if (o.mode === 'windup' || o.mode === 'attack' || o.mode === 'dead') {
    if (o.mode === 'attack') { s.mode = 'windup'; run(12, (k) => { s.p = k; }); s.mode = 'attack'; }
    run(Math.max(1, Math.round(12 * o.p)), (k) => { s.p = o.p * k; });
  } else if (o.spawn !== undefined) run(Math.max(1, Math.round(15 * o.spawn)), (k) => { s.spawn = o.spawn * k; });
  else run(o.frames || 15); return m; };
let film = null;
const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 200);
// cells: [{type, o, yaw, spheres, dist, fov}]
window.sheet = (cells, cols, opt = {}) => {
  const rows = Math.ceil(cells.length / cols), w = Math.floor(W / cols), h = Math.floor(H / rows); let ctx = null; document.getElementById('film')?.remove();
  if (opt.film) { const cv = document.createElement('canvas'); cv.id = 'film'; cv.width = W; cv.height = H; cv.style.cssText = 'position:fixed;left:0;top:0;z-index:9'; document.body.append(cv); ctx = cv.getContext('2d'); } ren.setScissorTest(true); ren.info.autoReset = false; ren.info.reset(); ren.setScissorTest(false); ren.setViewport(0, 0, W, H); ren.clear(); ren.setScissorTest(true);
  cells.forEach((c, i) => {
    const sc = mkScene(), m = createEnemyModel(c.type, c.look ?? 0), e = ENEMIES[c.type]; if (c.reels) m.setReels(c.reels); pose(m, c.o); m.root.rotation.y = c.yaw || 0; sc.add(m.root); const fl = e.flying && c.far ? 3 : 0; m.root.position.y = fl; if (e.flying) sc.fl.position.y = c.far ? 0 : -0.35;
    if (c.spheres) { const q = new THREE.Mesh(new THREE.SphereGeometry(e.head.r, 16, 10), new THREE.MeshBasicMaterial({ color: '#00ff66', wireframe: true, transparent: true, opacity: .35, depthTest: false })); q.position.y = e.head.y; sc.add(q); const b = new THREE.Mesh(new THREE.CylinderGeometry(e.radius, e.radius, e.height, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#fff', wireframe: true, transparent: true, opacity: .25, depthTest: false })); b.position.y = e.height / 2; sc.add(b); }
    const zoom = opt.zoom || 1; const big = e.height * (c.pad || 1.35);
    if (c.far) { cam.fov = 70 / 1; cam.aspect = w / h; cam.position.set(0, 1.65, 25); cam.lookAt(0, 1.65, 0); if (c.crop) { cam.fov = 2 * Math.atan(c.crop / 25) * 180 / Math.PI; } }
    else { cam.fov = 24; cam.aspect = w / h; const need = Math.max(big, e.radius * 2.6 * (c.pad || 1.35) / cam.aspect), d = need / 2 / Math.tan(12 * Math.PI / 180); cam.position.set(0, e.height * .62 + d * .10, d); cam.lookAt(0, e.height * .52, 0); }
    cam.updateProjectionMatrix(); if (ctx) { ren.setScissorTest(false); ren.setSize(w, h); film ||= createFilm(ren); film.set({ mode: opt.film, calm: true }); film.render(sc, cam, null, null, 1); ctx.drawImage(ren.domElement, i % cols * w, Math.floor(i / cols) * h); ren.setSize(W, H); m.dispose(); return; } const r = Math.floor(i / cols), x = (i % cols) * w, y = H - (r + 1) * h; ren.setViewport(x, y, w, h); ren.setScissor(x, y, w, h); ren.render(sc, cam); m.dispose();
  });
};
window.ready = true;
// where the triangles go, and flat black shapes at 60 px
window.partCount = (t) => { const T = enemyTemplate(t), g = T.geometry, si = g.attributes.skinIndex, o = {}; for (let i = 0; i < g.index.count; i += 3) { const n = T.bones[si.getX(g.index.getX(i))].name; o[n] = (o[n] || 0) + 1; } return Object.entries(o).sort((a, b) => b[1] - a[1]).map((e) => e.join(' ')).join(', '); };
window.shapes = (types, px = 60) => { const cv = document.createElement('canvas'); cv.id = 'film'; cv.width = W; cv.height = H; cv.style.cssText = 'position:fixed;left:0;top:0;z-index:9'; document.getElementById('film')?.remove(); document.body.append(cv); const c = cv.getContext('2d'); c.fillStyle = '#f3e3bf'; c.fillRect(0, 0, W, H); ren.setScissorTest(false); ren.setPixelRatio(1); ren.setSize(px * 2, px * 2);
  types.forEach((t, i) => { const m = createEnemyModel(t, 0), e = ENEMIES[t], s = new THREE.Scene(); s.background = new THREE.Color('#f3e3bf'); pose(m, {}); m.root.rotation.y = .3; s.overrideMaterial = null; m.mesh.material = new THREE.MeshBasicMaterial({ color: 0 }); s.add(m.root); const k = e.height * 1.0, cm = new THREE.OrthographicCamera(-k, k, k * 1.5, -k * .5, .1, 50); cm.position.set(0, 0, 20); ren.render(s, cm); c.drawImage(ren.domElement, i % 8 * 180 + 10, Math.floor(i / 8) * 150 + 10); c.imageSmoothingEnabled = false; m.dispose(); }); ren.setSize(W, H); };
// very close: head and one hand
window.close = (list) => { let old = cam.fov; const cols = 4, w = W / cols | 0, h = H / Math.ceil(list.length / cols) | 0; document.getElementById('film')?.remove(); const cv = document.createElement('canvas'); cv.id = 'film'; cv.width = W; cv.height = H; cv.style.cssText = 'position:fixed;left:0;top:0;z-index:9'; document.body.append(cv); const c = cv.getContext('2d'); film ||= createFilm(ren); film.set({ mode: 'color', calm: true }); ren.setScissorTest(false); ren.setSize(w, h);
  list.forEach(([t, look, what], i) => { const m = createEnemyModel(t, look), e = ENEMIES[t], sc = mkScene(); pose(m, {}); m.root.rotation.y = .4; sc.add(m.root); m.root.updateMatrixWorld(true); const b = m.rig.get(what === 'hand' ? 'haL' : 'head') , v = new THREE.Vector3(); b.getWorldPosition(v); const r = what === 'hand' ? .55 : e.height * .55; cam.fov = 24; cam.aspect = w / h; if (what === 'hand') v.y -= .15; else v.y = e.head.y; cam.position.set(v.x, v.y + .15, v.z + r / Math.tan(.21)); cam.lookAt(v); cam.updateProjectionMatrix(); film.render(sc, cam, null, null, 1); c.drawImage(ren.domElement, i % cols * w, Math.floor(i / cols) * h); m.dispose(); }); ren.setSize(W, H); };
