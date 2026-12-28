// node test/world.mjs [map,map] [shots|check|all] [filter]
import { createRequire } from 'module'; import esbuild from 'esbuild'; import fs from 'fs'; import http from 'http';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const [maps = 'lounge,vault,rooftop,hotel', what = 'all', filter = ''] = process.argv.slice(2), OUT = 'shots';
const b = await esbuild.build({ entryPoints: ['test/world.entry.js'], bundle: true, format: 'iife', write: false, outdir: 'x', loader: { '.woff2': 'dataurl' }, logLevel: 'error' });
const js = b.outputFiles.find(f => f.path.endsWith('.js')).text, css = b.outputFiles.find(f => f.path.endsWith('.css'))?.text || '';
const html = `<!doctype html><meta charset=utf8><style>${css}</style><body><script>${js}</script>`; const srv = http.createServer((q, s) => { s.setHeader('content-type', 'text/html'); s.end(html); }).listen(0);
const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: 1280, height: 720 } }); let bad = 0; pg.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|favicon/.test(m.text())) { console.log('CONSOLE', m.text().slice(0, 900)); } }); pg.on('pageerror', e => { bad++; console.log('PAGEERR', e.message, e.stack?.slice(0, 500)); });
await pg.goto(`http://localhost:${srv.address().port}/`); await pg.evaluate(() => ready);
const { VIEWS } = await import('./world.views.mjs');
const BIG = new Set(['hotel', 'showboat', 'backhouse', 'express', 'deepend', 'midway']), PORT = [390, 844, 82], DESK = [1280, 720, 70];
for (const id of maps.split(',')) {
  const ms = await pg.evaluate(id => load(id), id); await pg.evaluate(() => step(3)); await pg.evaluate(() => gates(3)); console.log(`== ${id} built in ${ms.toFixed(0)}ms`);
  if (what !== 'check') { let max = [0, 0]; for (const [name, v] of Object.entries({ ...(BIG.has(id) ? {} : VIEWS.all), ...VIEWS[id] })) {
    if (!Array.isArray(v) || filter && !new RegExp(filter).test(name)) continue; const [x, y, z, yaw, pitch, o = {}] = v; const S = o.p ? PORT : DESK;
    const i = await pg.evaluate(([S, v, o]) => { size(...S); w.setMood(o.mood || 'fight'); debug(!!o.dbg); crowd(!!o.crowd); gates(o.gates ?? 3); if (o.t) at(o.t); step(45); if (o.pulse) { w.pulse(1); step(2); } if (o.reels) { w.machines.forEach(m => m.setReels(o.reels)); step(60); } return shot(...v); }, [S, [x, y, z, yaw, pitch], o]);
    if (i.calls > 28 || i.tris > 149e3) console.log('  over', name, i.calls, i.tris); if (!o.dbg && !o.crowd) max = [Math.max(max[0], i.calls), Math.max(max[1], i.tris)]; const url = await pg.evaluate(() => document.querySelector('canvas').toDataURL('image/jpeg', .9)); fs.writeFileSync(`${OUT}/world-${id}-${name}.jpg`, Buffer.from(url.split(',')[1], 'base64')); }
    console.log('max calls', max[0], 'max tris', max[1]); }
  if (!filter) { const m = await pg.evaluate(() => { size(98, 211, 82); gates(3); return worst(); }); if (BIG.has(id) && process.env.TALLY) console.log(await pg.evaluate(() => tally())); console.log('  worst anywhere', JSON.stringify(m)); }
  if (what !== 'shots') bad += (await import('./world.check.mjs')).check(id, await pg.evaluate(() => data()), await pg.evaluate(() => nav()), OUT);
}
{ const lo = await pg.evaluate(() => ['lounge', 'vault', 'rooftop', 'hotel'].map(id => { const ms = load(id, 'low'); step(2); size(390, 844, 82); const a = shot(0, 1.65, 14.6, 0, 0); return `${id} ${ms.toFixed(0)}ms ${a.calls} calls ${a.tris} tris`; })); console.log('low quality:', lo.join(' | ')); fs.writeFileSync(`${OUT}/world-low.jpg`, Buffer.from((await pg.evaluate(() => { load('vault', 'low'); step(5); size(1280, 720, 70); shot(4, 1.65, 9, .4, 0); return document.querySelector('canvas').toDataURL('image/jpeg', .9); })).split(',')[1], 'base64')); }
if (what !== 'shots') { // leak check
  const m0 = await pg.evaluate(() => { disposeWorld(); return info(); }); const m1 = await pg.evaluate(() => { for (const id of ['lounge', 'vault', 'rooftop', 'hotel']) { load(id); step(2); shot(0, 1.65, 10, 0, 0); disposeWorld(); } return info(); }); console.log('after dispose', JSON.stringify(m0), JSON.stringify(m1)); if (m1.geometries > m0.geometries || m1.textures > m0.textures) { bad++; console.log('LEAK'); } }
await br.close(); srv.close(); console.log(bad ? `FAIL ${bad}` : 'OK'); process.exit(bad ? 1 : 0);
