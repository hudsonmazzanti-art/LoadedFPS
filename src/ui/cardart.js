// Playing cards as inline SVG. Court cards are drawn cut-paper lounge characters, mirrored like real courts.
import { rankLabel, SUITS } from '../cards.js';
const PIP = {
  H: '<path d="M0 42C-12 27-46 6-46-18-46-36-33-45-21-45-10-45-3-38 0-29 3-38 10-45 21-45 33-45 46-36 46-18 46 6 12 27 0 42z"/>',
  S: '<path d="M0-47C12-30 45-10 45 13 45 28 33 36 22 36 14 36 7 32 4 26 5 36 9 42 17 47H-17C-9 42-5 36-4 26-7 32-14 36-22 36-33 36-45 28-45 13-45-10-12-30 0-47z"/>',
  D: '<path d="M0-48C8-30 23-13 38 0 23 13 8 30 0 48-8 30-23 13-38 0-23-13-8-30 0-48z"/>',
  C: '<path d="M0-46a21 21 0 0117 33 21 21 0 11-13 37C5 36 9 42 17 47H-17C-9 42-5 36-4 24a21 21 0 11-13-37A21 21 0 010-46z"/>',
};
export const pip = (s, x, y, k, fill, rot = 0) => `<g transform="translate(${x} ${y}) ${rot ? `rotate(${rot})` : ''} scale(${k})" fill="${fill}">${PIP[s]}</g>`;
export const suitIcon = s => `<svg class="ic" viewBox="-50 -50 100 100" aria-hidden="true" fill="${SUITS[s].color}">${PIP[s]}</svg>`;

