// Shared by the item tests: opens the dev build, stops the clock, starts a hero in a quiet room with training dummies.
const { chromium } = require('playwright'), path = require('path');
exports.open = async (w = 640, h = 360, touch = false) => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch })).newPage(), errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + (e.stack || e).slice(0, 700))); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader|GL Driver/i.test(m.text())) errs.push(m.type() + ' ' + m.text().slice(0, 500)); });
  await p.goto('file://' + path.resolve(__dirname, '../dist/dev.html')); await p.waitForFunction(() => window.G && !document.getElementById('boot'), null, { timeout: 60000 });
  await p.evaluate(() => {
    const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = f => /^frame/.test(f.name) ? 0 : raf(f); SV.tutorial = true;
    window.SIM = (n, each) => { for (let i = 0; i < n && G.running; i++) { each?.(i); G.update(1 / 60); G.fx.update(G.dt, CAM); } };
    window.HERO = (h, gun) => { SCN.children.filter(c => c.userData.cast).forEach(c => SCN.remove(c)); for (const k in SV.heroes) SV.heroes[k].owned = true; SV.hero = h; if (gun) SV.heroes[h].weapon = gun; UI.hideAll(); G.start(); G.noPrizes = true; };
    // an empty round that never ends, with n dummies in front that stand still
    window.ROOM = (n = 5, hp = 1e6, dist = 7) => { for (const e of [...G.enemies]) G.freeEnemy(e); G.enemies.length = 0; G.queue.length = 0; G.state = 'fight'; G.items.clear(); G.shots.length = 0; const P = G.player; P.hp = G.stat.maxHp; const L = []; for (let i = 0; i < n; i++) { const s = (i - (n - 1) / 2) * 1.7, e = G.spawn('stacker', { x: P.pos.x - Math.sin(P.yaw) * dist + Math.cos(P.yaw) * s, z: P.pos.z - Math.cos(P.yaw) * dist - Math.sin(P.yaw) * s }); e.hp = e.maxHp = hp; e.spawnT = 9; e.speed = 0; e.dumb = 1; e.at = e.pos.clone(); L.push(e); } P.pitch = -.04; return L; };
    window.HOLD = () => { for (const e of G.enemies) if (e.at && !(e.ice > 0)) { e.pos.x += (e.at.x - e.pos.x) * .2; e.pos.z += (e.at.z - e.pos.z) * .2; e.atkT = e.cd = 9; } G.player.hp = Math.max(G.player.hp, 30); };
  });
  return { b, p, errs };
};
