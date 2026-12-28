// What a form does to your hands: gloves in another colour and up to three cut paper pieces that ride on the hands and the weapon.
// A form says `wear: { tint: '#c4412f', bits: [{ at: ['top', 'handL'], prop: 'horns', s: .05, p: [0, .03, 0], r: [0, 0, 0] }] }`. `at` is a list: the first spot this weapon has wins (weapons/BITS.md).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COMBOS } from './index.js';
import { GEO } from '../charm-kit.js';
import { shared } from '../weapons/kit.js';
import { paper } from './paper.js';
const col = new THREE.Color();
export class Wear {
  constructor(I) { this.I = I; this.on = []; this.pool = {}; this.dirty = true; this.k = 0; this.col = new THREE.Vector3(1, 1, 1); }
  get(k) { const m = this.pool[k]?.pop(); if (m) return m; const g = (this.geo ||= {})[k] ||= mergeGeometries(GEO[k]()); const o = new THREE.Mesh(g, this.mat ||= paper({ fog: false })); o.frustumCulled = false; o.name = 'wear_' + k; return o; }
  build(vm) {
    this.dirty = false; this.vm = vm; for (const o of this.on) { o.m.removeFromParent(); (this.pool[o.k] ||= []).push(o.m); } this.on.length = 0;
    this.fresh = true; const F = this.I.combos.map(id => COMBOS[id]).filter(c => c.form && c.wear), f = F.at(-1); this.form = f; if (f?.wear.tint) { col.set(f.wear.tint); this.col.set(col.r, col.g, col.b); }
    const used = new Set(); for (const q of F.slice(-2).reverse().flatMap(c => c.wear.bits)) { const at = q.at.find(a => vm.bits?.[a] && !used.has(a)); if (!at || this.on.length > 3) continue; used.add(at); const m = this.get(q.prop); m.scale.setScalar(q.s); m.position.set(...(q.p || [0, 0, 0])); m.rotation.set(...(q.r || [0, 0, 0])); m.visible = true; vm.bits[at].add(m); this.on.push({ k: q.prop, m, s: q.s }); }
  }
  update(raw) {
    const g = this.I.g, vm = g.vm; if (!vm) return; if (this.dirty || this.vm !== vm) this.build(vm); const want = this.form ? 1 : 0; if (this.k === want && !this.fresh) return; this.fresh = false; this.k += Math.sign(want - this.k) * Math.min(Math.abs(want - this.k), raw * 1.6 + 1e-4); const u = shared.uGlove.value; u.set(this.col.x, this.col.y, this.col.z, this.k); for (const o of this.on) o.m.scale.setScalar(o.s * (1 + Math.sin(this.k * Math.PI) * .7));
  }
}
