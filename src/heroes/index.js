// Registry. Each hero file adds its own weapons, models, shop drawings and charms to the shared tables.
import { WEAPONS } from '../config.js';
import { CHARMS } from '../charms.js';
import { Hero } from './base.js';
import lucky from './lucky.js';
import sharp from './sharp.js';
import roller from './roller.js';
import bingo from './bingo.js';
export const HEROES = { lucky, sharp, roller, bingo };
export const HERO_IDS = Object.keys(HEROES);
for (const id in WEAPONS) WEAPONS[id].hero = 'lucky';
for (const h of HERO_IDS) { const d = HEROES[h]; if (h !== 'lucky') for (const id in d.weapons) WEAPONS[id] = { ...d.weapons[id], hero: h }; for (const id in d.charms) CHARMS[id] = { ...d.charms[id], hero: h }; }
for (const id of ['eightball', 'clock', 'marked', 'lastcall', 'haunted']) CHARMS[id].hero = 'lucky'; // these need reels
export const weaponsOf = h => Object.keys(WEAPONS).filter(id => WEAPONS[id].hero === h);
export const makeHero = (g, id) => { const d = HEROES[id] || lucky; return d.make ? d.make(g, d) : new Hero(g, d); };
/** fills in the per-hero part of a save. heroes.<id> = { owned, weapon, xp, perks } */
export function heroSave(s, o) {
  s.heroes = {}; for (const id of HERO_IDS) { const h = o?.heroes?.[id] || {}, d = HEROES[id], r = s.heroes[id] = { owned: id === 'lucky' || !!h.owned, weapon: d.start, xp: Math.max(0, +h.xp || 0), best: Math.max(0, +h.best || 0), beaten: Number.isInteger(h.beaten) ? Math.max(-1, Math.min(8, h.beaten)) : -1, stake: 0, perks: {} }; r.stake = Math.max(0, Math.min(8, r.beaten + 1, h.stake | 0)); for (const p in d.perks) r.perks[p] = Math.min(d.perks[p].max, Math.max(0, +h.perks?.[p] || 0)); s.weapons[d.start] = true; const w = id === 'lucky' && !h.weapon ? o?.weapon : h.weapon; if (WEAPONS[w] && s.weapons[w] && (WEAPONS[w].hero === id || w === d.start)) r.weapon = w; }
  s.hero = s.heroes[o?.hero]?.owned ? o.hero : 'lucky'; return s;
}
