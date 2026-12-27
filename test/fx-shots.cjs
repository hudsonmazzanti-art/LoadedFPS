// node test/fx-shots.cjs [effect ...] [--portrait]   -> shots/fx-*.png ;  --check runs the assertions
const { chromium } = require('playwright'); const { execSync } = require('child_process'); const path = require('path'); const fs = require('fs');
const root = path.join(__dirname, '..'), args = process.argv.slice(2), flags = args.filter((a) => a.startsWith('--')), names = args.filter((a) => !a.startsWith('--'));
(async () => {
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'fx-'));
  execSync(`${root}/node_modules/.bin/esbuild ${root}/test/fx-page.js --bundle --format=esm --target=es2022 --outfile=${tmp}/fx.bundle.js --log-level=error`, { stdio: 'inherit' });
  const font = fs.readFileSync(`${root}/node_modules/@fontsource/bowlby-one/files/bowlby-one-latin-400-normal.woff2`).toString('base64');
  fs.writeFileSync(`${tmp}/fx.html`, fs.readFileSync(`${root}/test/fx.html`, 'utf8').replace('FONT', `data:font/woff2;base64,${font}`).replace(/<script.*<\/script>/, () => `<script type="module">${fs.readFileSync(`${tmp}/fx.bundle.js`, 'utf8').replace(/<\/script/g, '<\\/script')}</script>`));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); let bad = 0;
    p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') { if (!/ReadPixels|GPU stall/.test(m.text())) { bad++; console.log(m.text().slice(0, 1500)); } } }); p.on('pageerror', (e) => { bad++; console.log('PAGEERR', e.message); });
    await p.goto('file://' + tmp + '/fx.html' + (flags.includes('--low') ? '?q=low' : '')); await p.waitForFunction('window.ready', null, { timeout: 60000 });
    if (flags.includes('--check')) { const r = await p.evaluate(fs.readFileSync(`${root}/test/fx-check.js`, 'utf8')); console.log(JSON.stringify(r, null, 1)); if (r.fail.length) process.exitCode = 1; }
    else {
      const list = names.length ? names : [...await p.evaluate('effects'), 'atlas'], por = flags.includes('--portrait');
      for (const n of list) { const c = await p.evaluate(n === 'atlas' ? 'atlas()' : `sheet('${n}'${por ? ',300,533,6' : ''})`); await p.locator('body > canvas').screenshot({ path: `${root}/shots/fx-${n}${por ? '-portrait' : ''}.png` }); if (typeof c === 'number') console.log(n, 'scene calls', c); }
    }
    if (bad) { console.log('console problems:', bad); process.exitCode = 1; }
  } finally { await b.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
})();
