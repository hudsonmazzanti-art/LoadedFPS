// LOADED: all sound, synthesised in code.
//
// How it works: every effect and every instrument note is a small synth patch rendered once into an AudioBuffer by an
// OfflineAudioContext at load (off the main thread), loudness-matched, then replayed as ONE buffer source. So a six-layer gunshot
// costs a phone the same as a click. Music is sequenced live from those notes by a lookahead scheduler.
//
// Style: a 1930s cartoon pit band on an optical film track. The music (never the effects) is band-limited, slightly saturated and
// wobbled, with gramophone crackle underneath.
//
// Harmony: the band plays in G, C and E minor. Every tonal effect lives in G major pentatonic (G A B D E), which belongs to all
// three, so wins agree with the tune. The LOADED key lift is +2 semitones and tonal effects follow it.
import { altVoices } from './alts/voices.js';

const SR = 44100;
const LIFT = 2;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const semis = (n) => Math.pow(2, n / 12);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const num = (x, d) => (Number.isFinite(x) ? x : d);
const db = (d) => Math.pow(10, d / 20);

const PENTA = [7, 9, 11, 14, 16]; // pitch classes G A B D E, from C
/** Pitch ratio for the nth step of a climb in key. Use for chip and kill_combo: play('chip', {pitch: scalePitch(streak)}) */
export function scalePitch(n) {
  n = Math.max(0, Math.floor(num(n, 0)));
  return semis(PENTA[n % 5] - 7 + 12 * Math.floor(n / 5));
}
/** Suggested reel_stop pitches for reels 0, 1, 2: G, B, D. The win sounds resolve them. */
export const REEL_PITCH = [1, semis(4), semis(7)];

function snapToKey(pitch, base) {
  const want = base + 12 * Math.log2(pitch);
  let best = want, err = 99;
  for (let o = Math.floor(want / 12) - 1; o <= want / 12 + 1; o++) {
    for (const p of PENTA) {
      const c = o * 12 + p, e = Math.abs(c - want);
      if (e < err) { err = e; best = c; }
    }
  }
  return semis(best - base);
}

