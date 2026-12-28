// Big Bones' own playing cards: words, number cards and pictures. What they do is in roller.js, look for this.card(id)
import { pieEye, glove } from '../ui/mascot.js';

const K = '#211510', W = '#5b2423', R = '#c4412f', O = '#d97b3c', M = '#e2ad45', C = '#f3e3bf', T = '#3d948c', P = '#e08a8c', F = '#3c6b4f', N = '#7b4a2a', B = '#4f7f93';
const INK = `stroke="${K}" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"`;
const rays = (bg, ray, x = 100, y = 74) => `<rect width="200" height="140" fill="${bg}"/><path d="${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6 + .13, b = a + Math.PI / 12; return `M${x} ${y}L${(x + 190 * Math.cos(a)).toFixed(0)} ${(y + 190 * Math.sin(a)).toFixed(0)} ${(x + 190 * Math.cos(b)).toFixed(0)} ${(y + 190 * Math.sin(b)).toFixed(0)}z`; }).join('')}" fill="${ray}"/>`;
const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [1, -1], [-1, 1]], 5: [[-1, -1], [1, 1], [1, -1], [-1, 1], [0, 0]], 6: [[-1, -1], [1, 1], [1, -1], [-1, 1], [-1, 0], [1, 0]] };
const pipsAt = (n, q, r, c) => `<g fill="${c}" stroke="none">${PIPS[n].map(([x, y]) => `<circle cx="${x * q}" cy="${y * q}" r="${r}"/>`).join('')}</g>`;
/** a flat die, s wide, showing n (0 for a blank side to draw a face on) */
const die = (x, y, s, n, rot = 0, c = R, pc = C, more = '') => { const h = s / 2; return `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-h}" y="${-h}" width="${s}" height="${s}" rx="${s * .2}" fill="${c}"/><path d="M${-h * .72} ${-h * .3}q0-${h * .42} ${h * .42}-${h * .42}" fill="none" stroke="${C}" stroke-width="${Math.max(2, s * .05)}" opacity=".55"/>${n ? pipsAt(n, s * .26, s * .105, pc) : ''}${more}</g>`; };
const eyes = (x, y, r, gap, look = 0) => pieEye(x - gap, y, r, r * 1.35, look) + pieEye(x + gap, y, r, r * 1.35, look);
const smile = (x, y, w, d = 8) => `<path d="M${x - w} ${y}q${w} ${d * 2} ${w * 2} 0" fill="none" stroke="${K}" stroke-width="4" stroke-linecap="round"/>`;
const crown = (x, y, k = 1, c = M, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${k})"><path d="M-30 0L-36-32-17-18 0-38 17-18 36-32 30 0q-30-8-60 0z" fill="${c}"/><g fill="${R}" stroke-width="2.6"><circle cx="-36" cy="-33" r="5"/><circle cy="-40" r="5.500"/><circle cx="36" cy="-33" r="5"/></g></g>`;
const tiara = (x, y, k = 1, c = M) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-28 0q28-11 56 0l5-17-14 7-8-20-11 14-11-14-8 20-14-7z" fill="${c}"/><circle cy="-11" r="4.500" fill="${R}" stroke-width="2.400"/></g>`;
const lash = (x, y, g, r) => `<path d="M${x - g - r} ${y - r}l-7-5M${x - g - r - 2} ${y - 2}l-8-1M${x + g + r} ${y - r}l7-5M${x + g + r + 2} ${y - 2}l8-1" fill="none" stroke-width="3"/>`;
const heart = (x, y, k, c = R, more = '') => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 42C-12 27-46 6-46-18-46-36-33-45-21-45-10-45-3-38 0-29 3-38 10-45 21-45 33-45 46-36 46-18 46 6 12 27 0 42z" fill="${c}"/><path d="M-34-20q1-12 11-14" fill="none" stroke="${C}" opacity=".6"/>${more}</g>`;
const chip = (x, y, r, c, more = '') => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="${c}"/><circle r="${r * .82}" fill="none" stroke="${C}" stroke-width="${r * .22}" stroke-dasharray="${r * .43} ${r * .43}" stroke-linecap="butt"/><circle r="${r * .6}" fill="${C}" stroke-width="2.6"/>${more}</g>`;
const flame = (x, y, k, c = O, c2 = M) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0-62C6-44 34-34 40-4 46 28 24 48 0 48S-46 28-40-4C-37-18-28-24-24-38-14-32-10-26-8-20-4-32-4-46 0-62z" fill="${c}"/><path d="M0-22C6-10 20 0 20 18 20 34 10 42 0 42S-20 34-20 18C-20 4-6-6 0-22z" fill="${c2}" stroke="none"/></g>`;
const num = (x, y, s, n, c) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="'Spicy Rice',Georgia,serif" font-size="${s}" fill="${c}" stroke="${K}" stroke-width="${s * .11}" paint-order="stroke">${n}</text>`;
const pic = (bg, ray, body) => `${rays(bg, ray)}<g ${INK}>${body}</g>`;

const art = {
  // a die far too big for the card
  S11: pic(M, '#edc26a', `<ellipse cx="102" cy="128" rx="62" ry="9" fill="${N}" stroke="none"/>${die(102, 72, 100, 0, -5)}${eyes(100, 60, 14, 19, .3)}${smile(101, 88, 21, 10)}<path d="M61 100l14-7M142 96l-14-7" stroke-width="5"/>${glove(168, 104, 12, .74, 'fist')}${glove(38, 110, -12, .74, 'fist', -1)}`),
  // snake eyes
  S12: pic(R, '#b13827', `<path d="M36 140q-6-34 34-32 60 4 72-4 30-24 34 36z" fill="${F}"/><path d="M60 60q0-36 42-36t42 36q0 44-42 50-42-6-42-50z" fill="${T}"/><path d="M90 92q12 7 24 0M102 96v18m0 0l-6 10m6-10l6 10" fill="none" stroke="${R}" stroke-width="4"/>${die(82, 64, 32, 1, -8, C, K)}${die(122, 64, 32, 1, 8, C, K)}<path d="M64 48l-9-6M61 57l-10-1M140 48l9-6M143 57l10-1" stroke-width="3"/>${tiara(102, 32, .9)}`),
  S13: pic(W, '#6e302d', `<path d="M70 6v18M134 4v14M52 30v20M152 26v20" stroke="${M}" stroke-width="5"/>${die(102, 90, 68, 0, 9, M, K)}${eyes(102, 84, 10, 14, .2)}<path d="M82 69l13 5M123 71l-12 4" stroke-width="5"/>${smile(101, 105, 13, 6)}${crown(107, 58, .85, R, 9)}`),
  // left on the floor with the fuse lit
  S14: pic(B, '#5d8da1', `<path d="M0 118h200v24H0z" fill="${F}"/>${die(98, 82, 74, 0, -4)}<path d="M112 46q4-24 26-20" fill="none" stroke="${C}" stroke-width="6"/><path d="M144 8l4 11 12-3-7 10 9 8-12 1-1 12-8-9-10 6 3-12-11-5 12-4z" fill="${M}"/>${eyes(96, 76, 11, 15, .5)}<path d="M82 101q14-8 28 0" fill="none" stroke-width="4"/>`),
  // taking the money and feeling better
  H11: pic(P, '#eba6a2', `<g fill="${M}"><rect x="60" y="112" width="84" height="16" rx="7"/><rect x="66" y="98" width="72" height="15" rx="7" fill="${T}"/></g>${heart(102, 64, .92)}${eyes(102, 50, 10.500, 14, .2)}${smile(102, 70, 13, 7)}${glove(160, 92, 8, .74, 'thumb')}`),
  H12: pic(M, '#edc26a', `<path d="M102 20q26 12 50 8 4 72-50 98-54-26-50-98 24 4 50-8z" fill="${T}"/>${heart(102, 72, .72, C)}<path d="M80 62q8 8 16 0M108 62q8 8 16 0" fill="none" stroke-width="4"/><path d="M80 69l-5 5M124 69l5 5" stroke-width="3"/>${smile(102, 78, 8, 5)}${tiara(102, 32, 1, R)}`),
  H13: pic(W, '#6e302d', `${flame(102, 74, 1.2)}${heart(102, 84, .78)}${eyes(102, 72, 9.500, 12, .2)}${smile(102, 89, 11, 6)}${crown(102, 48, .74)}`),
  // a die that gives blood
  H14: pic(C, '#e8d2a4', `${die(100, 66, 82, 0, -6, R)}${heart(80, 48, .23, C)}${heart(120, 45, .23, C)}${heart(100, 66, .23, C)}${heart(82, 88, .23, C)}${heart(122, 85, .23, C)}<path d="M100 106q18 26 0 30-18-4 0-30z" fill="${R}"/><path d="M62 118q10 15 0 18-10-3 0-18z" fill="${R}" stroke-width="3"/>`),
  C11: pic(O, '#e6924f', `<path d="M26 92h40M34 108h42M44 124h26" stroke="${C}" stroke-width="6"/><path d="M82 52Q52 44 48 14q26 2 34 16 4-16 20-20 8 24-4 44z" fill="${C}"/>${die(116, 80, 62, 0, 14, T)}${eyes(120, 74, 10, 13, .8)}${smile(118, 92, 11, 6)}`),
  // a dancing shoe, kicking a pair
  C12: pic('#8fb39a', '#a3c3ab', `<path d="M66 70q18 6 26 22 20 14 54 12 12 2 12 15H96q-8-2-14-14l-6 24H62q4-34 4-59z" fill="${R}"/><path d="M70 78q8 3 14 14" fill="none" stroke="${C}"/>${die(134, 74, 36, 5, 16, C, R)}${die(96, 40, 36, 3, -14, C, R)}<path d="M152 46q8 6 10 16M120 20q9 2 14 9" fill="none" stroke-width="3"/>`),
  C13: pic(M, '#edc26a', `<path d="M52 112q50 24 100 0" fill="none" stroke="${N}" stroke-width="7"/>${flame(74, 78, .72, R, O)}${flame(132, 78, .72, R, O)}${die(103, 82, 62, 0, 0, C)}${eyes(103, 77, 10, 13, .3)}<path d="M84 64l12 4M122 64l-12 4" stroke-width="4.500"/>${smile(103, 94, 13, 7)}${crown(103, 50, .9, R)}`),
  // two points at once
  C14: pic(F, '#497a5c', `${chip(76, 62, 34, R)}${num(76, 73, 32, 6, R)}${chip(126, 88, 34, T)}${num(126, 99, 32, 8, T)}`),
  // twins
  D11: pic(T, '#338079', `${die(74, 72, 54, 3, -10)}${die(130, 72, 54, 3, 10)}<path d="M96 28q6-8 12 0M88 18q14-14 28 0" fill="none" stroke="${M}" stroke-width="5"/>${glove(58, 122, -8, .7, 'fist', -1)}${glove(146, 122, 8, .7, 'fist')}`),
  // the money in one hand, the point in the other
  D12: pic(W, '#6e302d', `${chip(104, 66, 38, R)}${num(104, 79, 38, 9, R)}${tiara(104, 32, .95)}<g fill="${M}"><rect x="56" y="118" width="46" height="14" rx="6"/><rect x="60" y="105" width="46" height="14" rx="6"/></g>${glove(146, 116, -14, .86, 'open')}`),
  D13: pic(R, '#b13827', `<path d="M66 4v16M104 2v10M142 4v22M54 18v10" stroke="${C}" stroke-width="5"/>${die(70, 50, 40, 5, -16, M, K)}${die(140, 58, 38, 4, 18, M, K)}${die(100, 96, 54, 6, 4, M, K)}${crown(104, 66, .62, C, 4)}`),
  // a seven gone bad
  D14: pic('#2b1c22', '#3b262c', `<circle cx="102" cy="68" r="56" fill="${M}"/><path d="M64 34q-16-10-14-28 20 6 28 18zM140 34q16-10 14-28-20 6-28 18z" fill="${R}"/><path d="M62 28h80v22q-26 26-28 70H82q2-38 24-66H62z" fill="${R}"/>${eyes(102, 42, 9, 13, .3)}<path d="M82 27l14 6M122 27l-14 6" stroke-width="5"/>`),
};

export const deck = {
  S10: ['Long throw', 'The farther a die flies, the harder it hits, up to 60%'],
  S11: ['Fat dice', 'Your dice are a third bigger and shove people back'],
  S12: ['Low roller', 'Rolls of 6 or less do double damage where they land'],
  S13: ['Every fourth', 'Every fourth roll also drops a golden die on someone'],
  S14: ['Left on the table', 'Dice stay on the floor and blow up when someone comes near'],
  H10: ['Double dose', 'Rolling a double heals 2'],
  H11: ['Quit while ahead', 'Cashing in heals you. Let it ride and it heals far more'],
  H12: ['Safe hands', 'Nothing can hurt you while you pick up lost dice'],
  H13: ['Hot hand', 'Each step of your streak blocks 7% damage, up to 35%'],
  H14: ['Blood bet', 'Each throw costs 1 health but hits 50% harder. Points heal 10'],
  C10: ['Happy feet', 'Setting a point makes you run faster for 3 seconds'],
  C11: ['Fastball', 'Your dice fly faster and stop rolling much sooner'],
  C12: ['Dip and roll', 'Every dash throws a free roll at the nearest enemy'],
  C13: ['On a roll', 'Each roll speeds your throw 4%, up to 40%, until you lose'],
  C14: ['Two at once', 'You can have two points at once, and both of them pay'],
  D10: ['Big numbers', 'Rolls of 8 or more spill chips'],
  D11: ['Say it again', 'Roll the same number twice running for two golden dice'],
  D12: ['Have it both ways', 'Cashing in no longer takes your point off the table'],
  D13: ['Raining gold', 'Every win drops two more golden dice'],
  D14: ['The dark side', 'Sevens win for you now. Rolling your point loses'],
  num: {
    S: { name: 'Solid bones', desc: r => `+${6 + r * 2}% damage, and dice ${r}% bigger`, fx: (s, r) => { s.dmg += (6 + r * 2) / 100; s.size = (s.size || 0) + r / 100; } },
    H: { name: 'Table manners', desc: r => `+${r * 4} max health. Points heal ${1 + (r >> 2)}`, fx: (s, r) => { s.maxHp += r * 4; s.sip = (s.sip || 0) + 1 + (r >> 2); } },
    C: { name: 'Loose wrists', desc: r => `Throw ${3 + r * 2}% faster, run ${r}% faster`, fx: (s, r) => { s.rate += (3 + r * 2) / 100; s.speed += r / 100; } },
    D: { name: 'Gold teeth', desc: r => `+${10 + r * 5}% chips. Golden dice hit ${r * 3}% harder`, fx: (s, r) => { s.chips += (10 + r * 5) / 100; s.gold = (s.gold || 0) + r * .03; } },
  },
  art,
};
