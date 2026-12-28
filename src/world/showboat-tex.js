// Painted patterns and shaders for the Showboat. Everything tiles.
import { canvasTex } from './textures.js';
import { rng } from './kit.js';
const TAU = Math.PI * 2;
const planks = (n, hue, sat, l0, dl, gap, gl, seed) => canvasTex(512, 512, (x, S) => { const r = rng(seed), w = S / n;
  for (let i = 0; i < n; i++) { const cut = r() * S; for (const [a, b] of [[0, cut], [cut, S]]) { x.fillStyle = `hsl(${hue + r() * 8},${sat}%,${l0 + r() * dl}%)`; x.fillRect(i * w, a, w, b - a); }
    for (let k = 0; k < 9; k++) { x.fillStyle = r() < .6 ? `rgba(20,6,10,${.08 + r() * .15})` : `rgba(255,210,160,${.04 + r() * .07})`; x.fillRect(i * w + r() * w, 0, 1.5 + r() * 2.5, S); }
    x.fillStyle = gap; x.fillRect(i * w - gl / 2, 0, gl, S); if (!i) x.fillRect(S - gl / 2, 0, gl, S); x.fillRect(i * w, cut - 2, w, 4); for (const q of [-12, 12]) for (const p of [.25, .75]) { x.beginPath(); x.arc((i + p) * w, (cut + q + S) % S, 2.6, 0, TAU); x.fill(); } } });
export const dockPlanks = () => planks(6, 14, 24, 25, 9, '#160c12', 7, 41);
export const teak = () => planks(8, 24, 46, 37, 7, '#2c150f', 5, 77);
export const clapboard = () => canvasTex(128, 256, (x, w, h) => { const r = rng(5); for (let i = 0; i < 4; i++) { const y = i * 64, g = x.createLinearGradient(0, y, 0, y + 64); g.addColorStop(0, '#b9b2ae'); g.addColorStop(.12, '#f1ece6'); g.addColorStop(.86, '#fffaf4'); g.addColorStop(.9, '#8d8488'); g.addColorStop(1, '#5a5058'); x.fillStyle = g; x.fillRect(0, y, w, 64); for (let k = 0; k < 5; k++) { x.fillStyle = `rgba(90,60,60,${.04 + r() * .05})`; x.fillRect(0, y + 8 + r() * 44, w, 1.6); } } });
const helm = (x, cx, cy, R, c, hub) => { x.save(); x.translate(cx, cy); x.strokeStyle = x.fillStyle = c; x.lineWidth = R * .15; x.beginPath(); x.arc(0, 0, R * .62, 0, TAU); x.stroke(); for (let i = 0; i < 8; i++) { x.save(); x.rotate(i * TAU / 8); x.fillRect(-R * .045, -R * .8, R * .09, R * .7); x.beginPath(); x.ellipse(0, -R * .88, R * .085, R * .14, 0, 0, TAU); x.fill(); x.restore(); } x.beginPath(); x.arc(0, 0, R * .24, 0, TAU); x.fill(); x.fillStyle = hub; x.beginPath(); x.arc(0, 0, R * .12, 0, TAU); x.fill(); x.restore(); };
// Gaming deck carpet: ship wheels in brass on river green, wine diamonds between
export const helmCarpet = () => canvasTex(512, 512, (x, S) => { const h = S / 2; x.fillStyle = '#0d2c30'; x.fillRect(0, 0, S, S); const at = f => { for (const [a, b] of [[0, 0], [S, 0], [0, S], [S, S], [h, h]]) f(a, b); };
  const dia = (a, b, R, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(a, b - R); x.quadraticCurveTo(a + R * .16, b - R * .16, a + R, b); x.quadraticCurveTo(a + R * .16, b + R * .16, a, b + R); x.quadraticCurveTo(a - R * .16, b + R * .16, a - R, b); x.quadraticCurveTo(a - R * .16, b - R * .16, a, b - R); x.fill(); };
  at((a, b) => { x.fillStyle = '#123c40'; x.beginPath(); x.arc(a, b, h * .64, 0, TAU); x.fill(); x.fillStyle = '#0f3337'; x.beginPath(); x.arc(a, b, h * .56, 0, TAU); x.fill(); helm(x, a, b, h * .5, '#8a6630', '#6a1c20'); });
  for (const [a, b] of [[h, 0], [h, S], [0, h], [S, h]]) { dia(a, b, h * .46, '#5e1a20'); dia(a, b, h * .26, '#a8742e'); }
  const r = rng(9); for (let i = 0; i < 9000; i++) { x.fillStyle = r() < .5 ? `rgba(0,0,0,${.14 * r()})` : `rgba(255,220,180,${.07 * r()})`; x.fillRect(r() * S, r() * S, 3, 4); } });
