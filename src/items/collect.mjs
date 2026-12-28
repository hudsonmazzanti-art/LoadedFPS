// esbuild plugin: `import packs from 'packs:all'` is every file in src/items/packs, in name order. Drop a file in and it is in the game.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'packs');
export const packs = { name: 'packs', setup(b) {
  b.onResolve({ filter: /^packs:all$/ }, () => ({ path: 'all', namespace: 'packs' }));
  b.onLoad({ filter: /.*/, namespace: 'packs' }, () => { const f = fs.readdirSync(dir).filter(x => x.endsWith('.js')).sort(); return { resolveDir: dir, contents: f.map((x, i) => `import p${i} from './${x}';`).join('\n') + `\nexport default [${f.map((_, i) => 'p' + i)}];` }; });
} };
