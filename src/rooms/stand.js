// Two travelling traders. After some rounds Slow Sal, a snail with a shop on his back, sells three things for chips. Uncle Finley, a shark in a good suit,
// gives you something strong now and wants something else for it. Walk up and shoot it, tap it or press use. Walk away to say no.
import * as THREE from 'three';
import { PAL, bossAt, LAST_WAVE } from '../config.js';
import { TIERS, CHARMS, charmInfo } from '../charms.js';
import { rollItems, finishes, COMBOS } from '../items/index.js';
import * as A from '../items/art.js';
import { ease, clamp, pick, worth } from './index.js';
const V = () => new THREE.Vector3(), a = V(), INK = '#211510';
// what Sal sells besides items. k: share of a round's worth. ok: is it any use now. go: what it does
export const SERVICES = {
  soup: { tier: 1, name: 'Hot soup', desc: 'Fills your health right up', k: .5, ok: g => g.player.hp < g.stat.maxHp * .8, go: g => { g.heal(999); g.sfx('drink'); }, art: () => A.g(A.p('M12 48h76c0 24-16 38-38 38S12 72 12 48z', A.R) + `<ellipse cx="50" cy="48" rx="38" ry="10" fill="${A.M}"/>` + A.l('M36 32c-6-8 6-12 0-20M52 32c-6-8 6-12 0-20M68 32c-6-8 6-12 0-20', A.K, 5)) },
  vest: { tier: 1, name: 'Padded vest', desc: '15 more health for the rest of the run', k: .85, ok: () => true, go: (g, R) => { R.tax -= 15; g.recalc(); g.heal(15); }, art: () => A.g(A.p('M28 14l14 10h16l14-10 14 18-10 12v42H24V44L14 32z', A.T) + A.p('M50 26v60') + A.heart(50, 58, 1.1, A.R)) },
  fuse: { tier: 2, name: 'Short fuse', desc: 'Double damage for the first 25 seconds of the next round', k: .55, ok: () => true, go: (g, R) => { R.fuse = true; }, art: () => A.g(A.boom(50, 54, 1.35, A.O) + A.o(50, 56, 20, A.K) + A.l('M62 40c8-14 18-6 22-20', A.K, 5) + A.star(85, 18, 1, A.M)) },
};
export const CURSES = {
  hurry: { name: 'guests run faster', say: 'Guests run 20% faster for 3 rounds' }, thin: { name: 'chips pay half', say: 'Chips pay half for 3 rounds' }, dry: { name: 'no drinks', say: 'Nobody drops drinks for 3 rounds' },
};
const PRICE = [0, 1.05, 1.75, 2.8], TIME = { shop: 16, deal: 13 };

