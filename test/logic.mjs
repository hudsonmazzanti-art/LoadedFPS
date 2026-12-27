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
console.log('logic ok, nav frames', k);
