// Prizes: after a round two or three pedestals rise out of the floor. Walk into one and it is yours, the others sink. No menu, no button.
import * as THREE from 'three';
import { PAL, bossAt } from '../config.js';
import { CHARMS, TIERS, charmInfo } from '../charms.js';
import { PARTS } from '../charm-kit.js';
import { paper } from './paper.js';
import { charmSVG } from '../ui/charmart.js';
import { COMBOS, rollItems, finishes, parts } from './index.js';
import { el } from '../ui/dom.js';
const { H, INK, WHITE, lathe } = PARTS, V = () => new THREE.Vector3(), a = V(), b = V(), ease = k => { const o = k - 1; return 1 + 2.7 * o * o * o + 1.7 * o * o; };
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const TIME = 9; // seconds before they give up on you
// a circus tub: one turned form, striped like the tents
const column = big => { const w = big ? 1.25 : 1, c = big ? PAL.mustard : PAL.red, e = big ? PAL.red : PAL.mustard; return lathe([[.7, 0], [.7, .14], [.56, .17], [.36, .82], [.56, .86], [.56, .99], [.48, 1], [0, 1]].map(([r, y]) => [r * w, y]), (i, j) => i === 2 ? (j % 4 < 2 ? c : WHITE) : i > 4 ? '#7a1420' : i === 1 || i === 3 ? INK : e, 32); };
const imgs = {}; const badge = (id, svg = charmSVG(id)) => imgs[id] ||= new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" ').replace(/ class="[^"]*"/, '')); });
const wrap = (x, t, w) => { const o = []; let l = ''; for (const k of t.split(' ')) { const n = l ? l + ' ' + k : k; if (x.measureText(n).width > w && l) { o.push(l); l = k; } else l = n; } o.push(l); return o; };

