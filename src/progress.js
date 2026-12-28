// What carries over between runs: hero ranks, house jobs and stakes. Pure data and rules, no drawing. Text here is what the player reads.
import { HEROES, HERO_IDS } from './heroes/index.js';
import { CHARMS } from './charms.js';
import { WEAPONS, COMPS, MODS } from './config.js';

// ---------------------------------------------------------------- ranks 1 to 12, per character
export const MAX_RANK = 12, STEPS = [60, 100, 150, 200, 260, 320, 380, 440, 500, 560, 630];
export const RANK_XP = STEPS.reduce((a, s) => [...a, a.at(-1) + s], [0]); // xp at which each rank starts
export const rankOf = xp => { let r = 1; while (r < MAX_RANK && xp >= RANK_XP[r]) r++; return r; };
/** { rank, into, need, frac } for a progress bar */
export const rankBar = xp => { const rank = rankOf(xp), max = rank >= MAX_RANK, into = xp - RANK_XP[rank - 1], need = max ? 0 : STEPS[rank - 1]; return { rank, max, into, need, frac: max ? 1 : into / need }; };
export const xpFor = r => Math.round((12 * r.wave + .3 * r.kills + 40 * r.bosses + (r.beat ? 150 : 0)) * stakePay(r.stake, .1));
export const heroRank = (s, h) => rankOf(s.heroes[h]?.xp || 0);
const unlocksOf = h => HEROES[h]?.unlocks || [];
/** rank a thing needs, or 0 when it is not tied to a rank */
export const rankFor = (h, kind, id) => unlocksOf(h).find(u => u.kind === kind && u.id === id)?.rank || 0;
export const ready = (s, h, kind, id) => heroRank(s, h) >= rankFor(h, kind, id);
export const nextUnlock = (s, h) => { const r = heroRank(s, h); return unlocksOf(h).filter(u => u.rank > r).sort((a, b) => a.rank - b.rank)[0] || null; };

// ---------------------------------------------------------------- stakes: eight harder levels, rules pile up
export const STAKES = [
  { name: 'Full house',      desc: 'Guests have 15% more health' },
  { name: 'Quick step',      desc: 'Guests move 12% faster' },
  { name: 'Watered drinks',  desc: 'Drinks heal half as much' },
  { name: 'VIP list',        desc: 'Twice as many VIPs turn up' },
  { name: 'Crooked tables',  desc: 'The house edge at card tables starts two steps higher' },
  { name: 'Standing room',   desc: 'Three more guests on the floor at once' },
  { name: 'Bad temper',      desc: 'Bosses hit 25% harder' },
  { name: 'All in',          desc: 'Everyone else hits 25% harder too' },
];
export const stakePay = (n, k = .15) => 1 + k * (n || 0);
/** highest stake this character may pick. 0 until they have broken the House */
export const stakeOpen = (s, h) => { const b = s.heroes[h]?.beaten ?? -1; return Math.min(STAKES.length, b + 1); };