export const stripePaper = () => canvasTex(512, 1024, (x, S, Hh) => { const w = S / 4, D = Hh - 240; for (let i = 0; i < 4; i++) { x.fillStyle = i & 1 ? '#f0cf96' : '#a8301f'; x.fillRect(i * w, 0, w, D); x.fillStyle = i & 1 ? '#c88a3a' : '#7a1c1a'; x.fillRect(i * w, 0, 7, D); x.fillRect(i * w + w - 7, 0, 7, D); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const cx = (i + .5) * w, cy = (j + (i & 1 ? .5 : .1)) * 215; if (cy > D - 40) continue; if (i & 1) { x.fillStyle = '#b8382a'; x.beginPath(); x.moveTo(cx, cy - 30); x.lineTo(cx + 24, cy); x.lineTo(cx, cy + 30); x.lineTo(cx - 24, cy); x.fill(); } else helm(x, cx, cy + 40, 46, '#e0a850', '#7a1c1a'); }
  const r = rng(11), p = S / 5; for (let i = 0; i < 5; i++) { const l = 24 + r() * 5, g = x.createLinearGradient(i * p, 0, i * p + p, 0); g.addColorStop(0, `hsl(16,60%,${l * .6}%)`); g.addColorStop(.12, `hsl(18,58%,${l * 1.2}%)`); g.addColorStop(.9, `hsl(18,56%,${l}%)`); g.addColorStop(1, `hsl(14,58%,${l * .5}%)`); x.fillStyle = g; x.fillRect(i * p, D, p + 1, 240); x.strokeStyle = 'rgba(210,130,60,.5)'; x.lineWidth = 4; x.beginPath(); x.roundRect(i * p + 16, D + 32, p - 32, 170, 10); x.stroke(); for (let k = 0; k < 8; k++) { x.fillStyle = `rgba(30,8,3,${.1 + r() * .16})`; x.fillRect(i * p + r() * p, D, 2 + r() * 3, 240); } } });
const rust = (x, S, r, n) => { for (let i = 0; i < n; i++) { const a = r() * S, b = r() * S, l = 20 + r() * 90, g = x.createLinearGradient(0, b, 0, b + l); g.addColorStop(0, 'rgba(120,50,24,.32)'); g.addColorStop(1, 'rgba(120,50,24,0)'); x.fillStyle = g; x.fillRect(a, b, 3 + r() * 9, l); } };
const rivet = (x, a, b, q) => { x.fillStyle = '#1c2224'; x.beginPath(); x.arc(a + 1.5, b + 2.5, q, 0, TAU); x.fill(); x.fillStyle = '#a9b2a8'; x.beginPath(); x.arc(a, b, q, 0, TAU); x.fill(); x.fillStyle = '#e4e4d2'; x.beginPath(); x.arc(a - q * .3, b - q * .35, q * .4, 0, TAU); x.fill(); };
export const ironPlate = () => canvasTex(512, 512, (x, S) => { const r = rng(12), h = S / 2; for (const [a, b, w, k] of [[0, 0, S * .6, 0], [S * .6, 0, S * .4, 1], [0, h, S * .35, 2], [S * .35, h, S * .65, 3]]) { const l = [46, 50, 52, 44][k], g = x.createLinearGradient(0, b, 0, b + h); g.addColorStop(0, `hsl(176,12%,${l + 7}%)`); g.addColorStop(1, `hsl(180,14%,${l - 7}%)`); x.fillStyle = g; x.fillRect(a, b, w, h); x.fillStyle = '#20282a'; x.fillRect(a, b, w, 5); x.fillRect(a, b, 5, h); x.fillStyle = 'rgba(240,240,215,.22)'; x.fillRect(a + 5, b + 5, w - 5, 3); }
  rust(x, S, r, 26); for (const [a, b, w] of [[0, 0, S * .6], [S * .6, 0, S * .4], [0, h, S * .35], [S * .35, h, S * .65]]) { const n = Math.round(w / 44); for (let i = 0; i < n; i++) for (const q of [18, h - 14]) rivet(x, a + (i + .5) * w / n, b + q, 6); for (let j = 1; j < 5; j++) rivet(x, a + 18, b + j * h / 5, 6); } });
