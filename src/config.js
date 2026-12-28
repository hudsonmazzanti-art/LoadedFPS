// LOADED: shared data. Every module reads ids and numbers from here.

export const PAL = {
  ink: '#1d0f0c',      // chocolate black: outlines, darkest ground
  wine: '#5a1420',     // deep curtain red
  red: '#d8321f',      // tomato: dominant
  orange: '#f2762e',   // tangerine
  mustard: '#f3b63a',  // bulbs, chips, wins
  cream: '#fff0d2',    // text, ivory, card stock
  teal: '#0fa3a0',     // turquoise: support / player-friendly things
  pink: '#ff7fa5',     // sharp accent, crits
  felt: '#0c6b52',     // table felt
  brass: '#c98a2b',
  wood: '#7a3b1c',
};

// ---------------------------------------------------------------- Reels
export const SYMBOLS = {
  cherry: { name: 'Cherry', effect: 'Burn',     color: '#e5283c', desc: 'Rounds set targets on fire' },
  bell:   { name: 'Bell',   effect: 'Shock',    color: '#f3b63a', desc: 'Rounds arc to nearby enemies' },
  clover: { name: 'Clover', effect: 'Ricochet', color: '#19b37a', desc: 'Rounds bounce to another target' },
  bar:    { name: 'Bar',    effect: 'Blast',    color: '#f2762e', desc: 'Rounds explode on impact' },
  gem:    { name: 'Gem',    effect: 'Crit',     color: '#37c5e8', desc: 'Rounds crit more and pierce' },
  seven:  { name: 'Seven',  effect: 'Wild',     color: '#ff3b5c', desc: 'Matches anything. Three is the big one' },
};
export const SYMBOL_IDS = Object.keys(SYMBOLS);
// One 12-cell strip shared by all three reels. pos = float cell index under the payline, increasing, wraps at 12.
export const STRIP = ['cherry','bell','clover','bar','cherry','gem','bell','clover','bar','cherry','seven','gem'];

// ---------------------------------------------------------------- Weapons
export const WEAPONS = {
  snake:  { name: 'Snake Eyes',  kind: 'Revolver',       dmg: 38, rpm: 260, mag: 6,  pellets: 1, spread: .004, auto: false, kick: 1.0, range: 90, falloff: 60, price: 0,
            desc: 'Two barrels, two dots, one very bad roll for whoever is in front of it.' },
  penny:  { name: 'Penny Slots', kind: 'SMG',            dmg: 12, rpm: 840, mag: 36, pellets: 1, spread: .028, auto: true,  kick: .32, range: 60, falloff: 28, price: 1500,
            desc: 'Small bets, placed very quickly.' },
  double: { name: 'Double Down', kind: 'Shotgun',        dmg: 11, rpm: 150, mag: 4,  pellets: 9, spread: .075, auto: false, kick: 1.7, range: 36, falloff: 14, price: 2500,
            desc: 'Four shells and then the reels again. Built for people who love to reload.' },
  black:  { name: 'Blackjack',   kind: 'Rifle',          dmg: 21, rpm: 530, mag: 21, pellets: 1, spread: .010, auto: true,  kick: .55, range: 90, falloff: 55, price: 4000,
            desc: 'Twenty-one rounds of twenty-one damage. The last round hits for triple.' },
  roller: { name: 'High Roller', kind: 'Rail gun',       dmg: 130, rpm: 75, mag: 4,  pellets: 1, spread: 0,    auto: false, kick: 2.0, range: 140, falloff: 140, price: 7000, pierce: 6,
            desc: 'One shot goes through the whole queue.' },
  craps:  { name: 'Craps',       kind: 'Dice launcher',  dmg: 41, rpm: 110, mag: 5,  pellets: 1, spread: .01,  auto: false, kick: 1.4, range: 60, falloff: 60, price: 9000, projectile: 'die',
            desc: 'Fires dice that explode for whatever they roll. Six is loud.' },
  sword:  { name: 'Ace of Blades', kind: 'Sword',        dmg: 150, rpm: 72, mag: 5,  pellets: 1, spread: 0,    auto: true,  kick: 1.5, range: 6.4, falloff: 60, price: 1000, melee: 6.4,
            desc: 'A two-handed greatsword. No ammo, no reloading. Cuts down everyone in front of you, and every fifth swing hits twice as hard.' },
  pinball:{ name: 'Tilt',        kind: 'Pinball gun',    dmg: 31, rpm: 125, mag: 7,  pellets: 1, spread: 0,    auto: false, kick: 1.2, range: 60, falloff: 60, price: 3500, projectile: 'pin', snd: 'penny',
            desc: 'Fires a steel ball that pings from guest to guest, up to seven times.' },
  shoe:   { name: 'Horseshoe',   kind: 'Boomerang gun',  dmg: 78, rpm: 95,  mag: 4,  pellets: 1, spread: 0,    auto: false, kick: 1.3, range: 26, falloff: 60, price: 6000, projectile: 'shoe', snd: 'craps',
            desc: 'A spinning horseshoe that cuts through everyone on the way out, and again on the way back.' },
  neon:   { name: 'Neon Sign',   kind: 'Light beam',     dmg: 12.5, rpm: 840, mag: 60, pellets: 1, spread: .006, auto: true, kick: .16, range: 17, falloff: 60, price: 10000, pierce: 5, snd: 'black', beam: true,
            desc: 'Hold it on them. A short, wide beam that burns through the whole crowd at once.' },
};
export const WEAPON_IDS = Object.keys(WEAPONS);

