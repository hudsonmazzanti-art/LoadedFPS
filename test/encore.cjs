// The House's puppets: one for every boss of this run, each drops when you win its game, all gone with him. node test/encore.cjs
const { open } = require('./items-lib.cjs');
(async () => {
  const { b, p, errs } = await open(390, 844, true); await p.evaluate(() => PLAY());
  const r = await p.evaluate(() => {
    const bad = [], ok = (c, m) => c || bad.push(m); HERO('lucky'); G.noPrizes = true; for (const e of [...G.enemies]) G.freeEnemy(e); G.enemies.length = 0;
    CFGX.CAST.length = 0; CFGX.CAST[1] = CFGX.ALTS[1]; G.wave = 24; G.nextWave(); let n = 0; while (!G.show?.encore && n++ < 900) SIM(1); const E = G.show?.encore; if (!E) return ['no puppets'];
    SIM(300, () => { G.player.hp = 100; }); const L = E.L.slice(); ok(L.length === 4, 'four puppets'); ok(L.every(q => q.m.visible && q.up > .8), 'all up'); ok(new Set(L.map(q => q.m.material.map)).size === 4, 'four faces');
    const g = L[1].game; E.drop(g); for (let i = 0; i < 180; i++) E.update(1 / 60); ok(!L[1].m.visible, 'the beaten one is down'); ok([0, 2, 3].every(i => L[i].m.visible), 'the others stay'); E.drop(g); E.drop('last'); 
    G.show.clear(); ok(L.every(q => !q.m.parent), 'all gone with him'); return bad;
  });
  console.log(r.length || errs.length ? 'FAILED ' + [...r, ...errs].join(' | ') : 'encore ok'); await b.close(); process.exit(r.length || errs.length ? 1 : 0);
})();
