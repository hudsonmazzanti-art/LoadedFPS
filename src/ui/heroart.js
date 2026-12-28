// Portraits for the character screens: head and shoulders on a 140 x 150 card, inked like the rest of the cast.
import { chipArt, pieEye } from './mascot.js';
import { HEROES } from '../heroes/index.js';
const K = '#211510', C = '#f3e3bf', R = '#c4412f', M = '#e2ad45', T = '#3d948c', P = '#e08a8c', W = '#fffaf0', F = '#3c6b4f', N = '#5b2423', B = '#d3b98a';
const g = (b, w = 5) => `<g stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${b}</g>`;
const grin = (y, w = 20, o = 14) => `<path d="M${-w} ${y}Q0 ${y + 7} ${w} ${y}Q${w * .8} ${y + o * 1.7} 0 ${y + o * 1.7}T${-w} ${y}z" fill="${N}" stroke="${K}" stroke-width="4" stroke-linejoin="round"/>`;
const ART = {
  lucky: () => `<g transform="translate(0 16) scale(.86)">${chipArt('point', { legs: false })}</g>`,
  // a spade with an eyeshade and a pencil moustache, one eyebrow up
  sharp: () => g(`<path d="M-50 92Q-48 56-16 54H16Q48 56 50 92z" fill="${F}"/><path d="M-14 54L0 84 14 54z" fill="${W}"/><path d="M-10 60L0 66 10 60V74L0 68-10 74z" fill="${R}"/><path d="M-9 34L-15 58H15L9 34z" fill="#2d2522"/><path d="M0-64C-14-38-54-26-52 10-51 36-20 42 0 24 20 42 51 36 52 10 54-26 14-38 0-64z" fill="#2d2522"/><ellipse cy="8" rx="34" ry="25" fill="${C}"/>`)
    + pieEye(-13, 0, 10, 14, .4) + pieEye(13, 0, 10, 14, .4) + g(`<path d="M-26-20L-5-15M26-26L6-17" fill="none"/><path d="M0 14Q-12 12-22 20M0 14Q12 12 22 20" fill="none" stroke-width="4"/><path d="M-9 25Q3 30 14 23" fill="none" stroke-width="4"/>`) + g(`<path d="M-44-20Q0-46 44-20L54-6Q0-26-54-6z" fill="${T}"/><path d="M-42-24Q0-50 42-24" fill="none" stroke="${M}" stroke-width="8"/>`),
  // a die the size of a wardrobe, flat cap, gold tooth
  roller: () => g(`<path d="M-64 92Q-62 58-30 54H30Q62 58 64 92z" fill="${R}"/><path d="M-30 54L-18 92M30 54L18 92" fill="none" stroke="${M}" stroke-width="7"/><rect x="-50" y="-42" width="100" height="98" rx="22" fill="${W}"/><path d="M34-38q14 4 14 18v54q0 18-18 20 8-10 8-22v-52q0-12-4-18z" fill="${B}" stroke="none"/>`)
    + `<circle cx="-34" cy="40" r="6" fill="${K}"/><circle cx="34" cy="40" r="6" fill="${K}"/>` + pieEye(-17, -6, 13, 17, 0) + pieEye(17, -6, 13, 17, 0) + `<path d="M-32-26L-8-20M32-26L8-20" stroke="${K}" stroke-width="7" stroke-linecap="round"/>` + `<ellipse cy="13" rx="8" ry="6" fill="${R}" stroke="${K}" stroke-width="4"/>` + grin(25, 22, 10) + `<rect x="4" y="28" width="9" height="9" fill="${M}" stroke="${K}" stroke-width="2.500"/>` + g(`<path d="M-54-38Q-52-72 0-70T54-40Q40-48 0-46T-54-38z" fill="${T}"/><path d="M-54-38Q-10-56 26-46L62-32Q20-42-54-38z" fill="${N}"/>`),
  // a bingo ball with set hair, cat-eye glasses and lipstick
  bingo: () => g(`<path d="M-56 92Q-54 60-22 56H22Q54 60 56 92z" fill="${P}"/>${[-22, -11, 0, 11, 22].map((x, i) => `<circle cx="${x}" cy="${60 + (2 - Math.abs(i - 2)) * 4}" r="6" fill="${W}"/>`).join('')}${[[-46, 10, 14], [-52, -12, 16], [-42, -36, 18], [-20, -52, 19], [6, -56, 20], [30, -46, 19], [47, -24, 17], [50, 2, 15]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${T}"/>`).join('')}<circle r="45" cy="8" fill="${M}"/><circle r="34" cy="9" fill="${W}"/>`)
    + pieEye(-14, 2, 10, 13, 0) + pieEye(14, 2, 10, 13, 0) + g(`<path d="M-34-12Q-14-20-3-7-3 20-18 18-32 16-34-12zM34-12Q14-20 3-7 3 20 18 18 32 16 34-12z" fill="none" stroke="${R}" stroke-width="6"/><path d="M-34-12l-10-8M34-12l10-8" fill="none" stroke="${R}" stroke-width="6"/>`, 4) + g(`<path d="M-12 28Q-6 22 0 26 6 22 12 28 6 37 0 37T-12 28z" fill="${R}"/>`, 3.5) + `<path d="M-6-40Q0-56 16-50" fill="none" stroke="${W}" stroke-width="5" stroke-linecap="round" opacity=".7"/>`,
};
const plain = d => g(`<path d="M-56 92Q-54 56-20 54H20Q54 56 56 92z" fill="${d.color}"/><circle r="44" cy="8" fill="${C}"/>`) + pieEye(-14, 0, 11, 16) + pieEye(14, 0, 11, 16) + grin(20);
/** a hero file may bring portrait() with its own drawing, centred, about 140 x 150 */
export const heroPic = (id, cls = '') => { const d = HEROES[id]; return `<svg class="hero-p ${cls}" viewBox="-74 -80 148 164" aria-hidden="true">${d.portrait ? d.portrait() : ART[id] ? ART[id]() : plain(d)}</svg>`; };
