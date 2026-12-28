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
W.shot = (x, y, z, yaw, pitch) => { cam.position.set(x, y, z); cam.rotation.set(pitch, yaw, 0, 'YXZ'); cam.updateMatrixWorld(); w.cull(cam); r.info.reset(); r.render(scene, cam); return { calls: r.info.render.calls, tris: r.info.render.triangles, geo: r.info.memory.geometries, tex: r.info.memory.textures }; };
W.at = s => { t = s - 1.5; };
W.step = (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) { t += dt; w.update(dt, t); } };
// triangles per batch and zone
W.tally = () => { const o = {}; for (const c of w.group.children) { const k = c.userData.cut; o[c.name || c.type] = k ? [0, 1, 2, 3].map(z => (k[z + 1] - k[z]) / 3) : c.isInstancedMesh || c.geometry?.isInstancedBufferGeometry ? 'inst ' + (c.count ?? c.geometry.instanceCount) + ' x' + (c.geometry.index?.count || 0) / 3 : (c.geometry?.index?.count || 0) / 3; } return o; };
W.info = () => ({ ...r.info.memory, programs: r.info.programs.length });
W.top = () => { cam.position.set(0, 60, 0); };
W.THREE = THREE; W.Space = Space;
W.gates = n => { if (!w.zones) return; w.shutGates(); for (let i = 0; i < n; i++) w.openGate(i, true); };
// the most the room ever asks of a phone: turn round at every spot
W.worst = (id, n = 4) => { const s = new Space(w), b = w.bounds; let m = { calls: 0, tris: 0 }; for (let x = b.minX + 1.5; x < b.maxX; x += n) for (let z = b.minZ + 1.5; z < b.maxZ; z += n) { const y = s.groundAt(x, z, .3, .5); if (y > 1.6 || s.inside?.(x, z)) continue; for (let k = 0; k < 6; k++) { const a = W.shot(x, y + 1.65, z, k * Math.PI / 3, 0); if (a.calls > m.calls) m.calls = a.calls; if (a.tris > m.tris) { m.tris = a.tris; m.at = [x, z, k]; } } } return m; };
W.data = () => ({ zones: w.zones, colliders: w.colliders, spawnPoints: w.zones ? w.zones.flatMap(q => q.spawnPoints) : w.spawnPoints, playerSpawn: w.playerSpawn, pads: w.pads, machines: w.machines.map(m => ({ x: m.x, z: m.z, yaw: m.yaw, front: m.front })), bounds: w.bounds });
W.nav = () => { const s = new Space(w); s.flood(w.playerSpawn.x, w.playerSpawn.z, 0); return { W: s.W, H: s.H, hgt: [...s.hgt], dist: [...s.dist], spawn: (w.zones ? w.zones.flatMap(q => q.spawnPoints) : w.spawnPoints).map(p => s.dist[s.idx(p.x, p.z)]) }; };
W.disposeWorld = () => { w.dispose(); w = null; scene.clear(); };
