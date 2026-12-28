// World-building kit: batches everything into a few meshes, bakes painted light into vertices,
// paints a floor lightmap with real lamp shadows, and owns the shared shaders.
import * as THREE from 'three';

// ------------------------------------------------------------------ colour helpers
const linCache = new Map();
const tmpC = new THREE.Color();
export function lin(c) {
  if (typeof c !== 'string') return c;
  let v = linCache.get(c);
  if (!v) { tmpC.set(c); v = [tmpC.r, tmpC.g, tmpC.b]; linCache.set(c, v); }
  return v;
}
export const mix = (a, b, t) => { a = lin(a); b = lin(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
export const mul = (a, k) => { a = lin(a); return [a[0] * k, a[1] * k, a[2] * k]; };
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
const sstep = (a, b, x) => { x = clamp01((x - a) / (b - a)); return x * x * (3 - 2 * x); };

// ------------------------------------------------------------------ shaders
const UBER_V = /* glsl */`
attribute vec4 aN; attribute vec4 aC;
#ifndef FLOOR
attribute vec4 aL; varying vec4 vL;
#endif
#ifdef RIG
attribute float aB; uniform mat4 uBone[RIG];
#endif
varying vec4 vC; varying vec4 vN; varying vec3 vW;
#ifdef MAP
varying vec2 vUv; uniform vec2 uScroll;
#endif
#include <fog_pars_vertex>
void main(){
  #ifdef RIG
  mat4 mm = uBone[int(aB + .5)];
  #else
  mat4 mm = modelMatrix;
  #endif
  vec4 w = mm * vec4(position,1.);
  vW = w.xyz; vC = vec4(aC.rgb*aC.rgb, aC.a);
  vN = vec4(mat3(mm)*aN.xyz, aN.w);
  #ifndef FLOOR
  vL = vec4(aL.rgb*aL.rgb*3., aL.a);
  #endif
  #ifdef MAP
  vUv = uv + uScroll;
  #endif
  vec4 mvPosition = viewMatrix * w;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const UBER_F = /* glsl */`
varying vec4 vC; varying vec4 vN; varying vec3 vW;
uniform vec3 uAmb, uKey; uniform float uGlow;
#ifdef WATER
uniform float uTime;
#endif
#ifdef FLOOR
uniform sampler2D uLight, uAO; uniform vec2 uLm; uniform vec4 uLa;
#else
varying vec4 vL;
#endif
#ifdef MAP
varying vec2 vUv; uniform sampler2D uMap;
#endif
#include <common>
#include <fog_pars_fragment>
void main(){
  vec3 alb = vC.rgb; float glow = max(vC.a,0.);
  #ifdef MAP
  vec4 tx = texture2D(uMap, vUv); alb *= tx.rgb;
  #ifdef CUT
  if (tx.a < .5) discard;
  #endif
  #endif
  #ifdef FLOOR
  vec2 lu = vec2((vW.x-uLa.x)*uLa.z+.5, .5 - (vW.z-uLa.y)*uLa.w);
  vec3 lit = uAmb*texture2D(uAO, lu).g + uKey*texture2D(uLight, lu).rgb*uLm.y;
  #else
  vec3 lit = uAmb*vL.a + uKey*vL.rgb;
  #endif
  #ifdef WATER
  { // light through moving water
    vec2 q = vW.xz*.62 + vec2(vW.y*.45, -vW.y*.3); q += .35*vec2(sin(q.y*1.9 + uTime*.7), sin(q.x*1.7 - uTime*.6));
    float a = abs(sin(q.x*2.1 + uTime*.5 + sin(q.y*1.3)*1.1)), b = abs(sin(q.y*2.3 - uTime*.45 + sin(q.x*1.1)*1.2)), k = 1. - smoothstep(.0, .34, min(a, b));
    lit += vec3(.20,.62,.60)*k*k*(.45 + .55*clamp(vN.y,0.,1.))*uAmb;
  }
  #endif
  vec3 col = alb*lit;
  float g = vN.w;
  if (g > .01) {
    vec3 V = normalize(cameraPosition - vW), N = normalize(vN.xyz), R = reflect(-V, N);
    float h = R.y + .12*sin(R.x*5. + R.z*3.);
    float e = .30 + .75*smoothstep(-.3,.12,h) - .5*smoothstep(.18,.4,h) + 1.25*smoothstep(.52,.72,h);
    float f = 1. - max(dot(N,V),0.); f *= f*f;
    col = mix(col, alb*lit*e*1.35, g) + lit*(f*.22 + .16*smoothstep(.8,.95,h))*g;
  }
  col = mix(col, alb*uGlow, glow);
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

// Marquee bulbs and lamp halos: one instanced quad each, premultiplied so the glass is solid and the halo is additive.
const BULB_V = /* glsl */`
attribute vec4 iP; attribute vec4 iC; attribute vec4 iA; // iA: phase, mode(0 steady 1 chase 2 twinkle 3 halo), group, haloScale
uniform float uChase, uTime, uPulse, uBulb; uniform float uGroup[8];
varying vec2 vQ; varying vec3 vCol; varying float vOn; varying float vCore; varying float vHs; varying float vFogK;
uniform float uFogN, uFogF;
void main(){
  vec4 mv = modelViewMatrix * vec4(iP.xyz,1.);
  float on = 1.;
  if (iA.y > .5 && iA.y < 1.5) on = smoothstep(.0,.08,fract(iA.x - uChase))*(1.-smoothstep(.40,.52,fract(iA.x - uChase)));
  else if (iA.y > 1.5 && iA.y < 2.5) on = .55 + .45*sin(uTime*(2.+3.*fract(iA.x*7.31)) + iA.x*40.);
  else if (iA.y > 2.5) on = .96 + .04*sin(uTime*1.7 + iA.x*30.);
  on = mix(on, 1., clamp(uPulse,0.,1.));
  int gi = int(iA.z + .5);
  float gm = uGroup[gi];
  vOn = on*gm*uBulb*(1.+uPulse*.8);
  vCore = iA.y > 2.5 ? 0. : 1.;
  vHs = iA.w;
  vCol = iC.rgb;
  vQ = position.xy;
  if (vCore < .5) vOn *= smoothstep(.7, 2.6, length(mv.xyz)/iP.w);
  mv.xyz += normalize(-mv.xyz)*iP.w*(vCore > .5 ? .6 : 1.);
  mv.xy += position.xy*iP.w*iA.w;
  vFogK = 1. - smoothstep(uFogN, uFogF, -mv.z)*.7;
  gl_Position = projectionMatrix*mv;
}`;
const BULB_F = /* glsl */`
varying vec2 vQ; varying vec3 vCol; varying float vOn; varying float vCore; varying float vHs; varying float vFogK;
#include <common>
void main(){
  float r = length(vQ); if (r > 1.) discard;
  float rc = r*vHs;
  float h = 1.-r; h = h*h*h;
  vec3 halo = vCol*h*(vCore>.5 ? .55 : .5)*vOn;
  float core = vCore*(1.-smoothstep(.86,1.,rc));
  vec3 off = vCol*.20*(1.1-.5*rc) + .12*(1.-smoothstep(.0,.35,length(vQ*vHs-vec2(-.35,.4))));
  vec3 lit = mix(vCol, vec3(1.,.93,.74), .75*(1.-smoothstep(.15,.95,rc)))*1.1;
  vec3 c = mix(off, lit, clamp(vOn,0.,1.));
  gl_FragColor = vec4(c*core + halo*(1.-core), core);
  gl_FragColor.rgb *= vFogK;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const SHAFT_V = /* glsl */`attribute vec4 aC; varying vec4 vC; void main(){ vC=aC; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);} `;
const SHAFT_F = /* glsl */`varying vec4 vC; uniform float uShaft; uniform vec3 uKey;
#include <common>
void main(){ gl_FragColor=vec4(vC.rgb*vC.a*vC.a*uShaft*uKey,1.);
#include <colorspace_fragment>
}`;

// ------------------------------------------------------------------ geometry
// Chamfered box with face normals at the corners so the bevel shades like a rounded edge. 24 verts, 44 tris.
const bevelCache = new Map();
export function bevelBox(w, h, d, b) {
  b = Math.min(b, w * .49, h * .49, d * .49);
  const key = `${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)},${b.toFixed(3)}`;
  let g = bevelCache.get(key); if (g) return g;
  const H = [w / 2, h / 2, d / 2], pos = [], nor = [], idx = [];
  const S = c => [c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1];
  for (let c = 0; c < 8; c++) for (let a = 0; a < 3; a++) {
    const s = S(c), n = [0, 0, 0]; n[a] = s[a];
    for (let k = 0; k < 3; k++) pos.push(s[k] * (H[k] - (k === a ? 0 : b)));
    const t = .22, l = Math.hypot(1, t, t); for (let k = 0; k < 3; k++) nor.push((k === a ? s[k] : s[k] * t) / l);
  }
  const P = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  const tri = (i, j, k) => {
    const A = P(i), B = P(j), C = P(k), u = B.map((v, q) => v - A[q]), v = C.map((z, q) => z - A[q]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const o = [0, 1, 2].map(q => (nor[i * 3 + q] + nor[j * 3 + q] + nor[k * 3 + q]));
    if (n[0] * o[0] + n[1] * o[1] + n[2] * o[2] > 0) idx.push(i, j, k); else idx.push(i, k, j);
  };
  for (let a = 0; a < 3; a++) for (const s of [0, 1]) {
    const u = (a + 1) % 3, v = (a + 2) % 3, q = (x, y) => ((s << a) | (x << u) | (y << v)) * 3 + a;
    tri(q(0, 0), q(1, 0), q(1, 1)); tri(q(0, 0), q(1, 1), q(0, 1));
  }
  for (let e = 0; e < 3; e++) { const a = (e + 1) % 3, c = (e + 2) % 3;
    for (const sa of [0, 1]) for (const sc of [0, 1]) {
      const c0 = (sa << a) | (sc << c), c1 = c0 | (1 << e);
      tri(c0 * 3 + a, c1 * 3 + a, c1 * 3 + c); tri(c0 * 3 + a, c1 * 3 + c, c0 * 3 + c);
    } }
  for (let c = 0; c < 8; c++) tri(c * 3, c * 3 + 1, c * 3 + 2);
  g = { pos, nor, idx, uv: null }; bevelCache.set(key, g); return g;
}
const geoCache = new Map();
function fromThree(g) {
  const o = { pos: g.attributes.position.array, nor: g.attributes.normal.array, uv: g.attributes.uv ? g.attributes.uv.array : null,
    idx: g.index ? g.index.array : null };
  g.dispose(); return o;
}
export function cached(key, make) { let g = geoCache.get(key); if (!g) { g = fromThree(make()); geoCache.set(key, g); } return g; }
export const three = g => fromThree(g);

// ------------------------------------------------------------------ Kit
const V0 = new THREE.Vector3(0, 0, 0), M = new THREE.Matrix4(), N3 = new THREE.Matrix3(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3();

export class Kit {
  constructor({ quality = 'high', half = 18, wallH = 10 } = {}) {
    this.low = quality === 'low';
    this.half = half; this.wallH = wallH;
    this.batches = new Map(); this.cur = 'solid';
    this.stack = [new THREE.Matrix4()];
    this.colliders = []; this.lamps = []; this.bulbs = []; this.shafts = []; this.textures = []; this.materials = []; this.geometries = [];
    this.reacts = []; this.movers = []; this.water = false; // see live.js
    this.area = null; this.zoneAt = null; // levels: {minX,maxX,minZ,maxZ} and (x,z) => zone 0..3, set by world.js before build()
    this.sun = null; this.white = .3; this.group = new THREE.Group();
    this.aoTop = [4, 9, .3]; // ambient falls off with height: from, to, amount
    this.uniforms = {
      uAmb: { value: new THREE.Color(1, 1, 1) }, uKey: { value: new THREE.Color(1, 1, 1) }, uGlow: { value: 1 },
      uTime: { value: 0 }, uChase: { value: 0 }, uPulse: { value: 0 }, uBulb: { value: 1 }, uGroup: { value: [1, 1, 1, 1, 1, 1, 1, 1] },
      uFogN: { value: 30 }, uFogF: { value: 80 }, uShaft: { value: 1 },
    };
    this.batch('solid');
  }
  // --- batches
  batch(name, { map = null, floor = false, side = THREE.FrontSide, origin = null, ry = 0, cut = false, parent = null, noFog = false, scroll = null, still = false, glowU = null, zone = null, rig = false } = {}) {
    if (!this.batches.has(name)) this.batches.set(name, { name, map, floor, side, cut, parent, noFog, scroll, still, glowU, zone, rig, pos: [], nor: [], col: [], uv: [], idx: [],
      matrix: origin ? new THREE.Matrix4().makeRotationY(ry).setPosition(origin[0], origin[1], origin[2]) : new THREE.Matrix4(), origin, ry });
    return this;
  }
  // things you can shoot. fn draws it; whatever it adds to the big batches is remembered, so it can go dark, flash or vanish without a mesh of its own
  react(kind, x, y, z, r, fn, o = {}) {
    if (this.batches.get(this.cur).origin || this._re) { fn(this); return this; } this._re = true; const was = new Map(), nb = this.bulbs.length; for (const b of this.batches.values()) was.set(b.name, b.pos.length / 3); fn(this); this._re = false;
    const parts = []; for (const b of this.batches.values()) { const a = was.get(b.name) || 0, e = b.pos.length / 3; if (e > a) parts.push([b.name, a, e]); } V1.set(x, y, z).applyMatrix4(this.top);
    this.reacts.push({ kind, x: V1.x, y: V1.y, z: V1.z, r, parts, bulbs: [nb, this.bulbs.length], off: 0, ...o }); return this;
  }
  // a small thing that moves by itself and can be shot off: ducks on a belt
  target(kind, name, x, y, z, r, fn, o = {}) { this.batch(name, { rig: true, origin: [x, y, z], ry: o.ry || 0, zone: o.zone ?? null }); this.use(name, () => fn(this)); this.reacts.push({ kind, x, y, z, r, parts: [], bulbs: [0, 0], off: 0, mesh: name, ...o }); return this; }
  // a set piece that moves and that you can stand on or hide behind. path(t, o) fills o.x o.y o.z (offset) and o.ry. sweep: how far its boxes ever get, [x0, y0, z0, x1, y1, z1]
  mover(name, x, y, z, path, sweep, fn, o = {}) {
    this.batch(name, { origin: [x, y, z], rig: true, ...o }); const m = { name, x, y, z, path, box: [], src: [] };
    this.use(name, () => fn(this, (a, b, c, w, h, d, q = {}) => { this.solid(x + a, y + b, z + c, w, h, d, { noShadow: true, ...q }); const s = this.colliders[this.colliders.length - 1]; s.mv = m; const [x0, y0, z0, x1, y1, z1] = sweep; s.sw = { minX: s.minX + x0, minY: s.minY + y0, minZ: s.minZ + z0, maxX: s.maxX + x1, maxY: s.maxY + y1, maxZ: s.maxZ + z1 }; }));
    this.movers.push(m); return this;
  }
  use(name, fn) { const p = this.cur; this.cur = name; fn(this); this.cur = p; return this; }
  // --- transform stack
  at(x, y, z, ry, fn, sx = 1) {
    const top = this.stack[this.stack.length - 1];
    M.makeRotationY(ry || 0).setPosition(x, y, z); if (sx !== 1) M.scale(V1.set(sx, sx, sx));
    this.stack.push(new THREE.Matrix4().multiplyMatrices(top, M)); fn(this); this.stack.pop(); return this;
  }
  get top() { return this.stack[this.stack.length - 1]; }
  // --- raw add. o: {x,y,z, rx,ry,rz, sx,sy,sz, glow, gloss, uv(fn), smoothY}
  add(g, x, y, z, c, o = {}) {
    const b = this.batches.get(this.cur), base = b.pos.length / 3;
    EU.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); Q.setFromEuler(EU);
    const s = o.s || 1;
    M.compose(V1.set(x, y, z), Q, V2.set(s * (o.sx || 1), s * (o.sy || 1), s * (o.sz || 1))).premultiply(this.top);
    N3.getNormalMatrix(M);
    const n = g.pos.length / 3, fn = typeof c === 'function', grad = Array.isArray(c) && typeof c[0] !== 'number';
    let lo = 0, hi = 1, c0, c1;
    if (grad) { lo = 1e9; hi = -1e9; for (let i = 1; i < g.pos.length; i += 3) { lo = Math.min(lo, g.pos[i]); hi = Math.max(hi, g.pos[i]); } c0 = lin(c[0]); c1 = lin(c[1]); }
    const flat = !fn && !grad ? lin(c) : null, glow = o.glow || 0, gloss = o.gloss || 0;
    for (let i = 0; i < n; i++) {
      const px = g.pos[i * 3], py = g.pos[i * 3 + 1], pz = g.pos[i * 3 + 2];
      V1.set(px, py, pz).applyMatrix4(M); b.pos.push(V1.x, V1.y, V1.z);
      const nx = g.nor[i * 3], ny = g.nor[i * 3 + 1], nz = g.nor[i * 3 + 2];
      V2.set(nx, ny, nz).applyMatrix3(N3).normalize(); b.nor.push(V2.x, V2.y, V2.z, gloss);
      let k = flat;
      if (fn) k = lin(c(px, py, pz, nx, ny, nz)); else if (grad) k = mix(c0, c1, (py - lo) / (hi - lo || 1));
      b.col.push(k[0], k[1], k[2], k.length > 3 ? k[3] : glow);
      if (b.map) { if (o.uv) { const q = o.uv(px, py, pz, nx, ny, nz, g.uv ? g.uv[i * 2] : 0, g.uv ? g.uv[i * 2 + 1] : 0); b.uv.push(q[0], q[1]); } else b.uv.push(g.uv ? g.uv[i * 2] : 0, g.uv ? g.uv[i * 2 + 1] : 0); }
    }
    if (g.idx) for (let i = 0; i < g.idx.length; i++) b.idx.push(base + g.idx[i]); else for (let i = 0; i < n; i++) b.idx.push(base + i);
    return this;
  }
  seg(n) { return this.low && n > 8 ? Math.max(8, Math.round(n * .62)) : n; }
  // --- primitives. y is always the BOTTOM of the piece
  box(x, y, z, w, h, d, c, o = {}) { const b = o.b === undefined ? .04 : o.b, plain = b <= .015 || (b <= .03 && Math.max(w, h, d) < .45) || (this.low && b <= .05);
    return this.add(plain ? cached(`bx${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)) : bevelBox(w, h, d, b), x, y + h / 2, z, c, o); }
  slab(x, y, z, w, h, d, c, o = {}) { // subdivided plain box, for large lit surfaces
    const q = o.q || 1.5, sx = Math.max(1, Math.round(w / q)), sy = Math.max(1, Math.round(h / q)), sz = Math.max(1, Math.round(d / q));
    return this.add(cached(`sl${w},${h},${d},${sx},${sy},${sz}`, () => new THREE.BoxGeometry(w, h, d, sx, sy, sz)), x, y + h / 2, z, c, o); }
  cyl(x, y, z, r, h, c, o = {}) { const seg = this.seg(o.seg || 16), rt = o.rt === undefined ? r : o.rt, hs = o.hs || 1;
    return this.add(cached(`cy${r},${rt},${h},${seg},${hs},${!!o.open}`, () => new THREE.CylinderGeometry(rt, r, h, seg, hs, !!o.open)), x, y + (o.mid ? 0 : h / 2), z, c, o); }
  // drum: cylinder with rounded edges via lathe
  drum(x, y, z, r, h, c, o = {}) { const b = Math.min(o.b === undefined ? .05 : o.b, h * .45, r * .5), rt = o.rt === undefined ? r : o.rt;
    return this.lathe(x, y, z, [[r - b, 0], [r, b], [rt, h - b], [rt - b, h], [0, h]], c, o); }
  lathe(x, y, z, pts, c, o = {}) { const seg = this.seg(o.seg || 16);
    return this.add(cached('la' + seg + pts.join(';') + (o.arc || ''), () => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(p[0], 0), p[1])), seg, 0, o.arc || Math.PI * 2); return g; }), x, y, z, c, o); }
  ball(x, y, z, r, c, o = {}) { const a = this.seg(o.seg || 12), b = o.vseg || 7;
    return this.add(cached(`sp${a},${b}`, () => new THREE.SphereGeometry(1, a, b)), x, y, z, c, { ...o, s: r }); }
  torus(x, y, z, R, r, c, o = {}) { const a = this.seg(o.seg || 24), b = o.tseg || 6, arc = o.arc || Math.PI * 2;
    return this.add(cached(`to${R},${r},${a},${b},${arc}`, () => { const g = new THREE.TorusGeometry(R, r, b, a, arc); if (!o.stand) g.rotateX(Math.PI / 2); return g; }), x, y, z, c, o); }
  tube(pts, r, c, o = {}) { const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
    return this.add(three(new THREE.TubeGeometry(curve, o.n || pts.length * 3, r, o.seg || 6, false)), 0, 0, 0, c, o); }
  extrude(shape, depth, x, y, z, c, o = {}) { const b = o.bevel || 0;
    return this.add(three(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: o.curve || 6 })), x, y, z, c, o); }
  // quad grid: origin p, edge vectors u, v; normal = u x v
  quad(p, u, v, nu, nv, c, o = {}) {
    const pos = [], nor = [], uv = [], idx = []; const n = new THREE.Vector3(...u).cross(new THREE.Vector3(...v)).normalize();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = i / nu, b = j / nv;
      pos.push(p[0] + u[0] * a + v[0] * b, p[1] + u[1] * a + v[1] * b, p[2] + u[2] * a + v[2] * b); nor.push(n.x, n.y, n.z);
      const R = o.uvr || [0, 0, 1, 1]; uv.push(R[0] + (R[2] - R[0]) * a, R[1] + (R[3] - R[1]) * b); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1, e = d + 1; idx.push(a, b, e, a, e, d); }
    return this.add({ pos, nor, uv, idx }, 0, 0, 0, c, o);
  }
  // floor patch in a floor batch, uv from world xz
  floor(x0, z0, x1, z1, y, scale, c = '#ffffff', o = {}) {
    return this.add({ pos: [x0, y, z0, x0, y, z1, x1, y, z1, x1, y, z0], nor: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], idx: [0, 1, 2, 0, 2, 3], uv: null }, 0, 0, 0, c,
      { ...o, uv: (px, py, pz) => [px / scale, -pz / scale] }); }
  floorDisc(x, z, r, y, c = '#ffffff', o = {}) { const n = o.seg || 48, pos = [0, 0, 0], nor = [0, 1, 0], uv = [.5, .5], idx = [], r0 = o.r0 || 0; pos.length = nor.length = uv.length = 0;
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, C = Math.cos(a), S = Math.sin(a);
      for (const q of [r0, r]) { pos.push(C * q, 0, S * q); nor.push(0, 1, 0); uv.push(.5 + C * q / r * .5, .5 - S * q / r * .5); }
      if (i < n) idx.push(i * 2, i * 2 + 2, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 1); }
    return this.add({ pos, nor, uv, idx }, x, y, z, c, o); }
  // --- colliders (local to transform stack; right-angle turns stay exact)
  solid(x, y, z, w, h, d, o = {}) {
    const m = this.top; let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
    for (let i = 0; i < 8; i++) { V1.set(x + (i & 1 ? w / 2 : -w / 2), y + (i & 2 ? h : 0), z + (i & 4 ? d / 2 : -d / 2)).applyMatrix4(m);
      a = [Math.min(a[0], V1.x), Math.min(a[1], V1.y), Math.min(a[2], V1.z)]; b = [Math.max(b[0], V1.x), Math.max(b[1], V1.y), Math.max(b[2], V1.z)]; }
    this.colliders.push({ minX: a[0], minY: a[1], minZ: a[2], maxX: b[0], maxY: b[1], maxZ: b[2], walk: !!o.walk, wall: !!o.wall, noShadow: !!o.noShadow }); return this; }
  round(x, y, z, r, h, o = {}) {
    if (r < .7) return this.solid(x, y, z, r * 1.8, h, r * 1.8, o);
    for (const [a, b] of [[.98, .4], [.86, .62], [.62, .86], [.4, .98]]) this.solid(x, y, z, r * 2 * a, h, r * 2 * b, o); return this; }
  // --- light
  lamp(x, y, z, r, c, i = 1, o = {}) { const k = mix(c, '#ffffff', this.white); V1.set(x, y, z).applyMatrix4(this.top); this.lamps.push({ x: V1.x, y: V1.y, z: V1.z, r, c: [k[0] * i, k[1] * i, k[2] * i], hex: k, i, floor: o.floor !== false, shadow: o.shadow !== false }); return this; }
  bulb(x, y, z, r, c, { phase = 0, mode = 1, group = 0, halo = 3.6 } = {}) { V1.set(x, y, z).applyMatrix4(this.top); const k = lin(c); this.bulbs.push([V1.x, V1.y, V1.z, r, k[0], k[1], k[2], 1, phase, mode, group, halo]); return this; }
  halo(x, y, z, r, c, i = 1, group = 0) { V1.set(x, y, z).applyMatrix4(this.top); const k = lin(c); this.bulbs.push([V1.x, V1.y, V1.z, r, k[0] * i, k[1] * i, k[2] * i, 1, x * .37 + z * .11, 3, group, 1]); return this; }
  // bulbs along a polyline
  bulbLine(pts, gap, r, c, o = {}) {
    let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); seg.push(l); L += l; }
    const n = Math.max(1, Math.round(L / gap)), end = o.closed ? n : n + 1; const cyc = o.cyc || 4;
    for (let k = 0; k < end; k++) { let d = L * k / n, i = 0; while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; } const t = seg[i] ? d / seg[i] : 0, a = pts[i], b = pts[i + 1];
      this.bulb(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, r, Array.isArray(c) ? c[k % c.length] : c, { ...o, phase: (k % cyc) / cyc + (o.off || 0) }); }
    return this; }
  shaft(x, y, z, x2, y2, z2, r0, r1, c, i = 1) { this.shafts.push({ a: [x, y, z], b: [x2, y2, z2], r0, r1, c: lin(c), i }); return this; }
  track(...t) { for (const x of t) this.textures.push(x); return t[0]; }

  // --- bake + build
  _light(x, y, z, nx, ny, nz, out, lamps = this.lamps) {
    let r = 0, g = 0, b = 0;
    for (const L of lamps) { const dx = L.x - x, dy = L.y - y, dz = L.z - z, d2 = dx * dx + dy * dy + dz * dz, R2 = L.r * L.r; if (d2 > R2) continue;
      const d = Math.sqrt(d2) || 1e-4; let k = 1 - d2 / R2; k *= k; const nl = (nx * dx + ny * dy + nz * dz) / d; k *= clamp01(nl * .75 + .25); r += L.c[0] * k; g += L.c[1] * k; b += L.c[2] * k; }
    if (this.sun) { const S = this.sun, nl = clamp01(nx * S.d[0] + ny * S.d[1] + nz * S.d[2]); r += S.c[0] * nl; g += S.c[1] * nl; b += S.c[2] * nl; }
    out[0] = r; out[1] = g; out[2] = b; }
  *bake(b) {
    const n = b.pos.length / 3, lit = new Uint8Array(n * 4), col = new Uint8Array(n * 4), nor = new Int8Array(n * 4), o = [0, 0, 0], m = b.matrix, T = this.aoTop;
    N3.getNormalMatrix(m); const Z = this.zoneAt, ZL = Z && (this.zoneLamps ||= [0, 1, 2, 3].map(z => this.lamps.filter(l => Z(l.x, l.z) === z)));
    for (let i = 0; i < n; i++) { if (i % 1200 === 1199) yield;
      V1.set(b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]).applyMatrix4(m); V2.set(b.nor[i * 4], b.nor[i * 4 + 1], b.nor[i * 4 + 2]);
      nor[i * 4] = V2.x * 127; nor[i * 4 + 1] = V2.y * 127; nor[i * 4 + 2] = V2.z * 127; nor[i * 4 + 3] = clamp01(b.nor[i * 4 + 3]) * 127;
      V2.applyMatrix3(N3).normalize();
      if (!b.floor) {
        this._light(V1.x, V1.y, V1.z, V2.x, V2.y, V2.z, o, Z ? ZL[Math.abs(V2.y) < .7 ? Z.face(V1.x + V2.x * .1, V1.z + V2.z * .1, V2.x, V2.z) : Z(V1.x, V1.z)] : this.lamps);
        const a = (.66 + .26 * V2.y + .10 * V2.x + .08 * V2.z) * (.55 + .45 * sstep(-.1, 1.1, V1.y)) * (1 - T[2] * sstep(T[0], T[1], V1.y));
        for (let k = 0; k < 3; k++) lit[i * 4 + k] = Math.sqrt(clamp01(o[k] / 3)) * 255; lit[i * 4 + 3] = clamp01(a) * 255;
      }
      for (let k = 0; k < 3; k++) col[i * 4 + k] = Math.sqrt(clamp01(b.col[i * 4 + k])) * 255; col[i * 4 + 3] = clamp01(b.col[i * 4 + 3]) * 255;
    }
    const g = new THREE.BufferGeometry(), A = (k, a, s, nn) => g.setAttribute(k, new THREE.BufferAttribute(a, s, nn));
    A('position', new Float32Array(b.pos), 3); A('aN', nor, 4, true); A('aC', col, 4, true); if (!b.floor) A('aL', lit, 4, true);
    if (b.map) A('uv', new Float32Array(b.uv), 2);
    g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(b.idx), 1) : new THREE.BufferAttribute(new Uint16Array(b.idx), 1));
    this.geometries.push(g); return g;
  }
  material(b) {
    const u = { ...this.uniforms }, defs = {}; if (b.glowU) u.uGlow = b.glowU;
    if (b.map) { defs.MAP = 1; u.uMap = { value: b.map }; u.uScroll = b.scroll || { value: new THREE.Vector2() }; }
    if (b.cut) defs.CUT = 1; if (b.rig) defs.RIG = b.rig; if (this.water && !b.noFog) defs.WATER = 1;
    if (b.floor) { defs.FLOOR = 1; u.uLight = { value: this.lightTex }; u.uAO = { value: this.aoTex }; u.uLm = { value: new THREE.Vector2(1 / (this.half * 2 + 2), 2.2) }; const a = this.lmArea(); u.uLa = { value: new THREE.Vector4(a.cx, a.cz, 1 / a.w, 1 / a.d) }; }
    const fog = !b.noFog; if (fog) Object.assign(u, THREE.UniformsUtils.clone(THREE.UniformsLib.fog));
    const m = new THREE.ShaderMaterial({ vertexShader: UBER_V, fragmentShader: UBER_F, uniforms: u, defines: defs, fog, side: b.side }); this.materials.push(m); return m;
  }
  lmArea() { const a = this.area, h = this.half * 2 + 2; return a ? { cx: (a.minX + a.maxX) / 2, cz: (a.minZ + a.maxZ) / 2, w: a.maxX - a.minX + 2, d: a.maxZ - a.minZ + 2 } : { cx: 0, cz: 0, w: h, d: h }; }
  *paintLightmap() {
    const big = !!this.area, { cx, cz, w: W, d: D0 } = this.lmArea(), S = (this.low ? 512 : 1024) * (big ? 2 : 1), k = S / W, SZ = big ? Math.ceil(D0 * k) : S, X = x => (x - cx + W / 2) * k, Y = z => (z - cz + D0 / 2) * k;
    const mk = () => { const c = document.createElement('canvas'); c.width = S; c.height = SZ; return c; };
    const ao = mk(), A = ao.getContext('2d'); A.fillStyle = '#fff'; A.fillRect(0, 0, S, SZ);
    const ground = this.colliders.filter(c => c.minY < 1.4 && !c.noShadow && !c.wall), sorted = ground.slice().sort((p, q) => p.maxY - q.maxY);
    // contact shade. Drawn far off-canvas with only the blurred shadow landing on it
    let nn = 0; for (const c of sorted) { if (++nn % 6 === 0) yield; const tall = Math.min(1, (c.maxY - c.minY) / 1.2);
      if (c.minY > .8) continue;
      for (const [bl, al] of [[.18, .55], [.75, .5]]) { A.save(); A.shadowColor = `rgba(0,0,0,${al * (.45 + .55 * tall)})`; A.shadowBlur = bl * k * 2; A.shadowOffsetX = S * 3; A.fillStyle = '#000'; A.fillRect(X(c.minX) - S * 3, Y(c.minZ), (c.maxX - c.minX) * k, (c.maxZ - c.minZ) * k); A.restore(); }
      if (c.walk) { A.fillStyle = '#fff'; A.fillRect(X(c.minX), Y(c.minZ), (c.maxX - c.minX) * k, (c.maxZ - c.minZ) * k); } }
    // room edge
    const walls = big ? this.colliders.filter(c => c.wall && c.minY < 1.4) : [];
    if (big) for (const c of walls) { A.save(); A.shadowColor = 'rgba(0,0,0,.6)'; A.shadowBlur = 2.4 * k; A.shadowOffsetX = S * 3; A.fillStyle = '#000'; A.fillRect(X(c.minX) - S * 3, Y(c.minZ), (c.maxX - c.minX) * k, (c.maxZ - c.minZ) * k); A.restore(); }
    if (!this.sun && !big) { const e = 2.2 * k, x0 = X(-this.half), x1 = X(this.half); for (let i = 0; i < 4; i++) { A.save(); A.translate(S / 2, S / 2); A.rotate(i * Math.PI / 2); A.translate(-S / 2, -S / 2); const g = A.createLinearGradient(0, x0, 0, x0 + e); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); A.fillStyle = g; A.fillRect(0, 0, S, x0 + e); A.restore(); } }
    const lm = mk(), L = lm.getContext('2d'); L.fillStyle = '#000'; L.fillRect(0, 0, S, SZ);
    const sc = mk(), C = sc.getContext('2d');
    const hull = pts => { pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const h = [];
      for (const s of [pts, pts.slice().reverse()]) { const st = h.length; for (const p of s) { while (h.length >= st + 2 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); } return h; };
    const poly = (c, proj) => { const p = []; for (const x of [c.minX, c.maxX]) for (const z of [c.minZ, c.maxZ]) { p.push([X(x), Y(z)]); const q = proj(x, z, c.maxY); p.push([X(q[0]), Y(q[1])]); }
      const h = hull(p); C.beginPath(); h.forEach((q, i) => i ? C.lineTo(q[0], q[1]) : C.moveTo(q[0], q[1])); C.closePath(); C.fill(); };
    const shadowPass = (proj, near) => { C.globalCompositeOperation = 'destination-out'; C.fillStyle = 'rgba(0,0,0,.86)'; C.shadowColor = 'rgba(0,0,0,.5)'; C.shadowBlur = .22 * k;
      for (const c of sorted) if (!c.walk && near(c)) poly(c, proj); for (const c of walls) if (near(c, 1)) poly(c, proj); C.shadowBlur = 0; C.globalCompositeOperation = 'source-over'; };
    const css = (c, i) => { const m = Math.min(1, i); tmpC.setRGB(c[0] * m, c[1] * m, c[2] * m); return tmpC.getStyle(); };
    for (const l of this.lamps) { if (!l.floor) continue; const fr = Math.sqrt(Math.max(0, l.r * l.r - l.y * l.y)); if (fr < .3) continue; yield;
      const box = [Math.floor(X(l.x - fr)) - 1, Math.floor(Y(l.z - fr)) - 1, Math.ceil(fr * 2 * k) + 3, Math.ceil(fr * 2 * k) + 3];
      if (big) { C.save(); C.beginPath(); C.rect(...box); C.clip(); } C.clearRect(0, 0, S, SZ); const g = C.createRadialGradient(X(l.x), Y(l.z), 0, X(l.x), Y(l.z), fr * k), hex = lin(l.hex);
      for (let q = 0; q <= 8; q++) { const d = q / 8 * fr, D = Math.hypot(d, l.y); let f = Math.max(0, 1 - D * D / (l.r * l.r)); f = f * f * (l.y / D * .75 + .25) * l.i / 2.2; g.addColorStop(q / 8, css(hex, f)); }
      C.fillStyle = g; C.fillRect(X(l.x - fr), Y(l.z - fr), fr * 2 * k, fr * 2 * k);
      if (l.shadow || big) shadowPass((x, z, h) => { const f = h >= l.y - .3 ? 12 : l.y / (l.y - h); return [l.x + (x - l.x) * f, l.z + (z - l.z) * f]; },
        (c, wall) => !(l.x > c.minX && l.x < c.maxX && l.z > c.minZ && l.z < c.maxZ) && (wall ? c.maxY > l.y - 1 && Math.max(c.minX - l.x, l.x - c.maxX) < fr && Math.max(c.minZ - l.z, l.z - c.maxZ) < fr : l.shadow && Math.hypot((c.minX + c.maxX) / 2 - l.x, (c.minZ + c.maxZ) / 2 - l.z) < fr + 2 && c.maxY < 7));
      L.globalCompositeOperation = 'lighter'; if (big) { C.restore(); L.save(); L.beginPath(); L.rect(...box); L.clip(); } if (big) { const x0 = Math.max(0, box[0]), y0 = Math.max(0, box[1]), w = Math.min(S, box[0] + box[2]) - x0, h = Math.min(SZ, box[1] + box[3]) - y0; if (w > 0 && h > 0) L.drawImage(sc, x0, y0, w, h, x0, y0, w, h); L.restore(); } else L.drawImage(sc, 0, 0); }
    if (this.sun) { const s = this.sun; C.clearRect(0, 0, S, SZ); C.fillStyle = css(s.c, s.d[1] / 2.2 * (s.floorK || 1)); C.fillRect(0, 0, S, SZ);
      shadowPass((x, z, h) => [x - s.d[0] / s.d[1] * h, z - s.d[2] / s.d[1] * h], () => true);
      for (const p of s.extra || []) { C.globalCompositeOperation = 'destination-out'; C.fillStyle = 'rgba(0,0,0,.7)'; p(C, X, k, s, Y); C.globalCompositeOperation = 'source-over'; }
      L.globalCompositeOperation = 'lighter'; L.drawImage(sc, 0, 0); }
    const T = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return this.track(t); };
    this.lightTex = T(lm, true); this.aoTex = T(ao, false);
  }
  // levels: triangles are grouped by the zone they stand in, so a zone behind a shut door is one shorter draw range. Big ones that cross zones are listed in each
  *zoneSort(b) {
    if (b.zone === 'all') return null; // scenery outside: always there
    const Z = this.zoneAt; if (b.origin || b.zone != null) { const z = b.zone ?? Z(b.origin[0], b.origin[2]), n = b.idx.length; return [0, 1, 2, 3, 4].map(i => i > z ? n : 0); }
    const out = [[], [], [], []], p = b.pos, q = b.nor, ix = b.idx;
    for (let i = 0; i < ix.length; i += 3) { if (i % 6000 === 5997) yield; const A = ix[i] * 3, B = ix[i + 1] * 3, C = ix[i + 2] * 3, L = Math.max(Math.hypot(p[A] - p[B], p[A + 2] - p[B + 2]), Math.hypot(p[A] - p[C], p[A + 2] - p[C + 2]), Math.hypot(p[B] - p[C], p[B + 2] - p[C + 2])), n = L < 3 ? 0 : Math.ceil(L / 1.5), a4 = ix[i] * 4, b4 = ix[i + 1] * 4, c4 = ix[i + 2] * 4, X = q[a4] + q[b4] + q[c4], Y = q[a4 + 2] + q[b4 + 2] + q[c4 + 2], N = Math.hypot(X, Y), W = N > 2 ? (x, y) => Z.face(x, y, X / N, Y / N) : Z; let hit = 0;
      if (!n) hit = 1 << W((p[A] + p[B] + p[C]) / 3, (p[A + 2] + p[B + 2] + p[C + 2]) / 3); else for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) { const e = .04, a = e + (1 - 3 * e) * u / n, c = e + (1 - 3 * e) * v / n, d = 1 - a - c; hit |= 1 << W(p[A] * a + p[B] * c + p[C] * d, p[A + 2] * a + p[B + 2] * c + p[C + 2] * d); }
      for (let z = 0; z < 4; z++) if (hit >> z & 1) out[z].push(ix[i], ix[i + 1], ix[i + 2]); }
    b.idx = []; const cut = [0]; for (const o of out) { for (const v of o) b.idx.push(v); cut.push(b.idx.length); } return cut;
  }
  // everything that moves and is only painted (no texture) goes in one mesh: each part has its own matrix, so forty turning things cost one draw call.
  // K.meshes[name] is then a plain Object3D: move it, turn it, or hide it
  *buildRig(name, all) {
    const L = [...this.batches.values()].filter(b => b.rig && b.idx?.length && (b.zone === 'all') === all); if (!L.length) return; const zOf = b => all ? 0 : b.zone ?? (this.zoneAt ? this.zoneAt(b.origin[0], b.origin[2]) : 0); L.sort((a, b) => zOf(a) - zOf(b));
    const gs = [], cut = [0, 0, 0, 0, 0], bones = []; let nv = 0, ni = 0; for (const b of L) { yield; const ob = new THREE.Object3D(); ob.position.set(...b.origin); ob.rotation.y = b.ry; this.meshes[b.name] = ob; bones.push(ob); const ix = b.idx; b.idx = [0]; const g = yield* this.bake(b); this.geometries.pop(); gs.push([g, ix]); nv += b.pos.length / 3; ni += ix.length; for (let z = zOf(b) + 1; z < 5; z++) cut[z] = ni; b.pos = b.nor = b.col = b.uv = b.idx = null; }
    yield; const g = new THREE.BufferGeometry(), P = new Float32Array(nv * 3), A = { aN: new Int8Array(nv * 4), aC: new Uint8Array(nv * 4), aL: new Uint8Array(nv * 4) }, B = new Float32Array(nv), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, i = 0;
    gs.forEach(([q, ix], k) => { const n = q.attributes.position.count; P.set(q.attributes.position.array, v * 3); for (const a in A) A[a].set(q.attributes[a].array, v * 4); B.fill(k, v, v + n); for (const j of ix) I[i++] = j + v; v += n; q.dispose(); });
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); for (const a in A) g.setAttribute(a, new THREE.BufferAttribute(A[a], 4, true)); g.setAttribute('aB', new THREE.BufferAttribute(B, 1)); g.setIndex(new THREE.BufferAttribute(I, 1));
    const U = bones.map(() => new THREE.Matrix4()), m = new THREE.Mesh(g, this.material({ rig: L.length, noFog: all, side: THREE.FrontSide })); m.material.uniforms.uBone = { value: U }; m.name = name; m.frustumCulled = false; m.matrixAutoUpdate = false; if (this.zoneAt && !all) m.userData.cut = cut;
    this.rigs.push([bones, U]); this.geometries.push(g); this.group.add(m); this.meshes[name] = m; this.poseRig();
  }
  poseRig() { for (const [L, U] of this.rigs) for (let i = 0; i < L.length; i++) { const o = L[i]; o.updateMatrix(); U[i].copy(o.matrix); if (!o.visible) U[i].scale(V0); } }
  // in small steps, so the next room can be made while you play in this one
  *steps() {
    yield* this.paintLightmap(); this.meshes = {};
    this.rigs = []; yield* this.buildRig('rig', false); yield* this.buildRig('rigAll', true);
    for (const b of this.batches.values()) { if (b.rig || !b.idx.length) continue; yield; const cut = this.zoneAt && (yield* this.zoneSort(b));
      const m = new THREE.Mesh(yield* this.bake(b), this.material(b)); m.name = b.name; if (cut) m.userData.cut = cut; m.matrixAutoUpdate = !!b.origin && !b.still;
      if (b.origin && !b.still) { m.position.set(...b.origin); m.rotation.y = b.ry; }
      (b.parent || this.group).add(m); this.meshes[b.name] = m; b.pos = b.nor = b.col = b.uv = b.idx = null; }
    if (this.bulbs.length) {
      const n = this.bulbs.length, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      const A = [new Float32Array(n * 4), new Float32Array(n * 4), new Float32Array(n * 4)]; this.bulbs.forEach((b, i) => { for (let k = 0; k < 12; k++) A[k >> 2][i * 4 + (k & 3)] = b[k]; });
      ['iP', 'iC', 'iA'].forEach((k, i) => g.setAttribute(k, new THREE.InstancedBufferAttribute(A[i], 4))); g.instanceCount = n;
      const m = new THREE.ShaderMaterial({ vertexShader: BULB_V, fragmentShader: BULB_F, uniforms: this.uniforms, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
      const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.name = 'bulbs'; this.group.add(mesh); this.geometries.push(g); this.materials.push(m); this.meshes.bulbs = mesh;
    }
    if (this.shafts.length) {
      const pos = [], col = [], idx = [], up = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3();
      for (const s of this.shafts) { const N = 14, base = pos.length / 3; up.set(s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]).normalize(); u.set(1, 0, .01).cross(up).normalize(); v.crossVectors(up, u);
        for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, C = Math.cos(a), S = Math.sin(a);
          for (const [p, r, al] of [[s.a, s.r0, .42 * s.i], [s.b, s.r1, 0]]) { pos.push(p[0] + (u.x * C + v.x * S) * r, p[1] + (u.y * C + v.y * S) * r, p[2] + (u.z * C + v.z * S) * r); col.push(...s.c, al); }
          if (i < N) { const q = base + i * 2; idx.push(q, q + 1, q + 3, q, q + 3, q + 2); } } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(col), 4)); g.setIndex(idx);
      const m = new THREE.ShaderMaterial({ vertexShader: SHAFT_V, fragmentShader: SHAFT_F, uniforms: this.uniforms, forceSinglePass: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 4; mesh.name = 'shafts'; this.group.add(mesh); this.geometries.push(g); this.materials.push(m); this.meshes.shafts = mesh;
    }
    bevelCache.clear(); geoCache.clear(); this.built?.();
  }
  dispose() { for (const g of this.geometries) g.dispose(); /* materials are left to the collector: dropping them would drop their programs, and the next room would compile them all again */ for (const t of this.textures) t.dispose(); this.group.removeFromParent(); this.group.clear(); }
}
