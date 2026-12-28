// Card-table rules. Pure functions, no DOM.
import { evalHand, makeCard, HANDS } from './cards.js';
export function newDeck(skip = [], rnd = Math.random) {
  const d = [], held = new Set(skip.map(c => c.id)); for (const s of 'SHCD') for (let r = 2; r <= 14; r++) if (!held.has(s + r)) d.push(makeCard(r, s));
  for (let i = d.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0;[d[i], d[j]] = [d[j], d[i]]; } return d;
}
// ---- blackjack
export function bjValue(cards) { let t = 0, a = 0; for (const c of cards) { t += c.rank === 14 ? 11 : Math.min(10, c.rank); if (c.rank === 14) a++; } while (t > 21 && a) { t -= 10; a--; } return { total: t, soft: a > 0 }; }
export const isNatural = c => c.length === 2 && bjValue(c).total === 21;
export const dealerDraws = c => bjValue(c).total < 17;
export function bjResult(me, house) {
  const a = bjValue(me).total, b = bjValue(house).total; if (a > 21) return { r: 0, why: `${a} is too many` };
  if (isNatural(me)) return isNatural(house) ? { r: 1, why: 'Two blackjacks. Nobody wins' } : { r: 3, why: 'Blackjack' };
  if (isNatural(house)) return { r: 0, why: 'The house has blackjack' };
  if (b > 21) return { r: a === 21 ? 3 : 2, why: `The house went bust on ${b}` };
  if (a === b) return { r: 1, why: `${a} each. A push` }; if (a < b) return { r: 0, why: `${b} beats ${a}` };
  return { r: a === 21 ? 3 : 2, why: `${a} beats ${b}` };
}
// ---- five-card draw
export const handRank = id => HANDS.findIndex(h => h.id === id);
export function cmpHands(a, b) {
  const A = evalHand(a), B = evalHand(b), d = handRank(A.id) - handRank(B.id); if (d) return Math.sign(d);
  const key = cs => { const n = {}; for (const c of cs) n[c.rank] = (n[c.rank] || 0) + 1; const v = Object.keys(n).map(Number).sort((x, y) => n[y] - n[x] || y - x); return (A.id === 'straight' || A.id === 'sflush') && v.includes(14) && v.includes(2) ? [5, 4, 3, 2, 1] : v; };
  const x = key(a), y = key(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return Math.sign(x[i] - y[i]); return 0;
}
export function pokerResult(me, house) {
  const c = cmpHands(me, house), A = evalHand(me), B = evalHand(house); if (!c) return { r: 1, why: 'Dead even. A push' };
  if (c < 0) return { r: 0, why: A.id === B.id ? `Their ${B.name.toLowerCase()} is higher` : `${B.name} beats ${A.name.toLowerCase()}` };
  return { r: handRank(A.id) >= 3 ? 3 : 2, why: A.id === B.id ? `Your ${A.name.toLowerCase()} is higher` : `${A.name} beats ${B.name.toLowerCase()}` };
}
// ---- higher or lower. Equal ranks count as a correct call.
export const hiloOk = (from, to, up) => to.rank === from.rank || (to.rank > from.rank) === up;
