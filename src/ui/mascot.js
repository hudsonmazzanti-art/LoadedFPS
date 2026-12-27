// Our house character: a poker chip with rubber-hose limbs, pie-cut eyes and a straw boater.
const K = '#211510', C = '#f3e3bf', R = '#c4412f', M = '#e2ad45', W = '#fffaf0';
export const pieEye = (x, y, rx, ry, look = 0) => { const px = x + look * rx * .3, a = rx * .62, b = ry * .66, Y = y + ry * .18; return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${W}" stroke="${K}" stroke-width="${(rx * .26).toFixed(1)}"/><ellipse cx="${px}" cy="${Y}" rx="${a}" ry="${b}" fill="${K}"/><path d="M${px} ${Y}L${px + a * 1.15} ${Y - b * .95}L${px + a * 1.25} ${Y - b * .05}z" fill="${W}"/>`; };
// White glove, wrist at the origin, fingers up.
const HAND = { open: [[-17, -27], [-1, -36], [15, -29], [25, -8]], point: [[-1, -42], [18, -12]], fist: [[-13, -17], [-1, -20], [11, -17], [18, -9]], thumb: [[-14, -14], [-14, -5], [4, -34]] };
export function glove(x, y, rot = 0, k = 1, type = 'open', flip = 1) {
  const f = HAND[type].map(([a, b]) => `M0 -6L${a} ${b}`).join('');
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${k * flip} ${k})" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${f}" stroke="${K}" stroke-width="18"/><circle cy="-6" r="17" fill="${K}"/><path d="${f}" stroke="${W}" stroke-width="11"/><circle cy="-6" r="13.5" fill="${W}"/><path d="M-6 -9v7M0 -10v8M6 -9v7" stroke="${K}" stroke-width="2.6"/><rect x="-13" y="6" width="26" height="10" rx="5" fill="${W}" stroke="${K}" stroke-width="3.5"/></g>`;
}
const shoe = (x, y, d) => `<path d="M${x - d * 9} ${y - 10}q${d * 26} -5 ${d * 34} 8q${d * 3} 9 ${-d * 8} 9h${-d * 28}q${-d * 7} -9 ${d * 2} -17z" fill="${M}" stroke="${K}" stroke-width="5" stroke-linejoin="round"/>`;
const MOUTH = {
  happy: `<path d="M-27 13Q0 21 27 13Q22 41 0 41T-27 13z" fill="#5b1a17" stroke="${K}" stroke-width="4" stroke-linejoin="round"/><path d="M-13 35Q0 24 13 35Q7 40 0 40T-13 35z" fill="#df8579"/><path d="M-31 10l6 5M31 10l-6 5" stroke="${K}" stroke-width="4" stroke-linecap="round"/>`,
  smirk: `<path d="M-20 22Q4 36 25 14M21 10l7 7" fill="none" stroke="${K}" stroke-width="4.5" stroke-linecap="round"/>`,
  sad: `<path d="M-19 33Q0 14 19 33" fill="none" stroke="${K}" stroke-width="4.5" stroke-linecap="round"/><path d="M27 6q8 12 0 15t0-15z" fill="#7fb7b2" stroke="${K}" stroke-width="2.5"/>`,
};
const POSE = {
  wave: { l: ['M-54 16C-86 26 -92 44 -70 50', -66, 50, 78, 'fist', 1], r: ['M54 -2C84 6 96 -24 86 -56', 86, -58, 12, 'open', 1], face: 'happy' },
  logo: { l: ['M-54 -4C-80 0 -92 -20 -80 -50', -79, -52, -12, 'open', -1], r: ['M54 16C84 26 90 44 70 50', 66, 50, -78, 'fist', -1], face: 'happy' },
  cheer: { l: ['M-54 0C-88 0 -98 -34 -84 -62', -84, -64, -14, 'open', -1], r: ['M54 0C88 0 98 -34 84 -62', 84, -64, 14, 'open', 1], face: 'happy' },
  point: { l: ['M-54 16C-86 26 -92 44 -70 50', -66, 50, 78, 'fist', 1], r: ['M54 8C78 22 92 20 104 6', 105, 4, 74, 'point', 1], face: 'smirk' },
  sad: { l: ['M-54 14C-80 30 -84 52 -78 68', -78, 70, 188, 'open', 1], r: ['M54 14C80 30 84 52 78 68', 78, 70, 172, 'open', -1], face: 'sad' },
  thumb: { l: ['M-54 16C-86 26 -92 44 -70 50', -66, 50, 78, 'fist', 1], r: ['M54 10C82 24 98 8 92 -14', 92, -16, 6, 'thumb', -1], face: 'happy' },
};
// Inner artwork, centred on the chip. Use chipGuy() for a standalone svg.
export function chipArt(pose = 'wave', { legs = true, look = 0 } = {}) {
  const p = POSE[pose], hose = d => `<path d="${d}" fill="none" stroke="${K}" stroke-width="10" stroke-linecap="round"/>`, sad = p.face === 'sad';
  return `${legs ? `${hose('M-22 56Q-30 78 -22 100')}${hose('M22 56Q32 78 24 100')}${shoe(-24, 104, -1)}${shoe(26, 104, 1)}` : ''}<g class="mg-l">${hose(p.l[0])}${glove(...p.l.slice(1, 4), .92, p.l[4], p.l[5])}</g>
  <circle r="63" fill="${R}" stroke="${K}" stroke-width="8"/><circle r="54" fill="none" stroke="${C}" stroke-width="13" stroke-dasharray="21.2 21.2"/><circle r="45" fill="${C}" stroke="${K}" stroke-width="4"/><path d="M-37 22A43 43 0 0030 30 48 48 0 01-37 22z" fill="${M}" opacity=".6"/>
  <g class="mg-e">${pieEye(-14, -10, 12.5, 20, look)}${pieEye(14, -10, 12.5, 20, look)}</g>${sad ? `<path d="M-30 -30L-14 -37M30 -30L14 -37" stroke="${K}" stroke-width="5" stroke-linecap="round"/>` : ''}<ellipse cy="9" rx="7" ry="5" fill="${K}"/>${MOUTH[p.face]}
  <g transform="rotate(${sad ? 14 : -12}) translate(0 -56)"><path d="M-27 2V-24Q0 -31 27 -24V2z" fill="${M}" stroke="${K}" stroke-width="5" stroke-linejoin="round"/><path d="M-27 -4V-14Q0 -20 27 -14V-4z" fill="${R}" stroke="${K}" stroke-width="3"/><ellipse cy="2" rx="46" ry="8.5" fill="${M}" stroke="${K}" stroke-width="5"/></g>
  <g class="mg-r">${hose(p.r[0])}${glove(...p.r.slice(1, 4), .92, p.r[4], p.r[5])}</g>`;
}
export const chipGuy = (pose, o = {}) => `<svg class="mascot ${o.cls || ''}" viewBox="-128 -118 256 ${o.legs === false ? 190 : 242}" aria-hidden="true">${chipArt(pose, o)}</svg>`;
// Boss portraits for the versus card.
export const bossArt = name => /bandit/i.test(name) ? `<svg class="boss-p" viewBox="-80 -90 170 180" aria-hidden="true"><g stroke="${K}" stroke-width="6" stroke-linejoin="round"><path d="M56 6h16V-34" fill="none" stroke-width="9"/><circle cx="72" cy="-44" r="12" fill="${R}"/><path d="M-54 -46Q0 -96 54 -46V76H-54z" fill="${R}"/><path d="M-42 -40Q0 -76 42 -40V2H-42z" fill="${C}"/><rect x="-44" y="12" width="88" height="34" rx="7" fill="${M}"/></g>${pieEye(-18, -24, 15, 21, .6)}${pieEye(18, -24, 15, 21, .6)}<path d="M-42 -50L-8 -36M42 -50L8 -36" stroke="${K}" stroke-width="8" stroke-linecap="round"/><path d="M-37 29l9-9 9 18 9-18 9 18 10-18 9 18 9-18 9 9" fill="none" stroke="${K}" stroke-width="5" stroke-linejoin="round"/><rect x="-34" y="56" width="68" height="13" rx="6" fill="${K}"/></svg>`
  : `<svg class="boss-p" viewBox="-85 -90 170 180" aria-hidden="true"><circle cy="-14" r="70" fill="${M}" stroke="${K}" stroke-width="6"/><circle cy="-14" r="58" fill="none" stroke="${K}" stroke-width="16" stroke-dasharray="22.8 22.8"/><circle cy="-14" r="58" fill="none" stroke="${R}" stroke-width="16" stroke-dasharray="22.8 22.8" stroke-dashoffset="22.8"/><g stroke="${K}" stroke-width="6" stroke-linejoin="round"><path d="M-78 88Q-70 40 0 40T78 88z" fill="${C}"/><path d="M-20 42L0 88 20 42z" fill="${R}"/><path d="M-44 -26Q-44 -58 0 -58T44 -26Q62 10 44 34 24 52 0 52T-44 34Q-62 10 -44 -26z" fill="#e8b98a"/></g>${pieEye(-17, -14, 12, 15, .4)}${pieEye(17, -14, 12, 15, .4)}<path d="M-38 -38L-6 -24M38 -38L6 -24" stroke="${K}" stroke-width="9" stroke-linecap="round"/><ellipse cy="7" rx="12" ry="9" fill="#d18b62" stroke="${K}" stroke-width="4"/><path d="M-28 28Q0 14 28 28" fill="none" stroke="${K}" stroke-width="6" stroke-linecap="round"/><path d="M20 27l36 12 4-12-37-9z" fill="${'#7b4a2a'}" stroke="${K}" stroke-width="4"/><circle cx="59" cy="33" r="6" fill="${R}"/></svg>`;
export const star = (c = M) => `<svg class="star" viewBox="-26 -26 52 52" aria-hidden="true"><path d="M0 -21L6 -7 21 -6 9 4 14 19 0 10 -13 19 -9 4 -21 -6 -6 -8z" fill="${c}" stroke="${K}" stroke-width="4.5" stroke-linejoin="round"/></svg>`;