export class Stand {
  constructor(R) { this.R = R; this.g = R.g; this.list = []; this.pool = []; this.next = null; }
  get live() { return this.st === 'up'; }
  get busy() { return this.g.state === 'clear' && (!!this.next || this.live); }
  near(x, z) { return this.live && [...this.list, this.n].some(s => Math.hypot(s.x - x, s.z - z) < 1.7); }
  tag() { const c = document.createElement('canvas'); c.width = 256; c.height = 104; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.02, .415), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .04, fog: false, side: THREE.DoubleSide })); m.c = c; m.t = t; m.frustumCulled = false; return m; }
  drawTag(s) { const x = s.tag.c.getContext('2d'), ok = this.can(s), t = s.price != null ? String(s.price) : s.deal.tag, W = 256; x.clearRect(0, 0, W, 104); x.fillStyle = INK; x.beginPath(); x.roundRect(3, 3, W - 6, 98, 26); x.fill(); x.fillStyle = s.price == null ? '#c4412f' : ok ? '#e2ad45' : '#a89a85'; x.beginPath(); x.roundRect(11, 11, W - 22, 82, 20); x.fill();
    x.textAlign = 'center'; let f = 62; const chip = s.price != null; do x.font = `400 ${f}px 'Spicy Rice',Georgia,serif`; while (x.measureText(t).width > (chip ? 150 : 214) && (f -= 3) > 24); x.fillStyle = s.price == null ? '#fffaf0' : INK; x.fillText(t, chip ? 156 : 128, 52 + f * .34); if (chip) { x.lineWidth = 6; x.strokeStyle = INK; x.fillStyle = '#c4412f'; x.beginPath(); x.arc(52, 52, 25, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#fff0d2'; x.beginPath(); x.arc(52, 52, 11, 0, 7); x.fill(); x.stroke(); } s.ok = ok; s.tag.t.needsUpdate = true; }
  can(s) { return s.price == null || this.g.pot >= s.price; }
  // ------------------------------------------------------------ what is on offer
  goods() {
    const g = this.g, w = g.wave, set = g.kit.set, tiers = w < 5 ? [6, 3, .3] : w < 12 ? [3, 5, 1.6] : [1, 5, 4], ids = rollItems(g.save, g.hero.def.id, set, 2, tiers), v = worth(w), L = ids.map(id => ({ id, price: PRICE[CHARMS[id].tier] * v })), S = Object.keys(SERVICES).filter(k => SERVICES[k].ok(g)), k = S.includes('soup') && g.player.hp < g.stat.maxHp * .5 ? 'soup' : pick(S);
    L.splice(1, 0, { svc: k, price: SERVICES[k].k * v }); for (const q of L) q.price = Math.round(q.price / 5) * 5; return L;
  }
  deals() {
    const g = this.g, w = g.wave, ids = rollItems(g.save, g.hero.def.id, g.kit.set, 2, w < 6 ? [0, 3, 2] : [0, 1, 4]), hp = g.stat.maxHp > 85 ? 20 : 15, kinds = [{ kind: 'health', tag: `-${hp} health`, say: `Costs ${hp} health for good`, hp }]; let due = w + 2; while (bossAt(due)) due++; if (!this.R.debt && !this.R.due && due < LAST_WAVE) kinds.push({ kind: 'debt', tag: `Fight later`, say: `A tough collector comes in round ${due}`, due }); if (!this.R.curse) { const c = pick(Object.keys(CURSES)); kinds.push({ kind: 'curse', tag: 'A curse', say: CURSES[c].say, c }); }
    kinds.sort(() => Math.random() - .5); return ids.slice(0, kinds.length).map((id, i) => ({ id, deal: kinds[i] }));
  }
  /** free floor in front of you: the goods in a row, the trader behind them where you can see him */
  place(n) {
    const g = this.g, P = g.player.pos, S = g.space, pr = g.items.prizes, tall = g.camera.aspect < 1, gap = n > 2 ? 1.95 : 2.5, zone = g.walk.on ? g.walk.zone(P) : null; let best = null, bs = 1e9; S.last = -1; S.flood(P.x, P.z, g.player.grounded ? P.y : 0);
    for (const R of tall ? [5.6, 6.4, 4.8, 7.4, 9] : [4.6, 5.4, 6.4, 7.6, 9]) for (let i = 0; i < 36; i++) { const f = (i + 1 >> 1) * (i & 1 ? 1 : -1) * Math.PI / 18, y = g.player.yaw + f, fx = -Math.sin(y), fz = -Math.cos(y), at = (r, s) => ({ x: P.x + fx * r - fz * s, z: P.z + fz * r + fx * s }), L = []; let ok = true, h0 = null; for (let k = 0; k < n + 1 && ok; k++) { const c = k < n ? at(R, (k - (n - 1) / 2) * gap) : at(R + 1.75, n > 2 ? gap / 2 : 0); ok = pr.free(c.x, c.z) && (zone == null || g.world.zoneAt(c.x, c.z) === zone) && S.dist[S.idx(c.x, c.z)] < R * 40; if (!ok) break; c.y = S.groundAt(c.x, c.z, .3, S.hgt[S.idx(c.x, c.z)] + .2); h0 ??= c.y; ok = Math.abs(c.y - h0) < .25 && S.los(P.x, P.y + 1.6, P.z, c.x, c.y + 1.4, c.z); L.push(c); }
      if (!ok) continue; const s = Math.abs(f) * 3 + Math.abs(R - (tall ? 5.6 : 4.6)) + Math.abs(h0 - P.y); if (s < bs) { bs = s; best = { L, yaw: y }; } } S.last = -1; return best;
  }
  open(kind) {
    const g = this.g, L = kind === 'shop' ? this.goods() : this.deals(); this.next = null; if (!L.length) return; const at = this.place(L.length); if (!at) { const w = g.wave + 1; if (!bossAt(w)) (kind === 'shop' ? this.R.shops : this.R.sharks).add(w); return; } // no room here: he tries again after the next round
    this.kind = kind; this.st = 'up'; this.t = 0; this.T = TIME[kind]; this.sold = 0; this.zone = g.walk.on ? g.walk.here : 0; const pr = g.items.prizes, np = at.L[L.length], n = this.n = { ...np, o: this.grp ||= new THREE.Group(), hop: 0, yaw: at.yaw, m: [] }; g.scene.add(n.o); n.o.visible = true; n.m = (kind === 'shop' ? ['sal', 'shell'] : ['finley']).map(k => this.R.prop(k, n.o)); n.o.position.set(n.x, n.y - 4, n.z); if (kind === 'shop') for (const m of n.m) m.scale.setScalar(1.12);
    L.forEach((q, i) => { const s = pr.slot(); s.icon.visible = true; const c = q.id && finishes(g.kit.set, q.id)[0], v = SERVICES[q.svc]; Object.assign(s, { price: null, deal: null, svc: null, id: null }, q, at.L[i], { combo: null, t: -.25 - .1 * i, st: 'up', near: 0, key: q.id }); if (!s.tag) { s.tag = this.tag(); s.o.add(s.tag); } s.tag.visible = true; pr.paint(s, q.id || q.svc, c && COMBOS[c].name, { it: v, svg: v && `<svg viewBox="0 0 100 100">${v.art()}</svg>`, strip: q.deal && q.deal.say }); s.key = q.id; this.drawTag(s); s.col.visible = kind === 'shop'; s.big.visible = kind !== 'shop'; s.halo.visible = false; s.icon.visible = true; s.o.visible = true; s.o.position.set(s.x, s.y - 3, s.z); g.scene.add(s.o); s.name = v ? v.name : charmInfo(q.id).name;
      s.th = this.R.add({ x: s.x, y: s.y + 1.1, z: s.z, r: .8, range: 5.5, near: 3.3, tap: 9, say: () => this.line(s), act: () => this.buy(s) }); this.list.push(s); });
    g.sfx('reel_stop', null, .9, .5); g.sfx(kind === 'shop' ? 'foe_ding' : 'foe_bad', null, .8, kind === 'shop' ? 1 : 1.5); if (!(this.told ||= {})[kind]) this.told[kind] = 1, g.after(.1, () => g.ui.toast(kind === 'shop' ? 'Slow Sal is open. Shoot to buy' : 'A deal from Finley. Or walk on', 'gold')); // said once a run g.shakeAt(n, .4);
  }
  line(s) { const g = this.g, t = g.input.st.device === 'touch'; return s.price == null ? (t ? 'Take the deal' : 'E: take the deal') : this.can(s) ? (t ? 'Buy' : 'E: buy') + ' for ' + s.price : `You need ${s.price} chips`; } // the sign says the rest
  buy(s) {
    const g = this.g, R = this.R; if (s.st !== 'up' || s.t < .6 || !this.live || g.state !== 'clear' || g.player.dead) return; if (!this.can(s)) { if (g.time > (this.noT || 0)) { this.noT = g.time + .5; g.sfx('deny'); s.no = .4; this.n.no = .5; } return; }
    s.st = 'got'; s.t = 0; s.sign.visible = s.tag.visible = false; R.remove(s.th); this.sold++; this.n.hop = 1; g.fx.confetti(a.set(s.x, s.y + 1.5, s.z), 22); g.fx.ring(a.setY(s.y + .1), 1.6, PAL.mustard, .35); g.sfx('buy', null, 1); g.buzz(25);
    if (s.price != null) { g.pot -= s.price; R.tally.bought++; R.tally.spent += s.price; for (const q of this.list) if (q.st === 'up') this.drawTag(q); } else { const d = s.deal; R.tally.deals++; if (d.kind === 'health') { R.tax += d.hp; g.recalc(); g.player.hp = Math.min(g.player.hp, g.stat.maxHp); } if (d.kind === 'debt') R.debt = d.due; if (d.kind === 'curse') R.curse = { id: d.c, name: CURSES[d.c].name, left: 3 }; g.sfx('foe_haha', this.n, 1, .75); g.ui.toast('Deal. ' + d.say, 'bad'); }
    if (s.svc) { s.icon.visible = false; SERVICES[s.svc].go(g, R); g.sfx('mag_ready', null, .8, 1.1); g.ui.toast(s.name + '. ' + SERVICES[s.svc].desc, 'good'); } else { s.icon.visible = false; g.items.prizes.send(s.key, s.x, s.y + 1.45, s.z); }
    this.T = Math.min(this.T, this.t + (this.kind === 'deal' ? 0 : 7)); if (this.kind === 'deal' || this.list.every(q => q.st !== 'up')) this.close();
  }
  close(now) { this.next = null; if (this.st === 'up') { this.st = 'down'; this.t = 0; for (const s of this.list) { this.R.remove(s.th); if (s.st === 'up') { s.st = 'down'; s.t = 0; } } if (!now) this.g.sfx('reel_stop', null, .5, .45); } if (now) this.clear(); }
  clear() { const pr = this.g.items.prizes; for (const s of this.list) { this.R.remove(s.th); s.tag.visible = false; pr.drop(s); } this.list.length = 0; if (this.n) { for (const m of this.n.m) this.R.free(m); this.n.o.removeFromParent(); this.n = null; } this.st = null; this.next = null; }
  update(dt, raw) {
    const g = this.g, P = g.player; if (this.R.fuse && g.state === 'fight') { this.R.fuse = false; g.buffs.dmg = Math.max(g.buffs.dmg, 25); }
    if (this.next && g.state === 'clear' && !g.items.prizes.live && !g.cine && (this.wait = (this.wait || 0) + dt) > .95) { this.wait = 0; this.open(this.next); this.next = null; } else if (!this.next) this.wait = 0; if (!this.n) return;
    this.t += dt; const n = this.n, cam = g.camera, pr = g.items.prizes, d = Math.hypot(n.x - P.pos.x, n.z - P.pos.z); if (d > .01 && d < 1.15) { P.pos.x += (P.pos.x - n.x) / d * (1.15 - d) * .4; P.pos.z += (P.pos.z - n.z) / d * (1.15 - d) * .4; }
    if (this.live) { if (this.t > this.T || P.dead || g.state !== 'clear' || (this.t > 1.5 && d > 12.5) || (g.walk.on && g.walk.here !== this.zone) || (this.t > 7 && this.kind === 'shop' && this.list.every(s => s.st !== 'up' || !this.can(s)))) this.close(); }
    let f = null, fs = 9; if (this.live) for (const s of this.list) if (s.st === 'up') { const x = s.x - P.pos.x, z = s.z - P.pos.z, l = Math.hypot(x, z), k = Math.acos(clamp((-x * Math.sin(P.yaw) - z * Math.cos(P.yaw)) / (l || 1), -1, 1)) + l * .03; if (l < 9.5 && k < fs) { fs = k; f = s; } }
    for (let i = this.list.length - 1; i >= 0; i--) { const s = this.list[i], up = s.st === 'up'; if (pr.pose(s, i, dt, raw, s === f)) { s.tag.visible = false; this.list.splice(i, 1); continue; } if (!up) continue; if (s.ok !== this.can(s)) this.drawTag(s);
      // one sign at a time, the one you look at. The others only show their price
      s.sg = (s.sg || 0) + ((s === f ? 1 : 0) - (s.sg || 0)) * Math.min(1, raw * 12); s.sign.visible = s.sg > .03; s.sign.scale.multiplyScalar(Math.max(.01, s.sg)); const yaw = Math.atan2(cam.position.x - s.x, cam.position.z - s.z); s.no = Math.max(0, (s.no || 0) - raw); s.tag.position.set(Math.sin(yaw) * .72 + Math.cos(yaw) * Math.sin(s.no * 60) * .06, .6, Math.cos(yaw) * .72 - Math.sin(yaw) * Math.sin(s.no * 60) * .06); s.tag.rotation.y = yaw; s.tag.scale.setScalar(clamp(.25 + Math.hypot(cam.position.x - s.x, cam.position.z - s.z) * .17, .5, 1.15)); }
    // the trader: up through the floor with a bounce, breathes, looks at you, hops when he sells
    let y = 0; if (this.live) y = -3.6 * (1 - ease(this.t / .6)); else { const k = Math.min(1, Math.max(0, this.t - .35) / .45); y = -3.8 * k * k; if (k >= 1 && !this.list.length) { this.clear(); return; } } if (this.t - dt <= 0 && this.live) g.fx.smoke(a.set(n.x, n.y + .2, n.z), 1.6);
    n.hop = Math.max(0, n.hop - dt * 1.8); n.no = Math.max(0, (n.no || 0) - raw); const want = Math.atan2(n.x - P.pos.x, n.z - P.pos.z) + (this.kind === 'shop' ? .55 : 0); n.yaw += Math.atan2(Math.sin(want - n.yaw), Math.cos(want - n.yaw)) * Math.min(1, raw * 5); const br = Math.sin(this.t * 3.1) * .018, hp = Math.abs(Math.sin(n.hop * Math.PI * 2)) * .28 * (n.hop > 0 ? 1 : 0);
    n.o.position.set(n.x, n.y + y + hp, n.z); n.o.rotation.set(0, n.yaw + Math.sin(n.no * 30) * .18, Math.sin(this.t * 1.55) * .02); n.o.scale.set(1 - br, 1 + br + hp * .15, 1 - br); if (n.m[1]) n.m[1].rotation.z = Math.sin(this.t * 1.55 + 1) * .025;
  }
}
