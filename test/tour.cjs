// The art director's walk: the same fights, seeded, so before and after can be laid side by side.
// node test/tour.cjs <tag> <390x844> <scene,scene,...>   -> shots/tour/<tag>-<scene>-<W>.png
// scenes: map:wave:hero:items:seconds   e.g. hotel:8:sharp:6:9   (items picked by the wave when left out)
const fs = require('fs'), { open } = require('./items-lib.cjs'), [tag = 'a', size = '390x844', list = 'lounge:2'] = process.argv.slice(2), [W, H] = size.split('x').map(Number);
(async () => {
  fs.mkdirSync('shots/tour', { recursive: true }); const { b, p, errs } = await open(W, H, true);
  await p.evaluate(() => { document.querySelector('.t-play')?.click() ?? [...document.querySelectorAll('button')].find(b => /play/i.test(b.textContent) && b.offsetParent).click(); }); await p.waitForFunction(() => G.running, null, { timeout: 30000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => {
    UI.wheel = () => Promise.resolve(); window.SEED = n => { let s = n * 7919 + 13; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
    window.LOAD = (n, w) => { for (let i = 0; i < n; i++) { const id = ITEMSX.rollItems(SV, G.hero.def.id, G.kit.set, 1, i < 5 ? [7, 3, .4] : i < 11 ? [4, 5, 1.4] : [2, 5, 4])[0]; if (id) G.kit.add(id); } G.items.prizes.queue.length = 0; G.hand = w > 1 ? CARDS.dealChoices([], Math.min(5, w - 1)) : []; G.recalc(); G.items.sync(); G.player.hp = G.stat.maxHp * .8; G.pot = w * 160; };
    // a player who aims, shoots and circles
    window.BOT = () => { const st = IN.st, P = G.player; P.hp = Math.max(P.hp, G.stat.maxHp * .45); const v = G.enemies.filter(e => !e.dead && e.spawnT > .5).sort((a, b) => a.d - b.d), t = v[0]; if (!t || G.cine) { st.fire = false; st.mx = .3; st.mz = -.6; return; } const dx = t.pos.x - P.pos.x, dz = t.pos.z - P.pos.z, y = Math.atan2(-dx, -dz), dd = Math.atan2(Math.sin(y - P.yaw), Math.cos(y - P.yaw)); P.yaw += dd * .16; P.pitch += (Math.atan2(t.pos.y + t.h * .6 - P.pos.y - 1.65, Math.hypot(dx, dz)) - P.pitch) * .16; st.fire = Math.abs(dd) < .12; st.firePressed = st.fire; st.mz = t.d < 7 ? 1 : t.d > 11 ? -1 : 0; st.mx = Math.sin(G.time * .7); };
    window.PACE = async s => { const n = Math.round(s * 60), t0 = performance.now(); for (let i = 0; i < n && G.running; i++) { BOT(); G.update(1 / 60); G.fx.update(G.dt, CAM); const w = t0 + i * 16.7 - performance.now(); if (w > 4) await new Promise(r => setTimeout(r, w)); } };
    window.FIGHT = async ([map, w, hero, items, secs, seed]) => {
      SEED(seed); HERO(hero); G.noPrizes = true; CFGX.CAST.length = 0; const boss = w % 5 === 0; if (boss) { const i = CFGX.ALTS.findIndex(a => a.map === map); if (i >= 0) CFGX.CAST[i] = CFGX.ALTS[i]; } else G.plan = Array(5).fill(map); G.mapIdx = -1; for (const e of [...G.enemies]) G.freeEnemy(e); G.enemies.length = 0; LOAD(items, w); G.wave = w - 1; UI.clearPops?.(); G.nextWave();
      SIM(60 * secs, BOT); await PACE(2.2); };
  });
  const shot = async n => { await p.evaluate(() => { G.updHud?.(0); step(0); step(0); }); await p.waitForTimeout(60); await p.screenshot({ path: `shots/tour/${tag}-${n}-${W}.png` }); };
  let i = 0; for (const s of list.split(',')) { const [map, w = 8, hero = 'lucky', items, secs = 11] = s.split(':'), k = await p.evaluate(a => FIGHT(a).then(() => ({ alive: G.enemies.length, calls: R.info.render.calls, items: G.kit.owned.join(' '), st: G.state, pops: document.querySelector('.pops')?.innerText.replace(/\n/g, ' | ') })), [map, +w, hero, items ? +items : Math.round(+w * .7), +secs, 5 + i++ + +w]).catch(e => errs.push(s + e.message.slice(0, 400))); await shot(`${map}-${w}-${hero}`); console.log(s, JSON.stringify(k)); }
  console.log('errors', errs.length, [...new Set(errs)].slice(0, 5).join('\n')); await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
