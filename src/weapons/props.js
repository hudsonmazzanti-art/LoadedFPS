// Pickups, projectiles and the instanced poker chip.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, loungeMaterial, glassMaterial, xf, box, ball, lathe, plate, torus, decal, decalDisc } from './kit.js';
import { dieGeos, addDie, suit } from './guns.js';
import { limb } from './hands.js';

const PI = Math.PI, TAU = PI * 2;
const up = (pts, seg = 20, c = .6) => xf(lathe(pts.map(([r, y]) => [r, -y]), seg, c), 0, 0, 0, PI / 2); // lathe round Y
const cache = {};
/** returns fresh Meshes over cached geometry */
function cached(key, build) {
  let c = cache[key];
  if (!c) { const K = new Kit('house'); build(K); c = cache[key] = {}; if (K.parts.glass) { c.glass = K.mesh('glass', glassMaterial(true)).geometry; } c.geo = K.flat(loungeMaterial('house', { fog: true }), ['glass']).geometry; }
  const m = new THREE.Mesh(c.geo, loungeMaterial('house', { fog: true, side: THREE.FrontSide })); m.name = key;
  if (c.glass) { const g = new THREE.Mesh(c.glass, glassMaterial(true)); g.renderOrder = 2; m.add(g); }
  return m;
}

