// The 1930s look: one fullscreen pass that inks outlines from depth, ages the colour and runs the picture through an old projector.
import * as THREE from 'three';
const SPLIT = .05; // the gun owns the first 5% of the depth range so world and gun can share one buffer
const V = `varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;
const F = `
precision highp float; precision highp sampler2D;
varying vec2 vUv; uniform sampler2D tC, tD; uniform vec2 px; uniform float t, ink, wear, sepia, scale; uniform vec2 nfW, nfG;
vec3 px3(vec2 u){ vec3 v = max(textureLod(tC, u, 0.).rgb, 0.); return min(mix(v * 12.92, 1.055 * pow(v, vec3(1. / 2.4)) - .055, step(.0031308, v)), 1.); }
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1,0)), f.x), mix(h2(i + vec2(0,1)), h2(i + 1.), f.x), f.y); }
// 1/z. It is linear across any flat surface, so its second difference is zero except at real edges
float iz(vec2 u){ float d = texture2D(tD, u).x; bool g = d < ${SPLIT.toFixed(2)}; vec2 nf = g ? nfG : nfW; d = g ? d / ${SPLIT.toFixed(2)} : (d - ${SPLIT.toFixed(2)}) / ${(1 - SPLIT).toFixed(2)};
  return mix(1. / nf.x, 1. / nf.y, d) + (g ? 60. : 0.); }
