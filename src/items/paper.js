// The cut paper look for everything the item layer puts in the room (see STYLE.md): flat paint, one warm shade with a hard edge, few clean forms.
import * as THREE from 'three';
import { sculpt, stroke, lump, press } from '../sculpt.js';
/** two flat tones, light from the upper left of the picture. White gets a lighter shade than paint */
export const paper = (o = {}) => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...o }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
  float lit = smoothstep(.10, .14, dot(normalize(normal), normalize(vec3(-.42, .72, .55)))), pale = smoothstep(.45, .7, min(diffuseColor.g, diffuseColor.b));
  outgoingLight = diffuseColor.rgb * mix(mix(vec3(.60, .42, .40), vec3(.80, .62, .52), pale), vec3(1.), lit) * .92;
#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'paper'; return m; };
/** one turned form from [radius, height] pairs. cols: a colour per band, or a function (band, sector) */
export const lathe = (prof, cols, n = 24, wob = 0, k = 5) => {
  const P = [], N = [], C = [], c = new THREE.Color(), at = (i, a) => { const [r, y] = prof[i], w = wob * Math.max(0, 1 - i / 1.5); return [Math.sin(a) * r * (1 + w * Math.cos(a * k)), y + w * .8 * Math.cos(a * k), Math.cos(a) * r * (1 + w * Math.cos(a * k))]; };
  for (let i = 0; i < prof.length - 1; i++) { const dr = prof[i + 1][0] - prof[i][0], dy = prof[i + 1][1] - prof[i][1], l = Math.hypot(dr, dy) || 1, nr = dy / l, ny = -dr / l; for (let j = 0; j < n; j++) { const a = j / n * 6.2832, b = (j + 1) / n * 6.2832; c.set(typeof cols === 'function' ? cols(i, j) : Array.isArray(cols) ? cols[Math.min(i, cols.length - 1)] : cols); const q = [at(i, a), at(i, b), at(i + 1, b), at(i, a), at(i + 1, b), at(i + 1, a)], g = [a, b, b, a, b, a]; q.forEach((v, h) => { P.push(...v); N.push(Math.sin(g[h]) * nr, ny, Math.cos(g[h]) * nr); C.push(c.r, c.g, c.b); }); } }
  const g = new THREE.BufferGeometry(); for (const [k2, v] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(k2, new THREE.Float32BufferAttribute(v, 3)); return g;
};
/** a thick cut-out from points, like cardboard. Middle at z 0 */
export const plate = (pts, d = .2, curve = false) => { const S = new THREE.Shape(); if (curve) { S.moveTo(...pts[0]); for (let i = 1; i < pts.length; i += 3) S.bezierCurveTo(...pts[i], ...pts[i + 1], ...pts[i + 2]); } else pts.forEach((p, i) => S[i ? 'lineTo' : 'moveTo'](...p)); return new THREE.ExtrudeGeometry(S, { depth: d, bevelEnabled: false, curveSegments: 7 }).translate(0, 0, -d / 2); };
const O = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
/** a flat oval painted on the last sculpted form at x, y, seen from the front (-Z). Eyes, noses, coins */
export const dot = (x, y, w, h, lift = .012, z = -1) => { let p = [x, y, z]; for (let i = 0; i < 3; i++) { p = press([p], lift)[0]; p[0] = x; p[1] = y; } const e = .004, f = press.field, n = new THREE.Vector3(f(x + e, y, p[2]) - f(x - e, y, p[2]), f(x, y + e, p[2]) - f(x, y - e, p[2]), f(x, y, p[2] + e) - f(x, y, p[2] - e)).normalize(); n.z -= .5; n.normalize(); return new THREE.CircleGeometry(1, 20).scale(w, h, 1).applyMatrix4(new THREE.Matrix4().lookAt(n, O, UP)).translate(p[0], p[1], p[2]); };
/** a pie cut eye pair */
export const pies = (part, x, y, s, ink, white, y2 = 1.5) => [-1, 1].flatMap(k => { const e = [part(dot(k * x, y, s, s * y2), white), part(dot(k * x * .93, y - s * .15, s * .58, s * y2 * .66, .022), ink)]; e.push(part(dot(k * x * .93 + s * .22, y + s * .35, s * .22, s * .3, .03), white)); return e; });
export { sculpt, stroke, lump, press };
/** a coil along +Z from 0 to L */
export const spring = (r, L, turns, w) => { const P = []; for (let i = 0; i <= turns * 8; i++) { const a = i / 8 * 6.2832; P.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, i / turns / 8 * L)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), turns * 12, w, 6); };
/** paint the corners that pass the test another flat colour: bellies, tips, bands. g has been through part */
export const dip = (g, col, test) => { const p = g.attributes.position, c = g.attributes.color, k = new THREE.Color(col); for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3; if (test(x, y, z)) for (let j = 0; j < 3; j++) k.toArray(c.array, (i + j) * 3); } return g; };
