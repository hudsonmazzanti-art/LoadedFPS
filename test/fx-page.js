import * as THREE from 'three';
import { createFX } from '../src/fx.js';
import { PAL } from '../src/config.js';
await document.fonts.load('64px "Bowlby One"');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.debug.onShaderError = (gl, p, v, f) => { console.error('SHADER ' + gl.getShaderInfoLog(v) + gl.getShaderInfoLog(f) + gl.getProgramInfoLog(p)); };
const scene = new THREE.Scene(); scene.background = new THREE.Color('#4a1a18'); scene.fog = new THREE.Fog('#4a1a18', 14, 48);
const cam = new THREE.PerspectiveCamera(70, 1, .05, 120); cam.position.set(0, 1.65, 0); scene.add(cam);
scene.add(new THREE.HemisphereLight('#ffe6c0', '#7a3020', 2.2)); const sun = new THREE.DirectionalLight('#ffd9a0', 1.6); sun.position.set(3, 8, 4); scene.add(sun);
const L = (c) => new THREE.MeshLambertMaterial({ color: c });
const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
g.fillStyle = '#a8331f'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#d9702c'; g.beginPath(); g.arc(128, 128, 96, 0, 7); g.fill(); g.fillStyle = '#5a1420'; g.beginPath(); g.arc(128, 128, 62, 0, 7); g.fill(); g.fillStyle = '#e0a63a'; g.beginPath(); g.arc(128, 128, 30, 0, 7); g.fill();
const ct = new THREE.CanvasTexture(cv); ct.colorSpace = THREE.SRGBColorSpace; ct.wrapS = ct.wrapT = 1000; ct.repeat.set(24, 24); ct.anisotropy = 8;
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshLambertMaterial({ map: ct })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
const wall = new THREE.Mesh(new THREE.BoxGeometry(40, 6, .5), L('#8a4a24')); wall.position.set(0, 3, -20); scene.add(wall);
for (let i = -9; i <= 9; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(.25, 6, .3), L('#5e2c14')); p.position.set(i * 2, 3, -19.7); scene.add(p); }
for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(.5, 6, 40), L('#b5602a')); w.position.set(s * 11, 3, 0); scene.add(w);
  const b = new THREE.Mesh(new THREE.BoxGeometry(2, 1.1, 5), L('#0c6b52')); b.position.set(s * 6.5, .55, -10); scene.add(b);
  const l = new THREE.Mesh(new THREE.SphereGeometry(.5, 20, 14), new THREE.MeshBasicMaterial({ color: '#ffe2a0' })); l.position.set(s * 4, 4.4, -13); scene.add(l); }
const D = [[0, -5], [-2.4, -8], [2.6, -10], [-4, -14], [4.4, -15], [0, -20 + 1.6]], shadows = new Float32Array(D.length * 4), dummies = [];
D.forEach(([x, z], i) => { const o = new THREE.Group(), c = [PAL.red, PAL.teal, PAL.mustard, PAL.cream, PAL.red, PAL.teal][i];
  const b = new THREE.Mesh(new THREE.CapsuleGeometry(.38, .7, 4, 14), L(c)); b.position.y = .75; const h = new THREE.Mesh(new THREE.SphereGeometry(.3, 16, 12), L(PAL.cream)); h.position.y = 1.5; o.add(b, h); o.position.set(x, 0, z); scene.add(o); dummies.push(o); shadows.set([x, 0, z, .55], i * 4); });
