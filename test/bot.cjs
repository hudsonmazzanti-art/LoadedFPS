// Plays the real build. usage: node test/bot.cjs [waves] [w] [h] [touch 0/1] [tag] [startWave] [seconds]
const { chromium } = require('playwright'); const path = require('path');
const [waves = 3, w = 390, h = 844, touch = 1, tag = 'bot', startWave = 0, god = 1] = process.argv.slice(2).map((v, i) => i === 4 ? v : +v);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: 1 }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.stack)); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader|GL Driver/i.test(m.text())) errs.push(m.type() + ' ' + m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../dist/dev.html')); await p.waitForFunction(() => window.G && !document.getElementById('boot'), null, { timeout: 90000 });
  const shot = n => p.screenshot({ path: path.resolve(__dirname, `../shots/${tag}-${n}.png`) }); await shot('title');
  await p.evaluate(sw => { SV.tutorial = sw > 0; }, startWave);
  await p.evaluate(() => { UI.__p = 0; }); await p.evaluate(() => { window.__t0 = performance.now(); });
  // start through the real button
  await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => /play|deal me in|start/i.test(b.textContent + (b.id || '') + (b.dataset.act || '')) && b.offsetParent); window.__btn = b?.textContent; b?.click(); });
  await p.waitForFunction(() => G.running, null, { timeout: 20000 }).catch(async () => { errs.push('play button did not start: ' + await p.evaluate(() => window.__btn)); });
  if (startWave) await p.evaluate(sw => { for (const e of [...G.enemies]) G.freeEnemy(e); G.enemies.length = 0; G.wave = sw - 1; G.nextWave(); }, startWave);
  await p.evaluate(god => { // drive the simulation by hand, many steps per call, so slow software rendering does not matter
    const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => f.name === 'frame' ? 0 : raf(f); window.__god = god; window.__skill = 1; window.__hurt = 0; const oh = G.hurtPlayer; G.hurtPlayer = function (d, ...a) { const h = G.player.hp; oh.call(G, d, ...a); window.__hurt += Math.max(0, h - G.player.hp); };
    window.__drive = (n, render) => { const st = IN.st; st.device = st.device; let cnt = 0; for (let i = 0; i < n && G.running && G.state !== 'between'; i++) { cnt++;
      const P = G.player; if (__god) { P.hp = Math.max(P.hp, 60); } const t = G.enemies.filter(e => !e.dead && e.spawnT > .5).sort((a, b) => a.d - b.d)[0];
      if (t) { const dx = t.pos.x - P.pos.x, dz = t.pos.z - P.pos.z, dy = t.pos.y + t.h * .6 - P.pos.y - 1.65, y = Math.atan2(-dx, -dz), dd = Math.atan2(Math.sin(y - P.yaw), Math.cos(y - P.yaw)); P.yaw += dd * .16; P.pitch += (Math.atan2(dy, Math.hypot(dx, dz)) - P.pitch) * .16; st.fire = Math.abs(dd) < .12; st.firePressed = st.fire; st.mz = t.d < 7 ? 1 : t.d > 14 ? -1 : 0; st.mx = Math.sin(G.time * .7) } else { st.fire = false; st.mx = .5; st.mz = -1; }
      const W = G.show?.want?.(); if (W && window.__skill > Math.random() * .2) { const pt = W.aim?.pos ? { x: W.aim.pos.x, y: W.aim.pos.y + (W.aim.h || 2.6) / 2, z: W.aim.pos.z } : W.aim; if (pt) { const dx = pt.x - P.pos.x, dz = pt.z - P.pos.z, y = Math.atan2(-dx, -dz), dd = Math.atan2(Math.sin(y - P.yaw), Math.cos(y - P.yaw)); P.yaw += dd * .25; P.pitch += (Math.atan2(pt.y - P.pos.y - 1.65, Math.hypot(dx, dz)) - P.pitch) * .25; st.fire = st.firePressed = Math.abs(dd) < .05; } if (W.go) { const dx = W.go.x - P.pos.x, dz = W.go.z - P.pos.z, d = Math.hypot(dx, dz) || 1, s = Math.sin(P.yaw), c = Math.cos(P.yaw), k = Math.min(1, d); st.mx = (dx * c - dz * s) / d * k; st.mz = (dx * s + dz * c) / d * k; } if (W.climb && P.grounded) st.jump = true; }
      const SH = G.show; if (SH) { const L = window.__log ||= []; const q = SH.state + ' ' + (G.hud.boss?.text || ''); if (L.at(-1)?.q !== q) L.push({ t: +G.stats.time.toFixed(1), hp: G.boss ? +(G.boss.hp / G.boss.maxHp).toFixed(3) : 0, q }); }
      if (Math.random() < .006) st.jump = true; if (Math.random() < .004) st.dash = true; if (G.reloading && Math.random() < .03) st.reload = true; if (Math.random() < .002) st.swap = true; if (Math.random() < .01 && G.nearMachine()) st.use = true;
      const T = performance.now(); G.update(1 / 60); G.fx.update(G.dt, CAM); window.__cpu = (window.__cpu || 0) + performance.now() - T; window.__n = (window.__n || 0) + 1; if (!Number.isFinite(P.pos.x + P.pos.y + P.vel.x + G.pot + P.hp)) throw new Error('NaN state'); if (P.pos.y < -.1 || P.pos.y > 30) throw new Error('out of world y ' + P.pos.y); }
      if (render) step(1 / 60); return { state: G.state, running: G.running, wave: G.wave, pot: G.pot | 0, hp: G.player.hp | 0, left: G.hud.left, alive: G.enemies.length, chips: G.chips.length, shots: G.shots.length, calls: R.info.render.calls, tris: R.info.render.triangles, t: G.stats.time | 0, heat: G.heat, tier: G.gun?.tier, map: G.mapIdx, mod: G.mod?.id, mem: R.info.memory, bossHp: G.boss ? Math.round(G.boss.hp) : 0 }; }; }, god);
  let last = 0, k = 0, stuck = 0, hist = []; const t0 = Date.now();
  while (Date.now() - t0 < 900000) {
    const s = await p.evaluate(() => __drive(90, true)).catch(e => { errs.push('drive ' + e.message.slice(0, 900)); return null; }); if (!s) break; k++;
    if (k % 4 === 0 && k < 60) await shot('g' + String(k).padStart(3, '0')); if (s.state === 'fight' && k % 10 === 0) console.log(JSON.stringify(s));
    if (s.state === 'between') { hist.push({ w: s.wave, t: s.t, pot: s.pot, hp: s.hp }); console.log('BETWEEN', JSON.stringify(s)); await p.waitForTimeout(1600); await shot('between' + s.wave);
      if (s.wave - (startWave || 1) + 1 >= waves) break; const ok = await p.evaluate(async () => { const c = document.querySelectorAll('[data-pick],.choice,.card-choice'); return c.length; });
      for (let q = 0; q < 40 && await p.evaluate(() => !!document.querySelector('.ctable')); q++) { await p.keyboard.press(q % 5 === 3 ? '2' : 'Enter'); await p.waitForTimeout(600); } console.log('charms', await p.evaluate(() => G.kit.owned.join())); await p.waitForTimeout(900);
      for (const key of ['1', 'Enter']) { await p.keyboard.press(key); await p.waitForTimeout(700); } for (let q = 0; q < 6 && await p.evaluate(() => G.state === 'between'); q++) { if (q === 1) await shot('ride' + s.wave); await p.keyboard.press(q % 2 ? '1' : 'Enter'); await p.waitForTimeout(900); }
      if (await p.evaluate(() => G.state === 'between')) { errs.push('stuck on between'); await shot('stuck'); break; } }
    if (!s.running) { console.log('ENDED', JSON.stringify(s)); await p.waitForTimeout(2500); await shot('results'); break; } if (k > 400) { errs.push('timeout'); await shot('timeout'); break; } }
  const lg = await p.evaluate(() => [window.__log, window.__hurt | 0]); if (lg[0]) console.log('damage taken', lg[1], '\n' + lg[0].map(x => x.t + 's ' + x.hp + ' ' + x.q).slice(-60).join('\n'));
  console.log('hist', JSON.stringify(hist)); console.log('cpu ms/step', await p.evaluate(() => (__cpu / __n).toFixed(3))); console.log('ERRORS', errs.length, [...new Set(errs)].slice(0, 8).join('\n')); await b.close();
})();
