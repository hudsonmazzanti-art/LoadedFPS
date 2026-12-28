// node test/enemies.mjs [turn|modes|far|film|spheres|line|check ...] [--type=a,b]
import { createRequire } from 'module'; import esbuild from 'esbuild'; import http from 'http';
const { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright');
const root = new URL('..', import.meta.url).pathname;
const out = await esbuild.build({ entryPoints: [root + 'test/enemies-page.js'], bundle: true, write: false, format: 'iife', target: 'es2022' });
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end('<body><script>' + out.outputFiles[0].text.replace(/<\/script/g, '<\\/script') + '</script>'); }).listen(0);
const args = process.argv.slice(2), what = args.filter((a) => !a.startsWith('--')), only = (args.find((a) => a.startsWith('--type=')) || '').slice(7).split(',').filter(Boolean);
const want = (k) => !what.length || what.includes(k);
const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc', '--enable-precise-memory-info'] });
const pg = await br.newPage({ viewport: { width: 1500, height: 1000 } }); let bad = 0; pg.on('pageerror', (e) => { bad++; console.log('PAGE ERROR', e.message); }); pg.on('console', (m) => { if (m.type() === 'error') { bad++; console.log('console', m.text().slice(0, 800)); } });
await pg.goto('http://localhost:' + srv.address().port); await pg.waitForFunction('window.ready');
const TYPES = await pg.evaluate(() => Object.keys(ENEMIES)), types = only.length ? only : TYPES;
const shot = async (name, cells, cols, opt) => { await pg.evaluate(([c, n, o]) => sheet(c, n, o), [cells, cols, opt]); await pg.screenshot({ path: `${root}shots/enemies-${name}.png` }); console.log('shot', name); };
if (want('turn')) for (const t of types) await shot('turn-' + t, [0, 0.6, Math.PI / 2, Math.PI, -0.6, -Math.PI / 2].map((yaw) => ({ type: t, yaw, reels: t === 'onearm' ? ['seven', 'seven', 'seven'] : undefined })), 3);
if (want('modes')) for (const t of types) {
  const sp = { stacker: 3.4, dealer: 2.4, dicer: 5.2, eye: 3.6, bouncer: 2.2, joker: 4.2, bandit: 6.4, pitboss: 2.4, onearm: 1.7 }[t], y = 0.55, c = (o, yaw = y) => ({ type: t, o, yaw, pad: 1.6 });
  const L = [c({}), c({ mode: 'move', speed: sp, frames: 15 }), c({ mode: 'move', speed: sp, frames: 17 }), c({ mode: 'move', speed: sp, frames: 19 }), c({ mode: 'windup', p: .4 }), c({ mode: 'windup', p: 1 }), c({ mode: 'attack', p: .12 }), c({ mode: 'attack', p: .3 }), c({ mode: 'attack', p: .75 }), c({ mode: 'dead', p: .2 }), c({ mode: 'dead', p: .5 }), c({ mode: 'dead', p: .82 }), c({ hurt: 1 }), c({ burn: 1 }), c({ shock: 1, frames: 16 }), c({ spawn: .25 }), c({ spawn: .55 }), c({ spawn: .8 }), c({ hp: .5 }), c({ hp: .2 })];
  if (t === 'pitboss') { L[18] = c({ mode: 'attack', p: .4, data: { attack: 'spin' } }); L[19] = c({ mode: 'attack', p: .4, data: { attack: 'cards' } }); }
  if (t === 'onearm') { L[18] = c({ mode: 'attack', p: .5, data: { spin: true } }); L[19] = c({ mode: 'idle', data: { spin: 1 } }); }
  await shot('modes-' + t, L, 5);
}
const EXTRA = { shark: { idle: { flop: 1 } } };
const REG = types.filter((t) => t !== 'cup' && !['pitboss', 'onearm', 'queen', 'piggy', 'house', 'lou', 'jack', 'nine', 'slim'].includes(t));
if (what.includes('looks')) { const L = REG.flatMap((type) => [0, 1, 2].map((look) => ({ type, look, yaw: .35, pad: 1.5 }))); for (let i = 0; i < L.length; i += 12) await shot('looks' + (i / 12 | 0), L.slice(i, i + 12), 4, { film: 'color' }); }
if (what.includes('faces')) for (const t of REG) await shot('faces-' + t, [{}, { frames: 9, mode: 'windup', p: .9 }, { mode: 'attack', p: .35 }, { frames: 3, hurt: 1 }, { hp: .2 }, { data: { joy: 1 } }, { data: { daze: 1 } }, { data: { boo: 1 } }].map((o) => (EXTRA[t] ? { ...o, data: { ...o.data, ...EXTRA[t][o.mode || 'idle'] } } : o)).map((o) => ({ type: t, o, yaw: .25, pad: 1.45 })), 4, { film: 'color' });
// node test/enemies.mjs boss --type=queen : faces, damage, attacks, entrance and death of a boss
if (what.includes('boss')) { const MV = { pitboss: ['slam', 'cards', 'spin', 'roll'], onearm: ['bell', 'arm', null], queen: ['fan', 'wall', 'tiles', 'glide'], piggy: ['leap', 'coins', 'pinball', 'flood'], house: ['dice', 'cane', 'curtain', 'laugh'], lou: ['slips', 'stampede', 'gallop', 'shout', 'photo'], jack: ['flippers', 'multiball', 'pops', 'tilt', 'gong'], nine: ['bats', 'coffins', 'shadow', 'moon', 'teeth'], slim: ['cord', 'spots', 'curtain', 'buzzers', 'cash'] };
  for (const t of types.filter(t => MV[t])) { const c = (o, yaw = .45) => ({ type: t, o: { frames: 14, ...o }, yaw, pad: 1.62 }), d = data => ({ data });
    await shot('boss-' + t, [c({}), c({}, 2.6), c(d({ mood: 'smug' }), .2), c(d({ mood: 'panic' }), .2), c({ hp: .5, ...d({ mood: 'mad' }) }), c({ hp: .2, ...d({ mood: 'mad' }) }), c(d({ taunt: 1 })), c(d({ stun: 1 })), ...MV[t].flatMap(a => [c({ mode: 'windup', p: 1, ...d({ attack: a }) }), c({ mode: 'attack', p: .35, ...d({ attack: a }) })]), c({ spawn: .22 }), c({ spawn: .5 }), c({ spawn: .8 }), c({ hp: .1, mode: 'dead', p: .25 }), c({ hp: .1, mode: 'dead', p: .5 }), c({ hp: .1, mode: 'dead', p: .75 }), c({ hp: .1, mode: 'dead', p: .88 }), c({ hp: .1 }, 2.6)], 6); } }
