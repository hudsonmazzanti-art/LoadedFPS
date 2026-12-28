// node test/audio.mjs : renders every effect and each music state offline, prints a level table, then checks leaks live.
import { createRequire } from 'module'; import { writeFileSync, mkdirSync } from 'fs';
import * as esbuild from 'esbuild'; import http from 'http';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const wavDir = process.env.WAV; if (wavDir) mkdirSync(wavDir, { recursive: true });
const js = (await esbuild.build({ entryPoints: [new URL('../src/audio.js', import.meta.url).pathname], bundle: true, format: 'iife', globalName: 'A', write: false })).outputFiles[0].text;
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end('<!doctype html><button>x</button>'); }).listen(0);
const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://localhost:' + srv.address().port); await p.addScriptTag({ content: js });
let bad = 0; const fail = (m) => { bad++; console.log('FAIL', m); };
await p.evaluate(() => {
  window.measure = (buf) => {
    let peak = 0, nan = 0, max = 0, sum = 0, mid = 0, last = 0; const L = buf.length, W = 4410, pw = new Float32Array(L);
    for (let c = 0; c < buf.numberOfChannels; c++) { const x = buf.getChannelData(c); let l = 0, m = 0, m2 = 0; for (let i = 0; i < L; i++) { const y = x[i]; if (y !== y) nan++; const a = Math.abs(y); if (a > peak) peak = a; if (a > .001 && i > last) last = i; sum += y * y; l += .03 * (y - l); pw[i] += (y - l) ** 2 / 2; m += .25 * (y - m); m2 += .028 * (m - m2); mid += (m - m2) ** 2; } }
    for (let s = 0; s < L; s += 1100) { let e = 0; for (let i = s; i < Math.min(L, s + W); i++) e += pw[i]; if (e > max) max = e; }
    const d = (x) => +(10 * Math.log10(x + 1e-12)).toFixed(1); return { peak: +peak.toFixed(3), nan, loud: d(max / W), rms: d(sum / L / 2), mid: Math.round(100 * mid / (sum + 1e-12)), len: +(last / 44100 - .5).toFixed(2) };
  };
  window.b64 = (buf) => { const n = buf.length, o = new Int16Array(n * 2), l = buf.getChannelData(0), r = buf.getChannelData(1); for (let i = 0; i < n; i++) { o[2 * i] = l[i] * 32767; o[2 * i + 1] = r[i] * 32767; } const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
});
const wav = (name, s) => { const d = Buffer.from(s, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40); writeFileSync(`${wavDir}/${name}.wav`, Buffer.concat([h, d])); };
console.log('bake', await p.evaluate(async () => { const t = performance.now(), a = A.createAudio(); await a.ready; const s = a._stats(); return { ms: Math.round(performance.now() - t), MB: +(s.bytes / 1e6).toFixed(1), errors: s.bakeErrors }; }));
const sfx = await p.evaluate(async (w) => { const out = []; for (const n of A.SFX_NAMES) { const oc = new OfflineAudioContext(2, 44100 * 6, 44100), a = A.createAudio(oc); a.play(n, { delay: 0.5 }); const r = await oc.startRendering(); out.push({ n, ...measure(r), live: a._stats().live, w: w && b64(r) }); } return out; }, !!wavDir);
for (const s of sfx.sort((a, c) => c.loud - a.loud)) { if (s.w) wav('sfx_' + s.n, s.w); console.log(s.n.padEnd(20), 'loud', s.loud, 'peak', s.peak, 'mid%', s.mid, 'len', s.len); if (s.nan || s.peak >= 1 || s.loud < -45) fail(s.n); }
const cases = [['menu'], ['shop'], ['fight', 0], ['fight', .5], ['fight', 1], ['fight', 1, 1], ['boss', .5], ['boss', 1, 1], ['final', 1], ['allin', 1], ['results'], ['fight', .5, 0, 1], ['off']];
for (const c of cases) {
  const r = await p.evaluate(async ([m, i = .5, ld, low, w]) => { const T = 60, oc = new OfflineAudioContext(2, 44100 * T, 44100), a = A.createAudio(oc); a.setIntensity(i); a.setLoaded(!!ld); a.setLowHealth(low || 0); a.setMusic(m);
    // drive the scheduler in step with the render, as the timer would
    for (let t = .1; t < T; t += .1) oc.suspend(t).then(() => { a._schedule(oc.currentTime + .22); oc.resume(); }); a._schedule(.22);
    const buf = await oc.startRendering(); await new Promise((r) => setTimeout(r, 50)); const s = a._stats(); return { ...measure(buf), peakMus: s.peakMus, peakSfx: s.peakSfx, notes: s.started, w: w && b64(buf) }; }, [...c, ...Array(4 - c.length).fill(undefined), !!wavDir]);
  if (r.w) wav('mus_' + c.join('_'), r.w); delete r.w; console.log('MUSIC', c.join(' ').padEnd(12), JSON.stringify(r));
  if (r.nan || r.peak >= 1 || r.peakMus + r.peakSfx > 40 || (c[0] !== 'off' && r.rms < -45)) fail('music ' + c);
}
// worst-case mix, live transport, hidden-tab stall, leak check
const live = (await p.evaluate(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), a = A.createAudio(); a.unlock(); a.unlock(); a.play('nope'); a.play('constructor'); a.play('hit', { pitch: NaN, vol: Infinity, pan: 9 }); a.setMusic('fight'); a.setIntensity(1); a.setLoaded(true); a.setLowHealth(.8);
  let k = 0; const t0 = performance.now(); let cost = 0; while (performance.now() - t0 < 6000) { const q = performance.now(); a.play('shot_penny'); a.play('hit'); if (k % 3 === 0) { a.play('kill'); a.play('explode'); a.play('chip', { pitch: A.scalePitch(k % 12), pan: .4 }); } if (k === 20) a.play('mega'); cost += performance.now() - q; k++; await wait(70); }
  const busy = a._stats(); const s0 = a._stats().started; const e = performance.now() + 1500; while (performance.now() < e); await wait(5); await wait(60); const burst = a._stats().started - s0;
  for (const m of ['boss', 'menu', 'off', 'shop', 'results', 'fight']) { a.setMusic(m); await wait(700); } const song = a._stats().song; a.suspend(); await wait(100); const n1 = a._stats().started; for (let i = 0; i < 20; i++) a.play('hit'); await wait(200); const queued = a._stats().started - n1; a.resume(); a.setLowHealth(0); a.setMusic('off'); await wait(6000); const end = a._stats();
  return { usPerFrame: Math.round(1000 * cost / k), busy, burstAfterStall: burst, song, queuedWhileSuspended: queued, end };
})); console.log('LIVE', JSON.stringify(live));
if (live.end.live || live.end.started !== live.end.ended || live.queuedWhileSuspended || live.song !== 'fight' || live.busy.peakMus + live.busy.peakSfx > 41) fail('live');
// everything at once must stay under full scale
console.log('MIX', await p.evaluate(async () => { const oc = new OfflineAudioContext(2, 44100 * 5, 44100), a = A.createAudio(oc); a.setMusic('fight'); a.setIntensity(1); a._schedule(4); for (const n of ['mega', 'explode', 'shot_double', 'shot_roller', 'enemy_slam', 'boss_roar', 'jackpot', 'kill', 'hurt']) for (let d = 0; d < 1; d += .4) a.play(n, { vol: 1.5, delay: d }); return measure(await oc.startRendering()); }));
if (errs.length) fail(errs.join()); console.log(bad ? bad + ' FAILED' : 'ALL OK'); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
