// Geometry kit + the one "lounge lacquer" material every weapon, hand and pickup shares.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SKINS } from '../config.js';
import { getSkinTexture, getDecals, DECAL } from './skins.js';

export const TILE = .17; // metres covered by one skin tile
export const shared = { uTime: { value: 0 }, uHot: { value: 0 }, uGlove: { value: new THREE.Vector4(1, 1, 1, 0) } }; // global clocks: bulb chase, lava, LOADED mode

// ------------------------------------------------------------------ material
// aFin = (gloss 0..1, metal 0..1, texture 0 none / 1 skin / 2 decals / 4 mother of pearl / 6 glove / 7 paper / 8 sculpted paint with inked folds, emissive; >1 = marquee bulb with phase)
const mats = new Map();
export function loungeMaterial(skinId = 'house', { fog = false, side = THREE.FrontSide, live = false } = {}) {
  const key = skinId + fog + side + live; if (mats.has(key)) return mats.get(key);
  const pat = (SKINS[skinId] || SKINS.house).pattern;
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, fog, side });
  const uni = { uSkin: { value: getSkinTexture(skinId) }, uDecal: { value: getDecals() }, uLava: { value: pat === 'lava' ? 1 : 0 }, uMirror: { value: pat === 'mirror' ? 1 : 0 }, uTime: shared.uTime, uHot: shared.uHot, uGlove: shared.uGlove };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFin; varying vec4 vFin; varying vec2 vSk;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vFin = aFin; vSk = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vFin; varying vec2 vSk; uniform sampler2D uSkin, uDecal; uniform float uLava, uMirror, uTime, uHot; uniform vec4 uGlove;
      vec3 loungeEnv(vec3 r) { // a painted lounge: chocolate floor, tangerine horizon, two softboxes, teal kicker
        vec3 c = mix(vec3(.05,.015,.012), vec3(.42,.12,.045), smoothstep(-.35, .02, r.y));
        c = mix(c, vec3(.92,.62,.32), smoothstep(.02, .30, r.y));
        c = mix(c, vec3(.46,.24,.14), smoothstep(.5, .95, r.y));
        c += vec3(1.5,1.35,1.1) * smoothstep(.40,.47,r.y) * smoothstep(.72,.64,r.y) * smoothstep(.62,.5,abs(r.x+.18));
        c += vec3(.03,.42,.42) * smoothstep(.55,.85,r.x) * smoothstep(-.7,.2,r.y);
        return c; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 sk = texture2D(uSkin, vSk).rgb, dc = texture2D(uDecal, vSk).rgb;
        float isSkin = step(.5, vFin.z) * step(vFin.z, 1.5);
        diffuseColor.rgb *= mix(mix(vec3(1.), sk, isSkin), dc, step(1.5, vFin.z) * step(vFin.z, 2.5));
        diffuseColor.rgb = mix(diffuseColor.rgb, uGlove.rgb, uGlove.a * step(5.5, vFin.z) * step(vFin.z, 6.5) * step(.4, dot(diffuseColor.rgb, vec3(.33)))); // hands of somebody who turned into something
        float isPrl = step(3.5, vFin.z) * step(vFin.z, 4.5);`)
      .replace('#include <opaque_fragment>', `
        vec3 V = normalize(vViewPosition), N = normal;
        if (uMirror * isSkin > .5) { vec2 q = floor(vSk * 16.); vec3 h = fract(sin(vec3(dot(q, vec2(12.98,78.2)), dot(q, vec2(39.3,11.1)), dot(q, vec2(73.1,52.2)))) * 43758.5) - .5; N = normalize(N + h * .75); }
        vec3 R = reflect(-V, N); float nv = clamp(dot(N, V), 0., 1.);
        float lit = clamp(dot(outgoingLight, vec3(.33)) / max(dot(diffuseColor.rgb, vec3(.33)), .04), 0., 1.15);
        vec3 E = loungeEnv(R);
        float gl = vFin.x, me = vFin.y;
        if (isPrl > .5) { vec3 ir = .5 + .5 * cos(6.2832 * (nv * 1.3 + vSk.x * 1.1 + sin(vSk.y * 9.) * .12) + vec3(0., 2.1, 4.2)); outgoingLight = mix(outgoingLight, outgoingLight * (.72 + .62 * ir), .55); }
        outgoingLight = mix(outgoingLight, outgoingLight * .30 + diffuseColor.rgb * E * 1.5 * lit, me);
        outgoingLight += (1. - me) * gl * lit * vec3(1.,.93,.8) * .40 * smoothstep(.44,.47,R.y) * smoothstep(.70,.67,R.y) * smoothstep(.55,.51,abs(R.x+.18));
        if (uMirror * isSkin > .5) { vec2 q = floor(vSk * 16.); float tw = fract(sin(dot(q, vec2(27.1, 91.7))) * 4358.5); outgoingLight += vec3(1.,.95,.85) * smoothstep(.93, 1., sin(uTime * 2.2 + tw * 40.) ) * .8 * step(.55, tw); }
        if (uLava * isSkin > .5) { float hot = smoothstep(.45, .95, sk.r) ; outgoingLight += sk * hot * (.75 + .45 * sin(uTime * 2.4 + vSk.x * 7. + vSk.y * 5.) + uHot * .5); }
        float em = vFin.w;
        if (em > 1.) { float ph = em - 1.; float chase = step(.34, fract(uTime * mix(1.3, 5., uHot) + ph * 2.7333)); outgoingLight = mix(vec3(.80,.27,.03), vec3(1.,.70,.24), chase) * mix(.72, 1., nv); outgoingLight += vec3(.5,.5,.4) * chase * smoothstep(.62, .95, nv); }
        else outgoingLight = mix(outgoingLight, diffuseColor.rgb * (1.05 + .25 * uHot) + .12 * E * gl, em);
        if (em < .5) { // cut paper: one light tone, one shade tone, a hard edge between them, ink where shapes meet
          float d = dot(N, normalize(vec3(-.42, .72, .55))), w = max(fwidth(d), .012), b = smoothstep(.10 - w, .10 + w, d), isGl = step(5.5, vFin.z) * step(vFin.z, 6.5), isPap = step(5.5, vFin.z), sun = clamp(.42 + lit * .72, .5, 1.12); vec3 paint = diffuseColor.rgb;
          if (isPrl > .5) paint *= .86 + .2 * cos(6.2832 * (nv * 1.2 + vSk.x) + vec3(0., 2.1, 4.2));
          vec3 dim = paint * mix(vec3(.60, .42, .40), vec3(.80, .62, .52), isGl); vec3 flat_ = mix(dim, paint, b);
          if (me > .5) { float bandM = R.y + R.x * .35; float wm = max(fwidth(bandM), .02); flat_ = mix(paint * vec3(.62, .38, .28), paint, smoothstep(.05 - wm, .05 + wm, bandM)); flat_ = mix(flat_, mix(paint, vec3(1., .90, .56), .45), smoothstep(.52 - wm, .52 + wm, bandM) * (1. - smoothstep(.70 - wm, .70 + wm, bandM))); }
          else if (gl > .6 && isPap < .5) { float hs = dot(R, normalize(vec3(-.38, .74, .55))), wh = max(fwidth(hs), .012); flat_ = mix(flat_, mix(paint, vec3(1., .97, .88), .7), smoothstep(.955 - wh, .955 + wh, hs)); }
          vec3 pap = flat_ * sun; outgoingLight = uMirror * isSkin > .5 || uLava * isSkin > .5 ? outgoingLight : pap;
          if (isGl + step(7.5, vFin.z) > .5) { float q = abs(vSk.x), aw = fwidth(vSk.x), th = vSk.y * 1.25; outgoingLight = mix(outgoingLight, vec3(.075, .04, .032), step(.12, vSk.y) * (1. - smoothstep(th, th + max(aw, .05), q))); } }
        if (em < .5) { float ring = nv / max(fwidth(nv), 1e-4); outgoingLight = mix(vec3(.0123,.0047,.0037), outgoingLight, smoothstep(1.1, 2.1, ring)); } // ink where a round form turns away, so touching shapes never run together
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'lounge8';
  mats.set(key, m); return m;
}
let glassM = {};
export function glassMaterial(fog = false) {
  return glassM[fog] || (glassM[fog] = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {},
    vertexShader: 'attribute vec3 color; varying vec3 vN, vV, vC; void main(){ vec4 p = modelViewMatrix * vec4(position,1.); vN = normalMatrix * normal; vV = -p.xyz; vC = color; gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying vec3 vN, vV, vC; void main(){ vec3 N = normalize(vN), V = normalize(vV); vec3 R = reflect(-V, N); float f = pow(1. - clamp(abs(dot(N,V)),0.,1.), 2.2);
      float hl = smoothstep(.42,.5,R.y) * smoothstep(.75,.66,R.y) * smoothstep(.5,.38,abs(R.x+.22)); float h2 = smoothstep(.7,.78,R.x) * smoothstep(-.3,.1,R.y);
      gl_FragColor = vec4(mix(vC, vec3(1.,.96,.88), clamp(f*.7+hl+h2*.6,0.,1.)), clamp(.14 + f*.62 + hl*.8 + h2*.35, 0., .95));
      #include <colorspace_fragment>
    }`,
  }));
}

// ------------------------------------------------------------------ primitives (all in gun space: -Z is forward)
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Eu = new THREE.Euler(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
export const xf = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => g.applyMatrix4(M.compose(V1.set(x, y, z), Q.setFromEuler(Eu.set(rx, ry, rz)), V2.set(sx, sy, sz)));
/** a box with its edges taken off. One soft bevel is 44 triangles; s > 1 asks for a rounder one */
export function box(w, h, d, r = .006, s = 1) {
  r = Math.min(r, w / 2.01, h / 2.01, d / 2.01); if (s > 1 && Math.max(w, h, d) > .05) return new RoundedBoxGeometry(w, h, d, s, r); const H = [w / 2, h / 2, d / 2], P = [], N = [], I = [], id = (a, sg) => a * 8 + sg; // corner sg (bit per axis) seen from the face on axis a
  for (let a = 0; a < 3; a++) for (let k = 0; k < 8; k++) for (let c = 0; c < 3; c++) { const q = k >> c & 1 ? 1 : -1; P.push(q * (H[c] - (c === a ? 0 : r))); N.push(c === a ? q : 0); }
  const tri = (a, b, c) => { const n = [0, 1, 2].map(q => N[a * 3 + q] + N[b * 3 + q] + N[c * 3 + q]), u = [0, 1, 2].map(q => P[b * 3 + q] - P[a * 3 + q]), v = [0, 1, 2].map(q => P[c * 3 + q] - P[a * 3 + q]); (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] > 0 ? I.push(a, b, c) : I.push(a, c, b); };
  for (let a = 0; a < 3; a++) { const b = 1 << (a + 1) % 3, c = 1 << (a + 2) % 3; for (const s0 of [0, 1 << a]) { tri(id(a, s0), id(a, s0 | b), id(a, s0 | b | c)); tri(id(a, s0), id(a, s0 | b | c), id(a, s0 | c)); }
    const e = (a + 1) % 3; for (const sg of [0, 1 << a, b, 1 << a | b]) { tri(id(a, sg), id(e, sg), id(e, sg | c)); tri(id(a, sg), id(e, sg | c), id(a, sg | c)); } } // the edge between this face and the next
  for (let k = 0; k < 8; k++) tri(id(0, k), id(1, k), id(2, k));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
export const hardBox = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// how many sides a round thing needs: small ones get fewer, whatever the builder asked for. r in metres, at arm's length
const sides = r => r < .003 ? 5 : r < .006 ? 6 : r < .010 ? 8 : r < .014 ? 9 : r < .018 ? 12 : r < .030 ? 11 : 15;
export const ball = (r, w = 10, h = 7) => { w = Math.min(w, sides(r)); return new THREE.SphereGeometry(r, w, Math.min(h, Math.max(4, Math.ceil(w * .7)))); };
export const cap = (r, l, s = 8, c = 2) => new THREE.CapsuleGeometry(r, l, r < .006 ? 1 : c, Math.min(s, sides(r)), 1);
export const torus = (R, r, a = 8, b = 20, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, Math.min(a, r < .004 ? 4 : r < .008 ? 6 : 8), Math.min(b, Math.max(4, Math.ceil((R < .012 ? 10 : R < .03 ? 14 : 18) * arc / Math.PI / 2))), arc);
/** profile [[radius, z], ...] listed back (+z) to front (-z), revolved round the Z axis */
export function lathe(pts, seg = 20, crease = .6, a0 = 0, a = Math.PI * 2) {
  let R = 0; for (const p of pts) R = Math.max(R, p[0]); if (R > .001 && R < .2) seg = Math.min(seg, Math.max(3, Math.ceil(sides(R) * a / Math.PI / 2)));
  let g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(p[0], 0), -p[1])), seg, a0, a);
  g.rotateX(-Math.PI / 2); // +Y -> -Z
  return creased(g, crease);
}
/** drops empty triangles (they poison normals at a tip), then smooths across every edge flatter than the angle. Shared corners stay shared */
function creased(g, angle) {
  const p = g.attributes.position.array, u = g.attributes.uv.array, ix = g.index?.array, n = ix ? ix.length : p.length / 3, lim = Math.cos(angle), C0 = [], F = [], at = new Map(), pid = [], fan = [];
  const pos = i => { const x = Math.round(p[i * 3] * 5e4), y = Math.round(p[i * 3 + 1] * 5e4), z = Math.round(p[i * 3 + 2] * 5e4), k = (x + 131072) * 68719476736 + (y + 131072) * 262144 + z + 131072; let v = at.get(k); if (v === undefined) at.set(k, v = at.size); return v; };
  for (let t = 0; t < n; t += 3) { const a = ix ? ix[t] : t, b = ix ? ix[t + 1] : t + 1, c = ix ? ix[t + 2] : t + 2, ax = p[a * 3], ay = p[a * 3 + 1], az = p[a * 3 + 2], ux = p[b * 3] - ax, uy = p[b * 3 + 1] - ay, uz = p[b * 3 + 2] - az, vx = p[c * 3] - ax, vy = p[c * 3 + 1] - ay, vz = p[c * 3 + 2] - az; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l2 = nx * nx + ny * ny + nz * nz; if (l2 < 1e-16) continue; const l = 1 / Math.sqrt(l2), f = F.length / 3; F.push(nx * l, ny * l, nz * l); for (const i of [a, b, c]) { const q = pos(i); C0.push(i); pid.push(q); (fan[q] ||= []).push(f); } }
  const P = [], N = [], U = [], I = [], made = []; for (let k = 0; k < C0.length; k++) { const i = C0[k], q = pid[k], f = (k / 3 | 0) * 3, fx = F[f], fy = F[f + 1], fz = F[f + 2]; let x = 0, y = 0, z = 0; for (const j of fan[q]) { const a = F[j * 3], b = F[j * 3 + 1], c = F[j * 3 + 2]; if (a * fx + b * fy + c * fz > lim) { x += a; y += b; z += c; } } const l = 1 / Math.sqrt(x * x + y * y + z * z); x *= l; y *= l; z *= l;
    let v = -1; const M0 = made[q] ||= []; for (const e of M0) if (Math.abs(N[e * 3] - x) + Math.abs(N[e * 3 + 1] - y) + Math.abs(N[e * 3 + 2] - z) < .004 && Math.abs(U[e * 2] - u[i * 2]) + Math.abs(U[e * 2 + 1] - u[i * 2 + 1]) < 1e-4) { v = e; break; } if (v < 0) { v = P.length / 3; P.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); N.push(x, y, z); U.push(u[i * 2], u[i * 2 + 1]); M0.push(v); } I.push(v); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); o.setIndex(I); return o;
}
/** many indexed pieces into one */
function merge(list) {
  let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; } const o = new THREE.BufferGeometry(), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  for (const k in list[0].attributes) { const A = list[0].attributes[k], T = new A.array.constructor(nv * A.itemSize); let at = 0; for (const g of list) { T.set(g.attributes[k].array, at); at += g.attributes[k].array.length; } o.setAttribute(k, new THREE.BufferAttribute(T, A.itemSize)); }
  let v = 0, i = 0; for (const g of list) { const x = g.index && g.index.array, n = x ? x.length : g.attributes.position.count; if (x) for (let j = 0; j < n; j++) I[i++] = x[j] + v; else for (let j = 0; j < n; j++) I[i++] = j + v; v += g.attributes.position.count; } o.setIndex(new THREE.BufferAttribute(I, 1)); return o;
}
/** side profile in (forward f, up y), extruded across X by width w, centred. Points may carry a corner radius: [f, y, r] */
export function profile(pts, w, bevel = .004, holes = []) {
  const path = (P, S) => { const n = P.length; for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], r = b[2] || 0; const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), q = Math.min(r, la * .49, lc * .49); const x1 = b[0] + (a[0] - b[0]) / la * q, y1 = b[1] + (a[1] - b[1]) / la * q, x2 = b[0] + (c[0] - b[0]) / lc * q, y2 = b[1] + (c[1] - b[1]) / lc * q; i ? S.lineTo(x1, y1) : S.moveTo(x1, y1); if (q) S.quadraticCurveTo(b[0], b[1], x2, y2); } S.closePath(); return S; };
  const s = path(pts, new THREE.Shape()); holes.forEach(h => s.holes.push(path(h, new THREE.Path())));
  const g = new THREE.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 3 });
  g.translate(0, 0, -(w - bevel * 2) / 2); g.rotateY(Math.PI / 2); // x(f)-> -z, z -> x
  return creased(g, .75);
}
/** flat plate in XY facing +Z */
export function plate(shape, depth, bevel = .002, curve = 4) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: curve });
  return creased(g, .75);
}
export function rrShape(w, h, r, S = new THREE.Shape()) { const x = -w / 2, y = -h / 2; S.moveTo(x + r, y); S.lineTo(x + w - r, y); S.quadraticCurveTo(x + w, y, x + w, y + r); S.lineTo(x + w, y + h - r); S.quadraticCurveTo(x + w, y + h, x + w - r, y + h); S.lineTo(x + r, y + h); S.quadraticCurveTo(x, y + h, x, y + h - r); S.lineTo(x, y + r); S.quadraticCurveTo(x, y, x + r, y); return S; }
/** quad facing +Z showing a decal cell */
export function decal(name, w, h) {
  const g = new THREE.PlaneGeometry(w, h), [x, y, cw, ch] = DECAL[name], u = g.attributes.uv;
  for (let i = 0; i < u.count; i++) u.setXY(i, (x + u.getX(i) * cw) / 1024, 1 - (y + (1 - u.getY(i)) * ch) / 1024);
  g.userData.uv = true; return g;
}
export function decalDisc(name, r0, r1, seg = 24) {
  const g = new THREE.RingGeometry(r0, r1, seg, 1), [x, y, cw, ch] = DECAL[name], p = g.attributes.position, u = g.attributes.uv;
  for (let i = 0; i < u.count; i++) u.setXY(i, (x + (.5 + p.getX(i) / r1 * .49) * cw) / 1024, 1 - (y + (.5 - p.getY(i) / r1 * .49) * ch) / 1024);
  g.userData.uv = true; return g;
}

/** a rubber hose through points, with round ends. r: one radius or one per point. Carries aT (0..1 along it) so K.add can bend it over a chain of parts */
const Pa = new THREE.Vector3(), Pt = new THREE.Vector3(), Pn = new THREE.Vector3(), Pq = new THREE.Vector3();
export function hose(pts, r, sides = 8, per = 3, cap = 2) {
  const big = Array.isArray(r) ? Math.max(...r) : r; sides = Math.min(sides, big < .004 ? 5 : big < .008 ? 6 : 8); if (big < .005) cap = Math.min(cap, 1);
  const n = pts.length, cr = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal'), rad = t => { if (!Array.isArray(r)) return r; const f = t * (n - 1), i = Math.min(n - 2, f | 0), k = f - i, q = k * k * (3 - 2 * k); return r[i] + (r[i + 1] - r[i]) * q; };
  const N = (n - 1) * per, P = [], T = [], No = [], I = []; Pn.set(0, 1, 0); cr.getTangent(0, Pt); if (Math.abs(Pt.y) > .9) Pn.set(1, 0, 0);
  const ring = (c, tn, q, rr, t, ax) => { Pn.addScaledVector(tn, -Pn.dot(tn)).normalize(); Pq.crossVectors(tn, Pn); for (let k = 0; k <= sides; k++) { const a = k / sides * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), l = Math.hypot(1, ax); for (const w of ['x', 'y', 'z']) { P.push(c[w] + tn[w] * q + (Pn[w] * x + Pq[w] * y) * rr); No.push((Pn[w] * x + Pq[w] * y) / l + tn[w] * ax / l); } T.push(t); } };
  const end = (t, s) => { cr.getPoint(t, Pa); cr.getTangent(t, Pt); const R = rad(t); for (let j = 0; j < cap; j++) { const a = Math.PI / 2 * (s < 0 ? 1 - j / cap : (j + 1) / cap); ring(Pa, Pt, s * Math.sin(a) * R, Math.max(1e-5, Math.cos(a) * R), t, s * Math.tan(Math.min(a, 1.45))); } };
  if (cap) end(0, -1); for (let i = 0; i <= N; i++) { const t = i / N; cr.getPoint(t, Pa); cr.getTangent(t, Pt); ring(Pa, Pt, 0, rad(t), t, 0); } if (cap) end(1, 1);
  const M1 = T.length / (sides + 1); for (let i = 0; i < M1 - 1; i++) for (let k = 0; k < sides; k++) { const a = i * (sides + 1) + k, b = a + sides + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(No, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 1)); g.setIndex(I); return g;
}
/** mark a straight piece with 0..1 along one axis so it can bend like a hose */
export function along(g, axis, a, b) { const p = g.attributes.position, T = new Float32Array(p.count); for (let i = 0; i < p.count; i++) T[i] = Math.max(0, Math.min(1, (p.array[i * 3 + axis] - a) / (b - a))); g.setAttribute('aT', new THREE.BufferAttribute(T, 1)); return g; }

// ------------------------------------------------------------------ builder
const C = new THREE.Color();
export class Kit {
  constructor(skinId) {
    this.skinId = SKINS[skinId] ? skinId : 'house'; const k = this.skin = SKINS[this.skinId];
    const gold = k.pattern === 'gold', mir = k.pattern === 'mirror';
    this.F = { // finishes: [colour, gloss, metal, tex, emissive]
      skin: ['#ffffff', .9, gold ? .8 : mir ? .8 : 0, 1, 0], metal: [k.metal, 1, .72, 0, 0], accent: [k.accent, .9, 0, 0, 0], grip: [k.grip, .45, 0, 0, 0],
      brass: ['#e2961f', 1, .8, 0, 0], copper: ['#d9702c', 1, .78, 0, 0], steel: ['#d9cdb8', 1, .8, 0, 0], ink: ['#1d0f0c', .35, 0, 0, 0], ivory: ['#fff0d2', .9, 0, 0, 0], engrave: ['#e2961f', 1, .8, 0, 0], silver: [k.metal, 1, .72, 0, 0], pearl: ['#fff4e4', 1, .15, 4, 0], jade: ['#1f9a63', 1, 0, 0, 0], belly: ['#f6dfa0', .7, 0, 0, 0], hogpink: ['#ff93ad', 1, 0, 0, 0], ruby: ['#c8162c', 1, 0, 0, 0], sky: ['#1d86b8', 1, 0, 0, 0], royal: ['#5b2a86', 1, 0, 0, 0], tan: ['#c98246', .5, 0, 0, 0], white: ['#fffaf0', .5, 0, 0, .35], pupil: ['#160b09', .9, 0, 0, 0], red: ['#d8321f', .9, 0, 0, 0],
      walnut: ['#8a441f', .8, 0, 0, 0], dark: ['#4a2010', .6, 0, 0, 0], glove: ['#fff3dc', 0, 0, 6, 0], gloveD: ['#3a211a', .1, 0, 0, 0], sleeve: ['#5a1420', 0, 0, 7, 0], teal: ['#0fa3a0', .9, 0, 0, 0], pink: ['#ff7fa5', .9, 0, 0, 0], felt: ['#0c6b52', .1, 0, 0, 0],
      mustard: ['#efa52b', .9, 0, 0, 0], decal: ['#ffffff', .5, 0, 2, 0], bulb: ['#ffd98a', .5, 0, 0, 1.01], glow: ['#ffb347', 0, 0, 0, 1], glowPink: ['#ff5a8c', 0, 0, 0, 1], glowTeal: ['#2ff0e0', 0, 0, 0, 1],
    };
    this.parts = {}; this.pivots = {}; this.up = {}; this.ids = []; this.spots = {}; this.post = null; // post: matrix applied to everything added while it is set
  }
  /** a moving part is a bone: x,y,z is where it turns, parent another part it rides on */
  part(name, x = 0, y = 0, z = 0, parent = null) { this.parts[name] = this.parts[name] || []; if (!this.ids.includes(name)) this.ids.push(name); this.pivots[name] = new THREE.Vector3(x, y, z); if (this.post) this.pivots[name].applyMatrix4(this.post); this.up[name] = parent; return this; }
  /** a named place to hang things from, see BITS.md. rides on a part */
  spot(name, part, x, y, z) { const v = new THREE.Vector3(x, y, z); if (this.post) v.applyMatrix4(this.post); this.spots[name] = { part, v }; return this; }
  /** opts: tint, ao (0..1 darkening toward the underside), em, cyl [cx, cy, r] cylindrical skin mapping around Z, chain [parts] bend a hose over them */
  add(part, geo, fin = 'skin', o = {}) {
    const F = this.F[fin] ? this.F[fin] : [fin, .8, 0, o.paper ? 7 : 0, 0], X3 = o.ink ? 8 : F[3], map = F[3] === 1 || F[3] > 2 && F[3] < 6, own = geo.userData; // only the skin pattern is laid on triangle by triangle
    let g = map && geo.index ? geo.toNonIndexed() : geo; if (this.post) g.applyMatrix4(this.post);
    const n = g.attributes.position.count, P = g.attributes.position, N = g.attributes.normal, Na = N.array, col = new Float32Array(n * 3), f = new Float32Array(n * 4);
    let uv = g.attributes.uv; if (!uv || (X3 === 6 || X3 === 8) && !own.sculpt) { uv = new THREE.BufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('uv', uv); }
    C.set(F[0]); if (o.tint) C.multiplyScalar(o.tint);
    const ao = X3 > 5 ? 0 : o.ao ?? .3, em = o.em ?? F[4], gl = o.gloss ?? F[1], me0 = o.metal ?? F[2], { r, g: gr, b: bl } = C;
    for (let i = 0; i < n; i++) { const s = 1 - ao * (.5 - .5 * Na[i * 3 + 1]); col[i * 3] = r * s; col[i * 3 + 1] = gr * s; col[i * 3 + 2] = bl * s; f[i * 4] = gl; f[i * 4 + 1] = me0; f[i * 4 + 2] = X3; f[i * 4 + 3] = em; }
    if (map) for (let i = 0; i < n; i += 3) {
      if (o.cyl) {
        const [cx, cy, r] = o.cyl, rep = Math.max(1, Math.round(Math.PI * 2 * r / TILE * 2) / 2); let a0 = 0;
        for (let k = 0; k < 3; k++) { let a = Math.atan2(P.getY(i + k) - cy, P.getX(i + k) - cx) / (Math.PI * 2) + .25; if (k && a - a0 > .5) a--; else if (k && a - a0 < -.5) a++; if (!k) a0 = a; uv.setXY(i + k, P.getZ(i + k) / TILE, a * rep); }
      } else {
        const nx = Math.abs(N.getX(i) + N.getX(i + 1) + N.getX(i + 2)), ny = Math.abs(N.getY(i) + N.getY(i + 1) + N.getY(i + 2)), nz = Math.abs(N.getZ(i) + N.getZ(i + 1) + N.getZ(i + 2));
        for (let k = 0; k < 3; k++) { const x = P.getX(i + k), y = P.getY(i + k), z = P.getZ(i + k); if (nx >= ny && nx >= nz) uv.setXY(i + k, z / TILE, y / TILE); else if (ny >= nz) uv.setXY(i + k, z / TILE, x / TILE + .3); else uv.setXY(i + k, x / TILE, y / TILE); }
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aFin', new THREE.BufferAttribute(f, 4));
    if (!this.ids.includes(part)) this.part(part); const si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), T = g.attributes.aT, ch = o.chain && T ? o.chain.map(c => { if (!this.ids.includes(c)) throw new Error('no part ' + c); return this.ids.indexOf(c); }) : null, me = this.ids.indexOf(part);
    for (let i = 0; i < n; i++) if (ch) { const f = T.getX(i) * (ch.length - 1), a = Math.min(ch.length - 2, f | 0); let k = f - a; k = k * k * (3 - 2 * k); si[i * 4] = ch[a]; si[i * 4 + 1] = ch[a + 1]; sw[i * 4] = 1 - k; sw[i * 4 + 1] = k; } else { si[i * 4] = me; sw[i * 4] = 1; }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color', 'aFin', 'skinIndex', 'skinWeight'].includes(k)) g.deleteAttribute(k);
    g.morphAttributes = {}; g.userData = {};
    (this.parts[part] || (this.part(part), this.parts[part])).push(g); return this;
  }
  mesh(name, mat) {
    const list = this.parts[name]; if (!list || !list.length) return null;
    const g = merge(list), p = this.pivots[name]; g.translate(-p.x, -p.y, -p.z); list.forEach(x => x.dispose());
    const m = new THREE.Mesh(g, mat); m.position.copy(p); m.name = name; m.frustumCulled = false; return m;
  }
  /** the live weapon: every part a bone of one mesh, so any number of moving bits is one draw call. Returns { mesh, p } with p[name] a bone */
  rigged(mat, skip = []) {
    const all = [], p = {}, bones = [], inv = []; for (const n of this.ids) { if (!skip.includes(n)) all.push(...(this.parts[n] || [])); const b = p[n] = new THREE.Bone(), v = this.pivots[n]; b.name = n; b.position.copy(v); bones.push(b); inv.push(new THREE.Matrix4().makeTranslation(-v.x, -v.y, -v.z)); b.updateMatrix = hide; }
    const g = merge(all); all.forEach(x => x.dispose()); const m = new THREE.SkinnedMesh(g, mat), top = []; m.name = 'gun'; m.frustumCulled = false; for (const n of this.ids) { const u = p[this.up[n]]; if (u) { p[n].position.sub(this.pivots[this.up[n]]); u.add(p[n]); } else top.push(p[n]); }
    m.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4()); return { mesh: m, p, top };
  }
  /** everything merged into one static mesh (display models) */
  flat(mat, skip = []) { const all = []; for (const k in this.parts) if (!skip.includes(k)) all.push(...this.parts[k]); const g = merge(all); all.forEach(x => x.dispose()); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); return new THREE.Mesh(g, mat); }
}
function hide() { if (this.visible) this.matrix.compose(this.position, this.quaternion, this.scale); else this.matrix.makeScale(0, 0, 0).setPosition(this.position); this.matrixWorldNeedsUpdate = true; } // a bone has no visible flag of its own
