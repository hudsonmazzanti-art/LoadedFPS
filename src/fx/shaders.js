import * as THREE from 'three';

const FOG_V = `
varying float vFogD;
`;
const FOG_F = `
varying float vFogD;
#ifdef USE_FOG
uniform vec3 fogColor;
#ifdef FOG_EXP2
uniform float fogDensity;
#else
uniform float fogNear; uniform float fogFar;
#endif
#endif
vec3 applyFog(vec3 c, float maxAmt){
#ifdef USE_FOG
  #ifdef FOG_EXP2
  float f = 1.0 - exp(-fogDensity*fogDensity*vFogD*vFogD);
  #else
  float f = smoothstep(fogNear, fogFar, vFogD);
  #endif
  return mix(c, fogColor, f*maxAmt);
#else
  return c;
#endif
}
`;
const HASH = `
float hash(float n){ return fract(sin(n*12.9898+4.137)*43758.5453); }
`;
const DEAD = `gl_Position = vec4(2.0,2.0,2.0,1.0);`;
const MAT = { depthWrite: false, depthTest: true, forceSinglePass: true, transparent: true, side: THREE.DoubleSide, fog: true };
const uniforms = (time, extra) => ({
  uTime: time, fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 1000 }, fogDensity: { value: 0 }, ...extra,
});

// ------------------------------------------------------------------ Paper shapes (billboards, streaks, floor decals)
export const T = { DISC: 0, STAR: 1, RING: 2, PUFF: 3, FLAME: 4, SPARK: 5, STREAK: 6, TELE: 7, SUIT: 8, BANG: 9, COIN: 10, SHOE: 11, PIPS: 12, DASHES: 13, HOOP: 14 };
export const SPRITE_LAYOUT = [['iA', 4], ['iB', 4], ['iC', 4], ['iD', 4], ['iE', 4], ['iF', 4], ['iG', 4]];

const SPRITE_V = `
attribute vec4 iA, iB, iC, iD, iE, iF, iG;   // pos,birth | vel(or normal),life | colA,alpha | colB,param | type,s0,s1,seed | rot,spin,drag,grav | mode,pull,lim,minK
uniform float uTime;
varying vec2 vP; varying vec4 vA; varying vec4 vB; varying vec4 vI; varying float vSize;
${FOG_V}
void main(){
  float age = uTime - iA.w;
  vP = position.xy*2.0; vA = iC; vB = iD; vFogD = 0.0; vI = vec4(0.0); vSize = 1.0;
  if (age < 0.0 || age >= iB.w) { ${DEAD} return; }
  float t = age/iB.w;
  float grow = 1.0 - pow(1.0-t, 4.0);
  float size = mix(iE.y, iE.z, grow);
  float rot = iF.x + iF.y*(iF.z > 0.0 ? (1.0-exp(-iF.z*age))/iF.z : age);
  vI = vec4(iE.x, t, iE.w, age);
  vec3 p = iA.xyz;
  if (iG.x > 1.5) {
    vec3 n = iB.xyz; float nl = length(n); n = nl > 1e-4 ? n/nl : vec3(0.0,1.0,0.0);
    vec3 u = normalize(cross(abs(n.y) < 0.9 ? vec3(0.0,1.0,0.0) : vec3(1.0,0.0,0.0), n));
    vec3 v = cross(n, u);
    float c = cos(rot), s = sin(rot); vec2 q = mat2(c,s,-s,c)*vP;
    p += (u*q.x + v*q.y)*size + n*0.025;
    vec4 mv = viewMatrix*vec4(p,1.0);
    vSize = size;
    vFogD = -mv.z; gl_Position = projectionMatrix*mv; return;
  }
  float dr = iF.z;
  p += iB.xyz*(dr > 0.0 ? (1.0-exp(-dr*age))/dr : age);
  p.y -= 0.5*iF.w*age*age;
  vec4 mv = viewMatrix*vec4(p,1.0);
  float dist = max(length(mv.xyz), 1e-3);
  vFogD = dist;
  // keep big shapes from ever filling the screen, and tiny ones from vanishing across the room
  size = max(min(size, dist*abs(iG.z)), dist*iG.w);
  if (iG.z > 0.0) vA.a *= smoothstep(0.35, 1.1, dist);
  float k = max(1.0 - iG.y/dist, 0.35);      // slide toward the eye along the view ray, same apparent size
  mv.xyz *= k; size *= k;
  vec2 q;
  if (iG.x > 0.5) {
    vec3 vel = iB.xyz*(dr > 0.0 ? exp(-dr*age) : 1.0); vel.y -= iF.w*age;
    vec3 dv = mat3(viewMatrix)*vel;
    // project onto the screen plane at this point so streaks converge properly
    vec2 d = dv.xy - mv.xy/min(mv.z,-1e-3)*dv.z;
    float dl = length(d), vl = length(vel);
    d = dl > 1e-4 ? d/dl : vec2(0.0,1.0);
    float len = size*mix(0.35, 1.0, clamp(dl/max(vl,1e-4), 0.0, 1.0));
    q = d*vP.y*len + vec2(d.y,-d.x)*vP.x*size*iD.w;
  } else {
    float c = cos(rot), s = sin(rot);
    q = mat2(c,s,-s,c)*vP*size;
  }
  vSize = size;
  mv.xy += q;
  gl_Position = projectionMatrix*mv;
}`;

