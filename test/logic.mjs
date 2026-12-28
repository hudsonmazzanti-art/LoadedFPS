import assert from 'node:assert';
import { evalHand, makeCard as c, dealChoices } from '../src/cards.js';
import { Space } from '../src/physics.js';
import { STRIP, RARITY } from '../src/config.js';
const h = (...a) => evalHand(a.map(([r, s]) => c(r, s))).id;
assert.equal(h([10,'S'],[11,'S'],[12,'S'],[13,'S'],[14,'S']), 'royal');
assert.equal(h([2,'S'],[3,'S'],[4,'S'],[5,'S'],[14,'S']), 'sflush');
assert.equal(h([2,'S'],[3,'H'],[4,'S'],[5,'S'],[14,'S']), 'straight');
assert.equal(h([12,'S'],[13,'H'],[14,'S'],[2,'S'],[3,'S']), 'high');
assert.equal(h([2,'S'],[2,'H'],[2,'C'],[5,'S'],[5,'D']), 'full');
assert.equal(h([2,'S'],[2,'H'],[2,'C'],[2,'D']), 'quads');
assert.equal(h([2,'S'],[2,'H'],[5,'C'],[5,'D']), 'twopair');
assert.equal(h([2,'S'],[9,'S'],[5,'S'],[7,'S'],[14,'S']), 'flush');
assert.equal(h([2,'S']), 'high'); assert.equal(evalHand([]).mult, 1);
for (let i = 0; i < 500; i++) { const d = dealChoices([c(2,'S'), c(3,'S')]); assert.equal(new Set(d.map(x => x.id)).size, 3); assert(!d.some(x => x.id === 'S2')); }
assert.equal(STRIP.length, 12); assert(Math.abs(Object.values(RARITY).reduce((a, r) => a + r.odds, 0) - 1) < 1e-9);
const S = new Space({ bounds: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 }, colliders: [{ minX: -2, maxX: 2, minY: 0, maxY: 3, minZ: -2, maxZ: 2 }, { minX: 5, maxX: 6, minY: 0, maxY: .3, minZ: -1, maxZ: 1 }, { minX: 6, maxX: 7, minY: 0, maxY: .6, minZ: -1, maxZ: 1 }] });
let b = { pos: { x: -6, y: 0, z: 0 }, vel: { x: 6, y: 0, z: 0 }, grounded: true };
for (let i = 0; i < 120; i++) { b.vel.x = 6; S.move(b, .4, 1.7, 20, 1 / 60); } assert(b.pos.x < -2.39 && b.pos.x > -2.5, 'wall ' + b.pos.x);
b = { pos: { x: 3.5, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, grounded: true }; for (let i = 0; i < 40; i++) { b.vel.x = 4.5; S.move(b, .4, 1.7, 20, 1 / 60); } assert(Math.abs(b.pos.y - .6) < .01, 'stairs ' + b.pos.y + ' ' + b.pos.x);
for (let i = 0; i < 60; i++) { b.vel.x = 4; S.move(b, .4, 1.7, 20, 1 / 60); } assert(b.pos.y === 0);
let r = S.ray(-8, 1, 0, 1, 0, 0, 50); assert(r.solid && Math.abs(r.t - 6) < 1e-6 && r.nx === -1); assert(!S.los(-8, 1, 0, 8, 1, 0)); assert(S.los(-8, 1, 5, 8, 1, 5));
S.flood(6, 6, 0); // agent opposite the block must reach the player
b = { pos: { x: -6, y: 0, z: -.1 }, vel: { x: 0, y: 0, z: 0 }, grounded: true }; let k = 0; for (; k < 900; k++) { const d = S.dir(b.pos.x, b.pos.z); b.vel.x = d.x * 4; b.vel.z = d.z * 4; S.move(b, .5, 1.7, 20, 1 / 60); if (Math.hypot(b.pos.x - 6, b.pos.z - 6) < 1) break; } assert(k < 420, 'nav ' + k);
// card tables and charms
{ const { bjValue, bjResult, cmpHands, pokerResult, hiloOk, newDeck, dealerDraws } = await import('../src/tables.js'), { CHARMS, CHARM_IDS, rollCharms, prizeFor } = await import('../src/charms.js'), { planVisits, price, stakes } = await import('../src/rooms/plan.js');
  const H = (...a) => a.map(([r, s]) => c(r, s)), v = (...r) => bjValue(r.map(x => c(x, 'S'))).total;
  assert.equal(v(14, 13), 21); assert.equal(v(14, 14, 9), 21); assert.equal(v(14, 14, 10, 9), 21); assert.equal(v(10, 9, 5), 24); assert(dealerDraws(H([10,'S'],[6,'S']))); assert(!dealerDraws(H([10,'S'],[7,'S'])));
  const bj = (a, b) => bjResult(a.map(x => c(x, 'S')), b.map(x => c(x, 'H'))).r; assert.equal(bj([14, 13], [10, 9]), 3); assert.equal(bj([14, 13], [14, 12]), 1); assert.equal(bj([10, 6, 5], [14, 12]), 0); assert.equal(bj([10, 9], [10, 6, 9]), 2); assert.equal(bj([10, 9], [10, 9]), 1); assert.equal(bj([10, 8], [10, 9]), 0); assert.equal(bj([10, 8, 9], [10, 6, 9]), 0); assert.equal(bj([10, 6, 5], [10, 9]), 3);
  const wheel = H([14,'S'],[2,'H'],[3,'C'],[4,'D'],[5,'S']), six = H([6,'S'],[2,'H'],[3,'C'],[4,'D'],[5,'S']), k2 = H([13,'S'],[13,'H'],[3,'C'],[4,'D'],[5,'S']), k9 = H([13,'C'],[13,'D'],[9,'C'],[4,'D'],[5,'S']), t2 = H([2,'S'],[2,'H'],[2,'C'],[4,'D'],[5,'S']);
  assert.equal(cmpHands(wheel, six), -1); assert.equal(cmpHands(k9, k2), 1); assert.equal(cmpHands(k2, k2), 0); assert.equal(pokerResult(t2, k9).r, 3); assert.equal(pokerResult(k9, k2).r, 2); assert.equal(pokerResult(k2, t2).r, 0);
  assert(hiloOk(c(5,'S'), c(5,'H'), true) && hiloOk(c(5,'S'), c(4,'H'), false) && !hiloOk(c(5,'S'), c(4,'H'), true)); assert.equal(newDeck(k2).length, 47); assert.equal(new Set(newDeck().map(x => x.id)).size, 52);
  assert.equal(CHARM_IDS.length, 41); for (let n = 0; n <= 41; n++) for (let r = 0; r < 4; r++) { const own = CHARM_IDS.slice().sort(() => Math.random() - .5).slice(0, n), z = prizeFor(r), got = rollCharms(own, z.tier, z.n); assert.equal(got.length, Math.min(z.n, 41 - n)); assert.equal(new Set(got).size, got.length); assert(!got.some(x => own.includes(x))); if (!n) assert(got.every(x => CHARMS[x].tier === z.tier)); }
  // one visit a round at most, five item picks, a shop every act, the high table after four bosses, and rounds with only the cards
  for (let i = 0; i < 300; i++) { const V = planVisits(), n = k => Object.values(V).filter(x => x === k).length; assert.deepEqual([5, 10, 15, 20].map(w => V[w]), Array(4).fill('boss')); assert(!V[25] && V[4] === 'shop' && n('pick') === 5 && n('shop') === 5 && n('boss') === 4 && n('side') + n('deal') === 3 && n('side') && n('deal')); for (let a = 0; a < 5; a++) assert((V[a * 5 + 2] === 'pick') !== (V[a * 5 + 3] === 'pick')); }
  for (let w = 1; w < 25; w++) for (const t of [1, 2, 3]) { assert(price(w + 1, t, 0) > price(w, t, 0) && price(w, t, 1) > price(w, t, 0) * 1.2); if (t < 3) assert(price(w, t + 1, 0) > price(w, t, 0) * 1.4); } assert(stakes(9).every((x, i, a) => !i || x > a[i - 1]));
  for (let i = 0; i < 300; i++) assert(dealChoices([], 3).some(x => x.face), 'a special card in every deal'); }
{ const { MAPS, BOSSES, bossAt, mapAt, ENEMIES } = await import('../src/config.js'); const B = [5, 10, 15, 20, 25].map(bossAt); assert.equal(new Set(B.map(b => b.type)).size, 5); assert.equal(new Set(B.map(b => b.map)).size, 5); for (let i = 1; i < 5; i++) assert(ENEMIES[B[i].type].hp > ENEMIES[B[i - 1].type].hp * 1.4); for (let w = 1; w <= 25; w++) assert.equal(!!MAPS[mapAt(w)].boss, w % 5 === 0);
  const T = await import('../src/tables.js'), pct = (f, L, n = 4000) => { let w = 0; for (let i = 0; i < n; i++) w += f(L) >= 2; return Math.round(w / n * 100); };
  const keep = h => T.houseKeeps(h), poker = L => { const d = T.newDeck(), m = d.splice(0, 5), h = d.splice(0, 5), sw = x => { const k = keep(x); return k.concat(d.splice(0, 5 - k.length)); }; let a = m, b = h; for (let i = 0; i < T.trades(L); i++) a = sw(a); for (let i = 0; i < T.houseTrades(L); i++) b = sw(b); return T.pokerResult(a, b, L).r; };
  const bj = L => { const d = T.newDeck(), m = d.splice(0, 2), h = d.splice(0, 2); while (T.bjValue(m).total < 16) m.push(d.pop()); if (T.bjValue(m).total <= 21) while (T.dealerDraws(h, L)) h.push(d.pop()); return T.bjResult(m, h, L).r; };
  const rows = [0, 2, 4, 6, 8].map(L => [L, pct(poker, L), pct(bj, L)]); console.log('win% by house edge  level poker blackjack', JSON.stringify(rows)); assert(rows[0][1] > rows[2][1] + 5 && rows[2][1] > rows[4][1] + 5 && rows[4][1] > 15); }
console.log('logic ok, nav frames', k);
// levels: every run gets its own five rooms
{ const { planRun, mapAt, MAPS } = await import('../src/config.js'); for (let i = 0; i < 400; i++) { const all = planRun(false), one = planRun(true), few = planRun(i & 1, id => !['showboat', 'backhouse', 'express', 'deepend', 'midway'].includes(id)), big = p => p.filter(id => MAPS.find(m => m.id === id).big).length; for (const p of [all, one]) { assert.equal(new Set(p).size, 5); assert(big(p) >= 3); assert.equal(MAPS[mapAt(6, p)].id, p[1]); } assert.equal(one[0], 'lounge'); assert.equal(few.length, 5); assert(few.includes('hotel') && !few.includes('showboat')); assert(MAPS[mapAt(5, all)].boss); } assert.deepEqual([1, 6, 11, 16].map(w => mapAt(w)), [0, 1, 2, 0]); console.log('plans ok'); }
