// Playing-card perks and poker-hand scoring. Pure functions, no DOM.
export const SUITS = {
  S: { name: 'Spades',   glyph: '♠', color: '#1d0f0c', theme: 'Damage' },
  H: { name: 'Hearts',   glyph: '♥', color: '#d8321f', theme: 'Health' },
  C: { name: 'Clubs',    glyph: '♣', color: '#0c6b52', theme: 'Tempo' },
  D: { name: 'Diamonds', glyph: '♦', color: '#e0651a', theme: 'Chips' },
};
export const RANK_LABEL = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
export const rankLabel = r => RANK_LABEL[r] || String(r);

const FACE = {
  S10: ['Cold open', 'Half again as much damage to anyone at full health'],
  H10: ['Poker face', 'Take 20% less damage'],
  C10: ['Quickstep', 'Fire 40% faster for 2 seconds after a dash'],
  D10: ['Tip jar', 'Headshots shake loose an extra chip'],
  S11: ['Cutthroat', 'Headshots deal 60% more damage'],
  S12: ['Black widow', 'Kills explode'],
  S13: ['Executioner', 'Regular enemies under 20% health die on hit'],
  S14: ['Ace up the sleeve', 'The first round of every spin hits five times as hard'],
  H11: ['Bleeding heart', 'Every kill heals 3'],
  H12: ["Queen's mercy", 'Once per wave, survive a lethal hit'],
  H13: ['Suicide king', 'Double damage while under 40% health'],
  H14: ['Heart attack', 'Taking a hit releases a shockwave'],
  C11: ['Fast hands', 'Reload 40% faster'],
  C12: ['Two-step', 'One more dash, and dashes hurt'],
  C13: ['King size', '50% bigger magazine'],
  C14: ['Double tap', '25% chance to fire a free second shot'],
  D11: ['Card counter', 'Reels spin 40% slower, so they are easier to stop'],
  D12: ['High maintenance', 'Chips fly to you from anywhere and heal a little'],
  D13: ['Money shot', '+1% damage per 40 chips in the pot, up to 75%'],
  D14: ['Wild card', 'Your first reel always lands on a seven'],
};
// Every hero plays with a deck of their own. A hero file's `deck` holds: 20 picture cards { S10: [name, desc], ... D14 },
// `num` { S: { name, desc: rank => text, fx: (stat, rank) => {} }, H, C, D } for the 2 to 9 cards, and `art` { S11: svg } pictures.
export const DECK = { id: 'lucky', by: FACE, num: null, art: {}, charms: {} };
export const useDeck = def => { const d = def.deck; Object.assign(DECK, { id: def.id, by: d || FACE, num: d?.num || null, art: d?.art || {}, charms: def.charmText || {} }); };
export function makeCard(rank, suit) {
  const id = suit + rank, f = DECK.by[id];
  if (f) return { id, rank, suit, name: f[0], desc: f[1], face: true };
  const n = DECK.num?.[suit]; if (n) return { id, rank, suit, name: n.name, desc: n.desc(rank), face: false };
  const t = {
    S: ['Sharp edge', `+${6 + rank * 2}% damage`],
    H: ['Thick skin', `+${rank * 4} max health, and heal that much`],
    C: ['Quick feet', `+${3 + rank * 2}% fire rate, +${rank}% speed`],
    D: ['Deep pockets', `+${10 + rank * 5}% chips, a little more luck`],
  }[suit];
  return { id, rank, suit, name: t[0], desc: t[1], face: false };
}
export const HANDS = [
  { id: 'high',     name: 'High card',       mult: 1 },
  { id: 'pair',     name: 'Pair',            mult: 1.2 },
  { id: 'twopair',  name: 'Two pair',        mult: 1.4 },
  { id: 'trips',    name: 'Three of a kind', mult: 1.6 },
  { id: 'straight', name: 'Straight',        mult: 1.9 },
  { id: 'flush',    name: 'Flush',           mult: 2.1 },
  { id: 'full',     name: 'Full house',      mult: 2.4 },
  { id: 'quads',    name: 'Four of a kind',  mult: 3 },
  { id: 'sflush',   name: 'Straight flush',  mult: 4 },
  { id: 'royal',    name: 'Royal flush',     mult: 6 },
];
// Returns { id, name, mult, scoring: [card ids that make the hand] }. mult multiplies all damage.
export function evalHand(cards) {
  const H = id => HANDS.find(h => h.id === id);
  const out = (id, sc) => ({ ...H(id), scoring: sc.map(c => c.id) });
  if (!cards.length) return { ...H('high'), name: 'No cards yet', scoring: [] };
  const by = {};
  for (const c of cards) (by[c.rank] ||= []).push(c);
  const g = Object.values(by).sort((a, b) => b.length - a.length || b[0].rank - a[0].rank);
  if (cards.length === 5) {
    const flush = cards.every(c => c.suit === cards[0].suit);
    const r = cards.map(c => c.rank).sort((a, b) => a - b);
    const run = a => a.every((v, i) => !i || v === a[i - 1] + 1);
    const wheel = r[4] === 14 && run(r.slice(0, 4)) && r[0] === 2;
    const straight = run(r) || wheel;
    if (flush && straight) return out(r[0] === 10 ? 'royal' : 'sflush', cards);
    if (g[0].length === 4) return out('quads', g[0]);
    if (g[0].length === 3 && g[1].length === 2) return out('full', cards);
    if (flush) return out('flush', cards);
    if (straight) return out('straight', cards);
  }
  if (g[0].length === 4) return out('quads', g[0]);
  if (g[0].length === 3) return out('trips', g[0]);
  if (g[0].length === 2 && g[1]?.length === 2) return out('twopair', [...g[0], ...g[1]]);
  if (g[0].length === 2) return out('pair', g[0]);
  return out('high', [g[0][0]]);
}
export const HAND_SIZE = 5;
// Deal n distinct cards not already held. Cards that would improve the poker hand are gently favoured, which keeps builds coming together.
export function dealChoices(hand, n = 3, rnd = Math.random) {
  const held = new Set(hand.map(c => c.id)), pool = [];
  for (const s of 'SHCD') for (let r = 2; r <= 14; r++) if (!held.has(s + r)) {
    let w = r > 10 ? 1.9 : 1;
    if (hand.some(c => c.rank === r)) w *= 2.6;
    if (hand.filter(c => c.suit === s).length >= 2) w *= 1.7;
    pool.push([makeCard(r, s), w]);
  }
  const res = [];
  while (res.length < n) {
    let t = rnd() * pool.reduce((a, p) => a + p[1], 0), i = 0;
    while ((t -= pool[i][1]) > 0 && i < pool.length - 1) i++;
    res.push(pool.splice(i, 1)[0][0]);
  }
  // every deal holds at least one card with a trick of its own
  if (!res.some(c => c.face)) { const f = pool.filter(p => p[0].face); if (f.length) res[rnd() * n | 0] = f[rnd() * f.length | 0][0]; }
  return res;
}
