// Geometry kit + the one "lounge lacquer" material every weapon, hand and pickup shares.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SKINS } from '../config.js';
import { getSkinTexture, getDecals, DECAL } from './skins.js';

export const TILE = .17; // metres covered by one skin tile
export const shared = { uTime: { value: 0 }, uHot: { value: 0 } }; // global clocks: bulb chase, lava, LOADED mode

// ------------------------------------------------------------------ material
// aFin = (gloss 0..1, metal 0..1, texture 0 none / 1 skin / 2 decals, emissive; >1 = marquee bulb with phase)
const mats = new Map();
export function loungeMaterial(skinId = 'house', { fog = false, side = THREE.FrontSide } = {}) {
  const key = skinId + fog + side; if (mats.has(key)) return mats.get(key);
  const pat = (SKINS[skinId] || SKINS.house).pattern;
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, fog, side });
  const uni = { uSkin: { value: getSkinTexture(skinId) }, uDecal: { value: getDecals() }, uLava: { value: pat === 'lava' ? 1 : 0 }, uMirror: { value: pat === 'mirror' ? 1 : 0 }, uTime: shared.uTime, uHot: shared.uHot };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFin; varying vec4 vFin; varying vec2 vSk;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vFin = aFin; vSk = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vFin; varying vec2 vSk; uniform sampler2D uSkin, uDecal; uniform float uLava, uMirror, uTime, uHot;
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
        diffuseColor.rgb *= mix(mix(vec3(1.), sk, isSkin), dc, step(1.5, vFin.z));`)
      .replace('#include <opaque_fragment>', `
        vec3 V = normalize(vViewPosition), N = normal;
        if (uMirror * isSkin > .5) { vec2 q = floor(vSk * 16.); vec3 h = fract(sin(vec3(dot(q, vec2(12.98,78.2)), dot(q, vec2(39.3,11.1)), dot(q, vec2(73.1,52.2)))) * 43758.5) - .5; N = normalize(N + h * .75); }
        vec3 R = reflect(-V, N); float nv = clamp(dot(N, V), 0., 1.);
        float lit = clamp(dot(outgoingLight, vec3(.33)) / max(dot(diffuseColor.rgb, vec3(.33)), .04), 0., 1.15);
        vec3 E = loungeEnv(R); float fr = pow(1. - nv, 4.);
        float gl = vFin.x, me = vFin.y;
        outgoingLight = mix(outgoingLight, outgoingLight * .30 + diffuseColor.rgb * E * 1.5 * lit, me);
        outgoingLight += (1. - me) * gl * lit * (E * (.045 + .5 * fr) + vec3(1.,.93,.8) * .42 * smoothstep(.40,.50,R.y) * smoothstep(.72,.62,R.y) * smoothstep(.6,.45,abs(R.x+.18)));
        if (uMirror * isSkin > .5) { vec2 q = floor(vSk * 16.); float tw = fract(sin(dot(q, vec2(27.1, 91.7))) * 4358.5); outgoingLight += vec3(1.,.95,.85) * smoothstep(.93, 1., sin(uTime * 2.2 + tw * 40.) ) * .8 * step(.55, tw); }
        if (uLava * isSkin > .5) { float hot = smoothstep(.45, .95, sk.r) ; outgoingLight += sk * hot * (.75 + .45 * sin(uTime * 2.4 + vSk.x * 7. + vSk.y * 5.) + uHot * .5); }
        float em = vFin.w;
        if (em > 1.) { float ph = em - 1.; float chase = step(.34, fract(uTime * mix(1.3, 5., uHot) + ph * 2.7333)); outgoingLight = mix(vec3(.80,.27,.03), vec3(1.,.70,.24), chase) * mix(.72, 1., nv); outgoingLight += vec3(.5,.5,.4) * chase * smoothstep(.62, .95, nv); }
        else outgoingLight = mix(outgoingLight, diffuseColor.rgb * (1.05 + .25 * uHot) + .12 * E * gl, em);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'lounge1';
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
export const box = (w, h, d, r = .006, s = 1) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const hardBox = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const ball = (r, w = 10, h = 7) => new THREE.SphereGeometry(r, w, h);
export const cap = (r, l, s = 8, c = 2) => new THREE.CapsuleGeometry(r, l, c, s, 1);
export const torus = (R, r, a = 8, b = 20, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, a, b, arc);
/** profile [[radius, z], ...] listed back (+z) to front (-z), revolved round the Z axis */
export function lathe(pts, seg = 20, crease = .6, a0 = 0, a = Math.PI * 2) {
  let g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(p[0], 0), -p[1])), seg, a0, a);
  g.rotateX(-Math.PI / 2); // +Y -> -Z
  return toCreasedNormals(clean(g), crease);
}
function clean(g) { // drop zero-area triangles so tips do not poison normals
  g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, u = g.attributes.uv, P = [], U = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); if (V1.subVectors(b, a).cross(V2.subVectors(c, a)).lengthSq() < 1e-16) continue; for (let k = 0; k < 3; k++) { P.push(p.getX(i + k), p.getY(i + k), p.getZ(i + k)); U.push(u.getX(i + k), u.getY(i + k)); } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); o.computeVertexNormals(); return o;
}
/** side profile in (forward f, up y), extruded across X by width w, centred. Points may carry a corner radius: [f, y, r] */
export function profile(pts, w, bevel = .004, holes = []) {
  const path = (P, S) => { const n = P.length; for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], r = b[2] || 0; const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), q = Math.min(r, la * .49, lc * .49); const x1 = b[0] + (a[0] - b[0]) / la * q, y1 = b[1] + (a[1] - b[1]) / la * q, x2 = b[0] + (c[0] - b[0]) / lc * q, y2 = b[1] + (c[1] - b[1]) / lc * q; i ? S.lineTo(x1, y1) : S.moveTo(x1, y1); if (q) S.quadraticCurveTo(b[0], b[1], x2, y2); } S.closePath(); return S; };
  const s = path(pts, new THREE.Shape()); holes.forEach(h => s.holes.push(path(h, new THREE.Path())));
  const g = new THREE.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 3 });
  g.translate(0, 0, -(w - bevel * 2) / 2); g.rotateY(Math.PI / 2); // x(f)-> -z, z -> x
  return toCreasedNormals(clean(g), .75);
}
/** flat plate in XY facing +Z */
export function plate(shape, depth, bevel = .002, curve = 4) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: curve });
  return toCreasedNormals(clean(g), .75);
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

