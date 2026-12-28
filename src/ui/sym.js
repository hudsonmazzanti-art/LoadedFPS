import { drawSymbol } from '../symbols.js';
import { STRIP } from '../config.js';
const done = new Map(); // each symbol is painted once per size, then only copied: a jackpot rains fourteen of them
export function symCanvas(id, px = 64, cls = 'sym') {
  const c = document.createElement('canvas'), d = Math.min(2, window.devicePixelRatio || 1); c.width = c.height = Math.round(px * d); c.className = cls;
  c.setAttribute('aria-hidden', 'true'); const k = id + c.width; let m = done.get(k); if (!m) { m = document.createElement('canvas'); m.width = m.height = c.width; drawSymbol(m.getContext('2d'), id, c.width / 2, c.height / 2, c.width * .94); done.set(k, m); } c.getContext('2d').drawImage(m, 0, 0); return c;
}
export const putSyms = root => { for (const n of root.querySelectorAll('[data-sym]')) if (!n.firstChild) n.append(symCanvas(n.dataset.sym, +n.dataset.px || 64)); return root; };
// Reel strip. Cells sit in reverse so a growing pos rolls the drum downwards; one spare cell each end hides the wrap.
export const CELLS = STRIP.length + 2;
let master;
function strip() {
  if (master) return master;
  const S = 104; master = document.createElement('canvas'); master.width = S; master.height = S * CELLS; const x = master.getContext('2d');
  for (let r = 0; r < CELLS; r++) { const i = ((STRIP.length - r) % STRIP.length + STRIP.length) % STRIP.length; drawSymbol(x, STRIP[i], S / 2, (r + .5) * S, S * .84); }
  return master;
}
export function stripCanvas() { const m = strip(), c = document.createElement('canvas'); c.width = m.width; c.height = m.height; c.getContext('2d').drawImage(m, 0, 0); return c; }
// translateY in % of the strip's own height for a float position
export const stripY = pos => { const n = STRIP.length, p = ((pos % n) + n) % n; return -(n - p) / CELLS * 100; };
