// How hard the run is, in one place. w is the round, 1 to 25. Checked with test/full-run.cjs.
// Guests only ever follow the round, never what you carry: an item you find always makes you stronger against them.

/** how much a round brings, in guest cost (ENEMIES[..].cost). On top of the guests themselves the boss rounds only get a few helpers */
export const budget = w => 8 + w * 3.5 + Math.max(0, w - 4) * 1 + Math.max(0, w - 10) * 1.4 + (w > 3 ? 4 : 0);
export const helpers = w => w === 5 ? 3 : w === 10 ? 6 : 9;
/** guests on the floor at once */
export const crowd = w => Math.min(18, 5 + Math.floor(w * .9) + (w > 3 ? 1 : 0));
/** seconds between two guests coming in */
export const gap = w => Math.max(.3, 1.1 - w * .05);
/** health of a guest, as a share of the number in config.js */
export const tough = w => { const x = w - 1; return (1 + .13 * x + .014 * x * x) * (1 + .05 * x) * (1 + Math.min(1.2, Math.max(0, w - 5) * .12)); };
/** what a hit takes off you */
export const sting = (w, boss) => w < 3 ? .7 : 1 + (w - 3) * (boss ? .016 : .035);
/** many damage bonuses at once count a little less each: the first ones are worth all they say, and every next one still helps */
export const soft = k => k <= 3 ? k : 3 * (k / 3) ** .55;
