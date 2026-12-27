// Canvas atlas of chunky 70s glyphs. R = face, G = face + outline + cut-paper drop. Coloured per instance.
import * as THREE from 'three';

const CHARS = '0123456789+-!?.,%$x\'&:*/#"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwyz';
export const ICON = { chip: 1, bolt: 2, flame: 3 };
const W = 1024, H = 640, EM = 64, CELL = 96, PAD = 13;   // cell is 1.5 em tall
const FAMILY = '"Bowlby One", "Bowlby One SC", "Arial Black", "Inter Black", Impact, system-ui, sans-serif';

export function createGlyphAtlas() {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d', { willReadFrequently: false });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace;           // masks, not colour
  tex.anisotropy = 2;
  // per char code: u0,v0,u1,v1, halfWidth(em, incl. padding), advance(em)
  const table = new Float32Array(128 * 6);

  function face(code, draw, w, cur) {
    const cw = Math.ceil(w) + PAD * 2;
    if (cur.x + cw > W) { cur.x = 0; cur.y += CELL + 2; }
    const x = cur.x, y = cur.y;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, cw, CELL); ctx.clip();
    ctx.translate(x + PAD, y + 67);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.fillStyle = ctx.strokeStyle = '#0f0';
    ctx.lineWidth = 15;
    for (let d = 0; d <= 6; d += 2) { ctx.save(); ctx.translate(d * .35, d); draw(true); ctx.restore(); }
    ctx.fillStyle = ctx.strokeStyle = '#ff0'; ctx.lineWidth = 1.5;
    draw(false);
    ctx.restore();
    const o = code * 6;
    table[o] = x / W; table[o + 1] = 1 - (y + CELL) / H; table[o + 2] = (x + cw) / W; table[o + 3] = 1 - y / H;
    table[o + 4] = cw / 2 / EM; table[o + 5] = (w + 3) / EM;
    cur.x += cw + 2;
  }

  function build() {
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.font = `400 ${EM}px ${FAMILY}`;
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    const cur = { x: 0, y: 0 };
    for (const ch of CHARS) {
      face(ch.charCodeAt(0), (outline) => { if (outline) ctx.strokeText(ch, 0, 0); ctx.fillText(ch, 0, 0); if (!outline) ctx.strokeText(ch, 0, 0); }, ctx.measureText(ch).width, cur);
    }
    face(ICON.chip, (o) => {
      ctx.beginPath(); ctx.arc(26, -24, 24, 0, 7); if (o) ctx.stroke(); ctx.fill();
      if (!o) { ctx.strokeStyle = '#0f0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(26, -24, 13, 0, 7); ctx.stroke();
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(26 + Math.cos(a) * 18, -24 + Math.sin(a) * 18); ctx.lineTo(26 + Math.cos(a) * 24, -24 + Math.sin(a) * 24); ctx.lineCap = 'butt'; ctx.stroke(); } }
    }, 52, cur);
    const poly = (o, pts) => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); if (o) ctx.stroke(); ctx.fill(); };
    face(ICON.bolt, (o) => poly(o, [[24, -52], [2, -20], [15, -20], [8, 4], [34, -30], [20, -30], [32, -52]]), 36, cur);
    face(ICON.flame, (o) => {
      ctx.beginPath(); ctx.moveTo(20, -54); ctx.bezierCurveTo(24, -38, 42, -34, 40, -15); ctx.bezierCurveTo(38, 6, 2, 6, 1, -15); ctx.bezierCurveTo(0, -26, 8, -30, 10, -38); ctx.bezierCurveTo(16, -36, 20, -42, 20, -54);
      if (o) ctx.stroke(); ctx.fill();
      if (!o) { ctx.fillStyle = '#0f0'; ctx.beginPath(); ctx.ellipse(21, -9, 7, 9, 0, 0, 7); ctx.fill(); }
    }, 42, cur);
    table[32 * 6 + 5] = .36;                      // space: advance only
    tex.needsUpdate = true;
  }
  build();
  // Web font may arrive after us: redraw once, in place.
  let alive = true;
  try {
    const f = document.fonts;
    if (f && !f.check(`${EM}px "Bowlby One"`)) f.load(`${EM}px "Bowlby One"`).then((l) => { if (alive && l.length) build(); }, () => {});
  } catch { /* fallback face stays */ }
  return { texture: tex, table, canvas: cv, rebuild: build, dispose() { alive = false; tex.dispose(); } };
}
