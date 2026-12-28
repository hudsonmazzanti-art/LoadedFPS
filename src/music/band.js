// The band: one short patch per sampled note, rendered once at load by audio.js. at: midi notes to sample (none = unpitched).
const mtof = m => 440 * Math.pow(2, (m - 69) / 12), mid = f => 69 + 12 * Math.log2(f / 440);
export const RATE = 22050; // the record sound cuts everything above 6 kHz, so half rate is enough and takes half the memory
export const INST = {
  kick: { d: .3, f(s) { s.sub(150, 62, 0, .24, 1); s.o('triangle', 240, 0, .06, .6, { to: 100 }); s.n('bandpass', 700, 0, .02, .6); } },
  bdrum: { d: .5, f(s) { s.sub(170, 58, 0, .45, 1.1); s.o('triangle', 300, 0, .12, .8, { to: 90 }); s.n('bandpass', 600, 0, .05, 1.2); } },
  snare: { d: .22, f(s) { s.o('triangle', 340, 0, .08, .6, { to: 210 }); s.n('bandpass', 2300, 0, .16, 1.2, { q: .6 }); s.n('highpass', 4500, 0, .09, .4); } },
  brush: { d: .17, f(s) { s.n('bandpass', 3000, 0, .14, 1, { q: .6, a: .008 }); s.o('triangle', 260, 0, .04, .2); } },
  stir: { d: .36, f(s) { s.n('bandpass', 2600, 0, .34, 1, { q: .7, a: .12, h: .08, to: 3800 }); } },
  roll: { d: .5, f(s) { for (let i = 0; i < 15; i++) s.n('bandpass', 2200, i * .029, .05, .35 + i * .045, { q: .6 }); } },
  ride: { d: .5, f(s) { for (const [f, a] of [[3150, .5], [4720, .6], [5480, .4]]) s.o('sine', f, 0, .32, a * .35, { fm: 1.37, fi: .8 }); s.n('bandpass', 5400, 0, .42, .7, { q: 1.2 }); s.n('highpass', 5000, 0, .02, .9); } },
  chick: { d: .07, f(s) { s.n('bandpass', 5200, 0, .05, 1, { q: 1.2 }); } },
  splash: { d: .55, f(s) { s.cym(0, .5, 1); } },
  crash: { d: 1.4, f(s) { s.cym(0, 1.35, 1); } },
  choke: { d: .16, f(s) { s.cym(0, .13, 1); } },
  wood: { d: .1, f(s) { s.wood(86, 0, 1); } },
  bell: { d: .5, f(s) { for (const [r, a] of [[1, 1], [1.5, .7], [2.6, .3]]) s.o('triangle', 1180 * r, 0, .4 / r, a); s.n('highpass', 4000, 0, .01, .6); } },
  toml: { d: .42, f(s) { s.o('sine', 150, 0, .38, 1, { to: 98, tt: .08 }); s.o('triangle', 210, 0, .13, .6, { to: 110 }); s.n('bandpass', 800, 0, .03, 1.2); } },
  tomm: { d: .36, f(s) { s.o('sine', 210, 0, .32, 1, { to: 147, tt: .07 }); s.o('triangle', 290, 0, .11, .6, { to: 160 }); s.n('bandpass', 1000, 0, .03, 1.2); } },
  tomh: { d: .3, f(s) { s.o('sine', 300, 0, .27, 1, { to: 220, tt: .06 }); s.o('triangle', 400, 0, .09, .5, { to: 230 }); s.n('bandpass', 1300, 0, .025, 1.2); } },
  bass: { d: .7, at: [38, 43, 48, 53], f(s, f) { s.o('triangle', f, 0, .65, 1); s.o('sawtooth', f, 0, .4, .5, { lp: 1500, lpTo: 260, lpT: .13, q: 2 }); s.o('sine', f * 2, 0, .4, .45); s.o('sine', f * 3, 0, .18, .25); s.n('bandpass', 1100, 0, .02, 1.3); s.n('bandpass', 2600, .006, .012, .5); } }, // gut strings, finger thump
  tuba: { d: .8, at: [36, 43, 50, 57], f(s, f) { s.o('sawtooth', f, 0, .75, .7, { a: .02, h: .45, lp: 300, lpTo: 900, lpT: .06, q: 1 }); s.o('sine', f, 0, .75, .7, { a: .02, h: .45 }); s.o('triangle', f * 2, 0, .7, .4, { a: .02, h: .4 }); s.n('bandpass', 420, 0, .05, .5, { a: .01 }); } },
  pno: { d: .95, at: [43, 50, 57, 63, 69, 75, 81, 87], f(s, f) { // bar-room upright, strings a touch out
    for (const det of [-7, 6]) { s.o('triangle', f, 0, .9, .6, { det }); s.o('sawtooth', f, 0, .45, .28, { det, lp: Math.min(9000, f * 7), lpTo: f * 2, lpT: .2 }); }
    s.o('sine', f * 4.02, 0, .16, .14); s.n('bandpass', 1900, 0, .016, .9); } },
  ban: { d: .3, at: [55, 62, 69, 76], f(s, f) { s.o('sawtooth', f, 0, .24, .7, { lp: Math.min(7000, f * 9), lpTo: f * 2.2, lpT: .1, hp: 260 }); s.o('triangle', f * 2, 0, .12, .5); s.o('sine', f * 3.01, 0, .07, .35); s.n('bandpass', 2400, 0, .012, 1.4, { q: 1.4 }); s.n('bandpass', 700, 0, .03, .7, { q: 2 }); } }, // skin head, quick to die
  piz: { d: .34, at: [57, 64, 71, 78, 85], f(s, f) { for (const det of [-6, 7]) s.o('sawtooth', f, 0, .3, .45, { det, lp: f * 6, lpTo: f * 1.3, lpT: .12, q: 1 }); s.o('sine', f, 0, .3, .5); s.n('bandpass', 1500, 0, .014, .9); } }, // plucked fiddles
  vib: { d: 1.2, at: [64, 71, 78, 85, 92], f(s, f) { s.o('sine', f, 0, 1.15, 1, { vib: 9, vr: 5, vt: .05 }); s.o('sine', f * 4, 0, .3, .3); if (f < 1400) s.o('sine', f * 9.8, 0, .04, .12); s.n('bandpass', 2200, 0, .01, .5); } },
  clar: { d: 1.2, at: [66, 72, 78, 84, 90], f(s, f) { s.o('square', f, 0, 1.15, .5, { a: .022, h: .9, lp: f * 5, vib: 14, vr: 5.6, vt: .3 }); s.o('sine', f, 0, 1.15, .5, { a: .022, h: .9, vib: 14, vr: 5.6, vt: .3 }); s.n('bandpass', f * 2, 0, .9, .18, { a: .02, q: 3 }); } },
  tpt: { d: 1.2, at: [64, 69, 74, 79, 84], f(s, f) { s.wahT(mid(f), 0, 1.15, 1, { shake: 26 }); s.o('sawtooth', f, 0, 1.1, .4, { a: .02, h: .6, bp: 1200, q: 2, fm: 27 / f, fi: .9, fd: 1.6 }); } }, // plunger mute, the second voice is the growl
  hat: { d: 1.1, at: [64, 69, 74, 79, 84], f(s, f) { for (const det of [-4, 5]) s.o('sawtooth', f, 0, 1.05, .5, { a: .016, h: .7, det, lp: f * 1.6, lpTo: Math.min(6500, f * 6.5), lpT: .07, q: 1.3, vib: 30, vr: 6.2, vt: .28 }); s.o('sine', f, 0, 1, .25, { a: .02, h: .6 }); s.n('bandpass', 2400, 0, .03, .3); } }, // open horn, wide shake
  tbn: { d: 1.2, at: [47, 53, 59, 65], f(s, f) { for (const det of [-6, 5]) s.o('sawtooth', f, 0, 1.15, .5, { a: .03, h: .8, det, lp: 600, lpTo: 2300, lpT: .1, q: 1, vib: 16, vr: 5.2, vt: .35 }); } },
  bari: { d: 1, at: [47, 53, 59, 65, 71], f(s, f) { s.o('sawtooth', f, 0, .95, .6, { a: .016, h: .6, lp: 1000, lpTo: 2700, lpT: .06, q: 1.6, vib: 18, vr: 5, vt: .3 }); s.o('square', f, 0, .95, .32, { a: .02, h: .6, lp: 1700 }); s.o('sawtooth', f, 0, .9, .3, { a: .02, h: .5, bp: 1300, q: 1.6, fm: 31 / f, fi: 1.1, fd: 2 }); s.n('bandpass', 1800, 0, .06, .3, { a: .01 }); } }, // big sax with gravel in it
  brass: { d: .8, at: [55, 62, 67, 72, 77, 82, 87], f(s, f) { for (const det of [-9, 0, 8]) s.o('sawtooth', f, 0, .75, .4, { a: .014, h: .45, det, lp: 900, lpTo: 5000, lpT: .05, q: 1.2 }); } },
  xyl: { d: .4, at: [76, 82, 88, 94], f(s, f) { s.xyl(mid(f), 0, 1, .38); } },
  film: { d: 5, dr: .8, whole: 1, f(s) { // gramophone surface: hiss, dust, and one scratch that comes round every .77 s (78 rpm)
    s.n('bandpass', 3400, 0, 4.99, .09, { q: .4, a: .01, h: 4.95 });
    for (let i = 0; i < 70; i++) s.n('bandpass', s.rnd(1300, 4200), s.rnd(.01, 4.9), s.rnd(.002, .006), Math.pow(s.r(), 3) * 1.6 + .12, { q: 1 });
    for (let i = 0; i < 6; i++) s.n('bandpass', 1700, .2 + i * .77, .007, .8, { q: 1.2 }); } },
};
export const MIX = { kick: .36, bdrum: .6, snare: .4, brush: .33, stir: .14, roll: .24, ride: .24, chick: .28, splash: .3, crash: .4, choke: .4, wood: .4, bell: .16, toml: .6, tomm: .52, tomh: .46, bass: .42, tuba: .19, pno: .4, ban: .42, piz: .46, vib: .3, clar: .18, tpt: .31, hat: .24, tbn: .34, bari: .27, brass: .4, xyl: .44, film: .2 };
export const BUS = { kick: 'dr', bdrum: 'dr', snare: 'dr', brush: 'dr', stir: 'dr', roll: 'dr', ride: 'dr', chick: 'dr', splash: 'dr', crash: 'dr', choke: 'dr', toml: 'dr', tomm: 'dr', tomh: 'dr', wood: 'rt', bell: 'rt', xyl: 'rt', bass: 'dr', tuba: 'dr', pno: 'lf', ban: 'rt', piz: 'lf', vib: 'lf', clar: 'rt', tpt: 'lf', hat: 'lf', tbn: 'lf', bari: 'rt', brass: 'rt' };
export const BUSES = { dr: 0, lf: -.16, rt: .17 }; // pan: narrow, the source is one horn
// where each lead sits, and how far it may run in a solo
export const RANGE = { tpt: [76, 66, 84], hat: [77, 66, 86], clar: [81, 70, 92], pno: [80, 70, 90], xyl: [86, 76, 95], vib: [80, 70, 90], piz: [76, 64, 86], ban: [71, 60, 80], tbn: [57, 47, 67], bari: [58, 47, 69], brass: [79, 70, 87] };