// ---------------------------------------------------------------- Skins. pattern is painted by the weapon art module
export const RARITY = {
  common:    { name: 'House',     color: '#d9c39a', odds: .52 },
  rare:      { name: 'Comped',    color: '#0fa3a0', odds: .30 },
  epic:      { name: 'High roller', color: '#ff7fa5', odds: .14 },
  legendary: { name: 'Jackpot',   color: '#f3b63a', odds: .04 },
};
export const SKINS = {
  house:    { name: 'House issue',   rarity: 'common',    body: '#d8321f', metal: '#e8d9b8', accent: '#f3b63a', grip: '#7a3b1c', pattern: 'plain' },
  walnut:   { name: 'Walnut panel',  rarity: 'common',    body: '#7a3b1c', metal: '#d9b26a', accent: '#f2762e', grip: '#3d1c10', pattern: 'wood' },
  avocado:  { name: 'Avocado fridge',rarity: 'common',    body: '#7f8c2e', metal: '#e9e2c0', accent: '#d8321f', grip: '#4a2a16', pattern: 'plain' },
  motel:    { name: 'Motel stripe',  rarity: 'common',    body: '#f2762e', metal: '#fff0d2', accent: '#5a1420', grip: '#5a1420', pattern: 'stripes' },
  poolside: { name: 'Poolside',      rarity: 'rare',      body: '#0fa3a0', metal: '#fff0d2', accent: '#ff7fa5', grip: '#0a5f66', pattern: 'terrazzo' },
  checker:  { name: 'Checker cab',   rarity: 'rare',      body: '#f3b63a', metal: '#2a1a16', accent: '#1d0f0c', grip: '#1d0f0c', pattern: 'checker' },
  lucky:    { name: 'Lucky shirt',   rarity: 'rare',      body: '#e5283c', metal: '#f3b63a', accent: '#19b37a', grip: '#0c6b52', pattern: 'hibiscus' },
  leopard:  { name: 'Lounge leopard',rarity: 'epic',      body: '#e2a04a', metal: '#fbe7b8', accent: '#d8321f', grip: '#5a1420', pattern: 'leopard' },
  hotrod:   { name: 'Hot streak',    rarity: 'epic',      body: '#1d0f0c', metal: '#f2762e', accent: '#f3b63a', grip: '#d8321f', pattern: 'flames' },
  disco:    { name: 'Mirror ball',   rarity: 'epic',      body: '#cfd8dc', metal: '#ffffff', accent: '#ff7fa5', grip: '#5a1420', pattern: 'mirror' },
  gold:     { name: 'Solid gold',    rarity: 'legendary', body: '#f3b63a', metal: '#ffe08a', accent: '#fff0d2', grip: '#8a4a12', pattern: 'gold' },
  devil:    { name: "Devil's deal",  rarity: 'legendary', body: '#8a0f1c', metal: '#ff5a2a', accent: '#ffd24a', grip: '#1d0f0c', pattern: 'lava' },
};
export const DIP_COST = 400;

