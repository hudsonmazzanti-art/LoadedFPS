// The six reel symbols as bold canvas-2D drawings. Font independent, crisp at any size.
// drawSymbol(ctx, id, cx, cy, size): size = side of the square the symbol fills.

const INK = '#1d0f0c';

const P = (() => { // paths are built lazily (Path2D does not exist in node)
  const cache = {};
  return (d) => cache[d] || (cache[d] = new Path2D(d));
})();

function ink(ctx, path, fill, w = 7) {
  ctx.lineWidth = w * 2; ctx.strokeStyle = INK; ctx.stroke(path);
  if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
}
const flat = (ctx, d, fill) => { ctx.fillStyle = fill; ctx.fill(P(d)); };
function clipped(ctx, path, fn) { ctx.save(); ctx.clip(path); fn(); ctx.restore(); }
const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

const DRAW = {
  cherry(ctx) {
    // stems
    ctx.lineCap = 'round';
    const stems = P('M-21 12C-18 -10 -4 -28 12 -38M23 14C24 -6 20 -26 12 -38');
    ctx.strokeStyle = INK; ctx.lineWidth = 15; ctx.stroke(stems);
    const leaf = P('M10 -38C-4 -50 -28 -46 -38 -28C-20 -20 0 -22 10 -38Z');
    ink(ctx, leaf, '#19a06b', 5.5);
    flat(ctx, 'M10 -38C-6 -36 -22 -32 -38 -28C-20 -20 0 -22 10 -38Z', '#0c7a52');
    ctx.strokeStyle = '#19a06b'; ctx.lineWidth = 5; ctx.stroke(stems);
    for (const [x, y, r] of [[-22, 23, 19], [23, 25, 17.5]]) {
      const c = P(circle(x, y, r));
      ink(ctx, c, '#e5283c', 5.5);
      clipped(ctx, c, () => {
        flat(ctx, `M${x - 30} ${y + 30}L${x - 30} ${y + 4}Q${x} ${y + 20} ${x + 18} ${y - 14}L${x + 40} ${y - 10}L${x + 30} ${y + 34}Z`, '#a3122e');
      });
      ctx.save(); ctx.translate(x - r * .38, y - r * .42); ctx.rotate(-.7);
      ctx.fillStyle = '#fff0d2'; ctx.beginPath(); ctx.ellipse(0, 0, r * .32, r * .18, 0, 0, 7); ctx.fill(); ctx.restore();
    }
  },
  bell(ctx) {
    ink(ctx, P(circle(0, 33, 10)), '#d8321f', 5.5);
    ink(ctx, P(circle(0, -38, 7)), '#f3b63a', 5.5);
    const b = P('M0 -37C-20 -37 -27 -22 -28 -4C-29 10 -33 16 -41 22Q-43 32 -34 32L34 32Q43 32 41 22C33 16 29 10 28 -4C27 -22 20 -37 0 -37Z');
    ink(ctx, b, '#f8bd35', 5.5);
    clipped(ctx, b, () => {
      flat(ctx, 'M8 -40C16 -20 14 8 16 34L50 34L50 -40Z', '#ea8a22');
      flat(ctx, 'M-50 12L50 12L50 20L-50 20Z', '#d8321f');
      flat(ctx, 'M-8 -30C-18 -26 -21 -14 -21 2L-13 2C-13 -12 -11 -22 -5 -28Z', '#fff0d2');
    });
  },
  clover(ctx) {
    ctx.lineCap = 'round';
    const stem = P('M2 2C6 20 12 32 26 42');
    ctx.strokeStyle = INK; ctx.lineWidth = 18; ctx.stroke(stem);
    ctx.strokeStyle = '#0c7a52'; ctx.lineWidth = 7.5; ctx.stroke(stem);
    const heart = 'M0 2C-7 -8 -25 -15 -22 -31C-19 -45 -4 -44 0 -34C4 -44 19 -45 22 -31C25 -15 7 -8 0 2Z';
    ctx.save(); ctx.translate(0, -3); ctx.rotate(Math.PI / 4);
    for (let i = 0; i < 4; i++) { ctx.save(); ctx.rotate(i * Math.PI / 2); ctx.lineWidth = 11; ctx.strokeStyle = INK; ctx.stroke(P(heart)); ctx.restore(); }
    for (let i = 0; i < 4; i++) {
      ctx.save(); ctx.rotate(i * Math.PI / 2);
      flat(ctx, heart, '#1fbf80');
      flat(ctx, 'M0 2C4 -10 6 -22 0 -34C4 -44 19 -45 22 -31C25 -15 7 -8 0 2Z', '#0f9060');
      ctx.restore();
    }
    ctx.restore();
    ctx.fillStyle = '#fff0d2';
    ctx.save(); ctx.translate(-27, -14); ctx.rotate(-.9); ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.6, 0, 0, 7); ctx.fill(); ctx.restore();
  },
  bar(ctx) {
    const rr = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
    for (const y of [-41, 29]) { ink(ctx, rr(-33, y, 66, 12, 5), '#f3b63a', 5); }
    const plate = rr(-44, -24, 88, 48, 9);
    ink(ctx, plate, '#f2762e', 5.5);
    clipped(ctx, plate, () => { flat(ctx, 'M-50 10L50 10L50 30L-50 30Z', '#cf4a1c'); });
    const word = P(
      'M-36 -16L-20 -16Q-11 -16 -11 -7.5Q-11 -2.5 -15 -.5Q-9.500 2 -9.500 8Q-9.500 17 -20 17L-36 17Z M-27.500 -9L-27.500 -3.500L-22 -3.500Q-19 -3.500 -19 -6.250Q-19 -9 -22 -9Z M-27.500 3.500L-27.500 10L-21.500 10Q-18 10 -18 6.750Q-18 3.500 -21.500 3.500Z' +
      'M-8.500 17L2 -16L10 -16L18 17L9.200 17L8 11.500L1.500 11.500L.3 17Z M3 5L6.600 5L4.800 -5Z' +
      'M20 17L20 -16L31 -16Q41 -16 41 -6Q41 1 35.500 3.500L42 17L32.500 17L28 5L28 17Z M28 -9L28 -1.500L30 -1.500Q33 -1.500 33 -5.250Q33 -9 30 -9Z');
    ctx.save(); ctx.translate(-2.5, 0); ctx.fillStyle = INK; ctx.translate(0, 2.5); ctx.fill(word, 'evenodd');
    ctx.translate(0, -3); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(word); ctx.fillStyle = '#fff0d2'; ctx.fill(word, 'evenodd'); ctx.restore();
  },
  gem(ctx) {
    const g = P('M-24 -33L24 -33L43 -9L0 41L-43 -9Z');
    ink(ctx, g, '#37c5e8', 6);
    flat(ctx, 'M-24 -33L-43 -9L-18 -9Z', '#8be6f5');
    flat(ctx, 'M-24 -33L0 -33L-18 -9Z', '#ffffff');
    flat(ctx, 'M0 -33L24 -33L18 -9Z', '#b6f0f8');
    flat(ctx, 'M0 -33L18 -9L-18 -9Z', '#5fd8f0');
    flat(ctx, 'M24 -33L43 -9L18 -9Z', '#1b9cc4');
    flat(ctx, 'M-43 -9L-18 -9L0 41Z', '#37c5e8');
    flat(ctx, 'M-18 -9L18 -9L0 41Z', '#8be6f5');
    flat(ctx, 'M18 -9L43 -9L0 41Z', '#0f7ea6');
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.lineJoin = 'round';
    ctx.stroke(P('M-43 -9L43 -9M-18 -9L0 41L18 -9M-24 -33L-18 -9L0 -33L18 -9L24 -33'));
  },
  seven(ctx) {
    const s = 'M-35 -41L36 -41L38 -24C16 0 8 18 7 42L-19 42C-18 18 -8 0 9 -17L-17 -17L-20 -7L-36 -7Z';
    ctx.save(); ctx.translate(5, 4); ctx.lineWidth = 13; ctx.strokeStyle = INK; ctx.stroke(P(s)); ctx.restore();
    ctx.lineWidth = 13; ctx.strokeStyle = INK; ctx.stroke(P(s));
    ctx.save(); ctx.translate(5, 4); flat(ctx, s, '#f3b63a'); ctx.restore();
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke(P(s));
    flat(ctx, s, '#f0223f');
    clipped(ctx, P(s), () => {
      flat(ctx, 'M-40 -45L40 -45L40 -34L-40 -34Z', '#ff7f8f');
      flat(ctx, 'M20 -20C2 -2 -4 20 -5 45L20 45L40 -30Z', '#bd1030');
    });
  },
};

export function drawSymbol(ctx, id, cx, cy, size) {
  const f = DRAW[id]; if (!f) return;
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(size / 104, size / 104);
  ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
  f(ctx);
  ctx.restore();
}
export const SYMBOL_ATLAS = { drawSymbol };
