// The Sharp's own run cards: twenty tricks about drawing, holding and playing hands. What they do lives in sharp.js.
import { pieEye, glove } from '../ui/mascot.js';
const K = '#211510', W = '#5b2423', R = '#c4412f', O = '#d97b3c', M = '#e2ad45', C = '#f3e3bf', T = '#3d948c', P = '#e08a8c', F = '#3c6b4f', N = '#7b4a2a', B = '#4f7f93', I = '#fffaf0';
const PIP = { H: 'M0 42C-12 27-46 6-46-18-46-36-33-45-21-45-10-45-3-38 0-29 3-38 10-45 21-45 33-45 46-36 46-18 46 6 12 27 0 42z', S: 'M0-47C12-30 45-10 45 13 45 28 33 36 22 36 14 36 7 32 4 26 5 36 9 42 17 47H-17C-9 42-5 36-4 26-7 32-14 36-22 36-33 36-45 28-45 13-45-10-12-30 0-47z', D: 'M0-48C8-30 23-13 38 0 23 13 8 30 0 48-8 30-23 13-38 0-23-13-8-30 0-48z', C: 'M0-46a21 21 0 0117 33 21 21 0 11-13 37C5 36 9 42 17 47H-17C-9 42-5 36-4 24a21 21 0 11-13-37A21 21 0 010-46z' }, INK = { S: K, H: R, C: F, D: O };
const pip = (s, x, y, k, f = INK[s], w = 0) => `<path d="${PIP[s]}" transform="translate(${x} ${y}) scale(${k})" fill="${f}" ${w ? `stroke-width="${w / k}"` : 'stroke="none"'}/>`;
const card = (x, y, r, s, t = '', w = 54, bg = I) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="${-w / 2}" y="${-w * .7}" width="${w}" height="${w * 1.4}" rx="${w * .13}" fill="${bg}"/>${t ? `<text y="${-w * .02}" text-anchor="middle" font-size="${w * .72}" font-family="'Spicy Rice',Georgia,serif" fill="${INK[s]}" stroke="none">${t}</text>${pip(s, 0, w * .34, w * .0052)}` : s ? pip(s, 0, 0, w * .0085) : ''}</g>`;
const eyes = (x, y, k = 1, l = .3) => pieEye(x - 11 * k, y, 9.5 * k, 13 * k, l) + pieEye(x + 11 * k, y, 9.5 * k, 13 * k, l), grin = (x, y, k = 1) => `<path d="M${x - 14 * k} ${y}q${14 * k} ${13 * k} ${28 * k} 0" fill="none"/>`, oh = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="8" fill="${W}"/>`;
const crown = (x, y, k = 1, c = M, r = 0) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${k})" d="M-26 12L-31-16-14-3 0-22 14-3 31-16 26 12q-26-7-52 0z" fill="${c}"/>`, tiara = (x, y, k = 1, c = M) => `<path transform="translate(${x} ${y}) scale(${k})" d="M-28 10q28-11 56 0l4-14-14 5L8-17 0-6-8-17-18 1-32-4z" fill="${c}"/>`;
const chip = (x, y, c, w = 34) => `<path d="M${x - w} ${y}v11a${w} 11 0 00${w * 2} 0V${y}" fill="${c}"/><ellipse cx="${x}" cy="${y}" rx="${w}" ry="11" fill="${c}"/><path d="M${x - w * .5} ${y + 9}v11M${x + w * .5} ${y + 9}v11" stroke="${C}" stroke-width="6"/>`, whoosh = (d, c = C) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="5"/>`;
const pic = (bg, ray, b) => `<rect width="200" height="140" fill="${bg}"/><path d="${Array.from({ length: 12 }, (_, i) => { const q = i * Math.PI / 6 + .13, u = q + Math.PI / 12, f = (a, m) => (m + 170 * a).toFixed(0); return `M100 74L${f(Math.cos(q), 100)} ${f(Math.sin(q), 74)} ${f(Math.cos(u), 100)} ${f(Math.sin(u), 74)}z`; }).join('')}" fill="${ray}"/><g stroke="${K}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${b}</g>`;
const gold = [M, '#edc26a'], red = [R, '#b13827'], teal = [T, '#338079'], wine = [W, '#6e302d'], pink = [P, '#eba6a2'], sage = ['#8fb39a', '#a3c3ab'], orange = [O, '#e6924f'];
const art = {
  S11: pic(...gold, `<path d="M94 38C60 22 46 52 54 82c5 22 22 34 38 24z" fill="${R}"/><path d="M92 42c-20 10-20 50-2 60z" fill="${C}"/><path d="M112 34c32-16 48 12 42 42-5 22-24 36-42 26z" fill="${R}"/><path d="M112 40c20 10 20 48 0 58z" fill="${C}"/><path d="M100 34q-2-14 4-22" fill="none"/><path d="M104 20q10-16 30-10-8 16-30 10z" fill="${F}"/>${card(104, 74, 14, 'S', '', 46)}${whoosh('M70 116l-10 14M92 122l-6 12M114 124l-2 12', W)}`),
  S12: pic(...wine, `<path d="M100 8c10 20 36 26 40 58 4 34-18 58-40 58s-46-22-40-56c3-18 12-20 14-36 10 4 12 10 14 18 8-10 14-22 12-42z" fill="${O}"/><path d="M100 40c6 14 24 20 24 44s-12 32-24 32-26-10-24-32c1-12 8-14 10-24 6 3 8 6 8 10 4-8 8-16 6-30z" fill="${M}"/>${card(100, 98, 0, '', '', 58)}${eyes(100, 88)}${grin(100, 110, .8)}`),
  S13: pic(...teal, card(78, 82, -13, 'S', 'K', 60) + card(124, 82, 13, 'H', 'K', 60) + crown(69, 30, .85, M, -13) + crown(134, 30, .85, R, 13)),
  S14: pic(...red, card(76, 100, -12, 'S', '2', 44) + card(126, 82, 8, 'S', 'A', 62) + `<path d="M62 62V34H48L70 10l22 24H78v28z" fill="${M}"/>`),
  H11: pic(...sage, pip('H', 100, 74, 1.18, R, 4) + eyes(100, 60, 1.1, 0) + oh(100, 92) + `<g transform="translate(130 38) rotate(38)"><rect x="-20" y="-8" width="40" height="16" rx="7" fill="${C}"/><path d="M-5-8V8M5-8V8" stroke-width="3"/></g>` + whoosh('M42 36l-12-10M38 60H22M158 60h16M156 88l14 8', W)),
  H12: pic(...gold, `<path d="M100 14l50 16c2 48-10 80-50 100C60 110 48 78 50 30z" fill="${T}"/><path d="M100 28l37 12c1 36-8 58-37 74-29-16-38-38-37-74z" fill="${C}"/>` + pip('H', 100, 72, .62, R, 4) + tiara(100, 18, .9, R) + eyes(100, 66, .62)),
  H13: pic(...wine, `<path d="M54 84C30 92 26 66 42 52M146 84c24 8 28-18 12-32" fill="none" stroke-width="11"/>${pip('H', 100, 84, 1.12, R, 4)}${eyes(100, 74, 1.05)}${grin(100, 98)}${crown(100, 28, 1.05)}${glove(44, 50, 18, .8, 'fist', -1)}${glove(156, 50, -18, .8, 'fist')}`),
  H14: pic(...teal, pip('H', 100, 56, 1.02, R, 4) + eyes(100, 46, .95, 0) + `<path d="M84 70q16-10 32 0" fill="none"/>` + `<path d="M74 88q-14 22 0 22t0-22z" fill="${R}"/>` + chip(114, 110, R, 30) + chip(110, 98, M, 30)),
  C11: pic(...orange, card(52, 44, -24, 'C', '', 38) + card(150, 36, 20, 'D', '', 38) + `<path d="M74 24h34l4 44c8 14 40 12 50 26 4 8 2 16 0 18H72c-6-26 2-52 2-88z" fill="${K}"/><path d="M72 112h92v10H72z" fill="${N}"/><path d="M108 66l18-6M112 78l18-8" stroke="${I}"/><path d="M72 24h38v14H72z" fill="${I}"/>` + whoosh('M56 84q-16 6-20 20M58 104q-10 4-12 14', W)),
  C12: pic(...pink, `<rect x="92" y="12" width="16" height="16" fill="${M}"/><path d="M144 34l12 12" stroke-width="11"/><circle cx="100" cy="80" r="50" fill="${M}"/><circle cx="100" cy="80" r="38" fill="${I}"/><path d="M100 80V42A38 38 0 01137 72z" fill="${F}"/>${eyes(100, 78, .95)}${grin(100, 98, .8)}${tiara(100, 26, .8, R)}`),
  C13: pic(...sage, card(68, 48, -20, 'H', '', 42) + card(100, 40, 0, 'C', '', 42) + card(132, 48, 20, 'S', '', 42) + `<path d="M48 66h104l8 62H40z" fill="${N}"/><path d="M46 66h108l-6 26q-48 18-96 0z" fill="${O}"/><rect x="88" y="86" width="24" height="22" rx="5" fill="${M}"/>`),
  C14: pic(...red, [-3, -2, -1, 0, 1, 2, 3].map(i => `<g transform="translate(100 150) rotate(${i * 13})">${card(0, -92, 0, 'SHCDSHC'[i + 3], '', 38)}</g>`).join('') + glove(100, 118, 0, 1.15, 'fist')),
  D11: pic(...wine, whoosh('M24 60L60 112 84 24 96 52', M).replace('stroke-width="5"', 'stroke-width="6" stroke-dasharray="4 11"') + `<path d="M46 122h28M70 14h28" stroke="${C}" stroke-width="7"/>` + pip('D', 116, 78, 1.1, O, 4) + eyes(116, 74, .85)),
  D12: pic(...teal, chip(100, 112, R, 42) + chip(98, 94, M, 42) + chip(102, 76, R, 42) + chip(100, 58, C, 42).replaceAll(`stroke="${C}"`, `stroke="${R}"`) + `<path d="M60 76q40 14 84 0v40q-44 14-84 0z" fill="${M}"/>` + tiara(100, 34, 1.15) + eyes(100, 92, 1.05) + grin(100, 109, .8)),
  D13: pic(...gold, card(88, 66, -8, 'D', '', 74, C) + `<path d="M124 94l26 30" stroke-width="16"/><path d="M124 94l26 30" stroke="${R}" stroke-width="8"/><circle cx="104" cy="70" r="36" fill="${I}"/><circle cx="104" cy="70" r="36" fill="none" stroke="${T}" stroke-width="4"/>` + pieEye(104, 70, 18, 23, .4) + crown(80, 18, .7, R, -8)),
  D14: pic(...pink, card(100, 84, 0, 'D', '2', 76) + `<path d="M62 40C48 6 74 2 84 24 90-2 112-2 116 24 128 2 152 8 138 40q-38-13-76 0z" fill="${T}"/><circle cx="60" cy="14" r="7" fill="${M}"/><circle cx="100" cy="8" r="7" fill="${M}"/><circle cx="141" cy="14" r="7" fill="${M}"/>`),
};
export const deck = {
  S10: ['Good form', 'Straights and flushes hit 50% harder'],
  S11: ['Clean cut', 'Thrown cards cut through two more people'],
  S12: ['Slow burn', 'Every card thrown makes the next hand 5% stronger, up to 50%'],
  S13: ['Two of a kind', 'Pairs and two pairs hit 60% harder'],
  S14: ['One better', 'Every hand you play counts as the next hand up'],
  H10: ['Warm hands', 'Playing a hand with a heart in it heals 3'],
  H11: ['Flinch', 'Getting hurt gives you three draws back'],
  H12: ['Good cover', 'Playing three of a kind or better blocks the next hit'],
  H13: ['Big heart', '+30 max health. Hit 3% harder for every 10 above 100'],
  H14: ['Blood money', 'Each hand you play costs 5 health but hits twice as hard'],
  C10: ['Itchy fingers', 'Throw 25% faster while you hold a pair or better'],
  C11: ['Shuffle step', 'Dashing swaps your loose cards without using a draw'],
  C12: ['Snap call', 'Hands played after two draws or fewer hit 50% harder'],
  C13: ['Carry over', 'Draws you did not use join your next hand, up to 6'],
  C14: ['Big hand', 'Hold two more cards and play the best five'],
  D10: ['Side bet', 'Pairs and better drop chips. Better hands drop more'],
  D11: ['Trick shot', 'Thrown diamonds bounce to two more people'],
  D12: ['Winner takes all', 'Anyone finished off by a played hand pays double'],
  D13: ['Marked cards', 'Your first draw always makes your hand better'],
  D14: ['Deuces wild', 'Every two in your hand is a wild card'],
  num: {
    S: { name: 'Keen edge',  desc: r => `+${4 + r * 2}% damage. Thrown spades hit ${r * 5}% harder`,           fx: (s, r) => { s.dmg += (4 + r * 2) / 100; s.spade = (s.spade || 0) + r * .05; } },
    H: { name: 'Soft heart', desc: r => `+${r * 4} max health. Thrown hearts heal ${r * 10}% more`,            fx: (s, r) => { s.maxHp += r * 4; s.heart = (s.heart || 0) + r * .1; } },
    C: { name: 'Quick wrist', desc: r => `Throw ${3 + r * 2}% faster. Thrown clubs splash ${r * 5}% wider`,    fx: (s, r) => { s.rate += (3 + r * 2) / 100; s.club = (s.club || 0) + r * .05; } },
    D: { name: 'Small stakes', desc: r => `+${10 + r * 5}% chips. Thrown diamonds pay ${r * 10}% more`,        fx: (s, r) => { s.chips += (10 + r * 5) / 100; s.dia = (s.dia || 0) + r * .1; } },
  },
  art,
};