// ---------------------------------------------------------------- house jobs
// stat: a number kept during the run (game.tr) or below in value(). total: adds up over every run. hero: only counts for that character
const J = (id, name, desc, stat, n, give, o = {}) => ({ id, name, desc, stat, n, give, ...o }), B = h => HEROES[h].name;
export const JOBS = [
  J('pitboss', 'Meet the manager',  'Beat the Pit Boss', 'bosses', 1, ['comp', 'purse']),
  J('nohit',   'Not a scratch',     'Clear any round from 4 up without being hit', 'clean', 1, ['charm', 'soda']),
  J('r8',      'Regular',           'Reach round 8', 'wave', 8, ['mod', 'happy']),
  J('tables',  'Card sharp',        'Win 3 card tables', 'tableWins', 3, ['start', 'reroll'], { total: true }),
  J('heat',    'Hot streak',        'Reach Heat 10', 'heat', 10, ['start', 'warm']),
  J('bj',      'Twenty-one',        'Win a card table with 21', 't21', 1, ['charm', 'coin']),
  J('levers',  'One more pull',     'Pull 10 machine levers', 'pulls', 10, ['start', 'opener'], { total: true }),
  J('onearm',  'Unplugged',         'Beat the One-Armed Bandit', 'bosses', 2, ['charm', 'mirror']),
  J('slick',   'Slick',             'Dash through 30 shots', 'slick', 30, ['comp', 'shoes'], { total: true }),
  J('vips',    'Off the list',      'Take down 25 VIPs', 'vips', 25, ['mod', 'vip'], { total: true }),
  J('r12',     'Night owl',         'Reach round 12', 'wave', 12, ['charm', 'horseshoe']),
  J('robber',  'Stick them up',     'Rob 8 bandits', 'bandits', 8, ['charm', 'straw'], { total: true }),
  J('kills',   'Clear the room',    'Take down 1,000 guests', 'kills', 1000, ['charm', 'cracker'], { total: true, from: s => s.totals.kills }),
  J('queen',   'Bust the queen',    'Beat Lady Twenty-One', 'bosses', 3, ['comp', 'secrets']),
  J('nohit3',  'Untouchable',       'Clear 3 rounds from 4 up without being hit, in one run', 'clean', 3, ['comp', 'skin']),
  J('hoard',   'Lucky pockets',     'Hold 6 items at once', 'charms', 6, ['charm', 'jukebox']),
  J('heads',   'Mind your head',    'Get 40 headshot kills in one run', 'headshots', 40, ['mod', 'fireworks']),
  J('cash',    'Walk away rich',    'Cash out 5,000 chips or more', 'cash', 5000, ['mod', 'espresso']),
  J('big2',    'Highway robbery',   'Win big at two card tables in one run', 'tableBig', 2, ['start', 'slot']),
  J('piggy',   'Smash the bank',    'Beat the Piggy Banker', 'bosses', 4, ['charm', 'chandelier']),
  J('bossclean', 'Perfect gentleman', 'Beat a boss without being hit', 'bossClean', 1, ['charm', 'sleeve']),
  J('win',     'Break the House',   'Beat all 25 rounds', 'beat', 1, ['start', 'trinket']),
  J('jack3',   'Triple crown',      'Land 3 jackpots in one round', 'jackBest', 3, ['boost', 'dmg'], { hero: 'lucky' }),
  J('loaded',  'Lights on',         'Get Loaded twice in one run', 'loaded', 2, ['boost', 'hp'], { hero: 'lucky' }),
  J('blade',   'Cut the deck',      'Take down 60 guests with the Ace of Blades', 'sword', 60, ['boost', 'speed'], { hero: 'lucky', total: true }),
  J('jack100', 'Jackpot junkie',    'Land 100 jackpots', 'jackpots', 100, ['boost', 'rate'], { hero: 'lucky', total: true, from: s => s.totals.jackpots }),
  J('win_lucky', 'Lucky wins',      'Break the House as Lucky', 'beat', 1, ['boost', 'chips'], { hero: 'lucky' }),
  ...HERO_IDS.filter(h => h !== 'lucky').flatMap(h => [
    J('r10_' + h, 'Fresh face',     `Beat round 10 as ${B(h)}`, 'bosses', 2, ['boost', 'hp'], { hero: h }),
    J('k_' + h, 'House favourite',  `Take down 500 guests as ${B(h)}`, 'kills', 500, ['boost', 'dmg'], { hero: h, total: true }),
    J('win_' + h, 'New owner',      `Break the House as ${B(h)}`, 'beat', 1, ['boost', 'chips'], { hero: h })]),
];
const JOB = Object.fromEntries(JOBS.map(j => [j.id, j]));
// permanent bonuses that jobs hand out
export const STARTS = {
  reroll:  'One free new deal of cards every run',
  warm:    'Start every run at Heat 4',
  opener:  'Start every run with a random card in hand',
  slot:    'Card tables offer one more item to choose from',
  trinket: 'Start every run with a bronze item',
};
const BOOST = { dmg: '+6% damage', hp: '+15 health', speed: '+5% speed', rate: '+6% fire rate', chips: '+20% chips' };
const locker = {}; for (const j of JOBS) locker[j.give.join(':')] ??= j.id;
/** the job that unlocks a thing, or null */
export const jobFor = (kind, id) => JOB[locker[kind + ':' + id]] || null;
const free = (s, kind, id) => { const j = jobFor(kind, id); return !j || !!s.jobs[j.id]; };
export const compOpen = (s, id) => free(s, 'comp', id);
export const startOn = (s, id) => !!s.jobs[jobFor('start', id)?.id];
export const modsFor = (s, h) => MODS.filter(m => free(s, 'mod', m.id) && (m.id !== 'hot' || h === 'lucky'));
export const charmOpen = (s, h, id) => { const c = CHARMS[id]; return !!c && (!c.hero || c.hero === h) && !c.skip?.includes(h) && !HEROES[h].skip?.includes(id) && free(s, 'charm', id) && ready(s, h, 'charm', id); };
export const weaponOpen = (s, id) => { const h = WEAPONS[id]?.hero || 'lucky'; return !!s.weapons[id] || ready(s, h, 'weapon', id); };
export const perkCost = (p, l) => Math.round(p.base * 1.5 * 2 ** l / 10) * 10;
export const perkOpen = (s, h, id) => ready(s, h, 'perk', id);
export const boosts = (s, h) => { const o = { dmg: 0, hp: 0, speed: 0, rate: 0, chips: 0 }, v = { dmg: .06, hp: 15, speed: .05, rate: .06, chips: .2 }; for (const j of JOBS) if (j.give[0] === 'boost' && j.hero === h && s.jobs[j.id]) o[j.give[1]] += v[j.give[1]]; return o; };
/** what a job pays, in words: { kind, title, text } */
export function reward(j) {
  const [k, id] = j.give; if (k === 'charm') return { kind: 'New item', title: CHARMS[id].name, text: CHARMS[id].desc, charm: id }; if (k === 'comp') return { kind: 'New comp', title: COMPS[id].name, text: COMPS[id].desc };
  if (k === 'mod') { const m = MODS.find(q => q.id === id); return { kind: 'New house rule', title: m.name, text: m.desc }; } if (k === 'boost') return { kind: B(j.hero) + ' only', title: BOOST[id], text: 'For good' }; return { kind: 'For good', title: STARTS[id], text: '' };
}
// how far along a job is. t = this run's numbers (may be null), saved counts for jobs that add up
export function progress(s, j, t = null) {
  if (s.jobs[j.id]) return j.n; let v = 0; const here = t && (!j.hero || j.hero === t.hero) ? t[j.stat] || 0 : 0;
  if (j.total) v = Math.max(s.counts[j.id] || 0, j.from ? j.from(s) - (t ? here : 0) : 0) + here; else { v = here; if (!j.hero) { if (j.stat === 'wave') v = Math.max(v, s.best.wave); if (j.stat === 'bosses') v = Math.max(v, Math.floor(Math.max(0, s.best.wave - 1) / 5)); } v = Math.max(v, j.stat === 'clean' && j.n > 1 ? v : 0); }
  return Math.min(j.n, Math.floor(v));
}
/** marks finished jobs and returns the new ones */
export function settle(s, t = null) { const out = []; for (const j of JOBS) if (!s.jobs[j.id] && progress(s, j, t) >= j.n) { s.jobs[j.id] = true; out.push(j); } return out; }
/** the three to go for next with this character */
export const activeJobs = (s, h) => { const l = JOBS.filter(j => !s.jobs[j.id] && (!j.hero || j.hero === h)), own = l.find(j => j.hero === h), a = l.filter(j => !j.hero).slice(0, own ? 2 : 3); return own ? [...a, own] : a; };
export const freshRun = (hero, stake) => ({ hero, stake, wave: 0, kills: 0, headshots: 0, jackpots: 0, jackNow: 0, jackBest: 0, loaded: 0, clean: 0, waveHurt: 0, bossClean: 0, bosses: 0, beat: 0, heat: 1, pulls: 0, tableWins: 0, tableBig: 0, t21: 0, charms: 0, vips: 0, slick: 0, bandits: 0, sword: 0, cash: 0, pickups: [] });
/** end of a run: pay xp, bank the counters, open what was earned. Returns what the results screen shows */
export function award(s, t) {
  const h = t.hero, H = s.heroes[h], before = H.xp, a = rankBar(before), gain = xpFor(t); const jobs = [...t.pickups, ...settle(s, t)]; // jobs first: they still see this run and the old counts apart
  for (const j of JOBS) if (j.total && !s.jobs[j.id] && (!j.hero || j.hero === h)) s.counts[j.id] = progress(s, j, t);
  H.xp = before + gain; H.best = Math.max(H.best || 0, t.wave); let stake = null; if (t.beat && t.stake > (H.beaten ?? -1)) { H.beaten = t.stake; stake = t.stake < STAKES.length ? { n: t.stake + 1, ...STAKES[t.stake] } : null; if (stake) H.stake = stake.n; }
  const b = rankBar(H.xp); return { hero: h, gain, from: a, to: b, unlocks: unlocksOf(h).filter(u => u.rank > a.rank && u.rank <= b.rank), next: nextUnlock(s, h), jobs, stake, goal: activeJobs(s, h).map(j => ({ job: j, at: progress(s, j) })) };
}
