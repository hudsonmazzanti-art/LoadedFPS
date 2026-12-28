// Playing cards as inline SVG. Court cards are drawn cut-paper lounge characters, mirrored like real courts.
import { rankLabel, SUITS as RAW, DECK } from '../cards.js';
import { heroPic } from './heroart.js';
import { HEROES } from '../heroes/index.js';
import { pieEye, glove, chipArt } from './mascot.js';
// printed suit inks, a little faded
const SUITS = Object.fromEntries(Object.entries(RAW).map(([k, v]) => [k, { ...v, color: { S: '#211510', H: '#bd3a2a', C: '#2c6650', D: '#c8671f' }[k] }]));
const PIP = {
  H: '<path d="M0 42C-12 27-46 6-46-18-46-36-33-45-21-45-10-45-3-38 0-29 3-38 10-45 21-45 33-45 46-36 46-18 46 6 12 27 0 42z"/>',
  S: '<path d="M0-47C12-30 45-10 45 13 45 28 33 36 22 36 14 36 7 32 4 26 5 36 9 42 17 47H-17C-9 42-5 36-4 26-7 32-14 36-22 36-33 36-45 28-45 13-45-10-12-30 0-47z"/>',
  D: '<path d="M0-48C8-30 23-13 38 0 23 13 8 30 0 48-8 30-23 13-38 0-23-13-8-30 0-48z"/>',
  C: '<path d="M0-46a21 21 0 0117 33 21 21 0 11-13 37C5 36 9 42 17 47H-17C-9 42-5 36-4 24a21 21 0 11-13-37A21 21 0 010-46z"/>',
};
export const pip = (s, x, y, k, fill, rot = 0) => `<g transform="translate(${x} ${y}) ${rot ? `rotate(${rot})` : ''} scale(${k})" fill="${fill}">${PIP[s]}</g>`;
export const suitIcon = s => `<svg class="ic" viewBox="-50 -50 100 100" aria-hidden="true" fill="${SUITS[s].color}">${PIP[s]}</svg>`;