const PICK = {
  // a tiki-lounge sunrise with cherry, orange wheel, straw and a paper umbrella; ~.62 m tall, stands on y=0
  drink(K) {
    K.add('body', up([[0, 0], [.135, 0], [.14, .006], [.14, .022], [.13, .028], [0, .028]], 28), 'mustard');
    K.add('body', up([[.105, .028], [.105, .031], [0, .031]], 24), 'red');
    K.add('body', up([[0, .031], [.082, .031], [.086, .038], [.030, .050], [.018, .066], [.026, .080], [.018, .094], [.018, .120], [.05, .135]], 22), 'ivory', { tint: .95 });
    const bands = [['#d8321f', .135, .19], ['#f2622a', .19, .245], ['#f58a2e', .245, .30], ['#f8b63c', .30, .355]], r = (y) => .05 + .095 * Math.pow(Math.max(0, Math.min(1, (y - .135) / .20)), .55);
    for (const [c, a, b] of bands) { const p = []; for (let i = 0; i <= 3; i++) { const y = a + (b - a) * i / 3; p.push([r(y), y]); } K.add('body', up(p, 24), c, { em: .55, ao: .1 }); }
    K.add('body', up([[.146, .355], [0, .357]], 24), '#ffd98a', { em: .6, ao: 0 });
    const gl = []; for (let i = 0; i <= 8; i++) { const y = .128 + i * .037; gl.push([r(y) + .010, y]); } K.add('glass', up(gl, 24), '#fff0d2');
    K.add('body', xf(torus(.156, .005, 6, 28), 0, .424, 0, PI / 2), 'ivory', { em: .4 });
    // orange wheel on the rim
    K.add('body', xf(up([[0, -.012], [.070, -.012], [.076, -.006], [.076, .006], [.070, .012], [0, .012]], 22), -.145, .425, .02, PI / 2, .25, 0), '#f2762e');
    for (const s of [-1, 1]) { K.add('body', xf(new THREE.CircleGeometry(.065, 22), -.145 + s * .0035, .425, .02 + s * .0135, 0, s > 0 ? .25 : PI + .25, 0), '#ffe3a8', { ao: 0 }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; const S = new THREE.Shape(); S.moveTo(Math.cos(a) * .012, Math.sin(a) * .012); S.lineTo(Math.cos(a - .36) * .056, Math.sin(a - .36) * .056); S.lineTo(Math.cos(a + .36) * .056, Math.sin(a + .36) * .056); S.closePath(); K.add('body', xf(new THREE.ShapeGeometry(S), -.145 + s * .004, .425, .02 + s * .0145, 0, s > 0 ? .25 : PI + .25, 0), '#f58a2e', { ao: 0 }); } }
    // straw
    K.add('body', limb([.03, .20, -.05], [.075, .545, -.085], .0095, 8), 'pink'); K.add('body', limb([.075, .545, -.085], [.145, .585, -.09], .0095, 8), 'pink');
    // umbrella
    const um = (g) => xf(xf(g, 0, 0, 0, .12, 0, -.42), .075, .335, .05);
    K.add('body', um(limb([0, 0, 0], [0, .265, 0], .005, 6)), 'walnut');
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = (i + 1) / 12 * TAU, R = .135, g = new THREE.BufferGeometry(), v = [0, .255, 0, Math.cos(b) * R, .185, Math.sin(b) * R, Math.cos(a) * R, .185, Math.sin(a) * R]; g.setAttribute('position', new THREE.Float32BufferAttribute([...v, v[0], v[1] - .004, v[2], v[6], v[7] - .004, v[8], v[3], v[4] - .004, v[5]], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2)); g.computeVertexNormals(); K.add('body', um(g), i % 2 ? 'ivory' : i % 4 ? 'pink' : 'teal', { ao: .2, em: .15 }); }
    K.add('body', um(xf(ball(.012, 8, 6), 0, .262, 0)), 'red');
    // cherry
    K.add('body', xf(ball(.034, 12, 8), -.045, .375, .085), 'red', { em: .2 }); K.add('body', limb([-.045, .40, .085], [-.075, .47, .11], .004, 5), 'felt');
  },
  // a fat enamel heart with a brass rim: health, and nothing else
  heart(K) {
    const H = k => { const S = new THREE.Shape(), q = v => v * k; S.moveTo(0, q(-.26)); S.bezierCurveTo(q(-.10), q(-.15), q(-.30), q(-.03), q(-.29), q(.12)); S.bezierCurveTo(q(-.28), q(.29), q(-.06), q(.29), 0, q(.14)); S.bezierCurveTo(q(.06), q(.29), q(.28), q(.29), q(.29), q(.12)); S.bezierCurveTo(q(.30), q(-.03), q(.10), q(-.15), 0, q(-.26)); return S; };
    K.add('body', xf(plate(H(1.16), .09, .015), 0, .2, -.045), 'mustard', { em: .6 }); K.add('body', xf(plate(H(1), .16, .03), 0, .2, -.08), 'red', { em: .7 });
    for (const s of [-1, 1]) K.add('body', xf(ball(.035, 10, 8), -.13, .34, s * .105), 'ivory', { em: .8 });
  },
  // big power-up die: ivory, glowing pips, brass atom-age orbit ring; centred on the origin
  die(K) {
    addDie(K, 'body', [0, 0, 0], .17, { pz: 5, nz: 2, px: 3, nx: 4, py: 6, ny: 1 }, 'ivory', 'glowPink', [0, 0, 0], { s: 3, em: .35, pem: 1, pr: .2 });
    for (const g of dieGeos(.17, { pz: 5, nz: 2, px: 3, nx: 4, py: 6, ny: 1 }, .255)) K.add('body', g.scale(.9985, .9985, .9985), 'ink', { ao: 0 });
    K.add('body', xf(torus(.31, .010, 7, 40), 0, 0, 0, PI / 2 - .3, .25, 0), 'mustard', { em: .7 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; K.add('body', xf(xf(ball(.022, 9, 6), Math.cos(a) * .31, Math.sin(a) * .31, 0), 0, 0, 0, PI / 2 - .3, .25, 0), 'bulb', { em: 1.02 + i / 7 }); }
  },
};
const PROJ = {
  card(K) { const S = new THREE.Shape(); const w = .115, h = .165, r = .024; S.moveTo(-w + r, -h); S.lineTo(w - r, -h); S.quadraticCurveTo(w, -h, w, -h + r); S.lineTo(w, h - r); S.quadraticCurveTo(w, h, w - r, h); S.lineTo(-w + r, h); S.quadraticCurveTo(-w, h, -w, h - r); S.lineTo(-w, -h + r); S.quadraticCurveTo(-w, -h, -w + r, -h);
    // lies flat in XZ like a thrown card, long side along the flight; spin it round Y
    const f = (g) => xf(g, 0, 0, 0, -PI / 2); K.add('body', f(xf(plate(S, .008, .002), 0, 0, -.004)), 'ivory', { em: .65 }); K.add('body', f(xf(decal('ace', .205, .300), 0, 0, .0065)), 'decal', { em: .75, ao: 0 }); K.add('body', f(xf(xf(decal('back', .205, .300), 0, 0, 0, 0, PI), 0, 0, -.0065)), 'decal', { em: .75, ao: 0 }); },
  chip(K) { const f = (g) => xf(g, 0, 0, 0); K.add('body', f(up([[.128, -.021], [.138, -.016], [.138, .016], [.128, .021]], 24)), 'red', { em: .5 }); for (let i = 0; i < 8; i++) K.add('body', xf(box(.012, .034, .040, .002), Math.cos(i / 8 * TAU) * .1345, 0, Math.sin(i / 8 * TAU) * .1345, 0, -i / 8 * TAU), 'ivory', { em: .6 });
    for (const s of [-1, 1]) K.add('body', xf(decalDisc('chip', .0001, .130, 24), 0, s * .0212, 0, -s * PI / 2), 'decal', { em: .6, ao: 0 }); },
  laser(K) { K.add('body', lathe([[0, .42], [.018, .30], [.030, .1], [.030, -.30], [.018, -.38], [0, -.42]], 8), '#ff3d5c', { em: 1, gloss: 0, ao: 0 }); K.add('body', xf(lathe([[0, .30], [.016, .1], [.018, -.34], [0, -.44]], 6), 0, .017, 0), '#fff0d2', { em: 1, gloss: 0, ao: 0 }); K.add('body', xf(lathe([[0, .30], [.016, .1], [.018, -.34], [0, -.44]], 6), 0, -.017, 0), '#fff0d2', { em: 1, gloss: 0, ao: 0 }); for (let i = 0; i < 2; i++) K.add('body', xf(torus(.055, .009, 5, 14), 0, 0, .12 + i * .16), '#f3b63a', { em: 1, ao: 0 }); },
  die(K) { addDie(K, 'body', [0, 0, 0], .105, { pz: 5, nz: 2, px: 3, nx: 4, py: 6, ny: 1 }, 'red', 'ivory', [0, 0, 0], { s: 2, em: .45, pem: .8, pr: .21 }); },
  ball(K) { K.add('body', ball(.12, 16, 11), 'ivory', { em: .45 }); K.add('body', torus(.119, .012, 6, 26), 'mustard', { em: .8 }); K.add('body', xf(torus(.119, .012, 6, 26), 0, 0, 0, 0, PI / 2), 'red', { em: .6 }); },
  // a fat horseshoe lying flat, seven nail holes, gold rim
  shoe(K) { const S = new THREE.Shape(); S.absarc(0, 0, .30, -.95, PI + .95, false); S.absarc(0, 0, .175, PI + .95, -.95, true); S.closePath(); const f = g => xf(g, 0, 0, 0, -PI / 2); K.add('body', f(xf(plate(S, .05, .012, 10), 0, 0, -.025)), 'steel', { em: .4 }); for (let i = 0; i < 7; i++) { const a = -.55 + i * (PI + 1.1) / 6; for (const s of [-1, 1]) K.add('body', xf(new THREE.CircleGeometry(.022, 8), Math.cos(a) * .238, s * .040, -Math.sin(a) * .238, -s * PI / 2), 'ink'); } for (const s of [-1, 1]) K.add('body', xf(box(.15, .075, .07, .012), Math.cos(-.95) * .238 * s, 0, .19), 'mustard', { em: .5 }); },
  coin(K) { K.add('body', up([[.075, -.012], [.085, -.007], [.085, .007], [.075, .012]], 20), 'copper', { em: .35, metal: .5 }); for (const s of [-1, 1]) K.add('body', xf(decalDisc('coin', .0001, .0765, 20), 0, s * .0121, 0, -s * PI / 2), 'decal', { em: .55, ao: 0 }); },
};
// flight along +Z: laser is modelled nose at +Z (symmetrical), chip and coin fly flat like a skimmed disc

