// Auntie Bingo's own playing cards. Spades hit, hearts keep you going, clubs play with the clock, diamonds with the numbers. The tricks live in bingo.js
const K = '#211510', W = '#5b2423', R = '#c4412f', O = '#d97b3c', M = '#e2ad45', C = '#f3e3bf', T = '#3d948c', P = '#e08a8c', N = '#7b4a2a', B = '#4f7f93';
const rays = c => `<path fill="${c}" d="${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6 + .13, b = a + Math.PI / 12, f = q => `${(100 + 170 * Math.cos(q)).toFixed(0)} ${(74 + 170 * Math.sin(q)).toFixed(0)}`; return `M100 74L${f(a)} ${f(b)}z`; }).join('')}"/>`;
const pic = (bg, ray, s) => `<rect width="200" height="140" fill="${bg}"/>${rays(ray)}<g stroke="${K}" stroke-width="4.500" stroke-linejoin="round" stroke-linecap="round">${s}</g>`;
const eye = (x, y, r = 9, lash) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.4}" fill="#fff6df" stroke-width="3.500"/><path d="M${x} ${y + r * .2}L${x + r * .7} ${y - r * .5}A${r * .75} ${r * .95} 0 1 1 ${x - r * .1} ${y - r * .75}z" fill="${K}" stroke="none"/>${lash ? `<path d="M${x + lash * r * .6} ${y - r * 1.3}l${lash * 6}-7M${x + lash * r} ${y - r * .6}l${lash * 8}-4" stroke-width="3.500"/>` : ''}`;
const eyes = (x, y, g, r, q) => eye(x - g, y, r, q && -1) + eye(x + g, y, r, q && 1), grin = (x, y, w = 14) => `<path d="M${x - w} ${y}q${w} 7 ${w * 2} 0-3 ${w}-${w} ${w}t-${w}-${w}z" fill="${W}" stroke-width="3.500"/>`, lips = (x, y) => `<path d="M${x - 8} ${y}q5-6 8-1 3-5 8 1-3 8-8 8t-8-8z" fill="${R}" stroke-width="3"/>`;
const crown = (x, y, k = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})"><path d="M-25 0l-5-27 16 11L0-34l14 18 16-11-5 27z" fill="${M}"/><circle cy="-34" r="4.500" fill="${R}"/></g>`;
const ball = (x, y, r, c, t) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>${t ? `<circle cx="${x}" cy="${y}" r="${r * .62}" fill="${C}" stroke-width="3"/><text x="${x}" y="${y + r * .33}" text-anchor="middle" font-family="'Spicy Rice',serif" font-size="${r * .95}" fill="${K}" stroke="none">${t}</text>` : ''}`;
const pin = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-6-26c-6 14 3 16-6 32-7 14-2 24 3 24H9c5 0 10-10 3-24-9-16 0-18-6-32-2-8-10-8-12 0z" fill="${C}"/><path d="M-6-10H6" stroke="${R}" stroke-width="6"/></g>`;
const shoe = (x, y, s, a) => `<g transform="translate(${x} ${y}) scale(${s} 1) rotate(${a})"><path d="M-9-8q8 6 18 2 20 6 22 18H-10z" fill="${R}"/></g>`;

