// Reads the song book and writes out each bar for the whole band: who plays, what, and how hard.
// Nothing here makes sound, and every pitch is before the key lift. plan(c) fills c.ev with the notes of one bar, and player.js puts them on the clock.
import TUNES from './tunes.js';
import { RANGE } from './band.js';
export const fold = (n, lo) => lo + ((((n - lo) % 12) + 12) % 12), clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const rng = seed => { let a = seed | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, QUAL = { 6: [0, 4, 7, 9], 7: [0, 4, 7, 10], m6: [0, 3, 7, 9], m7: [0, 3, 7, 10], o: [0, 3, 6, 9], h: [0, 3, 6, 10] };
// the notes a soloist runs along over each kind of chord
const RUN = { 6: [0, 2, 4, 5, 7, 9, 11], 7: [0, 2, 4, 5, 7, 9, 10], m6: [0, 2, 3, 5, 7, 9, 11], m7: [0, 2, 3, 5, 7, 9, 10], o: [0, 2, 3, 5, 6, 8, 9, 11], h: [0, 1, 3, 5, 6, 8, 10] };
const has = (a, x) => a.indexOf(((x % 12) + 12) % 12) >= 0, asc = (a, b) => a - b;

const CH = {};
export function chord(name) {
  if (CH[name]) return CH[name];
  const m = /^([A-G])([b#]?)(.*)$/.exec(name), iv = m && QUAL[m[3]]; if (!iv) throw new Error('chord ' + name);
  const root = (PC[m[1].toLowerCase()] + (m[2] === 'b' ? 11 : m[2] ? 1 : 0)) % 12, on = (iv, lo, n = 0) => iv.slice(n).map(x => fold(root + x, lo)).sort(asc);
  return CH[name] = { name, root, iv, pcs: iv.map(x => (root + x) % 12), run: RUN[m[3]].map(x => (root + x) % 12), pah: on(iv, 55, 1), comp: on(iv, 60, 1), chunk: on(iv, 62), third: iv[1], sev: iv[3], tops: new Map() };
}
/** three notes of the chord with this one on top, for the section */
function voice(ch, top, n = 2) { const k = top * 4 + n; let v = ch.tops.get(k); if (!v) { v = [top]; for (let m = top - 3; v.length <= n && m > top - 14; m--) if (has(ch.pcs, m) && (v.length < 2 || v[v.length - 1] - m > 2)) v.push(m); ch.tops.set(k, v); } return v; }
const near = (pcs, p) => { for (let d = 0; d < 12; d++) { if (has(pcs, p + d)) return p + d; if (has(pcs, p - d)) return p - d; } return p; };
const after = (pcs, p, dir) => { for (let d = 1; d < 13; d++) if (has(pcs, p + d * dir)) return p + d * dir; return p; };

function note(tk) { const m = /^([~*]?)([a-g])([b#]?)(\d)$/.exec(tk); if (!m) throw new Error('note ' + tk); return { n: PC[m[2]] + (m[3] === 'b' ? -1 : m[3] ? 1 : 0) + 12 * (+m[4] + 1), len: 1, scoop: m[1] === '~', run: m[1] === '*' }; }
function lines(str, w) { // -> one array of w slots a bar
  let prev = null; return str.split('|').map(b => { const tk = b.trim().split(/\s+/); if (tk[0] === '=') return null; if (tk.length !== w) throw new Error(tk.length + ' in bar: ' + b); return tk.map(t => { if (t === '-') { if (prev) prev.len++; return null; } if (t === '.') return prev = null; return prev = note(t); }); });
}
const SONGS = {};
export function song(id) {
  if (SONGS[id]) return SONGS[id]; const T = TUNES[id]; if (!T) return null;
  const s = SONGS[id] = { ...T, id, beats: T.beats || 4, hot: !T.lv, secs: {} }, w = s.w = s.beats * 2;
  for (const k of ['A', 'B', 'C']) { const p = T[k]; if (!p) continue;
    const bars = p.ch.split(' ').map(b => b.split('/').map(chord)), c = []; for (const b of bars) c.push(b[0], b[1] || b[0]);
    const m = lines(p.m, w); if (bars.length % m.length) throw new Error(id + k + ' ' + m.length + ' for ' + bars.length); let sum = 0, n = 0, top = 0; for (const b of m) for (const q of b) if (q) { sum += q.n * q.len; n += q.len; top = Math.max(top, q.n); }
    s.secs[k] = { id: k, bars: bars.length, c, m, mean: sum / n, top, bass: p.bass ? lines(p.bass, w) : null, feel: p.feel || s.feel }; }
  return s;
}
export const NAMES = Object.keys(TUNES);

// ================================================================ The shape of a whole performance
// A chorus is a list of parts with who leads. how: 0 straight, 1 dressed up, 2 solo, 3 solo in stop time, 4 the whole section shouting
export function chorus(s, k, round, stage) {
  const L = i => s.leads[(i + round) % s.leads.length], S = i => s.solos[(i + round) % s.solos.length], f = [...(stage > 1 && s.last || s.form)], n = f.length, long = s.secs[f[0]].bars > 11;
  const kinds = s.hot ? stage === null ? [0, 1, 2, 3] : [[0, 2], [1, 2, 0], [4, 2, 4]][Math.min(2, stage)] : [0, 1, 2, 1], how = kinds[k % kinds.length];
  return f.map((p, i) => {
    const last = i === n - 1, mid = p === 'B' && n > 2;
    if (how === 0) return { p, lead: mid ? L(1) : L(0), how: i === 1 ? 1 : 0 };
    if (how === 1) return { p, lead: mid ? L(0) : L(k + 1), how: last && s.hot ? 4 : 1 };
    if (how === 4) return { p, lead: mid ? L(1) : 'brass', how: mid ? 1 : 4 };
    if (long) return { p, lead: S(i + (how > 2 ? 1 : 0)), how: how > 2 && !i ? 3 : 2 };
    if (how === 2) return mid ? { p, lead: L(2), how: 1 } : { p, lead: last ? S(1) : S(0), how: 2 };
    return last ? { p, lead: 'brass', how: s.hot ? 4 : 1 } : { p, lead: S(2), how: i ? 2 : 3 };
  });
}

// ================================================================ Drums. One bar in eighths. Pairs take turns
// X loud, x middling, o soft. k feathered bass drum, s snare, b brushes, r ride, h pedal hat, t toms (l m h), w stir, u wood block
const D = {
  swing: [{ b: ['x.xxx.xx', 'x.xxxoxx'], w: ['x...x...'], h: ['..x...x.'] },
    { k: ['o.o.o.o.'], b: ['..x...x.', '..x...xo'], r: ['x.x.x.xo'], h: ['..x...x.'] },
    { k: ['x.o.x.o.'], b: ['..X...X.', '..X..oX.', 'o.X...Xo'], r: ['x.xXx.xX'], h: ['..x...x.'] },
    { k: ['x.x.x.x.', 'x.x.x.xx'], s: ['..X...X.', '..X..oXo', 'o.X.o.Xx'], r: ['X.xXX.xX'], h: ['..x...x.'] }],
  rag: [{ b: ['x.xxx.xx'], w: ['x...x...'], h: ['..x...x.'] },
    { k: ['x...x...'], b: ['..x...x.', '..x.oox.'], h: ['..x...x.'] },
    { k: ['x...x...'], s: ['o.x.o.xx', 'ooxoo.x.'], h: ['..x...x.'], u: 1 },
    { k: ['X...X...', 'X...X.x.'], s: ['ooXoooXx', 'o.Xooox.'], h: ['..x...x.'], r: ['..x...x.'], u: 1 }],
  two: [{ b: ['x.xxx.xx'], w: ['x...x...'] },
    { k: ['x...x...'], b: ['..x...x.', '..xo..xo'], h: ['..x...x.'] },
    { k: ['x...x..o'], s: ['..x..oxo', 'o.x.o.xo'], r: ['x.x.x.x.'], h: ['..x...x.'] },
    { k: ['X...X...', 'X..xX...'], s: ['o.Xoo.Xo', 'ooXo.oXx'], r: ['X.xxX.xx'], h: ['..x...x.'] }],
  tango: [{ b: ['x..xx.x.'], w: ['x.......'] },
    { k: ['x..xx...'], b: ['..x...x.'], u: 1 },
    { k: ['x..xx.x.'], t: ['....h.l.', '.h..h.l.'], s: ['..o...o.', '..x...oo'], u: 1, h: ['..x...x.'] },
    { k: ['X..xX.x.'], t: ['.hh.h.ll', '.h.hh.l.'], s: ['x..x..x.', 'x..x..xx'], u: 1, r: ['x.x.x.x.'], h: ['..x...x.'] }],
  boogie: [{ b: ['xxxxxxxx'], h: ['..x...x.'] },
    { k: ['x...x...'], b: ['..X...X.'], r: ['x.xxx.xx'], h: ['..x...x.'] },
    { k: ['x.o.x.o.'], s: ['..x...x.', '..x...xo'], r: ['xxxxxxxx'], h: ['..x...x.'] },
    { k: ['X.x.X.xx', 'X.x.X.x.'], s: ['.oXo.oXo', '.oXo.oXx'], r: ['XxXxXxXx'], h: ['..x...x.'] }],
  stomp: [{ t: ['l...l...', 'l...l.l.'], h: ['..x...x.'] },
    { k: ['x...x...'], t: ['l.lml.l.', 'l.lml.hm'], h: ['..x...x.'] },
    { k: ['x.x.x.x.'], t: ['l.lmh.l.', 'l.lml.hh', 'l.lmhhm.'], b: ['..x...x.'], h: ['..x...x.'] },
    { k: ['X.x.X.x.'], t: ['l.lm..l.', 'l.lmh.lm', '..lm.hml'], s: ['..X...X.', '..X...Xx'], r: ['X.xXX.xX'] }],
  waltz: [{ b: ['x.xxxx'], w: ['x.....'] },
    { k: ['x.....'], b: ['..x.x.', '..x.xo'], h: ['..x.x.'] },
    { k: ['x.....', 'x....o'], s: ['..x.x.', '..xox.'], r: ['x.xxx.'], h: ['..x.x.'], u: 1 },
    { k: ['X.....', 'X...x.'], s: ['..X.X.', '..XoXx'], r: ['X.xXx.'], t: ['l.....', 'l...hm'], h: ['..x.x.'], u: 1 }],
};
const FILLS = [['...xXx.x', 's'], ['....xxxx', 's'], ['....hhml', 't'], ['..hhmmll', 't'], ['x..x..X.', 's'], ['..x.xxX.', 's'], ['.hh.mm.l', 't'], ['x.hmx.ml', 't']];
const VEL = { X: 1, x: .75, o: .38 }, TOM = { l: 'toml', m: 'tomm', h: 'tomh' }, LANE = { k: 'kick', s: 'snare', b: 'brush', r: 'ride', h: 'chick', w: 'stir' };
const LICK = ['x.xxx.xx', 'xxxxx...', '..xxxxx.', 'x..x..x.', 'xxxxxx..', 'x.......', '.xxxxxx.', 'x.x.xxx.', '...xx.xx', 'xxx.x...', '.x.xx.x.', 'x-.x-.xx', 'xx.xx.x.', '..x-..x-', 'x--.xxx.'], RISE = ['.xxxxxxx', 'xxxxxxx.', '..xxxxx.', '.xx.xxx.'];
const PUSH = ['x..x....', '...x..x.', '..x...x.', 'x....x..', '.x..x...', '..x..x..'];

// ================================================================ One bar
export function fresh(s, seed) { return { song: s, bar: 0, step: 0, k: 0, i: -1, round: 0, form: null, sec: null, stage: null, E: 1, shift: 0, loaded: false, r: rng(seed), ip: 0, dir: 1, lick: null, n: 0, ev: Array.from({ length: 180 }, () => ({ i: '', m: null, p: 0, l: 0, v: 0, s: 0 })) }; }
function put(c, i, m, p, l, v, s = 0) { if (c.n >= c.ev.length || p < 0) return; const e = c.ev[c.n++]; e.i = i; e.m = m; e.p = p; e.l = l; e.v = v; e.s = s; }

// picks notes for a rhythm: chord notes land on the strong beats, and each is walked or slid into from the one before
const on = new Int8Array(16), pt = new Int16Array(16);
function run(c, inst, mask, v, lo, hi, C0, C1) {
  let n = 0; const w = c.song.w, h = w === 8 ? 4 : 99, r = c.r; for (let i = 0; i < w; i++) if (mask[i] === 'x') on[n++] = i; if (!n) return;
  let p = clamp(c.ip || (lo + hi) >> 1, lo, hi), a = -1;
  for (let k = 0; k < n; k++) { const i = on[k], ch = i < h ? C0 : C1, strong = i % 4 === 0 || k === n - 1 || k === 0 || on[k + 1] - i > 1; if (!strong) continue;
    if (p > hi - 4) c.dir = -1; else if (p < lo + 4) c.dir = 1; else if (r() < .22) c.dir = -c.dir;
    const gap = a < 0 ? 1 : k - a; let q = near(ch.pcs, p + c.dir * (gap > 1 ? 3 + (r() * 3 | 0) : 2 + (r() * 2 | 0))); if (q === p) q = after(ch.pcs, p, c.dir); if (q > hi) q = after(ch.pcs, hi + 1, -1); if (q < lo) q = after(ch.pcs, lo - 1, 1);
    pt[k] = q; if (a >= 0) { const d = q > pt[a] ? 1 : -1; let z = pt[a]; for (let j = a + 1; j < k; j++) { const cj = on[j] < h ? C0 : C1; if (j === k - 1) z = r() < .55 ? q - 1 : after(ch.run, q, r() < .5 ? 1 : -1); else { const nx = after(gap > 3 ? cj.run : cj.pcs, z, r() < .25 ? -d : d); z = nx > hi || nx < lo ? after(cj.pcs, z, -d) : nx; } if (z === pt[j - 1]) z = after(cj.run, z, d); pt[j] = z; } } p = q; a = k; }
  for (let k = 0; k < n; k++) { const i = on[k]; let l = 1; while (mask[i + l] === '-') l++; const end = k === n - 1 || on[k + 1] - i > l; if (l === 1 && !end) l = .96; else if (l === 1 && end) l = r() < .4 ? 1.9 : .7; put(c, inst, pt[k] > hi + 2 ? pt[k] - 12 : pt[k], i, l, v * (i % 4 === 3 ? 1.06 : i % 2 ? .92 : 1), l > 2 && r() < .5 ? 1 : 0); }
  c.ip = p;
}
const drum = (c, inst, row, mul, to) => { for (let i = 0; i < to; i++) { const v = VEL[row[i]]; if (v) put(c, inst, 0, i, 0, v * mul); } };

export function plan(c) {
  c.n = 0; const s = c.song, w = s.w, sec = c.sec, P = s.secs[sec.p], b = c.bar, r = c.r, E = c.E, hot = s.hot, boss = c.stage !== null;
  const C0 = P.c[b * 2], C1 = w === 8 ? P.c[b * 2 + 1] : C0, nb = (b + 1) % P.bars, N = P.c[nb * 2], last = b === P.bars - 1, feel = P.feel;
  const shout = c.loaded || sec.how === 4 && (E > 1 || !hot), how = c.loaded ? 4 : sec.how, lead = shout ? 'brass' : sec.lead, solo = !shout && (how === 2 || how === 3), stop = how === 3 && E < 3 && b < P.bars / 2, soft = !hot ? 1 : E < 1 ? .72 : E < 2 ? .88 : 1;
  if (c.i < 0) return intro(c, C0, C1, N);
  // ---- bass
  const lo = 38, R = fold(C0.root, lo), R1 = fold(C1.root, lo), NR = fold(N.root, lo), slip = NR > R + 7 ? NR - 1 : NR + (r() < .5 ? 1 : -1), big = s.tuba && (E > 0 || boss) ? 'tuba' : null, bv = .85 + .08 * E;
  const low = (m, p, l, v) => { put(c, 'bass', m, p, l, v * bv); if (big && (E > 1 || p % 4 === 0)) put(c, big, m, p, l * .85, v * .8); };
  const row = P.bass && P.bass[b % P.bass.length];
  if (stop) { low(R, 0, 1, 1.1); }
  else if (row) { for (let i = 0; i < w; i++) { const q = row[i]; if (q) { low(q.n, i, q.len * .95, i % 4 ? .95 : 1.1); if (E > 2) put(c, 'bari', q.n + 12, i, q.len * .8, .5); } } }
  else if (feel === 'waltz') { low(b % 2 && C0 === P.c[b * 2 - 2] ? fold(R + 7, lo) : R, 0, E > 2 ? 1.8 : 3, 1.1); if (E > 1 && N !== C0) low(slip, 4, 1.6, .85); }
  else if (feel === 'tango') { low(R, 0, 2.6, 1.1); low(C1 === C0 ? R + 7 : R1, 3, 1, .85); low(C1 === C0 ? R + 7 : R1, 4, 1.8, 1); low(N === C1 ? R + 12 : slip, 6, 1.6, .9); }
  else if (feel === 'boogie' && E > 0) { const f = C0.sev === 9 ? [0, 0, 4, 4, 7, 7, 9, 9] : [0, 0, C0.third, C0.third, 7, 7, 9, b % 2 ? 7 : 10]; for (let i = 0; i < 8; i++) low((i < 4 ? R : R1) + f[i], i, .9, i % 2 ? .72 : 1); }
  else if (E < 1 || feel === 'rag' || feel === 'two') { low(R, 0, 2.6, 1.1); if (last && E > 0) { low(R1 + (C1.third > 3 ? 4 : 3), 4, 1.6, .9); low(slip, 6, 1.6, .95); } else low(C1 === C0 ? (r() < .7 ? fold(R + 7, 36) : R + C0.third) : R1, 4, 2.4, .95); }
  else { // walking
    if (C1 !== C0) { low(R, 0, 1.8, 1.1); low(r() < .5 ? R + C0.third : R1 + (R1 > R ? -1 : 1), 2, 1.8, .9); low(R1, 4, 1.8, 1); low(slip, 6, 1.8, .9); }
    else { const t = C0.third, w3 = N === C0 ? [[t, 7, C0.sev], [2, t, 7], [7, C0.sev, 12], [12, C0.sev, 7], [7, t, 2]] : [[t, 7, 99], [7, t, 99], [12, 7, 99], [2, t, 99], [C0.sev, 7, 99]], q = w3[r() * w3.length | 0]; low(R, 0, 1.8, 1.1); for (let k = 0; k < 3; k++) low(q[k] === 99 ? slip : R + q[k], 2 + k * 2, 1.8, k === 1 ? 1 : .88); if (E > 1 && r() < .18) low(R + q[1], 5, .8, .6); }
  }
  // ---- piano and banjo keep the chords moving
  const pn = lead === 'pno';
  const chd = (i, set, p, l, v) => put(c, i, set, p, l, v, 4);
  if (stop) { chd('pno', C0.comp, 0, .7, .9); put(c, 'choke', 0, 0, 0, .8); }
  else if (feel === 'waltz') { for (const p of [2, 4]) chd('pno', C0.pah, p, .8, .7 * soft); }
  else if (feel === 'tango') { chd('pno', C0.pah, 0, .8, .6 * soft); chd('pno', C0.pah, 3, .7, .72 * soft); chd('pno', C1.pah, 4, .8, .6 * soft); if (E > 0) chd('pno', C1.pah, 6, .7, .66 * soft); }
  else if (feel === 'swing' && E > 1 && !pn || feel === 'stomp' && E > 0) { if (!c.push || b % 4 === 0) c.push = PUSH[r() * PUSH.length | 0]; const g = b % 2 ? c.push : PUSH[(c.k + b) % PUSH.length]; for (let i = 0; i < 8; i++) if (g[i] === 'x') chd('pno', (i < 4 ? C0 : C1).comp, i, r() < .25 ? 1.8 : .75, .7); }
  else if (feel !== 'boogie' || E < 1) { put(c, 'pno', fold(C0.root, 43), 0, 1.1, .7 * soft); put(c, 'pno', fold(C1.root + (C1 === C0 ? 7 : 0), 43), 4, 1.1, .66 * soft); chd('pno', C0.pah, 2, .75, .72 * soft); chd('pno', C1.pah, 6, .75, .72 * soft); }
  else for (const p of [2, 6]) chd('pno', (p < 4 ? C0 : C1).comp, p, .7, .8);
  if (s.banjo && E > 0 && !stop && lead !== 'ban') for (let i = 0; i < w; i += 2) { chd('ban', (i < 4 ? C0 : C1).chunk, i, .7, i % 4 ? .95 : .62); if (E > 1 && i === 6 && b % 2) chd('ban', C1.chunk, 7, .5, .6); }
  // ---- the tune
  let quiet = true; const Rg = RANGE[lead], up = Rg[0] - P.mean, o0 = Math.round((up + (up > 0 ? 1.5 : 0)) / 12) * 12, oct = P.top + o0 > Rg[2] + 3 ? o0 - 12 : o0, M = P.m[b % P.m.length], lv = lead === 'brass' ? 1.12 : 1.05;
  if (solo) {
    if (b % 4 === 0 || !c.lick) c.lick = [LICK[r() * LICK.length | 0], LICK[r() * LICK.length | 0]]; const four = b % 4, mask = four === 3 ? (r() < .5 ? 'x.x.....' : LICK[r() * LICK.length | 0]) : four === 1 ? c.lick[1] : c.lick[0];
    if (E < 1 && four === 3) { /* a breath */ } else run(c, lead, w === 6 ? mask.slice(0, 6) : mask, lv * soft, Rg[1], Rg[2], C0, C1); quiet = false;
  } else for (let i = 0; i < w; i++) { const q = M[i]; if (!q) continue;
    const ch = i < 4 ? C0 : C1; let m = q.n + oct, l = q.len > 1 ? q.len - .35 : i % 2 ? .62 : .85, fl = q.scoop || q.len > 3 && r() < .3 && (lead === 'tpt' || lead === 'hat' || lead === 'tbn') ? 1 : q.run ? 2 : 0; const v = lv * soft * (i % 4 === 0 ? 1.03 : i % 2 ? .95 : 1);
    if (shout) { put(c, 'brass', voice(ch, m, 2), i, l, 1.12 * (hot ? 1 : .85), 4); if (q.len > 1 || i % 4 === 0) put(c, 'hat', m, i, l, .5, fl); continue; }
    if (how === 1 && q.len > 1 && r() < .32) { // dressed up: a turn round the note, or a run into it
      if (r() < .5 && !fl) fl = 2; else if (q.len > 2) { put(c, lead, m, i, .9, v, fl); put(c, lead, after(ch.run, m, r() < .6 ? 1 : -1), i + 1, .9, v * .85); i++; l = q.len - 2.35; put(c, lead, m, i + 1, Math.max(.7, l), v * .95); continue; } }
    if (lead === 'brass') put(c, 'brass', voice(ch, m, 1), i, l, v * .95, 4); else put(c, lead, m, i, l, v, fl);
  }
  // ---- the others answer
  const free = how === 4 || solo ? null : rests(M, w);
  if (E > 1 || !hot && E > 0) {
    if (lead !== 'clar' && !solo) { const g = shout ? RISE[r() * RISE.length | 0] : free; if (g && (shout || r() < .85)) { const k = c.ip, d = c.dir; c.ip = c.cp || 84; run(c, 'clar', w === 6 ? g.slice(0, 6) : g, shout ? .85 : .72, 76, 94, C0, C1); c.cp = c.ip; c.ip = k; c.dir = d; } }
    else if (lead === 'clar' && !solo && free && s.hot && r() < .6) { const k = c.ip; c.ip = c.cp2 || 79; run(c, 'xyl', free, .5, 78, 94, C0, C1); c.cp2 = c.ip; c.ip = k; }
  }
  if (E > 0 && lead !== 'tbn' && lead !== 'bari' && (hot || E > 1) && !stop && (E > 1 || b % 2 === 0)) { // slide trombone leans from chord to chord
    const g = ch => { let t = near([(ch.root + ch.third) % 12, (ch.root + ch.sev) % 12], c.gt || 57); if (t > 63) t -= 12; if (t < 50) t += 12; return c.gt = t; }; const a = g(C0); put(c, 'tbn', a, 0, C1 === C0 ? E > 2 ? 3.4 : w - 1 : 3.4, .62 * soft, 1); if (C1 !== C0) put(c, 'tbn', g(C1), 4, 3.2, .62 * soft, 1); else if (E > 2 && w === 8) put(c, 'tbn', after(C0.pcs, a, r() < .5 ? 1 : -1), 4, 2.6, .6, 1); }
  if (s.riff && !shout && !stop && lead !== 'brass' && (E > 2 || E > 1 && (b % 4 > 1 || solo) || !hot && E > 1)) { const g = s.riff[b % s.riff.length]; for (let i = 0; i < w; i++) if (g[i] === 'x' || g[i] === 'X') { const ch = i < 4 ? C0 : C1; let l = .6; if (g[i] === 'X') while (g[i + Math.ceil(l)] === '-') l++; const t = c.bt = near(ch.pcs, clamp((c.bt || 74) + (i % 3) - 1, 70, 79)); put(c, 'brass', voice(ch, t, 2), i, l, E > 2 ? .82 : .62, 4); } }
  if (how === 3 && !stop && E > 1 && b === P.bars / 2) put(c, 'crash', 0, 0, 0, .8);
  // ---- drums
  const S = (D[feel] || D.swing)[shout ? 3 : E], four = b % 4 === 3, fill = !stop && E > 0 && (last || four && E > 1 && r() < .5), F = fill ? FILLS[r() * FILLS.length | 0] : null, cut = F ? w - 8 + F[0].search(/[^.]/) : w, dm = E < 1 ? .8 : 1;
  if (stop) { if (last || b === P.bars / 2 - 1) for (let i = w - 4; i < w; i++) put(c, 'snare', 0, i, 0, .5 + .12 * (i - w + 4)); }
  else {
    for (const k in LANE) if (S[k] && !(k === 'r' && s.lv && E < 2)) { const g = S[k]; let inst = LANE[k]; if (k === 'k' && shout) inst = 'bdrum'; drum(c, inst, g[g.length > 1 && r() < .4 ? 1 + (r() * (g.length - 1) | 0) : 0], dm * (k === 'k' && shout ? .8 : 1), k === 'h' || k === 'k' || k === 'r' ? w : Math.max(0, cut)); }
    if (S.t) { const g = S.t[r() * S.t.length | 0]; for (let i = 0; i < Math.max(0, cut); i++) if (TOM[g[i]]) put(c, TOM[g[i]], 0, i, 0, (i % 4 ? .72 : .95) * dm); }
    if (s.wood && (S.u || E > 1 && !four)) drum(c, 'wood', s.wood[b % s.wood.length], .7, w); if (s.tap) drum(c, 'wood', ['x.xxx.x.', 'xxx.x.x.', '..x..xx.', 'x..x..x.'][b % 4], .4, w);
    if (F) for (let i = 0, z = w - 8; i < 8; i++) { if (i + z < 0 || F[0][i] === '.') continue; const t = TOM[F[0][i]]; put(c, t || 'snare', 0, i + z, 0, t ? .85 : VEL[F[0][i]]); if (!t && i > 5 && E > 1 && r() < .5) put(c, 'snare', 0, i + z + .5, 0, .5); }
    if (b === 0 && E > 1) put(c, 'crash', 0, 0, 0, E > 2 || shout ? .95 : .6); else if (b === 0 && c.played && E === 1) put(c, 'splash', 0, 0, 0, .6); else if (b % 8 === 0 && shout) put(c, 'crash', 0, 0, 0, .8);
    if (shout && b % 2 === 1 && r() < .4) put(c, 'choke', 0, w - 1, 0, .9);
  }
  c.played = true;
}
function rests(M, w) { // the gaps in the tune where somebody can answer: three free eighths or more
  let s = '', i = 0; const busy = new Array(w).fill(0); M.forEach((q, k) => { if (q) for (let j = 0; j < Math.min(q.len, 2) && k + j < w; j++) busy[k + j] = 1; }); while (i < w) { let j = i; while (j < w && !busy[j]) j++; const n = j - i; if (n >= 3) s += '.' + 'x'.repeat(n - 1); else s += '.'.repeat(Math.max(1, n)); i = Math.max(j, i + 1); } s = s.slice(0, w); return s.indexOf('x') < 0 ? null : s;
}
// four bars to find the beat: drums, then the low end, then a pickup
function intro(c, C0, C1, N) {
  const s = c.song, w = s.w, b = c.bar, E = c.E, R = fold(C0.root, 38), row = s.secs[s.form[0]].bass, S = (D[s.feel] || D.swing)[Math.max(E, s.hot ? 1 : 0)], q = row && row[b % row.length];
  for (const k in LANE) if (S[k]) drum(c, LANE[k], S[k][0], .85, b === 3 && k !== 'h' && k !== 'k' ? w - 4 : w); if (S.t) for (let i = 0; i < w; i++) if (TOM[S.t[0][i]]) put(c, TOM[S.t[0][i]], 0, i, 0, .8);
  if (s.wood && b % 2) drum(c, 'wood', s.wood[0], .7, w);
  if (q) { for (let i = 0; i < w; i++) if (q[i]) { put(c, 'bass', q[i].n, i, q[i].len * .95, 1); if (s.tuba) put(c, 'tuba', q[i].n, i, q[i].len * .8, .7); } }
  else { put(c, 'bass', R, 0, 2.5, 1); if (w === 8) put(c, 'bass', (b === 3 ? fold(N.root, 38) + 1 : fold(R + 7, 36)), b === 3 ? 6 : 4, 1.8, .9); }
  if (b > 0) for (const p of w === 8 ? [2, 6] : [2, 4]) put(c, s.banjo ? 'ban' : 'pno', C0.pah, p, .75, .7, 4);
  if (b === 3) for (let i = w - 4; i < w; i++) put(c, 'snare', 0, i, 0, .45 + .12 * (i - w + 4)); if (b === 0 && s.hot) put(c, 'splash', 0, 0, 0, .8);
}
