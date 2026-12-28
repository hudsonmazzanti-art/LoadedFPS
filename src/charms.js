// Charms: run-long upgrades won at the card tables. tier 1 bronze, 2 silver, 3 gold. Behaviour lives in charm-kit.js.
export const TIERS = [null, { name: 'Bronze', color: '#c17a45' }, { name: 'Silver', color: '#a9b7b4' }, { name: 'Gold', color: '#e2ad45' }];
export const CHARMS = {
  bounce:   { tier: 1, name: 'Rubber check',  desc: 'Shots that miss bounce off the wall into the nearest enemy' },
  tips:     { tier: 1, name: 'Loose change',   desc: 'Every chip you pick up flies out again and hits someone' },
  hotfoot:  { tier: 1, name: 'Hot foot',       desc: 'Dashing leaves a trail of fire on the floor' },
  knuckles: { tier: 1, name: 'Boxing glove',   desc: 'Get close and a spring glove punches them across the room' },
  kernels:  { tier: 1, name: 'Popcorn',        desc: 'Headshot kills pop into four homing kernels' },
  pogo:     { tier: 1, name: 'Pogo shoes',     desc: 'Jump again in mid-air, and land with a shockwave' },
  banana:   { tier: 1, name: 'Banana peel',    desc: 'Every dash drops a peel. Whoever steps on it goes flying' },
  interest: { tier: 1, name: 'Compound interest', desc: 'The pot grows by 6% every time you clear a wave' },
  susan:    { tier: 2, name: 'Lazy Susan',     desc: 'Three razor-edged cards circle you and slice anyone near' },
  glove:    { tier: 2, name: 'Helping hand',   desc: 'A floating glove follows you and shoots finger guns' },
  anvil:    { tier: 2, name: 'Falling anvil',  desc: 'Every 5 seconds, the next enemy you hit gets an anvil on the head' },
  eightball:{ tier: 2, name: 'Eight ball',     desc: 'Every third spin throws a ball that drags enemies in and explodes' },
  domino:   { tier: 2, name: 'Domino effect',  desc: 'Damage left over from a kill jumps to the next enemy' },
  clock:    { tier: 2, name: 'Stopped clock',  desc: 'Everyone else slows to a crawl while your reels spin' },
  refill:   { tier: 2, name: 'Bottomless glass', desc: 'Every kill puts two rounds back in your gun' },
  parasol:  { tier: 2, name: 'Cocktail umbrella', desc: 'Blocks one hit completely, then opens again after 12 seconds' },
  highroll: { tier: 2, name: 'High rollers',   desc: 'Every 7 seconds two giant dice roll out and flatten whoever is in the way' },
  triple:   { tier: 3, name: 'Triple vision',  desc: 'Every shot also fires left and right' },
  marked:   { tier: 3, name: 'Marked reels',   desc: 'Every pair counts as a jackpot' },
  train:    { tier: 3, name: 'Gravy train',    desc: 'Every 12 kills, a train ploughs through whatever you are facing' },
  midas:    { tier: 3, name: 'Midas touch',    desc: 'Hits can turn enemies to solid gold. They freeze and pay five times' },
  overtime: { tier: 3, name: 'Overtime',       desc: 'Heat 10 sets off Loaded, and Loaded lasts 60% longer' },
  lastcall: { tier: 3, name: 'Last call',      desc: 'The last round of every spin is a cannonball' },
  shark:    { tier: 3, name: 'Loan shark',     desc: 'Under half health, a shark leaps out and bites for you. Each bite heals 4' },
  crowbar:  { tier: 3, name: 'Crowbar',        desc: 'Bosses take 25% more damage and stay open 3 seconds longer' },
  haunted:  { tier: 3, name: 'Haunted reels',  desc: 'Each reel attacks as it stops: fire, lightning, blasts, even anvils' },
};
export const CHARM_IDS = Object.keys(CHARMS); // the shared set; heroes add more to CHARMS
const take = (a, rnd) => a.splice(rnd() * a.length | 0, 1)[0];
// n distinct charms you do not own. Runs down through lower tiers first, then up, when a tier is sold out.
export function rollCharms(owned, tier, n, rnd = Math.random, allow = () => true) {
  const out = [], ALL = Object.keys(CHARMS).filter(allow); for (const t of [tier, tier - 1, tier - 2, tier + 1, tier + 2]) { const pool = ALL.filter(id => CHARMS[id].tier === t && !owned.includes(id)); while (pool.length && out.length < n) out.push(take(pool, rnd)); } return out;
}
// What a result is worth. result: 0 lost, 1 push or small, 2 won, 3 won big. Boss tables pay better.
export const prizeFor = (result, boss) => boss ? [{ tier: 1, n: 3, picks: 1 }, { tier: 2, n: 3, picks: 1 }, { tier: 2, n: 3, picks: 2 }, { tier: 3, n: 3, picks: 2 }][result] : [{ tier: 1, n: 2, picks: 1 }, { tier: 1, n: 3, picks: 1 }, { tier: 2, n: 3, picks: 1 }, { tier: 3, n: 3, picks: 1 }][result];
export const tableAfter = wave => wave % 5 === 0 ? (wave < 25 ? 'boss' : null) : wave % 5 === 3 ? 'side' : null;