export const treadPlate = () => canvasTex(512, 512, (x, S) => { const n = 8, w = S / n, r = rng(3); x.fillStyle = '#3d3a3c'; x.fillRect(0, 0, S, S); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { x.save(); x.translate((i + .5) * w, (j + .5) * w); x.rotate((i + j) & 1 ? .785 : -.785); x.fillStyle = '#221f24'; x.beginPath(); x.ellipse(2, 3, w * .36, w * .1, 0, 0, TAU); x.fill(); x.fillStyle = '#6d645c'; x.beginPath(); x.ellipse(0, 0, w * .36, w * .1, 0, 0, TAU); x.fill(); x.fillStyle = '#8f8272'; x.beginPath(); x.ellipse(-2, -2, w * .24, w * .035, 0, 0, TAU); x.fill(); x.restore(); }
  rust(x, S, r, 40); x.strokeStyle = '#17151a'; x.lineWidth = 7; x.strokeRect(0, 0, S, S); for (const a of [16, S / 2, S - 16]) for (const b of [16, S - 16]) { rivet(x, a, b, 6); rivet(x, b, a, 6); } });
// one 1024 x 256 strip: night porthole, steam gauge, two posters
export const art = (x, w, h) => { const c = h / 2, D = (a, b, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); };
  x.save(); x.beginPath(); x.rect(0, 0, h, h); x.clip(); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#101a4a'); g.addColorStop(.55, '#4a2c62'); g.addColorStop(.56, '#0e3a4a'); g.addColorStop(1, '#0a2032'); x.fillStyle = g; x.fillRect(0, 0, h, h); D(150, 70, 34, '#ffe9b8'); D(164, 62, 28, '#fff6da'); x.fillStyle = '#ffe2a0'; for (let i = 0; i < 6; i++) x.fillRect(122 + i * 3 + (i & 1) * 8, 152 + i * 15, 56 - i * 6, 5); for (let i = 0; i < 9; i++) D(20 + i * 27, 20 + (i * 53) % 90, 2.4, '#fff'); x.fillStyle = '#1a1432'; x.fillRect(0, 128, h, 14); for (let i = 0; i < 9; i++) { x.fillStyle = '#1a1432'; x.fillRect(i * 30, 112 + (i * 7) % 12, 20, 24); D(i * 30 + 10, 128, 2.6, '#ffb850'); } x.restore();
  x.save(); x.translate(h, 0); D(c, c, c, '#c98a2b'); D(c, c, c * .84, '#fff0d2'); for (let i = 0; i < 11; i++) { const a = -2.36 + i * .472 - Math.PI / 2; x.save(); x.translate(c, c); x.rotate(a + Math.PI / 2); x.fillStyle = i > 7 ? '#d8321f' : '#1d0f0c'; x.fillRect(-4, -c * .78, 8, i % 5 ? 14 : 24); x.restore(); } x.save(); x.translate(c, c); x.rotate(.9); x.fillStyle = '#d8321f'; x.beginPath(); x.moveTo(-9, 12); x.lineTo(0, -c * .66); x.lineTo(9, 12); x.fill(); x.restore(); D(c, c, 14, '#1d0f0c'); x.restore();
  const po = (X, bg, f) => { x.save(); x.translate(X, 0); x.beginPath(); x.rect(0, 0, h, h); x.clip(); x.fillStyle = '#fff0d2'; x.fillRect(0, 0, h, h); x.fillStyle = bg; x.fillRect(12, 12, h - 24, h - 24); f(); x.restore(); };
  po(h * 2, '#0f7f7e', () => { for (let i = 0; i < 12; i++) { x.fillStyle = i & 1 ? '#0f7f7e' : '#0a5c62'; x.beginPath(); x.moveTo(c, 190); x.arc(c, 190, 240, i * TAU / 12, (i + 1) * TAU / 12); x.fill(); } helm(x, c, 116, 92, '#f3b63a', '#d8321f'); x.fillStyle = '#d8321f'; x.fillRect(12, 196, h - 24, 48); });
  po(h * 3, '#5a1420', () => { D(c, 96, 62, '#ffe2a0'); x.fillStyle = '#d8321f'; x.fillRect(70, 86, 28, 110); x.fillRect(158, 86, 28, 110); x.fillStyle = '#1d0f0c'; for (const q of [64, 152]) x.fillRect(q, 74, 40, 20); x.fillStyle = '#fff0d2'; x.fillRect(40, 176, 176, 26); x.fillStyle = '#0fa3a0'; x.beginPath(); x.moveTo(26, 200); x.lineTo(232, 200); x.lineTo(206, 244); x.lineTo(50, 244); x.fill(); }); };

