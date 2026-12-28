import * as THREE from 'three';
import '../src/fonts.css';
import { createWorld } from '../src/world.js';
import { Space } from '../src/physics.js';
import { ENEMIES, PAL } from '../src/config.js';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); document.body.style.margin = 0; document.body.append(r.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(72, 1, .05, 400); let w, dbg, dolls, t = 0;
const W = window;
W.ready = Promise.all(["40px Shrikhand", "40px 'Bowlby One'"].map(f => document.fonts.load(f)));
W.size = (a, b, fov) => { r.setPixelRatio(1); r.setSize(a, b); cam.aspect = a / b; cam.fov = fov; cam.updateProjectionMatrix(); };
W.load = (id, q) => { if (w) w.dispose(); scene.clear(); const t0 = performance.now(); w = createWorld(id, { quality: q || 'high' }); const ms = performance.now() - t0; W.w = w; scene.add(w.group); scene.background = w.background; scene.fog = w.fog; dbg = null; dolls = null; t = 3; return ms; };
W.debug = on => { if (dbg) scene.remove(dbg); if (!on) return; dbg = new THREE.Group(); for (const c of w.colliders) { if (c.maxY > 9.5) continue; const b = new THREE.Box3(new THREE.Vector3(c.minX, c.minY, c.minZ), new THREE.Vector3(c.maxX, c.maxY, c.maxZ)); const s = b.getSize(new THREE.Vector3()), m = new THREE.Mesh(new THREE.BoxGeometry(s.x, s.y, s.z), new THREE.MeshBasicMaterial({ color: 0x00ffff, transparent: true, opacity: .28, depthWrite: false })); b.getCenter(m.position); dbg.add(m); m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: 0x00ffff }))); } scene.add(dbg); };
// stand-in crowd for contrast checks
W.crowd = on => { if (dolls) scene.remove(dolls); dolls = null; if (!on) return; dolls = new THREE.Group(); const c = [PAL.red, PAL.cream, PAL.mustard, '#17635a', PAL.ink]; w.spawnPoints.forEach((p, i) => { const g = new THREE.Mesh(new THREE.CapsuleGeometry(.45, .9, 6, 14), new THREE.MeshLambertMaterial({ color: c[i % 5] })); g.position.set(p.x, .9, p.z); dolls.add(g); }); scene.add(dolls); };
W.shot = (x, y, z, yaw, pitch) => { cam.position.set(x, y, z); cam.rotation.set(pitch, yaw, 0, 'YXZ'); r.info.reset(); r.render(scene, cam); return { calls: r.info.render.calls, tris: r.info.render.triangles, geo: r.info.memory.geometries, tex: r.info.memory.textures }; };
W.step = (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) { t += dt; w.update(dt, t); } };
W.info = () => ({ ...r.info.memory, programs: r.info.programs.length });
W.top = () => { cam.position.set(0, 60, 0); };
W.THREE = THREE; W.Space = Space;
W.data = () => ({ colliders: w.colliders, spawnPoints: w.spawnPoints, playerSpawn: w.playerSpawn, pads: w.pads, machines: w.machines.map(m => ({ x: m.x, z: m.z, yaw: m.yaw, front: m.front })), bounds: w.bounds });
W.nav = () => { const s = new Space(w); s.flood(w.playerSpawn.x, w.playerSpawn.z, 0); return { W: s.W, H: s.H, hgt: [...s.hgt], dist: [...s.dist], spawn: w.spawnPoints.map(p => s.dist[s.idx(p.x, p.z)]) }; };
// --- level: showboat
W.level = () => ({ zones: w.zones, gates: w.gates, step: .45 });
W.levelNav = shut => { const box = g => g.axis === 'x' ? { minX: g.x - g.w / 2, maxX: g.x + g.w / 2, minZ: g.z - .5, maxZ: g.z + .5, minY: 0, maxY: g.h } : { minX: g.x - .5, maxX: g.x + .5, minZ: g.z - g.w / 2, maxZ: g.z + g.w / 2, minY: 0, maxY: g.h }; const s = new Space({ bounds: w.bounds, colliders: [...w.colliders, ...shut.map(i => box(w.gates[i]))] }); s.flood(w.playerSpawn.x, w.playerSpawn.z, 0); return s; };
// --- end showboat
W.disposeWorld = () => { w.dispose(); w = null; scene.clear(); };
