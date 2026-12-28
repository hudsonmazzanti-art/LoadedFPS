// Drawing helpers for badges: a 100 by 100 grid, thick ink lines, six faded colours. Same hand as ui/charmart.js.
import { pieEye } from '../ui/mascot.js';
export const K = '#211510', C = '#f3e3bf', R = '#c4412f', M = '#e2ad45', T = '#3d948c', P = '#e08a8c', W = '#fffaf0', G = '#6b625c', F = '#3c6b4f', N = '#7b4a2a', B = '#5a8fa8', O = '#c8671f', U = '#8d5aa8';
export const g = (b, w = 4) => `<g stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${b}</g>`;
export const eyes = (x, y, k = 1, look = 0) => pieEye(x - 7 * k, y, 6 * k, 9 * k, look) + pieEye(x + 7 * k, y, 6 * k, 9 * k, look);
export const p = (d, f = 'none', x = '') => `<path d="${d}" fill="${f}" ${x}/>`;
export const o = (x, y, r, f = 'none', e = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
export const r = (x, y, w, h, f = 'none', q = 4, e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}" ${e}/>`;
export const at = (x, y, a, b, k = 1) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">${b}</g>`;
export const l = (d, c = K, w = 4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
export const txt = (x, y, s, t, f = K) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="'Spicy Rice',serif" font-size="${s}" fill="${f}" stroke="none">${t}</text>`;
export const chip = (x, y, q, c) => o(x, y, q, c) + o(x, y, q * .55, C);
export const flame = (x, y, k, a = R, b = M) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0C-20 0-24-18-14-32-10-26-8-26-6-28-8-42 0-52 6-58 6-44 22-34 20-16 19-6 12 0 0 0z" fill="${a}"/><path d="M0 0C-10 0-11-10-5-18 0-14 2-20 4-26 10-18 12-10 9-5 7-1 4 0 0 0z" fill="${b}" stroke="none"/></g>`;
export const card = (x, y, a, c = C, s = '♠', f = K) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-12" y="-17" width="24" height="34" rx="4" fill="${c}"/><text y="8" text-anchor="middle" font-size="22" fill="${f}" stroke="none">${s}</text></g>`;
export const die = (x, y, s, a, c, n) => { const q = s / 4, P = { 1: [[0, 0]], 2: [[-q, -q], [q, q]], 3: [[-q, -q], [0, 0], [q, q]], 4: [[-q, -q], [q, q], [-q, q], [q, -q]], 5: [[-q, -q], [q, q], [-q, q], [q, -q], [0, 0]], 6: [[-q, -q], [q, q], [-q, q], [q, -q], [-q, 0], [q, 0]] }[n]; return at(x, y, a, r(-s / 2, -s / 2, s, s, c, s / 6) + P.map(([i, j]) => o(i, j, s / 11, c === R ? W : K, 'stroke="none"')).join('')); };
export const star = (x, y, k, f) => at(x, y, 0, p('M0-10l3 7 7 0-6 5 2 7-6-4-6 4 2-7-6-5 7 0z', f), k);
export const heart = (x, y, k, f) => at(x, y, 0, p('M0 14C-22-2-14-18 0-8 14-18 22-2 0 14z', f), k);
export const boom = (x, y, k, f = M) => at(x, y, 0, p('M0-30l7 16 16-10-4 18 19 3-17 9 10 17-18-6-5 18-10-15-15 11 2-19-19 0 14-12-13-14 18 1z', f), k);
