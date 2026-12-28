// The Sharp: poker. A live five-card hand is the weapon. The junk is thrown and new cards come in. A finished hand, or the last draw, plays itself; tap to play sooner.
import * as THREE from 'three';
import { Hero } from './base.js';
import { cardMats, trailMat, cardGeo, rimGeo, freshDeck, readHand, keep, buildHands, buildShopFan, GLOW, deckAct } from './sharp-cards.js';
import { playHand } from './sharp-plays.js';
import { HANDS } from '../cards.js';
import { ARMS } from './sharp-arms.js';
import { gear, gearModels, gearArt } from './sharp-gear.js';
import { deck } from './sharp-deck.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), a = V(), b = V(), c = V(), UP = V(0, 1, 0), Q = new THREE.Quaternion();
const clamp = (v, l, h) => Math.max(l, Math.min(h, v)), back = k => { k = clamp(k, 0, 1) - 1; return 1 + 2.2 * k * k * k + 1.2 * k * k; }, ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const NONE = { i: -1, id: 'none', name: 'Dealing', use: [] };

const own = {
  flick:  { name: 'Loose Deck',  kind: 'Five-card draw', dmg: 30, rpm: 215, mag: 7, pellets: 1, spread: 0, auto: true, kick: .55, range: 60, falloff: 45, price: 0, silent: true, cards: 5, fan: .235,
    desc: 'Throws loose cards and draws new ones. A finished hand plays itself. Tap to play sooner.' },
  riffle: { name: 'Riffle',      kind: 'Three at a time', dmg: 21, rpm: 105, mag: 4, pellets: 3, spread: 0, auto: true, kick: .9, range: 34, falloff: 16, price: 2500, silent: true, cards: 5, fan: .235,
    desc: 'Throws every loose card at once, up to three. Fewer draws, but they come fast.' },
  stud:   { name: 'Seven Stud',  kind: 'Boomerang deck', dmg: 58, rpm: 92, mag: 6, pellets: 1, spread: 0, auto: true, kick: 1.1, range: 17, falloff: 60, price: 6000, silent: true, cards: 7, fan: .165,
    desc: 'Hold seven cards and play the best five. Thrown cards cut through a crowd and come back.' },
};
const weapons = Object.fromEntries(Object.entries({ ...own, ...gear }).sort((p, q) => p[1].price - q[1].price)); // the shop shows them in this order
const BLANK = () => ({ hand: [], deck: [], draws: 0, max: 1, carry: 0, used: 0, thrown: 0, auto: 0, read: NONE, held: new Set(), k: 0, playT: 9, shown: null });
const poseAt = (asp, o, p) => { o.position.set(-.004 + .190 * p, -.262 + .066 * p, -.600 + .100 * p); o.rotation.set(-.10, .05 * p, 0); };
const model = id => ({
  muzzle: [.02, .10, -.10], kick: .12, plain: true, n: weapons[id].cards,
  build(K, hands) { if (hands) buildHands(K, id); else buildShopFan(K, weapons[id].cards, weapons[id].fan, id === 'flick' ? 'ivory' : id === 'riffle' ? 'mustard' : 'teal'); },
  anim: deckAct,
  pose: poseAt,
});
const fanArt = (n, cs) => s => Array.from({ length: n }, (_, i) => { const r = (i - (n - 1) / 2) * (n > 5 ? 13 : 18); return `<g transform="translate(100 104) rotate(${r})"><rect x="-17" y="-88" width="34" height="50" rx="5" fill="${cs[i % cs.length]}"/><path d="M0-76c-10 7-13 15-6 18 3 1 5-1 6-3 1 2 3 4 6 3 7-3 4-11-6-18z" fill="${i & 1 ? '#c4301f' : '#211510'}" stroke="none"/></g>`; }).join('') + (n > 5 ? `<path d="M100 66l5 11 12-2-7 10 7 10-12-2-5 11-5-11-12 2 7-10-7-10 12 2z" fill="#e0a03a"/><circle cx="100" cy="85" r="5" fill="#d8321f"/>` : cs[1] ? `<rect x="80" y="72" width="40" height="26" rx="5" fill="#e0a03a"/><path d="M90 74v-8M110 74v-8" stroke-width="7"/><circle cx="74" cy="85" r="8" fill="#e9e4d6"/><circle cx="74" cy="78" r="3.500" fill="#d8321f"/>` : `<path d="M82 74l6-9h24l6 9z" fill="#fff0d2"/><rect x="82" y="74" width="36" height="25" rx="3" fill="#c4301f"/><path d="M100 78c-10 8-9 13-4 13 2 0 3-1 4-3 1 2 2 3 4 3 5 0 6-5-4-13z" fill="#fff0d2" stroke="none"/>`);

/** the plain throw. Several cards fan out */
const TOSS = (H, sent, o, d, w, k, first) => { const m = sent.length; sent.forEach((x, i) => H.toss(x, o, H.turn(b, d, m > 1 ? (i - (m - 1) / 2) * .085 : 0), w, k, first)); };

