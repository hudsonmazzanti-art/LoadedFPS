// LOADED: all sound, synthesised in code.
//
// How it works: every effect and every instrument note is a small synth patch rendered once into an AudioBuffer by an
// OfflineAudioContext at load (off the main thread), loudness-matched, then replayed as ONE buffer source. So a six-layer gunshot
// costs a phone the same as a click. Music is sequenced live from those notes by a lookahead scheduler.
//
// Harmony: music lives in E dorian. Every tonal effect lives in G major pentatonic (G A B D E), which is a subset of it, so wins
// always agree with whatever chord is playing. The LOADED key lift is +2 semitones and tonal effects follow it.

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
}

// ================================================================ Sound effects
// lv: loudness in dB (loudest 100ms, bass-discounted so it reflects a phone speaker). d: seconds. base: midi note, makes it tonal and in key.
// n: variants. max: simultaneous voices. gap: min seconds between triggers. wet: 0 dry, 1 room, 2 hall. duck: music dip. dr: saturation. jit: random pitch
const G5 = 79;
const PENT = [67, 69, 71, 74, 76, 79, 81, 83, 86, 88, 91, 93, 95, 98, 100, 103];
const SFX = {
  ui_tap: { d: 0.12, lv: -27, jit: 0.02, f(s) { s.clack(1150, 0, 0.5, { d: 0.035 }); s.o('sine', 620, 0, 0.07, 0.5, { to: 420 }); } },
  ui_back: { d: 0.16, lv: -27, jit: 0.02, f(s) { s.clack(820, 0, 0.5, { d: 0.04 }); s.o('sine', 440, 0.01, 0.1, 0.5, { to: 240 }); } },

  // ---------------- guns: crack, bark (400-1800Hz for phones), falling body, sub, action, tail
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
  _heart: { d: 0.5, lv: -22, max: 2, jit: 0.01, f(s) { for (const [t, v] of [[0, 1], [0.2, 0.7]]) { s.sub(120, 50, t, 0.17, 1.4 * v); s.o('triangle', 210, t, 0.09, 0.8 * v, { to: 95 }); s.n('bandpass', 320, t, 0.05, 1.2 * v, { q: 1.2 }); } } },
};
export const SFX_NAMES = Object.keys(SFX).filter((n) => n[0] !== '_');

