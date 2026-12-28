// What comes between two rounds besides the cards, and what things are worth. One table for the whole run, no drawing. Checked with test/offers.mjs and test/full-run.cjs.

/** round -> 'pick' (choose an item), 'shop' (Slow Sal), 'deal' (Uncle Finley), 'side' (a hand of cards for chips), 'boss' (the high table, then an item). Never two of them in one round, and always a few rounds with nothing but the cards */
export function planVisits(rnd = Math.random) {
  const V = {}, extra = ['deal', 'side', rnd() < .5 ? 'deal' : 'side'], acts = [1, 2, 3, 4].sort(() => rnd() - .5);
  for (let a = 0; a < 5; a++) { V[a * 5 + (a && rnd() < .5 ? 3 : 2)] = 'pick'; V[a * 5 + 4] = 'shop'; if (a < 4) V[a * 5 + 5] = 'boss'; } acts.slice(0, 3).forEach((a, i) => { V[a * 5 + 1] = extra[i]; }); return V;
}
/** how likely bronze, silver and gold are in an ordinary choice */
export const tiersAt = w => w < 5 ? [5, 4, .5] : w < 10 ? [2.4, 5, 1.6] : w < 16 ? [1, 5, 3] : [.4, 4, 5];
/** what a round is worth in chips: chests, prizes and prices are shares of it. Follows the chips a normal player really brings home from a round */
export const worth = w => 60 + 45 * w + 1.2 * w * w;
/** Sal's prices. They rise with the round, the rarity and with everything you bought before in this run */
export const price = (w, tier, bought, k = 1) => Math.round(worth(w) * [0, 1.3, 2.1, 3.3][tier] * k * (1 + .3 * bought) / 10) * 10;
/** what a hand at the side table pays: lost, even, won, won big */
export const stakes = w => [.1, .35, .9, 1.7].map(k => Math.round(worth(w) * k / 10) * 10);