const SPRITE_F = `
precision highp float;
varying vec2 vP; varying vec4 vA; varying vec4 vB; varying vec4 vI; varying float vSize;
uniform float uFlash;
${FOG_F}${HASH}
#define PI 3.14159265
float cov(float d){ return clamp(0.5 - d/max(fwidth(d),1e-4), 0.0, 1.0); }
float starEdge(float a, float n, float seed, float inner){
  float x = a/(2.0*PI)*n; float i = mod(floor(x+0.5), n); float f = abs(fract(x+0.5)-0.5)*2.0; // 0 at the tip, 1 in the valley
  return mix(mix(0.72,1.0,hash(i+seed*17.0)), inner, f);
}
float dots(vec2 p, float cell, float rad){       // <0 inside a dot; rad in cells
  mat2 m = mat2(0.866,0.5,-0.5,0.866);
  vec2 g = m*p/cell; return (length(fract(g)-0.5) - rad)*cell;
}
void main(){
  vec2 p = vP; float t = vI.y, seed = vI.z; int ty = int(vI.x+0.5);
  float r = length(p), a = 1.0; vec3 col = vA.rgb;
  if (ty == 0) {                                  // disc that turns into a thin ring
    float hole = smoothstep(0.15, 1.0, t);
    a = cov(r-0.96)*(1.0-cov(r-0.96*hole)*step(0.001,hole));
    col = mix(col, vB.rgb, cov(r-0.55));
  } else if (ty == 1) {                           // jagged starburst, hollows out from the middle
    float e = starEdge(atan(p.y,p.x)+PI, vB.a, seed, 0.46);
    float hole = clamp((t-0.1)/0.82, 0.0, 1.0); hole = 1.0-pow(1.0-hole, 1.35);
    float q = r/e;
    a = cov(q-0.97)*(1.0-cov(q-hole)*step(0.001,hole));
    col = mix(col, vB.rgb, cov(q-mix(0.58,1.0,hole*0.75)));
    a *= uFlash;
  } else if (ty == 2) {                           // ring: fat cut band that thins as it runs out
    float th = vB.a*(1.0-t)*(1.0-t*0.4)+0.012;
    float outer = 0.97;
    a = cov(r-outer)*(1.0-cov(r-(outer-th)));
    col = mix(vB.rgb, col, cov(r-(outer-th*0.45)));
  } else if (ty == 3) {                           // paper puff dissolving through a halftone screen
    float d = r-0.55;
    for (int i=0;i<6;i++){ float fi=float(i); float an = fi*1.047+seed*6.0; float rr = 0.27+0.14*hash(fi+seed*31.0);
      d = min(d, length(p-vec2(cos(an),sin(an))*0.55)-rr); }
    float k = smoothstep(0.12, 1.0, t);
    a = cov(d);
    float rad = mix(0.95, -0.12, clamp(k*1.25 + (r-0.6)*0.45*step(0.001,k), 0.0, 1.0));
    a *= cov(dots(p, 0.2, rad));
    float lit = length(p-vec2(-0.2,0.24))-0.52+0.05*sin(atan(p.y,p.x)*5.0+seed*9.0);
    col = mix(col, vB.rgb, cov(lit));
  } else if (ty == 4) {                           // flame tongue
    float y = p.y*0.5+0.5;
    float sway = sin(y*5.0 - vI.w*17.0 + seed*20.0)*0.16*y;
    float w = 0.62*pow(max(1.0-y,0.0),0.62)*pow(clamp(y*3.4,0.0,1.0),0.5)*(1.0-t*t);
    float dx = abs(p.x-sway);
    float erode = smoothstep(0.45,1.0,t);
    a = cov(dx-w)*cov(erode*0.8-y);
    col = mix(vec3(0.102,0.007,0.0144), col, cov(dx-w*0.86+0.02));
    col = mix(col, vB.rgb, cov(dx-(w*0.62-0.05-y*0.1))*cov(y-0.7+t*0.3));
  } else if (ty == 5) {                           // four point twinkle
    float s = 1.0-pow(abs(t*2.0-0.7)/1.3,2.0);
    vec2 q = abs(p)/max(s,0.05);
    float d = sqrt(q.x+1e-4)+sqrt(q.y+1e-4)-1.0;
    a = cov(d); col = mix(col, vB.rgb, cov(d+0.34));
  } else if (ty == 6) {                           // tapered spark
    float w = (1.0-t)*(p.y > 0.55 ? (1.0-p.y)/0.45 : (p.y+1.0)/1.55);
    float d = abs(p.x)-w; a = cov(d); col = mix(col, vB.rgb, cov(abs(p.x)-w*0.45));
  } else if (ty == 7) {                           // danger zone: rim, marching ticks, dots filling toward the edge
    float ang = atan(p.y,p.x);
    float pop = min(vI.w*9.0, 1.0);
    float R = 0.98*mix(0.7,1.0,1.0-pow(1.0-pop,3.0));
    float px = fwidth(r), th = max(0.07, px*1.8);
    float rim = cov(r-R)*(1.0-cov(r-(R-th)));
    float seg = abs(fract(ang/(2.0*PI)*20.0 + vI.w*0.9)-0.5)-0.27;
    float tick = cov(r-(R-th-0.035))*(1.0-cov(r-(R-th*2.0-0.045)))*smoothstep(0.02,-0.02,seg);
    float front = t*(R-th);
    float cell = clamp(0.2/max(vSize,0.2), 0.03, 0.2);
    float body = cov(r-front)*cov(dots(p, cell, 0.36));
    float edge = cov(r-front)*(1.0-cov(r-(front-0.03)));
    float last = step(0.86,t)*step(0.5,fract(vI.w*11.0));
    a = max(max(rim, tick), max(edge, body));
    col = mix(vec3(0.0123,0.0047,0.0037), mix(col, vB.rgb, max(max(tick, edge), last)), a);
    a = max(a, cov(r-R-0.025)*0.5);
  } else if (ty > 8 && ty != 15) {                // hand-inked: a fat dark outline round a flat colour
    vec3 ink = vec3(0.0123,0.0047,0.0037); float d = 1.0, in_ = 1.0, pop = smoothstep(1.0, 0.55, t);
    if (ty == 9) {                                // bang: uneven points, pale heart, bites itself hollow
      float e = starEdge(atan(p.y,p.x)+PI, vB.a, seed, 0.44); float q = r/e, hole = smoothstep(0.35,1.0,t);
      a = cov(q-0.98)*(1.0-cov(q-hole)*step(0.001,hole)); col = mix(ink, vA.rgb, cov(q-0.80)*(1.0-cov(q-hole-0.13)*step(0.001,hole))); col = mix(col, vB.rgb, cov(q-0.50)*step(hole,0.45)); a *= mix(1.0,uFlash,0.5);
    } else if (ty == 10) {                        // coin turning on its edge
      vec2 q = vec2(p.x/max(abs(cos(vI.w*26.0+seed*6.0)),0.22), p.y); r = length(q); a = cov(r-0.92); col = mix(ink, vA.rgb, cov(r-0.76)); col = mix(col, vB.rgb, cov(abs(r-0.52)-0.07)); col = mix(col, vB.rgb, cov(max(abs(q.x)-0.09,abs(q.y)-0.3)));
    } else if (ty == 11) {                        // horseshoe
      vec2 q = vec2(abs(p.x), p.y); d = abs(length(vec2(q.x, max(q.y,0.0)*0.95+min(q.y,0.0)*0.12))-0.60)-0.26; d = max(d, -q.y-0.80); a = cov(d); col = mix(ink, vA.rgb, cov(d+0.10)); col = mix(col, ink, cov(length(vec2(abs(q.x-0.59),abs(abs(q.y-0.02)-0.32)))-0.075));
    } else if (ty == 12) {                        // die face, param = number
      vec2 q = abs(p); d = length(max(q-0.56,0.0))-0.24; a = cov(d); col = mix(ink, vA.rgb, cov(d+0.13)); float w = floor(vB.a+0.5), k = 1.0; if (mod(w,2.0) > 0.5) k = min(k, r-0.15); if (w > 1.5) k = min(k, min(length(p-vec2(0.36)),length(p+vec2(0.36)))-0.15); if (w > 3.5) k = min(k, min(length(p-vec2(0.36,-0.36)),length(p-vec2(-0.36,0.36)))-0.15); col = mix(col, vB.rgb, cov(k));
    } else if (ty == 13) {                        // little strokes flying outward, the draughtsman's "whack"
      float n = vB.a, x = (atan(p.y,p.x)/(2.0*PI)+0.5)*n, f = abs(fract(x)-0.5), i = floor(x), l = 0.62+0.36*hash(i+seed*9.0), a0 = mix(0.26,0.86,t), w = 0.11*(1.0-t)+0.02; float hw = f*2.0*PI/n*r; a = cov(hw-w)*cov(r-l)*(1.0-cov(r-a0*l)); col = mix(ink, vA.rgb, cov(hw-w*0.5)*cov(r-l+0.06));
    } else {                                      // hoop: an inked ring that thins as it opens
      float th = mix(0.34,0.05,t); a = cov(r-0.96)*(1.0-cov(r-0.96+th)); col = mix(ink, vA.rgb, cov(abs(r-0.96+th*0.5)-th*0.5+0.09*(1.0-t)));
    }
    a *= step(0.02,pop);
  } else {                                        // card suits: heart, diamond, spade, club
    float s = min(1.0, (1.0-t)*4.0); vec2 q = p/max(s,0.05); q.x = abs(q.x); float d;
    float w = floor(vB.a+0.5);
    if (w == 1.0) d = q.x*1.3+abs(q.y)-0.92;
    else if (w == 3.0) { d = min(length(q-vec2(0.0,0.44))-0.42, length(q-vec2(0.43,-0.16))-0.42);
      d = min(d, max(q.x-0.12-max(-q.y-0.35,0.0)*0.5, max(-q.y-0.92, q.y-0.1))); }
    else { vec2 h = q; if (w == 2.0) h.y = -h.y+0.1; h.y += 0.12;
      float lobe = length(h-vec2(0.4,0.34))-0.45;
      float tri = max(dot(h-vec2(0.0,-0.88), normalize(vec2(1.0,-0.84))), h.y-0.34);
      d = min(lobe, tri);
      if (w == 2.0) d = min(d, max(q.x-0.1-max(-q.y-0.45,0.0)*0.6, max(-q.y-0.95, q.y))); }
    a = cov(d); if (ty == 15) { a = cov(d-0.10); col = mix(vec3(0.0123,0.0047,0.0037), vA.rgb, cov(d+0.03)); }
  }
  a *= vA.a;
  if (a < 0.01) discard;
  gl_FragColor = vec4(applyFog(col, 0.5), a);
  #include <colorspace_fragment>
}`;