// ================================================================ Instruments. at = midi notes to sample (none = unpitched)
const INST = {
  kick: { d: 0.3, f(s) { s.sub(185, 50, 0, 0.26, 1); s.o('triangle', 330, 0, 0.05, 0.5, { to: 90 }); s.n('bandpass', 2600, 0, 0.012, 0.6); } },
  kick2: { d: 0.36, f(s) { s.sub(210, 44, 0, 0.32, 1); s.o('triangle', 420, 0, 0.09, 0.9, { to: 80 }); s.n('bandpass', 1900, 0, 0.02, 1); } },
  snare: { d: 0.26, f(s) { s.o('triangle', 330, 0, 0.09, 0.6, { to: 185 }); s.n('bandpass', 2100, 0, 0.19, 1.2, { q: 0.6 }); s.n('highpass', 5000, 0, 0.13, 0.4); } },
  rim: { d: 0.08, f(s) { s.clack(1700, 0, 0.6, { d: 0.03 }); s.o('triangle', 820, 0, 0.03, 0.6); } },
  hat: { d: 0.07, f(s) { s.n('highpass', 8000, 0, 0.05, 1); s.n('bandpass', 9500, 0, 0.03, 1, { q: 3 }); } },
  hato: { d: 0.36, f(s) { s.n('highpass', 7000, 0, 0.33, 1); s.n('bandpass', 9000, 0, 0.25, 1, { q: 3 }); } },
  shk: { d: 0.1, f(s) { s.n('bandpass', 6000, 0, 0.08, 1, { q: 1.4, a: 0.018 }); } },
  tamb: { d: 0.2, f(s) { for (const f of [6100, 7700, 9300]) s.n('bandpass', f, 0, 0.17, 1, { q: 16 }); s.n('highpass', 7000, 0, 0.03, 0.5); } },
  crash: { d: 1.7, f(s) { s.n('highpass', 4200, 0, 1.6, 0.8); s.n('bandpass', 6500, 0, 1.0, 0.8, { q: 2 }); s.n('bandpass', 3100, 0, 0.6, 0.6, { q: 3 }); } },
  congh: { d: 0.24, f(s) { s.o('sine', 370, 0, 0.21, 1, { to: 325, tt: 0.04 }); s.n('bandpass', 1300, 0, 0.018, 1.2); } },
  congl: { d: 0.32, f(s) { s.o('sine', 235, 0, 0.29, 1, { to: 205, tt: 0.05 }); s.n('bandpass', 900, 0, 0.02, 1.2); } },
  congs: { d: 0.11, f(s) { s.n('bandpass', 1900, 0, 0.055, 2, { q: 1.6 }); s.o('sine', 440, 0, 0.05, 0.6); } },
  tom: { d: 0.5, f(s) { s.o('sine', 210, 0, 0.45, 1, { to: 92, tt: 0.13 }); s.o('triangle', 260, 0, 0.13, 0.5, { to: 110 }); s.n('bandpass', 1000, 0, 0.03, 1); } },
  chk: { d: 0.07, f(s) { s.n('bandpass', 1500, 0, 0.04, 2, { q: 1.5 }); s.o('sawtooth', 196, 0, 0.03, 0.3, { hp: 500 }); } }, // muted string scratch
  bass: { d: 1.0, at: [35, 40, 45, 50, 55], f(s, f) { s.o('sawtooth', f, 0, 0.95, 0.55, { lp: 1900, lpTo: 260, lpT: 0.22, q: 3 }); s.o('sine', f, 0, 0.95, 0.8, { h: 0.15 }); s.o('triangle', f * 2, 0, 0.5, 0.32); s.n('bandpass', 1500, 0, 0.016, 0.8); } },
  pop: { d: 0.5, at: [47, 52, 57, 62], f(s, f) { s.o('sawtooth', f, 0, 0.42, 0.7, { lp: 5200, lpTo: 500, lpT: 0.14, q: 3 }); s.o('triangle', f, 0, 0.45, 0.6); s.n('highpass', 2600, 0, 0.014, 0.9); } },
  fuzz: { d: 0.8, at: [35, 40, 45, 50], dr: 4, f(s, f) { s.o('sawtooth', f, 0, 0.75, 0.7, { h: 0.2, lp: 2600, lpTo: 500, q: 2 }); s.o('square', f * 1.006, 0, 0.7, 0.4, { h: 0.2, lp: 1500 }); s.o('sine', f, 0, 0.7, 0.6, { h: 0.2 }); } },
  clav: { d: 0.5, at: [50, 55, 60, 65, 70], f(s, f) { s.o('square', f, 0, 0.42, 0.5, { hp: f * 1.3 }); s.o('sawtooth', f, 0, 0.36, 0.6, { hp: f * 1.1 }); s.o('sawtooth', f * 2, 0, 0.12, 0.25); s.n('highpass', 3000, 0, 0.01, 0.6); } },
  ep: { d: 1.9, at: [52, 57, 62, 67, 72], f(s, f) { s.o('sine', f, 0, 1.8, 1, { fm: 1, fi: 0.9, fd: 0.6 }); s.o('sine', f, 0, 0.5, 0.2, { fm: 14, fi: 0.12, fd: 0.1 }); s.o('sine', f * 2, 0, 0.9, 0.14); } },
  vib: { d: 1.8, at: [64, 69, 74, 79, 84], f(s, f) { s.o('sine', f, 0, 1.7, 1, { vib: 9, vr: 5.2 }); s.o('sine', f * 4, 0, 0.35, 0.28); s.o('sine', f * 9.9, 0, 0.06, 0.12); s.n('bandpass', 1700, 0, 0.012, 0.4); } },
  flute: { d: 1.8, at: [66, 71, 76, 81], f(s, f) { s.o('triangle', f, 0, 1.75, 0.8, { a: 0.045, h: 1.2, vib: 22, vr: 5.3, vt: 0.4 }); s.o('sine', f * 2, 0, 1.6, 0.2, { a: 0.05, h: 1 }); s.n('bandpass', f * 2, 0, 1.4, 0.5, { a: 0.02, q: 5 }); s.n('bandpass', f * 1.5, 0, 0.07, 0.8, { q: 2 }); } },
  brass: { d: 0.9, at: [50, 55, 60, 65, 70, 75], f(s, f) { for (const det of [-10, 0, 9]) s.o('sawtooth', f, 0, 0.85, 0.4, { a: 0.016, h: 0.5, det, lp: 700, lpTo: 4200, lpT: 0.06, q: 1.3 }); } },
  str: { d: 2.4, at: [59, 64, 69, 74, 79, 84], f(s, f) { for (const det of [-14, -4, 5, 13]) s.o('sawtooth', f, 0, 2.3, 0.3, { a: 0.09, h: 1.8, det, lp: 3400, hp: 250, vib: 9, vr: 5.6 + det * 0.03 }); } },
};

