(async () => {
  const { THREE, scene, cam, renderer, fx, V, PAL, UP, reset } = window.T; const fail = [], out = {};
  const ok = (c, m) => { if (!c) fail.push(m); };
  const gl = renderer.getContext(); renderer.setSize(480, 320);
  const finite = () => Object.entries(fx.pools).every(([k, p]) => { const n = p.count * p.stride; for (let i = 0; i < n; i++) if (!Number.isFinite(p.data[i])) { fail.push('non-finite in ' + k); return false; } return true; });
  const everything = (i) => { const p = V(Math.sin(i) * 4, 1, -8 + Math.cos(i) * 3), q = V(-p.x, 1.4, -5);
    fx.tracer(q, p, PAL.red); fx.muzzle(p, UP, PAL.orange); fx.impact(p, UP, PAL.teal); fx.explosion(p, 3, PAL.orange); fx.chipBurst(p, 40); fx.enemyPop(p, 2, [PAL.red]); fx.coinFountain(p, 3); fx.shockArc(p, q); fx.fire(p, 1); fx.ring(p, 2, PAL.teal, .5);
    fx.telegraph(p.x, p.z, 2, 1); fx.beam(p, q, PAL.red, .3); fx.dashLines(); fx.smoke(p, 1); fx.sparkle(p, PAL.pink); for (const k of ['normal', 'crit', 'burn', 'shock', 'chips']) fx.damageNumber(p, 1234, k); fx.text3d(p, 'Loaded', PAL.cream); fx.confetti(p, 200); };
  // draw calls with everything alive
  const base = (() => { fx.clear(); fx.group.visible = false; renderer.render(scene, cam); const n = renderer.info.render.calls; fx.group.visible = true; return n; })();
  reset(); everything(1); fx.update(.05, cam); renderer.render(scene, cam); out.fxDrawCalls = renderer.info.render.calls - base; ok(out.fxDrawCalls <= 12 && out.fxDrawCalls >= 8, 'draw calls ' + out.fxDrawCalls);
  // overflow
  let t0 = performance.now(); for (let i = 0; i < 100; i++) everything(i); out.msPerEverythingCall = +((performance.now() - t0) / 100).toFixed(4);
  for (const [k, p] of Object.entries(fx.pools)) { ok(p.count <= p.cap, 'overflow ' + k); if (k !== 'shadows') ok(p.count === p.cap, `${k} not full ${p.count}/${p.cap}`); }
  finite(); fx.update(.01, cam); renderer.render(scene, cam); ok(gl.getError() === 0, 'gl error');
  // telegraph survives a ring flood
  fx.clear(); fx.telegraph(1, 2, 3, 5); for (let i = 0; i < 300; i++) fx.ring(V(0, 0, 0), 1, PAL.red, 1); ok(fx.pools.ground.data[0] === 1 && fx.pools.ground.data[2] === 2, 'telegraph evicted');
  // partial uploads (incl. ring wrap) must draw exactly what a full upload draws
  const grab = () => { renderer.render(scene, cam); const b = new Uint8Array(480 * 320 * 4); gl.readPixels(0, 0, 480, 320, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; };
  for (let i = 0; i < 37; i++) { everything(i); if (i % 5 === 0) { fx.update(.016, cam); const p1 = grab(); for (const p of Object.values(fx.pools)) { p.buf.clearUpdateRanges(); p.buf.needsUpdate = true; } const p2 = grab(); ok(p1.every((v, j) => v === p2[j]), 'partial upload differs at ' + i); } } fx.update(.016, cam); renderer.render(scene, cam);
  for (const [k, p] of Object.entries(fx.pools)) ok(p.buf.updateRanges.length === 0 || !p.count, 'ranges left ' + k);
  // update cost at full pools
  t0 = performance.now(); for (let i = 0; i < 20000; i++) fx.update(1e-6, cam); out.updateMsFull = +((performance.now() - t0) / 20000).toFixed(6); ok(out.updateMsFull < .05, 'slow update');
  // garbage: many calls, heap growth between GCs
  const P = V(0, 1, -5), P2 = V(1, 1, -9), pal = [PAL.red, PAL.cream]; const churn = (n) => { for (let i = 0; i < n; i++) { fx.tracer(P, P2, PAL.red); fx.impact(P, UP, PAL.teal); fx.explosion(P, 3, PAL.orange); fx.enemyPop(P, 2, pal); fx.damageNumber(P, i, 'crit'); fx.text3d(P, 'Pair', PAL.pink); fx.fire(P, 1); fx.shockArc(P, P2); fx.update(.004, cam); } };
  churn(3000); if (window.gc) { gc(); await new Promise((r) => setTimeout(r, 60)); gc(); const h0 = performance.memory.usedJSHeapSize; churn(500); out.bytesPerFrameBusy = Math.round((performance.memory.usedJSHeapSize - h0) / 500); gc(); out.retainedAfterGc = performance.memory.usedJSHeapSize - h0; }
  // hostile input: nothing may throw, store a NaN, or paint the whole screen
  reset(); const z = V(0, 1.2, -4), N = V(NaN, 1, 1), I = V(Infinity, 0, 0), O = V(0, 0, 0);
  try {
    for (const a of [z, N, I, null, undefined, O]) for (const b of [z, N, null, O]) { fx.tracer(a, b, PAL.red); fx.beam(a, b, PAL.red, .5, .2); fx.shockArc(a, b); fx.muzzle(a, b, PAL.red); fx.impact(a, b, PAL.red); }
    for (const a of [N, I, null, undefined]) { fx.explosion(a, 2); fx.chipBurst(a, 3); fx.enemyPop(a, 1, null); fx.coinFountain(a, 1); fx.fire(a); fx.ring(a, 1, PAL.red, 1); fx.smoke(a); fx.sparkle(a); fx.damageNumber(a, 1, 'crit'); fx.text3d(a, 'x'); fx.confetti(a, 3); }
    fx.explosion(z, NaN); fx.explosion(z, 0); fx.chipBurst(z, NaN); fx.enemyPop(z, NaN); fx.enemyPop(z, 0, []); fx.coinFountain(z, NaN); fx.fire(z, NaN); fx.ring(z, NaN, undefined, NaN); fx.telegraph(NaN, 0, 1, 1); fx.telegraph(0, -4, NaN, NaN); fx.telegraph(0, -4, 0, 0); fx.beam(z, z, 0xff0000, NaN, NaN); fx.damageNumber(z, NaN, 'crit'); fx.damageNumber(z, 1e12, 'x'); fx.damageNumber(z, -5); fx.text3d(z, ''); fx.text3d(z, 77); fx.text3d(z, 'caf\u00e9 \u{1F3B0} long string that goes on and on forever', 'red'); fx.confetti(z, -4); fx.dashLines(NaN); fx.setShadows(null, 4); fx.setShadows(new Float32Array([0, NaN, -4, 1]), 9); fx.update(NaN, cam); fx.update(-1); fx.update(0);
    finite(); for (let i = 0; i < 12; i++) { fx.update(.03, cam); renderer.render(scene, cam); }
  } catch (e) { fail.push('threw ' + e.stack); }
  ok(gl.getError() === 0, 'gl error on hostile input');
  // clear leaves the frame identical to no FX at all
  const px = () => { renderer.render(scene, cam); const b = new Uint8Array(480 * 320 * 4); gl.readPixels(0, 0, 480, 320, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; };
  everything(2); fx.update(.05, cam); const busy = px(); fx.clear(); const a = px(); fx.group.visible = false; const b = px(); fx.group.visible = true;
  ok(a.every((v, i) => v === b[i]), 'clear() left pixels'); ok(busy.some((v, i) => v !== b[i]), 'effects invisible');
  for (const [k, p] of Object.entries(fx.pools)) ok(p.count === 0 && !p.mesh.visible, 'clear ' + k);
  // expiry: pools rewind by themselves
  everything(3); for (let i = 0; i < 80; i++) fx.update(.1, cam); for (const [k, p] of Object.entries(fx.pools)) ok(p.count === 0, 'did not expire ' + k);
  // whiteout guard: explosions around the camera, share of near-white pixels
  const bright = (b) => { let n = 0; for (let i = 0; i < b.length; i += 4) if (b[i] > 235 && b[i + 1] > 215 && b[i + 2] > 170) n++; return n / (b.length / 4); };
  renderer.setSize(480, 320); fx.clear(); const bb = bright(b); let worst = 0; for (let i = 0; i < 5; i++) fx.explosion(V(i * .5 - 1, 1.4, -1.2), 4, PAL.orange); for (let i = 0; i < 20; i++) { worst = Math.max(worst, bright(px()) - bb); fx.update(.016, cam); } out.worstWhiteShare = +worst.toFixed(3); ok(worst < .2, 'whiteout ' + worst);
  // no linear effect maths leaking: colour is sRGB (cream text pixel close to PAL.cream)
  fx.clear(); fx.text3d(V(0, 1.65, -3), 'III', PAL.cream); for (let i = 0; i < 20; i++) fx.update(.02, cam); const s = px(); let hit = 0; for (let i = 0; i < s.length; i += 4) if (Math.abs(s[i] - 255) < 3 && Math.abs(s[i + 1] - 240) < 3 && Math.abs(s[i + 2] - 210) < 3) hit++; out.creamPixels = hit; ok(hit > 50, 'sRGB mismatch');
  fx.clear(); out.fail = fail; return out;
})()
