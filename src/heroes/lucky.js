// Lucky: the slot-machine guns the game started with. The reels live in game.js; this is what Lucky gets better at.
import { WEAPONS, PAL, STRIP } from '../config.js';
import { Hero } from './base.js';
const pick = a => a[Math.random() * a.length | 0];
class Lucky extends Hero {
  recalc(st) { st.reel = 1 + .08 * this.perk('grease'); st.mag = 1 + .08 * this.perk('drum'); st.pair = 1 + .06 * this.perk('pairs'); st.party = this.perk('party'); }
  arm() {
    const g = this.g; this.first = g.heroUnlock('jackpot'); this.miss = 0;
    if (g.heroUnlock('second')) { const own = Object.keys(WEAPONS).filter(id => WEAPONS[id].hero === 'lucky' && g.save.weapons[id] && id !== g.slots[0].id); if (own.length) g.slots.push(g.newGun(pick(own))); }
  }
  // turn a reel to match before the result is read
  match(reels, i, s) { const r = reels[i]; if (r.symbol === s) return; r.symbol = s; r.pos = r.from = r.to = STRIP.indexOf(s); r.t = 1; }
  fix(reels) {
    const s = reels.map(r => r.symbol); if (this.first) { this.first = false; const k = s.find(x => x !== 'seven') || 'bar'; for (let i = 0; i < 3; i++) this.match(reels, i, k); return; }
    if (new Set(s).size < 3 || s.includes('seven')) { this.miss = 0; return; }
    if ((this.charm('rebound') && this.miss) || Math.random() < .06 * this.perk('nudge')) { this.match(reels, 2, s[1]); this.miss = 0; this.g.sfx('reel_stop', null, .8, 1.5); } else this.miss = 1;
  }
  spun(syms, tier) {
    const g = this.g; if (this.charm('tray') && (tier === 'jackpot' || tier === 'mega')) for (let i = 0; i < 12; i++) g.after(i * .05, () => { const p = g.front(new g.player.pos.constructor(), .8); p.y -= .2; g.kit.home('chip', p, 45); });
    if (this.charm('sevens') && tier !== 'mega' && syms.includes('seven') && g.buffs.loaded <= 0) g.after(.05, () => { if (g.state === 'fight' && !g.player.dead) { g.goLoaded(3); g.fx.text3d(g.front(new g.player.pos.constructor(), 3), 'Seven!', PAL.red); } });
  }
}
export default {
  id: 'lucky', name: 'Lucky', game: 'Slots', tagline: 'Every reload is a spin', desc: 'Guns with a slot machine built in. Match symbols and your shots burn, bounce, shock or blow up.', color: '#d8321f', price: 0, start: 'snake', weapons: WEAPONS,
  charms: {
    rebound: { tier: 1, name: 'Second chance', desc: 'After a spin with no match, the next one is always at least a pair' },
    tray:    { tier: 2, name: 'Coin tray',     desc: 'Every jackpot throws out twelve coins that hunt people down' },
    sevens:  { tier: 3, name: 'Lucky sevens',  desc: 'Any spin with a seven in it gets you Loaded for 3 seconds' },
  },
  perks: {
    grease: { name: 'Greased reels', desc: 'Reels stop 8% sooner',             max: 5, base: 400 },
    drum:   { name: 'Big drum',      desc: '8% more shots per spin',           max: 5, base: 500 },
    pairs:  { name: 'Good pairs',    desc: 'Pairs hit 6% harder',              max: 5, base: 600 },
    party:  { name: 'Long party',    desc: 'Loaded lasts 1 second longer',     max: 4, base: 500 },
    nudge:  { name: 'Nudge',         desc: '6% of spins with no match turn into a pair', max: 5, base: 800 },
  },
  unlocks: [
    { rank: 2,  kind: 'perk',   id: 'pairs',   text: 'Upgrade: Good pairs' },
    { rank: 3,  kind: 'weapon', id: 'pinball', text: 'Gun: Tilt, a pinball gun' },
    { rank: 4,  kind: 'charm',  id: 'rebound', text: 'Charm: Second chance' },
    { rank: 5,  kind: 'perk',   id: 'party',   text: 'Upgrade: Long party' },
    { rank: 6,  kind: 'weapon', id: 'shoe',    text: 'Gun: Horseshoe, a boomerang' },
    { rank: 7,  kind: 'start',  id: 'jackpot', text: 'Your first spin of every run is a jackpot' },
    { rank: 8,  kind: 'charm',  id: 'tray',    text: 'Charm: Coin tray' },
    { rank: 9,  kind: 'weapon', id: 'neon',    text: 'Gun: Neon Sign, a light beam' },
    { rank: 10, kind: 'perk',   id: 'nudge',   text: 'Upgrade: Nudge' },
    { rank: 11, kind: 'charm',  id: 'sevens',  text: 'Charm: Lucky sevens' },
    { rank: 12, kind: 'start',  id: 'second',  text: 'Start every run with a second gun' },
  ],
  make: (g, def) => new Lucky(g, def),
};
