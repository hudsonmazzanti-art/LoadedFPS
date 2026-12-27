// Hand-inked line work. Wobbly frames become 9-slice border images, so any box gets a pen outline that never repeats exactly.
export const INK = '#211510';
const rnd = s => () => ((s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
const smooth = p => { let d = ''; const n = p.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], f = v => v.toFixed(1); const s = m(p[n - 1], p[0]); d = `M${f(s[0])} ${f(s[1])}`; for (let i = 0; i < n; i++) { const e = m(p[i], p[(i + 1) % n]); d += `Q${f(p[i][0])} ${f(p[i][1])} ${f(e[0])} ${f(e[1])}`; } return d + 'z'; };
// contour of a rounded box, pushed in and out by slow noise
function contour(seed, S, inset, r, amp, step = 11) {
  const R = rnd(seed), a = S - inset * 2, out = [], side = a - 2 * r, arc = r * Math.PI / 2, per = 4 * (side + arc), n = Math.round(per / step), k = [R(), R(), R()].map(v => v * 6.28);
  for (let i = 0; i < n; i++) {
    let t = i / n * per, q = 0; while (t > side + arc) { t -= side + arc; q++; } let x, y, nx, ny; if (t < side) { x = r + t; y = 0; nx = 0; ny = -1; } else { const u = (t - side) / r - Math.PI / 2; nx = Math.cos(u); ny = Math.sin(u); x = a - r + nx * r; y = r + ny * r; }
    for (let j = 0; j < q; j++) { [x, y] = [a - y, x]; [nx, ny] = [-ny, nx]; } const f = i / n * 6.283, o = amp * (Math.sin(f * 5 + k[0]) * .5 + Math.sin(f * 9 + k[1]) * .4 + Math.sin(f * 14 + k[2]) * .25 + (R() - .5) * .5); out.push([x + inset + nx * o, y + inset + ny * o]);
  }
  return smooth(out);
}
const uri = s => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
const frame = (seed, r, w, amp) => uri(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><path fill="${INK}" fill-rule="evenodd" d="${contour(seed, 120, 8 - w / 2, r + w / 2, amp)}${contour(seed + 40, 120, 8 + w / 2, r - w / 2, amp)}"/></svg>`);
const ring = seed => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="${INK}" fill-rule="evenodd" d="M50 -1a51 51 0 100 102a51 51 0 100 -102z${contour(seed, 100, 5.5, 44.4, .9)}"/></svg>`);
const ribbon = (c, dk, seed) => { const R = rnd(seed), j = v => (v + (R() - .5) * 1.6).toFixed(1), P = a => a.map(([x, y], i) => (i ? 'L' : 'M') + j(x) + ' ' + j(y)).join('') + 'z';
  return uri(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="72"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round"><path fill="${c}" d="${P([[4, 17], [52, 17], [52, 67], [4, 67], [17, 42]])}${P([[196, 17], [148, 17], [148, 67], [196, 67], [183, 42]])}"/><path fill="${dk}" d="${P([[34, 57], [52, 67], [52, 55]])}${P([[166, 57], [148, 67], [148, 55]])}"/><path fill="${c}" d="${P([[34, 5], [100, 4], [166, 5], [166, 57], [100, 58], [34, 57]])}"/></g></svg>`); };
// Paper: soft watercolour blotches, print specks and a few fibres. One small tile for the whole ui.
function grain(set) {
  const S = 300, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), R = rnd(7);
  for (let i = 0; i < 26; i++) { const r = 24 + R() * 62, X = R() * S, Y = R() * S, dark = i % 2; for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) { if (X + ox < -r || X + ox > S + r || Y + oy < -r || Y + oy > S + r) continue; const g = x.createRadialGradient(X + ox, Y + oy, r * .2, X + ox, Y + oy, r); g.addColorStop(0, dark ? 'rgba(74,40,14,.075)' : 'rgba(255,246,220,.10)'); g.addColorStop(1, 'rgba(120,80,40,0)'); x.fillStyle = g; x.fillRect(X + ox - r, Y + oy - r, r * 2, r * 2); } }
  for (let i = 0; i < 2300; i++) { x.fillStyle = i % 3 ? `rgba(50,26,10,${.05 + R() * .13})` : `rgba(255,248,226,${.08 + R() * .16})`; const s = R() < .94 ? 1 : 2; x.fillRect(R() * S | 0, R() * S | 0, s, s); }
  x.strokeStyle = 'rgba(60,32,12,.13)'; x.lineWidth = .8; for (let i = 0; i < 16; i++) { const X = R() * (S - 30) + 10, Y = R() * (S - 30) + 10; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + R() * 14, Y + R() * 10 - 5, X + 6 + R() * 12, Y + R() * 12 - 6); x.stroke(); }
  try { c.toBlob(b => b && set(`url("${URL.createObjectURL(b)}")`)); } catch {}
}
export function installInk(root) {
  const v = (k, x) => root.style.setProperty(k, x);
  for (let i = 0; i < 3; i++) { v('--k' + (i + 1), frame(11 + i * 7, 32, 8, 1.35)); v('--l' + (i + 1), frame(71 + i * 7, 31, 5, .9)); }
  v('--ring', ring(5)); v('--rib-red', ribbon('#c4412f', '#6e2219', 3)); v('--rib-mus', ribbon('#e2ad45', '#8f641c', 9)); v('--rib-teal', ribbon('#3a7f79', '#1d4643', 15)); v('--rib-ink', ribbon('#3a2a22', INK, 21));
  grain(u => v('--grain', u));
}
