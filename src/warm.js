// Work done ahead of time in small bites, so nothing stops the picture: the next room, first use of every model, shader builds.
import * as THREE from 'three';
/** tiny stand-ins that make the driver build every shader the items, prizes and guests use, long before the first of them shows up. [thing, seen through fog] */
export function standIns(paper) {
  const g = new THREE.BoxGeometry(.01, .01, .01), n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const g4 = g.clone(); g4.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); const map = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); map.needsUpdate = true;
  const one = (m, q = g) => new THREE.Mesh(q, m), many = m => { const o = new THREE.InstancedMesh(g, m, 1); o.setColorAt(0, new THREE.Color()); return o; }, B = o => new THREE.MeshBasicMaterial(o), soft = { transparent: true, depthWrite: false, fog: false, forceSinglePass: true };
  return [[one(paper()), true], [one(paper()), false], [many(paper()), true], [one(B({ vertexColors: true })), true], [one(B({ ...soft, vertexColors: true, side: THREE.DoubleSide }), g4), true], [one(B({ map, alphaTest: .5, fog: false })), true], [one(B({ map, alphaTest: .5, side: THREE.DoubleSide })), true], [one(B({ ...soft, map, alphaTest: .04 })), true],
    [many(B({ ...soft, side: THREE.DoubleSide })), true], [many(B({ ...soft, side: THREE.BackSide })), true]];
}
export function createWarm(renderer, camera, target) {
  let big = false; const par = renderer.extensions.has('KHR_parallel_shader_compile'), jobs = [], rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }), cam = new THREE.PerspectiveCamera(75, 1, .1, 200), seen = new WeakSet();
  const stage = fog => { const s = new THREE.Scene(); if (fog) s.fog = fog; s.add(new THREE.HemisphereLight('#fff', '#000', 1), new THREE.DirectionalLight('#fff', 1)); return s; };
  const into = f => { const was = renderer.getRenderTarget(); renderer.setRenderTarget(target() ? rt : null); try { return f(); } finally { renderer.setRenderTarget(was); } };
  /** upload and compile everything under these objects, one mesh a step. lit: they bring their own lights */
  function* touch(list, { fog = null, lit = false } = {}) {
    const S = lit ? new THREE.Scene() : stage(fog), ms = []; if (lit) S.fog = fog; for (const o of list) o.traverse(m => { if (m.isLight && lit) S.add(m.clone(false)); if ((m.isMesh || m.isPoints || m.isLine) && m.material && !(seen.has(m.material) && seen.has(m.geometry))) ms.push(m); });
    const copy = m => { const c = m.clone(false); c.visible = true; c.frustumCulled = false; c.onBeforeRender = m.onBeforeRender; return c; }; let ready = !ms.length;
    for (const m of ms) { const c = copy(m); S.add(c); if (!par) { into(() => renderer.compile(S, cam)); ready = true; } else into(() => renderer.compileAsync(S, cam)).catch(() => {}).then(() => { ready = true; }); S.remove(c); yield; }
    for (let i = 0; !ready && i < 90; i++) yield 'wait'; // the driver builds shaders on its own threads
    for (const m of ms) {
      for (const mt of [].concat(m.material)) { for (const v of [...Object.values(mt), ...Object.values(mt.uniforms || {}).map(u => u?.value)]) if (v?.isTexture && !v.isRenderTargetTexture && v.image && !seen.has(v)) { seen.add(v); yield (v.image.width || 0) * (v.image.height || 0) > 6e5 ? 'big' : 0; renderer.initTexture(v); yield; } seen.add(mt); }
      yield (m.geometry.attributes.position?.count || 0) > 9000 ? 'big' : 0; const c = copy(m), q = m.geometry, none = q.instanceCount === 0; if (c.isInstancedMesh && !c.count) c.count = 1; if (none) q.instanceCount = 1; // an empty pool would draw nothing, and the driver only finishes a shader when something is drawn with it
      S.add(c); into(() => renderer.render(S, cam)); S.remove(c); if (none) q.instanceCount = 0; seen.add(q); yield;
    }
  }
  return {
    touch, add(g) { jobs.push(g); return g; }, get busy() { return jobs.length; },
    drop(g) { const i = jobs.indexOf(g); if (i >= 0) jobs.splice(i, 1); if (!i) big = false; },
    // calm: nobody is fighting, so the few steps marked big may run too
    run(ms, calm) { const end = performance.now() + ms; while (jobs.length) { if (big && !calm) return; const r = jobs[0].next(); big = r.value === 'big'; if (r.done) { jobs.shift(); big = false; } if (r.value === 'wait' || performance.now() >= end) return; } },
  };
}