function rng(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ================================================================ Patch toolkit
const T0 = 0.002; // everything starts a hair in, so attacks are never cut
let noiseData = null;
function getNoise() {
  if (!noiseData) {
    const r = rng(77);
    noiseData = new Float32Array(SR * 1.5);
    for (let i = 0; i < noiseData.length; i++) noiseData[i] = r() * 2 - 1;
  }
  return noiseData;
}

class Synth {
  constructor(ctx, seed) {
    this.c = ctx; this.r = rng(seed); this.dest = ctx.destination;
    this.nb = ctx.createBuffer(1, getNoise().length, SR);
    this.nb.getChannelData(0).set(getNoise());
  }
  rnd(a, b) { return a + (b - a) * this.r(); }
  flt(type, f, q) { const b = this.c.createBiquadFilter(); b.type = type; b.frequency.value = Math.min(f, 20000); b.Q.value = q; return b; }
  // envelope + optional pan. a attack, h hold, d total length
  out(node, t, d, v, o) {
    const g = this.c.createGain(), a = o.a ?? 0.001, h = o.h ?? 0;
    g.gain.setValueAtTime(0, 0);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    if (h) g.gain.setValueAtTime(v, t + a + h);
    g.gain.exponentialRampToValueAtTime(v * 0.0006, t + Math.max(d, a + h + 0.005));
    g.gain.linearRampToValueAtTime(0, t + Math.max(d, a + h + 0.005) + 0.004);
    let n = node;
    if (o.hp) { const f = this.flt('highpass', o.hp, 0.7); n.connect(f); n = f; }
    if (o.lp) {
      const f = this.flt('lowpass', o.lp, o.q ?? 0.7);
      if (o.lpTo) { f.frequency.setValueAtTime(o.lp, t); f.frequency.exponentialRampToValueAtTime(o.lpTo, t + (o.lpT ?? d)); }
      n.connect(f); n = f;
    }
    if (o.bp) {
      const f = this.flt('bandpass', o.bp, o.q ?? 1);
      if (o.bpTo) { f.frequency.setValueAtTime(o.bp, t); f.frequency.exponentialRampToValueAtTime(o.bpTo, t + (o.bpT ?? d)); }
      n.connect(f); n = f;
    }
    n.connect(g);
    if (o.pan && this.c.createStereoPanner && this.dest.channelCount !== 1) {
      const p = this.c.createStereoPanner(); p.pan.value = o.pan; g.connect(p); p.connect(o.dest || this.dest);
    } else g.connect(o.dest || this.dest);
  }
  // oscillator. to/tt = glide, fm = modulator ratio, fi index, fd index decay, vib depth in cents, vr rate
  o(type, f, t, d, v, o = {}) {
    t += T0;
    const x = this.c.createOscillator(); x.type = type;
    x.frequency.setValueAtTime(f, t);
    if (o.to) x.frequency.exponentialRampToValueAtTime(o.to, t + (o.tt ?? d));
    if (o.det) x.detune.value = o.det;
    const end = t + d + 0.02;
    if (o.fm) {
      const m = this.c.createOscillator(), mg = this.c.createGain();
      m.frequency.setValueAtTime(f * o.fm, t);
      if (o.to) m.frequency.exponentialRampToValueAtTime(o.to * o.fm, t + (o.tt ?? d));
      const k = f * o.fm * (o.fi ?? 1);
      mg.gain.setValueAtTime(k, t);
      mg.gain.exponentialRampToValueAtTime(k * 0.01, t + (o.fd ?? d));
      m.connect(mg); mg.connect(x.frequency); m.start(t); m.stop(end);
    }
    if (o.vib) {
      const l = this.c.createOscillator(), lg = this.c.createGain();
      l.frequency.value = o.vr ?? 5.5;
      lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(o.vib, t + (o.vt ?? 0.15));
      l.connect(lg); lg.connect(x.detune); l.start(t); l.stop(end);
    }
    this.out(x, t, d, v, o);
    x.start(t); x.stop(end);
  }
  // filtered noise. ft filter type, f centre, to = sweep
  n(ft, f, t, d, v, o = {}) {
    t += T0;
    const s = this.c.createBufferSource(); s.buffer = this.nb; s.loop = true;
    if (o.rate) s.playbackRate.value = o.rate;
    const b = this.flt(ft, f, o.q ?? 0.8);
    if (o.to) { b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(o.to, t + (o.tt ?? d)); }
    s.connect(b);
    this.out(b, t, d, v, { ...o, q: undefined });
    s.start(t, this.r() * 1.2); s.stop(t + d + 0.02);
  }
  // struck metal / glass
  bell(f, t, d, v, o = {}) {
    const p = o.p || [[1, 1, 1], [2.0, 0.45, 0.7], [2.76, 0.32, 0.45], [5.4, 0.2, 0.22], [8.1, 0.1, 0.12]];
    for (const [r, a, l] of p) if (f * r < 15000) this.o('sine', f * r * (1 + this.rnd(-0.001, 0.001)), t, d * l, v * a, o);
    this.n('highpass', 5000, t, 0.012, v * 0.35, { pan: o.pan });
  }
  // mechanical contact: a click ringing a few body modes
  clack(f, t, v, o = {}) {
    const d = o.d ?? 0.06;
    this.n('highpass', 2500, t, 0.006, v * 0.9, { pan: o.pan });
    for (const [r, a] of [[1, 1], [1.83, 0.6], [2.91, 0.4]]) this.n('bandpass', f * r * this.rnd(0.97, 1.03), t, d * this.rnd(0.8, 1.2), v * a * 3, { q: o.q ?? 9, pan: o.pan });
  }
  coin(t, v, o = {}) {
    const f = (o.f ?? 2600) * this.rnd(0.94, 1.07);
    for (const [r, a, l] of [[1, 1, 1], [1.52, 0.7, 0.7], [2.44, 0.5, 0.45]]) this.o('sine', f * r, t, (o.d ?? 0.16) * l, v * a, o);
    this.n('highpass', 6000, t, 0.006, v * 0.7, { pan: o.pan });
  }
  coins(t, dur, count, v) { for (let i = 0; i < count; i++) this.coin(t + dur * Math.pow(this.r(), 0.9), v * this.rnd(0.4, 1), { f: this.rnd(2000, 4600), d: this.rnd(0.07, 0.2), pan: this.rnd(-0.8, 0.8) }); }
  sub(f, to, t, d, v, o = {}) { this.o('sine', f, t, d, v, { to, tt: d * 0.45, ...o }); }
  brass(ms, t, d, v, o = {}) {
    for (const m of ms) for (const det of [-9, 8]) {
      this.o('sawtooth', mtof(m), t, d, v / Math.sqrt(ms.length), { a: 0.018, h: d * (o.hold ?? 0.55), det, lp: o.lp0 ?? 900, lpTo: o.lp1 ?? 3800, lpT: 0.07, q: 1.4, pan: (det > 0 ? 0.35 : -0.35) * (o.w ?? 1), vib: o.vib, vt: 0.3 });
    }
  }
  // formant voice. f = [[t, hz]...], vow = [[t, F1, F2]...]
  vox(t, d, f, vow, v, o = {}) {
    t += T0;
    const c = this.c, mix = c.createGain(), end = t + d + 0.02;
    for (const [type, mul, amp] of [['sawtooth', 1, 1], ['square', 0.5, o.sub ?? 0]]) {
      if (!amp) continue;
      const x = c.createOscillator(); x.type = type; const g = c.createGain(); g.gain.value = amp;
      f.forEach(([ft, hz], i) => (i ? x.frequency.exponentialRampToValueAtTime(hz * mul, t + ft) : x.frequency.setValueAtTime(hz * mul, t)));
      if (o.growl) { const l = c.createOscillator(), lg = c.createGain(); l.type = 'sawtooth'; l.frequency.value = o.growl; lg.gain.value = f[0][1] * 0.3; l.connect(lg); lg.connect(x.frequency); l.start(t); l.stop(end); }
      x.connect(g); g.connect(mix); x.start(t); x.stop(end);
    }
    const s = c.createBufferSource(), sg = c.createGain(); s.buffer = this.nb; s.loop = true; sg.gain.value = o.breath ?? 0.15; s.connect(sg); sg.connect(mix); s.start(t); s.stop(end);
    const sum = c.createGain();
    [[1, 1, 5], [2, 0.7, 8], [0, 0.35, 8]].forEach(([k, a, q]) => {
      const b = this.flt('bandpass', k ? vow[0][k] : 2700, q), g = c.createGain(); g.gain.value = a * 2.5;
      if (k) vow.forEach((w, i) => (i ? b.frequency.linearRampToValueAtTime(w[k], t + w[0]) : b.frequency.setValueAtTime(w[k], t)));
      mix.connect(b); b.connect(g); g.connect(sum);
    });
    this.out(sum, t, d, v, { a: 0.015, h: d * 0.6, ...o });
  }
  // ---- cartoon props
  whistle(f, to, t, d, v, o = {}) { // slide whistle: airy sine with a wobble
    this.o('sine', f, t, d, v, { to, tt: d * 0.85, a: 0.015, h: d * 0.6, vib: 28, vr: 11, vt: 0.05, ...o });
    this.o('sine', f * 2, t, d, v * 0.16, { to: to * 2, tt: d * 0.85, a: 0.015, h: d * 0.5, ...o });
    this.n('bandpass', f, t, d, v * 0.7, { to, tt: d * 0.85, a: 0.01, h: d * 0.5, q: 7 });
  }
  boing(f, t, d, v) { // jaw-harp spring: pitch wobble that slows as it dies
    for (const [m, a, r] of [[1, 1, 23], [2.02, 0.5, 23], [3.1, 0.25, 31]]) this.o('triangle', f * m, t, d, v * a, { fm: r / (f * m), fi: 0.32 / (r / (f * m)), fd: d * 1.3, to: f * m * 1.25 });
    this.n('bandpass', f * 5, t, 0.02, v * 1.2, { q: 2 });
  }
  wood(m, t, v) { const f = mtof(m); this.o('sine', f, t, 0.075, v); this.o('sine', f * 2.7, t, 0.03, v * 0.45); this.n('bandpass', f * 2, t, 0.009, v * 1.6, { q: 1.5 }); }
  xyl(m, t, v, d = 0.35, o = {}) { const f = mtof(m); this.o('sine', f, t, d, v, o); if (f * 3 < 15000) this.o('sine', f * 3, t, d * 0.35, v * 0.4, o); if (f * 6.2 < 15000) this.o('sine', f * 6.2, t, 0.03, v * 0.25, o); this.n('bandpass', 3200, t, 0.008, v * 1.2, { q: 1, pan: o.pan }); }
  bonk(f, t, v) { this.o('sine', f, t, 0.11, v, { to: f * 0.72, tt: 0.05 }); this.o('sine', f * 1.62, t, 0.05, v * 0.55, { to: f * 1.2 }); this.n('bandpass', f * 1.3, t, 0.035, v * 2, { q: 4 }); }
  pop(t, v, f = 350) { this.o('sine', f, t, 0.075, v, { to: f * 4.2, tt: 0.04 }); this.n('bandpass', f * 4, t + 0.03, 0.02, v * 0.9, { q: 1.5 }); }
  cym(t, d, v) { this.n('highpass', 4200, t, d, v * 0.7); this.n('bandpass', 6400, t, d * 0.7, v * 0.8, { q: 2 }); this.n('bandpass', 2900, t, d * 0.4, v * 0.7, { q: 3 }); }
  // muted trumpet: the plunger opens through the note. shake = lip vibrato in cents
  wahT(m, t, d, v, o = {}) {
    const f = mtof(m);
    for (const det of [-5, 6]) this.o('sawtooth', f, t, d, v * 0.8, { a: 0.02, h: d * 0.65, det, bp: 520, bpTo: 1750, bpT: Math.min(0.28, d * 0.7), q: 2.2, vib: o.shake || 10, vr: o.shake ? 6.5 : 5.5, vt: 0.2 });
    this.o('square', f, t, d, v * 0.12, { a: 0.02, h: d * 0.6, hp: 1800 });
  }
  honk(f, t, d, v) { for (const [k, a] of [[1, 1], [1.01, 0.8]]) this.o('sawtooth', f * 0.9 * k, t, d, v * a, { to: f * k, tt: 0.03, a: 0.008, h: d * 0.75, bp: 1050, q: 1.3 }); this.o('square', f, t, d, v * 0.4, { a: 0.008, h: d * 0.7, lp: 2600, hp: 500 }); }
}

// ================================================================ Sound effects
// lv: loudness in dB (loudest 100ms, bass-discounted so it reflects a phone speaker). d: seconds. base: midi note, makes it tonal and in key.
// n: variants. max: simultaneous voices. gap: min seconds between triggers. wet: 0 dry, 1 room, 2 hall. duck: music dip. dr: saturation. jit: random pitch
const G5 = 79;
const PENT = [67, 69, 71, 74, 76, 79, 81, 83, 86, 88, 91, 93, 95, 98, 100, 103];
const SFX = {
  whoosh: { d: 0.3, n: 3, lv: -21, max: 2, f(s) { s.n('bandpass', 2600, 0, 0.24, 2.4, { to: 700, tt: 0.18, a: 0.05, q: 1.5 }); s.n('highpass', 4200, 0.02, 0.12, 0.5, { a: 0.04 }); } },
  perfect: { d: 0.8, lv: -13, max: 1, wet: 1, duck: 0.2, f(s) { s.n('bandpass', 700, 0, 0.22, 2, { to: 4200, tt: 0.14, a: 0.05, q: 1.2 }); s.bell(mtof(86), 0.07, 0.6, 0.6); s.bell(mtof(91), 0.12, 0.6, 0.5); s.sub(120, 55, 0.05, 0.2, 0.8); } },
  kill_punch: { d: 0.2, n: 3, lv: -14, max: 3, f(s) { s.sub(190, 60, 0, 0.12, 1.4); s.clack(720, 0, 1, { d: 0.05 }); s.n('lowpass', 1400, 0, 0.07, 1.4, { to: 300 }); } },
  last_kill: { d: 1, lv: -10, max: 1, wet: 1, duck: 0.35, f(s) { s.sub(140, 34, 0, 0.6, 1.6); s.n('lowpass', 900, 0, 0.5, 1.6, { to: 120 }); s.clack(380, 0, 0.9, { d: 0.12 }); s.o('triangle', 294, 0.02, 0.7, 0.35, { to: 98 }); } },
  ui_tap: { d: 0.12, lv: -27, jit: 0.02, f(s) { s.clack(1150, 0, 0.5, { d: 0.035 }); s.o('sine', 620, 0, 0.07, 0.5, { to: 420 }); } },
  ui_back: { d: 0.16, lv: -27, jit: 0.02, f(s) { s.clack(820, 0, 0.5, { d: 0.04 }); s.o('sine', 440, 0.01, 0.1, 0.5, { to: 240 }); } },

  // ---------------- guns: crack, bark (400-1800Hz for phones), falling body, sub, action, tail
  shot_sword: { d: 0.62, n: 4, lv: -12, max: 2, f(s) { s.n('bandpass', 230, 0.01, 0.46, 2.8, { to: 1150, tt: 0.17, a: 0.14, q: 0.9 }); s.n('lowpass', 460, 0.01, 0.44, 1.7, { to: 150, a: 0.13 }); s.n('highpass', 3600, 0.12, 0.18, 0.3, { a: 0.05 }); s.o('sine', 105, 0.02, 0.4, 1.1, { to: 55 }); s.o('triangle', 990, 0.14, 0.4, 0.1); } },
  // ---------------- The Sharp: paper, snap, table thump
  shot_flick: { d: 0.22, n: 4, lv: -15, max: 4, f(s) { s.n('bandpass', 1500, 0, 0.12, 2.2, { to: 4200, tt: 0.08, q: 1.1 }); s.clack(1500, 0, 0.7, { d: 0.03 }); s.n('highpass', 5000, 0.02, 0.08, 0.6); s.o('triangle', 520, 0, 0.07, 0.5, { to: 240 }); } },
  shot_riffle: { d: 0.34, n: 4, lv: -13.5, max: 3, f(s) { for (let i = 0; i < 4; i++) { s.n('bandpass', 1700 + i * 380, i * 0.022, 0.09, 1.9, { to: 3800, tt: 0.07, q: 1.2 }); s.clack(1300 + i * 160, i * 0.022, 0.6, { d: 0.03 }); } s.sub(150, 70, 0, 0.1, 0.7); } },
  shot_stud: { d: 0.5, n: 3, lv: -13, max: 3, f(s) { s.n('bandpass', 700, 0, 0.34, 2.4, { to: 2400, tt: 0.16, a: 0.03, q: 1.3 }); s.clack(1000, 0, 0.8, { d: 0.04 }); s.o('sine', 820, 0.02, 0.3, 0.25, { to: 1240, vib: 40, vr: 24 }); } },
  cards_deal: { d: 0.42, n: 3, lv: -16, max: 2, f(s) { for (let i = 0; i < 6; i++) { s.n('bandpass', 1500 + i * 220, i * 0.045, 0.05, 1.9, { q: 1.6, a: 0.004 }); s.clack(1100 + i * 110, i * 0.045, 0.5, { d: 0.025 }); } } },
  cards_play: { d: 0.6, lv: -11, max: 2, duck: 0.12, f(s) { s.n('bandpass', 500, 0, 0.2, 2, { to: 2600, tt: 0.14, a: 0.05, q: 1 }); s.clack(620, 0.05, 1, { d: 0.06 }); s.sub(140, 60, 0.05, 0.18, 1.2); [67, 74, 79].forEach((m, i) => s.o('triangle', mtof(m), 0.06 + i * 0.035, 0.3, 0.4)); } },
  cards_made: { d: 0.4, lv: -18, max: 2, f(s) { s.bell(mtof(81), 0, 0.34, 0.6); s.bell(mtof(86), 0.05, 0.32, 0.5); s.clack(1400, 0, 0.4, { d: 0.025 }); } },
  cards_hit: { d: 0.16, n: 4, lv: -18, max: 4, f(s) { s.n('bandpass', 2600, 0, 0.05, 2, { q: 1.2 }); s.o('triangle', 420, 0, 0.09, 0.8, { to: 180 }); } },
  cards_catch: { d: 0.16, n: 2, lv: -19, max: 2, f(s) { s.clack(900, 0, 0.8, { d: 0.04 }); s.n('bandpass', 1300, 0, 0.05, 1.5, { q: 1.4 }); } },
  cards_slam: { d: 0.6, n: 3, lv: -10, max: 3, duck: 0.15, f(s) { s.sub(130, 38, 0, 0.32, 1.5); s.n('bandpass', 900, 0, 0.1, 2.2, { to: 300, q: 0.8 }); s.n('highpass', 3000, 0, 0.04, 1); s.clack(480, 0, 1, { d: 0.07 }); } },
  // ---------------- end The Sharp
  sparkle: { d: 0.5, n: 2, lv: -21, max: 2, f(s) { s.bell(mtof(96), 0, 0.3, 0.6); s.bell(mtof(101), 0.04, 0.4, 0.5); s.n('highpass', 6000, 0, 0.05, 0.7); } }, // ice
  sword_hit: { d: 0.7, n: 3, lv: -9, max: 3, duck: 0.1, f(s) { s.sub(165, 42, 0, 0.3, 1.5); s.n('lowpass', 1100, 0, 0.18, 2.4, { to: 200 }); s.n('bandpass', 2100, 0, 0.06, 2, { q: 1.1 }); s.clack(430, 0, 0.8, { d: 0.09 }); s.o('triangle', 587, 0.004, 0.5, 0.42, { to: 570 }); s.o('sine', 1433, 0.004, 0.36, 0.2); } },
  shot_snake: { d: 0.75, n: 3, lv: -10, max: 3, wet: 1, dr: 2.2, duck: 0.12, f(s) {
    for (const [t, v] of [[0, 1], [0.013, 0.8]]) { s.n('highpass', 3200, t, 0.018, 1.1 * v); s.n('bandpass', 1500, t, 0.09, 2.2 * v, { to: 520, q: 0.9 }); }
    s.o('triangle', 620, 0, 0.13, 1.2, { to: 95, tt: 0.07 }); s.o('sawtooth', 330, 0, 0.09, 0.5, { to: 110, lp: 1800 });
    s.sub(170, 48, 0, 0.24, 1.3); s.n('lowpass', 1500, 0.02, 0.5, 0.42, { to: 260 }); s.n('bandpass', 750, 0.085, 0.3, 0.3, { q: 0.8 });
    s.clack(1900, 0.1, 0.07); s.o('sine', mtof(100), 0.005, 0.28, 0.05); } },
  shot_penny: { d: 0.3, n: 3, lv: -15, max: 4, gap: 0.03, wet: 0, dr: 1.8, duck: 0.05, f(s) {
    s.n('highpass', 3800, 0, 0.012, 0.9); s.n('bandpass', 1750, 0, 0.055, 2.1, { to: 700, q: 1 }); s.o('square', 460, 0, 0.05, 0.42, { to: 130, lp: 2200 });
    s.sub(190, 70, 0, 0.09, 0.9); s.n('lowpass', 1400, 0.01, 0.2, 0.2, { to: 300 }); s.coin(0.012, 0.06, { f: 3300, d: 0.09 }); s.clack(2400, 0.035, 0.06, { d: 0.02 }); } },
  shot_double: { d: 1.1, n: 3, lv: -8, max: 2, wet: 1, dr: 2.8, duck: 0.2, f(s) {
    s.n('highpass', 2600, 0, 0.03, 1); s.n('bandpass', 1100, 0, 0.16, 2.6, { to: 330, q: 0.7 }); s.n('bandpass', 600, 0.012, 0.22, 1.7, { q: 0.7 });
    s.o('triangle', 430, 0, 0.2, 1.4, { to: 62, tt: 0.1 }); s.sub(140, 38, 0, 0.36, 1.6); s.n('lowpass', 1300, 0.03, 0.85, 0.6, { to: 170 });
    s.clack(780, 0.27, 0.2, { d: 0.08 }); s.clack(1050, 0.39, 0.22, { d: 0.07 }); } },
  shot_black: { d: 0.5, n: 3, lv: -12.5, max: 4, gap: 0.04, wet: 1, dr: 2.2, duck: 0.08, f(s) {
    s.n('highpass', 3000, 0, 0.016, 1.1); s.n('bandpass', 1350, 0, 0.075, 2.3, { to: 560, q: 1 }); s.o('sawtooth', 410, 0, 0.07, 0.7, { to: 105, lp: 2400 });
    s.sub(180, 55, 0, 0.15, 1.2); s.n('lowpass', 1700, 0.01, 0.34, 0.33, { to: 280 }); s.clack(1700, 0.05, 0.08, { d: 0.03 }); } },
  shot_roller: { d: 1.5, n: 2, lv: -8.5, max: 2, wet: 2, dr: 2, duck: 0.25, f(s) {
    s.n('highpass', 2500, 0, 0.03, 1.2); s.o('sawtooth', 3200, 0, 0.24, 0.75, { to: 110, tt: 0.13, lp: 6000 }); s.o('square', 1600, 0, 0.2, 0.35, { to: 82, tt: 0.16, fm: 1.5, fi: 2, lp: 4500 });
    s.n('bandpass', 1300, 0, 0.18, 2, { to: 380, q: 0.8 }); s.sub(160, 41, 0, 0.45, 1.6); s.o('triangle', 520, 0, 0.17, 1, { to: 82 });
    for (const [m, p] of [[76, -0.5], [83, 0.5], [88, 0]]) s.o('sine', mtof(m), 0.04, 1.35, 0.1, { fm: 3.01, fi: 0.7, vib: 14, vr: 7, pan: p });
    s.n('bandpass', 4200, 0.03, 0.9, 0.35, { to: 700, q: 2.5 }); } },
  shot_craps: { d: 0.7, n: 3, lv: -11.5, max: 3, wet: 1, dr: 1.8, duck: 0.12, f(s) {
    s.o('sine', 720, 0, 0.17, 1.6, { to: 150, tt: 0.075 }); s.o('triangle', 360, 0, 0.2, 0.9, { to: 82, tt: 0.1 }); s.n('bandpass', 620, 0, 0.12, 2.4, { q: 2.2, to: 380 });
    s.n('highpass', 2400, 0, 0.014, 0.8); s.sub(130, 45, 0, 0.25, 1.1); s.n('bandpass', 1500, 0.02, 0.35, 0.35, { to: 400, q: 1.4 });
    for (let i = 0; i < 4; i++) s.clack(s.rnd(1700, 2700), 0.09 + i * s.rnd(0.035, 0.05), 0.13 - i * 0.02, { d: 0.025 }); } },
  dry: { d: 0.16, n: 2, lv: -23, f(s) { s.clack(1500, 0, 0.6, { d: 0.03 }); s.clack(950, 0.045, 0.45, { d: 0.05 }); } },

  // ---------------- reels
  reel_spin: { d: 0.15, n: 3, lv: -27, max: 3, gap: 0.04, jit: 0.02, f(s) {
    for (let i = 0; i < 4; i++) { s.clack(1500 + (i % 2) * 260, i * 0.03, 0.3, { d: 0.018, q: 6 }); s.o('triangle', 260 + 30 * (i % 2), i * 0.03, 0.026, 0.25); }
    s.n('bandpass', 900, 0, 0.13, 0.35, { a: 0.03, h: 0.05, q: 1.5 }); } },
  reel_stop: { d: 0.62, n: 2, lv: -13.5, base: 67, max: 3, wet: 1, dr: 1.7, duck: 0.12, f(s) {
    s.n('highpass', 3000, 0, 0.009, 1.1); s.n('bandpass', 760, 0, 0.06, 3, { q: 2.4 }); s.o('triangle', 300, 0, 0.12, 1.3, { to: 98, tt: 0.05 }); s.sub(150, 65, 0, 0.17, 1.1);
    s.clack(1250, 0.032, 0.35, { d: 0.05 }); // the pawl drops in just after the drum lands
    const f = mtof(67); s.o('triangle', f, 0.004, 0.26, 0.5); s.bell(f * 2, 0.006, 0.5, 0.3); s.o('square', f, 0.004, 0.09, 0.13, { lp: 3000 }); } },
  reel_perfect: { d: 0.8, lv: -14, base: G5, max: 3, wet: 1, f(s) {
    s.n('highpass', 5000, 0, 0.02, 0.6); s.clack(1600, 0, 0.3);
    s.bell(mtof(86), 0, 0.3, 0.5); s.bell(mtof(91), 0.055, 0.7, 0.75); s.o('triangle', mtof(79), 0, 0.2, 0.5); s.o('triangle', mtof(83), 0.055, 0.3, 0.45);
    s.n('bandpass', 5000, 0.05, 0.35, 0.35, { to: 9500, a: 0.05, q: 2 }); } },
  mag_ready: { d: 0.4, n: 2, lv: -16, wet: 1, dr: 1.4, f(s) { s.clack(620, 0, 0.6, { d: 0.05 }); s.n('bandpass', 1800, 0.03, 0.07, 0.5, { to: 3200, q: 2, a: 0.03 }); s.clack(1150, 0.095, 0.9, { d: 0.07 }); s.sub(190, 80, 0.095, 0.1, 0.8); s.bell(mtof(83), 0.1, 0.25, 0.1); } },

  // ---------------- wins. Reels say G, B, D; pair answers, jackpot resolves, mega throws a party
  pair: { d: 1.0, lv: -13, base: G5, max: 2, wet: 1, duck: 0.25, f(s) {
    s.o('triangle', mtof(55), 0, 0.3, 0.6); s.sub(140, 70, 0, 0.14, 0.6);
    for (const [m, t, v] of [[79, 0, 0.6], [83, 0.07, 0.65], [86, 0.14, 0.95]]) { s.bell(mtof(m), t, t > 0.1 ? 0.8 : 0.35, v); s.o('triangle', mtof(m), t, t > 0.1 ? 0.4 : 0.14, v * 0.6); s.o('square', mtof(m), t, 0.07, v * 0.13, { lp: 4000 }); }
    s.bell(mtof(91), 0.21, 0.6, 0.25); s.coins(0.16, 0.3, 5, 0.1); } },
  jackpot: { d: 2.3, ch: 2, lv: -9, base: G5, max: 1, wet: 2, dr: 1.4, duck: 0.6, dt: 1.3, f(s) {
    s.sub(150, 45, 0, 0.4, 1.3); s.n('lowpass', 3000, 0, 0.35, 0.5, { to: 300 }); s.n('highpass', 6000, 0, 1.1, 0.3); // hit + crash
    s.brass([55, 62, 67, 71], 0, 0.17, 0.34); s.brass([57, 64, 69, 72], 0.2, 0.14, 0.32); s.brass([59, 62, 67, 71, 76], 0.36, 0.95, 0.44, { vib: 14 }); // G, Am, G6
    s.sub(110, 49, 0.36, 0.45, 1.1); s.o('triangle', mtof(43), 0.36, 0.8, 0.7);
    [79, 81, 83, 86, 88, 91, 93, 95, 98].forEach((m, i) => { const t = 0.02 + i * 0.05; s.bell(mtof(m), t, i > 7 ? 1.2 : 0.3, 0.24 + i * 0.018, { pan: (i % 2 ? 0.5 : -0.5) }); s.o('square', mtof(m - 12), t, 0.08, 0.07, { lp: 3500 }); });
    for (let i = 0; i < 18; i++) s.bell(mtof(91), 0.45 + i * 0.062, 0.14, 0.17 * (1 - i / 24), { p: [[1, 1, 1], [1.5, 0.7, 0.8], [2.7, 0.5, 0.5]], pan: 0.25 }); // the slot machine's own bell
    s.coins(0.4, 1.4, 30, 0.13); } },
  mega: { d: 4.4, ch: 2, lv: -7.5, base: 81, lift: 1, max: 1, wet: 2, dr: 1.5, duck: 0.85, dt: 2.6, f(s) {
    s.sub(160, 36, 0, 0.9, 1.6); s.n('lowpass', 4500, 0, 0.8, 0.7, { to: 200 }); s.n('highpass', 5500, 0, 1.6, 0.35);
    s.bell(mtof(67), 0, 1.2, 0.5); s.brass([55, 62, 67, 74], 0, 0.26, 0.4);
    PENT.forEach((m, i) => { const t = 0.08 + i * 0.052; s.bell(mtof(m), t, 0.35, 0.2 + i * 0.008, { pan: Math.sin(i * 1.3) * 0.7 }); s.o('sawtooth', mtof(m - 12), t, 0.09, 0.08, { lp: 3500 }); });
    s.n('bandpass', 500, 0.1, 0.85, 0.7, { to: 6000, a: 0.75, q: 1.8 }); // riser
    s.brass([60, 64, 67, 71], 0.92, 0.2, 0.42); s.brass([60, 64, 67, 71], 1.16, 0.12, 0.36); s.brass([62, 66, 69, 74], 1.32, 0.3, 0.46); // C, C, D ...
    s.sub(120, 65, 0.92, 0.25, 1); s.sub(130, 73, 1.32, 0.25, 1);
    s.sub(150, 40, 1.68, 0.9, 1.6); s.n('highpass', 5000, 1.68, 2, 0.42, { pan: 0.3 }); s.n('lowpass', 3500, 1.68, 0.5, 0.5, { to: 250 });
    s.brass([55, 62, 67, 71, 74, 79], 1.68, 1.9, 0.62, { hold: 0.6, vib: 18, lp1: 4600 }); s.o('triangle', mtof(43), 1.68, 1.6, 0.9); // G, held
    [83, 86, 91, 88, 86, 91, 95, 91, 86, 91, 95, 98, 95, 98, 100, 103].forEach((m, i) => s.bell(mtof(m), 1.7 + i * 0.104, i > 14 ? 1.1 : 0.4, 0.22, { pan: i % 2 ? 0.6 : -0.6 }));
    for (let i = 0; i < 38; i++) s.bell(mtof(91), 0.95 + i * 0.062, 0.14, 0.12 * (1 - i / 60), { p: [[1, 1, 1], [1.5, 0.7, 0.8], [2.7, 0.5, 0.5]], pan: -0.3 });
    s.coins(1.2, 2.8, 64, 0.13); } },

  // ---------------- combat feedback
  hit: { d: 0.12, n: 3, lv: -20, max: 4, gap: 0.025, f(s) { s.n('bandpass', 1900, 0, 0.03, 2, { q: 1.5 }); s.clack(1300, 0, 0.5, { d: 0.03 }); s.o('triangle', 760, 0, 0.05, 0.7, { to: 330 }); } },
  crit: { d: 0.32, n: 2, lv: -16, base: 83, max: 3, gap: 0.03, f(s) { s.n('bandpass', 2200, 0, 0.03, 2, { q: 1.2 }); s.o('triangle', 700, 0, 0.07, 0.8, { to: 220 }); s.bell(mtof(83), 0, 0.26, 0.6); s.bell(mtof(88), 0.022, 0.26, 0.45); } },
  headshot: { d: 0.42, n: 2, lv: -14, base: 86, max: 3, gap: 0.03, dr: 1.5, wet: 1, f(s) { s.n('highpass', 2500, 0, 0.012, 1.2); s.n('bandpass', 950, 0, 0.05, 3, { q: 2 }); s.o('triangle', 520, 0, 0.09, 1.2, { to: 130 }); s.bell(mtof(86), 0.004, 0.4, 0.75); s.o('square', mtof(86), 0.004, 0.05, 0.16); } },
  kill: { d: 0.5, n: 3, lv: -13.5, max: 3, gap: 0.04, wet: 1, dr: 1.8, f(s) {
    s.n('bandpass', 850, 0, 0.09, 2.6, { to: 380, q: 1.2 }); s.o('triangle', 260, 0, 0.14, 1.4, { to: 640, tt: 0.05 }); s.sub(170, 50, 0, 0.2, 1.3); s.n('highpass', 3000, 0, 0.02, 0.8);
    for (let i = 0; i < 5; i++) s.clack(s.rnd(2100, 3600), 0.05 + i * 0.035 + s.rnd(0, 0.015), 0.22 - i * 0.03, { d: 0.03 }); } },
  kill_combo: { d: 0.7, n: 2, lv: -13.5, base: 67, max: 3, gap: 0.04, wet: 1, dr: 1.4, f(s) {
    s.sub(180, 60, 0, 0.14, 1); s.n('bandpass', 1100, 0, 0.04, 1.8, { q: 1.2 });
    s.o('sawtooth', mtof(67), 0, 0.2, 0.34, { lp: 900, lpTo: 3600, lpT: 0.05 }); s.o('sawtooth', mtof(74), 0.045, 0.24, 0.34, { lp: 900, lpTo: 3600, lpT: 0.05 }); s.bell(mtof(79), 0.045, 0.6, 0.45); s.bell(mtof(86), 0.09, 0.5, 0.25); } },
  chip: { d: 0.3, n: 3, lv: -19.5, base: G5, max: 5, gap: 0.028, f(s) {
    s.clack(3100, 0, 0.45, { d: 0.022, q: 14 }); s.clack(3900, 0.026, 0.25, { d: 0.018, q: 14 }); s.bell(mtof(79), 0, 0.26, 0.4); s.o('triangle', mtof(79), 0, 0.09, 0.35); } },
  chip_burst: { d: 0.75, n: 2, lv: -15, max: 3, gap: 0.05, wet: 1, f(s) { for (let i = 0; i < 12; i++) { const t = 0.42 * Math.pow(i / 12, 1.3) + s.rnd(0, 0.02); s.clack(s.rnd(2500, 4300), t, s.rnd(0.25, 0.6), { d: 0.03, q: 13 }); } s.coins(0, 0.4, 8, 0.2); s.o('triangle', 330, 0, 0.09, 0.7, { to: 150 }); } },
  hurt: { d: 0.45, n: 3, lv: -11.5, max: 2, gap: 0.08, dr: 2, duck: 0.25, f(s) { s.o('triangle', 340, 0, 0.18, 1.5, { to: 88, tt: 0.08 }); s.n('bandpass', 620, 0, 0.1, 2.6, { to: 300, q: 1.2 }); s.sub(130, 45, 0, 0.28, 1.4); s.n('highpass', 2000, 0, 0.014, 0.8); s.o('sawtooth', 233, 0.01, 0.22, 0.35, { to: 165, lp: 1400 }); s.o('sawtooth', 247, 0.01, 0.22, 0.35, { to: 174, lp: 1400 }); } },
  death: { d: 2.2, ch: 2, lv: -10, max: 1, wet: 2, dr: 1.6, duck: 0.7, dt: 1.4, jit: 0, f(s) {
    s.sub(150, 32, 0, 0.9, 1.6); s.n('bandpass', 700, 0, 0.3, 2, { to: 200, q: 0.8 });
    [[64, 0], [63, 0.24], [62, 0.48], [61, 0.72]].forEach(([m, t], i) => s.o('sawtooth', mtof(m), t, i > 2 ? 1.2 : 0.23, 0.5, { h: i > 2 ? 0.5 : 0.12, a: 0.02, to: i > 2 ? mtof(m - 5) : undefined, tt: 1.2, lp: 1500, vib: i > 2 ? 50 : 0, vr: 6 })); // sad trombone
    s.brass([40, 46], 0.72, 1.1, 0.3); s.coins(0.1, 1.2, 12, 0.08); } },

  // ---------------- movement
  dash: { d: 0.36, n: 3, lv: -18, max: 2, f(s) { s.n('bandpass', 500, 0, 0.3, 2, { to: 2600, tt: 0.11, a: 0.03, q: 1.3 }); s.n('highpass', 3500, 0.02, 0.16, 0.35, { a: 0.03 }); s.o('sine', 210, 0, 0.16, 0.7, { to: 480 }); } },
  jump: { d: 0.2, n: 3, lv: -23, max: 2, f(s) { s.o('triangle', 210, 0, 0.12, 0.9, { to: 460 }); s.n('bandpass', 900, 0, 0.09, 0.9, { to: 1800, q: 1.2, a: 0.01 }); } },
  land: { d: 0.24, n: 3, lv: -21, max: 2, f(s) { s.sub(170, 60, 0, 0.13, 1.4); s.n('bandpass', 480, 0, 0.08, 2, { q: 1 }); s.n('lowpass', 1800, 0, 0.12, 0.35); } },
  step: { d: 0.11, n: 4, lv: -32, max: 2, gap: 0.08, f(s) { s.n('bandpass', s.rnd(380, 560), 0, 0.06, 2, { q: 1.2 }); s.n('lowpass', 2400, 0.004, 0.07, 0.3, { a: 0.01 }); s.sub(150, 80, 0, 0.05, 0.5); } },
  pad: { d: 0.6, n: 2, lv: -15.5, max: 2, wet: 1, f(s) { s.o('sine', 170, 0, 0.45, 1.3, { to: 720, tt: 0.17, vib: 110, vr: 17, vt: 0.05 }); s.o('triangle', 340, 0, 0.2, 0.4, { to: 1300 }); s.n('bandpass', 700, 0, 0.06, 2, { q: 1 }); s.sub(140, 70, 0, 0.1, 1); } },

  // ---------------- effects and world
  drink: { d: 0.95, lv: -17, base: 74, max: 2, wet: 1, f(s) { s.coin(0, 0.25, { f: 3400, d: 0.3 }); s.coin(0.06, 0.18, { f: 3900, d: 0.25 }); for (let i = 0; i < 3; i++) s.o('sine', 300 + i * 40, 0.1 + i * 0.11, 0.075, 1, { to: 620 + i * 60 }); [74, 79, 83, 86].forEach((m, i) => s.o('sine', mtof(m), 0.42 + i * 0.045, 0.4, 0.34, { fm: 2, fi: 0.6, fd: 0.1 })); } },
  burn: { d: 0.5, n: 3, lv: -20, max: 3, gap: 0.06, f(s) { s.n('bandpass', 600, 0, 0.42, 1.8, { to: 1500, tt: 0.1, a: 0.03, q: 0.8 }); for (let i = 0; i < 9; i++) s.n('highpass', 2500, s.rnd(0.02, 0.36), 0.008, s.rnd(0.3, 0.9)); } },
  shock: { d: 0.34, n: 3, lv: -17, max: 3, gap: 0.05, f(s) { let t = 0; while (t < 0.22) { s.o('sawtooth', s.rnd(500, 2600), t, 0.022, 0.6, { fm: 0.37, fi: 4, hp: 400 }); t += s.rnd(0.008, 0.028); } s.n('highpass', 3500, 0, 0.12, 0.6); s.o('square', 110, 0, 0.2, 0.4, { hp: 300 }); } },
  explode: { d: 1.4, n: 3, lv: -8.5, max: 3, gap: 0.06, wet: 1, dr: 2.6, duck: 0.3, f(s) {
    s.n('highpass', 2000, 0, 0.03, 1.2); s.n('bandpass', 900, 0, 0.3, 2.6, { to: 240, q: 0.6 }); s.o('triangle', 300, 0, 0.3, 1.3, { to: 48, tt: 0.14 }); s.sub(110, 32, 0, 0.6, 1.7); s.n('lowpass', 1800, 0.03, 1.2, 0.85, { to: 130 });
    for (let i = 0; i < 8; i++) s.clack(s.rnd(900, 2600), s.rnd(0.15, 0.75), s.rnd(0.05, 0.16), { d: 0.04 }); } },
  ricochet: { d: 0.45, n: 3, lv: -20, max: 3, gap: 0.05, wet: 1, f(s) { const f = s.rnd(2300, 3100); s.clack(2300, 0, 0.5, { d: 0.02 }); s.o('sine', f, 0, 0.4, 0.6, { to: f * 0.42, fm: 1.41, fi: 0.5 }); s.n('bandpass', f, 0, 0.3, 0.8, { to: f * 0.45, q: 12 }); } },
  dice_roll: { d: 0.75, n: 3, lv: -18, max: 2, wet: 1, f(s) { let t = 0; for (let i = 0; i < 11; i++) { s.clack(s.rnd(1300, 2500), t, 0.65 - i * 0.045, { d: 0.03, q: 11 }); s.o('sine', s.rnd(380, 560), t, 0.03, 0.4); t += 0.03 + i * 0.007 + s.rnd(0, 0.02); } } },
  wheel_tick: { d: 0.09, n: 3, lv: -22, max: 4, gap: 0.015, jit: 0.03, f(s) { s.clack(1950, 0, 0.8, { d: 0.028, q: 12 }); s.o('triangle', 780, 0, 0.03, 0.5); } },
  wheel_win: { d: 1.5, lv: -13.5, base: G5, max: 1, wet: 2, duck: 0.3, f(s) { s.clack(1500, 0, 0.6); s.clack(1750, 0.07, 0.35); [[74, 0.1], [79, 0.19], [83, 0.28], [86, 0.37]].forEach(([m, t], i) => { s.bell(mtof(m), t, i > 2 ? 1.1 : 0.4, 0.5); s.o('triangle', mtof(m), t, i > 2 ? 0.5 : 0.12, 0.35); }); s.brass([62, 67, 71], 0.37, 0.4, 0.25); } },

  // ---------------- cards
  card_deal: { d: 0.17, n: 4, lv: -22, max: 5, jit: 0.05, f(s) { s.n('bandpass', 1900, 0, 0.1, 1.6, { to: 4200, a: 0.025, q: 1.1 }); s.clack(1000, 0.065, 0.45, { d: 0.03, q: 3 }); } },
  card_flip: { d: 0.18, n: 3, lv: -21, max: 4, f(s) { s.n('highpass', 2500, 0, 0.05, 0.5, { a: 0.02 }); s.n('bandpass', 1500, 0.045, 0.03, 2.4, { q: 1.4 }); s.o('triangle', 420, 0.045, 0.05, 0.6, { to: 220 }); } },
  card_pick: { d: 0.5, lv: -17, base: G5, max: 2, wet: 1, f(s) { s.n('bandpass', 1300, 0, 0.04, 2, { q: 1.3 }); s.sub(200, 90, 0, 0.09, 0.8); s.o('triangle', mtof(74), 0.01, 0.14, 0.5); s.bell(mtof(79), 0.06, 0.42, 0.5); } },
  hand_up: { d: 1.5, ch: 2, lv: -12, base: G5, max: 1, wet: 2, duck: 0.35, f(s) { [67, 71, 74, 79, 83, 86].forEach((m, i) => { const t = i * 0.062, l = i > 4; s.o('sine', mtof(m), t, l ? 1.1 : 0.5, 0.5, { fm: 1, fi: 1.1, fd: 0.2, pan: i % 2 ? 0.4 : -0.4 }); s.bell(mtof(m + 12), t, l ? 1.1 : 0.3, 0.24, { pan: i % 2 ? -0.4 : 0.4 }); }); s.brass([55, 62, 67, 71], 0.31, 0.55, 0.3); s.sub(120, 49, 0.31, 0.25, 0.8); s.n('highpass', 6000, 0.31, 0.7, 0.16); } },

  // ---------------- shop
  buy: { d: 0.95, lv: -14, base: G5, max: 2, wet: 1, f(s) { s.clack(700, 0, 0.7); s.n('bandpass', 1500, 0.03, 0.09, 0.8, { to: 2800, a: 0.03, q: 1.5 }); s.sub(170, 80, 0.1, 0.1, 0.9); s.clack(1000, 0.1, 0.6); s.bell(mtof(91), 0.11, 0.8, 0.6); s.bell(mtof(86), 0.11, 0.6, 0.4); s.coins(0.16, 0.35, 6, 0.16); } },
  deny: { d: 0.36, lv: -19, max: 1, jit: 0, f(s) { for (const t of [0, 0.13]) { s.o('square', mtof(52), t, 0.12, 0.6, { h: 0.06, lp: 1300 }); s.o('square', mtof(46), t, 0.12, 0.6, { h: 0.06, lp: 1300 }); } } },
  dip_open: { d: 1.5, lv: -15, base: 74, max: 1, wet: 1, duck: 0.3, f(s) { for (let i = 0; i < 7; i++) s.clack(900 + i * 60, i * 0.085, 0.5, { d: 0.04 }); s.n('bandpass', 400, 0.1, 1.1, 1.2, { to: 3500, a: 0.95, q: 2 }); for (let i = 0; i < 12; i++) s.o('triangle', mtof(PENT[i]), 0.35 + i * 0.062, 0.12, 0.15 + i * 0.02); s.o('sine', 500, 1.12, 0.2, 1.4, { to: 170 }); s.n('bandpass', 1100, 1.12, 0.07, 2.4, { q: 1.2 }); } },
  dip_reveal: { d: 1.2, lv: -14, base: G5, max: 1, wet: 2, duck: 0.3, f(s) { s.n('bandpass', 1300, 0, 0.05, 1.8, { q: 1 }); [79, 83, 86].forEach((m, i) => s.bell(mtof(m), i * 0.05, 1, 0.4)); s.brass([62, 67, 71], 0, 0.35, 0.25); } },
  dip_legend: { d: 3.0, ch: 2, lv: -9.5, base: G5, max: 1, wet: 2, dr: 1.3, duck: 0.7, dt: 2, f(s) {
    s.sub(150, 38, 0, 0.7, 1.4); s.n('highpass', 5000, 0, 1.6, 0.35); s.brass([60, 64, 67, 71], 0, 0.24, 0.42); s.brass([62, 66, 69, 74], 0.28, 0.24, 0.44); s.brass([55, 62, 67, 71, 79], 0.58, 1.5, 0.55, { vib: 16 }); s.sub(130, 49, 0.58, 0.6, 1.3); s.o('triangle', mtof(43), 0.58, 1.2, 0.7);
    [79, 83, 86, 88, 91, 95, 98, 103].forEach((m, i) => s.bell(mtof(m), 0.6 + i * 0.075, i > 6 ? 1.4 : 0.5, 0.26, { pan: i % 2 ? 0.6 : -0.6 })); s.coins(0.6, 1.6, 22, 0.1); } },

  // ---------------- match flow
  wave_start: { d: 1.2, ch: 2, lv: -12.5, base: 67, max: 1, wet: 2, dr: 1.3, duck: 0.4, f(s) { s.sub(130, 48, 0, 0.35, 1.3); s.brass([52, 59, 62, 67], 0, 0.13, 0.5); s.brass([52, 59, 62, 67], 0.19, 0.1, 0.42); s.brass([57, 61, 67, 71], 0.31, 0.55, 0.55); s.sub(150, 55, 0.31, 0.3, 1.1); s.n('highpass', 5500, 0.31, 0.7, 0.3); } }, // Em7, A9
  wave_clear: { d: 1.9, ch: 2, lv: -11.5, base: 67, max: 1, wet: 2, dr: 1.2, duck: 0.5, dt: 1, f(s) { s.brass([60, 64, 67], 0, 0.16, 0.42); s.brass([62, 66, 69], 0.19, 0.16, 0.42); s.brass([59, 62, 67, 74], 0.38, 0.95, 0.5, { vib: 14 }); s.sub(130, 49, 0.38, 0.4, 1.1); [79, 83, 86, 91, 95].forEach((m, i) => s.bell(mtof(m), 0.38 + i * 0.07, i > 3 ? 1.1 : 0.4, 0.3, { pan: i % 2 ? 0.5 : -0.5 })); s.n('highpass', 6000, 0.38, 0.9, 0.22); } },
  cashout: { d: 2.4, ch: 2, lv: -10.5, base: G5, max: 1, wet: 2, dr: 1.2, duck: 0.6, dt: 1.4, f(s) { s.clack(700, 0, 0.8); s.sub(170, 70, 0.08, 0.15, 1); s.bell(mtof(91), 0.09, 1, 0.6); s.bell(mtof(95), 0.09, 0.9, 0.4); s.coins(0.15, 1.7, 48, 0.24); [67, 71, 74, 79, 83, 86, 91].forEach((m, i) => s.o('triangle', mtof(m), 0.3 + i * 0.09, 0.25, 0.32)); s.brass([55, 62, 67, 71], 0.93, 0.8, 0.45); s.bell(mtof(98), 0.93, 1.2, 0.4); s.sub(120, 49, 0.93, 0.35, 1); } },
  lose: { d: 1.9, lv: -13.5, base: 64, max: 1, wet: 2, duck: 0.6, dt: 1.2, f(s) { [[67, 64, 59], [66, 62, 57], [64, 59, 55]].forEach((c, i) => c.forEach((m) => s.o('sine', mtof(m), i * 0.27, i > 1 ? 1.2 : 0.4, 0.4, { fm: 1, fi: 0.9, fd: 0.3, vib: 12, vr: 5 }))); s.o('triangle', mtof(40), 0.54, 0.9, 0.8); s.sub(120, 60, 0.54, 0.2, 0.8); } },
  boss_intro: { d: 3.0, ch: 2, lv: -9, max: 1, jit: 0, wet: 2, dr: 1.8, duck: 0.6, dt: 2, f(s) { [[0, 40], [0.42, 41], [0.84, 46]].forEach(([t, m], i) => { const l = i > 1 ? 1.9 : 0.4; s.sub(140, 38, t, 0.5, 1.5); s.n('bandpass', 500, t, 0.2, 1.4, { q: 0.8 }); s.brass([m, m + 7, m + 12, m + 18], t, l, 0.6, { lp1: 2600 }); s.o('sawtooth', mtof(m), t, l, 0.35, { h: l * 0.5, lp: 900 }); }); s.n('highpass', 4000, 0.84, 1.8, 0.3); s.bell(mtof(52), 0.84, 2, 0.5); } },
  boss_roar: { d: 1.6, n: 2, lv: -9, max: 1, wet: 2, dr: 2.4, duck: 0.4, f(s) { s.vox(0, 1.45, [[0, 105], [0.2, 165], [1.4, 58]], [[0, 350, 800], [0.25, 780, 1250], [1.3, 330, 700]], 1.4, { growl: 27, sub: 0.9, breath: 0.5, a: 0.06 }); s.n('bandpass', 700, 0, 1.2, 0.9, { to: 300, a: 0.1, q: 0.8 }); s.sub(90, 38, 0, 1.1, 1, { a: 0.05 }); } },

  // ---------------- enemies
  enemy_card: { d: 0.32, n: 3, lv: -20, max: 4, f(s) { for (let i = 0; i < 5; i++) s.n('bandpass', 2300 + i * 230, i * 0.032, 0.035, 1.6 - i * 0.2, { q: 2, a: 0.006 }); s.n('bandpass', 1100, 0, 0.2, 1, { to: 2400, a: 0.03, q: 1.6 }); } },
  enemy_laser: { d: 0.4, n: 2, lv: -16, max: 3, wet: 1, dr: 1.3, f(s) { s.o('square', 1900, 0, 0.22, 0.6, { to: 240, tt: 0.12, lp: 5000 }); s.o('sawtooth', 1250, 0, 0.26, 0.5, { to: 160, tt: 0.15, fm: 2, fi: 1 }); s.n('bandpass', 2500, 0, 0.09, 1, { to: 800 }); } },
  enemy_charge_laser: { d: 0.95, lv: -20, max: 2, jit: 0.02, f(s) { s.o('sawtooth', 260, 0, 0.9, 0.5, { to: 1500, a: 0.5, h: 0.32, lp: 2600, vib: 70, vr: 19, vt: 0.7 }); s.o('sine', 520, 0, 0.9, 0.5, { to: 3000, a: 0.6, h: 0.22 }); } },
  enemy_slam: { d: 0.85, n: 2, lv: -10, max: 2, gap: 0.06, wet: 1, dr: 2.4, duck: 0.2, f(s) { s.o('triangle', 290, 0, 0.2, 1.5, { to: 58, tt: 0.09 }); s.sub(120, 34, 0, 0.5, 1.6); s.n('bandpass', 560, 0, 0.2, 2.4, { q: 0.8, to: 240 }); s.clack(700, 0.004, 0.6, { d: 0.12 }); for (let i = 0; i < 6; i++) s.clack(s.rnd(900, 2300), s.rnd(0.08, 0.4), 0.13, { d: 0.04 }); } },
  enemy_jump: { d: 0.36, n: 2, lv: -21, max: 3, f(s) { s.o('triangle', 190, 0, 0.28, 0.9, { to: 640, tt: 0.13, vib: 60, vr: 22 }); s.n('bandpass', 800, 0, 0.14, 1, { to: 1600, a: 0.02 }); } },
  enemy_tp: { d: 0.55, n: 2, lv: -18, max: 2, wet: 1, f(s) { s.n('bandpass', 700, 0, 0.18, 1.6, { to: 4000, a: 0.14, q: 2.5 }); s.n('bandpass', 1000, 0.17, 0.14, 2.2, { to: 420, q: 0.9 }); [88, 83, 76, 71].forEach((m, i) => s.bell(mtof(m), 0.17 + i * 0.035, 0.28, 0.3)); } },
  enemy_laugh: { d: 1.0, n: 2, lv: -16, max: 1, wet: 1, dr: 1.3, f(s) { let t = 0; for (let i = 0; i < 6; i++) { const f = (330 - i * 24) * s.rnd(0.96, 1.05); s.vox(t, 0.12, [[0, f * 1.25], [0.1, f * 0.85]], [[0, 850, 1500], [0.11, 650, 1200]], 1 - i * 0.08, { breath: 0.4 }); t += 0.14 + i * 0.006; } } },
  enemy_spawn: { d: 0.55, n: 3, lv: -21, max: 3, gap: 0.06, wet: 1, f(s) { s.o('sine', 170, 0, 0.32, 1.1, { to: 560, tt: 0.17 }); s.n('bandpass', 500, 0, 0.3, 1.2, { to: 1900, a: 0.13, q: 1.3 }); s.clack(1200, 0.18, 0.5); s.bell(mtof(76), 0.18, 0.3, 0.18); } },
  bandit_giggle: { d: 0.75, n: 3, lv: -17, max: 1, wet: 1, f(s) { let t = 0; for (let i = 0; i < 6; i++) { const f = (i % 2 ? 760 : 620) * s.rnd(0.96, 1.08); s.vox(t, 0.085, [[0, f], [0.07, f * 1.3]], [[0, 480, 2300], [0.08, 400, 2700]], 1, { breath: 0.12 }); s.coin(t, 0.1, { d: 0.06 }); t += s.rnd(0.09, 0.11); } } },
  bandit_escape: { d: 1.4, lv: -15.5, max: 1, jit: 0, wet: 1, duck: 0.2, f(s) { s.o('sine', 1500, 0, 0.85, 0.7, { to: 300, h: 0.4, vib: 25, vr: 9 }); s.o('triangle', 750, 0, 0.85, 0.3, { to: 150, h: 0.4 }); s.n('bandpass', 600, 0.75, 0.18, 2.4, { to: 250, q: 1 }); s.sub(150, 55, 0.78, 0.2, 1); s.coins(0.8, 0.45, 8, 0.18); } },
  warning: { d: 0.75, lv: -14, max: 1, gap: 0.3, jit: 0, wet: 0, duck: 0.15, f(s) { for (const t of [0, 0.32]) { s.o('square', mtof(76), t, 0.15, 0.4, { h: 0.1, lp: 3200, a: 0.004 }); s.o('square', mtof(82), t + 0.15, 0.16, 0.4, { h: 0.1, lp: 3200, a: 0.004 }); } } },
  // ==== BINGO HERO start
  shot_cage: { d: 0.5, n: 3, lv: -11, max: 3, wet: 1, dr: 1.8, duck: 0.08, f(s) { s.pop(0, 1.6, 190); s.sub(150, 52, 0, 0.16, 1.2); s.n('bandpass', 900, 0, 0.07, 1.8, { to: 380, q: 0.9 }); s.wood(79, 0.05, 0.35); s.wood(84, 0.1, 0.28); s.wood(76, 0.15, 0.2); } },
  shot_raffle: { d: 0.24, n: 4, lv: -16, max: 4, gap: 0.03, wet: 0, dr: 1.5, duck: 0.04, f(s) { s.pop(0, 1.1, s.rnd(280, 360)); s.sub(170, 70, 0, 0.08, 0.7); s.n('bandpass', 1500, 0, 0.03, 1.2, { q: 1 }); s.wood(91, 0.02, 0.2); } },
  shot_dauber: { d: 0.5, n: 3, lv: -14, max: 2, f(s) { s.n('bandpass', 260, 0.02, 0.4, 2.4, { to: 980, tt: 0.22, a: 0.16, q: 0.9 }); s.o('sine', 110, 0.02, 0.35, 0.9, { to: 70 }); } },
  dauber_hit: { d: 0.8, n: 3, lv: -8, max: 2, duck: 0.12, wet: 1, dr: 2, f(s) { s.sub(140, 38, 0, 0.34, 1.7); s.n('lowpass', 900, 0, 0.16, 2.2, { to: 160 }); s.n('bandpass', 520, 0.05, 0.22, 1.1, { to: 1500, q: 2.4 }); s.pop(0.1, 0.7, 210); } },
  b_tock: { d: 0.16, n: 4, lv: -18, max: 4, gap: 0.02, f(s) { s.wood(s.rnd(80, 86) | 0, 0, 0.9); s.o('sine', 720, 0, 0.05, 0.4, { to: 500 }); } },
  b_daub: { d: 0.4, n: 3, lv: -13, max: 3, f(s) { s.n('lowpass', 700, 0, 0.07, 1.8, { to: 200 }); s.pop(0.015, 0.9, 240); s.xyl(79, 0.04, 0.5, 0.25); } },
  b_line: { d: 1.0, lv: -11, max: 2, wet: 1, duck: 0.2, f(s) { [79, 83, 86].forEach((m, i) => { s.xyl(m, i * 0.075, 0.7, 0.4); }); s.bell(mtof(91), 0.22, 0.6, 0.5); s.bell(mtof(91), 0.34, 0.6, 0.35); } },
  b_call: { d: 1.5, lv: -9, max: 2, wet: 2, dr: 1.3, duck: 0.35, f(s) { s.sub(130, 42, 0, 0.5, 1.3); s.brass([67, 71, 74, 79], 0, 0.34, 0.5); s.brass([71, 74, 79, 83], 0.16, 0.5, 0.5); for (let i = 0; i < 5; i++) s.bell(mtof(86 + (i % 2) * 5), 0.1 + i * 0.09, 0.4, 0.3); } },
  b_late: { d: 0.9, lv: -13, max: 1, wet: 1, f(s) { s.whistle(900, 420, 0, 0.4, 0.4); s.bell(mtof(79), 0.3, 0.5, 0.4); } },
  b_full: { d: 2.4, lv: -8, max: 1, wet: 2, dr: 1.3, duck: 0.5, f(s) { s.sub(150, 34, 0, 0.9, 1.6); s.brass([55, 62, 67, 71, 74], 0, 0.3, 0.45); s.brass([59, 67, 71, 74, 79], 0.3, 0.9, 0.5); [67, 71, 74, 79, 83, 86, 91].forEach((m, i) => s.bell(mtof(m), 0.25 + i * 0.07, 0.9, 0.35)); s.coins(0.5, 1.4, 22, 0.2); s.cym(0.3, 1.2, 0.35); } },
  b_rack: { d: 1.0, n: 2, lv: -15, max: 1, f(s) { for (let i = 0; i < 14; i++) s.wood(74 + (s.rnd(0, 14) | 0), i * 0.06 + s.rnd(0, 0.02), s.rnd(0.3, 0.7)); for (let i = 0; i < 6; i++) s.n('bandpass', 2600, i * 0.14, 0.02, 0.6, { q: 2 }); } },
  b_duck: { d: 0.4, n: 2, lv: -14, max: 2, f(s) { s.honk(330, 0, 0.12, 0.8); s.honk(390, 0.15, 0.14, 0.8); } },
  // ==== BINGO HERO end
  _heart: { d: 0.5, lv: -22, max: 2, jit: 0.01, f(s) { for (const [t, v] of [[0, 1], [0.2, 0.7]]) { s.sub(120, 50, t, 0.17, 1.4 * v); s.o('triangle', 210, t, 0.09, 0.8 * v, { to: 95 }); s.n('bandpass', 320, t, 0.05, 1.2 * v, { q: 1.2 }); } } },
};

// ---------------- rubber-hose foley, layered over the weight above. Tonal bits stay on G A B D E.
function toon(name, fn, over) {
  const base = SFX[name].f;
  SFX[name].f = over && over.solo ? fn : (s) => { base(s); fn(s); };
  Object.assign(SFX[name], over);
}
// guns keep all their punch: only a small prop sound rides on the tail
toon('shot_snake', (s) => s.bonk(640, 0.11, 0.16));
toon('shot_penny', (s) => s.wood(98, 0.012, 0.16));
toon('shot_double', (s) => { s.cym(0, 0.5, 0.22); s.boing(180, 0.2, 0.4, 0.13); });
toon('shot_black', (s) => s.wood(93, 0.02, 0.22));
toon('shot_roller', (s) => { s.cym(0, 0.9, 0.2); s.whistle(1900, 420, 0.12, 0.7, 0.13); });
toon('shot_craps', (s) => s.pop(0, 0.9, 260));
toon('dry', (s) => s.wood(74, 0.02, 0.4));
toon('ui_tap', (s) => s.wood(86, 0, 0.7), { solo: true });
toon('ui_back', (s) => { s.wood(81, 0, 0.6); s.wood(74, 0.055, 0.7); }, { solo: true });
// reels: wooden ratchet, then a block on the clunk
toon('reel_spin', (s) => { for (let i = 0; i < 5; i++) { s.wood(i % 2 ? 88 : 84, i * 0.024, 0.32); s.n('bandpass', 2600, i * 0.024, 0.012, 0.9, { q: 4 }); } });
toon('reel_stop', (s) => { s.wood(79, 0, 0.9); s.xyl(91, 0.004, 0.3, 0.3); });
toon('reel_perfect', (s) => { [79, 83, 86, 91].forEach((m, i) => s.xyl(m, i * 0.022, 0.35, 0.3)); });
toon('mag_ready', (s) => s.wood(79, 0.095, 0.5));
// wins: xylophone doubling, drum roll and a pit-band cymbal
toon('pair', (s) => { [79, 83, 86].forEach((m, i) => s.xyl(m, i * 0.07, 0.5, 0.3)); s.wahT(74, 0.14, 0.34, 0.2); s.wahT(71, 0.14, 0.34, 0.2); });
toon('jackpot', (s) => { for (let i = 0; i < 9; i++) s.xyl([79, 81, 83, 86, 88, 91, 93, 95, 98][i], 0.02 + i * 0.05, 0.3, 0.3, { pan: i % 2 ? 0.4 : -0.4 }); s.cym(0.36, 1.2, 0.5); s.wahT(79, 0.36, 0.95, 0.4, { shake: 45 }); s.n('bandpass', 1900, 0, 0.36, 0.7, { a: 0.3, q: 0.7 }); s.whistle(520, 1568, 1.3, 0.5, 0.22); });
toon('mega', (s) => { PENT.forEach((m, i) => s.xyl(m, 0.08 + i * 0.052, 0.24, 0.3, { pan: i % 2 ? 0.4 : -0.4 })); for (let i = 0; i < 30; i++) s.n('bandpass', 1800, 0.1 + i * 0.027, 0.05, 0.25 + i * 0.03, { q: 0.7 }); s.cym(0, 1, 0.5); s.cym(1.68, 2.2, 0.7); [79, 83, 86].forEach((m) => s.wahT(m, 1.68, 1.9, 0.26, { shake: 55 })); s.whistle(392, 1568, 3.1, 0.7, 0.25); });
toon('hand_up', (s) => { [79, 83, 86, 91, 95, 98].forEach((m, i) => s.xyl(m, i * 0.062, 0.34, 0.4, { pan: i % 2 ? 0.4 : -0.4 })); });
toon('wheel_win', (s) => { [74, 79, 83, 86].forEach((m, i) => s.xyl(m, 0.1 + i * 0.09, 0.45, 0.4)); s.wahT(79, 0.37, 0.45, 0.35); });
toon('wave_clear', (s) => { s.cym(0.38, 1.1, 0.4); s.wahT(83, 0.38, 0.9, 0.35, { shake: 40 }); });
toon('wave_start', (s) => { for (let i = 0; i < 6; i++) s.n('bandpass', 1700, i * 0.045, 0.06, 1, { q: 0.7 }); s.cym(0.31, 0.8, 0.45); });
toon('cashout', (s) => { s.cym(0.93, 1, 0.35); [79, 83, 86, 91].forEach((m, i) => s.xyl(m, 0.93 + i * 0.05, 0.4, 0.4)); });
// knocks, bonks and pops
toon('hit', (s) => s.bonk(s.rnd(760, 900), 0, 1.1));
toon('crit', (s) => { s.bonk(1000, 0, 0.9); s.xyl(95, 0.01, 0.5, 0.2); });
toon('headshot', (s) => { s.bonk(620, 0, 1.5); s.xyl(86, 0.004, 0.5, 0.35); });
toon('kill', (s) => { s.pop(0, 1.7, 330); s.whistle(1500, 500, 0.07, 0.24, 0.3); });
toon('kill_combo', (s) => { s.xyl(79, 0.045, 0.5, 0.35); s.xyl(86, 0.09, 0.45, 0.35); });
toon('chip', (s) => s.xyl(79, 0, 0.42, 0.22));
toon('hurt', (s) => { s.bonk(430, 0, 1.3); s.boing(230, 0.05, 0.36, 0.55); });
toon('explode', (s) => { s.cym(0, 1.3, 1.1); s.sub(125, 52, 0, 0.5, 1.2); });
toon('enemy_slam', (s) => { s.cym(0, 0.75, 0.9); s.sub(130, 55, 0, 0.4, 1.1); });
toon('death', (s) => { s.whistle(1400, 170, 0, 0.7, 0.35); [[64, 0], [63, 0.24], [62, 0.48]].forEach(([m, t]) => s.wahT(m, t, 0.23, 0.6)); s.wahT(61, 0.72, 1.3, 0.8, { shake: 70 }); s.cym(1.7, 0.45, 0.4); s.sub(110, 50, 1.7, 0.3, 1); });
// springs and slide whistles
toon('jump', (s) => { s.whistle(520, 1500, 0, 0.17, 0.8); }, { d: 0.24 });
toon('land', (s) => s.wood(67, 0, 0.35));
toon('dash', (s) => s.whistle(700, 1900, 0, 0.2, 0.35));
toon('pad', (s) => { s.boing(210, 0, 0.6, 1.2); s.whistle(420, 1900, 0.05, 0.45, 0.5); }, { d: 0.7 });
toon('enemy_jump', (s) => { s.boing(280, 0, 0.32, 0.6); s.whistle(380, 1100, 0, 0.26, 0.6); });
toon('enemy_spawn', (s) => { s.pop(0.17, 1, 380); s.whistle(500, 1200, 0, 0.18, 0.4); });
toon('enemy_tp', (s) => { [91, 88, 86, 83, 81, 79].forEach((m, i) => s.xyl(m, i * 0.025, 0.35, 0.18)); s.pop(0.17, 1.2, 420); });
let toe = 0;
toon('step', (s) => { const m = [79, 83, 81, 86][toe++ % 4]; s.wood(m, 0, 0.6); s.xyl(m, 0, 0.18, 0.1); s.n('bandpass', 500, 0, 0.04, 0.9, { q: 1.2 }); }, { solo: true, jit: 0.01 });
// horns
toon('lose', (s) => { [[67, 0, 0.25], [66, 0.27, 0.25], [65, 0.54, 0.25], [64, 0.81, 1.1]].forEach(([m, t, d], i) => { s.wahT(m, t, d, 0.8, { shake: i > 2 ? 60 : 0 }); s.wahT(m - 9, t, d, 0.4); }); s.o('triangle', mtof(40), 0.81, 0.9, 0.8); s.sub(120, 60, 0.81, 0.2, 0.8); }, { solo: true, d: 2.0 });
toon('bandit_escape', (s) => { s.whistle(1500, 260, 0, 0.75, 0.9); s.boing(170, 0.76, 0.3, 0.8); s.sub(150, 55, 0.78, 0.2, 1); s.coins(0.8, 0.3, 6, 0.14); [[70, 0.95, 0.2], [69, 1.17, 0.55]].forEach(([m, t, d]) => { s.wahT(m, t, d, 1); s.wahT(m - 6, t, d, 0.6); }); }, { solo: true, d: 1.8 });
toon('deny', (s) => { s.honk(294, 0, 0.13, 1); s.honk(233, 0.17, 0.2, 1); }, { solo: true, d: 0.42, lv: -18 });
toon('boss_intro', (s) => { for (let i = 0; i < 16; i++) s.sub(150 - (i % 4) * 14, 78, 0.84 + i * 0.055, 0.16, 0.25 + i * 0.045); s.cym(0.84, 1.9, 0.6); s.wahT(70, 0.84, 1.6, 0.4, { shake: 80 }); });
toon('drink', (s) => { [79, 83, 86, 91].forEach((m, i) => s.xyl(m, 0.42 + i * 0.045, 0.4, 0.3)); });
toon('card_pick', (s) => { s.wood(86, 0, 0.6); s.xyl(91, 0.06, 0.35, 0.3); });
toon('dip_open', (s) => { s.pop(1.12, 1.6, 300); s.whistle(300, 1500, 0.2, 0.9, 0.3); });
toon('dip_reveal', (s) => { [79, 83, 86, 91].forEach((m, i) => s.xyl(m, i * 0.05, 0.4, 0.35)); });
toon('dip_legend', (s) => { s.cym(0.58, 1.6, 0.6); s.wahT(83, 0.58, 1.5, 0.35, { shake: 50 }); });
toon('wheel_tick', (s) => s.wood(88, 0, 0.7));
toon('dice_roll', (s) => { for (let i = 0; i < 6; i++) s.wood(s.rnd(82, 92), i * 0.07 + s.rnd(0, 0.03), 0.35); });
// ---------------- Big Bones (src/heroes/roller.js): all his sounds live in this block
Object.assign(SFX, {
  shot_bones: { d: 0.5, n: 4, lv: -14, max: 3, duck: 0.05, f(s) { s.n('bandpass', 420, 0, 0.2, 1.8, { to: 1500, tt: 0.12, a: 0.03, q: 0.9 }); s.o('sine', 150, 0, 0.16, 0.7, { to: 320 }); for (let i = 0; i < 3; i++) s.clack(s.rnd(1300, 2100), i * 0.03, 0.5, { d: 0.03, q: 10 }); s.wood(s.rnd(78, 84), 0.02, 0.4); } },
  shot_fistful: { d: 0.6, n: 4, lv: -12.5, max: 3, duck: 0.08, f(s) { s.n('bandpass', 360, 0, 0.26, 2.2, { to: 1300, tt: 0.14, a: 0.03, q: 0.8 }); s.sub(130, 60, 0, 0.16, 0.7); for (let i = 0; i < 8; i++) s.clack(s.rnd(1200, 2600), i * 0.024, 0.55 - i * 0.04, { d: 0.03, q: 10 }); } },
  shot_boulder: { d: 0.8, n: 3, lv: -11.5, max: 2, duck: 0.14, f(s) { s.n('lowpass', 520, 0, 0.4, 2, { to: 160, a: 0.05 }); s.sub(110, 38, 0.1, 0.4, 1.4); s.o('triangle', 170, 0, 0.3, 0.7, { to: 90 }); s.wood(60, 0.12, 0.6); } },
  bones_tick: { d: 0.16, n: 5, lv: -19, max: 5, f(s) { s.clack(s.rnd(1100, 2200), 0, 0.9, { d: 0.035, q: 9 }); s.wood(s.rnd(74, 84), 0, 0.4); } },
  bones_catch: { d: 0.22, n: 3, lv: -22, max: 2, f(s) { s.n('lowpass', 900, 0, 0.07, 1.4, { to: 300 }); s.wood(s.rnd(70, 74), 0, 0.5); } },
  bones_set: { d: 0.8, lv: -15, max: 1, wet: 1, f(s) { s.wood(72, 0, 0.6); s.xyl(79, 0.03, 0.3, 0.4); s.xyl(86, 0.13, 0.4, 0.4); } },
  bones_win: { d: 1.9, lv: -9.5, max: 1, wet: 2, dr: 1.4, duck: 0.45, dt: 0.9, jit: 0, f(s) { [67, 71, 74, 79, 83, 86].forEach((m, i) => s.xyl(m, i * 0.05, 0.3, 0.4, { pan: i % 2 ? 0.4 : -0.4 })); s.sub(150, 36, 0.3, 0.6, 1.8); s.cym(0.3, 1.2, 0.6); [74, 79, 83].forEach(m => s.wahT(m, 0.3, 0.9, 0.3, { shake: 40 })); } },
  bones_cash: { d: 0.9, lv: -12, max: 1, wet: 1, duck: 0.15, f(s) { s.sub(170, 50, 0, 0.3, 1.2); s.clack(900, 0, 0.8); [83, 88, 91].forEach((m, i) => s.bell(mtof(m), 0.05 + i * 0.05, 0.5, 0.3)); } },
  bones_out: { d: 1.5, lv: -13, max: 1, wet: 1, duck: 0.2, jit: 0, f(s) { [67, 66, 65].forEach((m, i) => s.wahT(m, i * 0.2, i === 2 ? 0.7 : 0.2, 0.5, i === 2 ? { shake: 30 } : {})); for (let i = 0; i < 5; i++) s.clack(s.rnd(900, 1500), 0.1 + i * 0.09, 0.4, { d: 0.04, q: 8 }); } },
});
// ==== FOES start: every guest's voice, tells and goodbyes (src/foes.js)
Object.assign(SFX, {
  foe_hup: { d: 0.24, n: 3, lv: -20, max: 3, gap: 0.08, f(s) { const f = s.rnd(200, 260); s.vox(0, 0.16, [[0, f], [0.12, f * 1.7]], [[0, 420, 900], [0.15, 700, 1200]], 1.2); } },
  foe_haha: { d: 0.7, n: 3, lv: -17, max: 1, wet: 1, f(s) { const f = s.rnd(240, 320); for (let i = 0; i < 4; i++) s.vox(i * 0.13, 0.1, [[0, f * (1.25 - i * 0.06)], [0.09, f * (0.95 - i * 0.05)]], [[0, 760, 1250]], 1.1); } },
  foe_yelp: { d: 0.4, n: 3, lv: -14, max: 2, f(s) { s.vox(0, 0.28, [[0, 420], [0.08, 900], [0.26, 380]], [[0, 700, 1500], [0.2, 500, 1000]], 1.2); s.boing(300, 0.05, 0.25, 0.5); } },
  foe_thud: { d: 0.16, n: 3, lv: -19, max: 2, gap: 0.05, f(s) { s.n('lowpass', 480, 0, 0.09, 2, { to: 160 }); s.sub(130, 60, 0, 0.1, 0.8); } },
  foe_riffle: { d: 0.4, n: 3, lv: -18, max: 3, gap: 0.06, f(s) { for (let i = 0; i < 9; i++) s.n('bandpass', 1500 + i * 260, i * 0.035, 0.026, 1.1 + i * 0.12, { q: 2.4 }); s.xyl(86, 0.32, 0.3, 0.12); } },
  foe_fuse: { d: 0.5, n: 2, lv: -18, max: 3, gap: 0.08, f(s) { s.n('highpass', 3800, 0, 0.42, 1.5, { a: 0.1 }); for (let i = 0; i < 8; i++) s.n('bandpass', s.rnd(3000, 6500), i * 0.05, 0.02, 1.4, { q: 4 }); s.o('sine', 520, 0, 0.4, 0.4, { to: 1150, a: 0.1 }); } },
  foe_smash: { d: 0.8, n: 3, lv: -14, max: 2, wet: 1, f(s) { s.n('highpass', 3200, 0, 0.12, 2); for (let i = 0; i < 9; i++) s.bell(s.rnd(2100, 5200), s.rnd(0, 0.35), 0.16, s.rnd(0.15, 0.4)); s.cym(0, 0.5, 0.5); s.o('triangle', 620, 0.3, 0.4, 0.5, { vib: 60, vr: 13 }); } },
  foe_clink: { d: 0.6, n: 2, lv: -14, max: 2, gap: 0.1, f(s) { s.bell(2093, 0, 0.35, 0.7); s.bell(2637, 0.11, 0.4, 0.7); s.bell(3136, 0.26, 0.3, 0.45); } },
  foe_gulp: { d: 0.5, n: 2, lv: -16, max: 2, f(s) { for (let i = 0; i < 3; i++) s.o('sine', 210 + i * 50, i * 0.1, 0.1, 1, { to: 420 + i * 90, tt: 0.07 }); s.xyl(83, 0.32, 0.5, 0.2); } },
  foe_roll: { d: 0.95, n: 2, lv: -14, max: 2, f(s) { s.n('bandpass', 260, 0, 0.9, 2.2, { to: 900, a: 0.5, q: 1.4 }); s.o('sine', 180, 0, 0.88, 0.6, { to: 520, a: 0.4, vib: 30, vr: 22 }); for (let i = 0; i < 10; i++) s.wood(76 + i, 0.05 + 0.75 * Math.sqrt(i / 10), 0.3); } },
  foe_clack: { d: 0.25, n: 4, lv: -13, max: 3, f(s) { s.wood(s.rnd(82, 88) | 0, 0, 1.2); s.clack(1500, 0.01, 0.9); s.sub(170, 80, 0, 0.09, 0.7); } },
  foe_dizzy: { d: 0.9, n: 2, lv: -18, max: 1, f(s) { for (let i = 0; i < 6; i++) s.xyl([91, 88, 93, 86, 91, 88][i], i * 0.12, 0.35, 0.15); s.whistle(700, 460, 0, 0.8, 0.25); } },
  foe_drain: { d: 0.8, n: 2, lv: -15, max: 2, f(s) { for (let i = 0; i < 9; i++) s.wood(90 - i, 0.6 * (1 - Math.pow(1 - i / 9, 1.8)), 0.6); s.pop(0.66, 0.9, 200); } },
  foe_shark: { d: 0.8, n: 2, lv: -13, max: 2, wet: 1, f(s) { for (const [t, m] of [[0, 40], [0.2, 41], [0.4, 40], [0.55, 41], [0.67, 40]]) { s.o('sawtooth', mtof(m), t, 0.13, 0.8, { lp: 700 }); s.o('sine', mtof(m), t, 0.13, 0.8); } } },
  foe_leap: { d: 0.55, n: 2, lv: -14, max: 2, f(s) { s.n('bandpass', 420, 0, 0.35, 2.4, { to: 1900, a: 0.05, q: 0.9 }); s.whistle(420, 1300, 0.02, 0.4, 0.4); } },
  foe_splat: { d: 0.5, n: 3, lv: -12, max: 2, duck: 0.08, f(s) { s.sub(150, 45, 0, 0.2, 1.4); s.n('lowpass', 800, 0, 0.12, 2.2, { to: 200 }); s.boing(170, 0.05, 0.35, 0.6); } },
  foe_pop: { d: 0.5, n: 3, lv: -10, max: 2, wet: 1, duck: 0.08, f(s) { s.pop(0, 1.5, 300); s.n('highpass', 1800, 0, 0.05, 3); s.sub(200, 60, 0, 0.1, 1); } },
  foe_leak: { d: 1.3, n: 2, lv: -14, max: 2, f(s) { s.honk(330, 0, 0.35, 0.5); s.o('sawtooth', 380, 0.2, 1, 0.5, { to: 190, bp: 950, vib: 60, vr: 27 }); s.n('bandpass', 2400, 0, 1.1, 0.9, { to: 1100, q: 0.8 }); } },
  foe_creak: { d: 0.85, n: 2, lv: -14, max: 2, f(s) { for (let i = 0; i < 5; i++) s.o('sawtooth', 300 + i * 90, i * 0.15, 0.12, 0.6, { to: 380 + i * 110, bp: 1400, q: 3 }); s.whistle(1100, 700, 0.35, 0.45, 0.35); } },
  foe_spin: { d: 1.2, lv: -16, max: 2, f(s) { let t = 0; for (let i = 0; i < 18; i++) { s.wood(80 + (i % 3) * 3, t, 0.5); t += 0.022 + i * 0.0045; } } },
  foe_bad: { d: 0.5, n: 1, lv: -14, max: 2, f(s) { s.wahT(62, 0, 0.18, 0.6); s.wahT(58, 0.18, 0.28, 0.6); } },
  foe_ding: { d: 0.8, lv: -13, max: 3, wet: 1, f(s) { s.bell(mtof(86), 0, 0.6, 0.9); s.bell(mtof(91), 0.08, 0.6, 0.5); } },
  foe_unwind: { d: 0.9, n: 2, lv: -14, max: 2, f(s) { s.boing(260, 0, 0.7, 1); for (let i = 0; i < 7; i++) s.clack(s.rnd(900, 2200), 0.1 + i * 0.09, 0.6); } },
  foe_roar: { d: 0.7, n: 2, lv: -11, max: 1, wet: 1, duck: 0.12, f(s) { s.vox(0, 0.6, [[0, 170], [0.12, 330], [0.55, 140]], [[0, 400, 850], [0.15, 850, 1350], [0.5, 420, 800]], 1.4, { growl: 34 }); s.coins(0, 0.3, 6, 0.4); } },
  foe_growl: { d: 0.5, n: 3, lv: -14, max: 2, f(s) { s.vox(0, 0.45, [[0, 110], [0.4, 210]], [[0, 300, 750], [0.4, 600, 1050]], 1.3, { growl: 30 }); } },
  foe_chomp: { d: 0.4, n: 3, lv: -12, max: 2, f(s) { s.wood(66, 0.2, 1.4); s.clack(800, 0.2, 1.2); s.n('bandpass', 700, 0, 0.18, 1.6, { to: 1600, a: 0.05 }); s.coins(0.2, 0.12, 5, 0.4); } },
  foe_spill: { d: 0.9, n: 3, lv: -14, max: 2, wet: 1, f(s) { for (let i = 0; i < 12; i++) s.clack(s.rnd(1300, 2600), i * 0.045 + s.rnd(0, 0.03), s.rnd(0.3, 0.8)); s.coins(0.05, 0.6, 8, 0.4); } },
  foe_flutter: { d: 0.6, n: 3, lv: -16, max: 2, f(s) { for (let i = 0; i < 11; i++) s.n('bandpass', s.rnd(1300, 2600), i * 0.045, 0.03, 1.3 - i * 0.08, { q: 1.8 }); s.whistle(1200, 500, 0.02, 0.45, 0.22); } },
  foe_cups: { d: 0.6, n: 2, lv: -12, max: 1, f(s) { [0, 0.12, 0.24].forEach((t, i) => { s.wood(64 + i * 3, t, 1.2); s.n('lowpass', 600, t, 0.07, 1.6); }); s.xyl(91, 0.4, 0.5, 0.3); } },
  foe_slide: { d: 0.35, n: 3, lv: -18, max: 2, f(s) { s.n('bandpass', 700, 0, 0.3, 1.8, { to: 1500, a: 0.1, q: 1.2 }); s.wood(72, 0.28, 0.5); } },
  foe_wand: { d: 0.8, n: 2, lv: -15, max: 2, wet: 1, f(s) { for (let i = 0; i < 7; i++) s.xyl(79 + [0, 4, 7, 12, 16, 19, 24][i], i * 0.085, 0.4, 0.25); s.o('sine', 500, 0, 0.7, 0.25, { to: 1500, a: 0.3, vib: 40, vr: 12 }); } },
  foe_cast: { d: 0.4, n: 2, lv: -14, max: 2, f(s) { s.pop(0, 1, 500); s.n('bandpass', 1500, 0, 0.25, 1.6, { to: 4200, q: 1 }); s.bell(mtof(91), 0.02, 0.3, 0.4); } },
  foe_poof: { d: 0.6, n: 2, lv: -12, max: 2, wet: 1, f(s) { s.n('lowpass', 1500, 0, 0.35, 2.6, { to: 300 }); s.sub(140, 50, 0, 0.18, 1); s.whistle(600, 1800, 0.05, 0.4, 0.3); } },
  foe_wrong: { d: 0.6, n: 1, lv: -14, max: 1, f(s) { s.honk(196, 0, 0.18, 0.7); s.honk(165, 0.22, 0.3, 0.7); } },
  foe_boing: { d: 0.7, n: 2, lv: -12, max: 2, f(s) { s.boing(240, 0, 0.6, 1.2); s.pop(0, 0.8, 260); } },
  foe_call: { d: 1.1, n: 1, lv: -12, max: 1, wet: 1, f(s) { s.brass([67, 71], 0, 0.16, 0.6); s.brass([67, 71], 0.2, 0.14, 0.6); s.brass([74, 79], 0.38, 0.55, 0.7); } },
  foe_stab: { d: 0.3, n: 3, lv: -15, max: 2, f(s) { s.n('bandpass', 900, 0, 0.16, 2, { to: 3400, a: 0.02, q: 1.2 }); s.wood(78, 0.06, 0.5); } },
  foe_oink: { d: 0.35, n: 3, lv: -15, max: 2, f(s) { s.vox(0, 0.13, [[0, 290], [0.1, 210]], [[0, 420, 1500]], 1.3, { growl: 60 }); s.vox(0.16, 0.13, [[0, 340], [0.1, 230]], [[0, 460, 1600]], 1.2, { growl: 60 }); s.coin(0.05, 0.4); } },
  foe_quack: { d: 0.4, n: 3, lv: -16, max: 2, f(s) { s.honk(420, 0, 0.1, 0.8); s.honk(390, 0.15, 0.13, 0.8); } },
  foe_fizz: { d: 0.7, n: 2, lv: -18, max: 1, f(s) { s.n('highpass', 5200, 0, 0.6, 1.3, { a: 0.12 }); for (let i = 0; i < 8; i++) s.pop(s.rnd(0, 0.55), 0.3, s.rnd(700, 1500)); } },
  foe_cork: { d: 1.3, lv: -8, max: 1, wet: 2, duck: 0.25, f(s) { s.pop(0, 2, 260); s.sub(170, 50, 0, 0.2, 1.4); s.n('highpass', 3000, 0.05, 1, 1.5, { a: 0.03 }); [79, 83, 86, 91].forEach((m, i) => s.xyl(m, 0.12 + i * 0.07, 0.6, 0.35)); } },
  foe_treat: { d: 1.1, lv: -12, max: 1, wet: 1, jit: 0, f(s) { [79, 83, 86, 91, 95].forEach((m, i) => { s.xyl(m, i * 0.06, 0.6, 0.35); s.bell(mtof(m), i * 0.06, 0.4, 0.25); }); s.coins(0.25, 0.6, 8, 0.4); } },
});
// ==== FOES end
// ================================================================== BOSS SHOW: set pieces and voices (one block, nothing else uses it)
{
  const V = (d, f, lv = -13, x = {}) => ({ d, n: d < 0.75 ? 2 : 1, lv, max: 1, wet: 1, dr: 0.9, ...x, f });
  const VOW = { a: [780, 1250], o: [420, 850], e: [520, 1800], i: [330, 2300], u: [340, 760] };
  // a laugh or a grumble: notes, each [when, how long, from, to, vowel]
  const say = (s, L, v, o = {}) => { for (const [t, d, f0, f1, k] of L) s.vox(t, d, [[0, f0], [d * 0.8, f1]], [[0, ...VOW[k]], [d * 0.8, ...VOW[k]]], v, { a: 0.012, ...o }); };
  const LOW = { growl: 24, sub: 0.7, breath: 0.35 }, HI = { breath: 0.2 }, PIG = { growl: 34, breath: 0.6 }, BIG = { growl: 18, sub: 0.9, breath: 0.3 };
  const laugh = (n, f, k, gap, drop = 0.96, up = 1.25) => Array.from({ length: n }, (_, i) => [i * gap, gap * 0.72, f * up * drop ** i, f * drop ** i, k]);
  Object.assign(SFX, {
    boss_return: V(0.8, (s) => { s.clack(520, 0, 1, { d: 0.08 }); s.sub(190, 60, 0, 0.3, 1.5); s.boing(260, 0.03, 0.5, 0.7); s.n('bandpass', 900, 0.02, 0.35, 1.2, { to: 2600, q: 1 }); }, -9, { duck: 0.15, max: 2 }),
    boss_rumble: V(1.5, (s) => { s.n('lowpass', 130, 0, 1.4, 2.6, { to: 260, a: 0.25 }); for (let i = 0; i < 11; i++) s.clack(240 + (i % 3) * 60, 0.1 + i * 0.115, 0.4 + i * 0.03, { d: 0.05 }); s.sub(60, 44, 0, 1.3, 0.9); }, -13, { max: 2 }),
    boss_rise: V(0.9, (s) => { s.n('bandpass', 260, 0, 0.75, 1.8, { to: 900, a: 0.1, q: 1.4 }); for (let i = 0; i < 7; i++) s.clack(420 + i * 70, i * 0.09, 0.5, { d: 0.035 }); s.sub(70, 120, 0, 0.7, 0.8); s.bonk(300, 0.7, 0.8); }, -13, { max: 2 }),
    boss_flip: V(0.5, (s) => { for (let i = 0; i < 5; i++) { s.n('bandpass', 1200 + i * 300, i * 0.05, 0.07, 1.6, { to: 2600, q: 1.2 }); s.clack(800 + i * 90, i * 0.05 + 0.03, 0.6, { d: 0.03 }); } }, -14, { max: 2 }),
    boss_card: V(0.6, (s) => { s.n('bandpass', 700, 0, 0.18, 2.2, { to: 3200, tt: 0.12, q: 1 }); s.sub(150, 50, 0.08, 0.28, 1.2); s.clack(420, 0.08, 1, { d: 0.07 }); s.o('triangle', 900, 0.09, 0.2, 0.3, { to: 300, vib: 60, vr: 30 }); }, -12, { max: 3 }),
    boss_coins: V(1.4, (s) => { s.coins(0, 1.1, 26, 0.55); s.n('highpass', 3800, 0, 1.2, 0.6, { a: 0.3 }); s.n('lowpass', 300, 0, 1.2, 1.2, { a: 0.3 }); }, -14, { max: 2 }),
    boss_curtain: V(1.1, (s) => { s.n('bandpass', 420, 0, 1, 2, { to: 1100, a: 0.2, q: 0.8 }); for (let i = 0; i < 9; i++) s.clack(1500 + (i % 2) * 200, i * 0.09, 0.22, { d: 0.02 }); }, -14),
    boss_grab: V(0.6, (s) => { [72, 76, 79, 84].forEach((m, i) => s.xyl(m, i * 0.05, 0.8, 0.3)); s.clack(900, 0, 0.6, { d: 0.04 }); }, -12),
    boss_drop: V(0.6, (s) => { s.whistle(900, 280, 0, 0.35, 0.8); s.bonk(210, 0.36, 1); }, -14),
    boss_puff: V(0.8, (s) => { s.n('bandpass', 500, 0, 0.55, 2, { to: 1500, a: 0.12, q: 1.2 }); s.o('triangle', 130, 0, 0.55, 0.8, { to: 330, a: 0.05, vib: 30, vr: 24 }); s.pop(0.56, 0.7, 240); }, -12),
    boss_break: V(1.2, (s) => { s.sub(170, 40, 0, 0.4, 1.6); s.n('bandpass', 1500, 0, 0.25, 2.4, { to: 400, q: 0.7 }); for (let i = 0; i < 9; i++) { s.clack(s.rnd(500, 1900), 0.05 + i * 0.06 + s.r() * 0.03, 0.6 - i * 0.04, { d: 0.05 }); } s.bell(mtof(68), 0.02, 0.7, 0.4); s.coins(0.2, 0.7, 6, 0.3); }, -9, { duck: 0.3, wet: 2 }),
    boss_last: V(2.4, (s) => { s.sub(150, 34, 0, 0.7, 1.8); for (let i = 0; i < 18; i++) s.sub(130, 74, 0.5 + i * 0.07, 0.14, 0.3 + i * 0.05); [46, 49, 52, 58].forEach((m) => s.brass([m], 0.02, 0.5, 0.5)); [46, 52, 55, 61].forEach((m) => s.brass([m], 1.76, 0.6, 0.55)); s.cym(1.76, 0.6, 0.7); }, -9, { duck: 0.5, wet: 2, dr: 1.6 }),
    boss_jam: V(1.0, (s) => { s.bonk(420, 0, 1); s.bell(mtof(88), 0, 0.8, 0.7); s.bell(mtof(83), 0.06, 0.7, 0.5); s.boing(180, 0.08, 0.8, 0.8); for (let i = 0; i < 6; i++) s.clack(700 - i * 60, 0.1 + i * 0.07 + i * i * 0.006, 0.5, { d: 0.04 }); }, -9, { duck: 0.2 }),
    boss_throw: V(0.7, (s) => { for (let i = 0; i < 5; i++) s.n('bandpass', 600 + i * 120, i * 0.11, 0.1, 1.8 - i * 0.2, { to: 1300, a: 0.03, q: 1.3 }); s.whistle(500, 1100, 0, 0.4, 0.3); }, -14, { max: 2 }),
    boss_vault: V(2.0, (s) => { s.n('bandpass', 300, 0, 1.1, 1.5, { to: 200, a: 0.1, q: 5 }); s.o('sawtooth', 92, 0.1, 0.9, 0.4, { to: 70, vib: 40, vr: 9 }); s.sub(120, 30, 1.1, 0.7, 2); s.bell(mtof(44), 1.1, 0.8, 0.9); s.clack(260, 1.1, 1.2, { d: 0.12 }); }, -10, { duck: 0.25, wet: 2, dr: 1.4 }),
    boss_ping: V(0.5, (s) => { s.bell(mtof(86), 0, 0.4, 0.9); s.bonk(520, 0, 0.7); s.pop(0.03, 0.4, 500); }, -12, { n: 3, max: 3 }),
    boss_gulp: V(0.4, (s) => { s.o('sine', 420, 0, 0.18, 1, { to: 110, tt: 0.14 }); s.pop(0.17, 0.8, 160); }, -13, { max: 2 }),
    // Pit Boss: a big slow man
    boss_smug_pitboss: V(1.2, (s) => say(s, laugh(5, 104, 'o', 0.2), 1.5, LOW)), boss_hurt_pitboss: V(0.6, (s) => { say(s, [[0, 0.42, 190, 96, 'a']], 1.6, LOW); s.bonk(170, 0, 0.6); }, -12), boss_talk_pitboss: V(0.6, (s) => say(s, [[0, 0.16, 120, 128, 'e'], [0.2, 0.3, 132, 92, 'o']], 1.5, LOW), -15),
    boss_in_pitboss: V(2.4, (s) => { for (let i = 0; i < 14; i++) s.clack(900 - i * 24, i * 0.055 + i * i * 0.0035, 0.5, { d: 0.03 }); s.sub(140, 36, 1.45, 0.6, 1.7); say(s, laugh(4, 98, 'a', 0.2).map(([t, ...r]) => [t + 1.55, ...r]), 1.4, LOW); s.brass([41, 48], 1.45, 0.7, 0.4); }, -10, { duck: 0.4 }),
    boss_out_pitboss: V(2.8, (s) => { say(s, [[0, 1.7, 150, 300, 'a']], 1.4, { ...LOW, vib: 40 }); s.whistle(400, 1700, 0.3, 1.7, 0.5); for (let i = 0; i < 24; i++) s.clack(700 + i * 20, i * 0.075, 0.35, { d: 0.02 }); s.sub(170, 30, 2.1, 0.6, 1.9); s.pop(2.1, 1.2, 180); }, -10, { duck: 0.4, wet: 2 }),
    // One-Armed Bandit: gears, bells and a horn
    boss_smug_onearm: V(1.0, (s) => { for (let i = 0; i < 5; i++) { s.honk(210 - i * 12, i * 0.15, 0.11, 0.6); s.clack(900, i * 0.15, 0.5, { d: 0.03 }); } }), boss_hurt_onearm: V(0.7, (s) => { s.honk(260, 0, 0.16, 0.8); s.boing(200, 0.05, 0.5, 0.7); s.bell(mtof(76), 0, 0.5, 0.5); }, -12), boss_talk_onearm: V(0.5, (s) => { s.honk(180, 0, 0.12, 0.7); s.honk(240, 0.17, 0.2, 0.7); }, -15),
    boss_in_onearm: V(2.6, (s) => { s.whistle(1500, 260, 0, 1.05, 0.8); s.sub(170, 30, 1.09, 0.8, 2.1); s.n('lowpass', 900, 1.09, 0.5, 2, { to: 140 }); for (let i = 0; i < 9; i++) s.bell(mtof(79 + (i % 2) * 5), 1.3 + i * 0.09, 0.3, 0.45); s.honk(196, 2.1, 0.35, 0.8); }, -10, { duck: 0.4 }),
    boss_out_onearm: V(3.0, (s) => { for (let i = 0; i < 16; i++) s.bell(mtof(84 - (i % 2) * 5 - i * 0.5), i * 0.11, 0.25, 0.45); s.honk(230, 0.1, 0.3, 0.7); s.honk(180, 0.6, 0.4, 0.7); s.honk(120, 1.3, 0.8, 0.7); s.sub(160, 32, 2.2, 0.6, 1.8); s.coins(1.8, 1.1, 22, 0.6); }, -10, { duck: 0.4, wet: 2 }),
    // Queen of Hearts: high and cruel
    boss_smug_queen: V(1.0, (s) => say(s, laugh(6, 440, 'a', 0.13, 0.97, 1.35), 1.1, HI)), boss_hurt_queen: V(0.6, (s) => say(s, [[0, 0.42, 820, 430, 'e']], 1.2, HI), -13), boss_talk_queen: V(0.5, (s) => say(s, [[0, 0.14, 400, 470, 'i'], [0.18, 0.26, 520, 350, 'a']], 1.1, HI), -16),
    boss_in_queen: V(2.4, (s) => { for (let i = 0; i < 16; i++) s.n('bandpass', 1400 + i * 110, i * 0.06, 0.06, 1.3, { q: 1.6 }); s.clack(400, 1.05, 1, { d: 0.08 }); s.sub(140, 48, 1.05, 0.3, 1.2); [72, 77, 81, 84].forEach((m, i) => s.xyl(m, 1.1 + i * 0.07, 0.6)); say(s, laugh(6, 460, 'a', 0.12, 0.97, 1.35).map(([t, ...r]) => [t + 1.55, ...r]), 1.1, HI); }, -11, { duck: 0.4 }),
    boss_out_queen: V(3.0, (s) => { say(s, [[0, 1.0, 900, 700, 'a'], [1.0, 1.1, 700, 240, 'o']], 1.2, { ...HI, vib: 50 }); for (let i = 0; i < 18; i++) s.n('bandpass', 2600 - i * 80, 0.7 + i * 0.1, 0.07, 1.2, { q: 1.4 }); s.clack(300, 2.75, 1, { d: 0.08 }); }, -11, { duck: 0.4, wet: 2 }),
    // Piggy: snorts and squeals
    boss_smug_piggy: V(1.0, (s) => { for (let i = 0; i < 4; i++) { s.n('bandpass', 420, i * 0.2, 0.12, 2.4, { to: 700, q: 2.4 }); s.vox(i * 0.2, 0.13, [[0, 150], [0.1, 190]], [[0, 420, 1100], [0.1, 520, 1300]], 1.2, PIG); } }), boss_hurt_piggy: V(0.7, (s) => say(s, [[0, 0.5, 620, 1050, 'i']], 1.2, { growl: 40, breath: 0.4 }), -13), boss_talk_piggy: V(0.4, (s) => { s.n('bandpass', 380, 0, 0.12, 2.6, { to: 760, q: 2.2 }); s.n('bandpass', 420, 0.16, 0.16, 2.6, { to: 560, q: 2.2 }); }, -15),
    boss_in_piggy: V(2.4, (s) => { s.whistle(1300, 300, 0, 0.7, 0.6); for (const [t, v] of [[0.72, 1], [1.2, 0.6], [1.5, 0.35]]) { s.boing(140, t, 0.5, v); s.sub(150, 44, t, 0.35, v * 1.7); s.coins(t, 0.3, 6, v * 0.5); } s.n('bandpass', 420, 1.9, 0.3, 2.4, { to: 760, q: 2.2 }); }, -10, { duck: 0.4 }),
    boss_out_piggy: V(3.0, (s) => { say(s, [[0, 2.2, 420, 1300, 'i']], 1.1, { growl: 36, breath: 0.4 }); s.o('triangle', 110, 0, 2.2, 0.8, { to: 420, a: 0.1, vib: 50, vr: 14 }); s.sub(200, 28, 2.4, 0.6, 2.1); s.n('highpass', 2200, 2.4, 0.4, 2); s.coins(2.4, 0.6, 30, 0.7); }, -10, { duck: 0.4, wet: 2 }),
    // The House: a showman with thunder in him
    boss_smug_house: V(1.5, (s) => { say(s, laugh(6, 128, 'a', 0.21, 0.94, 1.5), 1.5, BIG); s.brass([46, 53], 0, 0.2, 0.2); }, -12, { wet: 2, dr: 1.6 }), boss_hurt_house: V(0.7, (s) => { say(s, [[0, 0.5, 260, 110, 'o']], 1.6, BIG); s.clack(300, 0, 0.9, { d: 0.09 }); }, -12), boss_talk_house: V(0.7, (s) => say(s, [[0, 0.14, 150, 160, 'e'], [0.18, 0.14, 170, 150, 'i'], [0.36, 0.3, 190, 105, 'a']], 1.4, BIG), -14),
    boss_in_house: V(3.4, (s) => { s.bonk(260, 0.9, 1); s.bonk(300, 1.3, 0.6); s.whistle(300, 1300, 1.6, 0.6, 0.6); s.sub(150, 32, 2.2, 0.8, 1.9); s.cym(2.2, 1.1, 0.8); [46, 53, 58, 62].forEach((m) => s.brass([m], 2.2, 0.9, 0.4)); say(s, laugh(5, 120, 'a', 0.19, 0.94, 1.5).map(([t, ...r]) => [t + 2.4, ...r]), 1.4, BIG); }, -9, { duck: 0.5, wet: 2, dr: 1.6 }),
    boss_out_house: V(5.6, (s) => { say(s, [[0, 4.3, 90, 340, 'a']], 1.4, { ...BIG, vib: 60 }); s.o('sawtooth', 55, 0, 4.4, 0.4, { to: 210, a: 0.5, vib: 30, vr: 18 }); for (let i = 0; i < 40; i++) s.sub(120, 70, i * 0.11, 0.12, 0.3 + i * 0.02); s.sub(210, 24, 4.5, 1, 2.4); s.n('lowpass', 2400, 4.5, 1, 2.4, { to: 120 }); s.cym(4.5, 1.1, 1); s.coins(4.6, 0.9, 30, 0.6); }, -8, { duck: 0.6, wet: 2, dr: 2 }),
  });
  altVoices(SFX, { V, say, laugh, mtof });
}
// ================================================================== ROOMS: things that break, ring and rumble (world/live.js)
Object.assign(SFX, {
  w_glass: { d: 0.5, n: 4, lv: -19, max: 3, gap: 0.03, wet: 1, f(s) { s.n('highpass', 3200, 0, 0.07, 1.4); for (let i = 0; i < 7; i++) s.o('sine', s.rnd(2600, 6400), i * 0.022 + s.rnd(0, 0.03), s.rnd(0.08, 0.28), 0.3); s.bell(s.rnd(2200, 2700), 0, 0.3, 0.4); } },
  w_lamp: { d: 0.45, n: 3, lv: -18, max: 3, gap: 0.03, wet: 1, f(s) { s.pop(0, 1.2, 420); s.n('highpass', 2600, 0.01, 0.12, 1.2); for (let i = 0; i < 6; i++) s.o('sawtooth', s.rnd(600, 2400), 0.04 + i * 0.035, 0.018, 0.3, { hp: 500 }); s.o('sine', s.rnd(3000, 5000), 0.02, 0.2, 0.3); } },
  w_slot: { d: 0.9, n: 2, lv: -17, max: 2, wet: 1, f(s) { s.clack(700, 0, 0.8, { d: 0.05 }); for (let i = 0; i < 5; i++) s.bell(mtof(i & 1 ? 86 : 91), 0.05 + i * 0.07, 0.2, 0.4); s.coins(0.1, 0.5, 9, 0.4); } },
  w_ding: { d: 0.7, lv: -18, base: 79, max: 4, gap: 0.03, wet: 1, f(s) { s.bell(mtof(79), 0, 0.6, 1); s.xyl(91, 0, 0.5, 0.2); } },
  w_piano: { d: 0.9, lv: -16, base: 67, max: 4, gap: 0.03, wet: 1, f(s) { for (const m of [55, 67, 71]) { s.o('triangle', mtof(m), 0, 0.8, 0.5, { fm: 2, fi: 0.7, fd: 0.09 }); } s.wood(62, 0, 0.5); } },
  w_drum: { d: 0.5, n: 2, lv: -14, max: 2, f(s) { s.sub(170, 60, 0, 0.35, 1.4); s.n('lowpass', 900, 0, 0.12, 1.4); } },
  w_pop: { d: 0.3, n: 3, lv: -14, max: 3, wet: 1, f(s) { s.n('highpass', 900, 0, 0.05, 2.4); s.pop(0, 1.2, 300); s.whistle(1200, 500, 0.03, 0.2, 0.3); } },
  w_bubble: { d: 0.5, n: 3, lv: -20, max: 3, f(s) { for (let i = 0; i < 5; i++) s.o('sine', s.rnd(260, 480), i * 0.05, 0.08, 0.8, { to: s.rnd(700, 1200) }); } },
  w_crate: { d: 0.5, n: 3, lv: -14, max: 2, f(s) { for (let i = 0; i < 6; i++) s.clack(s.rnd(300, 800), i * 0.03, 1 - i * 0.12, { d: 0.06 }); s.n('lowpass', 1200, 0, 0.16, 1.2, { to: 300 }); } },
  w_whistle: { d: 2.2, lv: -15, max: 1, wet: 2, f(s) { for (const [t, d] of [[0, 0.5], [0.65, 1.4]]) for (const f of [370, 466, 554]) { s.o('sawtooth', f, t, d, 0.4, { a: 0.06, h: d * 0.6, bp: 1200, q: 0.8, vib: 14, to: f * 0.985 }); s.n('bandpass', f * 3, t, d, 0.5, { a: 0.05, h: d * 0.6, q: 3 }); } } },
  w_rail: { d: 0.5, n: 2, lv: -27, max: 1, f(s) { for (const t of [0, 0.13]) { s.clack(300, t, 0.8, { d: 0.05, q: 5 }); s.sub(110, 60, t, 0.1, 0.8); } } },
  w_rush: { d: 2.6, lv: -20, max: 1, f(s) { s.n('lowpass', 380, 0, 2.5, 2, { to: 700, a: 0.5, h: 1 }); s.n('bandpass', 900, 0.2, 2.2, 0.6, { a: 0.4, h: 0.9, q: 0.7 }); } },
  w_whale: { d: 3, lv: -17, max: 1, wet: 2, f(s) { s.o('sine', 120, 0, 2.8, 1, { to: 210, a: 0.5, vib: 40, vr: 3 }); s.o('triangle', 240, 0.3, 2.2, 0.35, { to: 330, a: 0.5, vib: 60, vr: 4 }); s.o('sine', 330, 1.2, 1.5, 0.3, { to: 180, a: 0.4 }); } },
  w_vent: { d: 1.1, n: 2, lv: -20, max: 2, f(s) { for (let i = 0; i < 14; i++) s.o('sine', s.rnd(180, 420), i * 0.06, 0.09, 0.7, { to: s.rnd(600, 1300) }); s.n('lowpass', 700, 0, 1, 0.9, { a: 0.15 }); } },
  w_organ: { d: 1.8, lv: -21, max: 1, wet: 2, f(s) { [67, 71, 74, 79, 74, 71].forEach((m, i) => { for (const k of [0, 12]) s.o('triangle', mtof(m + k), i * 0.26, 0.24, 0.45, { a: 0.02, h: 0.14, vib: 18 }); s.o('square', mtof(m), i * 0.26, 0.2, 0.08, { a: 0.02, h: 0.12 }); }); } },
});
export const SFX_NAMES = Object.keys(SFX).filter((n) => n[0] !== '_');

// ================================================================ The band. at = midi notes to sample (none = unpitched)
const INST = {
  kick: { d: 0.3, f(s) { s.sub(150, 62, 0, 0.24, 1); s.o('triangle', 240, 0, 0.06, 0.6, { to: 100 }); s.n('bandpass', 700, 0, 0.02, 0.6); } },
  bdrum: { d: 0.5, f(s) { s.sub(170, 58, 0, 0.45, 1.1); s.o('triangle', 300, 0, 0.12, 0.8, { to: 90 }); s.n('bandpass', 600, 0, 0.05, 1.2); } },
  snare: { d: 0.22, f(s) { s.o('triangle', 340, 0, 0.08, 0.6, { to: 210 }); s.n('bandpass', 2300, 0, 0.16, 1.2, { q: 0.6 }); s.n('highpass', 4500, 0, 0.09, 0.4); } },
  brush: { d: 0.17, f(s) { s.n('bandpass', 3000, 0, 0.14, 1, { q: 0.6, a: 0.008 }); s.o('triangle', 260, 0, 0.04, 0.2); } },
  stir: { d: 0.36, f(s) { s.n('bandpass', 2600, 0, 0.34, 1, { q: 0.7, a: 0.12, h: 0.08, to: 3800 }); } },
  roll: { d: 0.5, f(s) { for (let i = 0; i < 15; i++) s.n('bandpass', 2200, i * 0.029, 0.05, 0.35 + i * 0.045, { q: 0.6 }); } },
  ride: { d: 0.5, f(s) { for (const [f, a] of [[3150, 0.5], [4720, 0.6], [5480, 0.4]]) s.o('sine', f, 0, 0.32, a * 0.35, { fm: 1.37, fi: 0.8 }); s.n('bandpass', 5400, 0, 0.42, 0.7, { q: 1.2 }); s.n('highpass', 5000, 0, 0.02, 0.9); } },
  chick: { d: 0.07, f(s) { s.n('bandpass', 5200, 0, 0.05, 1, { q: 1.2 }); } },
  splash: { d: 0.55, f(s) { s.cym(0, 0.5, 1); } },
  crash: { d: 1.4, f(s) { s.cym(0, 1.35, 1); } },
  wood: { d: 0.1, f(s) { s.wood(86, 0, 1); } },
  teml: { d: 0.14, f(s) { s.wood(67, 0, 1); s.o('sine', mtof(67), 0, 0.12, 0.5); } },
  temh: { d: 0.13, f(s) { s.wood(74, 0, 1); s.o('sine', mtof(74), 0, 0.1, 0.4); } },
  toml: { d: 0.42, f(s) { s.o('sine', 150, 0, 0.38, 1, { to: 98, tt: 0.08 }); s.o('triangle', 210, 0, 0.13, 0.6, { to: 110 }); s.n('bandpass', 800, 0, 0.03, 1.2); } },
  tomm: { d: 0.36, f(s) { s.o('sine', 210, 0, 0.32, 1, { to: 147, tt: 0.07 }); s.o('triangle', 290, 0, 0.11, 0.6, { to: 160 }); s.n('bandpass', 1000, 0, 0.03, 1.2); } },
  tomh: { d: 0.3, f(s) { s.o('sine', 300, 0, 0.27, 1, { to: 220, tt: 0.06 }); s.o('triangle', 400, 0, 0.09, 0.5, { to: 230 }); s.n('bandpass', 1300, 0, 0.025, 1.2); } },
  bass: { d: 0.7, at: [38, 43, 48, 53], f(s, f) { s.o('triangle', f, 0, 0.65, 1); s.o('sawtooth', f, 0, 0.4, 0.5, { lp: 1500, lpTo: 260, lpT: 0.13, q: 2 }); s.o('sine', f * 2, 0, 0.4, 0.45); s.o('sine', f * 3, 0, 0.18, 0.25); s.n('bandpass', 1100, 0, 0.02, 1.3); s.n('bandpass', 2600, 0.006, 0.012, 0.5); } }, // gut strings, finger thump
  pno: { d: 0.95, at: [43, 50, 57, 63, 69, 75, 81, 87], f(s, f) { // bar-room upright, strings a touch out
    for (const det of [-7, 6]) { s.o('triangle', f, 0, 0.9, 0.6, { det }); s.o('sawtooth', f, 0, 0.45, 0.28, { det, lp: Math.min(9000, f * 7), lpTo: f * 2, lpT: 0.2 }); }
    s.o('sine', f * 4.02, 0, 0.16, 0.14); s.n('bandpass', 1900, 0, 0.016, 0.9); } },
  clar: { d: 1.2, at: [66, 72, 78, 84, 90], f(s, f) { s.o('square', f, 0, 1.15, 0.5, { a: 0.022, h: 0.9, lp: f * 5, vib: 14, vr: 5.6, vt: 0.3 }); s.o('sine', f, 0, 1.15, 0.5, { a: 0.022, h: 0.9, vib: 14, vr: 5.6, vt: 0.3 }); s.n('bandpass', f * 2, 0, 0.9, 0.18, { a: 0.02, q: 3 }); } },
  tpt: { d: 1.2, at: [64, 69, 74, 79, 84], f(s, f) { const m = 69 + 12 * Math.log2(f / 440); s.wahT(m, 0, 1.15, 1, { shake: 26 }); s.o('sawtooth', f, 0, 1.1, 0.4, { a: 0.02, h: 0.6, bp: 1200, q: 2, fm: 27 / f, fi: 0.9, fd: 1.6 }); } }, // the second voice is the growl
  tbn: { d: 1.2, at: [47, 53, 59, 65], f(s, f) { for (const det of [-6, 5]) s.o('sawtooth', f, 0, 1.15, 0.5, { a: 0.03, h: 0.8, det, lp: 600, lpTo: 2300, lpT: 0.1, q: 1, vib: 16, vr: 5.2, vt: 0.35 }); } },
  brass: { d: 0.8, at: [62, 67, 72, 77, 82, 87], f(s, f) { for (const det of [-9, 0, 8]) s.o('sawtooth', f, 0, 0.75, 0.4, { a: 0.014, h: 0.45, det, lp: 900, lpTo: 5000, lpT: 0.05, q: 1.2 }); } },
  xyl: { d: 0.4, at: [76, 82, 88, 94], f(s, f) { s.xyl(69 + 12 * Math.log2(f / 440), 0, 1, 0.38); } },
  film: { d: 5, dr: 0.8, f(s) { // gramophone surface: hiss, dust, and one scratch that comes round every 0.77s (78rpm)
    s.n('bandpass', 3400, 0, 4.99, 0.09, { q: 0.4, a: 0.01, h: 4.95 });
    for (let i = 0; i < 70; i++) s.n('bandpass', s.rnd(1300, 4200), s.rnd(0.01, 4.9), s.rnd(0.002, 0.006), Math.pow(s.r(), 3) * 1.6 + 0.12, { q: 1 });
    for (let i = 0; i < 6; i++) s.n('bandpass', 1700, 0.2 + i * 0.77, 0.007, 0.8, { q: 1.2 }); } },
};

// ================================================================ Songs. All tunes and riffs are original.
// One row = 16 swung eighths = two bars of 4/4. ch: one chord per bar. Walking bass and stride left hand are generated from the chords.
// Lines are [instrument, level, row...]: midi numbers, '-' holds, '.' rests, '~' scoops up into the note, 'r' is a quick run into it.
// Brass lines give the top note; the section is voiced underneath it. Drum lanes: X accent, x hit, o ghost; toms and temple blocks l m h.
const QUAL = { 6: [0, 4, 7, 9], 7: [0, 4, 7, 10], m6: [0, 3, 7, 9], m7: [0, 3, 7, 10], o: [0, 3, 6, 9] };
const CH = {};
const fold = (n, lo) => lo + ((((n - lo) % 12) + 12) % 12);
function chord(name) {
  if (!CH[name]) {
    const m = /^([A-G])([b#]?)(.*)$/.exec(name), root = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0), iv = QUAL[m[3]];
    CH[name] = { root, iv, pcs: iv.map((x) => (root + x + 12) % 12), pah: iv.slice(1).map((x) => fold(root + x, 55)).sort((a, b) => a - b), rh: iv.slice(1).map((x) => fold(root + x, 62)).sort((a, b) => a - b) };
  }
  return CH[name];
}
const RIDE = 'x.xXx.xXx.xXx.xX', FOOT = '..x...x...x...x.', FOUR = 'x.x.x.x.x.x.x.x.';
const G_A = ['G6', 'Eb7', 'G6', 'E7', 'A7', 'D7', 'G6', 'D7'];
const SONGS = {
  // sly mid-tempo swing in G
  menu: { bpm: 138, swing: 0.33, gain: 1, secs: {
    i: { ch: G_A, two: true, stride: true, br: 'x.xxx.xxx.xxx.xx', st: 'x...x...x...x...', hh: FOOT, tb: ['............h.l.', '................'] },
    a: { ch: G_A, stride: true, k: FOUR, br: '..x...x...x...xo', rd: RIDE, hh: FOOT, L: [
      ['tpt', 1, '. . 74 71 . 74 - . ~73 - 70 . 67 - - .', '. . 74 71 . 74 - 76 . 80 - 76 74 - - .', '. 73 - 76 ~79 - 76 . 78 - 74 . 72 - 69 .', '71 . 67 . 69 70 71 - - - . . . . . .'],
      ['clar', 0.8, '. . . . . . . . . . . . . . . .', '. . . . . . . . . . . . . . . .', '. . . . . . . . . . . . . . . .', '. . . . . . . . r78 . 81 . 84 - 81 78']] },
    b: { ch: ['C6', 'Cm6', 'G6', 'E7', 'A7', 'A7', 'D7', 'D7'], stride: true, k: FOUR, br: '..x...x...x...x.', rd: RIDE, hh: FOOT, tb: ['................', '................', '................', 'h..h..h.l..l..l.'], L: [
      ['clar', 1, '76 - - 79 - 76 - . 75 - - 79 - 75 - .', '74 - - 71 - 74 - . 71 - 74 . 76 - - .', '73 - 76 - 79 - 81 79 - 76 - . r73 - . .', '74 . . 74 . . 74 . 72 - 69 - 66 - - .'],
      ['tbn', 0.8, '~60 - - - - - - - ~57 - - - - - - -', '~59 - - - - - - - ~56 - - - - - - -', '~55 - - - - - - - 57 - - - ~61 - - -', '60 - - - - - . . . . . . . . . .']] },
    c: { ch: G_A, stride: true, br: 'x.x.x.x.x.x.x.x.', wb: ['..x..x..x..x..x.', '..x..x..x..x.xx.'], tb: ['l...h...l...h...', 'l...h...l..hh.l.'], L: [ // rag: threes against the left hand's four
      ['pno', 1, '83 - 79 83 - 79 74 . 82 - 79 82 - 79 75 .', '83 - 79 83 - 79 74 . 80 - 76 80 - 76 74 .', '85 . 81 85 . 81 79 . 84 . 81 84 . 78 74 .', '79 . 83 . 86 . 83 . 78 . . . . . . .'],
      ['xyl', 0.8, '83 - 79 83 - 79 74 . 82 - 79 82 - 79 75 .', '83 - 79 83 - 79 74 . 80 - 76 80 - 76 74 .', '85 . 81 85 . 81 79 . 84 . 81 84 . 78 74 .', '79 . 83 . 86 . 83 . 90 . . . . . . .']] },
    d: { ch: G_A, stride: true, k: FOUR, br: '..x...x...x...xo', rd: RIDE, hh: FOOT, L: [
      ['tbn', 1, '~59 - - - 62 - - . ~58 - - - 55 - - .', '~59 - - - 62 - 64 - ~68 - - - 64 - - .', '~61 - - - 57 - - . ~60 - - - 57 - 54 .', '55 - - - - - . . . . . . . . . .'],
      ['brass', 0.7, '. . . . . . . 74 . 75 . . . . . .', '. . . . . . . 74 . 76 . . . . . .', '. . . . . . . 76 . 78 . . . . . .', '. . 79 . 79 . . . . . . . 78 . 78 .'],
      ['clar', 0.7, '. . . . . . . . . . . . . . . .', '. . . . . . . . . . . . . . . .', '. . . . . . . . . . . . . . . .', '. . . . . . r83 . 86 - 84 . 81 . 78 .']] } },
    order: ['i', 'a', 'b', 'a', 'c', 'd', 'b', 'c'] },
  // soft-shoe in C: piano, brushes and taps
  shop: { bpm: 112, swing: 0.33, gain: 1.05, secs: {
    a: { ch: ['C6', 'Am7', 'Dm7', 'G7', 'C6', 'A7', 'Dm7', 'G7'], two: true, stride: true, br: 'x.xxx.xxx.xxx.xx', st: 'x...x...x...x...', L: [
      ['pno', 1, '79 - 76 . 72 - 76 . 79 - 76 - 72 - - .', '77 - 74 . 69 - 74 . 77 - 74 - 71 - - .', '79 - 76 . 72 - 76 . 81 - 79 - 73 - - .', '74 - 77 . 76 - 74 . 71 - 74 . 79 - - .']] },
    b: { ch: ['F6', 'Fm6', 'C6', 'A7', 'D7', 'D7', 'G7', 'G7'], two: true, stride: true, br: 'x.xxx.xxx.xxx.xx', st: 'x...x...x...x...', L: [
      ['clar', 0.75, '81 - - - 77 - 81 - 80 - - - 77 - 80 -', '79 - - - 76 - 79 - 76 - - - 73 - - -', '78 - - 78 . 78 - 81 - - 78 - 74 - - .', '77 - - 77 . 77 - 79 - - 74 - 71 - - .']] },
    c: { ch: ['C6', 'C6', 'D7', 'D7', 'G7', 'G7', 'C6', 'G7'], two: true, br: '..x...x...x...x.', wb: ['x.xxx.x.x.xxx.x.', 'x.xxx.x.xxx.x...', 'x.xxx.x.x.xxx.x.', 'xxx.xxx.x.x.x...'], tb: ['................', '............h.l.'], L: [
      ['pno', 1, '76 . . . . . . . 72 . 76 . 79 . . .', '78 . . . . . . . 74 . 78 . 81 . . .', '77 . . . . . . . 74 . 77 . 83 . . .', '84 . 79 . 76 . 72 . 71 . 74 . 77 . . .'], ['xyl', 0.5, '. . . . . . . . . . . . . . . .', '. . . . . . . . . . . . . . . .', '. . . . . . . . . . . . . . . .', '. . . . . . . . 83 . 86 . 89 . . .']] },
    d: { ch: ['C6', 'Am7', 'Dm7', 'G7', 'C6', 'A7', 'Dm7', 'G7'], stride: true, br: 'x.xxx.xxx.xxx.xx', hh: FOOT, L: [
      ['tpt', 0.6, '. . 76 . 79 - 76 . . . 72 . 76 - - .', '. . 74 . 77 - 74 . . . 71 . 74 - - .', '. . 76 . 79 - 76 . . . 73 . 76 - 79 -', '77 - 74 - 72 - 69 - 71 - - - . . . .'], ['xyl', 0.5, '. . . . . . . . 84 . . . . . 81 .', '. . . . . . . . 83 . . . . . 79 .', '. . . . . . . . 85 . . . . . . .', '. . . . . . . . . . 83 . 86 . . .']] } },
    order: ['a', 'b', 'd', 'c', 'a', 'b'] },
  // fast swing in G
  fight: { bpm: 216, swing: 0.27, gain: 1.05, secs: {
    a: { ch: ['G6', 'G6', 'G6', 'G7', 'C7', 'C7', 'G6', 'D7'], stride: true, k: FOUR, br: '..X...X...X...Xo', rd: RIDE, hh: FOOT, wb: ['................', '..........x..x..'], L: [
      ['pno', 1.1, '79 . 82 83 . 79 . 74 . 76 . 79 . . . .', '79 . 82 83 . 86 . 83 . 79 . 77 . 74 . .', '79 . 82 84 . 79 . 76 . 75 76 . 72 . . .', '79 . 82 83 . 79 . 74 - . . . . . . .'],
      ['xyl', 0.6, '. . . . . . . . . 88 . 91 . . . .', '. . . . . . . . . 91 . 89 . 86 . .', '. . . . . . . . . 88 . 91 . . . .', '. . . . . . . . . . 86 . 90 . 93 .'],
      ['clar', 0.8, '. . . . . . . . . . . . r86 - 83 -', '88 - 86 83 - 79 . . . . . . . . . .', '. . . . . . . . r84 - 82 79 - 76 - .', '74 76 79 83 86 - - - - - 84 - 81 - 78 .'],
      ['brass', 1, '. . . . . . . 74 . . . . . . . .', '. . . . . . . 74 . 74 . . . . . .', '. . . . . . . 76 . . . . . . . .', '. . . . . . . 74 . . . 78 . 78 . .']] },
    b: { ch: ['D7', 'D7', 'C7', 'C7', 'G6', 'E7', 'A7', 'D7'], stride: true, k: FOUR, br: '..X...X...X...Xo', rd: RIDE, hh: FOOT, tb: 'l..h..l.h..l..h.', L: [
      ['tpt', 1, '~81 - - 78 - 81 - . 81 - 78 - 74 - - .', '~79 - - 76 - 79 - . 82 - 79 - 76 - - .', '83 - 79 . 74 - 79 . ~80 - 76 . 74 - 71 .', '73 - 76 . 79 - 76 . 78 . 78 . 74 - - .'],
      ['brass', 0.85, '. . . . . . . . . . . . . . 81 81', '. . . . . . . . . . . . . . 79 79', '. . . . . . . . . . . . . . 80 80', '. . . . . . . . 81 . 81 . 84 . . .'],
      ['clar', 0.6, '. . . . . . 86 90 . . . . . . . .', '. . . . . . 84 88 . . . . . . . .', '. . . . . . . . . . . . . . . .', '. . . . . . . . . . . . 86 84 81 78']] },
    c: { ch: ['B7', 'B7', 'E7', 'E7', 'A7', 'A7', 'D7', 'D7'], stride: true, k: FOUR, br: '..X...X...X...Xo', rd: RIDE, hh: FOOT, L: [
      ['clar', 1, '83 81 78 75 71 75 78 81 83 - - 87 - 83 . .', '80 83 86 88 86 83 80 76 74 - - 80 - 76 . .', '85 88 85 81 79 76 73 76 79 - - 81 - 85 . .', '86 84 81 78 74 78 81 84 86 . 86 . 84 . 81 .'],
      ['tbn', 0.8, '~59 - - - - - - . ~57 - - - 54 - - .', '~56 - - - - - - . ~59 - - - 62 - - .', '~61 - - - - - - . ~64 - - - 61 - - .', '~60 - - - - - - . 57 - 54 - 50 - - .'],
      ['pno', 0.8, '. . . 75 . 78 . . 81 . . 78 . 75 . .', '. . . 74 . 76 . . 80 . . 76 . 74 . .', '. . . 73 . 76 . . 79 . . 76 . 73 . .', '. . . 74 . 78 . . 81 . 81 . 78 . 74 .']] },
    d: { ch: ['Em7', 'Em7', 'A7', 'A7', 'Em7', 'Em7', 'D7', 'D7'], k: FOUR, tb: ['l.h.l.hhl.h.l.hh', 'l.h.l.hhl.hhl.h.'], wb: '..x...x...x...xx', br: '..x...x...x...x.', L: [
      ['xyl', 1.1, '88 . 86 83 . 79 . 76 . 79 . 83 86 . 83 .', '85 . 83 81 . 79 . 76 . 73 . 76 79 . 81 .', '83 . 86 88 . 91 . 88 . 86 . 83 79 . 83 .', '81 . 78 74 . 78 . 81 . 84 . 86 90 . 93 .'],
      ['pno', 0.8, '76 . 74 71 . 67 . 64 . . . . . . . .', '73 . 71 69 . 67 . 64 . . . . . . . .', '71 . 74 76 . 79 . 76 . . . . . . . .', '69 . 66 62 . 66 . 69 . . . . . . . .'],
      ['tpt', 0.8, '. . . . . . . . . . . . ~79 - 76 -', '. . . . . . . . . . . . ~76 - 73 -', '. . . . . . . . . . . . ~79 - 76 -', '. . . . . . . . 78 - 81 - 84 - - .'],
      ['brass', 0.9, '. . . . . . . . . . . . . . . .', '. . . . . . . . . . . . 81 . 81 .', '. . . . . . . . . . . . . . . .', '. . . . . . . . 81 . . 81 . . 81 .']] },
    shout: { bars: 8, ch: ['G6', 'E7', 'A7', 'D7', 'G6', 'E7', 'A7', 'D7', 'C7', 'C#o', 'G6', 'E7', 'A7', 'D7', 'G6', 'D7'], k: FOUR, sn: ['..X...X...X.x.Xo', '..X...X...X.xxXx'], rd: 'X.xXX.xXX.xXX.xX', hh: FOOT, L: [
      ['brass', 1.25, '83 . 83 . . 86 - . 88 - 86 . 83 . 80 .', '85 . 85 . . 88 - . 90 - 88 . 84 . 81 .', '86 - - 83 . 86 - . 88 . 86 . 83 . 80 .', '81 . 85 . 88 . 90 . 90 - - - - - . .',
        '88 . . 88 . . 88 . 88 . . 85 . . 88 .', '86 . 83 . 86 - . . 86 . 83 . 88 - . .', '85 . 88 . 85 . 81 . 84 . 81 . 90 - . .', '91 . . 91 . . 91 - - - . . 90 . 90 .'],
      ['tbn', 1, '~55 - - - 62 - - . ~56 - - - 62 - - .', '~57 - - - 61 - - . ~60 - - - 57 - - .', '~59 - - - 62 - - . ~64 - - - 62 - - .', '~61 - - - 57 - - . ~54 - 57 - 60 - - .',
        '~60 - - - - - - . ~61 - - - - - - .', '~62 - - - - - - . ~64 - - - - - - .', '~61 - - - - - - . ~60 - - - - - - .', '~59 - - - 55 - - . 57 - 54 - 50 - - .'],
      ['clar', 0.8, '. . . . r91 - - - . . . . . . . .', '. . . . r93 - - - . . . . . . . .', '. . . . r91 - - - . . . . . . . .', '. . . . . . . . r93 - 90 - 86 - 84 -',
        '91 - 88 - 84 - 88 - 91 - 88 - 85 - 88 -', '91 - - - 86 - - - 92 - - - 88 - - -', '93 - - - 88 - - - 90 - - - 86 - - -', '91 88 86 83 79 83 86 88 90 - - - . . . .'],
      ['xyl', 0.8, '91 . 91 . . . . . . . . . . . . .', '93 . 93 . . . . . . . . . . . . .', '91 . 88 86 . 83 . . . . . . . . . .', '. . . . . . . . 86 . 90 . 93 . 96 .', '. . . . . . . . . . . . . . . .']] } },
    order: ['a', 'b', 'a', 'c', 'd', 'a', 'c', 'b', 'd'] },
  // frantic, E minor, on the tom-toms
  boss: { bpm: 238, swing: 0.24, gain: 1, heavy: true, secs: {
    a: { ch: ['Em6', 'Em6', 'Em6', 'B7'], k: FOUR, t: ['l.lmh.l.lml.hhm.', 'l.lmh.l.l.hmhml.'], hh: FOOT, riff: ['52 . . 55 . . 58 57 . 55 . 52 . . 50 51', '52 . . 55 . . 58 57 . 54 . 51 . 47 . 51'], L: [
      ['tbn', 1, '. . . . . . . . . . . . . . . .', '. . . . . . . . . . . . . . . .', '~64 - - - - - 61 . ~64 - - - 67 - - .', '~64 - - - 61 - - . ~63 - - - 59 - - .'],
      ['pno', 0.8, '. . . 67 . . 70 69 . 67 . 64 . . . .', '. . . 67 . . 70 69 . 66 . 63 . 59 . .'],
      ['clar', 0.9, '. . . . . . . . r83 - - 79 - 76 - .', '. . . . . . . . r81 - - 78 - 75 - .'],
      ['brass', 1, '76 . . . . . . . . . . . . . 76 76', '. . . . . . . . 75 . . . 78 . . .']] },
    b: { ch: ['Em6', 'Em6', 'F7', 'F7', 'Em6', 'C7', 'B7', 'B7'], k: FOUR, stride: true, t: '......h.....l.lm', sn: '..x...x...x...x.', rd: RIDE, L: [
      ['tpt', 1.1, '~76 - 79 - 82 - 81 79 - 76 - 73 . . . .', '~77 - 81 - 84 - 81 77 75 - 72 . . . . .', '~88 - 87 - 88 - 85 . 82 - 79 - 76 - . .', '83 . 81 . 78 . 75 . 71 . 75 . 78 . 81 .'],
      ['clar', 0.7, '. . . . . . . . . . . . 85 88 91 88', '. . . . . . . . . . . . 84 87 89 87', '. . . . . . . . . . . . 84 82 79 76', '. . . . . . . . 83 87 90 87 83 81 78 75'],
      ['brass', 1, '. . . . . . . . . . . . 79 . 79 .', '. . . . . . . . . . . . 81 . 81 .', '. . . . . . . . . . . . 82 . 82 .', '83 . . 83 . . 83 . . . . . . . . .']] },
    c: { ch: ['Em6', 'Em6', 'Em6', 'Em6', 'Em6', 'Em6', 'B7', 'B7'], nobass: true, k: 'x...x...x...x...', t: ['L.mlh.mll.mlhhmm', 'l.hml.hmlhmlhml.', 'llm.llh.llm.hhm.', 'lmhlmhlmhlmhmmll'], wb: ['................', '..x..x..x..x..x.'], tb: ['................', '................', 'h..l..h..l..h.l.', '................'], L: [ // drum break
      ['brass', 1.1, '76 . . . . . . . . . . . . . . .', '. . . . . . . . . . . . . . . .', '79 . . . . . . 76 . . . . . . . .', '. . . . . . . . 75 . 78 . 81 . 83 .'],
      ['xyl', 0.9, '. . . . . . . . 88 87 88 . 85 . 83 .', '. . . . . . . . 79 78 79 . 76 . . .', '. . . . . . . . 91 90 91 . 88 . 85 .', '. . . . . . . . . . . . . . . .']] },
    shout: { bars: 8, ch: ['Em6', 'Em6', 'C7', 'B7', 'Em6', 'Em6', 'F7', 'B7'], k: FOUR, sn: '..X...X...X...Xx', t: 'l.lm..l.l.lm..hm', rd: 'X.xXX.xXX.xXX.xX', L: [
      ['brass', 1.25, '88 . . 88 . 85 . 83 . 85 . 88 - . . .', '88 . . 88 . 84 . 82 . 83 . 87 - . . .', '88 . . 91 . 88 . 85 . 83 . 85 . 88 - .', '89 - - 87 . 84 . . 90 . 87 . 83 . 87 .', '91 - - - 88 - . . 91 . 88 . 85 . 83 .', '84 . 88 . 91 - . . 90 . 87 . 83 - . .', '88 . 85 . 88 . 91 . . 88 . 91 - - . .', '89 . 89 . . 87 . . 87 . 87 . 90 - - .'],
      ['tbn', 1, '~52 - - - 55 - - . ~61 - - - 59 - - .', '~60 - - - 58 - - . ~59 - - - 57 - - .', '~52 - - - 55 - - . ~61 - - - 64 - - .', '~65 - - - 63 - - . ~63 - - - 59 - - .'],
      ['clar', 0.8, '. . . . . . . . . . . . r91 - 88 -', '. . . . . . . . . . . . r90 - 87 -', '. . . . . . . . . . . . r91 - 88 -', 'r93 - 89 - 87 - 84 - 87 90 87 83 81 78 75 71']] } },
    order: ['a', 'b', 'c', 'a', 'b'] },
  // slow bluesy tag
  results: { bpm: 80, swing: 0.36, gain: 1.05, secs: {
    a: { ch: ['G6', 'C7', 'G6', 'G7', 'C7', 'Cm6', 'G6', 'D7'], stride: true, two: true, br: 'x.xxx.xxx.xxx.xx', st: 'x...x...x...x...', L: [
      ['tpt', 0.9, '. 74 - 77 ~74 - 71 - ~72 - - - 67 - - .', '~74 - 77 74 - 71 - - - - 65 - 67 - - .', '. 72 - 76 - 79 - 76 ~75 - - 79 - 75 - .', '74 - 71 - 67 - 64 - 66 - 69 - ~72 - - .'],
      ['pno', 0.7, '. . . . . . . . . . . 82 84 82 79 76', '. . . . . . . 79 82 83 . . . . . .', '. . . . . . . . . . . . . . . .', '. . . . . . . . 78 . 81 . 84 . . .']] },
    b: { ch: ['G6', 'E7', 'A7', 'D7', 'G6', 'C7', 'G6', 'D7'], stride: true, two: true, br: 'x.xxx.xxx.xxx.xx', st: 'x...x...x...x...', wb: ['................', '................', '................', '..........x.x.x.'], L: [
      ['clar', 0.75, '83 - - 79 - 74 - - 80 - - 76 - 74 - .', '81 - - 79 - 76 - - 78 - - 74 - 72 - .', '71 - 74 - 79 - 83 - 82 - 79 - 76 - - .', 'r83 - 79 - - - - . . . . . . . . .'],
      ['tbn', 0.7, '~59 - - - - - - . ~56 - - - - - - .', '~61 - - - - - - . ~60 - - - - - - .', '~59 - - - - - - . ~58 - - - - - - .', '~55 - - - - - - . 54 - - - . . . .']] } },
    order: ['a', 'b'] },
};
// the last boss gets the boss tune up a tone and flat out, then again higher when he goes all in
{ const K = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'], ALT = { 'C#': 'Db', 'D#': 'Eb', 'F#': 'Gb', 'G#': 'Ab', 'A#': 'Bb' }, up = (n) => (x) => typeof x === 'string' ? x.split(' ').map((k) => k.replace(/^(\D*)(\d+)$/, (_, p, v) => p + (+v + n))).join(' ') : x, chd = (n) => (c) => c.replace(/^[A-G][b#]?/, (r) => K[(K.indexOf(ALT[r] || r) + n) % 12]);
  const lift = (n, bpm) => { const B = SONGS.boss, secs = {}; for (const k in B.secs) { const s = B.secs[k]; secs[k] = { ...s, ch: s.ch.map(chd(n)), ...(s.riff ? { riff: s.riff.map(up(n)) } : {}), ...(s.L ? { L: s.L.map(([i, v, ...r]) => [i, v, ...r.map(up(n))]) } : {}) }; } return { ...B, bpm, secs }; };
  SONGS.final = lift(2, 252); SONGS.allin = lift(4, 268); }
for (const song of Object.values(SONGS)) for (const s of Object.values(song.secs)) { // parse once
  const row = (x) => {
    const tk = x.split(' '), out = new Array(16).fill(null);
    tk.forEach((c, i) => {
      if (c === '.' || c === '-') return;
      let len = 1; while (tk[i + len] === '-') len++;
      out[i] = { n: +c.replace(/^\D+/, ''), len, scoop: c[0] === '~', run: c[0] === 'r' };
    });
    return out;
  };
  s.bars ||= 4; s.chords = s.ch.map(chord);
  for (const k of ['k', 'sn', 'br', 'st', 'rd', 'hh', 'wb', 'tb', 't']) if (typeof s[k] === 'string') s[k] = [s[k]];
  if (s.riff) s.riff = s.riff.map(row);
  s.L = (s.L || []).map(([inst, v, ...rows]) => ({ inst, v, rows: rows.map(row) }));
  for (const l of s.L) if (l.inst === 'brass') l.rows.forEach((r, bi) => r.forEach((q, i) => { // two chord tones under the lead
    if (!q) return; q.under = [];
    const pcs = s.chords[(bi * 2 + (i >> 3)) % s.chords.length].pcs;
    for (let m = q.n - 2; q.under.length < 2 && m > q.n - 14; m--) if (pcs.includes(m % 12) && (!q.under.length || q.under[0] - m > 1)) q.under.push(m);
  }));
}
export { SONGS as _SONGS, CH as _CH };
const at = (arr, bar) => arr[bar % arr.length];

// ================================================================ Rendering patches to buffers
const OAC = () => globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
function renderOffline(oc) {
  return new Promise((res, rej) => {
    oc.oncomplete = (e) => res(e.renderedBuffer);
    const p = oc.startRendering();
    if (p && p.then) p.then(res, rej);
  });
}
async function bake(def, seed, freq) {
  const ch = def.ch || 1, oc = new (OAC())(ch, Math.ceil((def.d + 0.03) * SR), SR);
  def.f(new Synth(oc, seed), freq);
  const src = await renderOffline(oc);
  // saturate, then set loudness
  const data = []; let peak = 1e-6;
  for (let c = 0; c < ch; c++) { const x = src.getChannelData(c); data.push(x); for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i])); }
  const dr = def.dr || 0.8, k = dr / peak, len = data[0].length, W = 4410, H = 1102;
  let loud = 1e-9; peak = 1e-6;
  const pow = new Float32Array(len);
  for (const x of data) {
    let hp = 0;
    for (let i = 0; i < len; i++) { const y = Math.tanh(x[i] * k); x[i] = y; peak = Math.max(peak, Math.abs(y)); hp += 0.03 * (y - hp); const z = y - hp; pow[i] += (z * z) / ch; } // ~210Hz highpass
  }
  for (let s = 0; s < len; s += H) { let e = 0; for (let i = s; i < Math.min(len, s + W); i++) e += pow[i]; loud = Math.max(loud, e / W); }
  const g = def.lv === undefined ? 0.8 / peak : db(def.lv) / Math.sqrt(loud);
  const hot = peak * g > 0.95;
  const fade = 400;
  for (const x of data) for (let i = 0; i < len; i++) {
    let y = x[i] * g; if (hot) y = 0.95 * Math.tanh(y / 0.95 * 1.05);
    if (i > len - fade) y *= (len - i) / fade;
    x[i] = y;
  }
  return src;
}