class Sharp extends Hero {
  constructor(g, def) { super(g, def); this.cards = []; this.big = []; this.free = []; this.stage = new Map(); this.d = { name: '', i: 0, left: 0, max: 1, tag: '' }; this.t = 0; this.flickT = 9; this.playT = 9; this.busy = 0; this.lane = 0; this.pins = []; this.ring = []; this.sweeps = []; this.streak = 0; this.streakT = 0; this.barrel = 0; this.breakT = 9; this.sleeve = 0; }
  get st() { return this.all()[this.g.gun.cfg.two ? this.lane : 0]; }
  /** every hand being held: one, or two with Double Dealer */
  all() { const u = this.g.gun; return u.sh ||= u.cfg.two ? [BLANK(), BLANK()] : [BLANK()]; }
  /** run f once for each hand, with this.st pointing at it */
  each(f) { const L = this.all(), k = this.lane; for (let i = 0; i < L.length; i++) { this.lane = i; f(L[i], i); } this.lane = k; }
  get need() { return this.g.gun.cfg.cards === 3 ? 3 : this.charm('fourflush') ? 4 : 5; }
  get good() { return this.need === 3 ? 3 : 4; } // from this hand up it counts as finished
  start() { this.plays = this.streak = this.sleeve = this.lane = this.barrel = 0; this.clear(); }
  get size() { return this.g.gun.cfg.cards + (this.card('C14') ? 2 : 0); }
  get done() { const s = this.st; return s.read.i >= this.good && s.dealT <= 0; }                      // five cards that belong together (four with Four flusher)
  get hold() { const s = this.st; return s.hand.length > 0 && !(s.dealT > 0) && (s.read.i >= this.good || s.draws <= 0); } // about to play itself: nothing is thrown
  recalc(st) { if (this.card('H13')) { st.maxHp += 30; st.dmg *= 1 + Math.max(0, st.maxHp - 100) * .003; } const k = this.g.hand.map(c => c.id).sort().join(); if (k !== this.key) { this.key = k; for (const u of this.g.slots || []) if (u?.sh) for (const s of u.sh) s.stale = true; } }
  wants(w) { return w.close ? ARMS.wants(this, w) : null; }
  // ---- the deck
  beginReload(first) { this.each(s => { if (s.dealT > 0 || first && s.hand.length || !first && this.g.gun.cfg.two && s.draws > 0) return; this.deal(.12); }); this.sync(); return true; }
  deal(wait) { const s = this.st, g = this.g; s.dealT = wait + .62 * (g.gun.cfg.quick || 1) / (1 + .12 * this.perk('quick')); s.wait = Math.max(.06, s.dealT - .34); s.hand = []; s.read = NONE; s.held.clear(); s.stale = false; s.auto = s.used = s.thrown = 0; this.sync(); }
  dealt() {
    const s = this.st, g = this.g, w = g.gun.cfg; s.deck = this.pack(this.charm('joker')); s.hand = []; s.max = s.draws = w.mag + this.perk('cuff') + s.carry; s.carry = 0;
    for (let i = 0; i < this.size; i++) s.hand.push(this.slot(s.deck.pop(), i * .045));
    if (this.perk('stack') && this.wv !== g.wave) { this.wv = g.wave; const i = s.deck.findIndex(x => x.rank === s.hand[0].c.rank); if (i >= 0) s.hand[1].c = s.deck.splice(i, 1)[0]; } // Stacked deck: a pair to open each wave
    g.gun.first = true; g.sfx('cards_deal', null, .8); this.read(); this.sync();
  }
  pack(joker) { const d = freshDeck(joker); if (this.card('D14')) for (const c of d) if (c.rank === 2) c.w = true; return d; }
  /** the next card for a gap in the hand. Marked cards: the first one always improves it */
  draw(x) {
    const s = this.st; if (this.card('D13') && !s.used && !this.marked) { const cs = s.hand.filter(y => y !== x).map(y => y.c), now = s.read.i, i = s.deck.findIndex(c => readHand([...cs, c], this.need).i > now); this.marked = true; if (i >= 0) return s.deck.splice(i, 1)[0]; }
    return s.deck.pop();
  }
  slot(card, delay = 0) { return { c: card, k: -delay / .2, up: 0, a: null }; }
  read() { const s = this.st, cs = s.hand.map(x => x.c), o = s.read.i; s.read = cs.length ? readHand(cs, this.need) : NONE; s.held = new Set(keep(cs, s.read, this.need, s.draws > 0)); s.near = this.need > 3 && s.read.i < 2 && s.held.size === this.need - 1 ? (new Set([...s.held].filter(x => !x.w).map(x => x.suit)).size === 1 ? 'One off a flush' : 'One off a straight') : ''; if (s.read.i > o && o >= 0) { this.g.sfx('cards_made', null, .55, 1 + s.read.i * .06); this.popT = .35; } }
  sync() { const u = this.g.gun, n = this.size; let m = 0, k = 0; for (const s of this.all()) { m += s.max + n; if (!(s.dealT > 0)) k += s.draws + s.hand.length; } u.max = m; u.ammo = k; }
  // ---- throwing
  volley(w, u, o, d) {
    const g = this.g, A = ARMS[w.arm]; this.flickT = 0; this.side = -(this.side || 1);
    if (g.echoing) { if (this.last) A?.stroke ? A.stroke(this, w, u, this.last) : (A?.send || TOSS)(this, [this.last], o, d, w, .8, false); return true; }
    if (w.two) { this.lane ^= 1; if (this.hold || !this.st.hand.length) this.lane ^= 1; } // left, right, left, unless one of them is ready and waiting
    const s = this.st; if (this.hold || !s.hand.length) { this.sync(); return true; } // kept cards are never thrown
    if (A?.stroke) { A.stroke(this, w, u); return true; } // close by: which cards go depends on who is hit
    const first = u.first, sent = this.take(w.pellets, w.high); (A?.send || TOSS)(this, sent, o, d, w, 1, first);
    for (const q of g.items.fan()) this.toss(sent[0], o, this.turn(b, d, q * .14), w, .5, false);
    this.read(); this.sync(); return true;
  }
  /** use one draw: n loose cards leave the hand and new ones come in. high: the best loose card goes first */
  take(n, high) {
    const s = this.st, g = this.g, sent = []; this.marked = false; if (this.card('C10') && s.read.i > 0) g.fireCd /= 1.25; const L = this.loose(); if (high) L.reverse();
    for (const x of L.slice(0, n)) { sent.push(x.c); Object.assign(x, this.slot(this.draw(x), .05 * sent.length)); }
    while (sent.length < Math.min(n, g.gun.cfg.pellets)) sent.push(s.deck.pop()); // everything in hand is worth keeping: throw off the top of the deck
    if (!(g.buffs.loaded > 0)) s.draws--; s.used++; s.thrown += sent.length;
    if (s.deck.length < 8) s.deck.unshift(...this.pack(false).filter(x => !s.hand.some(y => y.c.id === x.id)));
    this.last = sent[0]; return sent;
  }
  /** how hard a card hits: rank, suit, upgrades */
  power(card, w, k = 1) { const S = this.g.stat, j = card.suit === 'J'; return k * (w.high ? .35 + card.rank * .075 : .82 + card.rank * .026) * (1 + .06 * this.perk('razor')) * (this.charm('blackink') && 'SCJ'.includes(card.suit) ? 1.4 : 1) * (card.suit === 'S' || j ? 1 + (S.spade || 0) : 1); }
  loose() { const s = this.st; return s.hand.filter(x => !s.held.has(x.c)).sort((p, q) => p.c.rank - q.c.rank); }
  turn(v, d, y) { const cs = Math.cos(y), sn = Math.sin(y); return v.set(d.x * cs + d.z * sn, d.y, d.z * cs - d.x * sn); }
  toss(card, o, d, w, k = 1, first = false, home = null) {
    const g = this.g, M = cardMats(); if (this.cards.length > 40) return; let q = this.free.pop(); if (!q) { const m = new THREE.Mesh(cardGeo('back'), M.world), t = new THREE.Mesh(TRAIL, trailMat('S')); m.frustumCulled = t.frustumCulled = false; q = { m, t, pos: V(), vel: V(), off: V() }; }
    q.m.geometry = cardGeo(card.id); q.m.scale.setScalar(.42); q.t.material = trailMat(card.suit); q.card = card; q.w = w; q.k = this.power(card, w, k); q.first = first; q.vid = ++g.volleyId; q.gun = g.gun; q.hit = []; q.bounce = card.suit === 'D' || card.suit === 'J' ? this.card('D11') ? 4 : 2 : 0; q.pierce = (card.suit === 'S' || card.suit === 'J' ? 3 : 0) + (this.card('S11') ? 2 : 0);
    if (w.cards === 7) { q.pierce = 99; q.boom = home ? 0 : 1; } else q.boom = 0; q.t0 = 0; { const F = g.items.born(q).fx; q.bounce += F.bounce; q.pierce += F.pierce; if (F.back && !q.boom && !home) { q.boom = 1; q.pierce = 99; } q.m.scale.setScalar(.42 * (1 + F.size * .55)); } q.home = home; q.side = this.side || 1; q.dist = 0;
    q.pos.copy(o); q.vel.copy(d).multiplyScalar(q.boom ? 30 : w.speed || 46); if (home) q.off.set(0, 0, 0); else { g.muzzleWorld(q.off); q.off.sub(o); } g.scene.add(q.m, q.t); this.cards.push(q); this.place(q, 0); return q;
  }
  place(q, dt) { q.off.multiplyScalar(Math.exp(-dt * 9)); a.copy(q.pos).add(q.off); q.m.position.copy(a); q.m.rotation.set(-Math.PI / 2 + .25 * q.side, 0, q.t0 * 26 * q.side); const l = Math.min(2.4, q.t0 * 20); q.t.visible = l > .1; q.t.position.copy(a); Q.setFromUnitVectors(c.set(0, 0, 1), b.copy(q.vel).negate().normalize()); q.t.quaternion.copy(Q); q.t.scale.set(1, 1, l); }
  retire(i) { const q = this.cards[i]; this.g.scene.remove(q.m, q.t); this.cards.splice(i, 1); this.free.push(q); }
  strike(q, e, head, t, dir) {
    const g = this.g; g.items.carry(q); const S = g.stat, w = q.w, s = q.card.suit, red = this.charm('redink') ? 2 : 1, u = q.gun, f = u.first; q.hit.push(e); a.copy(q.pos).addScaledVector(dir, t); u.first = q.first; g.procs = 1; g.bulletHit(e, w, u, head, q.dist, a, b.copy(dir), q.k); u.first = f;
    const all = s === 'J', dm = w.dmg * q.k * g.dmgMul(); g.sfx('cards_hit', e.pos, .5, 1 + Math.random() * .2);
    if ((s === 'H' || all) && g.player.hp < g.stat.maxHp && !e.guard) { g.heal(1.2 * red * (1 + (S.heart || 0))); g.fx.sparkle(a, GLOW.H); }
    if (s === 'C' || all) { const R = 2.3 * (1 + (S.club || 0)); g.fx.ring(c.copy(a), R, GLOW.C, .28); for (const n of [...g.enemies]) if (n !== e && !n.dead && n.spawnT > .25 && Math.hypot(n.pos.x - a.x, n.pos.z - a.z) < R + n.r && Math.abs(n.pos.y - a.y) < 3) g.damage(n, dm * .45, 'normal'); }
    if (w.pin) ARMS.pin.stick(this, q, e, a);
    if ((s === 'D' || all) && !e.guard) g.dumpChips(a, 1, (1 + g.wave * .25) * red * (1 + (S.dia || 0)));
  }
  updCards(dt) {
    const g = this.g; for (let i = this.cards.length - 1; i >= 0; i--) { const q = this.cards[i]; q.t0 += dt; let dead = q.t0 > 2.2;
      if (q.home) { if (q.home.dead) q.home = g.nearest(q.pos, 14, q.hit); if (q.home) { b.set(q.home.pos.x, q.home.pos.y + q.home.h * .55, q.home.pos.z).sub(q.pos).normalize().multiplyScalar(30); q.vel.lerp(b, Math.min(1, dt * 9)); } }
      if (q.boom === 2) { b.copy(g.player.pos); b.y += 1.2; b.sub(q.pos); const l = b.length(); if (l < 1.1) { dead = true; g.sfx('cards_catch', null, .5); } q.vel.lerp(b.multiplyScalar(34 / (l || 1)), Math.min(1, dt * 8)); }
      g.items.fly(q, q.pos, q.vel, dt, .2, q.boom !== 2); const sp = q.vel.length(), st = sp * dt, dir = c2.copy(q.vel).divideScalar(sp || 1); let left = st;
      const wall = g.space.ray(q.pos.x, q.pos.y, q.pos.z, dir.x, dir.y, dir.z, st + .1), lim = wall.solid && q.boom !== 2 ? wall.t : st, wx = wall.nx, wy = wall.ny, wz = wall.nz, solid = wall.solid;
      const pr = g.props.length ? g.castProp(q.pos, dir, lim) : null; if (pr) { const v = g.volleyId; g.volleyId = q.vid; g.hitProp(pr.e, { rpm: Math.min(q.w.rpm, 150) }, a.copy(q.pos).addScaledVector(dir, pr.t)); g.volleyId = v; if (!q.pierce) dead = true; }
      for (let n = 0; n < 6 && !dead; n++) { const h = g.castEnemy(q.pos, dir, lim, q.hit, .3 + q.fx.size * .16); if (!h.e) break; const e = h.e, t = h.t; this.strike(q, e, h.head, t, dir);
        if (q.bounce > 0) { const nx = g.nearest(e.pos, 9, q.hit); q.bounce--; if (nx) { q.pos.addScaledVector(dir, t); q.vel.set(nx.pos.x - q.pos.x, nx.pos.y + nx.h * .6 - q.pos.y, nx.pos.z - q.pos.z).normalize().multiplyScalar(40); q.k *= .7; q.off.set(0, 0, 0); left = 0; g.sfx('ricochet', q.pos, .4, 1.5); break; } }
        if (q.pierce > 0) { q.pierce--; q.k *= q.boom ? .9 : .8; } else dead = true; }
      if (!dead && left) { q.pos.addScaledVector(dir, Math.min(st, lim)); q.dist += st; if (q.boom === 1 && (q.dist > 15 || solid && wall.t <= st + .05)) { q.boom = 2; q.hit.length = 0; q.dist = 0; }
        else if (solid && q.boom !== 2 && lim <= st) { if (q.bounce > 0 && !q.hit.length) { const dn = q.vel.x * wx + q.vel.y * wy + q.vel.z * wz; q.vel.x -= 2 * dn * wx; q.vel.y -= 2 * dn * wy; q.vel.z -= 2 * dn * wz; q.bounce--; const nx = g.nearest(q.pos, 12, []); if (nx) { q.vel.set(nx.pos.x - q.pos.x, nx.pos.y + nx.h * .6 - q.pos.y, nx.pos.z - q.pos.z).normalize().multiplyScalar(40); } q.pos.x += wx * .08; q.pos.y += wy * .08; q.pos.z += wz * .08; } else { dead = true; g.fx.impact(q.pos, a.set(wx, wy, wz), GLOW[q.card.suit]); if (q.w.pin && !q.hit.length) ARMS.pin.stick(this, q, null, q.pos, a); if (!q.hit.length) g.kit.onMiss(q.pos, q.w.dmg * q.k * g.dmgMul() * .75, 0); } } }
      if (dead) { g.items.carry(q); if (q.boom !== 2) g.items.end(q.pos, q.vel, q.w.dmg * q.k * g.dmgMul(), q.hit.length > 0); this.retire(i); } else this.place(q, dt); }
  }
  // ---- playing the hand
  tap() { if (this.g.gun.cfg.two) this.playBoth(true); else this.play(); return true; }
  /** two hands are laid down one right after the other, and lift each other */
  playBoth(tapped) { const L = this.all(), up = L.filter(s => s.hand.length && !(s.dealT > 0) && s.read.i > 0).length; if (this.busy > 0) return; this.pairUp = up > 1 ? 1.35 : 1; let n = 0; this.each(s => { if (tapped && up && !s.read.i) return; this.busy = 0; this.lead = n++ * .16; this.play(); }); this.lead = 0; this.pairUp = 1; }
  play() {
    const s = this.st, g = this.g, p = g.player, C = id => this.card(id); if (s.dealT > 0 || !s.hand.length || this.busy > 0 || p.dead || g.state === 'between') return;
    const w = g.gun.cfg, r = s.read, lvl = Math.min(9, (r.i === 0 && this.charm('bluff') ? 1 : r.i) + (C('S14') ? 1 : 0)), more = 1 + (C('S10') && [4, 5, 8].includes(lvl) ? .5 : 0) + (C('S12') ? Math.min(.5, s.thrown * .05) : 0) + (C('C12') && s.used <= 2 ? .5 : 0) + (C('S13') && (lvl === 1 || lvl === 2) ? .6 : 0);
    const A = ARMS[w.arm], k = (w.hand || 1) * (this.pairUp || 1) * (A?.lift?.(this, lvl) || 1) * (1 + .08 * this.perk('blinds')) * (this.charm('allin') && s.draws <= 0 ? 1.6 : 1) * more * (C('H14') ? 2 : 1), kick = s.hand.filter(x => !r.use.includes(x.c)).map(x => x.c); this.plays++; this.playT = s.playT = 0; this.busy = .3; this.small = w.cards === 3 ? .25 : 1; if (lvl) g.items.trick(w.cards === 3 ? lvl > 5 ? 2 : 1 : lvl > 5 ? 3 : lvl > 2 ? 2 : 1); else g.items.flop(s.near); g.items.load(); this.stage.clear(); this.shown = s.shown = s.hand.map(x => ({ ...x, on: r.use.includes(x.c) }));
    if (C('H14')) p.hp = Math.max(Math.min(p.hp, 1), p.hp - 5); if (C('H10') && r.use.some(x => 'HJ'.includes(x.suit))) { g.heal(3); g.fx.sparkle(g.front(a, 1.5), GLOW.H); } if (C('H12') && lvl > 2 && !this.cover) { this.cover = true; g.fx.ring(a.copy(p.pos).setY(p.pos.y + .2), 2, GLOW.H, .5); }
    if (C('C13')) s.carry = Math.min(6, Math.max(0, s.draws)); if (C('D10') && lvl > 0) g.dumpChips(g.front(a, 2), 2 + lvl, 0, lvl * (4 + g.wave * .8)); const lead = this.lead || 0; if (lead) { const wv = g.wave; g.after(lead, () => { if (g.wave === wv && g.state === 'fight') { playHand(this, lvl, r, k); g.sfx('cards_play', null, .8, 1.15); } }); } else playHand(this, lvl, r, k); A?.played?.(this, lvl, k);
    g.stats.jackpots += r.i >= 6 ? 1 : 0; g.sfx('cards_play', null, .9, .92 + lvl * .03); g.addShake(.15 + lvl * .08); g.kickP += .012 + lvl * .004; g.buzz(20 + lvl * 8); g.addHeat(.15 + lvl * .22);
    g.fx.text3d(g.front(a, 4.2).setY(a.y + .55 + (lead ? .7 : 0)), HANDS[lvl].name + (lvl > 3 ? '!' : ''), lvl > 5 ? '#ff7fa5' : lvl > 2 ? '#f3b63a' : '#fff0d2');
    if (this.charm('kicker')) kick.forEach((x, i) => { const e = this.near(16, i); if (e) { g.front(a, .8); a.y -= .1; this.toss(x, a, b.set((i - 1.5) * .3, .5, 0).applyQuaternion(g.camera.quaternion).add(c.set(0, 0, -1).applyQuaternion(g.camera.quaternion)).normalize(), g.gun.cfg, 1, false, e); } });
    if (this.charm('twice') && Math.random() < .3) { const w = g.wave; g.after(.6, () => { if (g.wave === w && g.state === 'fight') { g.fx.text3d(g.front(a, 4), 'Again!', '#ff7fa5'); g.sfx('cards_play', null, .8, 1.2); playHand(this, lvl, r, k); } }); }
    this.deal(.42);
  }
  near(max, i = 0) { const g = this.g, p = g.player; return g.enemies.filter(e => !e.dead && e.spawnT > .3 && Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < max).sort((x, y) => x.d - y.d)[i % Math.max(1, g.enemies.length)] || null; }
  /** where a played hand lands: whoever you aim at, else the closest in front, else the floor ahead */
  target(out, max = 60) {
    const g = this.g, p = g.player, o = g.camera.getWorldPosition(V()), d = V(0, 0, -1).applyQuaternion(g.camera.quaternion), h = g.castEnemy(o, d, max, null, .6); let e = h.e; if (!e) { let bs = 1e9; for (const n of g.enemies) { if (n.dead || n.spawnT < .3) continue; const dx = n.pos.x - p.pos.x, dz = n.pos.z - p.pos.z, l = Math.hypot(dx, dz) || 1, f = (dx * d.x + dz * d.z) / l; if (l < max && f > .55) { const q = l * (2.2 - f); if (q < bs) { bs = q; e = n; } } } }
    if (e) return out.set(e.pos.x, e.hover ? 0 : e.pos.y, e.pos.z), e; const w = g.space.ray(o.x, 1, o.z, -Math.sin(p.yaw), 0, -Math.cos(p.yaw), 10); g.front(out, w.solid ? Math.max(1, w.t - .6) : 9); out.y = p.pos.y; return null;
  }
  harm(e, dm, k, big) { this.byHand = true; this.g.damage(e, dm * .85 * k * this.g.dmgMul(), big ? 'crit' : 'normal'); if (this.g.items.any) this.g.items.touch(e, .5); this.byHand = false; }
  area(p, R, dm, k, big, push = 0) { for (const e of [...this.g.enemies]) { if (e.dead || e.spawnT < .25) continue; const dx = e.pos.x - p.x, dz = e.pos.z - p.z, l = Math.hypot(dx, dz); if (l > R + e.r) continue; if (push && !e.cfg.boss) { e.vel.x += dx / (l || 1) * push; e.vel.z += dz / (l || 1) * push; e.vel.y = Math.max(e.vel.y, push * .5); e.grounded = false; } this.harm(e, dm, k, big); } }
  // ---- stage cards: big animated props. f(mesh, 0..1) poses them, done() fires at the end
  prop(id, dur, f, done, delay = 0) { let m = this.pool?.pop(); if (!m) { m = new THREE.Mesh(cardGeo('back'), cardMats().world); const r = new THREE.Mesh(cardGeo('back'), cardMats().world); r.rotation.y = Math.PI; r.position.z = -.012; m.add(r); m.traverse(x => x.frustumCulled = false); } m.geometry = cardGeo(id); m.visible = delay <= 0; m.rotation.set(0, 0, 0); m.quaternion.identity(); m.scale.setScalar(1); this.g.scene.add(m); this.big.push({ m, t: -delay, dur, f, done }); if (delay <= 0) f(m, 0); }
  updProps(dt) { for (let i = this.big.length - 1; i >= 0; i--) { const p = this.big[i]; p.t += dt; if (p.t < 0) continue; p.m.visible = true; const k = Math.min(1, p.t / p.dur); p.f(p.m, k); if (k >= 1) { this.big.splice(i, 1); this.g.scene.remove(p.m); (this.pool ||= []).push(p.m); p.done?.(p.m); } } }
  clear() { for (let i = this.cards.length - 1; i >= 0; i--) this.retire(i); for (const p of this.big) { this.g.scene.remove(p.m); (this.pool ||= []).push(p.m); } this.big.length = 0; this.storm = null; this.busy = 0; this.cover = false; ARMS.clear(this); }
  onDash() { this.dashK = 1; this.each(s => this.shuffleStep(s)); }
  shuffleStep(s) { const L = this.card('C11') && s.hand.length && !(s.dealT > 0) ? this.loose() : []; if (!L.length || s.deck.length < 8) return; L.forEach((x, i) => { s.deck.unshift(x.c); Object.assign(x, this.slot(s.deck.pop(), i * .04)); }); this.g.sfx('cards_deal', null, .6, 1.3); this.read(); this.sync(); }
  onKill(e) { if (this.byHand && this.card('D12')) { const g = this.g; g.dumpChips(a.set(e.pos.x, e.pos.y + e.h * .5, e.pos.z), 4, 0, e.cfg.chips * (1 + (g.heat - 1) * .15) * (e.gold > 0 ? 5 : 1) * (e.vip ? 3 : 1)); } }
  onHurt(dm) {
    const g = this.g, p = g.player, s = this.st; if (this.cover) { this.cover = false; p.hp += dm; g.tr.waveHurt -= dm; g.sfx('pad', null, .9, .8); g.fx.text3d(g.front(a, 2.4).setY(p.pos.y + 2), 'Covered!', GLOW.H); g.fx.ring(a.copy(p.pos).setY(p.pos.y + .2), 3, GLOW.H, .35); return; }
    if (this.card('H11') && s.hand.length && !(s.dealT > 0)) { this.each(q => { q.draws = Math.min(q.max, q.draws + (g.gun.cfg.two ? 2 : 3)); }); this.sync(); }
  }
  /** a finished hand, or the best one when the draws are gone, plays itself after a short beat, as long as there is someone to hit */
  autoPlay(dt, go = () => this.play()) {
    const s = this.st, g = this.g; if (!this.hold) { s.auto = 0; return; } if (!g.gun.cfg.two || this.all().every(q => q.read.i >= this.good || q.draws <= 0 || q.dealT > 0)) g.fireCd = Math.max(g.fireCd, .15); if (g.state !== 'fight' || !g.enemies.some(e => !e.dead && e.spawnT > .3)) { s.auto = Math.min(s.auto, .3); return; }
    const o = s.auto, w = (s.read.i >= this.good ? .42 : .8) * (g.gun.cfg.quick || 1); s.auto += dt; if (s.auto < w || (o >= w && (s.auto * 10 | 0) === (o * 10 | 0))) return; const i = s.read.i, e = this.target(a), l = e ? Math.hypot(e.pos.x - g.player.pos.x, e.pos.z - g.player.pos.z) : 0;
    if (e ? l < (i === 4 ? 21 : i === 8 ? 9 : 99) || s.auto > 2 : g.props.length || (i < 4 && s.auto > 2.5)) go(); // no one in front: a good hand waits, a poor one is swapped for new cards
  }
  /** Double Dealer: a hand that is ready waits for the other one, so that they go down together */
  autoBoth(dt) {
    const g = this.g, L = this.all(), k = this.lane; let ready = -1, open = false; this.each((s, i) => { if (!this.hold) open = true; else if (ready < 0 || s.read.i > L[ready].read.i) ready = i; });
    if (ready < 0) { this.waitT = 0; return; } if (g.state === 'fight') this.waitT = (this.waitT || 0) + dt; if (open && this.waitT < 2.2) return;
    this.lane = ready; let go = false; this.autoPlay(dt, () => { go = true; }); this.lane = k; if (go) { this.waitT = 0; this.playBoth(); }
  }
  // ---- every frame
  update(dt, raw) {
    const g = this.g; this.t += dt; this.flickT += dt; this.breakT += dt; this.playT += raw; this.busy -= dt; this.popT = Math.max(0, (this.popT || 0) - raw); this.dashK = Math.max(0, (this.dashK || 0) - dt * 3.2); const two = g.gun.cfg.two;
    { const have = this.all().reduce((n, s) => n + (s.dealT > 0 ? 0 : s.draws + s.hand.length), 0); let more = g.gun.ammo - have; if (more > 0) { for (const s of this.all()) if (more > 0 && s.hand.length && !(s.dealT > 0)) { const n = Math.min(more, s.max - s.draws); s.draws += n; more -= n; } this.sync(); } } // an item handed out rounds: they are draws here
    this.each(s => { s.playT += raw; if (s.dealT > 0) { const o = s.dealT; s.dealT -= dt; if (o > s.wait && s.dealT <= s.wait) this.dealt(); if (s.dealT <= 0) { s.dealT = 0; this.sync(); } } else { if (!s.hand.length || s.stale) this.deal(0); else if (!two) this.autoPlay(dt); } }); if (two) this.autoBoth(dt);
    this.updCards(dt); this.updProps(dt); ARMS.update(this, dt, raw); this.storm?.(dt); this.pose(raw);
  }
  mount(u) { // hang a live fan on the model that just came into hand. cfg.at: where each hand of cards sits, [x, y, z, size]
    const vm = this.g.vm, w = u.cfg; if (!vm.fans) {
      const M = cardMats(), one = () => { const n = new THREE.Group(), f = new THREE.Mesh(cardGeo('back'), M.vm), k = new THREE.Mesh(cardGeo('back'), M.vm), r = new THREE.Mesh(rimGeo(), M.glow); k.rotation.y = Math.PI; k.position.z = -.012; r.position.z = -.02; n.add(f, k, r); n.f = f; n.r = r; for (const x of [f, k, r]) x.frustumCulled = false; return n; }, at = w.at || HOME;
      vm.fans = at.map(([x, y, z, k]) => { const G = new THREE.Group(); G.scale.setScalar(k); G.slots = Array.from({ length: (w.cards || 5) + 2 }, () => { const n = one(); G.add(n); return n; }); G.at = [x, y, z, k]; vm.rig.add(G); return G; }); vm.slots = vm.fans[0].slots; vm.fan = vm.fans[0];
      const x0 = Math.min(...at.map(q => q[0] - .100 * q[3])), x1 = Math.max(...at.map(q => q[0] + .100 * q[3])), k = at[0][3], box = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, .100 * k, .02), M.vm); box.name = 'reels'; box.visible = false; box.position.set((x0 + x1) / 2, at[0][1] + (w.tray ? .070 : .104) * k, at[0][2]); vm.rig.add(box); vm.hand2 = vm.rig.children.find(x => x.name === 'right'); vm.home2 = vm.hand2?.position.clone();
      if (vm.bits.load) { vm.load = one(); vm.bits.load.add(vm.load); } // the card that goes next, lying on the thing that shoots it
    }
    for (const s of this.all()) for (const x of s.hand) x.k = Math.min(x.k, .25); this.sync();
  }
  pose(dt) {
    const vm = this.g.vm, w = this.g.gun.cfg; if (!vm.fans) return; this.each((s, i) => { const G = vm.fans[i]; if (G) this.poseFan(G, s, w, dt, i); }); ARMS[w.arm]?.pose?.(this, vm, dt);
    const h = vm.hand2, s = this.st, T = this.t, playing = this.playT < .34 && this.shown; if (h) { // the right hand: flick on a throw, sweep on a play, riffle on a deal
      const f = clamp(this.flickT / .24, 0, 1), F = f < .28 ? ease(f / .28) : 1 - ease((f - .28) / .72), D = s.dealT > 0 && !playing ? Math.sin(clamp(1 - s.dealT / .5, 0, 1) * Math.PI) : 0, P = this.playT < .5 ? Math.sin(this.playT / .5 * Math.PI) : 0, H = vm.home2, idle = Math.sin(T * 1.9) * .003;
      h.position.set(H.x - .085 * F - .125 * D + .03 * P, H.y + .070 * F + .055 * D + .085 * P + idle, H.z - .060 * F + .012 * D - .10 * P); h.rotation.set(-.5 * F - .9 * P, .55 * F + .5 * D, .55 * F * (f < .28 ? 1 : .5) + .35 * D + Math.sin(T * 40) * .10 * D); }
  }
  poseFan(V0, s, w, dt, lane) {
    const vm = this.g.vm, L = V0.slots, g = this.g, T = this.t + lane * .6, playing = s.playT < .34 && s.shown, src = playing ? s.shown : s.hand, n = src.length, N = Math.max(this.size, n), fan = N > 7 ? .128 : N > 5 ? .165 : w.fan, S = N > 5 ? .076 : .084, R = N > 5 ? .196 : .176, hot = !playing && this.hold, mine = !w.two || lane === this.lane; s.sq = (s.sq || 0) + ((hot && this.done ? 1 : 0) - (s.sq || 0)) * Math.min(1, dt * 14); const sq = s.sq;
    const pk = playing ? s.playT / .34 : 0, shut = 1 - .22 * sq - .55 * this.dashK - (mine ? .12 * Math.min(1, g.recoil) : 0), breathe = 1 + .02 * Math.sin(T * 2), mv = vm.st, rf = mv && !playing ? (mv.fi === 2 ? Math.sin(mv.fk * Math.PI) : 0) + mv.win : 0; // rf: a riffle runs through the fan for the fun of it
    for (let i = 0; i < L.length; i++) { const m = L[i], x = src[i]; if (!x) { m.visible = false; continue; } m.visible = true;
      const on = playing ? x.on : s.held.has(x.c); x.k = Math.min(1, x.k + dt * (playing ? 0 : 5)); x.up += ((on ? 1 : 0) - x.up) * Math.min(1, dt * 14); const ta = -(i - (n - 1) / 2) * fan * shut * breathe; x.a = x.a === null || x.a === undefined ? ta : x.a + (ta - x.a) * Math.min(1, dt * 16);
      let k = back(x.k), r = R + x.up * .022 + (this.popT > 0 && on ? .012 * Math.sin(this.popT / .35 * Math.PI) : 0), an = x.a, z = i * .0035, sc = S * (1 + .08 * sq), ry = 0, py = 0; const k0 = clamp(x.k, 0, 1);
      if (x.k < 0) { m.visible = false; continue; }
      if (w.tray) this.poseTray(m, x, i, n, on, playing, pk, hot, T);
      else {
        r = r * (.25 + .75 * k); py = -.10 * (1 - k); an += (1 - k0) * .7; ry = (1 - ease(k0)) * Math.PI;
        if (rf > .01) { const w = Math.max(0, Math.sin(T * 9 - i * .8)); r += .020 * w * rf; ry += -.55 * w * rf; }
        if (hot && on) { py += .004 * Math.sin(T * 16 + i); }
        if (playing) { const q = ease(pk * 1.5); if (x.on) { py += .06 * q; z += .02 * q; sc *= 1 + .18 * Math.sin(Math.min(1, pk * 1.4) * Math.PI) ; r += .05 * q; if (pk > .6) { sc *= 1 - (pk - .6) / .4; z -= .3 * (pk - .6); } } else { py -= .24 * q; an += (an < 0 ? -1 : 1) * q * .9; } }
        m.position.set(Math.sin(-an) * r, Math.cos(an) * r + py, z); m.rotation.set(-.06, ry, an, 'ZYX'); m.scale.setScalar(Math.max(.0001, sc)); }
      const G = cardGeo(x.c.id); if (m.f.geometry !== G) m.f.geometry = G; const lit = x.up > .25 && k0 > .8; m.r.visible = lit || !!w.edge; m.r.material = !lit ? steel() : hot || (s.read.i >= this.good && Math.sin(T * 10) > .3) ? cardMats().hot : cardMats().glow; }
    const [x, y, z, k] = V0.at; V0.rotation.set(-.12 * Math.sin(Math.min(1, pk) * Math.PI), 0, .05 * Math.sin(T * 1.3) * .4 - .06 * this.dashK); V0.position.set(x, y + (w.tray ? 0 : N > 5 ? -.094 : -.076) * k, z);
  }
  /** Three Card Monte: the cards stand in a row on the little board. New ones slide in under each other */
  poseTray(m, x, i, n, on, playing, pk, hot, T) {
    const k0 = clamp(x.k, 0, 1), e = ease(k0), w = n > 3 ? .062 : .082, to = (i - (n - 1) / 2) * w, from = (n - 1 - i - (n - 1) / 2) * w + (i === (n - 1) / 2 ? .05 : 0); let px = from + (to - from) * e, h = Math.sin(e * Math.PI), py = .060 + x.up * .016 + .028 * h, z = .030 * h * (i & 1 ? 1 : -1) + i * .001, sc = n > 3 ? .060 : .078, ry = (1 - ease(k0 * 2 - 1)) * Math.PI, rz = (to - from) * 3 * h, rx = -.34;
    if (hot && on) py += .004 * Math.sin(T * 16 + i); if (playing) { const q = ease(pk * 1.5); if (x.on) { py += .07 * q; z += .02 * q; rx += .3 * q; sc *= 1 + .2 * Math.sin(Math.min(1, pk * 1.4) * Math.PI); if (pk > .6) sc *= 1 - (pk - .6) / .4; } else { py -= .2 * q; rz += q * (i ? -1 : 1); } }
    m.position.set(px, py, z); m.rotation.set(rx, ry, rz, 'XYZ'); m.scale.setScalar(Math.max(.0001, sc));
  }
  hud(h) {
    const L = this.all(), g = this.g, d = this.d, up = L.filter(s => s.hand.length); let s = this.st; for (const q of L) if (q.read.i > s.read.i) s = q; // with two hands: the better one is named, the draws are shared out
    d.name = up.length ? s.near || s.read.name : ''; d.i = s.read.i; const live = L.filter(q => !(q.dealT > 0)); d.max = live.length ? Math.max(...live.map(q => q.max)) : 0; d.left = live.length ? Math.ceil(live.reduce((n, q) => n + q.draws, 0) / live.length) : 0;
    d.hot = live.length > 0 && live.every(q => q.draws <= 0 || q.read.i >= this.good) && live.some(q => q.draws <= 0); d.ask = s.hand.length > 0 && !(s.dealT > 0) && s.read.i > 0 && (s.read.i < this.good || !!g.gun.cfg.two && !live.every(q => q.read.i >= this.good)); d.touch = g.input.st.device === 'touch'; h.hero = d;
  }
}
const HOME = [[0, 0, .004, 1]]; let steelM = null; const steel = () => steelM ||= new THREE.MeshBasicMaterial({ color: '#cfd6d2', fog: false });
const c2 = V(), TRAIL = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.2, 0, 0, .2, 0, 0, 0, 0, 1, 0, -.07, 0, 0, .07, 0, 0, 0, 1], 3)); return g; })();