// ---------------------------------------------------------------- Permanent upgrades ("Comps")
export const COMPS = {
  room:  { name: 'Free room',      desc: '+10 max health',              max: 5, base: 300 },
  chef:  { name: 'Buffet pass',    desc: 'Drinks heal 15% more',        max: 4, base: 250 },
  valet: { name: 'Valet key',      desc: '+3% move speed',              max: 4, base: 350 },
  tip:   { name: 'Big tipper',     desc: '+6% chips from kills',        max: 5, base: 400 },
  edge:  { name: 'Player edge',    desc: '+4% damage',                  max: 5, base: 500 },
  luck:  { name: "Rabbit's foot",  desc: 'Reels land on sevens more',   max: 4, base: 600, hero: 'lucky' },
  purse: { name: 'Front money',    desc: '+80 chips in the pot at the start', max: 5, base: 300 },
  shoes: { name: 'Dancing shoes',  desc: 'Dashes come back 8% faster',  max: 4, base: 400 },
  secrets: { name: 'House secrets', desc: 'Bosses take 5% more damage', max: 4, base: 700 },
  skin:  { name: 'Thick skin',     desc: 'Take 3% less damage',         max: 5, base: 600 },
};
export const compCost = (id, level) => Math.round(COMPS[id].base * 1.5 * 2 ** level / 10) * 10; // a run pays about 1,000 early on, 5,000 around round 15 and 25,000 for the whole way

// ---------------------------------------------------------------- Roulette modifiers (equal odds for every pocket)
export const MODS = [
  { id: 'double',   name: 'Double pay',   desc: 'Every chip counts twice',              color: '#f3b63a' },
  { id: 'hot',      name: 'Hot slots',    desc: 'Three times the sevens on your reels', color: '#d8321f' },
  { id: 'heads',    name: 'Big heads',    desc: 'Heads are huge. Aim there',            color: '#0fa3a0' },
  { id: 'moon',     name: 'Moon shoes',   desc: 'Low gravity for everyone',             color: '#ff7fa5' },
  { id: 'rush',     name: 'Rush hour',    desc: 'Faster crowd, 50% more chips',         color: '#f2762e' },
  { id: 'gold',     name: 'Gold rush',    desc: 'Three bandits are loose. Rob them',    color: '#f3b63a' },
  { id: 'blackout', name: 'Blackout',     desc: 'Lights out, 75% more chips',           color: '#5a1420' },
  { id: 'glass',    name: 'Glass table',  desc: 'Everyone hits twice as hard',          color: '#0c6b52' },
  // these join the wheel when a house job is done (progress.js)
  { id: 'happy',    name: 'Happy hour',   desc: 'Every kill heals 4, but nobody drops drinks', color: '#ff7fa5' },
  { id: 'vip',      name: 'VIP night',    desc: 'Half the guests are VIPs. They pay triple', color: '#f3b63a' },
  { id: 'fireworks', name: 'Fireworks',   desc: 'Everyone you take down explodes',      color: '#0fa3a0' },
  { id: 'espresso', name: 'Espresso',     desc: 'You run and shoot 35% faster',         color: '#d8321f' },
];

