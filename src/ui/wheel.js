// The mod roulette. A big wheel leans in from the top edge; the ball settles at its lowest point, above the name plate.
import { pieEye } from './mascot.js';
import { el, $, anim, calm, esc, SPRING, IN } from './dom.js';
import { I, MOD_IC } from './icons.js';
const FADE = { '#f3b63a': '#e2ad45', '#d8321f': '#c4412f', '#0fa3a0': '#3d948c', '#ff7fa5': '#e08a8c', '#f2762e': '#d97b3c', '#5a1420': '#5b2423', '#0c6b52': '#3c6b4f' };
const TAU = Math.PI * 2, INK = '#211510';
const darkText = c => ['#f3b63a', '#ff7fa5', '#f2762e'].includes(c);
function paint(mods) {
  const S = 900, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), n = mods.length, w = TAU / n; x.translate(S / 2, S / 2);
  const disc = (r, f) => { x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fillStyle = f; x.fill(); };
  disc(448, INK); disc(440, '#7b4a2a'); disc(402, '#e2ad45'); disc(392, INK);
  mods.forEach((m, i) => {
    // pocket i is centred at angle i*w measured from straight down
    const a = Math.PI / 2 + i * w; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 386, a - w / 2, a + w / 2); x.closePath(); x.fillStyle = FADE[m.color] || m.color; x.fill();
    x.save(); x.rotate(a - Math.PI / 2); const ink = darkText(m.color) ? INK : '#f3e3bf';
    x.font = '34px "Spicy Rice", Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = ink;
    let fs = 38; do { x.font = `${--fs}px "Spicy Rice", Georgia, serif`; } while (x.measureText(m.name).width > 182); x.fillText(m.name, 0, 256);
    const svg = I[MOD_IC[m.id]] || I.fire; x.translate(-37, 152); x.scale(1.55, 1.55); icon(x, svg, ink, FADE[m.color] || m.color); x.restore();
  });
  x.lineWidth = 9; x.strokeStyle = INK; for (let i = 0; i < n; i++) { const a = Math.PI / 2 + (i + .5) * w; x.beginPath(); x.moveTo(Math.cos(a) * 140, Math.sin(a) * 140); x.lineTo(Math.cos(a) * 386, Math.sin(a) * 386); x.stroke(); }
  // the hub has a face, looking down at the winning pocket
  disc(142, INK); disc(132, '#c4412f'); x.lineWidth = 24; x.strokeStyle = '#f3e3bf'; x.setLineDash([32.4, 32.4]); x.beginPath(); x.arc(0, 0, 118, 0, TAU); x.stroke(); x.setLineDash([]); disc(102, INK); disc(94, '#f3e3bf');
  return c;
}
// Paint one of our own simple icons (path / rect / circle / ellipse) into the canvas.
function icon(x, svg, fg, bg) {
  const t = el(svg), col = v => (v === 'currentColor' ? fg : /var/.test(v || '') ? bg : v);
  const walk = (n, f) => {
    const g = k => +n.getAttribute(k) || 0; f = { fill: n.getAttribute('fill') ?? f.fill, stroke: n.getAttribute('stroke') ?? f.stroke, w: n.getAttribute('stroke-width') ?? f.w };
    let p = null; const T = n.tagName;
    if (T === 'path') p = new Path2D(n.getAttribute('d')); else if (T === 'circle') { p = new Path2D(); p.arc(g('cx'), g('cy'), g('r'), 0, TAU); } else if (T === 'ellipse') { p = new Path2D(); p.ellipse(g('cx'), g('cy'), g('rx'), g('ry'), 0, 0, TAU); } else if (T === 'rect') { p = new Path2D(); p.rect(g('x'), g('y'), g('width'), g('height')); }
    if (p) { x.lineCap = x.lineJoin = 'round'; if (f.fill && f.fill !== 'none') { x.fillStyle = col(f.fill); x.fill(p); } if (f.stroke) { x.strokeStyle = col(f.stroke); x.lineWidth = +f.w; x.stroke(p); } }
    for (const k of n.children) walk(k, f);
  };
  walk(t, { fill: '#000', stroke: null, w: 1 });
}
// the painted disc is the same all run: made once, ahead of time
let kept = null, keptFor = ''; export const wheelDisc = mods => { const k = mods.map(m => m.id).join(); if (k !== keptFor) { keptFor = k; kept = paint(mods); } return kept; };
export function spinWheel(root, play, { mods, index, wave }, onState) {
  return new Promise(res => {
    const m = mods[index], n = mods.length, w = TAU / n, T = 2400, HOLD = 700;
    const node = el(`<div class="wheel"><div class="w-disc"></div><svg class="w-face" viewBox="-60 -60 120 120" aria-hidden="true">${pieEye(-15, -8, 13, 20)}${pieEye(15, -8, 13, 20)}<ellipse cy="13" rx="6" ry="4.5" fill="#211510"/><path d="M-22 22Q0 44 22 22" fill="none" stroke="#211510" stroke-width="5" stroke-linecap="round"/></svg><div class="w-orbit"><i></i></div><div class="w-plate" style="--c:${FADE[m.color] || m.color}"><b>Wave ${wave | 0}</b><span>Spinning for a house rule</span></div></div>`);
    const cv = wheelDisc(mods), disc = $(node, '.w-disc'), orb = $(node, '.w-orbit'), ball = $(node, '.w-orbit i'), plate = $(node, '.w-plate'); disc.append(cv); root.append(node); onState?.(true, plate.getBoundingClientRect().bottom + 12);
    anim(node, [{ transform: 'translateY(-60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 480, { easing: SPRING });
    // Final state: pocket `index` straight down, ball straight down. Both decelerate into it.
    const wheelEnd = -index * w, W0 = wheelEnd - TAU * 1.6, B0 = TAU * 5; let lastP = null, id = 0, done = false; const t0 = performance.now();
    const frame = now => {
      if (done) return; const k = Math.min(1, (now - t0) / T), e = 1 - Math.pow(1 - k, 2.6), wa = W0 + (wheelEnd - W0) * e, ba = B0 * (1 - e);
      const drop = Math.max(0, (k - .62) / .38), bounce = drop < 1 ? Math.abs(Math.cos(drop * Math.PI * 2.5)) * (1 - drop) : 0;
      disc.style.transform = `rotate(${wa}rad)`; orb.style.transform = `rotate(${ba}rad)`; ball.style.transform = `translateY(${drop ? -(1 - bounce) * 118 : 0}%)`;
      const p = Math.floor((ba - wa) / w + .5); if (p !== lastP) { if (lastP !== null) node.isConnected && play('wheel_tick', { pitch: 1.15 - k * .3, vol: .7 }); lastP = p; }
      if (k < 1) id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    setTimeout(() => {
      done = true; cancelAnimationFrame(id); disc.style.transform = `rotate(${wheelEnd}rad)`; orb.style.transform = 'none'; ball.style.transform = 'translateY(-118%)';
      plate.innerHTML = `<b>${esc(m.name)}</b><span>${esc(m.desc)}</span>`; plate.classList.add('on'); if (darkText(m.color)) plate.classList.add('dk'); if (node.isConnected) play('wheel_win'); anim(plate, [{ transform: 'scale(.7)' }, { transform: 'none' }], 380, { easing: SPRING });
      setTimeout(() => { anim(node, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-70%)', opacity: 0 }], 260, { easing: IN, fill: 'forwards' }); setTimeout(() => { if (!node.isConnected) return; node.remove(); onState?.(false); }, 260); res(); }, HOLD);
    }, T);
  });
}
