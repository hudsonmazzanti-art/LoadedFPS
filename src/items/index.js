// Every item and combo. Old charms and new items share one table (CHARMS), so tables, badges and saves know them all.
import packs from 'packs:all';
import { CHARMS } from '../charms.js';
import { HEROES } from '../heroes/index.js';
import { GEO, PARTS } from '../charm-kit.js';
import { charmOpen } from '../progress.js';
import { SHAPES, OWN } from './stage.js';

export const NEW = [], COMBOS = {};
for (const p of packs) {
  for (const id in p.items || {}) { if (CHARMS[id]) throw new Error('two items called ' + id); CHARMS[id] = { ...p.items[id], pack: p.name }; NEW.push(id); }
  for (const k in p.props || {}) GEO[k] = () => p.props[k](PARTS);
  for (const k in p.shapes || {}) { SHAPES[k] = () => p.shapes[k](PARTS); OWN.add(k); }
  for (const id in p.items || {}) CHARMS[id].prop = GEO[id] ? id : CHARMS[id].pal?.prop; // what turns on the pedestal
}
for (const p of packs) for (const id in p.combos || {}) { if (COMBOS[id]) throw new Error('two combos called ' + id); COMBOS[id] = { ...p.combos[id], id, need: p.combos[id].need.map(q => q.split('|')) }; }
// forms: hold n of a family and you turn into something. They live among the combos, with the family in every slot
for (const p of packs) for (const id in p.forms || {}) { if (COMBOS[id]) throw new Error('two combos called ' + id); const f = p.forms[id], n = f.n || 3; COMBOS[id] = { ...f, id, n, form: true, need: Array(n).fill(f.of) }; }
for (const id in COMBOS) for (const q of COMBOS[id].need) for (const i of q) if (!CHARMS[i]) throw new Error(`combo ${id} needs unknown item ${i}`);
export const ALL = Object.keys(CHARMS);

/** can this hero ever hold it (locked or not) */
export const fits = (h, id) => { const c = CHARMS[id]; return !!c && (!c.hero || c.hero === h) && !c.skip?.includes(h) && !HEROES[h].skip?.includes(id); };
export const open = (s, h, id) => fits(h, id) && charmOpen(s, h, id);
export const comboFits = (h, id) => { const c = COMBOS[id]; return c.form ? c.of.filter(i => fits(h, i)).length >= c.n : c.need.every(q => q.some(i => fits(h, i))); };
const met = (c, set, plus) => c.form ? c.of.reduce((n, i) => n + (set.has(i) || i === plus), 0) >= c.n : c.need.every(q => q.some(i => set.has(i) || i === plus));
/** the items that make it up, one for each slot. ok(id) says which count; undefined where none does */
export const parts = (c, ok) => { if (c.form) { const L = c.of.filter(ok); return c.need.map((_, i) => L[i]); } return c.need.map(q => q.find(ok)); };
export const combosOf = set => Object.keys(COMBOS).filter(id => met(COMBOS[id], set));
/** combos that this item would finish */
export const finishes = (set, id) => set.has(id) ? [] : Object.keys(COMBOS).filter(k => !met(COMBOS[k], set) && met(COMBOS[k], set, id));

/** n different items to choose from. tiers: weight of [bronze, silver, gold] */
export function rollItems(s, h, owned, n, tiers, rnd = Math.random) {
  const pool = ALL.filter(id => !owned.has(id) && open(s, h, id)), out = [];
  while (out.length < n && pool.length) {
    const w = pool.map(id => { const c = CHARMS[id]; return (tiers[c.tier - 1] || .02) * (c.hero ? 1.5 : 1) * (finishes(owned, id).length ? 2.6 : 1) / (1 + pool.filter(x => CHARMS[x].tier === c.tier).length * .04); });
    let t = rnd() * w.reduce((a, b) => a + b, 0), i = 0; while (i < w.length - 1 && (t -= w[i]) > 0) i++; out.push(pool.splice(i, 1)[0]);
  } return out;
}
