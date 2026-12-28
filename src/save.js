import { BOSSES, COMPS, WEAPONS, SKINS } from './config.js';
import { heroSave } from './heroes/index.js';
import { JOBS, settle } from './progress.js';
const KEY = 'loaded.save.v1';
export const DEFAULT_SETTINGS = { sens: 1, aimHelp: 'normal', autoFire: true, sfx: .9, music: .6, shake: 1, fov: 90, quality: 'auto', reduceFlash: false, invertY: false, leftHanded: false, buttonSize: 1.1, lookSmooth: true, vibrate: true, fireButton: false, film: 'colour' };
const fresh = () => ({
  bank: 0, best: { wave: 0, pot: 0 }, weapons: { snake: true }, weapon: 'snake', skins: { house: true }, skin: 'house',
  comps: {}, runs: 0, tutorial: false, settings: { ...DEFAULT_SETTINGS }, totals: { kills: 0, jackpots: 0 },
  book: { items: {}, combos: {} }, // everything ever picked up
  jobs: {}, counts: {}, // house jobs: done, and how far along the ones that add up are
});
const num = (v, d) => (Number.isFinite(v) ? v : d);
export function loadSave() {
  const s = fresh();
  let o = null;
  try { o = JSON.parse(localStorage.getItem(KEY)); } catch {}
  if (!o || typeof o !== 'object') return heroSave(s, null);
  s.bank = Math.max(0, Math.floor(num(o.bank, 0)));
  s.best = { wave: num(o.best?.wave, 0), pot: num(o.best?.pot, 0) };
  for (const k in o.weapons || {}) if (WEAPONS[k] && o.weapons[k]) s.weapons[k] = true;
  for (const k in o.skins || {}) if (SKINS[k] && o.skins[k]) s.skins[k] = true;
  if (s.weapons[o.weapon]) s.weapon = o.weapon;
  if (s.skins[o.skin]) s.skin = o.skin;
  for (const k in o.comps || {}) if (COMPS[k]) s.comps[k] = Math.min(COMPS[k].max, Math.max(0, num(o.comps[k], 0)));
  s.runs = num(o.runs, 0); s.tutorial = !!o.tutorial;
  for (const k in DEFAULT_SETTINGS) if (typeof o.settings?.[k] === typeof DEFAULT_SETTINGS[k]) s.settings[k] = o.settings[k];
  if (o.settings?.aimAssist === false && !o.settings.aimHelp) s.settings.aimHelp = 'off'; if (!['off', 'normal', 'strong'].includes(s.settings.aimHelp)) s.settings.aimHelp = 'normal';
  s.settings.buttonSize = Math.min(1.4, Math.max(.8, s.settings.buttonSize));
  s.totals = { kills: num(o.totals?.kills, 0), jackpots: num(o.totals?.jackpots, 0) };
  for (const q of ['items', 'combos']) for (const k of Object.keys(o.book?.[q] || {}).slice(0, 999)) if (/^\w{1,24}$/.test(k) && k !== '__proto__' && o.book[q][k]) s.book[q][k] = 1;
  for (const j of JOBS) { if (o.jobs?.[j.id]) s.jobs[j.id] = true; const c = num(o.counts?.[j.id], 0); if (c > 0) s.counts[j.id] = c; }
  for (const k in o.met || {}) if (o.met[k]) (s.met ||= {})[k] = 1; // guests already introduced
  for (const b of BOSSES) if (o.beat?.[b.type]) (s.beat ||= {})[b.type] = 1; // who you have beaten opens his stand-in
  heroSave(s, o); if (!o.heroes) s.heroes.lucky.xp = Math.min(1500, Math.round(s.best.wave * 20 + s.runs * 25)); // played before ranks existed: those runs count
  settle(s); return s;
}
export function store(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} }
