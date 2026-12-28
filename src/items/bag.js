// Small helpers for item packs: where you are, fair counting for fast and slow weapons, flat pieces for props.
import * as THREE from 'three';
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** a point on you, y metres above your feet */
export const me = (I, y = 1.1) => I.g.player.pos.clone().setY(I.g.player.pos.y + y);
/** a step of l metres the way angle y looks */
export const sin = (y, l = 1) => V(-Math.sin(y) * l, 0, -Math.cos(y) * l);
export const fwd = (I, l = 1) => sin(I.g.player.yaw, l);
/** the exact way you look */
export const aim = I => { const p = I.g.player, c = Math.cos(p.pitch); return V(-Math.sin(p.yaw) * c, Math.sin(p.pitch), -Math.cos(p.yaw) * c); };
/** how much one trigger pull is worth: about 1 for a revolver, little for a fast gun, more for a cannon */
export const heft = (I, c) => Math.min(2, I.q0(c) * (c.pellets > 1 ? 2.6 : 1));
/** true about every n shots of a revolver. Fast weapons take more shots for it, slow ones fewer */
export const beat = (s, q, n, k = 'q') => { s[k] = (s[k] || 0) + Math.max(.12, q); if (s[k] < n) return false; s[k] = 0; return true; };
export const alive = (I, R = 99) => I.g.enemies.filter(e => !e.dead && e.spawnT > .3 && e.d < R);
export const floor = (I, x, z, y) => I.g.space.groundAt(x, z, .2, y + .5);
/** things of this kind that are out there now */
export const out = (I, prop) => I.things.filter(o => o.prop === prop);
/** turn a shot thrown at you into one of yours */
export const steal = (I, q, dm, o = {}) => { q.life = 0; const e = I.near(q.pos, 26); if (e) I.toss(q.pos.clone(), e, dm, { home: 1.6, q: .7, life: 2, ...o }); I.g.fx.sparkle(q.pos, '#7fd6e8'); };
export const theirs = q => !q.mine && !q.mortar && q.life > 0;
// flat pieces for props. They look towards -Z
export const kit = P => { const { part, cyl, H, INK, WHITE } = P, flat = (w, h, c, x = 0, y = 0, z = 0) => part(new THREE.CircleGeometry(1, 20).scale(w, h, 1).rotateY(Math.PI), c, x, y, z); return { flat, disc: (r, d, c, x = 0, y = 0, z = 0) => part(cyl(r, r, d, 28), c, x, y, z, H), look: (x, y, z, s, h = 1.5) => [-1, 1].flatMap(k => [flat(s, s * h, WHITE, k * x, y, z), flat(s * .55, s * h * .62, INK, k * x * .92, y - s * .12, z - .008)]), tube: (pts, r, c, n = 14) => part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), n, r, 7), c) }; };
