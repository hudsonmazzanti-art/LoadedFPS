// The name cards at the top of the screen: what you just got, which combo came on, what you turned into. Items are chosen on a screen of their own (src/ui/pick.js).
import * as THREE from 'three';
import { TIERS, charmInfo } from '../charms.js';
import { charmSVG } from '../ui/charmart.js';
import { COMBOS, parts } from './index.js';
import { el, esc } from '../ui/dom.js';
const a = new THREE.Vector3();

export class Prizes {
  constructor(I) { this.I = I; this.g = I.g; this.queue = []; this.showT = 0; }
  reset() { this.queue.length = 0; this.showT = 0; this.card?.remove(); this.card = null; }
  /** an item that is yours without a choice (the mystery box). Its name card comes up as soon as a round is on */
  land(id) { const g = this.g; g.kit.add(id); g.tr.charms = Math.max(g.tr.charms, g.kit.owned.length); g.sfx('buy', null, 1); this.queue.unshift({ kind: 'item', id }); }
  cheer(id) { this.queue.push({ kind: 'combo', id }); }
  // the short name card at the top. One at a time, combos after the item that made them
  show(q) {
    const g = this.g, root = g.ui.root; this.card?.remove(); if (!root) return; const cb = q.kind === 'combo', it = cb ? COMBOS[q.id] : charmInfo(q.id), n = el(cb ? `<div class="got combo" role="status"><em>${it.form ? 'You turn into' : 'Combo'}</em><b>${esc(it.name)}</b><span>${esc(it.desc)}</span><i class="got-i">${parts(it, i => this.I.has(i)).filter(Boolean).map(charmSVG).join('')}</i></div>` : `<div class="got" role="status" style="--c:${TIERS[it.tier].color}"><i class="got-i">${charmSVG(q.id)}</i><p><b>${esc(it.name)}</b><span>${esc(it.desc)}</span></p></div>`);
    root.append(n); this.card = n; this.showT = cb ? 2.3 : 1.9; n.animate?.([{ transform: 'translateX(-50%) scale(.4) rotate(-6deg)', opacity: 0 }, { transform: 'translateX(-50%) scale(1.07) rotate(1deg)', opacity: 1, offset: .6 }, { transform: 'translateX(-50%)', opacity: 1 }], { duration: 300, easing: 'ease-out' });
    if (cb) { g.sfx('hand_up', null, 1, 1.1); g.sfx('jackpot', null, .6, 1.25); g.world.pulse(1.2); g.fx.confetti(g.front(a, 3), g.lowEnd ? 30 : 60); g.addShake(.3); g.fovK = .8; g.buzz(60); }
  }
  update(raw) { if (this.showT > 0 && (this.showT -= raw) <= 0 && this.card) { const n = this.card; this.card = null; n.classList.add('out'); setTimeout(() => n.remove(), 200); } if (this.showT <= 0 && this.queue.length && this.g.state !== 'between') this.show(this.queue.shift()); }
}
