const { chromium } = require('playwright'), path = require('path');
(async () => { await require('./ui-build.cjs')(); const br = await chromium.launch({ args: ['--allow-file-access-from-files'] }), p = await br.newPage({ viewport: { width: 1300, height: 900 } });
  p.on('pageerror', e => console.log(e.message)); await p.goto('file://' + path.join(__dirname, 'ui-art.html')); await p.waitForTimeout(500); await p.screenshot({ path: path.join(__dirname, '../shots/ui-art.png'), fullPage: true }); await br.close(); })();
