// The Rooftop Pool: sunset over the strip, the LOADED sign, a painted pool with a colossal flamingo, cabanas and palms.
import * as THREE from 'three';
import { PAL } from '../config.js';
import { mix, mul, rng, three } from './kit.js';
import * as T from './textures.js';
import * as P from './props.js';
import * as Old from './old.js';
const { BR, BRD, WD, WDD, CR, GOLD } = P, TAU = Math.PI * 2;
const SUN = [-.46, .30, -.84]; // toward the sun (north-west, low)

const SKY_V = `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position = p.xyww; }`;
const SKY_F = `varying vec3 vD; uniform vec3 uKey, uAmb; uniform float uTime; uniform vec3 uSun;
#include <common>
float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n1(float x, float s){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(h1(vec2(mod(i,9.),s)),h1(vec2(mod(i+1.,9.),s)),f); }
void main(){
  vec3 d = normalize(vD); float y = d.y;
  vec3 c = mix(vec3(1.,.42,.09), vec3(.93,.20,.075), smoothstep(-.04,.13,y));
  c = mix(c, vec3(.62,.075,.10), smoothstep(.10,.32,y)); c = mix(c, vec3(.22,.028,.075), smoothstep(.28,.58,y)); c = mix(c, vec3(.055,.012,.045), smoothstep(.52,1.,y));
  float sd = acos(clamp(dot(d,uSun),-1.,1.));
  c += vec3(1.,.42,.10)*exp(-sd*3.2)*.55;
  // Saul Bass sun: flat disc cut by bands
  float disc = 1.-smoothstep(.236,.240,sd); float cut = step(.0, sin((d.y-uSun.y)*88. + 2.2) + .25 + (d.y-uSun.y)*9.); 
  c = mix(c, mix(vec3(1.,.30,.06), vec3(1.,.74,.24), smoothstep(-.22,.2,d.y-uSun.y)), disc*cut);
  // cut-paper cloud bars
  float a = atan(d.x,-d.z)/6.2831853;
  for (int i=0;i<4;i++){ float fi=float(i); float cy=.16+fi*.105; float w=(n1(a*9.+uTime*.012,fi+3.)-.46)*.085; float m=smoothstep(.0,.004,w-abs(y-cy)*(1.+step(y,cy)*2.4)); c=mix(c, mix(vec3(1.,.50,.22),vec3(.55,.07,.14),fi/3.)*.92, m*.62); }
  vec2 g = vec2(atan(d.x,d.z)*38., y*60.); vec2 id=floor(g); float r=h1(id); vec2 q=fract(g)-.5-(vec2(h1(id+3.),h1(id+9.))-.5)*.6; c += vec3(1.,.85,.6)*smoothstep(.10,.02,length(q))*step(.93,r)*smoothstep(.42,.7,y)*(.6+.4*sin(uTime*2.+r*90.));
  c *= mix(vec3(1.), uKey, .9);
  c *= mix(vec3(.34,.26,.60), vec3(1.), smoothstep(.27,.7,uKey.r));
  gl_FragColor = vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const WAT_V = `varying vec3 vW;