if (want('spheres')) await shot('spheres', TYPES.map((type) => ({ type, spheres: true, yaw: 0 })), 5);
if (want('line')) await shot('line', TYPES.map((type) => ({ type, yaw: .35 })), 5);
if (want('film')) { const R = ['seven', 'seven', 'seven']; await shot('film', TYPES.map((type) => ({ type, yaw: .35, reels: type === 'onearm' ? R : undefined })), 5, { film: 'color' }); await shot('film-far', TYPES.map((type) => ({ type, far: true, crop: 14, yaw: .4 })), 9, { film: 'color' }); }
if (want('far')) { await shot('far', TYPES.map((type) => ({ type, far: true, yaw: .4 })), 5); await shot('farzoom', TYPES.map((type) => ({ type, far: true, crop: 5.2, yaw: .4 })), 9); }
if (what.includes('close')) { const L = REG.flatMap((t) => [[t, 0, 'head'], [t, 1, 'head']]); const hands = [['dicer', 0, 'hand'], ['bouncer', 0, 'hand'], ['stacker', 0, 'hand'], ['bubbly', 0, 'hand']], all = [...hands, ...L]; for (let i = 0; i < all.length; i += 12) { await pg.evaluate((q) => close(q), all.slice(i, i + 12)); await pg.screenshot({ path: root + 'shots/enemies-close' + i / 12 + '.png' }); } }
if (what.includes('shapes')) { await pg.evaluate((T) => shapes(T), REG); await pg.screenshot({ path: root + 'shots/enemies-shapes.png', clip: { x: 0, y: 0, width: 1450, height: 460 } }); }
if (what.includes('parts')) for (const t of types) console.log(t, await pg.evaluate((q) => partCount(q), t));
if (want('check')) {
  const r = await pg.evaluate((T) => {
    const out = [], fail = [];
    for (const t of T) {
      const boss = !!ENEMIES[t].boss, e = ENEMIES[t], m = createEnemyModel(t), sc = new THREE.Scene(); sc.add(m.root); const cam = new THREE.PerspectiveCamera(60, 1, .1, 100); cam.position.set(0, 3, 14); cam.lookAt(0, 2, 0); ren.setScissorTest(false); ren.info.autoReset = true; ren.render(sc, cam); const calls = ren.info.render.calls, tris = ren.info.render.triangles;
      if (calls > (boss ? 14 : 5) || tris > (boss ? 12000 : 4180)) fail.push(t + ' over budget ' + tris);
      const snap = () => { m.root.updateMatrixWorld(true); const a = []; m.root.traverse((o) => a.push(...o.matrixWorld.elements)); const u = m.material; return a.concat(u.emissive.toArray()); };
      m.reset(); const A = snap(); const S = (mode, p, x) => ({ t: 1, speed: 3, mode, p, hp: .1, hurt: .7, spawn: 1, burn: 1, shock: 1, air: true, ...x });
      const datas = [undefined, null, {}, { roll: 3, charge: .7, attack: 'spin', spin: true }, { attack: 'cards' }, { attack: null }];
      m.head.scale.setScalar(2); for (const d of datas) for (const mode of ['idle', 'move', 'windup', 'attack', 'dead']) for (let i = 0; i <= 10; i++) { m.animate(1 / 60, S(mode, i / 10, d === undefined ? {} : { data: d })); if (snap().some((v) => v !== v)) { fail.push(t + ' NaN ' + mode); break; } }
      if (m.head.scale.x !== 2) fail.push(t + ' touched head.scale'); if (m.setReels) { m.setReels(['bar', 'gem', 'bell']); m.animate(.05, S('idle', 0)); m.setReels(null); }
      m.reset(); const B = snap(); let dmax = 0; A.forEach((v, i) => { dmax = Math.max(dmax, Math.abs(v - B[i])); }); if (dmax > 1e-5) fail.push(t + ' reset differs ' + dmax);
      // two different histories, same follow-up => same pose
      const after = () => { m.reset(); for (let i = 0; i < 20; i++) m.animate(1 / 60, { t: i / 60, speed: 2, mode: 'move', p: 0, hp: 1, hurt: 0, spawn: 1, burn: 0, shock: 0, air: false }); return snap(); }; const C1 = after(); m.animate(.05, S('dead', .9)); const C2 = after(); if (C1.some((v, i) => Math.abs(v - C2[i]) > 1e-5)) fail.push(t + ' history leaks through reset');
      // allocation: average bytes per animate call
      const st = S('move', 0, { data: { roll: 1, charge: .5, spin: 0, attack: null } }); for (let i = 0; i < 4000; i++) m.animate(1 / 60, st); let by = -1; if (window.gc) { gc(); const h0 = performance.memory.usedJSHeapSize; for (let i = 0; i < 20000; i++) m.animate(1 / 60, st); by = (performance.memory.usedJSHeapSize - h0) / 20000; }
      const t0 = performance.now(); for (let i = 0; i < 5000; i++) m.animate(1 / 60, st); const us = (performance.now() - t0) / 5;
      // bind-pose extents + head pivot
      m.reset(); m.root.updateMatrixWorld(true); const bb = new THREE.Box3(), v = new THREE.Vector3(); const pa = m.mesh.geometry.attributes.position; for (let i = 0; i < pa.count; i += 1) { m.mesh.getVertexPosition(i, v); bb.expandByPoint(v); }
      out.push({ type: t, calls, tris, bones: m.rig.n, w: +(bb.max.x - bb.min.x).toFixed(2), y0: +bb.min.y.toFixed(2), y1: +bb.max.y.toFixed(2), cfgH: e.height, bytes: +by.toFixed(1), us: +us.toFixed(1) }); m.dispose();
    } return { out, fail };
  }, types);
  console.table(r.out); console.log(r.fail.length ? 'FAIL ' + r.fail.join('; ') : 'checks ok'); bad += r.fail.length;
}
await br.close(); srv.close(); process.exit(bad ? 1 : 0);