export const spriteMaterial = (time, flash, flat) => new THREE.ShaderMaterial({
  ...MAT, vertexShader: SPRITE_V, fragmentShader: SPRITE_F, uniforms: uniforms(time, { uFlash: flash }),
  polygonOffset: flat, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
});

// ------------------------------------------------------------------ Ribbons: tracers, beams, arcs, speed lines
export const B = { TRACER: 0, BEAM: 1, ARC: 2, LINE: 3 };
export const BEAM_LAYOUT = [['iA', 4], ['iB', 4], ['iC', 4], ['iD', 4], ['iE', 4]];
const BEAM_V = `
attribute vec4 iA, iB, iC, iD, iE;   // a,birth | b,life | colA,width | colB,type | seed,jag,minK,tracer style
uniform float uTime;
#define SEGS 8.0
varying vec2 vP; varying vec4 vA; varying vec4 vB; varying vec4 vI; varying float vSt;
${FOG_V}${HASH}
void main(){
  float age = uTime - iA.w; vSt = iE.w;
  vA = iC; vB = iD; vI = vec4(0.0); vP = vec2(position.x*2.0, position.y+0.5); vFogD = 0.0;
  if (age < 0.0 || age >= iB.w) { ${DEAD} return; }
  float t = age/iB.w, s = position.y+0.5, side = position.x*2.0, w = iC.w; int ty = int(iD.w+0.5);
  vec3 a = iA.xyz, b = iB.xyz;
  if (ty != 3) { a = (viewMatrix*vec4(a,1.0)).xyz; b = (viewMatrix*vec4(b,1.0)).xyz; }
  vec3 ab = b-a; float len = length(ab);
  float u = s;
  if (ty == 0) { float tail = t*t*0.9; float head = min(1.0, 0.55+t*5.0); u = mix(tail, head, s); w *= (1.0-t*t)*mix(0.25,1.0,s); }
  else if (ty == 1) { float in_ = min(1.0, 0.45+age*14.0), out_ = smoothstep(1.0,0.72,t); w *= in_*out_*(1.0+0.14*sin(age*62.0+s*9.0)); }
  else if (ty == 2) { w *= (1.0-t*0.75)*(0.35+0.65*sin(3.14159*clamp(s,0.06,0.94))); }
  else { u = mix(t*0.9, min(1.0,0.35+t*2.0), s); w *= (1.0-t)*s; }
  // clip to the near side so a ribbon that starts behind the eye still has sane widths
  vec3 p = a + ab*u;
  vec3 dir = len > 1e-4 ? ab/len : vec3(0.0,1.0,0.0);
  vec3 n = cross(dir, p); float nl = length(n);
  n = nl > 1e-4 ? n/nl : vec3(1.0,0.0,0.0);
  if (ty == 2) {
    // fat paper lightning: zigzag kinks, mitred so steep segments keep their width
    float stp = floor(age*24.0), i = floor(s*SEGS+0.5);
    float env = (i < 0.5 || i > SEGS-0.5) ? 0.0 : 1.0;
    float amp = clamp(len*0.075, 0.04, 0.34)*iE.y;
    float alt = mod(i+floor(iE.x*2.0),2.0)*2.0-1.0;
    p += n*amp*env*alt*(0.45+0.8*hash(i*3.1+stp*7.7+iE.x*50.0));
    float slope = amp*1.7/max(len/SEGS, 1e-3);
    w *= min(sqrt(1.0+slope*slope), 2.4);
  }
  float d = max(length(p), 1e-3);
  if (ty != 3) w = max(w, d*iE.z*(ty == 0 ? 1.0-t*0.6 : 1.0));
  if (ty == 0) w = min(w, d*0.013); else if (ty == 1) w = min(w, d*0.035);
  p += n*side*w;
  if (ty == 0 && iE.w > 0.5 && iE.w < 1.5) p += n*sin(u*17.0+iE.x*6.0-age*60.0)*min(d*0.0075,0.10)*smoothstep(0.0,0.25,u)*smoothstep(1.0,0.8,u); // a tracer that slithers
  if (len < 1e-4) { ${DEAD} return; }
  vI = vec4(float(ty), t, u*len, age); vFogD = d;
  gl_Position = projectionMatrix*vec4(p,1.0);
}`;
const BEAM_F = `
precision highp float;
varying vec2 vP; varying vec4 vA; varying vec4 vB; varying vec4 vI; varying float vSt;
${FOG_F}
float cov(float d){ return clamp(0.5 - d/max(fwidth(d),1e-4), 0.0, 1.0); }
void main(){
  float v = abs(vP.x), t = vI.y; int ty = int(vI.x+0.5); vec3 col; float a = 1.0;
  a = cov(v-0.96);
  if (ty == 2) {
    col = mix(vA.rgb*0.0+vec3(0.0123,0.0047,0.0037), vA.rgb, cov(v-0.7));
    col = mix(col, vB.rgb, cov(v-0.36));
  } else if (ty == 1) {
    float dash = step(0.5, fract(vI.z*1.1 - vI.w*9.0));
    col = mix(vA.rgb, vB.rgb, cov(v-mix(0.3,0.58,dash)));
  } else { col = mix(vA.rgb, vB.rgb, cov(v-0.5));
    if (vSt > 1.5) { vec3 ink = vec3(0.0123,0.0047,0.0037); float s = fract(vI.z*(vSt < 2.5 ? 1.9 : 0.75)); // 2 pennies in a row, 3 fat and inked, 4 diamonds, 5 rings on a wire
      if (vSt < 2.5) { a *= step(s,0.62); col = mix(vA.rgb, vB.rgb, cov(v-0.45)); } else if (vSt < 3.5) col = mix(ink, mix(vA.rgb, vB.rgb, cov(v-0.34)), cov(v-0.74)); else if (vSt < 4.5) { float w = 1.0-abs(s-0.5)*2.6; a = max(cov(v-w), cov(v-0.14)); col = mix(vA.rgb, vB.rgb, cov(v-w*0.45)); } else { a = max(cov(v-0.22), cov(v-0.96)*step(s,0.16)); } } }
  if (ty == 3) a *= 0.8;
  if (a < 0.01) discard;
  gl_FragColor = vec4(applyFog(col, 0.4), a);
  #include <colorspace_fragment>
}`;
export const beamMaterial = (time) => new THREE.ShaderMaterial({ ...MAT, vertexShader: BEAM_V, fragmentShader: BEAM_F, uniforms: uniforms(time) });

