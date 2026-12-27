// contact sheet: node test/world.sheet.mjs out.jpg a.jpg b.jpg ...
import { createRequire } from 'module'; import fs from 'fs'; const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const [out, ...f] = process.argv.slice(2); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.setContent(`<body style="margin:0;background:#000;display:flex;flex-wrap:wrap;gap:4px">${f.map(x => `<img style="height:446px" src="data:image/jpeg;base64,${fs.readFileSync(x).toString('base64')}">`).join('')}`); await p.waitForTimeout(200); await p.screenshot({ path: out, fullPage: true, type: 'jpeg', quality: 88 }); await b.close();
