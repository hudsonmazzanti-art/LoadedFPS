// Puts the band on the clock: follows the fight, changes tunes on the beat, and keeps the voice count small.
import { MIX, BUS, BUSES } from './band.js';
import { song, chorus, fresh, plan, fold } from './score.js';
import { MAPS, BOSSES, ALTS } from '../config.js';
const LIFT = 2, MAX = 24, semis = n => Math.pow(2, n / 12);
const SOFT = { ride: 1, chick: 1, stir: 1, brush: 1, wood: 1, ban: 1 }, STATE = { menu: 'menu', shop: 'shop', table: 'table', results: 'lose', win: 'win', lose: 'lose' };
// which tune belongs to a room or a boss. New ones take a spare tune, in the order they are listed in config.js
const OWN = {}, give = (ids, spare, n) => { let k = 0; for (const id of ids) if (!OWN[id]) OWN[id] = song(id) ? id : spare + (k++ % n + 1); };
export function tuneOf(id) { if (!Object.keys(OWN).length) { give(MAPS.filter(m => !m.boss).map(m => m.id), 'room', 5); give([...BOSSES, ...ALTS].map(b => b.type), 'boss', 5); } return OWN[id] || (song(id) ? id : null); }
const pitched = new Set(['bass', 'tuba', 'pno', 'ban', 'piz', 'vib', 'clar', 'tpt', 'hat', 'tbn', 'bari', 'brass', 'xyl']), IX = Object.fromEntries([...pitched].map((k, i) => [k, i]));