// ---------------------------------------------------------------- Enemies
// radius/height are gameplay size in metres. head = centre height and radius of the head sphere.
export const ENEMIES = {
  stacker: { name: 'Stacker',  hp: 60,  speed: 3.4, dmg: 10, chips: 8,  radius: .50, height: 1.7, head: { y: 1.50, r: .32 }, cost: 1, from: 1 },
  dealer:  { name: 'Dealer',   hp: 75,  speed: 2.4, dmg: 9,  chips: 14, radius: .45, height: 2.0, head: { y: 1.80, r: .28 }, cost: 2, from: 2 },
  dicer:   { name: 'Dicer',    hp: 45,  speed: 5.2, dmg: 22, chips: 12, radius: .55, height: 1.1, head: { y: .55,  r: .30 }, cost: 2, from: 3 },
  eye:     { name: 'Eye in the sky', hp: 50, speed: 3.6, dmg: 13, chips: 16, radius: .45, height: .9, head: { y: .45, r: .26 }, cost: 2, from: 4, flying: 3.0 },
  bouncer: { name: 'Bouncer',  hp: 320, speed: 2.2, dmg: 26, chips: 45, radius: .85, height: 2.7, head: { y: 2.40, r: .34 }, cost: 5, from: 6 },
  joker:   { name: 'Joker',    hp: 110, speed: 4.2, dmg: 15, chips: 32, radius: .45, height: 2.0, head: { y: 1.78, r: .30 }, cost: 4, from: 7 },
  bandit:  { name: 'Bandit',   hp: 130, speed: 6.4, dmg: 0,  chips: 90,  radius: .50, height: 1.5, head: { y: 1.20, r: .34 }, cost: 0, from: 99, treat: true },
  // guests who came later. from: the round you first meet them
  waiter:   { name: 'Waiter',        hp: 80,  speed: 4.6, dmg: 8,  chips: 26, radius: .42, height: 2.1, head: { y: 1.80, r: .27 }, cost: 1, from: 7, late: true },
  roly:     { name: 'Roulette Ball', hp: 120, speed: 3.0, dmg: 18, chips: 20, radius: .50, height: 1.3, head: { y: .72, r: .40 }, cost: 2, from: 8, late: true },
  shark:    { name: 'Card Shark',    hp: 130, speed: 5.0, dmg: 19, chips: 26, radius: .60, height: 1.0, head: { y: .60, r: .34 }, cost: 3, from: 9, late: true },
  balloon:  { name: 'Bomb Balloon',  hp: 60,  speed: 3.0, dmg: 0,  chips: 18, radius: .60, height: 1.3, head: { y: .62, r: .40 }, cost: 2, from: 11, late: true, flying: 3.7 },
  wheelie:  { name: 'Prize Wheel',   hp: 210, speed: 2.6, dmg: 9, chips: 40, radius: .75, height: 2.1, head: { y: 1.22, r: .32 }, cost: 4, from: 12, late: true },
  mimic:    { name: 'Mimic',         hp: 170, speed: 4.4, dmg: 18, chips: 44, radius: .58, height: 1.1, head: { y: .72, r: .32 }, cost: 3, from: 13, late: true },
  magician: { name: 'Magician',      hp: 180, speed: 3.2, dmg: 9, chips: 50, radius: .50, height: 2.2, head: { y: 1.74, r: .28 }, cost: 4, from: 14, late: true },
  twin:     { name: 'The Pair',      hp: 130, speed: 3.9, dmg: 12, chips: 22, radius: .50, height: 1.6, head: { y: 1.20, r: .26 }, cost: 4, from: 16, late: true },
  cup:      { name: 'Cup',           hp: 25,  speed: 1,   dmg: 9,  chips: 4,  radius: .58, height: 1.5, head: { y: -9,  r: .10 }, cost: 0, from: 99 },
  // treats: they pay and never hurt you
  pig:      { name: 'Golden Piggy',  hp: 150, speed: 6.0, dmg: 0,  chips: 110, radius: .55, height: 1.2, head: { y: .80, r: .30 }, cost: 0, from: 99, treat: true },
  duck:     { name: 'Lucky Duck',    hp: 12,  speed: 4.2, dmg: 0,  chips: 24, radius: .42, height: .9, head: { y: .66, r: .22 }, cost: 0, from: 99, treat: true, flying: 2.3 },
  bubbly:   { name: 'Bubbly',        hp: 190, speed: 3.4, dmg: 0,  chips: 60, radius: .50, height: 2.1, head: { y: 1.55, r: .22 }, cost: 0, from: 99, treat: true },
  pitboss: { name: 'The Pit Boss',         hp: 2600,  speed: 2.4, dmg: 12, chips: 350,  radius: 1.3, height: 4.2, head: { y: 3.70, r: .55 }, boss: true },
  onearm:  { name: 'The One-Armed Bandit', hp: 5200,  speed: 1.7, dmg: 16, chips: 600,  radius: 1.6, height: 5.0, head: { y: 4.40, r: .60 }, boss: true },
  queen:   { name: 'Lady Twenty-One',      hp: 9000,  speed: 2.8, dmg: 13, chips: 900,  radius: 1.3, height: 5.0, head: { y: 4.05, r: .60 }, boss: true },
  piggy:   { name: 'The Piggy Banker',     hp: 14500, speed: 2.6, dmg: 13.5, chips: 1400, radius: 1.9, height: 4.6, head: { y: 3.10, r: .80 }, boss: true },
  // the other boss of waves 5, 10, 15 and 20
  lou:     { name: 'Longshot Lou',         hp: 2600,  speed: 3.0, dmg: 12, chips: 350,  radius: 1.3, height: 4.4, head: { y: 3.72, r: .55 }, boss: true },
  jack:    { name: 'Bumper Jack',          hp: 5200,  speed: 1.9, dmg: 16, chips: 600,  radius: 1.6, height: 5.0, head: { y: 4.10, r: .70 }, boss: true },
  nine:    { name: 'Count Nine',           hp: 9000,  speed: 2.8, dmg: 13, chips: 900,  radius: 1.3, height: 5.0, head: { y: 3.95, r: .60 }, boss: true },
  slim:    { name: 'Slim Chance',          hp: 14500, speed: 2.4, dmg: 13.5, chips: 1400, radius: 1.3, height: 5.4, head: { y: 4.20, r: .60 }, boss: true },
  house:   { name: 'The House',            hp: 24000, speed: 2.6, dmg: 15, chips: 5000, radius: 1.3, height: 6.0, head: { y: 4.70, r: .85 }, boss: true },
};
// ---------------------------------------------------------------- The run: 25 waves, a boss every fifth
export const LAST_WAVE = 25;
// game: what you must win to open the boss up. cap: the most health one win can cost it, so the games always matter.
export const BOSSES = [
  { type: 'pitboss', map: 'wheelroom', game: ['wheel'], cap: .31 },
  { type: 'onearm',  map: 'slotroom',  game: ['slots'], cap: .25 },
  { type: 'queen',   map: 'cardroom',  game: ['cards'], cap: .22 },
  { type: 'piggy',   map: 'bankroom',  game: ['hilo'],  cap: .22 },
  { type: 'house',   map: 'stage',     game: ['wheel', 'slots', 'cards', 'hilo'], cap: .19 },
];
// the other boss of the same wave. CAST says who is on tonight, chosen once a run. You meet the new one after beating the old one
export const ALTS = [
  { type: 'lou',     map: 'paddock',   game: ['race'],  cap: .31 },
  { type: 'jack',    map: 'playfield', game: ['ball'],  cap: .31 },
  { type: 'nine',    map: 'midnight', game: ['nines'], cap: .22 },
  { type: 'slim',    map: 'studio',   game: ['green'], cap: .22 },
];
export const CAST = [];
export const bossAt = w => w % 5 === 0 ? CAST[w / 5 - 1] || BOSSES[Math.min(BOSSES.length, w / 5) - 1] : null;
export function castRun(save, rnd = Math.random) { BOSSES.forEach((b, i) => { const a = ALTS[i], open = a && save?.runs > 0 && (save.beat?.[b.type] || save.best?.wave > i * 5 + 5); CAST[i] = open && rnd() < .5 ? a : null; }); }
export const MAPS = [
  { id: 'lounge',  name: 'The Sunburst Lounge' },
  { id: 'vault',   name: 'The Count Room' },
  { id: 'rooftop', name: 'The Rooftop Pool' },
  // boss rooms
  { id: 'wheelroom', name: 'The Wheel Room',      boss: true },
  { id: 'slotroom',  name: 'The Machine Hall',    boss: true },
  { id: 'cardroom',  name: 'The House of Cards',  boss: true },
  { id: 'bankroom',  name: 'The Piggy Bank',      boss: true },
  { id: 'stage',     name: 'The Main Stage',      boss: true },
  // levels: four zones to walk through, one a round. See world/LEVELS.md
  { id: 'hotel',     name: 'The Grand Hotel',     big: true },
  { id: 'showboat',  name: 'The Showboat',        big: true },
  { id: 'backhouse', name: 'Back of House',       big: true },
  { id: 'express',   name: 'The Midnight Express', big: true },
  { id: 'deepend',   name: 'The Deep End',        big: true },
  { id: 'midway',    name: 'The Midnight Fair',   big: true },
  // rooms of the stand-in bosses. Last, so that the numbers above stay put
  { id: 'paddock',   name: 'The Homestretch',     boss: true },
  { id: 'playfield', name: 'The Pinball Parlour', boss: true },
  { id: 'midnight', name: 'The Midnight Room', boss: true },
  { id: 'studio',    name: 'Studio Seven',        boss: true },
];
export const mapIndex = id => MAPS.findIndex(m => m.id === id);
// plan: five room ids, one an act, made fresh for every run. Without one it is the old order
export const mapAt = (w, plan) => { const b = bossAt(w), a = Math.floor((w - 1) / 5); return b ? mapIndex(b.map) : plan ? mapIndex(plan[a % plan.length]) : a % 3; };
// five rooms, no repeats, three or four big ones. The very first run starts in the lounge. has: which rooms are really there
export function planRun(first, has = () => true, rnd = Math.random) {
  const mixUp = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }, ids = big => mixUp(MAPS.filter(m => !m.boss && !!m.big === big && has(m.id)).map(m => m.id));
  const big = ids(true), old = ids(false); if (first && old.includes('lounge')) { old.splice(old.indexOf('lounge'), 1); old.unshift('lounge'); }
  const n = Math.min(big.length, 3 + (big.length > 4 && rnd() < .5)), p = big.slice(0, n).concat(old, big.slice(n)).slice(0, 5); mixUp(p); if (first && p.includes('lounge')) { p.splice(p.indexOf('lounge'), 1); p.unshift('lounge'); }
  for (let i = 0; p.length < 5; i++) p.push(p[i]); return p; // fewer than five rooms: start over
}
