// The signature: three physical slot drums in a housing, payline aimed at the player's eye.
import * as THREE from 'three';
import { getStripTexture } from './skins.js';
import { shared, lathe, xf, plate, rrShape, ball, hardBox, hose } from './kit.js';

export const DRUM_R = .05, DRUM_W = .049, PITCH = .0525, CELL_H = .046, CELL_ANG = CELL_H / DRUM_R;
export const HOUSE = { x: 0, y: .052, z: .012, tilt: .30, yaw: -.12 };
const ARC = 1.9; // drum surface is modelled +-1.9 rad either side of the payline; the back is inside the housing

let drumGeo = null;
export function drumGeometry() {
  if (drumGeo) return drumGeo;
  const seg = 22, pos = [], nor = [], uv = [], idx = [], id = [];
  for (let i = 0; i < 3; i++) {
    const cx = (i - 1) * PITCH, base = pos.length / 3;
    const xs = [[-DRUM_W / 2, -.0025, 0], [-DRUM_W / 2 + .0025, 0, .05], [DRUM_W / 2 - .0025, 0, .95], [DRUM_W / 2, -.0025, 1]];
    for (let j = 0; j <= seg; j++) { const a = (j / seg * 2 - 1) * ARC; for (const [x, dr, u] of xs) { const r = DRUM_R + dr; pos.push(cx + x, Math.sin(a) * r, Math.cos(a) * r); nor.push(0, Math.sin(a), Math.cos(a)); uv.push(u, a); id.push(i); } }
    for (let j = 0; j < seg; j++) for (let k = 0; k < 3; k++) { const p = base + j * 4 + k; idx.push(p, p + 1, p + 5, p, p + 5, p + 4); }
  }
  const g = drumGeo = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aReel', new THREE.Float32BufferAttribute(id, 1)); g.setIndex(idx);
  return g;
}

export function drumMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uStrip: { value: getStripTexture() }, uPos: { value: new THREE.Vector3() }, uBlur: { value: new THREE.Vector3() }, uGlowA: { value: new THREE.Vector3() }, uG0: { value: new THREE.Color() }, uG1: { value: new THREE.Color() }, uG2: { value: new THREE.Color() }, uTime: shared.uTime },
    vertexShader: `attribute float aReel; varying vec2 vUv; varying float vR; varying vec3 vN, vV;
      void main(){ vUv = uv; vR = aReel; vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform sampler2D uStrip; uniform vec3 uPos, uBlur, uGlowA, uG0, uG1, uG2; uniform float uTime; varying vec2 vUv; varying float vR; varying vec3 vN, vV;
      void main(){
        float pos, blur, ga; vec3 gc;
        if (vR < .5) { pos = uPos.x; blur = uBlur.x; ga = uGlowA.x; gc = uG0; } else if (vR < 1.5) { pos = uPos.y; blur = uBlur.y; ga = uGlowA.y; gc = uG1; } else { pos = uPos.z; blur = uBlur.z; ga = uGlowA.z; gc = uG2; }
        float off = vUv.y / ${CELL_ANG.toFixed(6)}; // cells above the payline
        float cell = pos + off;
        vec2 q = vec2(vUv.x, (cell + .5) / 12.);
        vec4 art = texture2D(uStrip, q);
        if (blur > .002) { float b = blur / 12.; art += texture2D(uStrip, q + vec2(0., b * .5)) + texture2D(uStrip, q - vec2(0., b * .5)) + texture2D(uStrip, q + vec2(0., b)) + texture2D(uStrip, q - vec2(0., b)) + texture2D(uStrip, q + vec2(0., b * .25)) + texture2D(uStrip, q - vec2(0., b * .25)); art /= 7.; }
        float mid = 1. - smoothstep(.44, .56, abs(off));
        vec3 paper = mix(vec3(1., .87, .64), vec3(1., .80, .52), abs(vUv.x - .5) * 1.4);
        float sep = 1. - smoothstep(.0, .022, abs(abs(fract(cell) - .5) - .5) * 0. + abs(fract(cell + .5) - .0) * step(fract(cell + .5), .5) + (1. - fract(cell + .5)) * step(.5, fract(cell + .5)));
        paper = mix(paper, vec3(.80, .42, .16), sep * .75 * (1. - min(1., blur * 3.)));
        vec2 c = vec2(vUv.x - .5, off); float ray = step(0., sin(atan(c.y, c.x) * 12. + uTime * 3.));
        paper = mix(paper, mix(gc * 1.15 + .06, mix(gc, vec3(1.), .55), ray), ga * mid);
        float pl = (1. - smoothstep(.012, .022, abs(off))); paper = mix(paper, vec3(.78, .045, .03), pl * .8);
        vec3 col = paper * (1. - art.a) + art.rgb;
        float rim = 1. - smoothstep(.045, .055, min(vUv.x, 1. - vUv.x)); float tooth = step(.5, fract(cell * 4.));
        col = mix(col, mix(vec3(.62, .06, .03), vec3(.95, .47, .10), tooth), rim);
        col *= mix(.34, 1., mid) * (1. + .22 * ga * mid);
        col *= mix(.55, 1., smoothstep(1.25, .35, abs(vUv.y)));
        vec3 R = reflect(-normalize(vV), normalize(vN));
        col += vec3(1., .95, .85) * .16 * smoothstep(.55, .62, R.y) * smoothstep(.80, .72, R.y);
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
      }`,
  });
}