export const SKY_V = `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`;
export const SKY_F = `varying vec3 vD; uniform vec3 uKey,uMoon; uniform float uTime;
#include <common>
float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n1(float x,float s){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h1(vec2(mod(i,9.),s)),h1(vec2(mod(i+1.,9.),s)),f); }
void main(){
  vec3 d=normalize(vD); float y=d.y;
  vec3 c=mix(vec3(.42,.12,.16),vec3(.15,.06,.21),smoothstep(-.03,.16,y)); c=mix(c,vec3(.035,.05,.19),smoothstep(.12,.42,y)); c=mix(c,vec3(.012,.018,.08),smoothstep(.4,1.,y));
  float a=atan(d.x,-d.z), md=acos(clamp(dot(d,uMoon),-1.,1.));
  vec2 g=vec2(a*22.,y*26.), gi=floor(g), gf=fract(g)-.5; float s=h1(gi); vec2 o=(vec2(h1(gi+3.1),h1(gi+7.7))-.5)*.7; float tw=.6+.4*sin(uTime*(1.+3.*s)+s*40.);
  vec2 q=abs(gf-o); float st=step(.72,s)*smoothstep(.05,.1,y)*(1.-smoothstep(.0,.10+.08*s,q.x+q.y+3.*q.x*q.y*8.)); c+=vec3(1.,.88,.66)*st*tw*.8;
  c+=vec3(.55,.42,.30)*exp(-md*5.)*.6;
  vec3 mx=normalize(cross(vec3(0.,1.,0.),uMoon)), my=cross(uMoon,mx); vec2 m=vec2(-dot(d,mx),dot(d,my))/.135; float r=length(m);
  if(dot(d,uMoon)>0.){ vec3 mc=mix(vec3(1.,.74,.38),vec3(1.,.92,.68),smoothstep(-.9,.5,m.y-m.x*.5));
    for(int i=0;i<2;i++){ float sx=i==0?-1.:1.; vec2 e=m-vec2(sx*.33,.16); float l=abs(length(e)-.17); mc=mix(mc,vec3(.30,.10,.08),(1.-smoothstep(.03,.05,l))*step(e.y,.0)); vec2 k=m-vec2(sx*.55,-.18); mc=mix(mc,vec3(1.,.55,.32),(1.-smoothstep(.10,.16,length(k)))*.7); }
    vec2 e=m-vec2(0.,-.12); mc=mix(mc,vec3(.30,.10,.08),(1.-smoothstep(.03,.05,abs(length(e)-.40)))*step(e.y,-.2)); c=mix(c,mc,1.-smoothstep(.985,1.01,r)); }
  float an=a/6.2831853; for(int i=0;i<4;i++){ float fi=float(i),cy=.13+fi*.12,w=(n1(an*9.+uTime*.01,fi+3.)-.5)*.08; float mk=smoothstep(0.,.004,w-abs(y-cy)*(1.+step(y,cy)*2.4)); c=mix(c,mix(vec3(.46,.17,.26),vec3(.10,.09,.28),fi/3.),mk*.8); }
  gl_FragColor=vec4(c*(.30+.70*min(uKey,vec3(1.3))),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export const WAT_V = `varying vec3 vW;
