// How hard the run is, in one place. w is the round, 1 to 25. Checked with test/full-run.cjs.
// Guests only ever follow the round, never what you carry: an item you find always makes you stronger against them.

/** how much a round brings, in guest cost (ENEMIES[..].cost). On top of the guests themselves the boss rounds only get a few helpers */
export const budget = w => 8 + w * 3.5 + Math.max(0, w - 4) * 1 + Math.max(0, w - 10) * 1.4 + (w > 3 ? 4 : 0);
export const helpers = w => w === 5 ? 3 : w === 10 ? 6 : 9;
/** guests on the floor at once */
export const crowd = w => Math.min(18, 5 + Math.floor(w * .9) + (w > 3 ? 1 : 0));
/** seconds between two guests coming in */
export const gap = w => Math.max(.3, 1.1 - w * .05);
/** health of a guest, as a share of the number in config.js. Grows by about the same factor every round, as a full bag of items does */
const HP = [[1, 1], [3, 1.5], [5, 3], [8, 12], [12, 55], [17, 230], [22, 700], [25, 1100]];
export const tough = w => { let i = 1; while (i < HP.length - 1 && w > HP[i][0]) i++; const [a, x] = HP[i - 1], [b, y] = HP[i]; return x * (y / x) ** ((w - a) / (b - a)); };
/** what a hit takes off you */
export const sting = (w, boss) => w < 3 ? .7 : 1 + (w - 3) * (boss ? .016 : .09);
/** how quickly guests get ready for the next swing or shot */
export const temper = w => 1 + Math.min(.7, Math.max(0, w - 5) * .045);
/** many damage bonuses at once count a little less each: the first ones are worth all they say, and every next one still helps */
export const soft = k => k <= 2.5 ? k : 2.5 * (k / 2.5) ** .42;