/** Housing pieces into kit part `part`, leaving the window open. style: {bezel, trim, deco(K, put)} */
export function buildHousing(K, part, style) {
  const put = (g) => xf(xf(g, 0, 0, 0, -HOUSE.tilt), 0, 0, 0, 0, HOUSE.yaw).translate(HOUSE.x, HOUSE.y, HOUSE.z);
  const S = rrShape(.194, .118, .022); S.holes.push(rrShape(.160, .078, .009, new THREE.Path()));
  K.add(part, put(xf(plate(S, .018, .004, 4), 0, 0, .024)), style.bezel, { ao: .15, ...(style.bezelOpt || {}) });
  for (const y of [-1, 1]) K.add(part, put(xf(hardBox(.166, .0088, .003), 0, y * .0485, .0455)), 'ink'); // channel the bulbs sit in
  // dark well behind the window lip so no daylight leaks past the drums
  for (const s of [-1, 1]) K.add(part, put(xf(hardBox(.003, .086, .05), s * .0812, 0, .004)), 'ink');
  // brass dividers ride between the drums
  for (const s of [-1, 1]) K.add(part, put(xf(xf(lathe([[.040, .0021], [.0535, .0021], [.0535, -.0021], [.040, -.0021]], 12, .5, 0, Math.PI), 0, 0, 0, 0, Math.PI / 2, 0), s * PITCH / 2, 0, 0, Math.PI)), 'brass');
  // hood wraps round the front and underneath
  K.add(part, put(xf(lathe([[.052, .083], [.060, .083], [.064, .079], [.064, -.079], [.060, -.083], [.052, -.083]], 20, .7, -.72, 4.58), 0, 0, 0, 0, Math.PI / 2, 0)), style.hood || 'skin');
  // cheeks with hub caps
  for (const s of [-1, 1]) {
    K.add(part, put(xf(lathe([[0, .010], [.046, .010], [.050, .006], [.062, .006], [.066, .002], [.066, -.006], [0, -.006]], 22, .5), s * .087, 0, -.002, 0, s * Math.PI / 2, 0)), style.cheek || 'silver');
    K.add(part, put(xf(lathe([[0, .016], [.010, .015], [.014, .009], [.03, .010], [.034, .006], [.034, 0]], 12, .5), s * .091, 0, -.002, 0, s * Math.PI / 2, 0)), style.hub || 'engrave');
  }
  // payline pointers, big enough to read on a phone
  const tri = new THREE.Shape(); tri.moveTo(0, -.0125); tri.lineTo(.0165, 0); tri.lineTo(0, .0125); tri.closePath();
  const dk = new THREE.Shape(); dk.moveTo(-.003, -.017); dk.lineTo(.0215, 0); dk.lineTo(-.003, .017); dk.closePath();
  for (const s of [-1, 1]) { const r = s > 0 ? Math.PI : 0; K.add(part, put(xf(plate(dk, .005, .001), -s * .0955, 0, .043, 0, 0, r)), 'ink'); K.add(part, put(xf(plate(tri, .008, .002), -s * .0935, 0, .045, 0, 0, r)), style.pointer || 'red', { em: .55 }); }
  // marquee bulbs along the top and bottom lip
  if (style.bulbs !== false) for (let i = 0; i < 9; i++) for (const y of [-1, 1]) {
    const g = new THREE.SphereGeometry(.0050, 6, 2, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2); const x = (i - 4) * .0195; K.add(part, put(xf(g, x, y * .0485, .0475)), 'bulb', { em: 1.02 + ((i + (y > 0 ? 0 : 4)) % 8) / 8.2 });
  }
  if (style.tube) for (const y of [-1, 1]) K.add(part, put(hose([[-.092, y * .040, .044], [-.082, y * .0595, .044], [.082, y * .0595, .044], [.092, y * .040, .044]], .0036, 6, 4)), style.tube);
  style.deco && style.deco(put);
  return put;
}

/** one-armed-bandit lever on the right cheek; pivots around X at the hub */
export function buildLever(K, put) {
  K.part('lever', HOUSE.x + .104, HOUSE.y, HOUSE.z);
  K.add('lever', xf(lathe([[0, .008], [.013, .008], [.015, .004], [.015, -.008]], 12), .106, HOUSE.y, HOUSE.z, 0, Math.PI / 2, 0), 'brass');
  K.add('lever', xf(new THREE.CylinderGeometry(.0042, .0056, .082, 8), .112, HOUSE.y + .036, HOUSE.z + .022, .55, 0, 0), 'steel');
  K.add('lever', xf(ball(.0165, 12, 9), .112, HOUSE.y + .076, HOUSE.z + .046), 'red', { ao: .2 });
  void put;
}