export const deck = {
  S10: ['Wet ink', 'Hits that stamp a square hurt 30% more'],
  S11: ['Bowling night', 'Rows bowl four extra balls'],
  S12: ['Heavy hand', 'Columns drop their daubers twice as fast'],
  S13: ['The whole hall', 'Call three lines or more and they hit 80% harder'],
  S14: ['Full voice', 'Every call this round adds 12% damage, up to 120%'],
  H10: ['Hush now', 'Take 25% less damage while a line is waiting'],
  H11: ['Sweet tooth', 'Every square you stamp heals 1'],
  H12: ['Boiling kettle', 'Diagonals also scald everyone near you'],
  H13: ['Fighting fit', 'Calls hit 40% harder while you are above 80% health'],
  H14: ['Ouch, bingo', 'Getting hurt stamps your best square'],
  C10: ['Top up', 'A call fills your cage, or readies a heavy slam'],
  C11: ['Running late', 'Run 40% faster while a line is waiting'],
  C12: ['Legs eleven', 'Every dash bowls two big balls ahead of you'],
  C13: ['Make them wait', 'Calls hit 8% harder for each second you wait'],
  C14: ['Speed bingo', 'Lines call themselves at once and hit twice as hard'],
  D10: ['Line prize', 'Every line you call pays out chips'],
  D11: ['Odd one out', 'Stamping an odd number throws a free ball at someone'],
  D12: ['Take a number', 'Every third knockout stamps your best square'],
  D13: ['Close enough', 'Eight stamps make a full card, with half the healing'],
  D14: ['Save the rest', 'After a call, squares outside the line stay stamped'],
  num: {
    S: { name: 'Heavy balls', desc: r => `Balls and slams hit ${8 + r * 3}% harder`, fx: (s, r) => { s.hit = (s.hit || 0) + (8 + r * 3) / 100; } },
    H: { name: 'Another cup', desc: r => `+${r * 3} max health. Diagonals heal ${r * 5}% more`, fx: (s, r) => { s.maxHp += r * 3; s.tea = (s.tea || 0) + r * .05; } },
    C: { name: 'Quick crank', desc: r => `+${3 + r * 2}% fire rate. Racks ${r * 3}% faster`, fx: (s, r) => { s.rate += (3 + r * 2) / 100; s.rack = (s.rack || 0) + r * .03; } },
    D: { name: 'Lucky numbers', desc: r => `+${8 + r * 4}% chips. ${r}% more balls are on your card`, fx: (s, r) => { s.chips += (8 + r * 4) / 100; s.match = (s.match || 0) + r / 100; } },
  },
  art: {
    S11: pic(M, '#edc26a', pin(62, 60, -34) + pin(142, 56, 32) + pin(148, 104, 74) + ball(98, 82, 34, B) + eyes(100, 74, 11, 8) + grin(100, 92, 13)),
    S12: pic(R, '#b13827', `<path d="M40 112q14-14 26-8 34-12 66 0 16-6 28 8-12 14-30 10-34 8-64 0-18 4-26-10z" fill="${P}"/><path d="M90 8h22v24H90z" fill="${N}"/><rect x="68" y="28" width="66" height="60" rx="14" fill="${B}"/><path d="M76 88h50l-6 20H82z" fill="${M}"/>` + eyes(101, 54, 13, 9, true) + lips(101, 74)),
    S13: pic(T, '#358279', ball(100, 82, 38, R) + eyes(100, 72, 13, 9) + `<path d="M80 88q20 7 40 0-1 25-20 25T80 88z" fill="${W}"/><path d="M90 105q10-7 20 0-4 7-10 7t-10-7z" fill="${P}" stroke="none"/>` + crown(100, 48) + `<path d="M50 70l-12-6M48 88H34M150 70l12-6M152 88h14" stroke="${C}" stroke-width="6"/>`),
    H11: pic(P, '#d6797c', `<path d="M100 26c10 0 14 6 23 8s13 9 15 18 9 13 9 23-9 14-10 23-9 15-18 16-12 8-21 6-15-1-22-6-16-5-19-13-9-12-7-22 0-17 6-23 6-14 14-17c0 9 10 13 17 8 7 1 15-6 13-21z" fill="${O}"/>` + eyes(100, 74, 13, 9) + grin(100, 92, 13) + `<g fill="${N}" stroke="none"><circle cx="66" cy="84" r="5"/><circle cx="134" cy="88" r="5"/><circle cx="128" cy="52" r="5"/></g>`),
    H12: pic(B, '#5f90a3', `<path d="M136 66q28-8 24 14-4 18-30 16" fill="none" stroke-width="16"/><path d="M136 66q28-8 24 14-4 18-30 16" fill="none" stroke="${R}" stroke-width="8"/><path d="M66 72Q52 74 44 52l-10 2q4 40 36 44z" fill="${R}"/><path d="M60 80q0-32 40-32t40 32q0 34-40 34T60 80z" fill="${R}"/><path d="M76 50q24-14 48 0z" fill="${M}"/><circle cx="100" cy="36" r="6" fill="${M}"/><path d="M78 26q-8-8 0-18M122 26q8-8 0-18" fill="none" stroke="${C}" stroke-width="6"/>` + eyes(100, 76, 13, 9, true) + lips(100, 98)),
    H13: pic(M, '#edc26a', `<path d="M66 88Q38 96 42 64M134 88q28 8 24-24" fill="none" stroke-width="17"/><path d="M66 88Q38 96 42 64M134 88q28 8 24-24" fill="none" stroke="${R}" stroke-width="8"/><circle cx="43" cy="58" r="13" fill="${C}"/><circle cx="157" cy="58" r="13" fill="${C}"/><path d="M100 126C86 110 58 94 58 70 58 54 70 46 81 46 91 46 97 52 100 60 103 52 109 46 119 46 130 46 142 54 142 70 142 94 114 110 100 126z" fill="${R}"/>` + eyes(100, 76, 13, 9) + grin(100, 94, 12) + crown(100, 46, .8)),
    C11: pic(O, '#e08c50', `<path d="M86 104l-20 20M112 104l22 12" stroke-width="7" fill="none"/>` + shoe(62, 124, 1, 20) + shoe(136, 118, 1, -18) + `<circle cx="74" cy="36" r="13" fill="${M}"/><circle cx="126" cy="36" r="13" fill="${M}"/><circle cx="100" cy="72" r="40" fill="${T}"/><circle cx="100" cy="72" r="30" fill="${C}"/>` + eyes(100, 66, 11, 7.5) + `<path d="M90 88q10-8 20 0" fill="none"/><path d="M50 60H36M48 78H30M52 96H40" stroke="${C}" stroke-width="6"/>`),
    C12: pic(T, '#358279', `<g transform="translate(0 -12)"><path d="M58 0h84v22q-42 18-84 0z" fill="${R}"/>` + [[80, 1], [120, 1]].map(([x]) => `<path d="M${x - 13} 18h26l-4 82h-18z" fill="${C}"/><path d="M${x - 11} 36h22M${x - 10} 54h20M${x - 9} 72h18M${x - 8} 90h16" stroke="${R}" stroke-width="8" stroke-linecap="butt"/><path d="M${x - 13} 18h26l-4 82h-18z" fill="none"/>`).join('') + shoe(80, 104, -1.15, 0) + shoe(120, 104, 1.15, 0) + '</g>'),
    C13: pic(W, '#6b2d2b', `<path d="M100 0q20 18 11 34-5 7-11 7t-11-7Q80 18 100 0z" fill="${O}"/><path d="M100 16q8 10 3 16-3 4-6 0-4-6 3-16z" fill="${M}" stroke="none"/>` + crown(100, 58, .8) + `<path d="M70 56h60v64H70z" fill="${C}"/><path d="M70 56h60v12q-6 10-12 0-6-4-12 3-6 12-14 0-6-8-10 0-6 5-12-3z" fill="${P}"/>` + eyes(100, 82, 13, 9) + `<path d="M91 102q9 6 18 0" fill="none"/><path d="M50 116h100l-10 20H60z" fill="${M}"/>`),
    D11: pic(B, '#5f90a3', ball(62, 92, 24, C) + ball(142, 92, 24, C) + `<path d="M56 92h.1M68 92h.1M136 92h.1M148 92h.1" stroke-width="8"/>` + ball(102, 66, 38, R) + eye(88, 58, 10) + `<path d="M106 60q9-10 18 0" fill="none" stroke-width="5"/>` + `<path d="M84 78q18 8 36 0-2 10-10 12v8q-6 10-12 0v-7q-11-3-14-13z" fill="${W}"/><path d="M98 88h12v10q-6 10-12 0z" fill="${P}" stroke-width="3"/>`),
    D12: pic(R, '#b13827', `<g transform="rotate(-8 100 70)"><path d="M48 32h104v18q-12 0-12 12t12 12v32H48V74q12 0 12-12T48 50z" fill="${C}"/><path d="M66 32v74M134 32v74" stroke="${M}" stroke-width="4" stroke-dasharray="1 9"/>` + eyes(100, 56, 13, 9, true) + `<text x="100" y="101" text-anchor="middle" font-family="'Spicy Rice',serif" font-size="32" fill="${R}" stroke="none">64</text></g>`),
    D13: pic(T, '#358279', `<rect x="56" y="38" width="88" height="84" rx="10" fill="${C}"/>` + Array.from({ length: 9 }, (_, i) => { const x = 74 + (i % 3) * 26, y = 55 + (i / 3 | 0) * 25; return i === 2 ? `<circle cx="${x}" cy="${y}" r="9" fill="none" stroke-width="3" stroke-dasharray="3 6"/>` : `<circle cx="${x}" cy="${y}" r="10" fill="${[R, T, O][i % 3]}" stroke-width="3.500"/>`; }).join('') + crown(100, 38, .95)),
  },
};