/** h: {ctx, samples, out (record filter in), duck, track(src, nodes, end), muffle (its cutoff)} */
export function createPlayer(h) {
  const { ctx, samples } = h, gain = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const decks = [0, 1].map(() => { const d = { out: gain(0), bus: {} }; d.out.connect(h.out); for (const k in BUSES) { const b = d.bus[k] = gain(1); if (BUSES[k] && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = BUSES[k]; b.connect(p); p.connect(d.out); } else b.connect(d.out); } return d; });
  let want = 'off', bossy = false, last = null, stage = 0, cur = null, deckI = 0, film = null, heat = .25, loaded = false, hitQ = false, count = 0, peak = 0, seed = h.seed ?? (Math.random() * 1e9 | 0), solo = null;
  const ends = new Float64Array(64), drops = {}, place = {}; let pend = null, shift = 0, stats = { notes: 0, mixes: 0 };

  // ---- one note, or one chord mixed down to a single voice
  const chords = new Map();
  const pick = (set, m) => { let s = set[0]; for (const x of set) if (Math.abs(x.m - m) < Math.abs(s.m - m)) s = x; return s; };
  function mixed(inst, notes, tr) {
    let key = IX[inst]; for (const n of notes) key = key * 128 + n + tr; let b = chords.get(key); if (b) { chords.delete(key); chords.set(key, b); return b; }
    const set = samples[inst], sr = set[0].buf.sampleRate, L = Math.floor(sr * (inst === 'brass' ? .72 : .34)), g = .92 / Math.pow(notes.length, .6); b = ctx.createBuffer(1, L, sr); const o = b.getChannelData(0);
    for (const n of notes) { const s = pick(set, n + tr), x = s.buf.getChannelData(0), rate = semis(n + tr - s.m), end = Math.min(L, Math.floor((x.length - 2) / rate)); for (let i = 0, p = 0; i < end; i++, p += rate) { const j = p | 0, a = x[j]; o[i] += g * (a + (x[j + 1] - a) * (p - j)); } }
    for (let i = L - 300; i < L; i++) o[i] *= (L - i) / 300; stats.mixes++; chords.set(key, b); if (chords.size > 72) chords.delete(chords.keys().next().value); return b;
  }
  function note(d, inst, m, t, dur, v, fl, tr) {
    const set = samples[inst]; if (!set || solo && solo !== inst) return; const now = ctx.currentTime; let busy = 0, slot = -1; for (let i = 0; i < 64; i++) { if (ends[i] > t) busy++; else if (ends[i] <= now) slot = i; }
    if (busy >= MAX || slot < 0 || SOFT[inst] && busy >= MAX - 4) { drops[inst] = (drops[inst] || 0) + 1; return; }
    let buf, rate = 1; if (fl === 4) buf = mixed(inst, m, tr); else if (pitched.has(inst)) { const s = pick(set, m + tr); buf = s.buf; rate = semis(m + tr - s.m); } else buf = set[0].buf;
    const src = ctx.createBufferSource(), g = ctx.createGain(); v *= MIX[inst] * (.94 + Math.random() * .12); t = Math.max(t + (Math.random() - .5) * .006, now); src.buffer = buf; src.playbackRate.value = rate; g.gain.value = v; src.connect(g); g.connect(d.bus[BUS[inst]]);
    if (fl === 1) { const k = inst === 'tbn' ? .16 : .09; src.playbackRate.setValueAtTime(rate * semis(inst === 'tbn' ? -3.5 : -2), t); src.playbackRate.exponentialRampToValueAtTime(rate, t + Math.min(k, dur * .5)); }
    src.start(t); const nat = buf.duration / rate, cut = dur && dur + .08 < nat; if (cut) { g.gain.setValueAtTime(v, t + dur); g.gain.setTargetAtTime(0, t + dur, .018); src.stop(t + dur + .09); }
    ends[slot] = t + (cut ? dur + .09 : nat); count++; stats.notes++; peak = Math.max(peak, busy + 1); h.track(src, [g], () => { count--; });
  }

  // ---- how hot the band plays: 0 calm, 1 the fight is on, 2 hot, 3 burning. Up on the next bar, down only at the end of a line
  function level(c) {
    const s = c.song; if (!s.hot) return s.lv[c.k % s.lv.length]; const x = loaded ? 1 : heat; let e = x < .22 ? 0 : x < .44 ? 1 : x < .64 ? 2 : 3;
    if (c.stage !== null && e > 0) e = Math.max(e, Math.min(3, c.stage + 1)); if (e < c.E && e > 0 && c.bar % 4) return c.E; return e;
  }
  function turn(c) { c.k++; if (c.k % 4 === 0) c.round++; c.i = 0; c.form = chorus(c.song, c.k, c.round, c.stage); }
  function bars(c) { return c.i < 0 ? 4 : c.song.secs[c.sec.p].bars; }
  function next(c) { if (c.bar >= bars(c)) { c.bar = 0; if (c.i < 0) c.i = 0; else if (++c.i >= c.form.length) turn(c); c.sec = c.form[c.i]; } }
  const FAST = [1, 1.04, 1.1, 1.17], eighth = c => 30 / (c.song.bpm * (c.stage === null ? 1 : FAST[Math.min(3, c.stage)]));
  function big(c, t) { note(c.deck, 'crash', 0, t, 0, 1, 0, 0); note(c.deck, 'bdrum', 0, t, 0, 1.1, 0, 0); }
  function step(c) {
    const s = c.song, w = s.w, sp = eighth(c);
    if (c.step % 2 === 0) { // everything that changes, changes on a beat
      const sh = ((c.stage ?? 0) > 2 && stage > 2 ? LIFT : 0) + (loaded ? LIFT : 0); let accent = false;
      if (c.loaded !== loaded) { c.loaded = loaded; accent = true; c.n = c.mute = 0; if (loaded) { c.i = Math.max(0, c.i); c.sec = c.form[c.i]; c.bar = c.step = 0; } }
      if (c.stage !== null && c.stage !== stage) { if (stage > c.stage) { accent = true; c.n = c.mute = c.i = c.bar = c.step = c.k = 0; c.stage = stage; c.form = chorus(s, 0, c.round, stage); c.sec = c.form[0]; } else c.stage = stage; }
      if (sh !== c.shift) { c.shift = sh; c.n = 0; pend = { t: c.t, s: sh }; }
      if (hitQ && c.i >= 0) { // the band stops dead for a jackpot, and the drummer brings it back on the one
        hitQ = false; accent = true; const ch = s.secs[c.sec.p].c[Math.min(c.bar, bars(c) - 1) * 2]; note(c.deck, 'brass', ch.stab ||= [fold(ch.root + ch.third, 74), fold(ch.root + 7, 67), fold(ch.root, 60)], c.t, sp * 1.3, 1.1, 4, c.shift); note(c.deck, 'bass', fold(ch.root, 38), c.t, sp * 1.6, 1.1, 0, c.shift); c.mute = w - c.step + (w - c.step < 5 ? w : 0); c.hush = true; }
      if (accent) big(c, c.t);
    }
    const j = c.step, at = p => c.t + (p - j + (j % 2 ? s.swing : 0)) * sp;
    if (c.mute > 0) { if (j === 0) next(c); if (!c.hush && c.mute <= 4) note(c.deck, ['toml', 'tomh', 'snare', 'snare'][c.mute - 1], 0, at(j), 0, .9 - .1 * c.mute, 0, 0); c.hush = false; if (--c.mute === 0) c.land = true; c.n = 0; return; }
    if (j === 0) { next(c); if (c.land) { c.land = false; big(c, c.t); } } if (j === 0 || !c.n) { c.E = level(c); plan(c); }
    for (let k = 0; k < c.n; k++) { const e = c.ev[k]; if ((e.p | 0) !== j) continue; const t = at(e.p), dur = e.l * sp;
      if (e.s === 2) { const g = Math.min(.045, sp * .3); note(c.deck, e.i, e.m - 3, t, g, e.v * .7, 0, c.shift); note(c.deck, e.i, e.m - 1, t + g, g, e.v * .8, 0, c.shift); note(c.deck, e.i, e.m, t + 2 * g, Math.max(.08, dur - 2 * g), e.v, 0, c.shift); }
      else note(c.deck, e.i, e.m, t, dur, e.v, e.s, c.shift); }
  }
  function advance(c, quiet) { c.t += eighth(c); if (++c.step >= c.song.w) { c.step = 0; c.bar++; if (quiet) next(c); } }

  function filmOn(t) { if (film || !samples.film) return; const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = samples.film[0].buf; src.loop = true; src.loopStart = .06; src.loopEnd = src.buffer.duration - .06; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(MIX.film, t + .4); src.connect(g); g.connect(h.duck); src.start(t); film = { src, g }; h.track(src, [g]); }
  function filmOff(t) { if (!film) return; film.g.gain.cancelScheduledValues(t); film.g.gain.setTargetAtTime(0, t, .12); film.src.stop(t + .8); film = null; }
  function swap(t) {
    const old = cur; if (old) { const g = old.deck.out.gain; g.cancelScheduledValues(t); g.setValueAtTime(old.G, t); g.setTargetAtTime(0, t, .1); place[old.song.id] = old.i < 0 ? place[old.song.id] : { k: old.k, round: old.round }; } cur = null; hitQ = false;
    if (want === 'off') { if (shift) pend = { t, s: 0 }; filmOff(t); return; }
    deckI ^= 1; const s = song(want), c = cur = fresh(s, seed = seed * 48271 % 2147483647 | 0), g = decks[deckI].out.gain, was = place[want]; c.deck = decks[deckI]; c.t = t; c.stage = bossy ? stage : null; c.played = !!old; c.shift = -1;
    if (was) { c.k = was.k; c.round = was.round; turn(c); } // it picks up with the next chorus, not from the top
    c.form = chorus(s, c.k, c.round, c.stage); c.i = s.hot ? -1 : 0; c.sec = c.form[0]; c.loaded = loaded; if (loaded) c.i = 0; const G = c.G = s.gain || 1;
    g.cancelScheduledValues(t); g.setValueAtTime(old ? .4 : .0001, t); g.linearRampToValueAtTime(G, t + (old ? .12 : .03)); filmOn(t);
  }
  return {
    set(state, id) {
      if (state === 'final') state = 'boss', id ||= 'house', stage = 0; if (state === 'allin') { state = 'boss'; id ||= last; stage = 3; } else if (state === 'boss' && id && want !== tuneOf(id || last)) stage = 0;
      if (state === 'fight') want = tuneOf(id || last) || 'lounge'; else if (state === 'boss') want = tuneOf(id || last) || 'boss1'; else want = STATE[state] || 'off'; if (want !== 'off' && (state === 'fight' || state === 'boss')) { last = id || last; bossy = state === 'boss'; } else bossy = false;
    },
    stage(n) { stage = n | 0; }, heat(x) { heat = x; }, loaded(b) { loaded = b; if (b) hitQ = false; }, hit() { if (cur && !loaded) hitQ = true; },
    lift(t) { if (pend && t >= pend.t - .03) { shift = pend.s; pend = null; } return shift; },
    schedule(until, now) {
      if (!cur && want !== 'off') swap(now + .06);
      if (cur && cur.t < now - .03) { while (cur.t < now + .02) advance(cur, true); cur.n = 0; } // after a stall or a hidden tab move on silently: no burst of late notes
      while (cur && cur.t < until) { if (cur.song.id !== want && cur.step % 2 === 0 || bossy !== (cur.stage !== null)) { swap(cur.t); continue; } step(cur); advance(cur); }
    },
    stats: () => ({ music: count, peakMus: peak, notes: stats.notes, mixes: stats.mixes, chords: chords.size, song: cur ? cur.song.id : 'off', name: cur ? cur.song.name : '', E: cur ? cur.E : -1, bar: cur ? cur.bar : 0, sec: cur ? cur.i : -1, k: cur ? cur.k : 0, stage: cur ? cur.stage : null, t: cur ? cur.t : 0, drops }),
    solo(i) { solo = i; }, get cur() { return cur; },
  };
}
