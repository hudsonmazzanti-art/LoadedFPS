// node test/weapons.mjs [shot names...]   renders shots/weapons-*.png and prints budgets
import { createRequire } from 'module'; import { buildSync } from 'esbuild'; import { writeFileSync } from 'fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const root = new URL('..', import.meta.url).pathname, want = process.argv.slice(2), on = (n) => !want.length || want.includes(n);
const js = buildSync({ entryPoints: [root + 'test/weapons.page.js'], bundle: true, write: false, format: 'iife' }).outputFiles[0].text;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 2400, height: 1400 } }); p.on('console', m => ['error', 'warning'].includes(m.type()) && !/ReadPixels|GPU stall/.test(m.text()) && console.log(m.text().slice(0, 1500))); p.on('pageerror', e => console.log('ERR', e.stack));
await p.setContent('<body style="margin:0"></body>'); await p.addScriptTag({ content: js });
const shot = async (n, fn, ...a) => { if (!on(n.split('.')[0]) && !want.includes(n)) return; const u = await p.evaluate(([f, a]) => { const r = window.X[f](...a); return [document.querySelector('canvas').toDataURL('image/png'), r]; }, [fn, a]); writeFileSync(root + `shots/weapons-${n}.png`, Buffer.from(u[0].split(',')[1], 'base64')); if (u[1] && fn !== 'strip') console.log(u[1]); };
await shot('portrait', 'portrait'); await shot('land', 'land'); await shot('side', 'side'); await shot('sideback', 'side', true); await shot('skins', 'skins'); await shot('props', 'props'); await shot('chips', 'chips'); await shot('strip', 'strip');
for (const id of ['sword', 'snake', 'penny', 'double', 'black', 'roller', 'craps', 'pinball', 'shoe', 'neon']) { await shot('states.' + id, 'states', id, 560, 400); }
if (on('verify')) console.log((await p.evaluate(() => window.X.verify())).join('\n'));
console.log(JSON.stringify(await p.evaluate(() => [window.X.info, window.X.tris(), window.X.nan()]))); await b.close();