#include <fog_pars_vertex>
void main(){ vec4 w = modelMatrix*vec4(position,1.); vW=w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;
#include <fog_vertex>
}`;
const WAT_F = `varying vec3 vW; uniform float uTime, uGlow; uniform vec3 uKey, uAmb, uSun;
#include <common>
#include <fog_pars_fragment>
void main(){
  vec2 p = vW.xz; float t=uTime*.55;
  vec2 q = p + .34*vec2(sin(p.y*1.7+t)+.5*sin(p.y*3.1-t*1.3), sin(p.x*1.5-t*.9)+.5*sin(p.x*3.3+t*1.1));
  float a = sin(q.x*2.1+sin(q.y*1.3+t)*1.2), b = sin(q.y*2.3+sin(q.x*1.1-t)*1.3);
  float l = abs(a*b+ .22*sin(q.x*.9+q.y*1.2));             // Hockney squiggles
  float w = 1.-smoothstep(.045,.085,l);
  float edge = min(5.9-abs(p.x), 3.9-abs(p.y+1.));
  vec3 base = mix(vec3(.0,.26,.30), vec3(.004,.46,.45), smoothstep(2.6,.2,edge));
  base = mix(base, vec3(.02,.66,.60), .55*smoothstep(-.2,.9,a*b));
  vec3 col = mix(base, vec3(.62,.95,.80), w*.8);
  vec3 V = normalize(cameraPosition-vW); vec3 N = normalize(vec3(cos(q.x*2.1+t)*.10,1.,cos(q.y*2.3-t)*.10)); vec3 R=reflect(-V,N); float f=pow(1.-max(dot(N,V),0.),3.);
  vec3 sky = mix(vec3(1.,.34,.08), vec3(.40,.06,.12), smoothstep(.0,.5,R.y));
  col *= (.45*uAmb+.55*uKey)*.95+.12*uGlow; col = mix(col, sky*uKey, f*.42);
  col += vec3(1.,.62,.25)*step(.9962, dot(R,uSun))*uKey;
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

export default function* rooftop(K, sym) {
  K.pads = []; K.machines = []; K.aoTop = [20, 40, 0]; K.white = .3;
  const sl = Math.hypot(...SUN), sd = SUN.map(v => v / sl); K.sun = { d: sd, c: [1.35, .62, .30], floorK: 1.25 };
  const cityG = { value: 1 };
  const sheet = T.signSheet([
    { id: 'machine', text: 'Lucky pull', bg: '#ffe9c4', fg: '#c42a1c', sh: '#f3b63a', w: 512, h: 160 },
    { id: 'pool', text: 'Poolside', bg: '#0b6a6c', fg: '#ffe9c4', sh: '#d8321f', w: 768, h: 210, size: .74 },
    { id: 'tiki', text: 'Last call', bg: '#d8321f', fg: '#fff0d2', sh: '#5a1420', w: 768, h: 210, size: .74 },
    { id: 'deep', text: 'No diving, no refunds', bg: '#fff0d2', fg: '#c42a1c', w: 1024, h: 150, size: .62 },
    { id: 'lobby', text: 'Lobby', bg: '#f3b63a', fg: '#5a1420', sh: '#fff0d2', w: 512, h: 180 },
  ]); K.rects = sheet.rects; K.track(sheet.t);
  yield;
  const tile = (yield 'big', K.track(T.deckTile())), wood = (yield 'big', K.track(T.deckWood())), wal = (yield 'big', K.track(T.walnut()));
  K.batch('deck', { map: tile, floor: true }).batch('wood', { map: wood, floor: true }).batch('walnut', { map: wal }).batch('sign', { map: sheet.t }).batch('sym', { map: sym }).batch('leaf', { side: THREE.DoubleSide }).batch('city', { noFog: true, glowU: cityG }).batch('citywin', { noFog: true });

  // ---------------------------------------------------------------- deck, parapet
  K.use('deck', () => { K.floor(-18, -18, 18, -5.3, 0, 3, '#d2c6cc'); K.floor(-18, 3.3, 18, 18, 0, 3, '#d2c6cc'); K.floor(-18, -5.3, -6.3, 3.3, 0, 3, '#d2c6cc'); K.floor(6.3, -5.3, 18, 3.3, 0, 3, '#d2c6cc'); });
  yield 'big';
  K.solid(0, 0, -18.5, 38, 10, 1, { wall: true }).solid(0, 0, 18.5, 38, 10, 1, { wall: true }).solid(-18.5, 0, 0, 1, 10, 38, { wall: true }).solid(18.5, 0, 0, 1, 10, 38, { wall: true });
  for (let s = 0; s < 4; s++) K.at(0, 0, 0, s * Math.PI / 2, () => { K.slab(0, 0, -18.3, 37.2, 1.0, .6, ['#8a3a34', PAL.cream], { q: 1.5 }); K.box(0, .98, -18.3, 37.4, .16, .84, PAL.cream, { b: .06 }); for (let i = 0; i < 24; i++) K.add(three(new THREE.CylinderGeometry(.27, .27, .05, 14)), -16.9 + i * 1.47, .54, -17.99, i & 1 ? PAL.orange : PAL.teal, { rx: Math.PI / 2 });
    for (let i = 0; i <= 6; i++) { const x = -18 + i * 6; if (i < 6) K.bulbLine([0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => { const t = k / 8; return [x + t * 6, 3.5 - Math.sin(t * Math.PI) * .8, -18]; }), .75, .075, ['#ffd27a', '#ff9a5a'], { mode: 2, off: i * .3 }); K.cyl(x, 1.1, -18.1, .05, 2.45, WDD, { seg: 6 }); K.ball(x, 3.6, -18.1, .1, GOLD, { seg: 8, vseg: 5, gloss: .7 }); K.tube([0, 1, 2, 3, 4].map(k => { const t = k / 4; return [Math.min(18, x + t * 6), 3.55 - Math.sin(t * Math.PI) * .8, -18.02]; }), .014, WDD, { seg: 3, n: 8 }); } });
  yield;

  // ---------------------------------------------------------------- pool: raised lip, shallow painted water
  const step = (x0, z0, x1, z1, y, tex, sc, c = PAL.cream, side = ['#a04a3a', '#d8a078']) => { const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, e = .14; K.slab(cx, 0, cz, w, y - .001, d, side, { q: 2 }); K.use(tex, () => K.floor(x0 + .1, z0 + .1, x1 - .1, z1 - .1, y + .002, sc, '#e0d4d8'));
    for (const s of [-1, 1]) { K.box(cx, y - .1, cz + s * (d / 2 - e / 2 + .02), w + .04, .108, e, c, { b: .035 }); K.box(cx + s * (w / 2 - e / 2 + .02), y - .1, cz, e, .108, d + .04, c, { b: .035 }); } K.solid(cx, 0, cz, w, y, d, { walk: true }); };
  yield;
  { const c = '#f0d8b4'; for (const s of [-1, 1]) { K.box(0, 0, -1 + s * 4.25, 13.2, .3, .7, c, { b: .07 }); K.solid(0, 0, -1 + s * 4.25, 13.2, .3, .7, { walk: true }); K.box(s * 6.25, 0, -1, .7, .3, 7.8, c, { b: .07 }); K.solid(s * 6.25, 0, -1, .7, .3, 7.8, { walk: true }); K.box(0, .02, -1 + s * 3.88, 11.8, .2, .06, PAL.teal, { b: .01 }); K.box(s * 5.88, .02, -1, .06, .2, 7.8, PAL.teal, { b: .01 }); }
    for (let i = 0; i < 22; i++) for (const s of [-1, 1]) K.box(-6.3 + i * .6, .285, -1 + s * 4.25, .3, .02, .5, i & 1 ? PAL.orange : PAL.red, { b: .005 });
    for (const [x, z] of [[-4.6, -3.6], [4.6, -3.6], [-4.6, 1.6], [4.6, 1.6]]) K.lamp(x, 1.2, z, 5.5, '#40e0cc', .55, { shadow: false }); }
  yield;
  // colossal flamingo float
  { const PK = PAL.pink, PD = '#e0486f'; K.batch('flam', { rig: true, origin: [0, 0, -1], ry: .5 }); K.use('flam', () => K.at(0, 0, 0, 0, () => {
      K.add(three(new THREE.TorusGeometry(1.05, .52, 14, 30)), 0, .42, 0, (x, y, z) => mix(PD, '#ff9ab8', Math.min(1, (z + .5))), { rx: -Math.PI / 2, sx: 1, sy: 1.18, gloss: .22 }); K.ball(0, .5, -1.5, .5, PK, { sz: 1.4, sy: .75, rx: .5, gloss: .2 }); K.ball(0, .82, -1.95, .3, PD, { sz: 1.5, sy: .6, rx: .8, gloss: .2 });
      for (const s of [-1, 1]) { K.ball(s * 1.45, .74, -.25, .46, PD, { sx: .4, sy: .72, sz: 1.7, rz: -s * .3, gloss: .2 }); K.ball(s * 1.52, .86, -.55, .3, '#ffc0d2', { sx: .4, sy: .65, sz: 1.8, rz: -s * .3, gloss: .2 }); }
      const neck = [[0, .55, 1.15], [0, 1.1, 1.62], [0, 1.75, 1.55], [0, 2.3, 1.05], [0, 2.9, .95], [0, 3.3, 1.35], [0, 3.22, 1.75]]; K.tube(neck, .3, (x, y) => mix(PD, '#ff9ab8', Math.min(1, y / 2.6)), { seg: 14, n: 30, gloss: .22 }); K.ball(0, 3.24, 1.82, .43, '#ff9ab8', { sz: 1.15, gloss: .22 });
      K.add(three(new THREE.ConeGeometry(.24, .62, 12)), 0, 3.02, 2.42, PAL.cream, { rx: 2.15, gloss: .2 }); K.add(three(new THREE.ConeGeometry(.17, .4, 12)), 0, 2.76, 2.62, PAL.ink, { rx: 2.75, gloss: .3 }); for (const s of [-1, 1]) { K.ball(s * .34, 3.36, 2.02, .13, PAL.cream, { seg: 10 }); K.ball(s * .42, 3.37, 2.08, .075, PAL.ink, { seg: 8 }); K.box(s * .37, 3.46, 2.03, .16, .07, .3, PD, { b: .03, rz: -s * .2 }); } }, .92));
    K.round(0, 0, -1, 1.5, .88); K.solid(Math.sin(.5) * 1.35, .45, -1 + Math.cos(.5) * 1.3, .66, 2.8, .66, { noShadow: true }); }
  yield;
  const dice = (n, x, z, s, ry, c) => { K.batch(n, { rig: true, origin: [x, 0, z], ry }); K.use(n, () => { K.box(0, 0, 0, s, s, s, c, { b: .16, gloss: .15 }); const p = PAL.cream, q = s * .24, o = s / 2 + .005, D = (x, y, z, rx, rz) => K.add(three(new THREE.CylinderGeometry(s * .1, s * .1, .02, 14)), x, y, z, p, { rx, rz }); for (const a of [-q, q]) for (const b of [-q, q]) { D(a, s + .005, b, 0, 0); D(a, s / 2 + b, o, Math.PI / 2, 0); D(o, s / 2 + a, b, 0, Math.PI / 2); } D(0, s + .005, 0, 0, 0); for (const a of [-q, 0, q]) { D(a, s / 2 + a, -o, Math.PI / 2, 0); } D(-o, s / 2, 0, 0, Math.PI / 2); }); const h = s * (Math.abs(Math.cos(ry)) + Math.abs(Math.sin(ry))) * .94; K.solid(x, 0, z, h, s, h); };
  yield 'big';
  dice('die1', -4.1, .9, 1.1, .16, PAL.red); dice('die2', 4.0, -3.1, 1.1, -.2, PAL.teal);

  // ---------------------------------------------------------------- north terrace, penthouse, the sign
  step(-12.6, -17.9, 12.6, -13.0, .7, 'wood', 2.6); step(-13.4, -17.9, 13.4, -12.2, .35, 'wood', 2.6);
  K.at(0, .7, -16.4, 0, () => { K.use('walnut', () => { K.quad([-5.5, 0, 1.3], [11, 0, 0], [0, 3.1, 0], 10, 3, '#ffd8c0', { uvr: [0, 0, 5, 1.2] }); K.quad([5.5, 0, 1.3], [0, 0, -2.6], [0, 3.1, 0], 3, 3, '#ffd8c0', { uvr: [0, 0, 1.2, 1.2] }); K.quad([-5.5, 0, -1.3], [0, 0, 2.6], [0, 3.1, 0], 3, 3, '#ffd8c0', { uvr: [0, 0, 1.2, 1.2] }); }); K.box(0, 3.1, 0, 11.5, .3, 3.1, PAL.cream, { b: .08 }); K.box(0, 3.36, 0, 11.1, .16, 2.7, BR, { b: .05, gloss: .7 }); K.quad([-5.5, 0, -1.3], [0, 3.4, 0], [11, 0, 0], 1, 1, WDD);
    K.solid(0, -.7, 0, 11, 4.2, 2.6);
    // lit bar hatch with striped awning, elevator doors either side
    K.box(0, .95, 1.36, 4.6, 1.75, .06, '#ffb45a', { glow: .75, b: .02 }); K.box(0, 0, 1.55, 5, 1.02, .5, ['#0a4a4c', PAL.teal], { b: .06 }); K.solid(0, -.7, 1.55, 5, 1.8, .5); K.box(0, .98, 1.6, 5.2, .1, .72, '#6a2c14', { b: .03, gloss: .4 }); const r = rng(8); for (let i = 0; i < 17; i++) { const h = .34 + r() * .24, q = .07, c = [PAL.teal, PAL.red, PAL.mustard, '#2f8a4c', PAL.pink][(r() * 5) | 0]; K.react('glass', -2 + i * .25, 1.62 + h / 2, 1.42, .16, () => K.lathe(-2 + i * .25, 1.62, 1.42, [[q, 0], [q, h * .6], [q * .35, h * .8], [q * .35, h], [0, h]], c, { seg: 7, glow: .2, gloss: .3 }), { col: c, vol: .7 }); } K.box(0, 1.57, 1.42, 4.5, .05, .2, WDD, { b: .01 });
    for (let i = 0; i < 12; i++) { const x = -2.75 + i * .5; K.add({ pos: [x - .25, 2.95, 1.3, x + .25, 2.95, 1.3, x + .25, 2.45, 2.35, x - .25, 2.45, 2.35, x - .25, 2.22, 2.36, x + .25, 2.22, 2.36, x, 2.12, 2.36], nor: [0, .8, .6, 0, .8, .6, 0, .8, .6, 0, .8, .6, 0, 0, 1, 0, 0, 1, 0, 0, 1], idx: [0, 3, 2, 0, 2, 1, 3, 4, 5, 3, 5, 2, 4, 6, 5] }, 0, 0, 0, i & 1 ? PAL.cream : PAL.red); }
    K.use('leaf', () => K.quad([-3, 2.43, 2.33], [6, 0, 0], [0, .5, -1.05], 4, 1, '#7a2a1a'));
    for (const s of [-1, 1]) { K.box(s * 4.15, 0, 1.38, 1.7, 2.35, .1, PAL.cream, { b: .04 }); for (const q of [-1, 1]) K.box(s * 4.15 + q * .37, .05, 1.42, .7, 2.2, .08, ['#8a5a22', '#e8b24e'], { b: .03, gloss: .7 }); K.lamp(s * 4.15, 3.0, 2.2, 5, '#ffc070', .8, { shadow: false }); P.sign(K, s < 0 ? 'lobby' : 'tiki', s * 4.15, 2.72, 1.42, s < 0 ? 1.3 : 1.9, .46, 0, { bulbs: .2 }); }
    K.lamp(0, 2.2, 3, 7, '#ffb45a', 1.3, { shadow: false }); });
  yield 'big';
  { // LOADED
    const word = 'LOADED', S = 3.5, gap = .42, L = [...word].map(P.letterShape), tot = L.reduce((a, l) => a + l.w * S, 0) + gap * (word.length - 1); let x = -tot / 2; const y0 = 5.7, z = -17.2;
    word.split('').forEach((ch, i) => { const l = L[i], sc = p => [p[0] * S, p[1] * S], sh = l.shapes.map(s => { const e = s.extractPoints(5), n = new THREE.Shape(e.shape.map(p => new THREE.Vector2(p.x * S, p.y * S))); n.holes = e.holes.map(h => new THREE.Path(h.map(p => new THREE.Vector2(p.x * S, p.y * S)))); return n; });
      K.react('sign', x + l.w * S / 2, y0 + S / 2, z + .2, 1.5, () => { for (const s of sh) { K.extrude(s, .5, x, y0, z - .1, (px, py, pz, nx, ny, nz) => nz > .8 ? [1, .80, .50, .95] : [.55, .03, .02, .35], { curve: 5 }); K.extrude(s, .12, x, y0, z - .3, PAL.wine, { bevel: .16, curve: 5, glow: .35 }); }
      for (const st of l.strokes) { const pts = st.map(p => [x + p[0] * S, y0 + p[1] * S, z + .52]); if (l.closed) pts.push(pts[0]); K.bulbLine(pts, .36, .12, '#ffb03a', { closed: !!l.closed, off: i / 6, group: 0, cyc: 5 }); } }, { vol: 1.2, bits: 8 });
      x += l.w * S + gap; });
    // scaffold
    const X = tot / 2 + .5; K.box(0, 5.36, z, tot + 1.4, .22, .5, WDD, { b: .05 }); K.box(0, y0 + S + .15, z - .2, tot + 1.4, .18, .3, WDD, { b: .05 }); for (const px of [-X, -X / 2, 0, X / 2, X]) { K.box(px, Math.abs(px) > 5.6 ? .7 : 4.1, z - .35, .22, y0 + S + .3 - (Math.abs(px) > 5.6 ? .7 : 4.1), .22, WDD, { b: .04 }); if (Math.abs(px) > 5.6) { K.solid(px, 0, z - .25, .4, 9, .5); } }
    for (let i = 0; i < 12; i++) { const a = -X + i * X / 6; const h = S + .2, w = X / 6; K.box(a + w / 2, y0 + h / 2 - .06, z - .42, Math.hypot(w, h), .1, .08, WDD, { rz: (i & 1 ? 1 : -1) * Math.atan2(h, w), b: .02 }); }
    K.bulbLine([[-X, 5.48, z + .3], [X, 5.48, z + .3]], .4, .07, '#ff8a5a', { cyc: 4 });
    // star topper
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, l = i & 1 ? .8 : 1.35; K.add(three(new THREE.ConeGeometry(.17, l, 4)), X - .2 + Math.cos(a) * (.35 + l / 2), y0 + S + 1.0 + Math.sin(a) * (.35 + l / 2), z, i & 1 ? PAL.orange : PAL.mustard, { rz: a - Math.PI / 2, glow: .85 }); if (!(i & 1)) K.bulb(X - .2 + Math.cos(a) * 1.75, y0 + S + 1.0 + Math.sin(a) * 1.75, z + .1, .08, PAL.pink, { mode: 2, phase: i * .1 }); } K.ball(X - .2, y0 + S + 1.0, z, .5, '#ffe2a0', { glow: 1 });
    for (const px of [-7, 0, 7]) { K.halo(px, y0 + S / 2, z + .8, 6.5, '#ff7a30', .32); K.lamp(px, 6.2, -14.2, 11, '#ffab60', 1.0, { shadow: false }); } }
  yield 'big';

  // ---------------------------------------------------------------- west cabanas
  [-8.6, -1.0, 6.6].forEach((z, i) => K.at(-15.9, 0, z, Math.PI / 2, () => { const c = [PAL.red, PAL.teal, PAL.orange][i], w = 4.6, d = 4.0; // local +Z opens to the pool (east), back at -Z
    K.box(0, 0, -.1, w + .2, .1, d + .1, PAL.cream, { b: .04 }); K.solid(0, 0, -.1, w + .2, .1, d + .1, { walk: true }); K.use('wood', () => K.floor(-w / 2, -2.0, w / 2, 1.8, .105, 2.6)); for (const [a, b] of [[-1, 1.7], [1, 1.7]]) { K.cyl(a * (w / 2 - .1), 0, b, .07, 2.7, PAL.cream, { seg: 8 }); K.solid(a * (w / 2 - .1), 0, b, .2, 2.7, .2); P.curtain(K, a * (w / 2 - .32), .1, b, .62, 2.45, 3, PAL.cream, { amp: .07, gather: .3, side: -a }); }
    const N = 12; for (let k = 0; k < N; k++) for (const s of [-1, 1]) { const x0 = -w / 2 - .15 + k * (w + .3) / N, x1 = x0 + (w + .3) / N, zc = -.1, zz = s * 2.1, col = k & 1 ? PAL.cream : c; const P0 = [x0, 2.62, zc + zz], P1 = [x1, 2.62, zc + zz], P2 = [x1, 3.55, zc], P3 = [x0, 3.55, zc]; K.use('leaf', () => { K.add({ pos: [...P0, ...P1, ...P2, ...P3], nor: [0, .8, s * .6, 0, .8, s * .6, 0, .8, s * .6, 0, .8, s * .6], idx: [0, 1, 2, 0, 2, 3] }, 0, 0, 0, col); K.add({ pos: [...P0, ...P1, x1, 2.38, P1[2], (x0 + x1) / 2, 2.26, P1[2], x0, 2.38, P0[2]], nor: [0, 0, s, 0, 0, s, 0, 0, s, 0, 0, s, 0, 0, s], idx: [0, 1, 2, 0, 2, 3, 0, 3, 4] }, 0, 0, 0, col); }); }
    for (const s of [-1, 1]) { K.use('leaf', () => K.add({ pos: [s * (w / 2 + .15), 2.62, -2.2, s * (w / 2 + .15), 2.62, 2.0, s * (w / 2 + .15), 3.55, -.1], nor: [s, 0, 0, s, 0, 0, s, 0, 0], idx: [0, 1, 2] }, 0, 0, 0, mul(c, .8))); P.curtain(K, s * w / 2, .1, -1.15, 1.8, 2.5, 6, c, { amp: .08, ry: Math.PI / 2 }); K.solid(s * w / 2, 0, -1.15, .22, 2.6, 1.8); } P.curtain(K, 0, .1, -2.0, w, 2.5, 14, mul(c, .85), { amp: .08 }); K.ball(0, 3.62, -.1, .13, GOLD, { gloss: .8 });
    K.box(0, .1, -1.35, 3.6, .42, 1.2, ['#8a3a34', PAL.cream], { b: .12 }); K.box(0, .5, -1.75, 3.6, .55, .34, c, { b: .13 }); for (const [a, q] of [[-1.3, PAL.mustard], [-.7, PAL.pink], [1.25, PAL.teal]]) K.box(a, .5, -1.5, .5, .42, .2, q, { b: .1, rx: -.3 }); K.solid(0, 0, -1.35, 3.6, .8, 1.25); P.globe(K, 0, 2.3, -.1, .2, '#ffb060', { halo: 4 }); K.cyl(0, 2.5, -.1, .012, 1, WDD, { seg: 4 }); K.lamp(0, 2.2, .2, 5, '#ffb866', 1.25, { shadow: false }); }));
  yield;
  // ---------------------------------------------------------------- east sun deck
  step(12.4, -7.2, 17.9, 7.2, 1.05, 'wood', 2.6); for (const [i, y] of [[0, .7], [1, .35]]) { step(12.4 - .8 - i * .8, -2.4, 12.4 - i * .8, 2.4, y, 'wood', 2.6); step(13.4, 7.2 + i * .8, 17.9, 8 + i * .8, y, 'wood', 2.6); step(13.4, -8 - i * .8, 17.9, -7.2 - i * .8, y, 'wood', 2.6); }
  for (const z of [-5, 5]) P.planter(K, 12.8, 1.05, z, .6, 3.2, .7, PAL.orange, 9 + z);
  const lounger = (x, y, z, ry, c) => K.at(x, y, z, ry, () => { K.box(0, .16, .3, .8, .16, 1.5, c, { b: .06 }); K.box(0, .3, -.62, .8, .16, .9, c, { b: .06, rx: .85 }); for (let i = 0; i < 4; i++) K.box(0, .322, -.2 + i * .32, .81, .012, .1, PAL.cream, { b: .003 }); for (const [a, b] of [[-.32, .9], [.32, .9], [-.32, -.4], [.32, -.4]]) K.cyl(a, 0, b, .035, .2, BR, { seg: 6 }); K.solid(0, 0, .3, .8, .33, 1.5, { walk: true, noShadow: true }); K.solid(0, 0, -.66, .8, .86, .56); });
  yield;
  lounger(16.3, 1.05, -4.9, -Math.PI / 2, PAL.red); lounger(16.3, 1.05, -3.2, -Math.PI / 2, PAL.teal); lounger(16.3, 1.05, 3.2, -Math.PI / 2, PAL.orange); lounger(16.3, 1.05, 4.9, -Math.PI / 2, PAL.red);
  const parasol = (x, y, z, a, b, H = 2.7, r = 1.75) => { K.cyl(x, y, z, .05, H, CR, { seg: 8 }); const N = 16; for (let i = 0; i < N; i++) { const A = i / N * TAU, B = (i + 1) / N * TAU, m = (A + B) / 2; K.use('leaf', () => K.add({ pos: [x, y + H + .1, z, x + Math.cos(A) * r, y + H - .5, z + Math.sin(A) * r, x + Math.cos(B) * r, y + H - .5, z + Math.sin(B) * r, x + Math.cos(B) * r, y + H - .68, z + Math.sin(B) * r, x + Math.cos(m) * r, y + H - .78, z + Math.sin(m) * r, x + Math.cos(A) * r, y + H - .68, z + Math.sin(A) * r], nor: [0, 1, 0, Math.cos(A) * .4, .9, Math.sin(A) * .4, Math.cos(B) * .4, .9, Math.sin(B) * .4, Math.cos(B), .3, Math.sin(B), Math.cos(m), .2, Math.sin(m), Math.cos(A), .3, Math.sin(A)], idx: [0, 2, 1, 1, 2, 3, 1, 3, 4, 1, 4, 5] }, 0, 0, 0, i & 1 ? a : b)); } K.ball(x, y + H + .14, z, .09, GOLD, { seg: 8, gloss: .7 }); };
  yield;
  parasol(16.9, 1.05, -4.05, PAL.cream, PAL.orange); parasol(16.9, 1.05, 4.05, PAL.cream, PAL.teal); for (const z of [-4.05, 4.05]) K.solid(16.9, 1.05, z, .3, 2.6, .3);
  // tiki fire bowl on the deck's centre
  K.lathe(15.8, 1.05, 0, [[.5, 0], [.36, .16], [.4, .45], [.85, .72], [.9, .84], [.76, .84], [.6, .7]], ['#8a3a28', PAL.cream], { seg: 22 }); { const r = rng(5); for (let i = 0; i < 9; i++) { const a = r() * TAU, q = r() * .45, h = .4 + r() * .5; K.lathe(15.8 + Math.cos(a) * q, 1.75, Math.sin(a) * q, [[.12, 0], [.15, h * .3], [0, h]], [PAL.mustard, PAL.red], { seg: 6, glow: 1 }); } } K.halo(15.8, 2.2, 0, 2.2, '#ff8a30', .7); K.lamp(15.8, 2.4, 0, 7, '#ff9040', 1.6, { shadow: false }); K.solid(15.8, 1.05, 0, 1.4, .85, 1.4);
  yield;

  // ---------------------------------------------------------------- south: tables, planters with palms, hotel plant room
  for (const [x, z, a] of [[-6.4, 8.2, PAL.red], [6.6, 8.4, PAL.teal]]) { K.drum(x, 0, z, .42, .1, BR, { seg: 16, gloss: .7 }); K.cyl(x, .08, z, .09, .7, CR, { seg: 10 }); K.drum(x, .74, z, .95, .1, PAL.cream, { seg: 26, b: .04, gloss: .15 }); parasol(x, .8, z, a, PAL.cream, 2.3, 2.0); K.round(x, 0, z, .95, .86); K.solid(x, .86, z, .2, 2.1, .2); for (let i = 0; i < 4; i++) { const b = i / 4 * TAU + .5; P.stool(K, x + Math.cos(b) * 1.1, 0, z + Math.sin(b) * 1.1, i & 1 ? PAL.orange : PAL.pink, .52); } K.react('glass', x + .4, 1, z + .2, .16, () => K.lathe(x + .4, .84, z + .2, [[.07, 0], [.012, .02], [.012, .12], [.1, .24]], PAL.pink, { seg: 9, glow: .35 }), { col: PAL.pink }); }
  yield;
  const tub = (x, z, r, H, s, c = PAL.cream) => { K.lathe(x, 0, z, [[r * .8, 0], [r, .5], [r + .06, .62], [r + .06, .76], [r - .1, .78], [r - .14, .66]], (px, py) => py > .55 ? c : py > .2 && py < .6 ? mul(c, .8) : mul(c, .45), { seg: 24 }); K.cyl(x, .6, z, r - .12, .06, '#3a1a18', { seg: 20 }); P.snakePlant(K, x, .62, z, 16, r * 1.3, r * 1.3, s, .55); P.palm(K, x, .6, z, H, s); K.round(x, 0, z, r, .8); K.solid(x, 0, z, .5, H * .6, .5, { noShadow: true }); };
  tub(-9.4, -9.3, .95, 4.8, 3, '#f2a04a'); tub(9.6, -9.4, .95, 5.2, 12, PAL.cream); tub(-9.6, 11.6, .95, 5.4, 25, PAL.cream); tub(9.8, 12.4, .95, 4.7, 40, '#f2a04a'); tub(16.2, 13.2, .95, 5.0, 51, PAL.cream); P.planter(K, -4.4, 0, 11.4, 2.6, 1.0, .72, PAL.teal, 66);
  yield;
  // vents as crunchy cover
  K.at(3.6, 0, 11.6, 0, () => { K.box(0, 0, 0, 2.2, 1.05, 1.3, ['#8a3a30', '#e0844a'], { b: .1 }); for (let i = 0; i < 6; i++) K.box(0, .18 + i * .13, .65, 1.8, .06, .05, WDD, { b: .01 }); for (const s of [-1, 1]) { K.cyl(s * .55, 1.03, 0, .42, .06, WDD, { seg: 20 }); for (let k = 0; k < 4; k++) K.box(s * .55, 1.07, 0, .74, .03, .12, CR, { b: .01, ry: k * Math.PI / 4 }); } K.solid(0, 0, 0, 2.2, 1.12, 1.3); });
  // elevator bulkhead behind the player
  K.at(0, 0, 17.3, Math.PI, () => { K.use('walnut', () => K.quad([-3, 0, .7], [6, 0, 0], [0, 3.2, 0], 5, 3, '#ffd8c0', { uvr: [0, 0, 3, 1.2] })); for (const s of [-1, 1]) K.box(s * 3.1, 0, 0, .4, 3.3, 1.7, PAL.cream, { b: .08 }); K.box(0, 3.2, 0, 7, .34, 1.9, PAL.cream, { b: .1 }); K.box(0, 0, .74, 2.9, 2.6, .12, PAL.mustard, { b: .05 }); for (const q of [-1, 1]) K.box(q * .67, .05, .8, 1.28, 2.45, .08, ['#8a5a22', '#e8b24e'], { b: .03, gloss: .7 }); K.solid(0, 0, 0, 6.7, 10, 1.6); P.sign(K, 'pool', 0, 4.35, .5, 4, 1.08, 0, { bulbs: .24 }); for (const s of [-1.4, 1.4]) K.cyl(s, 3.5, .3, .05, .4, WDD, { seg: 6 }); K.lamp(0, 3.2, 2.4, 6.5, '#ffb866', 1.1, { shadow: false }); });
  yield 'big';

  P.pad(K, -9.7, 4.6 - 1.8, .8, 11, PAL.pink); P.pad(K, 9.3, 5.4, .8, 11, PAL.orange); P.pad(K, 0, -9.3, .85, 11, PAL.teal);
  yield; const alive = Old.rooftop(K); yield;
  P.machine(K, -15.7, -17.2, 0, 0, sym); P.machine(K, 13.2, 17.2, Math.PI, 1, sym);

  // ---------------------------------------------------------------- city: flat cut-paper silhouettes, three layers
  K.use('city', () => { const r = rng(99), bx = (x, y0, z, w, h, ry, c) => { const C = Math.cos(ry), S = Math.sin(ry); K.add({ pos: [-w / 2 * C + x, y0, w / 2 * S + z, w / 2 * C + x, y0, -w / 2 * S + z, w / 2 * C + x, y0 + h, -w / 2 * S + z, -w / 2 * C + x, y0 + h, w / 2 * S + z], nor: [S, 0, C, S, 0, C, S, 0, C, S, 0, C], idx: [0, 1, 2, 0, 2, 3] }, 0, 0, 0, c, { glow: 1 }); };
    const win = (...a) => K.use('citywin', () => bx(...a)); for (const [R, n, h0, h1, c, dens] of [[150, 46, 4, 26, '#a8323a', 0], [112, 40, 0, 20, '#6e1c34', .10], [78, 34, -6, 12, '#38101f', .24]]) for (let i = 0; i < n; i++) { const a = (i + r() * .7) / n * TAU, x = Math.sin(a) * R, z = -Math.cos(a) * R, ry = -a, w = R * TAU / n * (.5 + r() * .6), nd = Math.hypot(((a + .5) % TAU) - 0) < 1 ? .62 : 1, h = (h0 + r() * r() * (h1 - h0)) * nd + 40, kind = r(); const cc = mul(c, .85 + r() * .3); bx(x, -40, z, w, h, ry, cc); if (kind < .25) bx(x, h - 40, z, w * .6, 3, ry, cc); else if (kind < .4) { bx(x, h - 40, z, w * .5, 2.4, ry, cc); bx(x, h - 38, z, .35, 7, ry, cc); }
        if (dens) { const C = Math.cos(ry), S = Math.sin(ry), nx = Math.floor(w / 2.2); for (let yy = Math.max(-14, h - 58); yy < h - 42; yy += 2.6) for (let q = 0; q < nx; q++) if (r() < dens) { const o = -w / 2 + (q + .5) * w / nx; win(x + o * C + S * .3, yy, z - o * S + C * .3, .9, 1.2, ry, r() < .8 ? '#ffb850' : r() < .5 ? '#ff7fa5' : '#4fd8cc'); } } }
    // neighbouring hotel signs and a giant wheel
    const sg = (a, R, y, w, h, c) => win(Math.sin(a) * R, y, -Math.cos(a) * R, w, h, -a, c); sg(1.15, 76, -2, 3, 13, PAL.orange); sg(1.15, 75.8, -1.4, 2, 11.8, '#ffe0a0'); sg(-1.7, 76, 0, 11, 3.2, PAL.teal); sg(-1.7, 75.8, .5, 10, 2.2, '#bff5e6'); sg(2.5, 76, 1, 4, 9, PAL.pink); sg(2.5, 75.8, 1.6, 3, 7.8, '#ffe0e8');
    K.at(Math.sin(.95) * 95, 8, -Math.cos(.95) * 95, -.95, () => { K.torus(0, 0, 0, 13, .5, '#7a1c34', { stand: true, seg: 40, tseg: 4, glow: 1 }); K.torus(0, 0, 0, 8, .25, '#7a1c34', { stand: true, seg: 32, tseg: 4, glow: 1 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; K.box(Math.cos(a) * 6.5, Math.sin(a) * 6.5 - .12, 0, 13, .24, .2, '#7a1c34', { rz: a, glow: 1, b: .02 }); } for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; K.bulb(Math.cos(a) * 13, Math.sin(a) * 13, .6, .55, i & 1 ? '#ffc65a' : PAL.pink, { phase: i / 6 % 1, halo: 3 }); } for (const s of [-1, 1]) K.box(s * 4.5, -26, -.5, .7, 27.5, .5, '#5a1630', { rz: s * .33, glow: 1, b: .02 }); }); });
  yield;

  // custom shader pieces
  const add = (g, v, f, u, o = {}) => { const m = new THREE.ShaderMaterial({ vertexShader: v, fragmentShader: f, uniforms: u, ...o }), mesh = new THREE.Mesh(g, m); K.geometries.push(g); K.materials.push(m); K.group.add(mesh); return mesh; };
  const uSun = { value: new THREE.Vector3(-.46, .235, -.86).normalize() };
  const sky = add(new THREE.SphereGeometry(200, 32, 20), SKY_V, SKY_F, { ...K.uniforms, uSun }, { side: THREE.BackSide, depthWrite: false, depthTest: true }); sky.frustumCulled = false; sky.renderOrder = -1; sky.name = 'sky';
  yield;
  const wg = new THREE.PlaneGeometry(11.9, 7.9); wg.rotateX(-Math.PI / 2); const water = add(wg, WAT_V, WAT_F, { ...K.uniforms, uSun, ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog) }, { fog: true }); water.position.set(0, .09, -1); water.name = 'water';

  return {
    playerSpawn: { x: 0, z: 14.4, yaw: 0 },
    spawnPoints: [[-15.8, -13.6], [15.6, -13.4], [-4.6, -10.4], [4.6, -10.4], [-11.2, -1], [9.6, -3.6], [-14, 11.2], [12.8, 10.6], [-6, 14.8], [6.4, 15], [0, 6.6], [-11.2, -5.4]],
    bg: '#8a2a2c', fog: [30, 120], amb: '#a894c4', key: '#ffffff', hemi: ['#ffc6a0', '#7a3c50', 1.75], dir: ['#ffcf96', 1.5, [-.5, .8, .35]],
    anim(dt, t, m, c) { cityG.value = Math.min(1.15, .12 + c.key[0] * .8); m.flam.position.y = Math.sin(t * .9) * .035; alive(dt, t, m); m.die1.position.y = Math.sin(t * 1.1 + 1) * .03; m.die2.position.y = Math.sin(t * 1.0 + 3) * .03; },
  };
  yield;
}
