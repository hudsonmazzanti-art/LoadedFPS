// Harness: fake game data around the real ui.
import '../src/fonts.css';
import '../src/ui.css';
import '../src/ui/pick.css';
import { createUI } from '../src/ui.js';
import { makeCard } from '../src/cards.js';
import * as C from '../src/config.js';
import { HERO_IDS, HEROES } from '../src/heroes/index.js';
import * as P from '../src/progress.js';
const snd = [], log = [], L = (...a) => { log.push(a); };
const ui = createUI(document.getElementById('ui'), { play: n => snd.push(n) });
const save = { weapons: { snake: true, penny: true }, weapon: 'snake', skins: { house: true, poolside: true }, skin: 'house', comps: { room: 2, edge: 5 }, hero: 'lucky', heroes: Object.fromEntries(HERO_IDS.map((h, i) => [h, { owned: i < 2, weapon: HEROES[h].start, xp: i ? 0 : 800, best: 9, beaten: i ? -1 : 2, stake: i ? 0 : 2, perks: {} }])), jobs: { heat: true }, counts: {}, best: { wave: 12, pot: 900 }, totals: { kills: 900, jackpots: 40 } }; let bank = 5230, dipNext = null;
const view = () => ({ bank, save });
const cards = s => s.split(' ').map(x => makeCard({ J: 11, Q: 12, K: 13, A: 14 }[x.slice(1)] || +x.slice(1), x[0]));
const T = {
  ui, snd, log, cards, C, save,
  settings: { sens: 1, aimHelp: 'normal', vibrate: true, autoFire: true, sfx: .9, music: .6, shake: 1, fov: 90, quality: 'auto', reduceFlash: false, invertY: false, leftHanded: false, buttonSize: 1.1, lookSmooth: true, fireButton: false, film: 'colour' },
  title: (o = {}) => ui.title({ bank, best: { wave: 12, pot: 18400 }, weapon: { id: 'snake', name: 'Snake Eyes' }, settings: T.settings, first: false, on: { play: () => L('play'), shop: () => L('shop'), settings: () => L('settings'), how: () => L('how'), heroes: () => L('heroes'), jobs: () => L('jobs') }, ...o }),
  shop: () => ui.shop({ ...view(), on: { buyWeapon: id => { L('buy', id); bank -= C.WEAPONS[id].price; save.weapons[id] = true; save.weapon = id; return view(); }, equipWeapon: id => { L('equip', id); save.weapon = id; return view(); }, buyPerk: id => { const q = save.heroes[save.hero].perks; L('perk', id); bank -= P.perkCost(HEROES[save.hero].perks[id], q[id] | 0); q[id] = (q[id] | 0) + 1; return view(); }, buyComp: id => { L('comp', id); bank -= C.compCost(id, save.comps[id] | 0); save.comps[id] = (save.comps[id] | 0) + 1; return view(); }, dip: () => { const r = dipNext || 'gold', dupe = !!save.skins[r]; bank -= 400; if (dupe) bank += 150; save.skins[r] = true; L('dip', r); return { result: r, dupe, refund: 150, data: view() }; }, equipSkin: id => { L('skin', id); save.skin = id; return view(); }, preview: (...a) => L('preview', ...a), back: () => L('back') } }),
  heroes: () => ui.heroes({ ...view(), on: { pick: id => { L('pick', id); save.hero = id; return view(); }, buy: id => { L('hbuy', id); bank -= HEROES[id].price; save.heroes[id].owned = true; save.hero = id; return view(); }, stake: k => { L('stake', k); save.heroes[save.hero].stake = k; return view(); }, play: () => L('play'), back: () => L('back') } }),
  jobs: () => ui.jobs({ ...view(), on: { back: () => L('back') } }),
  prog: (o = {}) => { const s = structuredClone(save); s.jobs = {}; return P.award(s, { ...P.freshRun('lucky', 0), wave: 13, kills: 200, bosses: 2, jackpots: 20, heat: 12, ...o }); },
  dip: r => dipNext = r, bank: n => bank = n,
  sett: () => ui.settings({ values: T.settings, on: { change: (k, v) => L('set', k, v), back: () => L('back'), reset: () => L('reset') } }),
  how: () => ui.how({ on: { back: () => L('back') } }),
  pause: () => ui.pause({ pot: 1240, wave: 6, hand: cards('HQ CQ S7 D7 H7'), on: { resume: () => L('resume'), settings: () => L('settings'), quit: () => L('quit') } }),
  between(o = {}) { const d = { wave: 4, pot: 2125, ride: 1.45, nextRide: 1.6, payout: 3081, choices: cards('SK H12 D14'.replace('H12', 'HQ').replace('D14', 'DA')), hand: cards('CQ S7 D7'), nextBoss: true, rerollCost: 80, canReroll: true, on: { reroll: () => { d.pot -= 80; d.payout = Math.round(d.pot * d.ride); d.rerollCost = 110; d.canReroll = true; d.choices = cards('SA C13 H4'.replace('C13', 'CK')); return d.choices; } }, ...o }; T.res = undefined; const p = ui.between(d); p.then(r => T.res = r); },
  results(o = {}) { T.res = undefined; ui.results({ won: true, wave: 12, pot: 8240, ride: 2.15, kept: 1, payout: 17716, kills: 214, headshots: 63, jackpots: 9, bestHeat: 10, time: 754, bank: 22946, newBest: true, hand: cards('HQ CQ S7 D7 H7'), prog: T.prog(), ...o }).then(r => T.res = r); },
  wheel: i => { T.res = undefined; ui.wheel({ mods: C.MODS, index: i, wave: 7 }).then(() => T.res = 'landed'); },
  state: { hp: 82, maxHp: 130, pot: 12480, ride: 1.45, heat: 6, heatFrac: .6, wave: 7, left: 14, weapon: { id: 'snake', name: 'Snake Eyes' }, ammo: 4, mag: 6, reels: [{ pos: 10, stopped: true, symbol: 'seven' }, { pos: 5, stopped: true, symbol: 'gem' }, { pos: 11.4, stopped: false, symbol: 'gem' }], reloading: false, effects: { burn: 1, shock: 0, ricochet: 0, blast: 0, crit: 2 }, hand: { name: 'Full house', mult: 2.4 }, cards: cards('HQ CQ S7 D7 H7'), loaded: 0, boss: null, spread: 9, dash: 1.4, dashMax: 2, prompt: 'Pull the lever for 90', canUse: true, mod: { name: 'Hot slots', color: '#d8321f' }, second: { id: 'double', name: 'Double Down' }, low: 0 },
  hud(o = {}) { Object.assign(T.state, o); ui.showHud(); ui.hud(T.state); },
};
window.T = T; document.fonts.load('20px "Spicy Rice"').then(() => document.fonts.ready).then(() => { window.ready = true; });