const K = '#211510', W = '#5b2423', R = '#c4412f', O = '#d97b3c', M = '#e2ad45', C = '#f3e3bf', T = '#3d948c', P = '#e08a8c', F = '#3c6b4f', N = '#7b4a2a', B = '#4f7f93';
// The court are the suits themselves: a pip for a head, pie-cut eyes, white gloves. head colour per suit.
const HEAD = { S: B, H: R, C: F, D: O }, EY = { S: 86, H: 70, C: 86, D: 78 };
const WHO = {
  S11: { bg: M, ray: '#edc26a', coat: W, lapel: R, hat: 'cap', hc: K, prop: 'razor', mouth: 'smirk' },
  S12: { bg: R, ray: '#b13827', coat: K, lapel: W, hat: 'tiara', hc: M, prop: 'web', mouth: 'kiss' },
  S13: { bg: T, ray: '#338079', coat: K, lapel: M, hat: 'crown', hc: M, prop: 'axe', mouth: 'tash', brow: 1 },
  H11: { bg: P, ray: '#eba6a2', coat: T, lapel: C, hat: 'cap', hc: W, prop: 'rose', mouth: 'sad', tear: 1 },
  H12: { bg: M, ray: '#edc26a', coat: T, lapel: C, hat: 'crown', hc: C, prop: 'rose', mouth: 'kiss' },
  H13: { bg: W, ray: '#6e302d', coat: M, lapel: C, hat: 'crown', hc: M, prop: 'dagger', mouth: 'tash', brow: 1 },
  C11: { bg: O, ray: '#e6924f', coat: C, lapel: R, hat: 'cap', hc: R, prop: 'dice', mouth: 'grin' },
  C12: { bg: '#8fb39a', ray: '#a3c3ab', coat: M, lapel: R, hat: 'tiara', hc: M, prop: 'fan', mouth: 'kiss' },
  C13: { bg: M, ray: '#edc26a', coat: R, lapel: C, hat: 'crown', hc: R, prop: 'club', mouth: 'tash' },
  D11: { bg: T, ray: '#338079', coat: N, lapel: C, hat: 'visor', hc: F, prop: 'coins', mouth: 'smirk' },
  D12: { bg: W, ray: '#6e302d', coat: P, lapel: C, hat: 'tiara', hc: C, prop: 'fan', mouth: 'kiss' },
  D13: { bg: R, ray: '#b13827', coat: F, lapel: M, hat: 'crown', hc: M, prop: 'coins', mouth: 'tash' },
};
const HAT = {
  crown: c => `<path d="M68 50L60 15l19 15 21-20 21 20 19-15-8 35q-32-9-64 0z" fill="${c}"/><g fill="${c === M ? R : M}" stroke-width="2.6"><circle cx="60" cy="15" r="5"/><circle cx="100" cy="11" r="5.5"/><circle cx="140" cy="15" r="5"/></g>`,
  tiara: c => `<path d="M72 48q28-11 56 0l5-17-14 7-8-20-11 14-11-14-8 20-14-7z" fill="${c}"/><circle cx="100" cy="37" r="4.5" fill="${R}" stroke-width="2.4"/>`,
  cap: c => `<path d="M60 50c-4-22 16-34 42-32 24 0 40 12 38 32q-40-12-80 0z" fill="${c}"/><path d="M128 26q8-18 26-16-4 18-22 24z" fill="${C}"/><path d="M60 50q40-13 80 0l-2 7q-38-10-76 0z" fill="${M}"/>`,
  visor: c => `<path d="M66 44q34-14 68 0l18 18q-52-15-104 0z" fill="${c}"/><path d="M66 42q34-13 68 0v7q-34-12-68 0z" fill="${K}"/>`,
};
const MOUTH = {
  smirk: y => `<path d="M88 ${y}q13 7 25-4" fill="none" stroke="${K}" stroke-width="3.4" stroke-linecap="round"/>`, sad: y => `<path d="M90 ${y + 4}q10-10 20 0" fill="none" stroke="${K}" stroke-width="3.4" stroke-linecap="round"/>`,
  grin: y => `<path d="M85 ${y - 2}q15 5 30 0-3 14-15 14t-15-14z" fill="${W}" stroke="${K}" stroke-width="3"/><path d="M91 ${y + 9}q9-6 18 0-4 3-9 3t-9-3z" fill="${P}"/>`,
  kiss: y => `<path d="M93 ${y}q4-5 7-1 3-4 7 1-3 7-7 7t-7-7z" fill="${W}" stroke="${K}" stroke-width="2"/>`,
  tash: y => `<path d="M100 ${y - 4}c-8-6-20-2-24 7 8 4 18 3 24-3 6 6 16 7 24 3-4-9-16-13-24-7z" fill="${C}" stroke="${K}" stroke-width="3"/><path d="M95 ${y + 7}q5 3 10 0" fill="none" stroke="${K}" stroke-width="3" stroke-linecap="round"/>`,
};
const PROP = {
  razor: `<g transform="translate(158 96) rotate(18)"><rect x="-5" y="6" width="10" height="34" rx="4" fill="${R}"/><path d="M-8-38h14l2 44H-8z" fill="${C}"/></g>`,
  axe: `<rect x="154" y="28" width="9" height="104" rx="3" fill="${N}"/><path d="M156 34c-14 0-24-6-28-12v44c6-8 16-11 28-11z" fill="${C}"/>`,
  dagger: `<g transform="translate(158 74) rotate(-14)"><path d="M-6 0L0-52 6 0z" fill="${C}"/><rect x="-16" y="-2" width="32" height="8" rx="4" fill="${M}"/><rect x="-4" y="6" width="8" height="26" rx="4" fill="${T}"/></g>`,
  rose: `<path d="M159 76q-5 28-2 60" stroke="${F}" stroke-width="6" fill="none"/><circle cx="160" cy="62" r="18" fill="${R}"/><path d="M149 58q11-14 23 0-4 14-14 11-7-3-3-9 6-4 9 1" fill="none" stroke-width="3"/>`,
  dice: `<g transform="translate(158 74) rotate(14)"><rect x="-17" y="-17" width="34" height="34" rx="8" fill="${C}"/><g fill="${R}" stroke="none"><circle cx="-8" cy="-8" r="4"/><circle cx="8" cy="8" r="4"/><circle r="4"/><circle cx="8" cy="-8" r="4"/><circle cx="-8" cy="8" r="4"/></g></g>`,
  club: `<rect x="154" y="66" width="9" height="66" rx="3" fill="${N}"/>${pip('C', 158, 56, .5, T)}`,
  coins: `<g fill="${M}"><circle cx="160" cy="66" r="19"/><circle cx="160" cy="66" r="12" stroke-width="2.4"/></g>${pip('D', 160, 66, .16, R)}`,
  fan: `<g transform="translate(158 104)">${[-56, -28, 0, 28, 56].map((a, i) => `<path d="M0 0L-12-50q12-9 24 0z" fill="${i % 2 ? C : R}" transform="rotate(${a})"/>`).join('')}</g>`,
  web: `<g stroke="${C}" stroke-width="2.4" fill="none"><path d="M200 60l-52 42M200 88l-46 30M200 34l-70 0M148 34q4 34 46 68M168 34q2 22 26 42M156 0l36 66"/></g>`,
};
let uid = 0;
function bust(id) {
  const w = WHO[id], s = id[0], q = id.slice(1) === '12', y = EY[s], m = y + (s === 'H' ? 22 : s === 'D' ? 20 : 19), ex = s === 'D' ? 10.5 : 12;
  const rays = Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6 + .13, b = a + Math.PI / 12; return `M100 74L${(100 + 170 * Math.cos(a)).toFixed(0)} ${(74 + 170 * Math.sin(a)).toFixed(0)} ${(100 + 170 * Math.cos(b)).toFixed(0)} ${(74 + 170 * Math.sin(b)).toFixed(0)}z`; }).join('');
  const lash = q ? `<path d="M${88 - ex} ${y - 9}l-8-5M${86 - ex} ${y - 3}l-9-1M${112 + ex} ${y - 9}l8-5M${114 + ex} ${y - 3}l9-1" stroke="${K}" stroke-width="3" stroke-linecap="round"/>` : '';
  return `<rect width="200" height="140" fill="${w.bg}"/><path d="${rays}" fill="${w.ray}"/><g stroke="${K}" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round">
  <path d="M24 146c2-24 24-32 46-34h60c22 2 44 10 46 34z" fill="${w.coat}"/>${PROP[w.prop]}
  <path d="M64 112q-4 12 6 14 4 10 15 5 7 9 15 1 8 8 15-1 11 5 15-5 10-2 6-14z" fill="${w.lapel}"/><path d="M94 134h12l-3 10h-6z" fill="${R}"/>
  <g transform="translate(103 80)" fill="${K}" stroke-width="6"><g transform="scale(${s === 'D' ? 1.06 : .95} .92)">${PIP[s]}</g></g><g transform="translate(100 76) scale(${s === 'D' ? 1.06 : .95} .92)" fill="${HEAD[s]}">${PIP[s]}</g></g>
  <path d="M${s === 'D' ? 72 : 66} ${y - 6}q2-10 9-14" stroke="${C}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>
  ${lash}${pieEye(88, y, ex * .84, 14, .3)}${pieEye(112, y, ex * .84, 14, .3)}${w.brow ? `<path d="M76 ${y - 19}l17 5M124 ${y - 19}l-17 5" stroke="${K}" stroke-width="5" stroke-linecap="round"/>` : ''}${w.tear ? `<path d="M124 ${y + 6}q8 12 0 15t0-15z" fill="${T}" stroke="${K}" stroke-width="2"/>` : ''}
  <ellipse cx="100" cy="${m - 7}" rx="5" ry="3.8" fill="${K}"/>${MOUTH[w.mouth](m + 2)}
  <g stroke="${K}" stroke-width="3.6" stroke-linejoin="round">${HAT[w.hat](w.hc)}</g>${glove(159, 122, w.prop === 'web' ? 10 : -6, .74, w.prop === 'web' ? 'open' : 'fist')}${glove(43, 126, 14, .74, q ? 'open' : 'thumb', -1)}`;
}
const ACE = { S: 148, H: 130, C: 150, D: 136 };
const LAY = {
  2: [[1, 0], [1, 1]], 3: [[1, 0], [1, .5], [1, 1]], 4: [[0, 0], [2, 0], [0, 1], [2, 1]], 5: [[0, 0], [2, 0], [1, .5], [0, 1], [2, 1]],
  6: [[0, 0], [2, 0], [0, .5], [2, .5], [0, 1], [2, 1]], 7: [[0, 0], [2, 0], [1, .25], [0, .5], [2, .5], [0, 1], [2, 1]],
  8: [[0, 0], [2, 0], [1, .25], [0, .5], [2, .5], [1, .75], [0, 1], [2, 1]], 9: [[0, 0], [2, 0], [0, .333], [2, .333], [1, .5], [0, .667], [2, .667], [0, 1], [2, 1]],
  10: [[0, 0], [2, 0], [1, .167], [0, .333], [2, .333], [0, .667], [2, .667], [1, .833], [0, 1], [2, 1]],
};
const idx = (c, col) => `<text x="25" y="42" text-anchor="middle" font-family="'Spicy Rice',Georgia,serif" font-size="${c.rank === 10 ? 40 : 46}" ${c.rank === 10 ? 'letter-spacing="-2"' : ''} fill="${col}">${rankLabel(c.rank)}</text>${pip(c.suit, 25, 62, .26, col)}`;
// Full card art, 200 x 280.
export function cardSVG(c) {
  const col = SUITS[c.suit].color, u = 'k' + (++uid); let body;
  if ((c.rank > 10 && c.rank < 14) || DECK.art[c.id]) {
    const b = DECK.art[c.id] || bust(c.id);
    body = `<clipPath id="${u}"><path d="M54 10H180q10 0 10 10V188q0 0-8 0H166q-14 0-14 14V262q0 8-8 8H20q-10 0-10-10V92q0 0 8 0H34q14 0 14-14V18q0-8 6-8z"/></clipPath><g clip-path="url(#${u})"><clipPath id="${u}h"><rect width="200" height="140"/></clipPath><g clip-path="url(#${u}h)">${b}</g><g transform="rotate(180 100 140)"><g clip-path="url(#${u}h)">${b}</g></g><path d="M0 132h200v16H0z" fill="${K}"/><path d="M0 135.500h200v3H0z" fill="${M}"/><path d="M0 141.500h200v3H0z" fill="${R}"/></g>`;
  } else if (c.rank === 14) {
    const rays = Array.from({ length: 20 }, (_, i) => `<path d="M100 140L${93} 30h14z" transform="rotate(${i * 18} 100 140)"/>`).join('');
    body = `<g fill="${M}">${rays}</g><circle cx="100" cy="140" r="70" fill="#fbf0d6"/><circle cx="100" cy="140" r="70" fill="none" stroke="${col}" stroke-width="5"/>${pip(c.suit, 100, 140, 1.12, col)}${pieEye(86, ACE[c.suit], 10, 15, .2)}${pieEye(114, ACE[c.suit], 10, 15, .2)}<path d="M88 ${ACE[c.suit] + 21}q12 9 24 0" fill="none" stroke="${C}" stroke-width="4" stroke-linecap="round"/>`;
  } else body = LAY[c.rank].map(([x, y]) => pip(c.suit, 66 + x * 34, 52 + y * 176, c.rank < 4 ? .62 : .44, col, y > .5 ? 180 : 0)).join('');
  return `<svg class="cardart" viewBox="0 0 200 280" aria-hidden="true">${body}${idx(c, col)}<g transform="rotate(180 100 140)">${idx(c, col)}</g></svg>`;
}
// Small card, 100 x 140, legible at 44px wide.
export function miniSVG(c) {
  const col = SUITS[c.suit].color, u = 'm' + (++uid), court = (c.rank > 10 && c.rank < 14) || DECK.art[c.id];
  const big = court ? `<clipPath id="${u}"><path d="M8 140V96q0-36 44-36t44 36v44z"/></clipPath><g clip-path="url(#${u})"><g transform="translate(-26 56) scale(.78)">${DECK.art[c.id] || bust(c.id)}</g></g>` : pip(c.suit, 58, 98, .72, col);
  return `<svg class="cardart" viewBox="0 0 100 140" aria-hidden="true">${big}<text x="${c.rank === 10 ? 32 : 28}" y="48" text-anchor="middle" font-family="'Spicy Rice',Georgia,serif" font-size="${c.rank === 10 ? 56 : 62}" ${c.rank === 10 ? 'letter-spacing="-3"' : ''} fill="${col}">${rankLabel(c.rank)}</text>${pip(c.suit, 81, 30, .28, col)}</svg>`;
}
export const cardLabel = c => `${({ 11: 'Jack', 12: 'Queen', 13: 'King', 14: 'Ace' })[c.rank] || c.rank} of ${SUITS[c.suit].name.toLowerCase()}, ${c.name}`;
const BACK0 = `<svg class="cardart back" viewBox="0 0 200 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="200" height="280" fill="${W}"/><g transform="translate(100 140)">${Array.from({ length: 24 }, (_, i) => `<path d="M0 0L-12-190h24z" fill="${i % 2 ? R : O}" transform="rotate(${i * 15})"/>`).join('')}<circle r="80" fill="${M}" stroke="${K}" stroke-width="6"/><g transform="translate(0 6) scale(.86)">${chipArt('cheer', { legs: false })}</g></g></svg>`;

// each hero's deck has their face on the back
export const back = () => DECK.id === 'lucky' ? BACK0 : `<svg class="cardart back" viewBox="0 0 200 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="200" height="280" fill="${K}"/><g transform="translate(100 140)">${Array.from({ length: 24 }, (_, i) => `<path d="M0 0L-12-190h24z" fill="${HEROES[DECK.id].color}" opacity="${i % 2 ? 1 : .62}" transform="rotate(${i * 15})"/>`).join('')}<circle r="82" fill="${C}" stroke="${K}" stroke-width="6"/></g><svg x="38" y="70" width="124" height="138">${heroPic(DECK.id)}</svg></svg>`;