const K = '#1d0f0c', W = '#5a1420', R = '#d8321f', O = '#f2762e', M = '#f3b63a', C = '#fff0d2', T = '#0fa3a0', P = '#ff7fa5', F = '#0c6b52', B = '#c98a2b', N = '#7a3b1c';
const LIGHT = ['#f6c79b', '#e0a273'], TAN = ['#d99560', '#b8733f'], DARK = ['#8a4b2a', '#69331b'], DEEP = ['#5f3120', '#432015'];
// bg, ray, skin, hair, style, coat, lapel, shirt, hat, eyes, face, extra
const WHO = {
  S11: { bg: M, ray: O, skin: LIGHT, hair: K, style: 'slick', coat: K, lapel: W, shirt: C, hat: 'fedora', hc: W, eyes: 'lids', face: 'thin', prop: 'razor' },
  S12: { bg: R, ray: '#b92617', skin: LIGHT, hair: K, style: 'hive', streak: R, coat: K, lapel: W, shirt: 'skin', eyes: 'cat', lips: R, ear: M, prop: 'web' },
  S13: { bg: T, ray: '#0a7f80', skin: DEEP, hair: '#e9dcc0', style: 'bald', coat: K, lapel: M, shirt: R, hat: 'crown', hc: M, eyes: 'shades', face: 'beard', prop: 'axe' },
  H11: { bg: P, ray: '#ff9fbc', skin: LIGHT, hair: '#e09a3a', style: 'shag', coat: R, lapel: W, shirt: C, hat: 'band', hc: T, eyes: 'open', tear: true, prop: 'rose' },
  H12: { bg: M, ray: '#ffd070', skin: TAN, hair: '#a92a17', style: 'long', coat: T, lapel: '#0a5f66', shirt: 'skin', hat: 'crown', hc: C, eyes: 'open', shadow: T, lips: W, prop: 'rose' },
  H13: { bg: W, ray: '#721c2a', skin: LIGHT, hair: O, style: 'shag', coat: R, lapel: M, shirt: C, hat: 'crown', hc: M, eyes: 'lids', face: 'beard', prop: 'dagger' },
  C11: { bg: O, ray: '#ff9048', skin: DARK, hair: K, style: 'fro', coat: F, lapel: M, shirt: C, hat: 'band', hc: C, eyes: 'open', face: 'burns', prop: 'dice' },
  C12: { bg: F, ray: '#118468', skin: DARK, hair: '#3a170e', style: 'flip', coat: M, lapel: O, shirt: 'skin', eyes: 'open', shadow: P, lips: R, hat: 'tiara', hc: M, ear: C, prop: 'fan' },
  C13: { bg: M, ray: '#ffd070', skin: DEEP, hair: K, style: 'fro', coat: F, lapel: C, shirt: O, hat: 'crown', hc: R, eyes: 'open', face: 'beard', medal: true, prop: 'club' },
  D11: { bg: T, ray: '#14b5b1', skin: TAN, hair: '#3a170e', style: 'slick', coat: N, lapel: O, shirt: M, hat: 'visor', hc: F, eyes: 'round', face: 'burns', prop: 'coins' },
  D12: { bg: W, ray: '#721c2a', skin: LIGHT, hair: '#ffd98a', style: 'hive', streak: M, coat: O, lapel: P, shirt: 'skin', hat: 'tiara', hc: C, eyes: 'open', shadow: T, lips: R, pearls: true, ear: C, prop: 'fan' },
  D13: { bg: R, ray: '#ec4a33', skin: TAN, hair: '#f4e6cb', style: 'pomp', coat: M, lapel: C, shirt: W, hat: 'crown', hc: M, eyes: 'aviator', face: 'stache', medal: true, prop: 'coins' },
};
const hairBack = {
  slick: '', bald: '', pomp: '',
  hive: c => `<path d="M68 112C58 92 62 72 68 58 62 30 78 14 100 14s38 16 32 44c6 14 10 34 0 54z" fill="${c}"/>`,
  long: c => `<path d="M58 136C44 118 66 100 62 78 58 46 74 30 100 30s42 16 38 48c-4 22 18 40 4 58z" fill="${c}"/>`,
  shag: c => `<path d="M66 108c-8-6-2-12-8-18 6-6-1-12 4-18C58 44 76 32 100 32s42 12 38 40c5 6-2 12 4 18-6 6 0 12-8 18z" fill="${c}"/>`,
  fro: c => `<path d="M100 12c14-2 24 5 29 11 12 4 18 16 16 28 5 12 1 24-8 30-3 8-12 12-20 10H83c-8 2-17-2-20-10-9-6-13-18-8-30-2-12 4-24 16-28 5-6 15-13 29-11z" fill="${c}"/>`,
  flip: c => `<path d="M72 104c-8 6-20 4-26-6 12 0 16-8 16-24C62 44 76 30 100 30s38 14 38 44c0 16 4 24 16 24-6 10-18 12-26 6z" fill="${c}"/>`,
};
const hairFront = {
  slick: c => `<path d="M75 68c-3-22 6-32 26-32s27 12 24 32c-4-10-6-14-12-18-10 5-24 4-32 2-3 5-5 9-6 16z" fill="${c}"/>`,
  bald: () => '', fro: c => `<path d="M76 62c2-10 8-14 24-14s22 4 24 14l4-22-28-10-28 10z" fill="${c}"/>`,
  pomp: c => `<path d="M74 70c-8-20-2-34 14-36 10-8 34-6 38 8 5 8 2 20-1 28-2-10-5-14-10-18-12 4-24 2-32 0-5 4-8 10-9 18z" fill="${c}"/>`,
  hive: c => `<path d="M75 68c-2-18 6-30 25-30s27 12 25 30c-6-6-8-12-9-18-10 8-22 8-32 0-1 6-3 12-9 18z" fill="${c}"/>`,
  long: c => `<path d="M74 78c-4-28 6-40 26-40s30 12 26 40c-6-8-10-18-12-28-4 0-8 4-14 0-6 4-10 0-14 0-2 10-6 20-12 28z" fill="${c}"/>`,
  shag: c => `<path d="M74 76c-5-26 6-40 26-40s31 14 26 40c-5-6-7-14-8-20-6 4-8 0-12-4-4 6-10 8-16 3-3 6-8 8-9 4-2 6-4 12-7 17z" fill="${c}"/>`,
  flip: c => `<path d="M74 74c-3-26 7-38 26-38s29 12 26 38c-4-8-7-14-14-20-12 8-26 8-34 6-2 4-3 8-4 14z" fill="${c}"/>`,
};
const HAT = {
  crown: c => `<path d="M70 48L64 16l17 13 19-17 19 17 17-13-6 32q-30-9-60 0z" fill="${c}"/><path d="M70 48q30-9 60 0l-1.5 7q-28.5-8-57 0z" fill="${K}"/><g fill="${c === M ? R : M}"><circle cx="64" cy="16" r="4.5"/><circle cx="100" cy="13" r="5"/><circle cx="136" cy="16" r="4.5"/></g>`,
  fedora: c => `<path d="M75 46c-1-18 5-28 13-29 5 0 7 3 12 3s7-3 12-3c8 1 14 11 13 29z" fill="${c}"/><path d="M75 40h50v7H75z" fill="${R}"/><path d="M52 52c14-10 82-10 96 0-10 3-20 1-48 1s-38 2-48-1z" fill="${K}"/>`,
  band: c => `<path d="M74 54q26-8 52 0v8q-26-8-52 0z" fill="${c}"/><circle cx="100" cy="54" r="4.5" fill="${R}"/>`,
  tiara: c => `<path d="M78 45q22-9 44 0l3-11-9 5-6-12-10 9-10-9-6 12-9-5z" fill="${c}"/><circle cx="100" cy="36" r="3.5" fill="${R}"/>`,
  visor: c => `<path d="M72 50q28-12 56 0l14 13q-42-12-84 0z" fill="${c}"/><path d="M73 47q27-10 54 0v5q-27-10-54 0z" fill="${K}"/>`,
};
const EYES = {
  open: (w, s) => `${w.shadow ? `<path d="M80 73q9-11 18 0zM102 73q9-11 18 0z" fill="${w.shadow}"/>` : ''}<path d="M81 75q8-8 16 0-8 6-16 0zM103 75q8-8 16 0-8 6-16 0z" fill="${C}"/><circle cx="89.5" cy="74.5" r="3.4" fill="${K}"/><circle cx="111.5" cy="74.5" r="3.4" fill="${K}"/><path d="M80 75q9-10 18 0M102 75q9-10 18 0" fill="none" stroke="${K}" stroke-width="2.4"/><path d="M79 66q9-6 18-1M103 65q9-5 18 1" stroke="${w.hair === K ? K : N}" stroke-width="3.4" fill="none"/>`,
  lids: w => `<path d="M81 74h16q-8 8-16 0zM103 74h16q-8 8-16 0z" fill="${C}"/><circle cx="90" cy="76" r="2.8" fill="${K}"/><circle cx="112" cy="76" r="2.8" fill="${K}"/><path d="M79 74h19M102 74h19" stroke="${K}" stroke-width="3.2"/><path d="M78 66l19 3M122 66l-19 3" stroke="${w.hair}" stroke-width="4.5"/>`,
  shades: () => `<path d="M74 67h52v5l-3 11q-10 5-18 0l-3-10h-4l-3 10q-8 5-18 0l-3-11z" fill="${K}"/><path d="M80 71l7 0-4 9zM106 71l7 0-4 9z" fill="${R}"/>`,
  aviator: () => `<path d="M76 68h22q1 18-11 18T76 68zM102 68h22q0 18-11 18t-11-18z" fill="${W}" stroke="${M}" stroke-width="3"/><path d="M82 72h7l-5 8zM108 72h7l-5 8z" fill="${O}"/>`,
  round: () => `<circle cx="88" cy="76" r="9.5" fill="${C}" stroke="${K}" stroke-width="3.4"/><circle cx="112" cy="76" r="9.5" fill="${C}" stroke="${K}" stroke-width="3.4"/><circle cx="90" cy="77" r="3.2" fill="${K}"/><circle cx="110" cy="77" r="3.2" fill="${K}"/>`,
  cat: () => `<path d="M98 78q-2 7-11 7-10 0-11-9l-8-11q16 1 28 5l8 0q12-4 28-5l-8 11q-1 9-11 9-9 0-11-7z" fill="${K}"/><path d="M80 74q7-2 13 1-1 6-6 6-6 0-7-7zM120 74q-7-2-13 1 1 6 6 6 6 0 7-7z" fill="${T}"/>`,
};
const FACE = {
  thin: () => `<path d="M88 95q6-5 12-1 6-4 12 1-6-1-12 1-6-2-12-1z" fill="${K}"/><path d="M95 101h11" stroke="${W}" stroke-width="2.6"/>`,
  stache: h => `<path d="M84 97q4-10 16-6 12-4 16 6-8 3-16-1-8 4-16 1z" fill="${h}"/><path d="M95 101q5 3 10 0" stroke="${W}" stroke-width="2.6" fill="none"/>`,
  beard: h => `<path d="M75 76l6 13q6-4 12-1 7-3 14 0 6-3 12 1l6-13q3 26-7 36-9 10-18 14-9-4-18-14-10-10-7-36z" fill="${h}"/><path d="M92 97q8 5 16 0-2 6-8 6t-8-6z" fill="${W}"/>`,
  burns: h => `<path d="M74 66h7l1 27-6-4zM126 66h-7l-1 27 6-4z" fill="${h}"/><path d="M90 95q10 8 20 0-3 7-10 7t-10-7z" fill="${C}" stroke="${W}" stroke-width="2"/>`,
};
const PROP = {
  razor: `<g transform="translate(160 96) rotate(18)"><rect x="-5" y="6" width="10" height="40" rx="4" fill="${R}"/><path d="M-6-34h12l2 40H-6z" fill="${C}"/><path d="M-6-34h5l0 40h-5z" fill="#d9c39a"/></g>`,
  axe: `<g transform="translate(160 80)"><rect x="-4" y="-46" width="8" height="110" rx="3" fill="${N}"/><path d="M-3-42c-14 0-24-6-28-12 0 20 0 28 0 40 6-6 16-9 28-9z" fill="${C}"/><path d="M4-40h9v14H4z" fill="${M}"/></g>`,
  dagger: `<g transform="translate(150 50) rotate(-58)"><path d="M-5-10L0-40 5-10z" fill="${C}" transform="translate(0 -2) scale(1 1.3)"/><rect x="-15" y="-13" width="30" height="7" rx="3" fill="${M}"/><rect x="-4" y="-7" width="8" height="26" rx="4" fill="${T}"/><circle cy="21" r="6" fill="${M}"/></g>`,
  rose: `<path d="M160 82q-6 30-2 60" stroke="${F}" stroke-width="5" fill="none"/><path d="M158 112q12-14 22-8-6 14-22 8z" fill="${F}"/><circle cx="161" cy="72" r="16" fill="${R}"/><path d="M151 68q10-12 20 0-4 12-12 10-6-2-2-8 5-3 7 1" fill="none" stroke="${W}" stroke-width="3.5"/>`,
  dice: `<g transform="translate(160 98) rotate(14)"><rect x="-15" y="-15" width="30" height="30" rx="7" fill="${C}"/><g fill="${R}"><circle cx="-7" cy="-7" r="3.5"/><circle cx="7" cy="7" r="3.5"/><circle r="3.5"/><circle cx="7" cy="-7" r="3.5"/><circle cx="-7" cy="7" r="3.5"/></g></g><g transform="translate(166 60) rotate(-20)"><rect x="-13" y="-13" width="26" height="26" rx="6" fill="${R}"/><circle r="4" fill="${C}"/></g>`,
  club: `<g transform="translate(162 86)"><rect x="-4" y="0" width="8" height="60" fill="${N}"/></g>${pip('C', 162, 74, .42, R)}`,
  coins: `<g stroke="${K}" stroke-width="2" fill="${M}"><ellipse cx="160" cy="126" rx="19" ry="7"/><ellipse cx="160" cy="116" rx="19" ry="7"/><ellipse cx="160" cy="106" rx="19" ry="7"/><ellipse cx="160" cy="96" rx="19" ry="7"/></g><circle cx="164" cy="68" r="14" fill="${M}" stroke="${K}" stroke-width="2"/>${pip('D', 164, 68, .17, R)}`,
  fan: `<g transform="translate(162 112)">${[-50, -25, 0, 25, 50].map((a, i) => `<path d="M0 0L-10-46q10-8 20 0z" fill="${i % 2 ? C : R}" transform="rotate(${a})"/>`).join('')}<circle r="6" fill="${M}"/></g>`,
  web: `<g stroke="${C}" stroke-width="2.2" fill="none"><path d="M188 60l-44 34M188 84l-38 26M188 40l-60 0M150 40q4 28 38 60M168 40q2 18 20 38M160 12l28 60"/></g><circle cx="158" cy="104" r="9" fill="${K}"/><path d="M158 90V74M148 100l-10-6M148 108l-10 4M168 100l10-6M168 108l10 4" stroke="${K}" stroke-width="3"/><path d="M155 101h6l-6 6h6z" fill="${R}"/>`,
};
let uid = 0;
function bust(id) {
  const w = WHO[id], [sk, sd] = w.skin, u = 'c' + (++uid), h = w.hair;
  const rays = Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6 + .13, b = a + Math.PI / 12; return `M100 74L${(100 + 170 * Math.cos(a)).toFixed(0)} ${(74 + 170 * Math.sin(a)).toFixed(0)} ${(100 + 170 * Math.cos(b)).toFixed(0)} ${(74 + 170 * Math.sin(b)).toFixed(0)}z`; }).join('');
  const skinTop = w.shirt === 'skin';
  return `<rect x="0" y="0" width="200" height="140" fill="${w.bg}"/><path d="${rays}" fill="${w.ray}"/>${PROP[w.prop] || ''}
  ${hairBack[w.style] ? hairBack[w.style](h) : ''}
  <path d="M28 142c4-22 22-24 44-30h56c22 6 40 8 44 30z" fill="${w.coat}"/>
  <path d="M84 98h32v18l-16 26-16-26z" fill="${sd}"/>
  ${skinTop ? `<path d="M74 114q26-8 52 0l-26 30z" fill="${sk}"/>` : `<path d="M80 114l20 28 20-28 8 0-14 30H86L72 114z" fill="${w.shirt}"/>`}
  <path d="M82 108L58 114l12 12-8 6 24 12h8zM118 108l24 6-12 12 8 6-24 12h-8z" fill="${w.lapel}"/>
  ${w.medal ? `<path d="M86 116l14 16 14-16" stroke="${M}" stroke-width="3" fill="none"/><circle cx="100" cy="132" r="7.5" fill="${M}" stroke="${K}" stroke-width="1.5"/>` : ''}
  ${w.pearls ? Array.from({ length: 7 }, (_, i) => `<circle cx="${82 + i * 6}" cy="${112 + 9 * Math.sin((i + .0) / 6 * Math.PI)}" r="3.8" fill="${C}"/>`).join('') : ''}
  <path d="M76 62Q76 38 100 38T124 62L123 84Q120 104 100 112 80 104 77 84z" fill="${sk}"/>
  <clipPath id="${u}"><path d="M76 62Q76 38 100 38T124 62L123 84Q120 104 100 112 80 104 77 84z"/></clipPath><path d="M101 36h26v78h-26l5-18-3-6 6-2-6-14z" fill="${sd}" clip-path="url(#${u})"/>
  ${w.style === 'fro' || skinTop ? '' : `<ellipse cx="75" cy="78" rx="4.5" ry="7" fill="${sk}"/><ellipse cx="125" cy="78" rx="4.5" ry="7" fill="${sd}"/>`}
  ${w.face ? FACE[w.face](h) : `<path d="M90 97q5-5 10-2 5-3 10 2-4 6-10 6t-10-6z" fill="${w.lips || W}"/>`}
  ${EYES[w.eyes](w)}${w.tear ? pip('H', 88, 88, .075, R) : ''}
  ${hairFront[w.style](h)}${w.streak ? `<path d="M100 14c16 0 24 8 26 20-10-8-18-8-28-6 2-6 2-10 2-14z" fill="${w.streak}"/>` : ''}
  ${w.hat ? HAT[w.hat](w.hc) : ''}
  ${w.ear ? `<circle cx="70" cy="98" r="8" fill="none" stroke="${w.ear}" stroke-width="4"/><circle cx="130" cy="98" r="8" fill="none" stroke="${w.ear}" stroke-width="4"/>` : ''}`;
}
const LAY = {
  2: [[1, 0], [1, 1]], 3: [[1, 0], [1, .5], [1, 1]], 4: [[0, 0], [2, 0], [0, 1], [2, 1]], 5: [[0, 0], [2, 0], [1, .5], [0, 1], [2, 1]],
  6: [[0, 0], [2, 0], [0, .5], [2, .5], [0, 1], [2, 1]], 7: [[0, 0], [2, 0], [1, .25], [0, .5], [2, .5], [0, 1], [2, 1]],
  8: [[0, 0], [2, 0], [1, .25], [0, .5], [2, .5], [1, .75], [0, 1], [2, 1]], 9: [[0, 0], [2, 0], [0, .333], [2, .333], [1, .5], [0, .667], [2, .667], [0, 1], [2, 1]],
  10: [[0, 0], [2, 0], [1, .167], [0, .333], [2, .333], [0, .667], [2, .667], [1, .833], [0, 1], [2, 1]],
};
const idx = (c, col) => `<text x="25" y="42" text-anchor="middle" font-family="'Bowlby One',Impact,sans-serif" font-size="${c.rank === 10 ? 30 : 36}" ${c.rank === 10 ? 'letter-spacing="-4"' : ''} fill="${col}">${rankLabel(c.rank)}</text>${pip(c.suit, 25, 62, .26, col)}`;
// Full card art, 200 x 280.
export function cardSVG(c) {
  const col = SUITS[c.suit].color, u = 'k' + (++uid); let body;
  if (c.rank > 10 && c.rank < 14) {
    const b = bust(c.id);
    body = `<clipPath id="${u}"><path d="M54 10H180q10 0 10 10V188q0 0-8 0H166q-14 0-14 14V262q0 8-8 8H20q-10 0-10-10V92q0 0 8 0H34q14 0 14-14V18q0-8 6-8z"/></clipPath><g clip-path="url(#${u})"><clipPath id="${u}h"><rect width="200" height="140"/></clipPath><g clip-path="url(#${u}h)">${b}</g><g transform="rotate(180 100 140)"><g clip-path="url(#${u}h)">${b}</g></g><path d="M0 132h200v16H0z" fill="${K}"/><path d="M0 135.500h200v3H0z" fill="${M}"/><path d="M0 141.500h200v3H0z" fill="${R}"/></g>`;
  } else if (c.rank === 14) {
    const rays = Array.from({ length: 20 }, (_, i) => `<path d="M100 140L${93} 30h14z" transform="rotate(${i * 18} 100 140)"/>`).join('');
    body = `<g fill="${M}">${rays}</g><circle cx="100" cy="140" r="70" fill="#fff8e6"/><circle cx="100" cy="140" r="70" fill="none" stroke="${col}" stroke-width="5"/>${pip(c.suit, 100, 140, 1.06, col)}${pip(c.suit, 100, c.suit === 'H' ? 134 : c.suit === 'S' ? 148 : 140, .4, M)}`;
  } else body = LAY[c.rank].map(([x, y]) => pip(c.suit, 66 + x * 34, 52 + y * 176, c.rank < 4 ? .62 : .44, col, y > .5 ? 180 : 0)).join('');
  return `<svg class="cardart" viewBox="0 0 200 280" aria-hidden="true">${body}${idx(c, col)}<g transform="rotate(180 100 140)">${idx(c, col)}</g></svg>`;
}
// Small card, 100 x 140, legible at 44px wide.
export function miniSVG(c) {
  const col = SUITS[c.suit].color, u = 'm' + (++uid), court = c.rank > 10 && c.rank < 14;
  const big = court ? `<clipPath id="${u}"><path d="M8 140V96q0-36 44-36t44 36v44z"/></clipPath><g clip-path="url(#${u})"><g transform="translate(-26 56) scale(.78)">${bust(c.id)}</g></g>` : pip(c.suit, 58, 98, .72, col);
  return `<svg class="cardart" viewBox="0 0 100 140" aria-hidden="true">${big}<text x="${c.rank === 10 ? 32 : 28}" y="48" text-anchor="middle" font-family="'Bowlby One',Impact,sans-serif" font-size="${c.rank === 10 ? 44 : 50}" ${c.rank === 10 ? 'letter-spacing="-7"' : ''} fill="${col}">${rankLabel(c.rank)}</text>${pip(c.suit, 81, 30, .28, col)}</svg>`;
}
export const cardLabel = c => `${({ 11: 'Jack', 12: 'Queen', 13: 'King', 14: 'Ace' })[c.rank] || c.rank} of ${SUITS[c.suit].name.toLowerCase()}, ${c.name}`;
export const BACK = `<svg class="cardart back" viewBox="0 0 200 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="200" height="280" fill="${W}"/><g transform="translate(100 140)">${Array.from({ length: 24 }, (_, i) => `<path d="M0 0L-12-190h24z" fill="${i % 2 ? R : O}" transform="rotate(${i * 15})"/>`).join('')}<circle r="62" fill="${M}"/><circle r="52" fill="${W}"/><circle r="44" fill="${R}"/><path d="M-20-26H22v10C10-6 5 8 4 28H-12C-10 8-4-6 6-14H-8v7H-20z" fill="${C}"/></g></svg>`;
