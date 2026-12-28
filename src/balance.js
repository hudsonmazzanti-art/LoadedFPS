// How hard the run is, in one place. w is the round, 1 to 25. Checked with test/full-run.cjs.
// Guests only ever follow the round, never what you carry: an item you find always makes you stronger against them.

/** how much a round brings, in guest cost (ENEMIES[..].cost). On top of the guests themselves the boss rounds only get a few helpers */
export const budget = w => 8 + w * 3.5 + Math.max(0, w - 4) * 1 + Math.max(0, w - 10) * 1.4 + (w > 3 ? 4 : 0);
export const helpers = w => w === 5 ? 3 : w === 10 ? 6 : 9;
/** guests on the floor at once */
export const crowd = w => Math.min(18, 5 + Math.floor(w * .9) + (w > 3 ? 1 : 0));
/** seconds between two guests coming in */
export const gap = w => Math.max(.3, 1.1 - w * .05);
/** health of a guest, as a share of the number in config.js. Follows a bag of about 7 items at round 10, 11 at 15 and 16 at the end: a common guest takes about two seconds of steady fire all the way through */
const HP = [[1, 1.3], [3, 2], [5, 3.3], [8, 7.2], [12, 17], [17, 33], [22, 58], [25, 75]];
export const tough = w => { let i = 1; while (i < HP.length - 1 && w > HP[i][0]) i++; const [a, x] = HP[i - 1], [b, y] = HP[i]; return x * (y / x) ** ((w - a) / (b - a)); };
/** the same for a boss, as a share of config.js: with few items he would take too long */
export const boss = .82;
/** what a hit takes off you */
export const sting = (w, boss) => w < 3 ? .7 : 1 + (w - 3) * (boss ? .022 : .09) + (boss ? 0 : Math.max(0, w - 14) * .08);
/** how quickly guests get ready for the next swing or shot */
export const temper = w => 1 + Math.max(0, w - 5) * .035 + Math.max(0, w - 14) * .045;
/** many damage bonuses at once count a little less each: the first ones are worth all they say, and every next one still helps */
export const soft = k => k <= 2.5 ? k : 2.5 * (k / 2.5) ** .42;
/** how hard things made by an item hit (fireballs, blasts, sparks, helpers). Items are few, so each one has to be felt */
export const thing = 1.6;
/** chips: many bonuses at once (heat, gold, headshots, items) count a little less each, so a long good run gets rich but not so rich that every price is a joke */
export const tip = k => k <= 1.6 ? k : 1.6 * (k / 1.6) ** .5;
/** the pot's multiplier grows by this for every round you ride on, for a boss, and for the last one */
export const ride = { round: .05, boss: .15, end: .35 };