// ================================================================ Songs
// 16 steps to a bar. Drum lanes: X accent, x hit, o ghost. Lines: numbers, '-' holds, '.' rests, 'x' muted, '^' popped.
// bass and clav numbers are semitones above the chord root; mel numbers are midi notes. Arrays cycle over the section's bars.
const CH = {
  Em9: [40, 55, 59, 62, 66], A13: [45, 55, 59, 61, 66], Cj9: [36, 52, 55, 59, 62], Bm7: [47, 57, 59, 62, 66], Am9: [45, 55, 59, 60, 64], D13: [38, 54, 59, 60, 64],
  Gj9: [43, 54, 57, 59, 62], E79: [40, 56, 62, 67], B79: [47, 57, 62, 63], F7: [41, 57, 63, 67], G13: [43, 53, 59, 64], C13: [36, 58, 64, 69], Em6: [40, 55, 59, 61], E7: [40, 56, 59, 62],
};
const SONGS = {
  menu: { bpm: 96, swing: 0.2, gain: 1, secs: {
    a: { ch: ['Em9', 'A13'], bars: 4, k: ['X.....x.x..x....', 'X.....x...x...x.'], s: '....X.......X..o', h: 'x.xxx.x.x.xxx.x.', c: ['l..h..s.l.h.h.s.', 'l..h..s.l.hhl.s.'], 
      bass: ['0 . . 0 . . x 10 ^12 . . 10 . x 7 .', '0 . . 0 . . x 7 ^12 . . 10 . 9 7 5'], ep: ['x......x........', 'x......x..x.....'], clav: ['. . x . . 12 x . . . x 15 . x . .', '. . x . . 12 x . . 17 x . 16 x . x'] },
    a1: { like: 'a', mel: ['vib', '. . . . 71 . 74 . 76 - - . 74 . 71 .', '73 - - - . . 69 . 66 - - - . . . .', '. . . . 71 . 74 . 78 - - . 76 . 74 .', '73 . 74 . 73 . 69 . 71 - - - - - . .'] },
    b: { ch: ['Cj9', 'Bm7', 'Am9', 'D13'], bars: 4, k: 'X.....x.x.......', s: '....X.......X...', h: 'x.x.x.x.x.x.x.xx', c: 'l..h..s.l.h.h.s.',
      bass: ['0 . . . 7 . x 11 ^12 . 7 . 4 . 2 .', '0 . . . 7 . x 10 ^12 . 10 . 7 . 5 .', '0 . . . 7 . x 10 ^12 . 7 . 3 . 2 .', '0 . . 0 7 . x 10 ^12 . 10 . 9 . x 1'], ep: ['x...........x...', 'x......x........'],
      mel: ['flute', '79 - - - 76 - 74 - 71 - - - . . 74 .', '78 - - - 74 - 71 - 69 - - - . . . .', '72 - - 71 - - 69 - 67 - - - 64 - 67 -', '66 - - - 69 - - - 72 - 71 - 69 - - -'] },
    c: { ch: ['Em9', 'Em6'], bars: 4, k: 'X.........x.....', s: '................', r: '...x..x...x.x...', h: '..x...x...x...x.', c: ['l.hhl.s.l.hsl.hh', 'l.hhl.s.l.h.llss'], bass: ['0 . . . . . . . . . 7 . 10 . ^12 .', '0 . . . . . . 0 . . 9 . 7 . 3 .'],
      mel: ['vib', '83 . 79 . 78 . 74 . 71 . 74 . . . . .', '85 . 79 . 78 . 73 . 71 . 67 . . . . .', '83 . 79 . 78 . 74 . 76 . 71 . 69 . 67 .', '66 - - - - - - - . . . . . . . .'], str: ['Em9', 'Em6'] },
    d: { like: 'a', ch: ['Em9', 'A13'], br: ['..........x..X..', '................'], mel: ['flute', '. . 83 - - - 81 . 78 - 76 - . . 74 .', '76 - - - 73 - - - . . . . . . . .', '. . 71 - 74 - 76 . 78 - - . 81 - 78 -', '76 - - - - - - - . . 73 . 74 . 73 .'] } },
    order: ['a', 'a1', 'd', 'b', 'a1', 'c', 'b', 'd'] },
  shop: { bpm: 106, swing: 0.1, gain: 0.95, secs: {
    a: { ch: ['Gj9', 'E7', 'Am9', 'D13'], bars: 4, k: 'X.....x.X.....x.', s: '................', r: 'x..x..x...x.x...', h: 'x.x.x.x.x.x.x.x.', sh: 'xoxoxoxoxoxoxoxo', c: 'l...hh..l...h.s.',
      bass: ['0 - - . 7 . 0 . 7 - - . 0 . 7 .', '0 - - . 7 . 0 . 7 - - . 4 . 7 .', '0 - - . 7 . 0 . 7 - - . 0 . 7 .', '0 - - . 7 . 0 . 9 - - . 7 . 4 .'], ep: ['x..x...x..x.....', '..x...x...x..x..'] },
    a1: { like: 'a', mel: ['vib', '74 . 78 . 81 - - 79 . . 78 . 74 . 71 .', '74 - - . 71 . 68 . 71 - - - . . . .', '72 . 76 . 79 - - 78 . . 76 . 72 . 71 .', '69 - - . 71 . 72 . 78 - - - 76 . 74 .'] },
    b: { like: 'a', ch: ['Cj9', 'D13', 'Bm7', 'Em9'], mel: ['flute', '79 - - - - - 76 - 71 - 74 - 76 - - -', '78 - - - - - 74 - 69 - 72 - 74 - - -', '74 - - - 78 - - - 81 - - 78 - - 74 -', '76 - - - - - - - . . . . . . . .'] },
    c: { like: 'a', k: 'X.......X.......', ep: ['x...............'], c: ['l.h.hhs.l.h.h.ss'], mel: ['vib', '86 . 83 . 81 . 78 . . . 81 . . . . .', '83 . 80 . 78 . 74 . . . 76 . . . . .', '84 . 79 . 76 . 72 . . . 79 . . . . .', '78 . 76 . 72 . 69 . 71 . . . . . . .'] } },
    order: ['a1', 'b', 'a', 'c', 'b', 'a1'] },
  fight: { bpm: 124, swing: 0.06, gain: 1.05, secs: {
    a: { ch: ['Em9'], bars: 4, k: ['X..x..x...x..x..', 'X..x..x.x.x...x.'], s: '....X..o.o..X..o', h: 'xoxoxoxoxoxoxoxo', o: '..............x.', sh: 'xoxxxoxxxoxxxoxx', c: ['l.hhs.hhl.hhs.lh', 'l.hhs.h.llhhs.ss'], tb: '....x.......x...',
      bass: ['0 . x 0 . 10 12 . 0 . x ^12 . 10 7 10', '0 . x 0 . 10 12 . 3 . 5 . x 6 7 10'], clav: ['12 x . 15 x . 17 x . x 19 . 22 x 19 17', '12 x . 15 x . 17 x . 18 17 . 15 x 12 x'], br: ['X..x............', '................', 'X..x......x.....', '............x.X.'] },
    a1: { like: 'a', str: ['. . . . . . . . 71 - - - 74 - - -', '76 - - - - - - - - - - - 78 - 76 -', '74 - - - 71 - - - 69 - - - 71 - - -', '67 - - - - - - - 66 - - - - - - -'] },
    b: { ch: ['G13', 'A13', 'Cj9', 'B79'], bars: 4, k: 'X..x..x.X.x...x.', s: '....X..o....X.oo', h: 'x.x.x.x.x.x.x.x.', o: '..x...x...x...x.', sh: 'xoxxxoxxxoxxxoxx', c: 'l.hhs.hhl.hhs.lh', tb: '....x.......x.x.',
      bass: ['0 . 0 x ^12 . 10 . 0 . x 0 . 7 9 10', '0 . 0 x ^12 . 10 . 0 . x 0 . 7 9 10', '0 . 0 x ^12 . 7 . 0 . x 0 . 7 11 12', '0 . 0 x ^12 . 10 . 0 . x 3 . 2 -2 -5'], clav: ['. x 16 x . x 16 x . x 21 x 19 . 16 x'], br: ['X.....x...X.....', 'X.....x...X.....', 'X.....x...X.....', 'X.X.X...X..X..X.'],
      str: ['83 - - - 81 - - - 79 - - - 77 - - -', '79 - - - - - 81 - 85 - - - - - - -', '83 - - - 79 - - - 76 - - - 74 - - -', '75 - - - 78 - - - 81 - - - 83 - - -'] },
    c: { ch: ['Em6'], bars: 4, k: ['X.........x.....', 'X.........x...x.'], s: ['................', '..............oo'], r: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', c: ['l.hhs.hhlhlhs.hh', 'lhlhs.hhllhhssss'], sh: 'xoxxxoxxxoxxxoxx', bass: ['0 . . . . . x . 0 . 3 . 5 . 6 7', '0 . . . . . x . ^12 . 10 . 7 . 5 3'],
      clav: ['12 x x 15 x x 12 x x 17 x x 15 x x x'], mel: ['flute', '83 - - 81 - - 79 - 76 - - - . . 79 .', '78 - 76 - 73 - 71 - - - - - . . . .', '. . 88 - 86 - 83 - 81 - 79 - 76 - 79 -', '76 - - - - - - - . . . . . . . .'] },
    d: { like: 'a', ch: ['Em9', 'Em9', 'A13', 'A13'], br: ['..X..X..X.......', '............X.X.', '..X..X..X.......', '........X..X..X.'], mel: ['vib', '88 . 86 . 83 . 81 . 83 . 79 . 76 . . .', '. . . . . . . . 79 . 81 . 83 . . .', '88 . 85 . 83 . 81 . 79 . 78 . 76 . . .', '73 . 76 . 79 . 81 . 85 . . . . . . .'] } },
    order: ['a', 'a1', 'd', 'b', 'a', 'c', 'a1', 'b', 'd', 'c'] },
  boss: { bpm: 140, swing: 0, gain: 1.05, heavy: true, secs: {
    a: { ch: ['E79'], bars: 4, k: ['X..xX...x.x.X...', 'X..xX...x.x.X.x.'], s: '....X.......X..o', h: 'x.x.x.x.x.x.x.x.', o: 'X...............', t: ['................', '..........x.xxxx'], c: 'l.hhl.hhl.hhl.ss', sh: 'x.xxx.xxx.xxx.xx',
      bass: ['0 . 0 1 . 0 . 3 . 0 . 0 6 . 5 3', '0 . 0 1 . 0 . 3 . 0 . 10 . 7 6 5'], clav: ['12 x x 15 x x 18 x x 17 x x 15 x 13 x'], br: ['X.......X.......', '..............X.', 'X.......X.......', '........X..X..X.'] },
    a1: { like: 'a', str: ['76 - - - - - - - 77 - - - - - - -', '79 - - - - - - - 77 - - - 74 - - -', '76 - - - - - - - 82 - - - - - - -', '81 - - - 79 - - - 77 - - - 74 - - -'] },
    b: { ch: ['F7', 'E79', 'C13', 'B79'], bars: 4, k: 'X.x...x.X.x...x.', s: '....X.......X.x.', h: 'xxxxxxxxxxxxxxxx', o: 'X...............', t: '......x.......xx', c: 'l.hhl.hhl.hhl.ss', bass: ['0 0 . 0 . 0 12 . 0 0 . 0 . 7 10 .', '0 0 . 0 . 0 12 . 0 0 . 0 . 7 10 .', '0 0 . 0 . 0 12 . 0 0 . 0 . 7 10 .', '0 0 . 0 . 0 12 . 0 . 3 . 0 . -2 -5'],
      br: ['X..X..X.........', 'X..X..X.........', 'X..X..X.........', 'X..X..X.X.X.X.X.'], str: ['81 - 79 - 77 - 75 - 77 - - - - - - -', '79 - 77 - 76 - 74 - 76 - - - - - - -', '76 - 74 - 72 - 70 - 72 - - - 76 - - -', '75 - - - 78 - - - 81 - - - 84 - - -'] },
    c: { ch: ['Em6'], bars: 4, k: 'X.......x.......', s: '........X.......', h: '....x.......x...', o: 'X...............', t: ['x..x..x.x..x..x.', 'x..x..x.x.xxx.xx'], bass: ['0 - - - - - 1 - 0 - - - - - 3 -', '0 - - - - - 6 - 5 - - - 3 - 1 -'], br: ['X...............', '................'],
      mel: ['vib', '88 . 87 . 88 . 83 . 79 . 76 . . . . .', '85 . 84 . 85 . 79 . 76 . 73 . . . . .', '88 . 87 . 88 . 91 . 90 . 88 . 83 . 79 .', '78 . 79 . 78 . 75 . 71 . . . . . . .'] } },
    order: ['a', 'a1', 'b', 'a', 'c', 'a1', 'b'] },
  results: { bpm: 88, swing: 0.26, gain: 0.95, secs: {
    a: { ch: ['Cj9', 'Bm7', 'Am9', 'Em9'], bars: 4, k: 'X.......x.......', s: '................', r: '....x.......x...', h: 'x...x..xx...x..x', sh: '..x...x...x...x.', bass: ['0 - - - . . 7 . 11 - - - . . 7 .', '0 - - - . . 7 . 10 - - - . . 7 .', '0 - - - . . 7 . 10 - - - . . 3 .', '0 - - - . . 7 . ^12 - 10 - 7 - 3 -'], ep: ['x.........x.....', 'x......x........'] },
    a1: { like: 'a', mel: ['vib', '. . 74 . 76 . 79 - - - 83 - - - 81 .', '78 - - - - - 74 - 71 - - - . . . .', '. . 71 . 72 . 76 - - - 79 - - - 78 .', '74 - - - 71 - - - - - . . . . . .'] },
    b: { like: 'a', ch: ['Am9', 'D13', 'Gj9', 'E7'], mel: ['flute', '. . . . 76 - 79 - 83 - - - 81 - 79 -', '78 - - - - - 76 - 74 - - - . . . .', '. . . . 74 - 78 - 81 - - - 79 - 78 -', '76 - - - 74 - - - 71 - - - . . . .'] } },
    order: ['a1', 'b', 'a', 'a1', 'b'] },
};
for (const song of Object.values(SONGS)) { // parse once
  for (const k in song.secs) if (song.secs[k].like) song.secs[k] = { ...song.secs[song.secs[k].like], ...song.secs[k] };
  const line = (x) => { // -> [step] = {n, len, x, pop}
    const tk = x.split(' '), out = new Array(16).fill(null);
    tk.forEach((c, i) => {
      if (c === '.' || c === '-') return;
      let len = 1; while (tk[i + len] === '-') len++;
      out[i] = c === 'x' ? { x: true, len: 1 } : { n: +c.replace('^', ''), pop: c[0] === '^', len };
    });
    return out;
  };
  for (const s of Object.values(song.secs)) {
    if (s.done) continue; s.done = true;
    const inst = s.mel && s.mel[0];
    for (const k of ['k', 's', 'r', 'h', 'o', 'sh', 'c', 't', 'tb', 'ep', 'br']) if (typeof s[k] === 'string') s[k] = [s[k]];
    if (typeof s.bass[0] === 'string') s.bass = s.bass.map(line);
    if (s.clav && typeof s.clav[0] === 'string') s.clav = s.clav.map(line);
    if (s.mel && typeof s.mel[1] === 'string') { s.mel = s.mel.slice(1).map(line); s.minst = inst; }
    if (s.str && typeof s.str[0] === 'string') { if (CH[s.str[0]]) s.pad = true; else s.str = s.str.map(line); }
  }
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
const MAX_SFX = 16, MAX_MUS = 24;
const MIX = { kick: 0.62, kick2: 0.72, snare: 0.62, rim: 0.42, hat: 0.3, hato: 0.21, shk: 0.24, tamb: 0.24, crash: 0.24, congh: 0.38, congl: 0.42, congs: 0.34, tom: 0.5, chk: 0.32, bass: 0.48, pop: 0.42, fuzz: 0.34, clav: 0.42, ep: 0.18, vib: 0.27, flute: 0.2, brass: 0.22, str: 0.17 };
const BUS = { kick: 'dr', kick2: 'dr', snare: 'dr', rim: 'dr', hat: 'dr', hato: 'dr', crash: 'dr', tom: 'dr', shk: 'pc', tamb: 'pc', congh: 'pc', congl: 'pc', congs: 'pc', chk: 'cl', clav: 'cl', bass: 'bs', pop: 'bs', fuzz: 'bs', ep: 'kv', vib: 'kv', flute: 'kv', brass: 'br', str: 'st' };
const BUSES = { dr: [0, 0.05], pc: [0.35, 0.16], bs: [0, 0], cl: [-0.4, 0.06], kv: [0.12, 0.25], br: [0.25, 0.2], st: [-0.2, 0.3] }; // pan, reverb send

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
    const master = gain(vol.master), sfx = gain(vol.sfx), music = gain(vol.music), musRev = gain(vol.music), duck = gain(1);
    const muffle = ctx.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 18000; muffle.Q.value = 0.6;
    master.connect(comp); comp.connect(trim); trim.connect(half); half.connect(clip); clip.connect(ctx.destination);
    sfx.connect(master); muffle.connect(duck); duck.connect(music); music.connect(master);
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
      const d = { out: gain(0), rev: gain(0), bus: {} };
      d.out.connect(muffle); d.rev.connect(musRev);
      for (const k in BUSES) {
        const b = gain(1), p = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1);
        if (p.pan) p.pan.value = BUSES[k][0];
        let tail = b;
        if (k === 'cl') { d.wah = ctx.createBiquadFilter(); d.wah.type = 'lowpass'; d.wah.Q.value = 9; d.wah.frequency.value = 700; b.connect(d.wah); tail = d.wah; }
        tail.connect(p); p.connect(d.out);
        if (BUSES[k][1]) { const x = gain(BUSES[k][1]); tail.connect(x); x.connect(d.rev); }
        d.bus[k] = b;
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
  let want = 'off', cur = null, deckI = 0, intensity = 0.4, low = 0, loaded = false, beatT = 0;
  // cur: {song, deck, order index, bar, step, t}
  function applyLayers(t) {
    const x = loaded ? 1 : intensity, up = (a, b) => clamp((x - a) / (b - a), 0, 1);
    const calm = !cur || (cur.name !== 'fight' && cur.name !== 'boss');
    const L = { pc: calm ? 0.85 : 0.25 + 0.75 * up(0.1, 0.4), br: calm ? 0.8 : up(0.3, 0.6), st: calm ? 0.8 : up(0.5, 0.85), cl: calm ? 0.7 : 0.55 + 0.45 * up(0, 0.5), kv: calm ? 1 : 0.7 + 0.3 * up(0.2, 0.7), dr: calm ? 0.95 : 0.78 + 0.24 * x, bs: 1 };
    if (loaded) for (const k in L) L[k] *= k === 'bs' || k === 'dr' ? 1.15 : 1.35;
    applyLayers.L = L;
    for (const d of N.decks) for (const k in L) d.bus[k].gain.setTargetAtTime(L[k], t, 0.12);
    const f = low > 0.01 ? 18000 * Math.pow(0.032, Math.min(1, low)) : 18000;
    N.muffle.frequency.setTargetAtTime(f, t, 0.15);
  }
  function note(inst, midi, t, dur, vel, d) {
    const set = instSamples[inst]; if (!set || (api._solo && api._solo !== inst)) return;
    const soft = inst === 'shk' || inst === 'hat' || inst === 'tamb' || inst === 'chk';
    let busy = 0; // voices still sounding when this one starts
    for (let i = musEnds.length - 1; i >= 0; i--) { if (musEnds[i] > t) busy++; else if (musEnds[i] < ctx.currentTime) { musEnds[i] = musEnds[musEnds.length - 1]; musEnds.pop(); } }
    if (busy >= MAX_MUS || (soft && busy >= MAX_MUS - 6)) { drops[inst] = (drops[inst] || 0) + 1; return; }
    const layer = applyLayers.L[BUS[inst]]; if (layer < 0.02) return;
    let s = set[0], rate = 1;
    if (s.m) { for (const x of set) if (Math.abs(x.m - midi) < Math.abs(s.m - midi)) s = x; rate = semis(midi - s.m); }
    const src = ctx.createBufferSource(), g = ctx.createGain(), v = vel * MIX[inst] * (0.94 + Math.random() * 0.12);
    src.buffer = s.buf; src.playbackRate.value = rate; g.gain.value = v; src.connect(g); g.connect(d.bus[BUS[inst]]);
    t = Math.max(t + (Math.random() - 0.5) * 0.005, ctx.currentTime);
    src.start(t);
    const natural = s.buf.duration / rate;
    if (dur && dur < natural) { g.gain.setValueAtTime(v, t + dur); g.gain.setTargetAtTime(0, t + dur, 0.025); src.stop(t + dur + 0.14); }
    musEnds.push(dur && dur < natural ? t + dur + 0.14 : t + natural);
    musCount++; peakMus = Math.max(peakMus, busy + 1);
    track(src, [g], () => { musCount--; });
  }
  const VEL = { X: 1, x: 0.78, o: 0.4 };
  function lane(arr, bar, i, inst, t, d, mul = 1) { if (!arr) return; const v = VEL[at(arr, bar)[i]]; if (v) note(inst, 0, t, 0, v * mul, d); }
  function step(c) {
    const song = c.song, sec = song.secs[song.order[c.oi]], i = c.step, bar = c.bar, d = c.deck, sp = 15 / song.bpm;
    const t = c.t + (i % 2 ? song.swing * sp : 0);
    if (i % 4 === 0) {
      const s = loaded ? LIFT : 0;
      if (s !== c.shift) { c.shift = s; pendingShift = { t, s }; if (s) note('crash', 0, t, 0, 1, d); }
    }
    const tr = c.shift, ch = CH[at(sec.ch, bar)], root = ch[0] + tr, lastBar = bar === sec.bars - 1, fill = lastBar && i >= 12, big = loaded;
    // rhythm section
    lane(sec.k, bar, i, song.heavy || big ? 'kick2' : 'kick', t, d);
    if (fill && c.name !== 'results') { if (i !== 13 || song.heavy) note(i % 2 || song.heavy ? 'tom' : 'snare', 0, t, 0, 0.6 + (i - 12) * 0.1, d); } else lane(sec.s, bar, i, 'snare', t, d);
    lane(sec.r, bar, i, 'rim', t, d); lane(sec.t, bar, i, 'tom', t, d, 0.8);
    if (sec.o && at(sec.o, bar)[i] !== '.') lane(sec.o, bar, i, 'hato', t, d); else lane(sec.h, bar, i, 'hat', t, d, i % 4 === 0 ? 1.1 : 0.85);
    lane(sec.sh, bar, i, 'shk', t, d); lane(sec.tb, bar, i, 'tamb', t, d);
    if (big && i % 4 === 2) note('hato', 0, t, 0, 0.9, d);
    if (big && i % 2 === 0) note('tamb', 0, t, 0, i % 8 === 4 ? 1 : 0.5, d);
    if (sec.c) { const q = at(sec.c, bar)[i], n = q === 'l' ? 'congl' : q === 'h' ? 'congh' : q === 's' ? 'congs' : 0; if (n) note(n, 0, t, 0, i % 4 ? 0.75 : 0.95, d); }
    if (bar === 0 && i === 0 && c.played) note('crash', 0, t, 0, 0.7, d);
    // bass
    const b = at(sec.bass, bar)[i];
    if (b) {
      if (b.x) note('chk', 0, t, 0, 0.55, d);
      else {
        note(song.heavy ? 'fuzz' : b.pop ? 'pop' : 'bass', root + b.n, t, b.len * sp * 0.92 + 0.02, i % 4 ? 0.85 : 1, d);
        if (big && !b.pop) note('pop', root + b.n + 12, t, sp * 0.8, 0.5, d);
      }
    }
    // clavinet through the wah: each note opens the pedal
    const cl = sec.clav && at(sec.clav, bar)[i];
    if (cl) {
      const w = d.wah.frequency, top = big ? 4200 : 1500 + 1700 * intensity + (i % 8 === 4 ? 500 : 0);
      w.setTargetAtTime(cl.x ? 1100 : top, t, 0.02); w.setTargetAtTime(big ? 1100 : 520, t + sp * 0.8, 0.06);
      if (cl.x) note('chk', 0, t, 0, 0.8, d); else note('clav', root + cl.n, t, sp * 0.9, i % 4 ? 0.85 : 1, d);
    }
    // chords
    if (sec.ep && at(sec.ep, bar)[i] === 'x') for (let k = 1; k < ch.length; k++) note('ep', ch[k] + tr, t + (k - 1) * 0.006, sp * (i ? 3.5 : 7), i ? 0.75 : 1, d);
    if (sec.pad && i === 0) for (let k = 1; k < ch.length; k++) note('str', ch[k] + 12 + tr, t, sp * 15, 0.5, d);
    if (sec.br) { const q = at(sec.br, bar)[i]; if (q !== '.') for (let k = 1; k < Math.min(4, ch.length); k++) note('brass', ch[k] + (song.heavy ? 0 : k === 1 ? 12 : 0) + tr, t, sp * (q === 'X' ? 1.5 : 0.8), q === 'X' ? 1 : 0.8, d); }
    // tunes
    const m = sec.mel && at(sec.mel, bar)[i]; if (m) note(sec.minst, m.n + tr, t, m.len * sp + (sec.minst === 'vib' ? 0.35 : 0), 1, d);
    const st = sec.str && !sec.pad && at(sec.str, bar)[i]; if (st) { note('str', st.n + tr, t, st.len * sp * 0.98, 1, d); if (big) note('str', st.n - 12 + tr, t, st.len * sp * 0.98, 0.7, d); }
    if (big && !sec.mel && i % 2 === 0) note('vib', PENT[5 + [0, 2, 3, 5, 4, 3, 2, 1][(i / 2 + bar * 3) % 8]] + tr, t, 0.3, 0.6, d);
    c.played = true;
  }
  function advance(c) {
    c.t += 15 / c.song.bpm;
    if (++c.step > 15) { c.step = 0; if (++c.bar >= c.song.secs[c.song.order[c.oi]].bars) { c.bar = 0; c.oi = (c.oi + 1) % c.song.order.length; } }
  }
  const curName = () => (cur ? cur.name : 'off');
  function swap(t) {
    const old = cur, fadeT = old ? 0.12 : 0.02;
    if (old) for (const g of [old.deck.out.gain, old.deck.rev.gain]) { g.cancelScheduledValues(t); g.setValueAtTime(old.song.gain, t); g.setTargetAtTime(0, t, fadeT); }
    cur = null;
    if (SONGS[want]) {
      deckI ^= 1;
      const song = SONGS[want], deck = N.decks[deckI];
      cur = { name: want, song, deck, oi: 0, bar: 0, step: 0, t, shift: old ? old.shift : 0, played: !!old };
      for (const g of [deck.out.gain, deck.rev.gain]) { g.cancelScheduledValues(t); g.setValueAtTime(old ? song.gain * 0.35 : 0.0001, t); g.linearRampToValueAtTime(song.gain, t + (old ? 0.15 : 0.03)); }
      applyLayers(ctx.currentTime);
    } else { pendingShift = { t, s: 0 }; }
  }
  /** schedule everything due before ctx time `until` */
  function schedule(until, now = ctx.currentTime) {
    if (musicReady) {
      if (!cur && want !== 'off') swap(now + 0.06);
      // after a stall or a hidden tab, move silently along the song: no burst of late notes
      if (cur && cur.t < now - 0.03) while (cur.t < now + 0.02) advance(cur);
      while (cur && cur.t < until) {
        if (cur.name !== want && cur.step % 4 === 0) { swap(cur.t); continue; }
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
      setP(N.master.gain, vol.master); setP(N.sfx.gain, vol.sfx); setP(N.music.gain, vol.music); setP(N.musRev.gain, vol.music);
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
