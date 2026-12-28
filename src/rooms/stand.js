// What the two traders have for you when they call between rounds. Slow Sal, a snail with a shop on his back, sells three things for chips. Uncle Finley, a shark in a good suit,
// gives you something strong now and wants something else for it. The screen is src/ui/pick.js, this only knows goods, prices and debts.
import { bossAt, LAST_WAVE } from '../config.js';
import { CHARMS } from '../charms.js';
import { rollItems } from '../items/index.js';
import * as A from '../items/art.js';
import { price, tiersAt } from './plan.js';
const pick = a => a[Math.random() * a.length | 0];
// what Sal sells besides items. k: how dear, 1 is a bronze item. ok: is it any use now. go: what it does
export const SERVICES = {
  soup: { tier: 1, name: 'Hot soup', desc: 'Fills your health right up', k: .35, ok: g => g.player.hp < g.stat.maxHp * .8, go: g => { g.heal(999); g.sfx('drink'); }, art: () => A.g(A.p('M12 48h76c0 24-16 38-38 38S12 72 12 48z', A.R) + `<ellipse cx="50" cy="48" rx="38" ry="10" fill="${A.M}"/>` + A.l('M36 32c-6-8 6-12 0-20M52 32c-6-8 6-12 0-20M68 32c-6-8 6-12 0-20', A.K, 5)) },
  vest: { tier: 1, name: 'Padded vest', desc: '15 more health for the rest of the run', k: .7, ok: () => true, go: (g, R) => { R.tax -= 15; g.recalc(); g.heal(15); }, art: () => A.g(A.p('M28 14l14 10h16l14-10 14 18-10 12v42H24V44L14 32z', A.T) + A.p('M50 26v60') + A.heart(50, 58, 1.1, A.R)) },
  fuse: { tier: 2, name: 'Short fuse', desc: 'Double damage for the first 25 seconds of the next round', k: .45, ok: () => true, go: (g, R) => { R.fuse = true; }, art: () => A.g(A.boom(50, 54, 1.35, A.O) + A.o(50, 56, 20, A.K) + A.l('M62 40c8-14 18-6 22-20', A.K, 5) + A.star(85, 18, 1, A.M)) },
};
export const CURSES = {
  hurry: { name: 'guests run faster', say: 'Guests run 20% faster for 3 rounds' }, thin: { name: 'chips pay half', say: 'Chips pay half for 3 rounds' }, dry: { name: 'no drinks', say: 'Nobody drops drinks for 3 rounds' },
};
const SAL = ['Take your time. I always do', 'I carried all this up the stairs. Slowly', 'Three good things, one good snail', 'No refunds. I would never catch you'], SOLD = ['Good eye', 'That was the good one', 'Pleasure, slowly done'], FINLEY = ['Something strong now. I ask for so little', 'Family price. You are family, yes?', 'Read the small print. Or do not'];

export class Stand {
  constructor(R) { this.R = R; this.g = R.g; }
  goods() {
    const g = this.g, w = g.wave, n = this.R.tally.bought, L = rollItems(g.save, g.hero.def.id, g.kit.set, 2, tiersAt(w)).map(id => ({ id, base: CHARMS[id].tier })), S = Object.keys(SERVICES).filter(k => SERVICES[k].ok(g)), k = S.includes('soup') && g.player.hp < g.stat.maxHp * .5 ? 'soup' : pick(S), v = SERVICES[k];
    L.push({ svc: k, it: v, svg: `<svg viewBox="0 0 100 100" aria-hidden="true">${v.art()}</svg>`, k: v.k, base: 1 }); for (const q of L) q.price = price(w, q.base, n, q.k); return L;
  }
  deals() {
    const g = this.g, w = g.wave, ids = rollItems(g.save, g.hero.def.id, g.kit.set, 2, w < 6 ? [0, 3, 2] : [0, 1, 4]), hp = g.stat.maxHp > 85 ? 20 : 15, kinds = [{ kind: 'health', say: `Costs ${hp} health for good`, hp }]; let due = w + 2; while (bossAt(due)) due++; if (!this.R.debt && !this.R.due && due < LAST_WAVE) kinds.push({ kind: 'debt', say: `A tough collector comes in round ${due}`, due }); if (!this.R.curse) { const c = pick(Object.keys(CURSES)); kinds.push({ kind: 'curse', say: CURSES[c].say, c }); }
    kinds.sort(() => Math.random() - .5); return ids.slice(0, kinds.length).map((id, i) => ({ id, deal: kinds[i] }));
  }
  /** everything the screen needs for a visit, or null when he has nothing for you */
  visit(kind) {
    const g = this.g, shop = kind === 'shop', goods = this.now = shop ? this.goods() : this.deals(); if (!goods.length || (!shop && !goods.some(q => q.id))) return null;
    return { host: shop ? 'sal' : 'finley', title: shop ? 'Slow Sal' : 'Uncle Finley', say: pick(shop ? SAL : FINLEY), goods: goods.map(o => ({ ...o })), pot: Math.round(g.pot), own: g.kit.owned.slice(), buy: i => this.buy(i) };
  }
  buy(i) {
    const g = this.g, R = this.R, L = this.now, q = L[i], d = q?.deal; if (!q || q.gone || (!d && g.pot < q.price)) return null; q.gone = true;
    if (d) { R.tally.deals++; if (d.kind === 'health') { R.tax += d.hp; g.recalc(); g.player.hp = Math.min(g.player.hp, g.stat.maxHp); } if (d.kind === 'debt') R.debt = d.due; if (d.kind === 'curse') R.curse = { id: d.c, name: CURSES[d.c].name, left: 3 }; }
    else { g.pot -= q.price; R.tally.bought++; R.tally.spent += q.price; for (const o of L) if (!o.gone) o.price = price(g.wave, o.base, R.tally.bought, o.k); }
    if (q.svc) SERVICES[q.svc].go(g, R); else g.kit.add(q.id); return { goods: L.map(o => ({ ...o })), pot: Math.round(g.pot), own: g.kit.owned.slice(), say: d ? 'A pleasure doing business' : pick(SOLD), end: !!d };
  }
}
