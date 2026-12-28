// Work done ahead of time in small bites, so nothing stops the picture: the next room, first use of every model, shader builds.
import * as THREE from 'three';
export function createWarm(renderer, camera, target) {
  const jobs = [], rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }), cam = new THREE.PerspectiveCamera(75, 1, .1, 200), seen = new WeakSet();
  const stage = fog => { const s = new THREE.Scene(); if (fog) s.fog = fog; s.add(new THREE.HemisphereLight('#fff', '#000', 1), new THREE.DirectionalLight('#fff', 1)); return s; };
  const into = f => { const was = renderer.getRenderTarget(); renderer.setRenderTarget(target() ? rt : null); try { return f(); } finally { renderer.setRenderTarget(was); } };
  /** upload and compile everything under these objects, one mesh a step. lit: they bring their own lights */
  function* touch(list, { fog = null, lit = false } = {}) {
    const S = lit ? new THREE.Scene() : stage(fog), ms = []; if (lit) S.fog = fog; for (const o of list) o.traverse(m => { if (m.isLight && lit) S.add(m.clone(false)); if ((m.isMesh || m.isPoints || m.isLine) && m.material && !(seen.has(m.material) && seen.has(m.geometry))) ms.push(m); });
    const copy = m => { const c = m.clone(false); c.visible = true; c.frustumCulled = false; c.onBeforeRender = m.onBeforeRender; return c; }; let ready = !ms.length;
    for (const m of ms) { const c = copy(m); S.add(c); into(() => renderer.compileAsync(S, cam)).catch(() => {}).then(() => { ready = true; }); S.remove(c); yield; }
    for (let i = 0; !ready && i < 90; i++) yield 'wait'; // the driver builds shaders on its own threads
    for (const m of ms) {
      for (const mt of [].concat(m.material)) { for (const v of [...Object.values(mt), ...Object.values(mt.uniforms || {}).map(u => u?.value)]) if (v?.isTexture && !v.isRenderTargetTexture && v.image && !seen.has(v)) { seen.add(v); renderer.initTexture(v); yield; } seen.add(mt); }
      const c = copy(m); S.add(c); into(() => renderer.render(S, cam)); S.remove(c); seen.add(m.geometry); yield;
    }
  }
  return {
    touch, add(g) { jobs.push(g); return g; }, get busy() { return jobs.length; },
    drop(g) { const i = jobs.indexOf(g); if (i >= 0) jobs.splice(i, 1); },
    run(ms) { const end = performance.now() + ms; while (jobs.length) { const r = jobs[0].next(); if (r.done) jobs.shift(); if (r.value === 'wait' || performance.now() >= end) return; } },
  };
}