// ================================================================ Engine
// The library is rendered once per page and shared by every engine.
const lib = new Map(), jobs = [], waiting = new Map(), instSamples = {}; // instSamples: name -> [{m, buf}]
let musicReady = false, readyP = null;
const nowMs = () => (globalThis.performance ? performance.now() : Date.now());
function queueAll() {
  let seed = 1;
  const sfx = (n) => { const d = SFX[n]; for (let i = 0; i < (d.n || 1); i++) { const sd = seed++ * 7919; jobs.push({ key: n, run: async () => { const b = await bake(d, sd); if (!lib.has(n)) lib.set(n, []); lib.get(n).push(b); } }); } };
  const names = Object.keys(SFX);
  names.slice(0, 2).forEach(sfx); // menu taps first, then the band, then everything else
  for (const n of Object.keys(INST)) { const d = INST[n]; for (const m of d.at || [0]) { const sd = seed++ * 7919; jobs.push({ key: '~' + n, run: async () => { const b = await bake(d, sd, m && mtof(m)); (instSamples[n] ||= []).push({ m, buf: b }); } }); } }
  jobs.push({ key: '~', run: async () => { musicReady = true; } });
  names.slice(2).forEach(sfx);
}
function loadLibrary() {
  if (!readyP) readyP = (async () => {
    if (!OAC()) return;
    queueAll();
    while (jobs.length) {
      const j = jobs.shift();
      try { await j.run(); } catch (e) { bakeErrors.push(j.key + ': ' + e.message); } // one bad patch must not silence the rest
      const w = waiting.get(j.key);
      if (w) { waiting.delete(j.key); if (nowMs() - w.at < 180) w.go(); }
    }
  })();
  return readyP;
}
const bakeErrors = [];

