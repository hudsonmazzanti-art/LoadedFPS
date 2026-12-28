// Builds one self-contained dist/index.html: node build.mjs [--dev]
import * as esbuild from 'esbuild';
import { packs } from './src/items/collect.mjs';
import fs from 'node:fs';
const dev = process.argv.includes('--dev');
const js = await esbuild.build({ entryPoints: ['src/main.js'], plugins: [packs], bundle: true, format: 'iife', minify: !dev, target: ['es2021', 'safari15'], write: false, legalComments: 'none', charset: 'utf8', define: { __DEV__: String(dev) } });
if (dev && !fs.existsSync('src/ui.css')) fs.writeFileSync('src/all.css', '@import "./fonts.css";'); else fs.writeFileSync('src/all.css', '@import "./fonts.css";\n@import "./ui.css";\n@import "./ui/pick.css";\n');
const css = await esbuild.build({ entryPoints: ['src/all.css'], bundle: true, minify: !dev, write: false, target: ['safari15'], loader: { '.woff2': 'dataurl', '.woff': 'dataurl' } });
let h = fs.readFileSync('index.src.html', 'utf8');
h = h.replace('/*CSS*/', () => css.outputFiles[0].text.replace(/<\/style/gi, '<\\/style')).replace('/*JS*/', () => js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--'));
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync(dev ? 'dist/dev.html' : 'dist/index.html', h);
console.log((dev ? 'dist/dev.html ' : 'dist/index.html ') + (h.length / 1024 | 0) + ' KB');