const fx = createFX(scene, cam, { quality: new URLSearchParams(location.search).get('q') || 'high' });
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const pals = [PAL.red, PAL.cream, PAL.mustard, PAL.ink];
const M = V(.22, 1.44, -.95), P = V(0, 1.1, -4.6), F = V(0, 0, -1), UP = V(0, 0, 1);
const every = (step, f) => (t, dt) => { if (Math.floor(t / step) !== Math.floor((t - dt) / step)) f(t); };
const pops = (i) => { dummies[i].visible = false; const p = dummies[i].position; fx.enemyPop(p, 1.8, pals); };
const E = {
  shot: { t: [0, .03, .06, .1, .16, .25], go() { fx.muzzle(M, F, PAL.orange, 1); fx.tracer(M, P, PAL.mustard); fx.impact(P, UP, PAL.orange); fx.damageNumber(P, 38, 'normal'); } },
  shotfar: { t: [0, .03, .06, .1, .16, .25], go() { const e = V(-2.4, 1.2, -7.6), e2 = V(4.4, 1.3, -14.6); fx.muzzle(e, V(.3, 0, 1), PAL.red, 1); fx.tracer(e, V(.4, 1.5, 1), PAL.red, 1.5); fx.tracer(M, e2, PAL.teal, 2); fx.impact(e2, UP, PAL.teal); fx.impact(V(-3, 2, -19.4), UP, PAL.orange); } },
  explosion: { t: [0, .04, .1, .2, .35, .55], go() { fx.explosion(V(2.6, .8, -9.4), 3, PAL.orange); } },
  explosionnear: { t: [0, .04, .1, .2, .35, .55], go() { fx.explosion(V(0, .6, -2.6), 3, PAL.orange); } },
  pop: { t: [0, .05, .12, .25, .5, .9], go() { pops(0); } },
  popmid: { t: [0, .05, .12, .25, .5, .9], go() { pops(2); fx.damageNumber(V(2.6, 1.6, -10), 86, 'crit'); } },
  chips: { t: [.05, .15, .3, .6, 1, 1.5], go() { fx.chipBurst(V(0, 1, -4), 30); fx.damageNumber(V(0, 1.2, -4), 160, 'chips'); } },
  fountain: { t: [.05, .3, .7, 1.2, 2, 3], go() { fx.coinFountain(V(1.6, 1, -5), 2); } },
  shock: { t: [0, .04, .08, .12, .18, .24], go() { fx.shockArc(V(0, 1.2, -4.6), V(-2.4, 1.2, -7.6)); fx.shockArc(V(-2.4, 1.2, -7.6), V(2.6, 1.2, -9.6)); fx.damageNumber(V(-2.4, 1.3, -7.6), 24, 'shock'); } },
  fire: { t: [.1, .2, .4, .7, 1, 1.4], go() {}, tick: every(.08, () => { fx.fire(V(0, .7, -4.7), 1); fx.fire(V(2.6, .7, -9.7), 1); if (Math.random() < .2) fx.damageNumber(V(0, 1.2, -4.6), 6, 'burn'); }) },
  ground: { t: [.05, .3, .6, .9, 1.1, 1.18], go() { fx.telegraph(0, -5, 1.6, 1.2); fx.telegraph(2.6, -10, 3, 1.2); fx.ring(V(-2.4, 0, -8), 3, PAL.teal, .9); } },
  beam: { t: [0, .05, .15, .3, .45, .55], go() { fx.beam(V(-2.4, 1.3, -7.7), V(1, .8, -1), PAL.red, .6, .14); fx.beam(M, V(2.6, 1.3, -9.6), PAL.teal, .6, .2); } },
  dash: { t: [.03, .07, .12, .17, .22, .3], go() { fx.dashLines(); } },
  soft: { t: [.05, .15, .3, .5, .7, .9], go() { fx.smoke(V(-1.2, .8, -4), 1.2); fx.sparkle(V(1.2, 1.4, -4), PAL.teal); fx.smoke(V(2.6, 2, -9.6), 1.5); } },
  confetti: { t: [.05, .2, .5, 1, 1.8, 2.6], go() { fx.confetti(V(0, .8, -5), 140); } },
  numbers: { t: [.12, .3, .5, .8, 1.1, 1.3], go() { fx.text3d(V(0, 2.4, -6), 'Snake eyes!', PAL.mustard); }, tick: every(.07, () => { fx.damageNumber(V(Math.random() * .3, 1.2, -4.6), 8 + Math.random() * 5, 'normal'); if (Math.random() < .25) fx.damageNumber(V(2.6, 1.5, -9.6), 57, 'crit'); if (Math.random() < .3) fx.damageNumber(V(-4, 1.3, -13.6), 11, 'shock'); }) },
  shotgun: { t: [0, .05, .12, .25, .4, .6], go() { fx.muzzle(M, F, PAL.red, 1.7); for (let i = 0; i < 9; i++) { const p = V(Math.random() * .8 - .4, .8 + Math.random() * .8, -4.6); fx.tracer(M, p, PAL.orange, .8); fx.impact(p, UP, PAL.orange); fx.damageNumber(p, 11, 'normal'); } fx.damageNumber(V(0, 1.5, -4.6), 124, 'crit'); } },
  stress: { t: [.1, .3, .5, .7, .9, 1.2], go() { fx.telegraph(2.6, -10, 3, 1.4); fx.coinFountain(V(-4, 1, -9), 2); fx.confetti(V(0, 1, -8), 200); fx.dashLines(); fx.text3d(V(0, 3, -7), 'Jackpot!', PAL.mustard); pops(3); },
    tick: (() => { const a = every(.07, () => { fx.muzzle(M, F, PAL.orange); const p = V(Math.random() * .5 - .2, 1 + Math.random() * .5, -4.6); fx.tracer(M, p, PAL.mustard); fx.impact(p, UP, PAL.orange); fx.damageNumber(p, 10, 'normal'); fx.fire(V(-2.4, .7, -7.7), 1); fx.shockArc(V(0, 1.2, -4.6), V(-2.4, 1.2, -7.6)); }), b = every(.24, () => { fx.explosion(V(Math.random() * 8 - 4, .6, -8 - Math.random() * 8), 3, PAL.orange); fx.damageNumber(V(2.6, 1.5, -9.6), 214, 'crit'); fx.beam(V(4.4, 1.4, -15), V(1, 1, -1), PAL.red, .3, .15); fx.enemyPop(V(Math.random() * 8 - 4, 0, -7 - Math.random() * 8), 1.8, pals); }); return (t, dt) => { a(t, dt); b(t, dt); }; })() },
};
const reset = () => { fx.clear(); dummies.forEach((d) => { d.visible = true; }); fx.setShadows(shadows, D.length); };
window.effects = Object.keys(E);
window.sheet = (name, w = 420, h = 340, cols = 3) => {
  renderer.setPixelRatio(1); renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const e = E[name], out = document.createElement('canvas'), rows = Math.ceil(e.t.length / cols); out.width = w * cols; out.height = h * rows; const x = out.getContext('2d');
  reset(); fx.update(.001, cam); e.go(); let t = 0; const dt = 1 / 120; let calls = 0;
  e.t.forEach((T, i) => { while (t < T - 1e-6) { t += dt; e.tick && e.tick(t, dt); fx.update(dt, cam); } renderer.render(scene, cam); calls = Math.max(calls, renderer.info.render.calls);
    x.drawImage(renderer.domElement, (i % cols) * w, Math.floor(i / cols) * h); x.fillStyle = '#fff'; x.font = '14px sans-serif'; x.fillText(name + ' ' + T + 's', (i % cols) * w + 8, Math.floor(i / cols) * h + 18); });
  document.body.replaceChildren(out); return calls;
};
window.atlas = () => document.body.replaceChildren(fx.atlas.canvas);
window.T = { THREE, scene, cam, renderer, fx, V, reset, PAL, UP, F, shadows };
window.ready = true;