export const pickupProp = (kind) => cached('pick_' + kind, PICK[kind] || PICK.die);
export const projectileProp = (kind) => cached('proj_' + kind, PROJ[kind] || PROJ.chip);

// ------------------------------------------------------------------ instanced poker chip
// instanceColor tints the clay; the edge dashes, ring and pip stay cream. .28 m wide, .04 m thick, origin at its middle.
export function chipInstanced(capacity) {
  const list = [], R = .14, H = .02, n = 16, tint = (g, cream, shade = 1) => { const c = g.attributes.position.count, a = new Float32Array(c), col = new Float32Array(c * 3).fill(shade); a.fill(cream); g.setAttribute('aCream', new THREE.BufferAttribute(a, 1)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); list.push(g.index ? g.toNonIndexed() : g); };
  const ring = (r0, r1, y0, y1, a0, a1) => { const g = new THREE.BufferGeometry(), p = [[r0, y0, a0], [r0, y0, a1], [r1, y1, a1], [r0, y0, a0], [r1, y1, a1], [r1, y1, a0]].flatMap(([r, y, a]) => [Math.cos(a) * r, y, Math.sin(a) * r]); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2)); g.computeVertexNormals(); return g; };
  for (let i = 0; i < n; i++) {
    const b = i / n * TAU, a = (i + 1) / n * TAU, st = i % 4 === 0 ? 1 : 0;
    tint(ring(R - .008, R, H, H - .008, b, a).scale(1, 1, 1), st, 1.1); tint(ring(R, R, H - .008, -H, b, a), st, .85);
    tint(ring(.098, R - .008, H, H, b, a), st); tint(ring(.086, .098, H, H, b, a), 1); tint(ring(R - .008, .0, -H, -H, b, a), 0, .7);
  }
  { const g = new THREE.CircleGeometry(.086, n); g.rotateX(-PI / 2); g.translate(0, H, 0); tint(g, 0, .92); }
  { const g = new THREE.ShapeGeometry(suit('diamond', .06), 2); g.rotateX(-PI / 2); g.translate(0, H + .002, 0); tint(g, 1); }
  const geo = mergeGeometries(list); const p = geo.attributes.position, N = geo.attributes.normal; // rounder edge shading
  for (let i = 0; i < p.count; i++) if (Math.abs(N.getY(i)) < .9) { const x = p.getX(i), z = p.getZ(i), l = Math.hypot(x, z) || 1, y = N.getY(i); const q = Math.sqrt(1 - y * y); N.setXYZ(i, x / l * q, y, z / l * q); }
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCream; varying float vHi;')
      .replace('#include <color_vertex>', `vColor = vec4(1.); vec3 ic = vec3(.69,.03,.013);
        #ifdef USE_INSTANCING_COLOR
          ic = instanceColor.rgb;
        #endif
        vColor.rgb = color * mix(ic, vec3(1., .86, .62), aCream);`);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * .16; vec3 rr = reflect(-normalize(vViewPosition), normal); outgoingLight += vec3(1.,.93,.8) * .10 * smoothstep(.55,.65,rr.y) * smoothstep(.9,.8,rr.y);\n#include <opaque_fragment>').replace('varying float vHi;', '');
    s.vertexShader = s.vertexShader.replace(' varying float vHi;', '');
  };
  const m = new THREE.InstancedMesh(geo, mat, capacity); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const c = new THREE.Color('#d8321f'); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3); for (let i = 0; i < capacity; i++) m.setColorAt(i, c);
  m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; return m;
}