const LOOKAHEAD = 0.22, TICK = 45;
const MAX_SFX = 16, MAX_MUS = 23; // plus one for the film crackle = 40
const MIX = { kick: 0.36, bdrum: 0.6, snare: 0.42, brush: 0.33, stir: 0.14, roll: 0.24, ride: 0.22, chick: 0.22, splash: 0.2, crash: 0.26, wood: 0.32, teml: 0.38, temh: 0.36, toml: 0.6, tomm: 0.52, tomh: 0.46, bass: 0.42, pno: 0.3, clar: 0.18, tpt: 0.31, tbn: 0.34, brass: 0.4, xyl: 0.36, film: 0.2 };
const BUS = { kick: 'dr', bdrum: 'dr', snare: 'dr', brush: 'dr', stir: 'dr', roll: 'dr', ride: 'dr', chick: 'dr', splash: 'dr', crash: 'dr', toml: 'dr', tomm: 'dr', tomh: 'dr', wood: 'pc', teml: 'pc', temh: 'pc', xyl: 'pc', bass: 'bs', pno: 'pn', clar: 'cl', tpt: 'mt', tbn: 'mt', brass: 'br' };
const BUSES = { dr: 0, pc: 0.22, bs: 0, pn: -0.18, cl: 0.2, mt: -0.12, br: 0.12 }; // pan: narrow, the source is one horn