const I = { K: '#211510', C: '#f3e3bf', R: '#c4412f', M: '#e2ad45', T: '#3d948c', P: '#e08a8c' }, art = b => `<g stroke="${I.K}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${b}</g>`, cd = (x, y, r, s, f = I.K, w = 34, bg = '#fffaf0') => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="${-w / 2}" y="${-w * .7}" width="${w}" height="${w * 1.4}" rx="5" fill="${bg}"/><text y="${w * .28}" text-anchor="middle" font-size="${w * .8}" font-family="Spicy Rice" fill="${f}" stroke="none">${s}</text></g>`;
export default {
  id: 'sharp', name: 'The Sharp', game: 'Poker', tagline: 'Play the hand you are dealt', desc: 'Throw loose cards and draw new ones. A finished poker hand plays itself. Tap to play sooner.', color: '#0fa3a0', price: 1500, start: 'flick', weapons, deck,
  skip: ['eightball', 'clock', 'marked', 'lastcall', 'haunted'], // these hang on reels or on the last round in a gun
  charmText: { refill: ['Bottomless glass', 'Every kill gives you two draws back'], overtime: ['Overtime', 'Heat 10 makes every draw free and hits 50% harder for 11 seconds'] },
  models: { flick: model('flick'), riffle: model('riffle'), stud: model('stud'), ...gearModels(poseAt) },
  art: { flick: fanArt(5, ['#fff6e0']), riffle: fanArt(5, ['#fff6e0', '#f3b63a']), stud: fanArt(7, ['#fff6e0', '#8fd0c8']), ...gearArt },
  charms: {
    bluff:     { tier: 1, name: 'Straight face',  desc: 'Playing a high card counts as a pair' },
    redink:    { tier: 1, name: 'Red ink',        desc: 'Hearts heal twice as much and diamonds pay double' },
    blackink:  { tier: 1, name: 'Black ink',      desc: 'Spades and clubs hit 40% harder' },
    kicker:    { tier: 2, name: 'Kicker',         desc: 'Cards left out of a played hand hunt down enemies' },
    fourflush: { tier: 2, name: 'Four flusher',   desc: 'Straights and flushes need only four cards' },
    joker:     { tier: 2, name: 'Joker in the pack', desc: 'Adds a wild joker to every deck. Thrown, it does what all four suits do' },
    allin:     { tier: 3, name: 'All in',         desc: 'Hands played after your last draw hit 60% harder' },
    twice:     { tier: 3, name: 'Run it twice',   desc: '30% of the hands you play go off a second time' },
  },
  charmArt: {
    bluff: art(`<circle cx="50" cy="52" r="34" fill="${I.C}"/><path d="M22 44h56v12q-12 8-22-2h-12q-10 10-22 2z" fill="${I.K}"/><path d="M38 74h24" fill="none" stroke-width="6"/>`), redink: art(cd(34, 48, -14, '♥', I.R, 40) + cd(66, 52, 14, '♦', I.R, 40)), blackink: art(cd(34, 48, -14, '♠', I.K, 40) + cd(66, 52, 14, '♣', I.K, 40)),
    kicker: art(`<path d="M8 30h26M4 48h22M8 66h26" fill="none" stroke="${I.M}" stroke-width="6"/>` + cd(66, 48, 18, '9', I.R, 44)), fourflush: art([0, 1, 2, 3].map(i => cd(24 + i * 17, 52 + Math.abs(i - 1.5) * 4, -18 + i * 12, '♥', I.R, 30)).join('')),
    joker: art(cd(50, 50, 6, '', I.K, 56, I.P) + `<path d="M30 46q-8-20 6-24 2 14 14 16 4-12 0-20 14 2 12 20 10-2 14-12 10 10-4 24z" fill="${I.T}"/><circle cx="51" cy="58" r="13" fill="${I.C}"/><path d="M44 62q7 6 14 0" fill="none"/>`),
    allin: art(`<ellipse cx="50" cy="80" rx="34" ry="10" fill="${I.R}"/>` + [0, 1, 2, 3].map(i => `<ellipse cx="${50 + (i & 1) * 4}" cy="${70 - i * 12}" rx="${30 - i * 3}" ry="9" fill="${i & 1 ? I.R : I.M}"/>`).join('') + `<path d="M50 6v14M34 10l5 11M66 10l-5 11" fill="none" stroke="${I.T}" stroke-width="5"/>`),
    twice: art(`<path d="M20 40a32 32 0 0156-8M80 62a32 32 0 01-56 8" fill="none" stroke="${I.T}" stroke-width="7"/><path d="M80 16l-2 20-18-6zM20 86l2-20 18 6z" fill="${I.T}"/>` + cd(50, 51, 0, 'A', I.R, 30)),
  },
  perks: {
    cuff:   { name: 'Deep cuffs',    desc: 'One more draw in every hand',       max: 2, base: 900 },
    quick:  { name: 'Quick deal',    desc: 'New hands are dealt 12% faster',    max: 4, base: 350 },
    razor:  { name: 'Razor edges',   desc: 'Thrown cards hit 6% harder',        max: 5, base: 450 },
    blinds: { name: 'Big blinds',    desc: 'Played hands hit 8% harder',        max: 5, base: 450 },
    stack:  { name: 'Stacked deck',  desc: 'Open every wave holding a pair',    max: 1, base: 1500 },
  },
  unlocks: [
    { rank: 2, kind: 'charm', id: 'kicker', text: 'Kicker joins the card tables' }, { rank: 3, kind: 'weapon', id: 'riffle', text: 'Riffle, three cards at a time' }, { rank: 4, kind: 'perk', id: 'cuff', text: 'Deep cuffs upgrade' }, { rank: 5, kind: 'charm', id: 'fourflush', text: 'Four flusher joins the card tables' }, { rank: 5, kind: 'weapon', id: 'pin', text: 'Calling Card, a card crossbow' },
    { rank: 6, kind: 'weapon', id: 'stud', text: 'Seven Stud, the boomerang deck' }, { rank: 7, kind: 'charm', id: 'joker', text: 'Joker in the pack joins the card tables' }, { rank: 8, kind: 'perk', id: 'stack', text: 'Stacked deck upgrade' }, { rank: 8, kind: 'weapon', id: 'ring', text: 'Full Circle, a card magnet' }, { rank: 9, kind: 'charm', id: 'allin', text: 'All in joins the card tables' }, { rank: 10, kind: 'weapon', id: 'duo', text: 'Double Dealer, two hands at once' }, { rank: 11, kind: 'charm', id: 'twice', text: 'Run it twice joins the card tables' }, { rank: 12, kind: 'start', id: 'redink', text: 'Start every run with Red ink' },
  ],
  hud: {
    html: '<div class="sh-w"><b></b><span></span><i></i></div>',
    css: `.h-hero{position:absolute;inset:0;pointer-events:none}.sh-w{position:absolute;translate:-50% -100%;display:flex;flex-direction:column;align-items:center;gap:4px;white-space:nowrap}.sh-w b{font:400 20px/1 var(--disp);color:var(--cream);-webkit-text-stroke:4px var(--ink);paint-order:stroke fill}.sh-w[data-l="1"] b{color:#8ff0bd}.sh-w[data-l="2"] b{color:var(--mus);font-size:23px}.sh-w[data-l="3"] b{color:#ff9dbb;font-size:25px}.sh-w span{display:flex;gap:3px}.sh-w u{width:7px;height:10px;border-radius:2px;background:var(--cream);border:1.5px solid var(--ink)}.sh-w u.x{background:rgba(33,21,16,.55)}.sh-w i{font:800 13px/1 var(--body,inherit);font-style:normal;color:var(--ink);background:#7fe6b0;border-radius:9px;padding:4px 9px 5px;box-shadow:0 0 0 2.5px var(--ink);visibility:hidden;position:absolute;top:calc(100% + var(--rh,80px) + 11px)}.sh-w.ask i{visibility:visible}.sh-w.hot i{background:var(--mus)}`,
    update(el, d, set) {
      const w = el.firstElementChild?.tagName === 'STYLE' ? el.children[1] : el.firstElementChild; if (!w) return; const r = (el._r ||= el.closest('.ui')?.querySelector('.t-reload'))?.style;
      if (r?.width) { const x = parseFloat(r.left) + parseFloat(r.width) / 2, y = parseFloat(r.top); if (set('shx', x | 0) | set('shy', y | 0)) { w.style.left = x + 'px'; const t = Math.max(y + 22, innerHeight / 2 + 92); w.style.top = t + 'px'; w.style.setProperty('--rh', y + parseFloat(r.height) - t - 40 + 'px'); } }
      const l = d.i >= 6 ? 3 : d.i >= 3 ? 2 : d.i >= 1 ? 1 : 0; if (set('shl', l)) w.dataset.l = l; if (set('shn', d.name)) { w.children[0].textContent = d.name; if (d.i > 0) w.children[0].animate?.([{ transform: 'scale(1.35)' }, { transform: 'none' }], 200); }
      const p = d.max * 50 + d.left; if (set('shp', p)) w.children[1].innerHTML = Array.from({ length: d.max }, (_, i) => `<u class="${i < d.left ? '' : 'x'}"></u>`).join('');
      if (set('sha', d.ask)) w.classList.toggle('ask', d.ask); if (set('shh', !!d.hot)) w.classList.toggle('hot', !!d.hot); if (set('sht', d.touch)) w.children[2].textContent = d.touch ? 'Tap to play' : 'R to play';
    },
  },
  make: (g, def) => new Sharp(g, def),
};