void main(){
  float f8 = floor(t * 8.), f12 = floor(t * 12.);
  vec2 uv = vUv + (vec2(h1(f12), h1(f12 + 7.)) - .5) * px * 1.4 * wear;           // gate weave
  vec3 c = px3(uv);
  // ---- hand-inked outline: the sample point wobbles on eights, line weight swells and thins
  vec2 wob = (vec2(vn(uv / px * .018 / scale + f8 * 3.7), vn(uv / px * .018 / scale + 40. + f8 * 5.1)) - .5) * px * 2.2 * scale;
  vec2 e = uv + wob; float w = scale * (1.05 + 1.15 * vn(uv / px * .011 / scale + 9.)); vec2 o = px * w;
  float m = iz(e), a = iz(e + vec2(o.x, 0.)), b = iz(e - vec2(o.x, 0.)), p = iz(e + vec2(0., o.y)), q = iz(e - vec2(0., o.y));
  float base = m > 50. ? m - 60. : m, z = 1. / max(base, 1e-4);
  float gun = step(50., m), any = step(50., max(max(a, b), max(p, q)));
  float lap = max(abs(a + b - 2. * m), abs(p + q - 2. * m)) / max(base, .01);
  float thr = mix(.075 + z * .0045, .05, gun); float line = smoothstep(thr, thr * 2., lap); line = max(line, any * (1. - gun));
  line *= mix(1. - smoothstep(26., 60., z) * .85, 1., gun);
  // ---- grounding: soft contact shade where a surface sits just behind something nearer
  float occ = 0.; { float R = clamp(.16 * px.y * 900. / max(z, .8), 3. * px.y, .035) * 1.; vec2 k = vec2(R * px.x / px.y, R); 
    for (int i = 0; i < 8; i++) { float q = .39 + float(i) * .7854; float h = iz(uv + vec2(cos(q), sin(q)) * k); h = h > 50. ? h - 60. : h; float dz = z - 1. / max(h, 1e-4); occ += smoothstep(.04, .22, dz) * (1. - smoothstep(.7, 1.6, dz)); } occ *= .125 * (1. - gun) * (1. - smoothstep(16., 34., z)); }
  // ---- soft anti-alias where there is no ink
  vec3 n = px3(uv + px * .5), s = px3(uv - px * .5); c = mix(c, (n + s) * .5, .45);
  c = 1. - pow(1. - min(c, 1.), vec3(1.5)); // print it a stop brighter
  // ---- halation: bright bulbs bleed warm light into the print
  vec3 gl = vec3(0.); for (int i = 0; i < 6; i++) { float q = float(i) * 1.0472 + .4; vec2 e2 = vec2(cos(q), sin(q)); gl += max(textureLod(tC, vUv + e2 * px * 9. * scale, 3.).rgb - .5, 0.) + max(textureLod(tC, vUv + e2.yx * px * 24. * scale, 4.5).rgb - .42, 0.) * .8; }
  gl = min(gl * .11, vec3(.42)); c = 1. - (1. - c) * (1. - gl * vec3(1., .74, .42)); c *= 1. - occ * .4;
  // ---- cel paint: gently banded light, then aged inks on warm stock
  float l = dot(c, vec3(.3, .56, .14)); float bl = floor(l * 7. + .5) / 7.; c *= mix(1., (bl + .04) / (l + .04), .38); l = dot(c, vec3(.3, .56, .14));
  float k = l * l * (3. - 2. * l); k = mix(l, k, .45);
  vec3 old = k < .5 ? mix(vec3(.075, .047, .035), vec3(.52, .36, .21), k * 2.) : mix(vec3(.52, .36, .21), vec3(.985, .915, .74), k * 2. - 1.);
  float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
  float keep = smoothstep(.3, .75, sat);
  vec3 tech = mix(old, c * vec3(1.03, .97, .86) + vec3(.03, .02, .012), .5 + .24 * keep);
  float redness = clamp((c.r - max(c.g, c.b)) * 1.8, 0., 1.);
  c = mix(tech, mix(old, vec3(old.r * 1.12, old.g * .62, old.b * .5), redness * .5), sepia);
  { vec2 hp = gl_FragCoord.xy / scale + wob / px * .8; float h1a = abs(fract((hp.x + hp.y) / 5.2) - .5), h2a = abs(fract((hp.x - hp.y) / 5.2) - .5); float dk = 1. - smoothstep(.10, .34, l);
    float ha = smoothstep(.5 - .17 * clamp(dk, 0., 1.) - .1, .5, h1a + .02) * step(.12, dk), hb = smoothstep(.36, .5, h2a) * smoothstep(.75, 1.1, dk); c *= 1. - (ha * .15 + hb * .08) * (1. - gun * .6); }
  c = mix(c, vec3(.07, .04, .032), line * ink * .96);
  // ---- projector
  vec2 d = vUv - .5; float vg = dot(d, d); c *= 1. - smoothstep(.17, .62, vg) * .55;
  float g = h2(floor(gl_FragCoord.xy / max(1., scale * .8)) + f12 * vec2(17., 31.)) - .5; c += g * (.075 + .04 * sepia) * (1. - .5 * l);
  if (wear > 0.) {
    c *= 1. + (h1(f12 + 3.) - .5) * .035 * wear;
    float sx = h1(floor(t * 2.3) + 11.); float sc = (1. - smoothstep(0., px.x * 1.1 * scale, abs(vUv.x - sx - (vn(vec2(vUv.y * 5., f8)) - .5) * .004))) * step(.62, h1(floor(t * 2.3) + 5.)); c += sc * .16 * wear * vn(vec2(vUv.y * 30., f12));
    vec2 cell = vUv / px / (90. * scale), ci = floor(cell); float r = h2(ci + f12 * 1.7); if (r > .994) { vec2 cp = fract(cell) - .5; float bb = length(cp * vec2(1., 1.6 + r)) + vn(cell * 9.) * .06; c = mix(c, vec3(r > .997 ? .95 : .05), (1. - smoothstep(.05, .09, bb)) * .7 * wear); }
  }
  gl_FragColor = vec4(c, 1.);
}`;
export function createFilm(renderer, { samples = 0 } = {}) {
  const gl = renderer.getContext(); let rt = null, w = 0, h = 0; const hdr = !!(gl.getExtension('EXT_color_buffer_half_float') || gl.getExtension('EXT_color_buffer_float'));
  const u = { tC: { value: null }, tD: { value: null }, px: { value: new THREE.Vector2() }, t: { value: 0 }, ink: { value: 1 }, wear: { value: 1 }, sepia: { value: 0 }, scale: { value: 1 }, nfW: { value: new THREE.Vector2() }, nfG: { value: new THREE.Vector2() } };
  const mat = new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: F, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const quad = new THREE.Mesh(geo, mat); quad.frustumCulled = false; const sc = new THREE.Scene(), cam = new THREE.Camera(); sc.add(quad);
  const size = new THREE.Vector2();
  function fit() {
    renderer.getDrawingBufferSize(size); if (rt && size.x === w && size.y === h) return; w = size.x; h = size.y; rt?.depthTexture?.dispose(); rt?.dispose();
    const dt = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    rt = new THREE.WebGLRenderTarget(w, h, { depthTexture: dt, samples, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType });
    u.tC.value = rt.texture; u.tD.value = dt; u.px.value.set(1 / w, 1 / h);
  }
  return {
    set({ mode, calm }) { u.sepia.value = mode === 'ink' ? 1 : 0; u.wear.value = calm ? 0 : 1; },
    render(scene, camera, gunScene, gunCam, time) {
      fit(); u.t.value = time % 512; u.scale.value = Math.max(.75, Math.min(w, h) / 480); u.nfW.value.set(camera.near, camera.far); if (gunCam) u.nfG.value.set(gunCam.near, gunCam.far);
      renderer.setRenderTarget(rt); renderer.clear(); gl.depthRange(SPLIT, 1); renderer.render(scene, camera);
      if (gunScene) { gl.depthRange(0, SPLIT); renderer.render(gunScene, gunCam); }
      gl.depthRange(0, 1); renderer.setRenderTarget(null); renderer.render(sc, cam);
    },
  };
}
