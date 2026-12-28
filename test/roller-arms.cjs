// Big Bones' ten ways to roll. usage: node test/roller-arms.cjs rules | look [id] [w] [h] | clear [id,id] [round,round] [tries]
const { chromium } = require('playwright'), path = require('path'), [mode = 'rules', A2 = '', A3, A4] = process.argv.slice(2), ALL = 'bones knuckles tops longshot fistful yoyos dominoes boulder flail mortar'.split(' ');
const look = mode === 'look', w = look ? +(A3 || 390) : 390, h = look ? +(A4 || 844) : mode === 'clear' ? 500 : 844;
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true })).newPage(), errs = []; p.on('pageerror', e => errs.push(e.stack.slice(0, 700)));
  await p.goto('file://' + path.resolve(__dirname, '../dist/dev.html')); await p.waitForFunction(() => window.G && !document.getElementById('boot'), null, { timeout: 60000 });
  await p.evaluate(async () => { SV.tutorial = true; SV.settings.autoFire = false; SV.heroes.roller.owned = true; SV.hero = 'roller'; [...document.querySelectorAll('button')].find(b => /play/i.test(b.textContent) && b.offsetParent).click(); await new Promise(r => { const t = setInterval(() => { if (G.running) { clearInterval(t); r(); } }, 50); });
    const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = f => /^frame/.test(f.name) ? 0 : raf(f);
    window.quiet = () => { for (const e of [...G.enemies]) G.freeEnemy(e); G.enemies.length = 0; G.queue.length = 0; G.queue.push('stacker'); G.spawnT = 99; G.shots.length = 0; };
    window.adv = (s, f) => { for (let i = 0; i < Math.round(s * 60); i++) { G.player.hp = Math.max(G.player.hp, 60); f?.(i); G.update(1 / 60); G.fx.update(1 / 60, CAM); } };
    window.aim = e => { const P = G.player; P.yaw = Math.atan2(P.pos.x - e.pos.x, P.pos.z - e.pos.z); P.pitch = Math.atan2(e.pos.y + e.h * .6 - P.pos.y - 1.65, Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z)); };
    window.hold = on => { IN.st.fire = IN.st.firePressed = on; }; window.near = () => G.enemies.filter(e => !e.dead && e.spawnT > .4).sort((a, b) => a.d - b.d)[0];
    window.wield = id => { G.hero.clear(); G.hero.reset(); G.slots = [G.newGun(id)]; G.cur = 0; G.mountGun(); };
    // a long free lane, enemies nailed to the floor in front
    window.lane = () => { const b = G.world.bounds, free = (x, z) => G.space.groundAt(x, z, .8, 9) < .05; for (let x = b.minX + 5; x < b.maxX - 5; x++) for (let z = b.minZ + 13; z < b.maxZ - 2; z++) { let c = true; for (let i = -3; i <= 3 && c; i++) for (let k = -1; k <= 12 && c; k++) c = free(x + i, z - k); if (c) return [x, z]; } };
    window.stand = (list, hp = 1e6, type = 'stacker') => { quiet(); const L = window.L0 ||= lane(), P = G.player; P.pos.set(L[0], 0, L[1]); P.vel.set(0, 0, 0); return window.es = list.map(([x, z, t]) => { G.spawn(t || type, { x: 0, z: -4 }); const e = G.enemies.at(-1); e.hp = e.maxHp = hp; e.home = [L[0] + x, L[1] - z]; e.spawnT = .9; return e; }); };
    window.pin = soft => { G.spawnT = 99; G.shots.length = 0; for (const e of es) if (!e.dead) { if (!soft) { e.pos.x = e.home[0]; e.pos.z = e.home[1]; } e.vel.x = e.vel.z = 0; } G.player.pos.x = L0[0]; G.player.pos.z = L0[1]; }; });
  let bad = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'BAD ', n, typeof x === 'string' ? x : JSON.stringify(x)); if (!v) bad++; };
  if (look) await p.evaluate(() => { quiet(); adv(5, quiet); step(1 / 60); step(1 / 60); });
  if (look) for (const id of A2 ? A2.split(',') : ALL) {
    const files = [], pic = async n => { await p.evaluate(() => { step(1 / 240); step(1 / 240); }); const f = path.resolve(__dirname, `../shots/ra-${w}-${id}-${n}.png`); files.push(f); await p.screenshot({ path: f }); };
    await p.evaluate(id => { document.querySelectorAll('.announce').forEach(x => x.remove()); wield(id); stand([[0, 6], [-1.6, 7.5], [1.8, 9]]); hold(false); adv(2.2, () => { pin(); aim(es[0]); }); }, id); await pic('0');
    const T = { knuckles: [.05, .1, .3], tops: [.1, .5, 1.6], longshot: [.5, .1, .5], yoyos: [.12, .45, .4], dominoes: [.18, .2, .2], flail: [.5, .5, .55], mortar: [.08, .35, .5] }[id] || [.08, .3, .4];
    await p.evaluate(t => { hold(true); adv(t, () => { pin(); aim(es[0]); }); }, T[0]); await pic('1'); await p.evaluate(t => adv(t, () => { pin(); aim(es[0]); }), T[1]); await pic('2'); await p.evaluate(t => adv(t, () => { pin(); aim(es[0]); }), T[2]); await pic('3');
    await p.evaluate(() => { hold(false); adv(1.6, () => pin()); const H = G.hero; H.reset(); H.streak = 2; H.point = 6; H.ride = 3; H.resolve(2, 4, es[0].pos.clone(), {}); adv(.42, () => pin()); }); await pic('4'); await p.evaluate(() => { G.hero.reset(); G.hero.point = 6; G.hero.resolve(3, 4, es[0].pos.clone(), {}); adv(.4, () => pin()); }); await pic('5');
    require('child_process').execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.resolve(__dirname, `../shots/RA-${w}-${id}.png`), w < h ? '6' : '3', w < h ? '640' : '330', ...files]);
  }
  console.log(errs[0] || (bad ? 'FAILED ' + bad : 'roller-arms ok')); await b.close(); process.exit(bad || errs.length ? 1 : 0); })();
