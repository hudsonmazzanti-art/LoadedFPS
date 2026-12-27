// Small DOM helpers shared by every screen.
export const fmt = n => Math.round(n || 0).toLocaleString('en-US');
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const mult = m => '×' + (Math.round(m * 100) / 100).toString();
export function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
export const $ = (r, s) => r.querySelector(s);
export const $$ = (r, s) => [...r.querySelectorAll(s)];
const rm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion:reduce)') : { matches: false };
export const calm = () => rm.matches;
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const SPRING = 'cubic-bezier(.3,1.7,.45,1)', OUT = 'cubic-bezier(.16,1,.3,1)', IN = 'cubic-bezier(.6,0,.9,.4)';
export function anim(node, frames, ms, opt = {}) {
  if (!node?.animate) return null;
  return node.animate(frames, { duration: calm() ? Math.min(ms, 140) : ms, easing: OUT, ...opt });
}
// Count from a to b. Text only changes when the rounded number does. Returns stop().
export function roll(node, a, b, ms = 700, f = fmt, tick) {
  let id = 0, last = null; const t0 = performance.now();
  const put = v => { const s = f(v); if (s !== last) { node.textContent = s; if (last !== null) tick?.(); last = s; } };
  if (calm() || a === b) { put(b); return () => {}; }
  const step = t => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); put(a + (b - a) * (1 - Math.pow(1 - k, 3))); if (k < 1 && node.isConnected) id = requestAnimationFrame(step); };
  put(a); id = requestAnimationFrame(step);
  return () => { cancelAnimationFrame(id); put(b); };
}
// Marquee bulbs around a box: two dotted strokes that take turns.
export const bulbs = (r = 20, inset = 7, cls = '') => `<svg class="bulbs ${cls}" aria-hidden="true"><rect x="${inset}" y="${inset}" rx="${r}" style="width:calc(100% - ${inset * 2}px);height:calc(100% - ${inset * 2}px)"/><rect x="${inset}" y="${inset}" rx="${r}" style="width:calc(100% - ${inset * 2}px);height:calc(100% - ${inset * 2}px)"/></svg>`;