/** @param {BaseAudioContext} [context] optional: use this context (e.g. an OfflineAudioContext in tests) instead of making one on unlock() */
export function createAudio(context) {
  let ctx = null, N = null, timer = 0, userSuspended = false, unlockedAt = -1e9, hiddenBySelf = false;
  const live = new Map(), sfxLive = [], lastAt = new Map();
  const drops = {}, musEnds = []; let musCount = 0, peakMus = 0, peakSfx = 0, started = 0, ended = 0;
  const vol = { master: 0.9, sfx: 1, music: 0.7 };
  const offline = !!(context && typeof context.startRendering === 'function');

  // ---------------- graph
  function init(c) {
    ctx = c;
    const gain = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
    // One slow-attack compressor glues the mix and lets transients through; the soft clipper is the hard ceiling.
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -9; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = 0.03; comp.release.value = 0.14;
    const clip = ctx.createWaveShaper(), cv = new Float32Array(2049);
    for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2, a = Math.abs(x); cv[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.27 * Math.tanh((a - 0.7) / 0.27)); }
    clip.curve = cv;
    const half = gain(0.5); // shaper input spans +-2
    const trim = gain(0.72); // undoes the node's built-in makeup gain
    const master = gain(vol.master), sfx = gain(vol.sfx), music = gain(vol.music), musRev = gain(0.1), duck = gain(1);
    const muffle = ctx.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 18000; muffle.Q.value = 0.6;
    master.connect(comp); comp.connect(trim); trim.connect(half); half.connect(clip); clip.connect(ctx.destination);
    sfx.connect(master); duck.connect(music); music.connect(master); music.connect(musRev);
    // optical track: rumble and air cut off, valve-ish saturation between them, then a wobbling transport
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 115; hp.Q.value = 0.5;
    const horn = ctx.createBiquadFilter(); horn.type = 'peaking'; horn.frequency.value = 1500; horn.Q.value = 0.7; horn.gain.value = 3;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6200; lp.Q.value = 0.5;
    const warm = ctx.createWaveShaper(), wc = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = (i / 512 - 1) * 1.6; wc[i] = 0.66 * (Math.tanh(x + 0.12) - Math.tanh(0.12)); } warm.curve = wc;
    const drive = gain(0.95), wow = ctx.createDelay(0.05); wow.delayTime.value = 0.004;
    for (const [f, a] of [[0.63, 0.00045], [1.3, 0.00022], [7.1, 0.000014]]) { const l = ctx.createOscillator(), g = gain(a); l.frequency.value = f; l.connect(g); g.connect(wow.delayTime); l.start(); }
    muffle.connect(hp); hp.connect(horn); horn.connect(drive); drive.connect(warm); warm.connect(lp); lp.connect(wow); wow.connect(duck);
    // room: early slaps off wood panelling, then a short warm tail
    const rev = ctx.createConvolver(), rl = Math.floor(ctx.sampleRate * 1.15), ir = ctx.createBuffer(2, rl, ctx.sampleRate), r = rng(5);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch); let lp = 0;
      for (let i = 0; i < rl; i++) { const t = i / ctx.sampleRate, k = 0.55 * Math.exp(-t * 2.2) + 0.06; lp += k * ((r() * 2 - 1) - lp); d[i] = t < 0.012 ? 0 : lp * Math.exp(-t * 6.2); }
      for (const [t, a] of [[0.013, 0.6], [0.021, -0.45], [0.034, 0.4], [0.047, -0.3]]) d[Math.floor((t + ch * 0.0031) * ctx.sampleRate)] += a;
      for (let i = rl - 500; i < rl; i++) d[i] *= (rl - i) / 500;
    }
    rev.buffer = ir;
    const ret = gain(0.8); rev.connect(ret); ret.connect(master); musRev.connect(rev);
    const wet = [0, 0.13, 0.3].map((s) => { const g = gain(1); g.connect(sfx); if (s) { const x = gain(s * vol.sfx); x.base = s; g.connect(x); x.connect(rev); g.send = x; } return g; });
    N = { master, sfx, music, musRev, duck, muffle, wet, gain };
    N.decks = [0, 1].map(() => {
      const d = { out: gain(0), bus: {} }; d.out.connect(muffle);
      for (const k in BUSES) {
        const b = d.bus[k] = gain(1);
        if (BUSES[k] && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = BUSES[k]; b.connect(p); p.connect(d.out); } else b.connect(d.out);
      }
      return d;
    });
    applyLayers(0);
  }

  // ---------------- one-shots
  const running = () => offline || ctx.state === 'running' || (!userSuspended && nowMs() - unlockedAt < 400);
  function killVoice(v, t) {
    if (v.dead) return; v.dead = true;
    const i = sfxLive.indexOf(v); if (i >= 0) sfxLive.splice(i, 1);
    try { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, 0.006); v.src.stop(t + 0.04); } catch (e) { /* already stopped */ }
  }
  function track(src, nodes, onEnd) {
    live.set(src, nodes); started++;
    peakSfx = Math.max(peakSfx, sfxLive.length + 1);
    src.onended = () => { src.onended = null; ended++; live.delete(src); src.disconnect(); for (const n of nodes) n.disconnect(); if (onEnd) onEnd(); };
  }
  let shift = 0, pendingShift = null; // audible key lift
  function audibleShift(t) { if (pendingShift && t >= pendingShift.t - 0.03) { shift = pendingShift.s; pendingShift = null; } return shift; }

  function play(name, opts) {
    try {
      if (!ctx || !Object.prototype.hasOwnProperty.call(SFX, name) || !running()) return;
      const o = opts || {}, def = SFX[name], bufs = lib.get(name);
      if (!bufs) { // not rendered yet: jump the queue, and play if it lands soon enough to still feel connected
        const first = [], rest = []; for (const j of jobs) (j.key === name ? first : rest).push(j);
        if (first.length) { jobs.length = 0; jobs.push(...first, ...rest); }
        waiting.set(name, { go: () => play(name, opts), at: nowMs() });
        return;
      }
      const t = ctx.currentTime + 0.002 + clamp(num(o.delay, 0), 0, 20);
      const last = lastAt.get(name);
      if (last !== undefined && Math.abs(t - last) < (def.gap ?? 0.02)) return;
      const v = clamp(num(o.vol, 1), 0, 2); if (v <= 0.001) return;
      lastAt.set(name, t);
      let same = 0, oldest = null;
      for (const x of sfxLive) if (x.name === name) { same++; if (!oldest) oldest = x; }
      if (same >= (def.max || 2)) killVoice(oldest, Math.max(ctx.currentTime, Math.min(t, oldest.end)));
      else if (sfxLive.length >= MAX_SFX) { // steal the quietest class
        let q = sfxLive[0]; for (const x of sfxLive) if (x.lv < q.lv) q = x;
        if (q.lv > def.lv) return; killVoice(q, ctx.currentTime);
      }
      let rate = clamp(num(o.pitch, 1), 0.25, 5);
      if (def.base) rate = snapToKey(rate, def.base) * semis(def.lift ? LIFT : audibleShift(t));
      else rate *= 1 + (Math.random() * 2 - 1) * (def.jit ?? 0.035);
      const src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = bufs[(Math.random() * bufs.length) | 0]; src.playbackRate.value = rate;
      g.gain.value = v * (def.base ? 1 : 0.94 + Math.random() * 0.1);
      src.connect(g); const nodes = [g]; let tail = g;
      const pan = clamp(num(o.pan, 0), -1, 1);
      if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan * 0.85; g.connect(p); nodes.push(p); tail = p; }
      tail.connect(N.wet[def.wet || 0]);
      const voice = { name, src, g, lv: def.lv, end: t + src.buffer.duration / rate, dead: false };
      track(src, nodes, () => { voice.dead = true; const i = sfxLive.indexOf(voice); if (i >= 0) sfxLive.splice(i, 1); });
      sfxLive.push(voice); src.start(t);
      if (def.duck) dip(t, def.duck * Math.min(1, v), def.dt || 0.12);
    } catch (e) { /* sound must never break the game */ }
  }
  let duckUntil = 0, duckDepth = 0;
  function dip(t, depth, hold) {
    if (t < duckUntil && depth < duckDepth) return; // a gunshot must not cancel the jackpot's dip
    duckUntil = t + hold; duckDepth = depth;
    const p = N.duck.gain; p.cancelScheduledValues(t);
    p.setTargetAtTime(1 - depth, t, 0.012); p.setTargetAtTime(1, t + hold, 0.18);
  }

  // ---------------- sequencer
  let want = 'off', cur = null, deckI = 0, intensity = 0.4, low = 0, loaded = false, beatT = 0, film = null;
  // cur: {song, deck, oi (order index), bar (row), step, t, big (playing the shout chorus)}
  // Heat brings the band in: rhythm section, then clarinet, then plunger brass, then the full section.
  function applyLayers(t) {
    const x = loaded ? 1 : intensity, up = (a, b) => clamp((x - a) / (b - a), 0, 1);
    const calm = !cur || (cur.name !== 'fight' && cur.name !== 'boss');
    const L = calm ? { dr: 0.9, pc: 0.9, bs: 1, pn: 1, cl: 1, mt: 1, br: 0.85 }
      : { dr: 0.8 + 0.2 * x, pc: 0.5 + 0.5 * up(0.1, 0.4), bs: 1, pn: 1 - 0.2 * up(0.6, 1), cl: up(0.3, 0.45), mt: up(0.42, 0.6), br: up(0.58, 0.8) };
    if (loaded) for (const k in L) L[k] *= k === 'bs' || k === 'dr' ? 1 : 0.82;
    applyLayers.L = L;
    for (const d of N.decks) for (const k in L) d.bus[k].gain.setTargetAtTime(L[k], t, 0.12);
    const f = low > 0.01 ? 18000 * Math.pow(0.032, Math.min(1, low)) : 18000;
    N.muffle.frequency.setTargetAtTime(f, t, 0.15);
  }
  const SOFT = { ride: 1, chick: 1, stir: 1, brush: 1, wood: 1 };
  function note(inst, midi, t, dur, vel, d, scoop) {
    const set = instSamples[inst]; if (!set || (api._solo && api._solo !== inst)) return;
    const layer = applyLayers.L[BUS[inst]]; if (layer < 0.02) return;
    let busy = 0; // voices still sounding when this one starts
    for (let i = musEnds.length - 1; i >= 0; i--) { if (musEnds[i] > t) busy++; else if (musEnds[i] < ctx.currentTime) { musEnds[i] = musEnds[musEnds.length - 1]; musEnds.pop(); } }
    if (busy >= MAX_MUS || (SOFT[inst] && busy >= MAX_MUS - 5)) { drops[inst] = (drops[inst] || 0) + 1; return; }
    let s = set[0], rate = 1;
    if (s.m) { for (const x of set) if (Math.abs(x.m - midi) < Math.abs(s.m - midi)) s = x; rate = semis(midi - s.m); }
    const src = ctx.createBufferSource(), g = ctx.createGain(), v = vel * MIX[inst] * (0.94 + Math.random() * 0.12);
    t = Math.max(t + (Math.random() - 0.5) * 0.006, ctx.currentTime);
    src.buffer = s.buf; src.playbackRate.value = rate; g.gain.value = v; src.connect(g); g.connect(d.bus[BUS[inst]]);
    if (scoop) { src.playbackRate.setValueAtTime(rate * semis(inst === 'tbn' ? -4 : -2), t); src.playbackRate.exponentialRampToValueAtTime(rate, t + Math.min(inst === 'tbn' ? 0.17 : 0.09, dur * 0.5)); }
    src.start(t);
    const natural = s.buf.duration / rate, cut = dur && dur + 0.08 < natural;
    if (cut) { g.gain.setValueAtTime(v, t + dur); g.gain.setTargetAtTime(0, t + dur, 0.018); src.stop(t + dur + 0.09); }
    musEnds.push(t + (cut ? dur + 0.09 : natural));
    musCount++; peakMus = Math.max(peakMus, busy + 1);
    track(src, [g], () => { musCount--; });
  }
  const VEL = { X: 1, x: 0.75, o: 0.4 }, TOM = { l: 'toml', m: 'tomm', h: 'tomh', L: 'toml' }, BLOCK = { l: 'teml', h: 'temh' };
  function lane(arr, bar, i, inst, t, d, mul = 1) { if (!arr) return; const v = VEL[at(arr, bar)[i]]; if (v) note(inst, 0, t, 0, v * mul, d); }
  const secOf = (c) => (c.big && c.song.secs.shout) || c.song.secs[c.song.order[c.oi]];
  function step(c) {
    const song = c.song, d = c.deck, sp = 30 / song.bpm;
    let hitIt = false;
    if (c.step % 2 === 0 && loaded !== c.big) { // on the next beat, everybody up for the shout chorus (and down again after)
      c.big = loaded; hitIt = true; if (song.secs.shout) { c.bar = 0; c.step = 0; }
      c.shift = loaded ? LIFT : 0; pendingShift = { t: c.t, s: c.shift };
    }
    const sec = secOf(c), i = c.step, bar = c.bar, tr = c.shift, t = c.t + (i % 2 ? song.swing * sp : 0);
    const nb = bar * 2 + (i >> 3), ch = sec.chords[nb % sec.chords.length], nx = sec.chords[(nb + 1) % sec.chords.length], q = i % 8;
    const fill = bar === sec.bars - 1 && i >= 12 && (song.heavy || c.name === 'fight');
    // bass and stride first: they carry the tune if voices run short
    if (sec.riff) { const r = at(sec.riff, bar)[i]; if (r) { note('bass', r.n + tr, t, r.len * sp * 0.95, 1.1, d); note('tbn', r.n + tr, t, r.len * sp * 0.8, 0.7, d); } }
    else if (!sec.nobass && q % 2 === 0) {
      const r = fold(ch.root, 38), beat = q / 2, same = nx === ch, nr = fold(nx.root, 38);
      let n;
      if (sec.two) n = beat === 0 ? r : beat === 2 ? fold(r + 7, 38) : beat === 3 && nb % 2 ? nr + (nr > r ? -1 : 1) : null;
      else if (same) n = [r, r + ch.iv[1], r + 7, r + ch.iv[3]][beat];
      else if (nb % 4 === 3) n = [r + 12, r + ch.iv[3], r + 7, nr + 1][beat];
      else n = [r, r + ch.iv[1], r + 7, nr + (nr > r + 7 ? -1 : 1)][beat];
      if (n !== null) note('bass', n + tr, t, sp * (sec.two ? 3 : 1.75), beat % 2 ? 0.9 : 1, d);
    }
    if (sec.stride && !c.big && q % 2 === 0) {
      if (q % 4 === 0) note('pno', fold(ch.root + (q ? 7 : 0), 43) + tr, t, sp * 1.1, 0.75, d);
      else for (const m of ch.pah) note('pno', m + tr, t, sp * 0.7, 0.55, d);
    }
    // tunes
    for (const l of sec.L) {
      const m = at(l.rows, bar)[i]; if (!m) continue;
      const len = m.len > 1 ? (m.len - 0.35) * sp : sp * (i % 2 ? 0.6 : 0.85), v = l.v * (i % 2 ? 0.95 : 1);
      if (m.run) { const g = Math.min(0.045, sp * 0.3); for (let k = 0; k < 3; k++) note(l.inst, m.n - 3 + k + tr, t + k * g, g, v * 0.75, d); note(l.inst, m.n + tr, t + 3 * g, Math.max(0.08, len - 3 * g), v, d); }
      else note(l.inst, m.n + tr, t, l.inst === 'pno' || l.inst === 'xyl' ? len + 0.12 : len, v, d, m.scoop);
      if (m.under) for (const u of m.under) note('brass', u + tr, t, len, v * 0.8, d);
    }
    // drums
    lane(sec.k, bar, i, c.big && i % 4 === 0 ? 'bdrum' : 'kick', t, d, c.big ? 0.95 : i % 4 ? 0.6 : 0.8);
    if (fill) note(['snare', 'snare', 'tomh', 'toml'][i - 12], 0, t, 0, 0.75 + (i - 12) * 0.08, d);
    else {
      lane(sec.sn, bar, i, 'snare', t, d); lane(sec.br, bar, i, c.name === 'fight' && i % 4 === 2 && intensity > 0.55 ? 'snare' : 'brush', t, d, 0.85);
      if (sec.t) { const n = TOM[at(sec.t, bar)[i]]; if (n) note(n, 0, t, 0, i % 4 === 0 ? 1 : 0.75, d); }
    }
    lane(sec.rd, bar, i, 'ride', t, d); lane(sec.hh, bar, i, 'chick', t, d); lane(sec.st, bar, i, 'stir', t, d); lane(sec.wb, bar, i, 'wood', t, d);
    if (sec.tb) { const n = BLOCK[at(sec.tb, bar)[i]]; if (n) note(n, 0, t, 0, 0.85, d); }
    if (hitIt || (i === 0 && bar === 0 && c.played)) { const hot = c.big || song.heavy || c.name === 'fight'; note(hot ? 'crash' : 'splash', 0, t, 0, hitIt || c.big ? 1 : 0.6, d); if (hitIt) note('bdrum', 0, t, 0, 1.1, d); }
    if (i === 12 && bar === sec.bars - 1 && c.name === 'menu') note('roll', 0, t, 0, 0.5, d);
    c.played = true;
  }
  function advance(c) {
    c.t += 30 / c.song.bpm;
    if (++c.step > 15) { c.step = 0; if (++c.bar >= secOf(c).bars) { c.bar = 0; if (!(c.big && c.song.secs.shout)) c.oi = (c.oi + 1) % c.song.order.length; } }
  }
  const curName = () => (cur ? cur.name : 'off');
  // the projector: crackle runs only while there is music
  function filmOn(t) {
    if (film || !instSamples.film) return;
    const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = instSamples.film[0].buf; src.loop = true;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(MIX.film, t + 0.4); src.connect(g); g.connect(N.duck); src.start(t); film = { src, g }; track(src, [g]);
  }
  function filmOff(t) { if (!film) return; film.g.gain.cancelScheduledValues(t); film.g.gain.setTargetAtTime(0, t, 0.12); film.src.stop(t + 0.8); film = null; }
  function swap(t) {
    const old = cur;
    if (old) { const g = old.deck.out.gain; g.cancelScheduledValues(t); g.setValueAtTime(old.song.gain, t); g.setTargetAtTime(0, t, 0.12); }
    cur = null;
    if (SONGS[want]) {
      deckI ^= 1;
      const song = SONGS[want], deck = N.decks[deckI], g = deck.out.gain;
      cur = { name: want, song, deck, oi: 0, bar: 0, step: 0, t, big: false, shift: old ? old.shift : 0, played: !!old };
      if (!loaded && cur.shift) { cur.shift = 0; pendingShift = { t, s: 0 }; }
      g.cancelScheduledValues(t); g.setValueAtTime(old ? song.gain * 0.35 : 0.0001, t); g.linearRampToValueAtTime(song.gain, t + (old ? 0.15 : 0.03));
      applyLayers(ctx.currentTime); filmOn(t);
    } else { pendingShift = { t, s: 0 }; filmOff(t); }
  }
  /** schedule everything due before ctx time `until` */
  function schedule(until, now = ctx.currentTime) {
    if (musicReady) {
      if (!cur && want !== 'off') swap(now + 0.06);
      // after a stall or a hidden tab, move silently along the song: no burst of late notes
      if (cur && cur.t < now - 0.03) while (cur.t < now + 0.02) advance(cur);
      while (cur && cur.t < until) {
        if (cur.name !== want && cur.step % 2 === 0) { swap(cur.t); continue; }
        step(cur); advance(cur);
      }
    }
    if (low > 0.05) {
      if (beatT < now) beatT = now + 0.05;
      while (beatT < until) { play('_heart', { vol: 0.35 + 0.65 * low, delay: Math.max(0, beatT - ctx.currentTime) }); beatT += 1.05 - 0.4 * low; }
    }
  }
  function tick() { try { if (ctx && ctx.state === 'running') schedule(ctx.currentTime + LOOKAHEAD); } catch (e) { /* keep the timer alive */ } }

  // ---------------- lifecycle
  const kick = () => { if (ctx && !userSuspended && ctx.state !== 'running' && ctx.state !== 'closed' && !offline) { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } };
  function unlock() {
    try {
      unlockedAt = nowMs();
      if (!ctx) {
        const AC = context ? null : globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!AC && !context) return;
        let c = context;
        if (!c) { try { c = new AC({ latencyHint: 'interactive' }); } catch (e) { c = new AC(); } }
        boot(c);
      }
      kick();
    } catch (e) { /* no audio: play silently */ }
  }
  function boot(c) {
    init(c);
    if (offline) return;
    timer = setInterval(tick, TICK);
    if (globalThis.document) {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) { if (ctx.state === 'running') { hiddenBySelf = true; ctx.suspend().catch(() => {}); } }
        else if (hiddenBySelf) { hiddenBySelf = false; kick(); }
      });
      // iOS interrupts audio for calls and lock screen; any later touch brings it back
      for (const e of ['pointerup', 'touchend', 'keydown']) document.addEventListener(e, kick, { passive: true, capture: true });
    }
  }
  const setP = (p, v) => p.setTargetAtTime(v, ctx.currentTime, 0.03);

  const ready = loadLibrary();
  if (context) boot(context);

  const api = {
    unlock, play,
    setMusic(state) { want = SONGS[state] ? state : 'off'; },
    setIntensity(x) { x = clamp(num(x, 0), 0, 1); if (Math.abs(x - intensity) < 0.005) return; intensity = x; if (ctx) applyLayers(ctx.currentTime); },
    setLowHealth(x) { x = clamp(num(x, 0), 0, 1); if (Math.abs(x - low) < 0.01 && !(x === 0 && low)) return; low = x; if (ctx) applyLayers(ctx.currentTime); },
    setLoaded(b) { b = !!b; if (b === loaded) return; loaded = b; if (ctx) applyLayers(ctx.currentTime); },
    setVolumes(v) {
      for (const k of ['master', 'sfx', 'music']) if (v && Number.isFinite(v[k])) vol[k] = clamp(v[k], 0, 1.5);
      if (!ctx) return;
      setP(N.master.gain, vol.master); setP(N.sfx.gain, vol.sfx); setP(N.music.gain, vol.music);
      for (const w of N.wet) if (w.send) setP(w.send.gain, w.send.base * vol.sfx);
    },
    suspend() { userSuspended = true; try { if (ctx && !offline) ctx.suspend().catch(() => {}); } catch (e) { /* ignore */ } },
    resume() { userSuspended = false; try { kick(); } catch (e) { /* ignore */ } },
    // extras
    ready, // resolves when every patch is rendered
    _schedule: schedule,
    _stats: () => ({ live: live.size, music: musCount, sfx: sfxLive.length, peakMus, peakSfx, // most voices sounding at once
      started, ended, song: curName(), t: cur ? cur.t : 0, sec: cur ? cur.oi : -1, state: ctx ? ctx.state : 'none', jobs: jobs.length, bakeErrors,
      bytes: [...lib.values()].flat().concat(Object.values(instSamples).flat().map((x) => x.buf)).reduce((a, b) => a + b.length * b.numberOfChannels * 4, 0) }),
    _drops: drops, _solo: null,
  };
  return api;
}
