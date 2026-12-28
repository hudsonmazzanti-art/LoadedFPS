// Small visible bits of what you hold: a little chain of trinkets that swings from the thing in your hands.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CHARMS, TIERS } from '../charms.js';
import { PARTS } from '../charm-kit.js';
import { SHAPES } from './stage.js';
import { paper } from './paper.js';
const { part, ball, cyl, H, INK, lathe, plate } = PARTS, col = new THREE.Color();
const cut = (pts, inner) => [part(plate(pts, .5, true), '#ffffff'), ...(inner ? [part(plate(inner, .6, true), '#ffe9a8')] : [])];
const MORE = { // cut from card, one clean shape each
  flame: () => cut([[0, 1.5], [.1, .9], [1.1, .5], [.9, -.5], [.8, -1.2], [-.8, -1.2], [-.9, -.5], [-.95, .1], [-.5, .3], [-.45, .7], [-.2, .5], [-.2, 1.1], [0, 1.5]], [[.05, .3], [.5, -.1], [.6, -.9], [0, -.9], [-.6, -.9], [-.4, -.1], [.05, .3]]),
  drop: () => cut([[0, 1.5], [.2, .7], [.95, .3], [.95, -.4], [.95, -1.3], [-.95, -1.3], [-.95, -.4], [-.95, .3], [-.2, .7], [0, 1.5]]),
  bolt: () => [part(plate([[.35, 1.4], [-.8, -.1], [-.1, -.1], [-.4, -1.4], [.8, .2], [.1, .2]], .5), '#ffffff')],
  ring: () => [part(new THREE.TorusGeometry(.8, .28, 6, 18), '#ffffff')],
  bomb: () => [part(ball(.9, 12), '#ffffff'), lathe([[.34, .78], [.34, 1.08], [0, 1.08]], INK, 12), part(cyl(.09, .09, .6, 5), '#e2ad45', .14, 1.3, 0, 0, 0, -.5)],
  hat: () => [lathe([[0, -.45], [1.15, -.45], [1.15, -.25], [.62, -.22], [.7, 1], [0, 1]], '#ffffff', 18)],
};
const SPOT = { lucky: [-.062, -.045, -.06, 1], sharp: [-.13, -.03, -.02, 1.1], roller: [0, -.04, -.1, 1.2], bingo: [-.09, -.06, -.04, 1.1] };
export class Bits {
  constructor(I) { this.I = I; this.dirty = true; this.links = []; this.sw = 0; this.sv = 0; this.geo = {}; }
  make(k) { return this.geo[k] ||= mergeGeometries((MORE[k] || SHAPES[k] || SHAPES.chip)()); }
  build(vm) {
    this.dirty = false; this.vm = vm; const own = this.I.g.kit.owned.slice(-4); this.mat ||= paper({ fog: false }); this.root ||= new THREE.Group(); const hand = this.I.g.hero.def.id === 'roller' && vm.bits?.handR; (hand || vm.rig || vm.root).add(this.root); /* his hands swing out of the picture with every throw */
    const inv = 1; while (this.links.length < own.length) { const m = new THREE.Mesh(this.make('chip'), paper({ fog: false })); m.frustumCulled = false; this.links.push(m); this.root.add(m); }
    this.links.forEach((m, i) => { const id = own[i]; m.visible = !!id; if (!id) return; const it = CHARMS[id]; m.geometry = this.make(it.bit || (it.hero ? 'star' : 'chip')); m.material.color.copy(col.set(it.col || TIERS[it.tier].color)); m.r = .0125 * inv; });
    const id = this.I.g.hero.def.id, s = SPOT[id] || SPOT.lucky, cfg = this.I.g.gun.cfg; this.root.position.set(cfg.melee ? -.03 : s[0], cfg.melee ? -.07 : s[1], cfg.melee ? .02 : s[2]); if (hand) this.root.position.set(0, -.03, 0); this.k = s[3];
  }
  update(raw) {
    const g = this.I.g, vm = g.vm; if (!vm) return; if (this.dirty || this.vm !== vm) this.build(vm); if (!this.links.length || raw <= 0) return; const S = g._spr, f = S ? S.x[0] * 9 + S.x[5] * 1.5 : 0; const n = Math.min(3, Math.ceil(raw / .012)), h = Math.min(raw, .04) / n; for (let i = 0; i < n; i++) { this.sv += (-this.sw * 90 + f * 60) * h; this.sv *= Math.exp(-4 * h); this.sw += this.sv * h; } this.sw = Math.max(-1, Math.min(1, this.sw || 0));
    let x = 0, y = 0, a = 0; for (let i = 0; i < this.links.length; i++) { const m = this.links[i]; if (!m.visible) continue; a += this.sw * .2 + Math.sin(this.I.t * 2.2 - i * .7) * .02; const st = .023 * this.k; m.position.set(x + (i & 1 ? .007 : -.007), y, 0); m.scale.setScalar(m.r * this.k); m.rotation.set(.25, .5 + Math.sin(this.I.t * 1.3 + i) * .3, a * 1.4); x += Math.sin(a) * st; y -= Math.cos(a) * st; }
  }
}