// ------------------------------------------------------------------ Solids: chips, confetti, chunks (opaque, lit, bouncing)
export const SOLID_LAYOUT = [['iA', 4], ['iB', 4], ['iC', 4], ['iD', 4], ['iE', 4], ['iF', 4]];
const SOLID_V = `
attribute vec4 iA, iB, iC, iD, iE, iF;  // pos,birth | vel,life | colA,grav | colB,floor | scale xyz,bounce | axis,yaw,spin,seed
uniform float uTime;
varying vec3 vA, vB, vL; varying float vShade;
${FOG_V}
vec3 rotAxis(vec3 v, vec3 k, float a){ float c=cos(a), s=sin(a); return v*c + cross(k,v)*s + k*dot(k,v)*(1.0-c); }
void main(){
  float age = uTime - iA.w;
  vA = iC.rgb; vB = iD.rgb; vL = position; vShade = 1.0; vFogD = 0.0;
  if (age < 0.0 || age >= iB.w) { ${DEAD} return; }
  float g = max(iC.w, 0.1), fl = iD.w; vec3 p = iA.xyz, v = iB.xyz;
  vec3 axis = vec3(cos(iF.x), 0.0, sin(iF.x)); float ang;
#ifdef PAPER
  float k = 2.6, e = (1.0-exp(-k*age))/k, vt = g/k;
  p.x += v.x*e + sin(age*3.1+iF.w*30.0)*0.12*min(age*1.5,1.0);
  p.z += v.z*e + cos(age*2.7+iF.w*50.0)*0.12*min(age*1.5,1.0);
  p.y += (v.y+vt)*e - vt*age;
  float low = smoothstep(0.0, 0.3, p.y-fl);
  p.y = max(p.y, fl+0.012+iF.w*0.012);
  ang = iF.z*age*low;
#else
  // closed-form ballistic flight with three bounces, then rest flat on the floor
  float h = max(p.y-fl, 0.0);
  float tl = (v.y + sqrt(max(v.y*v.y+2.0*g*h, 0.0)))/g;
  float vi = max(g*tl - v.y, 0.0), e = iE.w, y, tm, sp;
  float d1 = 2.0*e*vi/g, d2 = d1*e, d3 = d2*e;
  float total = tl + d1*0.8 + d2*0.6 + d3*0.4;
  if (age < tl) { y = h + v.y*age - 0.5*g*age*age; tm = age; sp = age; }
  else {
    float q = age-tl; tm = tl; sp = tl;
    if (q < d1) { y = e*vi*q - 0.5*g*q*q; tm += q*0.6; sp += q*0.8; }
    else if (q < d1+d2) { q -= d1; y = e*e*vi*q - 0.5*g*q*q; tm += d1*0.6+q*0.4; sp += d1*0.8+q*0.6; }
    else if (q < d1+d2+d3) { q -= d1+d2; y = e*e*e*vi*q - 0.5*g*q*q; tm += d1*0.6+d2*0.4+q*0.2; sp += d1*0.8+d2*0.6+q*0.4; }
    else { y = 0.0; tm += d1*0.6+d2*0.4+d3*0.2; sp = total; }
  }
  p.x += v.x*tm; p.z += v.z*tm; p.y = fl + y + iE.y*0.5;
  ang = floor(iF.z*total/3.14159+0.5)*3.14159*sp/max(total,1e-3);
#endif
  float t = age/iB.w;
  float sc = min(1.0, 0.55+age*9.0)*(1.0-smoothstep(0.84,1.0,t));
  float cy = cos(iF.y), sy = sin(iF.y);
  vec3 q3 = position*iE.xyz*sc; vec3 n = normal/iE.xyz;
  q3.xz = mat2(cy,sy,-sy,cy)*q3.xz; n.xz = mat2(cy,sy,-sy,cy)*n.xz;
  q3 = rotAxis(q3, axis, ang); n = normalize(rotAxis(n, axis, ang));
  p += q3;
  vec4 mv = viewMatrix*vec4(p,1.0);
#ifdef PAPER
  if (dot((viewMatrix*vec4(n,0.0)).xyz, mv.xyz) > 0.0) n = -n;
  vShade = 0.74 + 0.36*abs(dot(n, normalize(vec3(0.35,0.85,0.4))));
#else
  vShade = 0.62 + 0.46*max(dot(n, normalize(vec3(0.35,0.85,0.4))), 0.0);
#endif
  vFogD = -mv.z;
  if (vFogD < 0.45) { ${DEAD} return; }
  gl_Position = projectionMatrix*mv;
}`;
const SOLID_F = `
precision highp float;
varying vec3 vA, vB, vL; varying float vShade;
${FOG_F}
void main(){
  vec3 c = vA;
#ifdef CHIP
  float r = length(vL.xz), seg = abs(fract(atan(vL.z,vL.x)/6.2831853*6.0)-0.5);
  float w = max(fwidth(r), 1e-4);
  float edge = smoothstep(0.68-w,0.68+w,r)*(1.0-smoothstep(0.13,0.16,seg));
  float ring = smoothstep(0.50-w,0.50+w,r)*(1.0-smoothstep(0.58-w,0.58+w,r));
  c = mix(vA, vB, max(edge, ring));
#endif
  gl_FragColor = vec4(applyFog(c*vShade, 0.8), 1.0);
  #include <colorspace_fragment>
}`;
export const solidMaterial = (time, define) => new THREE.ShaderMaterial({
  vertexShader: SOLID_V, fragmentShader: SOLID_F, uniforms: uniforms(time), defines: define ? { [define]: 1 } : {},
  fog: true, side: define === 'PAPER' ? THREE.DoubleSide : THREE.FrontSide,
});

