// Clumsy-hands test: real multi-touch through the real menus. usage: node test/touch.cjs [dir with dist/]
const { chromium } = require('playwright'), path = require('path'), root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let bad = 0; const errs = [];
  const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, x); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.stack));
  await p.goto('file://' + root + '/dist/dev.html'); await p.waitForFunction(() => window.G && !document.getElementById('boot')); await p.evaluate(() => { SV.settings.quality = 'low'; SV.tutorial = true; });
  await p.waitForTimeout(800); const pl = await p.evaluate(() => { const x = [...document.querySelectorAll('button')].filter(b => b.offsetParent).find(b => /play|deal/i.test(b.textContent + b.ariaLabel)).getBoundingClientRect(); return [x.x + x.width / 2, x.y + x.height / 2]; });
  await p.touchscreen.tap(...pl); await p.waitForFunction(() => G.running && IN.st.active); await p.waitForTimeout(3500);
  console.log('gun mounted', await p.evaluate(() => !!G.vm)); await p.screenshot({ path: root + '/shots/touch-colour.png' });
  await p.evaluate(() => { SV.settings.film = 'ink'; FILM(); }); await p.waitForTimeout(500); await p.screenshot({ path: root + '/shots/touch-ink.png' });
  // freeze the simulation so only the input layer is measured
  if (!process.env.SLOW) await p.evaluate(() => { R.render = () => {}; });
  await p.evaluate(() => { G.update = () => {}; window.zero = () => { for (const k of ['jump', 'dash', 'reload', 'swap', 'use']) IN.st[k] = false; IN.st.lookX = IN.st.lookY = 0; }; window.get = () => ({ jump: IN.st.jump, dash: IN.st.dash, reload: IN.st.reload, x: IN.st.lookX, y: IN.st.lookY }); });
  const c = await ctx.newCDPSession(p), T = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id, radiusX: 14, radiusY: 14 })) });
  const w = ms => p.waitForTimeout(ms), mid = k => p.evaluate(k => { const r = UI.touch[k].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, k), get = () => p.evaluate(() => get()), zero = () => p.evaluate(() => zero());
  const look = await p.evaluate(() => { const r = UI.touch.look.getBoundingClientRect(); return [r.x + r.width * .7, r.y + r.height * .3]; }); let g;
  for (const k of ['jump', 'dash']) { const [x, y] = await mid(k);
    await zero(); await T('touchStart', [[x, y, 1]]); await w(30); await T('touchEnd', []); await w(30); g = await get(); ok(k + ': quick tap presses', g[k]);
    await zero(); await T('touchStart', [[x, y, 1]]); await w(260); g = await get(); ok(k + ': press and hold presses', g[k]); await T('touchEnd', []);
    await zero(); await T('touchStart', [[x, y, 1]]); for (let i = 1; i < 11; i++) { await T('touchMove', [[x - i * 9, y - i * 4, 1]]); await w(8); } await w(250); await T('touchEnd', []); await w(30); g = await get(); ok(k + ': drag from button steers, no press', !g[k] && Math.abs(g.x) > .1, g.x.toFixed(2));
    await zero(); await T('touchStart', [[look[0], look[1], 1]]); for (let i = 1; i < 6; i++) { await T('touchMove', [[look[0] - i * 8, look[1], 1]]); await w(10); } const x5 = (await get()).x;
    await T('touchStart', [[look[0] - 40, look[1], 1], [x, y, 2]]); await w(300); g = await get(); ok(k + ': finger resting on it while aiming is ignored', !g[k]);
    for (let i = 1; i < 6; i++) { await T('touchMove', [[look[0] - 40 - i * 8, look[1], 1], [x + (i % 2) * 3, y, 2]]); await w(10); } g = await get(); ok(k + ': aim keeps going meanwhile', Math.abs(g.x) > Math.abs(x5) * 1.5 && !g[k], x5.toFixed(2) + ' -> ' + g.x.toFixed(2)); await T('touchEnd', []);
    await zero(); await T('touchStart', [[look[0], look[1], 1]]); for (let i = 1; i < 6; i++) { await T('touchMove', [[look[0] - i * 8, look[1], 1]]); await w(10); } await T('touchStart', [[look[0] - 40, look[1], 1], [x, y, 2]]); await w(40); await T('touchEnd', [[x, y, 2]]); await w(40); g = await get(); await T('touchEnd', []); ok(k + ': quick tap while aiming still presses', g[k]);
  }
  await zero(); await T('touchStart', [[look[0], look[1], 1]]); for (let i = 0; i < 20; i++) { await T('touchMove', [[look[0] + (i % 2 ? 2 : -2), look[1] + (i % 3 - 1), 1]]); await w(10); } g = await get(); ok('thumb tremor does not move the view', Math.abs(g.x) + Math.abs(g.y) < .001, (Math.abs(g.x) + Math.abs(g.y)).toFixed(4)); await T('touchEnd', []);
  const s = await p.evaluate(() => { const r = {}; for (const k of ['jump', 'dash', 'fire', 'pause', 'swap', 'use']) { const e = UI.touch[k], b = e.getBoundingClientRect(); if (b.width && getComputedStyle(e).visibility !== 'hidden') r[k] = [b.x, b.y, b.width, b.height].map(Math.round); } return r; }); console.log('buttons', JSON.stringify(s));
  ok('no page errors', !errs.length, errs[0] || ''); await b.close(); process.exit(bad ? 1 : 0); })().catch(e => { console.error('FAIL', e.message); process.exit(1); });