// ------------------------------------------------------------------ builder
const C = new THREE.Color();
export class Kit {
  constructor(skinId) {
    this.skinId = SKINS[skinId] ? skinId : 'house'; const k = this.skin = SKINS[this.skinId];
    const gold = k.pattern === 'gold', mir = k.pattern === 'mirror';
    this.F = { // finishes: [colour, gloss, metal, tex, emissive]
      skin: ['#ffffff', .9, gold ? .8 : mir ? .8 : 0, 1, 0], metal: [k.metal, 1, .72, 0, 0], accent: [k.accent, .9, 0, 0, 0], grip: [k.grip, .45, 0, 0, 0],
      brass: ['#e0a03a', 1, .8, 0, 0], copper: ['#e07a3c', 1, .78, 0, 0], steel: ['#d9cdb8', 1, .8, 0, 0], ink: ['#1d0f0c', .35, 0, 0, 0], ivory: ['#fff0d2', .9, 0, 0, 0], red: ['#d8321f', .9, 0, 0, 0],
      walnut: ['#8a441f', .8, 0, 0, 0], dark: ['#4a2010', .6, 0, 0, 0], glove: ['#fff0d2', .15, 0, 0, 0], gloveD: ['#e3c79a', .1, 0, 0, 0], sleeve: ['#5a1420', .25, 0, 0, 0], teal: ['#0fa3a0', .9, 0, 0, 0], pink: ['#ff7fa5', .9, 0, 0, 0], felt: ['#0c6b52', .1, 0, 0, 0],
      mustard: ['#f3b63a', .9, 0, 0, 0], decal: ['#ffffff', .5, 0, 2, 0], bulb: ['#ffd98a', .5, 0, 0, 1.01], glow: ['#ffb347', 0, 0, 0, 1], glowPink: ['#ff5a8c', 0, 0, 0, 1], glowTeal: ['#2ff0e0', 0, 0, 0, 1],
    };
    this.parts = {}; this.pivots = {}; this.post = null; // post: matrix applied to everything added while it is set
  }
  part(name, x = 0, y = 0, z = 0) { this.parts[name] = this.parts[name] || []; this.pivots[name] = new THREE.Vector3(x, y, z); if (this.post) this.pivots[name].applyMatrix4(this.post); return this; }
  /** opts: tint, ao (0..1 darkening toward the underside), em, cyl [cx, cy, r] cylindrical skin mapping around Z */
  add(part, geo, fin = 'skin', o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo; if (this.post) g.applyMatrix4(this.post); const F = this.F[fin] || [fin, .8, 0, 0, 0];
    const n = g.attributes.position.count, P = g.attributes.position, N = g.attributes.normal, col = new Float32Array(n * 3), f = new Float32Array(n * 4);
    let uv = g.attributes.uv; if (!uv) { uv = new THREE.BufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('uv', uv); }
    C.set(F[0]); if (o.tint) C.multiplyScalar(o.tint);
    const ao = o.ao ?? .3, em = o.em ?? F[4];
    for (let i = 0; i < n; i++) {
      const s = 1 - ao * (.5 - .5 * N.getY(i)); col[i * 3] = C.r * s; col[i * 3 + 1] = C.g * s; col[i * 3 + 2] = C.b * s;
      f[i * 4] = o.gloss ?? F[1]; f[i * 4 + 1] = o.metal ?? F[2]; f[i * 4 + 2] = F[3]; f[i * 4 + 3] = em;
    }
    if (F[3] === 1) for (let i = 0; i < n; i += 3) {
      if (o.cyl) {
        const [cx, cy, r] = o.cyl, rep = Math.max(1, Math.round(Math.PI * 2 * r / TILE * 2) / 2); let a0 = 0;
        for (let k = 0; k < 3; k++) { let a = Math.atan2(P.getY(i + k) - cy, P.getX(i + k) - cx) / (Math.PI * 2) + .25; if (k && a - a0 > .5) a--; else if (k && a - a0 < -.5) a++; if (!k) a0 = a; uv.setXY(i + k, P.getZ(i + k) / TILE, a * rep); }
      } else {
        const nx = Math.abs(N.getX(i) + N.getX(i + 1) + N.getX(i + 2)), ny = Math.abs(N.getY(i) + N.getY(i + 1) + N.getY(i + 2)), nz = Math.abs(N.getZ(i) + N.getZ(i + 1) + N.getZ(i + 2));
        for (let k = 0; k < 3; k++) { const x = P.getX(i + k), y = P.getY(i + k), z = P.getZ(i + k); if (nx >= ny && nx >= nz) uv.setXY(i + k, z / TILE, y / TILE); else if (ny >= nz) uv.setXY(i + k, z / TILE, x / TILE + .3); else uv.setXY(i + k, x / TILE, y / TILE); }
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aFin', new THREE.BufferAttribute(f, 4));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color', 'aFin'].includes(k)) g.deleteAttribute(k);
    g.morphAttributes = {}; g.userData = {};
    (this.parts[part] || (this.part(part), this.parts[part])).push(g); return this;
  }
  mesh(name, mat) {
    const list = this.parts[name]; if (!list || !list.length) return null;
    const g = mergeGeometries(list), p = this.pivots[name]; g.translate(-p.x, -p.y, -p.z); list.forEach(x => x.dispose());
    const m = new THREE.Mesh(g, mat); m.position.copy(p); m.name = name; m.frustumCulled = false; return m;
  }
  /** everything merged into one static mesh (display models) */
  flat(mat, skip = []) { const all = []; for (const k in this.parts) if (!skip.includes(k)) all.push(...this.parts[k]); const g = mergeGeometries(all); all.forEach(x => x.dispose()); return new THREE.Mesh(g, mat); }
}
