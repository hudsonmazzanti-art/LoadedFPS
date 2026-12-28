// The House keeps his staff on sticks. The bosses you beat on the way here come back as card puppets behind him, and one drops out for every game you win.
import * as THREE from 'three';
import { BOSSES, CAST, ENEMIES } from './config.js';
import { bossArt } from './ui/mascot.js';
const W = 3.1, H = W * 180 / 170, tex = {}, stick = '#8a5a34', INK = '#211510';
function card(type) { // drawn once, kept for the next run
  if (tex[type]) return tex[type]; const c = document.createElement('canvas'); c.width = 340; c.height = 500; const x = c.getContext('2d'), t = tex[type] = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  x.fillStyle = INK; x.fillRect(157, 300, 26, 200); x.fillStyle = stick; x.fillRect(162, 300, 16, 200); const i = new Image();
  i.onload = () => { x.drawImage(i, 0, 0, 340, 360); t.needsUpdate = true; }; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(bossArt(ENEMIES[type].name).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="340" height="360" ').replace(/ (class|aria-hidden)="[^"]*"/g, '')); return t;
}
export class Encore {
  constructor(g) {
    this.g = g; this.t = 0; const geo = this.geo = new THREE.PlaneGeometry(W, H * 500 / 360).translate(0, H * 250 / 360, 0); // the foot of the stick is the hinge
    this.L = [0, 1, 2, 3].map(i => { const type = (CAST[i] || BOSSES[i]).type, m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: card(type), alphaTest: .5, side: THREE.DoubleSide, color: '#e8d6bd' })); m.position.set([-8.4, -4.6, 4.6, 8.4][i], -6, -15.6); m.visible = false; g.scene.add(m); return { m, game: BOSSES[i].game[0], up: 0, v: 0, y: 0, fall: 0, at: 2 + i * .28, out: false }; });
  }
  /** you won this one's game: he faints, off his stick and out of the show */
  drop(game) { const q = this.L.find(q => q.game === game && !q.out); if (!q) return; q.out = true; this.g.after(.5, () => this.g.sfx('foe_boing', q.m.position, .9, .7)); }
  update(dt) {
    this.t += dt; const t = this.t; for (const [i, q] of this.L.entries()) { const m = q.m, on = t > q.at; if (on && !m.visible && !q.out) { m.visible = true; this.g.sfx('foe_boing', m.position, .5, 1 + i * .12); } if (!m.visible) continue;
      q.v += ((on ? 1 : 0) - q.up) * 90 * dt; q.v *= Math.exp(-7 * dt); q.up += q.v * dt; if (q.out) q.fall += dt * (1 + q.fall * 5); const f = Math.min(1.6, q.fall), hop = Math.abs(Math.sin(t * 4.2 + i * .8)) * .22;
      m.position.y = -4.6 + q.up * 5 + (q.out ? -f * f * 1.4 : hop); m.rotation.set(-f * .9, 0, Math.sin(t * 2.1 + i * 1.7) * .09 + (i < 2 ? .4 : -.4) * f); if (f >= 1.6) m.visible = false; }
  }
  clear() { for (const q of this.L) { this.g.scene.remove(q.m); q.m.material.dispose(); } this.geo.dispose(); this.L.length = 0; }
}