#include <fog_pars_vertex>
void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`;
export const WAT_F = `varying vec3 vW; uniform float uTime,uGlow; uniform vec3 uKey,uAmb,uMoon;
#include <common>
#include <fog_pars_fragment>
void main(){
  vec2 p=vW.xz*.55; float t=uTime*.5, D=length(cameraPosition-vW), far=smoothstep(20.,90.,D);
  vec2 q=p+.34*vec2(sin(p.y*1.7+t)+.5*sin(p.y*3.1-t*1.3),sin(p.x*1.5-t*.9)+.5*sin(p.x*3.3+t*1.1));
  float a=sin(q.x*2.1+sin(q.y*1.3+t)*1.2),b=sin(q.y*2.3+sin(q.x*1.1-t)*1.3),l=abs(a*b+.22*sin(q.x*.9+q.y*1.2)),w=(1.-smoothstep(.04,.09,l))*(1.-far);
  vec3 c=mix(vec3(.010,.055,.095),vec3(.02,.13,.17),.5+.5*a*b*(1.-far)); c=mix(c,vec3(.17,.40,.44),w*.55);
  vec3 V=normalize(vW-cameraPosition); vec2 vh=normalize(V.xz),mh=normalize(uMoon.xz); float al=acos(clamp(dot(vh,mh),-1.,1.));
  float band=sin(D*(1.5-far*1.1)+sin(q.x*1.6+t*2.)*1.6+t*3.); float path=1.-smoothstep(.05,.13+.04*sin(D*.4),al); c+=vec3(1.,.76,.42)*path*smoothstep(-.1,.35,band)*.75;
  c+=vec3(.30,.10,.10)*far*.35;
  float fx=1.-smoothstep(3.,7.5,abs(vW.x-39.)), fz=1.-smoothstep(5.,8.,abs(vW.z-11.)); c=mix(c,vec3(.80,.92,.86),fx*fz*smoothstep(.0,.5,sin(vW.x*2.3+t*9.+sin(vW.z*2.+t*3.))+.3*sin(vW.z*5.-t*5.)));
  c*=(.35*uAmb+.65*uKey)*.9+.1*uGlow;
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
// Helm, chandelier, pistons, flywheel and gears each live in one mesh per room; where a vertex stands says how it moves.
export const mech = v => v.replace('void main(){', `uniform float uMt;
void spin(inout vec2 p,inout vec2 n,vec2 c,float a){ float C=cos(a),Q=sin(a); mat2 R=mat2(C,Q,-Q,C); p=c+R*(p-c); n=R*n; }
void main(){ vec3 P=position,No=aN.xyz;
  if(P.x<0.){ if(P.y<1.2) spin(P.xz,No.xz,vec2(-15.5,-10.8),-uMt*.35); else if(P.z<-20.) spin(P.xy,No.xy,vec2(-15.5,4.05),uMt*.5); else spin(P.xy,No.xy,vec2(-15.5,6.62),sin(uMt*.8)*.03); }
  else if(P.x<16.12) P.y+=.1+(P.x>11.3&&P.x<13.9?-.42:.42)*sin(uMt*2.6);
  else if(P.x<25.) spin(P.xy,No.xy,vec2(18.7,2.95),-uMt*2.6);
  else if(P.x>30.35) spin(P.zy,No.zy,vec2(-12.2,4.35),uMt*.5); else spin(P.zy,No.zy,vec2(-9.28,5.2),-uMt);`)
  .replace('vec4(position,1.)', 'vec4(P,1.)').replace('mat3(modelMatrix)*aN.xyz', 'mat3(modelMatrix)*No');
