// Random hands of 12 to 20 items in real rounds: no errors, no NaN, no endless chains, bounded work, nothing left behind. usage: node test/items-fuzz.cjs [sets] [seconds each] [hero] [seed]
const { open } = require('./items-lib.cjs'), [sets = 16, sec = 14, who = '', seed0 = 1] = process.argv.slice(2);
(async () => {
  const { b, p, errs } = await open(390, 700, true); let bad = 0; const rows = [], mem = [];
  for (let k = 0; k < +sets; k++) {
    const r = await p.evaluate(([k, sec, who, seed]) => {
      let s = seed * 7919 + k * 104729 + 1; const R = Math.random; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const hero = who || ['lucky', 'sharp', 'roller', 'bingo'][k % 4], out = { hero }; window.__R ||= R;
      try {
        HERO(hero, hero === 'roller' ? 'bones fists tops sling fistful yoyos dominoes boulder flail mortar'.split(' ')[k % 10] : undefined); const wave = [8, 13, 16, 18, 21, 23][Math.random() * 6 | 0], F = ITEMSX.ALL.filter(i => ITEMSX.fits(hero, i)), n = 12 + (Math.random() * 9 | 0), ids = []; while (ids.length < n) ids.push(F.splice(Math.random() * F.length | 0, 1)[0]);
        for (const e of [...G.enemies]) G.freeEnemy(e); G.enemies.length = 0; G.wave = wave - 1; G.nextWave(); for (const i of ids) G.kit.add(i); G.items.prizes.queue.length = 0; Object.assign(out, { wave, n: G.kit.owned.length, combos: G.items.combos.length, ids: G.kit.owned.join(' ') });
        const T = []; let maxF = 0, dps = 0, start = 0, cleared = 0; const od = G.damage; G.damage = function (e, n, kind) { if (!Number.isFinite(n)) throw new Error('damage ' + n + ' ' + kind); dps += Math.min(n, Math.max(0, e.hp)); return od.apply(G, arguments); };
        for (let i = 0; i < sec * 60 && G.running; i++) { const P = G.player, st = IN.st; P.hp = Math.max(P.hp, 40); const e = G.enemies.filter(e => !e.dead && e.spawnT > .4).sort((a, b) => a.d - b.d)[0]; if (e) { const x = e.pos.x - P.pos.x, z = e.pos.z - P.pos.z; P.yaw = Math.atan2(-x, -z); P.pitch = Math.atan2(e.pos.y + e.h * .6 - P.pos.y - 1.65, Math.hypot(x, z)); st.mz = e.d < 6 ? 1 : -.5; } st.fire = st.firePressed = !!e; st.mx = Math.sin(i / 50); if (i % 97 === 5) st.jump = true; if (i % 131 === 9) st.dash = true; if (i % 61 === 3) st.reload = true;
          if (G.state === 'clear' || G.state === 'between') { cleared++; G.state = 'fight'; G.clearT = 0; if (cleared < 60) { for (let q = 0; q < 6; q++) G.spawn(['stacker', 'dealer', 'bouncer', 'dicer', 'joker'][Math.random() * 5 | 0]); } }
          const t = performance.now(); G.update(1 / 60); G.fx.update(G.dt, CAM); T.push(performance.now() - t); if (![P.pos.x, P.pos.y, P.pos.z, P.vel.x, P.hp, G.pot, G.heat].every(Number.isFinite)) throw new Error('NaN state'); for (const e of G.enemies) if (!Number.isFinite(e.hp + e.pos.x + e.pos.y + e.pos.z + e.vel.x)) throw new Error('NaN enemy ' + e.type); maxF = Math.max(maxF, G.items.fliers.length + G.items.patches.length + G.items.wait.length); }
        delete G.damage; IN.st.fire = 0; T.sort((a, b) => a - b); Object.assign(out, { steps: T.length, ms: +(T.reduce((a, b) => a + b, 0) / T.length).toFixed(2), p99: +T[T.length * .99 | 0].toFixed(1), max: +T.at(-1).toFixed(1), things: maxF, dps: Math.round(dps / sec), kills: G.stats.kills, wave2: G.wave });
      } catch (e) { out.err = e.stack.slice(0, 700); delete G.damage; } Math.random = window.__R; return out;
    }, [k, +sec, who, +seed0]);
    if (r.err) { bad++; console.log('BAD', JSON.stringify(r)); } rows.push(r);
    if (k % 4 === 3) mem.push(await p.evaluate(() => { HERO('lucky'); SIM(3); step(1 / 60); return [SCN.children.length, R.info.memory.geometries, R.info.memory.textures]; }));
  }
  rows.filter(r => !r.err).sort((a, b) => b.ms - a.ms).forEach((r, i) => { if (i < 6 || r.dps > 6000) console.log(`${r.hero} wave ${r.wave} ${r.n} items ${r.combos} combos: ${r.ms} ms a step, p99 ${r.p99}, max ${r.max}, ${r.things} things, ${r.dps} dps, ${r.kills} kills${i < 2 ? ' | ' + r.ids : ''}`); });
  const ok = rows.filter(r => !r.err); console.log('mean ms', (ok.reduce((a, r) => a + r.ms, 0) / ok.length).toFixed(2), 'left in the scene, geometries, textures', mem.map(m => m.join('/')).join('  ')); if (mem.length > 2 && mem.at(-1)[0] > mem[1][0] + 40) { bad++; console.log('scene keeps growing'); }
  console.log('bad', bad, 'errors', errs.length, [...new Set(errs)].slice(0, 5).join('\n')); await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
