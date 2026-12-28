import '../src/fonts.css';
import { logoSVG } from '../src/ui/logo.js';
import { cardSVG, miniSVG, back } from '../src/ui/cardart.js';
import { gunSVG } from '../src/ui/gunart.js';
import { I } from '../src/ui/icons.js';
import { makeCard } from '../src/cards.js';
import { SKINS, WEAPON_IDS } from '../src/config.js';
import { chipGuy, bossArt } from '../src/ui/mascot.js';
const card = (h, w) => `<div style="width:${w}px;background:#fff0d2;border-radius:${w * .08}px;overflow:hidden;line-height:0">${h}</div>`;
const row = h => `<div style="display:flex;gap:8px;padding:8px;flex-wrap:wrap">${h}</div>`;
const all = ['S', 'H', 'C', 'D'].flatMap(s => [11, 12, 13].map(r => makeCard(r, s)));
r.innerHTML = `<div style="width:640px;padding:20px;background:#d8321f">${logoSVG()}</div>` + row(all.map(c => card(cardSVG(c), 200)).join('')) + row([14].flatMap(r => 'SHCD'.split('').map(s => card(cardSVG(makeCard(r, s)), 160))).join('') + [2, 7, 9, 10].map((r, i) => card(cardSVG(makeCard(r, 'SHCD'[i])), 160)).join('') + card(back(), 160))
  + row([...all, makeCard(10, 'H'), makeCard(14, 'S'), makeCard(4, 'C')].map(c => card(miniSVG(c), 52)).join('')) + row(WEAPON_IDS.map(w => `<div style="width:200px;background:#0a5f66">${gunSVG(w)}</div>`).join('')) + row(Object.keys(SKINS).map(k => `<div style="width:200px;background:#0a5f66">${gunSVG('black', k)}</div>`).join(''))
  + row(Object.keys(I).map(k => `<div style="width:52px;color:#fff0d2;--k:#5a1420;background:#5a1420;padding:4px">${I[k]}</div>`).join(''));
r.innerHTML += row(['wave', 'cheer', 'point', 'sad', 'thumb'].map(p => `<div style="width:220px">${chipGuy(p)}</div>`).join('') + ['bandit', 'pit'].map(b => `<div style="width:180px">${bossArt(b)}</div>`).join(''));
document.fonts.ready.then(() => document.title = 'ok');