export class Prizes {
  constructor(I) { this.I = I; this.g = I.g; this.list = []; this.pool = []; this.fly = []; this.queue = []; this.wait = 0; this.showT = 0; }
  get busy() { return this.list.length > 0 && this.live; }
  reset() { this.queue.length = 0; this.showT = 0; this.card?.remove(); this.card = null; }
  slot() {
    const s = this.pool.pop(); if (s) return s; const o = new THREE.Group(), M = this.mat ||= paper(), col = new THREE.Mesh(this.gA ||= column(false), M), big = new THREE.Mesh(this.gB ||= column(true), M);
    const plane = (w, h, W, Hh) => { const c = document.createElement('canvas'); c.width = W; c.height = Hh; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, forceSinglePass: true, transparent: true, alphaTest: .04, fog: false, side: THREE.DoubleSide })); m.c = c; m.t = t; return m; };
    const icon = plane(.8, .8, 192, 192), sign = plane(1.72, 1.02, 688, 408), halo = new THREE.Mesh(new THREE.TorusGeometry(.8, .05, 6, 32).rotateX(H), new THREE.MeshBasicMaterial({ color: PAL.mustard, fog: false })); for (const m of [col, big, icon, sign, halo]) { m.frustumCulled = false; o.add(m); } o.visible = false; return { o, col, big, icon, sign, halo };
  }
  /** o: another thing than an item (it, svg) or another line on the red strip (strip). Used by the stalls in src/rooms */
  paint(s, id, combo, o = {}) {
    const strip = o.strip || (combo && 'Combo: ' + combo); combo = strip; const it = o.it || charmInfo(id), c = s.sign.c, x = c.getContext('2d'), W = c.width, T = TIERS[it.tier]; x.clearRect(0, 0, W, c.height); const disp = "'Spicy Rice',Georgia,serif"; x.textAlign = 'center'; x.lineJoin = 'round';
    x.font = '700 36px "Atkinson Hyperlegible",system-ui,sans-serif'; const L = wrap(x, it.desc, W - 76).slice(0, 4), hh = 112 + L.length * 41 + (combo ? 56 : 0) + 22, y0 = c.height - hh - 6;
    x.fillStyle = INK; rr(x, 6, y0, W - 12, hh, 34); x.fill(); x.fillStyle = '#f3e3bf'; rr(x, 14, y0 + 8, W - 28, hh - 16, 28); x.fill(); x.fillStyle = T.color; rr(x, 14, y0 + 8, W - 28, 82, 28); x.fill(); x.fillRect(14, y0 + 50, W - 28, 40); x.fillStyle = INK; x.fillRect(14, y0 + 88, W - 28, 5);
    x.fillStyle = '#211510'; let f = 56; do x.font = `400 ${f}px ${disp}`; while (x.measureText(it.name).width > W - 60 && (f -= 3) > 26); x.fillText(it.name, W / 2, y0 + 67); x.font = '700 36px "Atkinson Hyperlegible",system-ui,sans-serif'; L.forEach((t, i) => x.fillText(t, W / 2, y0 + 136 + i * 41));
    if (combo) { const y = y0 + 112 + L.length * 41; x.fillStyle = '#c4412f'; rr(x, 34, y, W - 68, 50, 25); x.fill(); x.fillStyle = '#fffaf0'; f = 36; do x.font = `400 ${f}px ${disp}`; while (x.measureText(strip).width > W - 110 && (f -= 2) > 18); x.fillText(strip, W / 2, y + 37); } s.sign.t.needsUpdate = true;
    const q = s.icon.c.getContext('2d'); q.clearRect(0, 0, 192, 192); s.icon.t.needsUpdate = true; s.id = id; badge(id, o.svg).then(i => { if (i && s.id === id) { q.clearRect(0, 0, 192, 192); q.drawImage(i, 0, 0, 192, 192); s.icon.t.needsUpdate = true; } });
  }
  /** free floor near the player, in view if possible, apart from each other. Works on the nav grid, so any level will do */
  spots(n) {
    const g = this.g, S = g.space, P = g.player, gy = S.groundAt(P.pos.x, P.pos.z, .3, P.pos.y + .1), out = [], cand = []; S.last = -1; S.flood(P.pos.x, P.pos.z, P.grounded ? P.pos.y : gy);
    const tall = g.camera.aspect < 1, f0 = n > 2 ? (tall ? .29 : .5) : tall ? .19 : .34, R0 = n > 2 ? (tall ? 7 : 5) : tall ? 5.6 : 4.3;
    const zone = g.walk?.on ? g.walk.zone(P.pos) : null;
    for (const R of [4.3, 5.6, 3.5, 6.4, 7, 2.6, 8.5]) for (let i = 0; i < 48; i++) { const f = (i + 1 >> 1) * (i & 1 ? 1 : -1) * Math.PI / 24, y = P.yaw + f, x = P.pos.x - Math.sin(y) * R, z = P.pos.z - Math.cos(y) * R; if (!this.free(x, z)) continue; if (zone != null && g.world.zoneAt(x, z) !== zone) continue; const k = S.idx(x, z), d = S.dist[k]; if (d > R * 34) continue; const h = S.groundAt(x, z, .3, S.hgt[k] + .2); cand.push({ x, z, y: h, s: Math.min(Math.abs(Math.abs(f) - f0), n > 2 ? Math.abs(f) : 9) * 3 + Math.abs(R - R0) * .5 + Math.abs(h - gy) * 1.5 + (S.los(P.pos.x, P.pos.y + 1.6, P.pos.z, x, h + 1.4, z) ? 0 : 6) }); }
    cand.sort((p, q) => p.s - q.s); for (const gap of tall ? [1.9, 1.6] : [2.4, 2, 1.7]) { out.length = 0; for (const c of cand) { if (out.every(o => Math.hypot(o.x - c.x, o.z - c.z) > gap)) out.push(c); if (out.length >= n) break; } if (out.length >= n) break; } return out;
  }
  free(x, z) { const S = this.g.space, B = S.b, c = S.idx(x, z), h = S.hgt[c]; if (x < B.minX + 1 || x > B.maxX - 1 || z < B.minZ + 1 || z > B.maxZ - 1 || S.dist[c] > 1e8 || h > 1.2) return false; for (const [i, j] of [[.7, 0], [-.7, 0], [0, .7], [0, -.7]]) { const k = S.idx(x + i, z + j); if (Math.abs(S.hgt[k] - h) > .3 || S.dist[k] > 1e8) return false; } for (const p of this.g.world.pads) if (Math.hypot(p.x - x, p.z - z) < p.r + .7) return false; for (const m of this.g.world.machines) if (Math.hypot(m.front.x - x, m.front.z - z) < 1.3) return false; return true; }
  /** called when a round is won */
  open() {
    const g = this.g, w = g.wave, boss = !!bossAt(w); if (g.beat || g.noPrizes || this.live) return; const set = g.kit.set, n = boss || (w > 7 && Math.random() < .3 + w * .015) ? 3 : 2, tiers = boss ? [0, 3, w > 5 ? 9 : 4] : w < 5 ? [7, 3, .4] : w < 10 ? [4, 5, 1.4] : w < 16 ? [2.4, 5, 3] : [1, 4.5, 4.5];
    const ids = rollItems(g.save, g.hero.def.id, set, n, tiers), at = this.spots(ids.length); if (!at.length) return; ids.length = Math.min(ids.length, at.length); this.live = true; this.t = 0; this.boss = boss; this.zone = g.walk?.on ? g.walk.here : 0; this.picks = this.I.has('coupon') ? 2 : 1;
    ids.forEach((id, i) => { const s = this.slot(), c = finishes(set, id)[0]; s.combo = c; this.paint(s, id, c && COMBOS[c].name); this.show3(s, id); s.x = at[i].x; s.z = at[i].z; s.y = at[i].y; s.t = -.12 * i; s.st = 'up'; s.near = 0; s.col.visible = !boss; s.big.visible = boss; s.halo.visible = !!c || boss; s.halo.material.color.set(c ? PAL.red : PAL.mustard); s.o.position.set(s.x, s.y - 3, s.z); s.icon.visible = !s.mod; s.o.visible = true; g.scene.add(s.o); this.list.push(s); });
    g.sfx('reel_stop', null, .9, .5); g.after(.12, () => g.sfx('dip_reveal', null, .8, boss ? .8 : 1)); if (boss) g.addShake(.4); g.after(.9, () => { if (this.live) g.once('prize', 'Pick one. Walk into it'); });
  }
  close() { this.live = false; for (const s of this.list) if (s.st !== 'down' && s.st !== 'got') { s.st = 'down'; s.t = 0; } }
  clear() { for (const s of this.list) this.drop(s); this.list.length = 0; for (const f of this.fly) { this.g.scene.remove(f.m); f.m.geometry.dispose(); f.m.material.map.dispose(); f.m.material.dispose(); } this.fly.length = 0; this.live = false; }
  /** the thing itself on the tub, when there is a model of it. Same size whatever it is */
  show3(s, id) { const k = CHARMS[id].prop; if (!k) return; const m = this.g.kit.prop(k), G = m.geometry; if (!G.boundingBox) G.computeBoundingBox(); const b = G.boundingBox, w = Math.max(b.max.y - b.min.y, (b.max.x - b.min.x) * .8, (b.max.z - b.min.z) * .8); s.mod = m; s.modK = k; s.mk = .92 / w; s.my = (b.max.y + b.min.y) / 2; s.o.add(m); }
  drop(s) { if (s.mod) { this.g.kit.free(s.modK, s.mod); s.mod = null; } s.o.visible = false; this.g.scene.remove(s.o); s.id = null; this.pool.push(s); }
  take(s) {
    const g = this.g, id = s.id, m = new THREE.Mesh(new THREE.PlaneGeometry(.8, .8), new THREE.MeshBasicMaterial({ map: s.icon.t.clone(), transparent: true, alphaTest: .04, fog: false })); m.renderOrder = 9; m.frustumCulled = false; m.position.set(s.x, s.y + 1.45, s.z); g.scene.add(m); this.fly.push({ m, t: 0, a: m.position.clone(), id }); s.icon.visible = false; if (s.mod) s.mod.visible = false; s.st = 'got'; s.t = 0; s.sign.visible = false;
    g.sfx('card_pick', null, 1, 1.1); g.fx.confetti(a.set(s.x, s.y + 1.5, s.z), g.lowEnd ? 14 : 26); g.fx.ring(a.setY(s.y + .1), 1.6, TIERS[CHARMS[id].tier].color, .35); g.hitstop = Math.max(g.hitstop, .05); if (--this.picks <= 0) this.close();
  }
  /** an item that comes from somewhere else than a pedestal: it flies to you and is yours */
  send(id, x, y, z) {
    const g = this.g, c = document.createElement('canvas'); c.width = c.height = 192; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; badge(id).then(i => { if (i) { c.getContext('2d').drawImage(i, 0, 0, 192, 192); t.needsUpdate = true; } });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.8, .8), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .04, fog: false })); m.renderOrder = 9; m.frustumCulled = false; m.position.set(x, y, z); g.scene.add(m); this.fly.push({ m, t: -.35, a: m.position.clone(), id }); g.sfx('card_pick', null, 1, 1.1);
  }
  land(id) { const g = this.g, it = charmInfo(id); g.kit.add(id); g.tr.charms = Math.max(g.tr.charms, g.kit.owned.length); g.sfx('buy', null, 1); g.sfx(it.tier === 3 ? 'dip_legend' : 'mag_ready', null, .8, 1.1); g.vmPunch(0, -.8, .7, -1.6, 0, .8); g.fx.sparkle(g.front(a, 1.3).setY(a.y - .3), TIERS[it.tier].color); g.buzz(25); this.queue.unshift({ kind: 'item', id }); this.showT = Math.min(this.showT, .05); }
  cheer(id) { this.queue.push({ kind: 'combo', id }); }
  // the short name card at the top. One at a time, combos after the item that made them
  show(q) {
    const g = this.g, root = g.ui.root; this.card?.remove(); if (!root) return; const cb = q.kind === 'combo', it = cb ? COMBOS[q.id] : charmInfo(q.id), n = el(cb ? `<div class="got combo" role="status"><em>${it.form ? 'You turn into' : 'Combo'}</em><b>${esc(it.name)}</b><span>${esc(it.desc)}</span><i class="got-i">${parts(it, i => this.I.has(i)).filter(Boolean).map(charmSVG).join('')}</i></div>` : `<div class="got" role="status" style="--c:${TIERS[it.tier].color}"><i class="got-i">${charmSVG(q.id)}</i><p><b>${esc(it.name)}</b><span>${esc(it.desc)}</span></p></div>`);
    root.append(n); this.card = n; this.showT = cb ? 2.3 : 1.9; n.animate?.([{ transform: 'translateX(-50%) scale(.4) rotate(-6deg)', opacity: 0 }, { transform: 'translateX(-50%) scale(1.07) rotate(1deg)', opacity: 1, offset: .6 }, { transform: 'translateX(-50%)', opacity: 1 }], { duration: 300, easing: 'ease-out' });
    if (cb) { g.sfx('hand_up', null, 1, 1.1); g.sfx('jackpot', null, .6, 1.25); g.world.pulse(1.2); g.fx.confetti(g.front(a, 3), g.lowEnd ? 30 : 60); g.addShake(.3); g.fovK = .8; g.buzz(60); }
  }
  /** move and draw one pedestal. True when it is gone */
  pose(s, i, dt, raw, near) {
    const g = this.g, cam = g.camera, T = g.time; s.t += dt; let y = 0; if (s.st === 'up') { const k = Math.min(1, Math.max(0, s.t / .5)); y = -2.6 * (1 - ease(k)); if (s.t > 0 && s.t - dt <= 0) { g.fx.smoke(a.set(s.x, s.y + .1, s.z), 1); g.shakeAt(s, .2); } } else { const k = Math.min(1, Math.max(0, (s.t - (s.st === 'got' ? .25 : 0)) / .4)); y = -2.8 * k * k; if (k >= 1) { this.drop(s); return true; } }
      s.near += ((near ? 1 : 0) - s.near) * Math.min(1, raw * 8); s.o.position.set(s.x, s.y + y, s.z); const yaw = Math.atan2(cam.position.x - s.x, cam.position.z - s.z); s.icon.position.set(0, 1.42 + Math.sin(T * 2.6 + i) * .05, 0); s.icon.rotation.y = yaw + Math.sin(T * 1.7 + i) * .22; const L = Math.hypot(cam.position.x - s.x, cam.position.z - s.z); s.icon.scale.setScalar(Math.min(1, .3 + L * .32) * 1 + .14 * s.near + (s.combo ? .06 * Math.sin(T * 7) : 0)); if (s.mod) { const k = s.mk * s.icon.scale.x; s.mod.scale.setScalar(k); s.mod.position.set(0, s.icon.position.y + .06 - s.my * k, 0); s.mod.rotation.y = yaw + Math.PI + Math.sin(T * 1.1 + i) * .7; } s.sign.visible = s.st === 'up'; s.sign.position.set(0, 2.42 + .06 * s.near, 0); s.sign.rotation.y = yaw; s.sign.scale.setScalar(Math.min(1.25, .78 + L * .055)); if (s.halo.visible) { s.halo.position.y = .1 + (T * .8 % 1) * .8; s.halo.scale.setScalar(1.12 - (T * .8 % 1) * .35); if (s.combo && (s.f = (s.f || 0) - dt) <= 0) { s.f = .3; g.fx.sparkle(a.set(s.x + (Math.random() - .5), s.y + 1 + Math.random(), s.z + (Math.random() - .5)), PAL.mustard); } }
  }
  update(dt, raw) {
    const g = this.g, P = g.player, cam = g.camera; if (this.showT > 0 && (this.showT -= raw) <= 0 && this.card) { const n = this.card; this.card = null; n.classList.add('out'); setTimeout(() => n.remove(), 200); } if (this.showT <= 0 && this.queue.length && g.state !== 'between') this.show(this.queue.shift());
    for (let i = this.fly.length - 1; i >= 0; i--) { const f = this.fly[i]; f.t += raw; const k = clamp01(f.t / .42); g.front(b, .75); b.y = P.pos.y + 1.12; f.m.position.lerpVectors(f.a, b, k * k); f.m.position.y += Math.sin(k * Math.PI) * .7; f.m.quaternion.copy(cam.quaternion); f.m.rotateZ(k * k * 6.283); const cd = f.m.position.distanceTo(cam.position); if (cd < 1.1) f.m.position.addScaledVector(cam.getWorldDirection(a), 1.1 - cd); f.m.scale.setScalar(Math.min(1, cd * .42) * (1 + Math.sin(k * Math.PI) * .3 - k * .45)); if (k >= 1) { g.scene.remove(f.m); f.m.geometry.dispose(); f.m.material.map.dispose(); f.m.material.dispose(); this.fly.splice(i, 1); this.land(f.id); } }
    if (!this.list.length) return; this.t += dt; const hide = this.live && this.t > .8 && (this.t > TIME || P.dead || g.state !== 'clear' || (g.walk?.on && g.walk.here !== this.zone) || this.list.every(s => Math.hypot(s.x - P.pos.x, s.z - P.pos.z) > 15)); if (hide) { this.close(); g.sfx('reel_stop', null, .5, .45); }
    let near = null, nd = 9; for (const s of this.list) if (s.st === 'up') { const d = Math.hypot(s.x - P.pos.x, s.z - P.pos.z); if (d < nd) { nd = d; near = s; } }
    for (let i = this.list.length - 1; i >= 0; i--) { const s = this.list[i]; if (this.pose(s, i, dt, raw, near === s && nd < 5)) { this.list.splice(i, 1); continue; }
      if (s.st === 'up' && this.live && s.t > .55 && !P.dead && Math.hypot(s.x - P.pos.x, s.z - P.pos.z) < 1.15 && Math.abs(P.pos.y - s.y) < 1.6) this.take(s); }
  }
}
const clamp01 = k => Math.max(0, Math.min(1, k));
function rr(x, l, t, w, h, r) { x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); }