// ------------------------------------------------------------------ Glyphs: damage numbers and world text
export const GLYPH_LAYOUT = [['iA', 4], ['iB', 4], ['iC', 4], ['iD', 4], ['iE', 4], ['iF', 4]];
const GLYPH_V = `
attribute vec4 iA, iB, iC, iD, iE, iF;  // anchor,birth | x,y,halfW (em),life | uv rect | colTop,size(fraction of screen height) | colBottom,kind + halfWidth/64 | rise,tilt,stagger,-
uniform float uTime;
varying vec2 vUv; varying vec3 vT, vB; varying float vY; varying float vOut;
${FOG_V}
void main(){
  float age = uTime - iA.w, life = iB.w;
  vUv = mix(iC.xy, iC.zw, position.xy+0.5); vT = iD.rgb; vB = iE.rgb; vY = position.y; vOut = 1.0; vFogD = 0.0;
  if (age < 0.0 || age >= life) { ${DEAD} return; }
  float t = age/life;
  vec4 mv = viewMatrix*vec4(iA.xyz,1.0);
  float dist = max(-mv.z, 0.0);
  if (dist < 0.05) { ${DEAD} return; }
  // constant size on screen up to 9 m, then shrink gently with distance
  float far = dist > 9.0 ? pow(9.0/dist, 0.38) : 1.0;
  float em = iD.w*far*2.0*dist/projectionMatrix[1][1];
  float a2 = max(age - iF.z, 0.0);
  float kind = floor(iE.w), halfRun = fract(iE.w)*64.0;
  float pop = kind > 0.5 ? 1.0 + 0.95*exp(-a2*17.0)*cos(a2*24.0) : 1.0 + 0.45*exp(-a2*20.0);
  if (kind > 1.5) pop = iF.z > 0.0 && age < iF.z ? 0.0 : 1.0 + 0.5*exp(-a2*14.0)*cos(a2*20.0);
  float outp = 1.0 - smoothstep(0.76, 1.0, t);
  pop *= outp;
  vec2 q = vec2(iB.x + position.x*2.0*iB.z, position.y*1.5)*pop;     // cell is 1.5 em tall
  float hop = kind > 1.5 ? sin(clamp(a2*7.0,0.0,3.14159))*0.18 : 0.0;
  float tilt = iF.y; q = mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*q;
  q.y += iB.y + hop + iF.x*(1.0-pow(1.0-t,2.5));
  // a run whose anchor is on screen never gets cut off by the edge of a narrow phone
  float cx = mv.x + iF.w*em, lim = max(dist/projectionMatrix[0][0]*0.97 - halfRun*em, 0.0);
  if (abs(mv.x) < dist/projectionMatrix[0][0]) cx = clamp(cx, -lim, lim);
  mv.x = cx; mv.xy += q*em;
  gl_Position = projectionMatrix*mv;
  // sort as if ~1.4 m nearer: never buried in the enemy that was hit, still hidden by walls
  float zn = min(mv.z*0.45, 0.0); float zb = min(max(mv.z+1.4, mv.z*0.45), zn);
  vec4 c = projectionMatrix*vec4(0.0,0.0,zb,1.0);
  gl_Position.z = c.z/c.w*gl_Position.w;
}`;
const GLYPH_F = `
precision highp float;
uniform sampler2D map;
varying vec2 vUv; varying vec3 vT, vB; varying float vY; varying float vOut;
void main(){
  vec4 m = texture2D(map, vUv);
  float w = max(fwidth(vY), 1e-4);
  vec3 c = mix(vB, vT, smoothstep(0.02-w, 0.02+w, vY));
  c = mix(vec3(0.0123,0.0047,0.0037), c, m.r);
  float a = max(m.g, m.r);
  if (a < 0.02) discard;
  gl_FragColor = vec4(c, a);
  #include <colorspace_fragment>
}`;
export const glyphMaterial = (time, map) => new THREE.ShaderMaterial({
  ...MAT, fog: false, vertexShader: GLYPH_V, fragmentShader: GLYPH_F, uniforms: uniforms(time, { map: { value: map } }),
});

// ------------------------------------------------------------------ Blob shadows
const SHADOW_V = `
attribute vec4 iA;
varying vec2 vP; varying float vR;
${FOG_V}
void main(){
  vP = position.xy*2.0; vR = iA.w;
  vec4 mv = viewMatrix*vec4(iA.x+vP.x*iA.w, iA.y+0.015, iA.z-vP.y*iA.w, 1.0);
  vFogD = -mv.z; gl_Position = projectionMatrix*mv;
}`;
const SHADOW_F = `
precision highp float;
varying vec2 vP; varying float vR;
${FOG_F}
void main(){
  float r = length(vP), w = max(fwidth(r), 1e-4);
  float a = 0.30*(1.0-smoothstep(0.98-w, 0.98, r)) + 0.26*(1.0-smoothstep(0.66-w, 0.66+w, r));
  if (a < 0.01) discard;
  gl_FragColor = vec4(applyFog(vec3(0.0123,0.0047,0.0037), 0.7), a);
  #include <colorspace_fragment>
}`;
export const shadowMaterial = () => new THREE.ShaderMaterial({
  ...MAT, vertexShader: SHADOW_V, fragmentShader: SHADOW_F, uniforms: uniforms({ value: 0 }),
  polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
});
