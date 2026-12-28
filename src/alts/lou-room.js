// The Homestretch: a racecourse under one roof
import { PAL } from '../config.js';
import { three } from '../world/kit.js';
import * as P from '../world/props.js';
import { SET, go, LIT, pattern, shell, crowd } from '../world/bossrooms.js';
import { horseParts, put } from './make.js';
import { louWarm } from './lou.js';
const { GOLD, WD, WDD } = P;
export function paddock(K, sym) {
  louWarm();
  const S = shell(K, sym, { title: 'The Homestretch', sign: ['#1f6a4e', '#fff0d2', '#0c2a22'], sign3: [0, 7.6, -17.5, 8.6, 1.3], dado: '#5a2c16', ceil: ['#e8d3a8', '#2f8060'], bg: '#17140c', shade: PAL.teal, light: '#ffd08a', boxes: null, scale: 6, floorTint: '#c2b8a4',
    floorTex: (g, w, h) => { g.fillStyle = '#3f8a4e'; g.fillRect(0, 0, w, h); g.fillStyle = '#37794a'; for (let i = 0; i < 4; i += 2) g.fillRect(i * 128, 0, 128, h); g.strokeStyle = '#5aa060'; g.lineWidth = 6; g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const x = (i * 197) % w, y = (i * 331) % h; g.beginPath(); g.moveTo(x - 9, y - 12); g.lineTo(x, y); g.lineTo(x + 9, y - 14); g.stroke(); } },
    wallTex: (g, w, h) => { g.fillStyle = '#e9d6ae'; g.fillRect(0, 0, w, h); g.fillStyle = '#dcc495'; for (let i = 0; i < 4; i++) g.fillRect(i * 128, 0, 64, h); g.strokeStyle = '#b5552f'; g.lineWidth = 11; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 128 + 32 + (j % 2) * 64, y = j * 128 + 60; g.beginPath(); g.arc(x, y, 19, -.5 - Math.PI * .0, Math.PI + .5); g.stroke(); } } });
  // the winner's ring painted in the grass, and a rail round everything
  K.torus(0, .02, 0, 4.4, .22, '#e9d6ae', { seg: 48, tseg: 5 }); K.torus(0, .02, 0, 3.6, .08, GOLD, { seg: 48, tseg: 5 });
  for (const [x, z, ry] of [[0, -15.9, 0], [-16.4, 0, Math.PI / 2], [16.4, 0, Math.PI / 2]]) K.at(x, 0, z, ry, () => { K.box(0, .98, 0, 30, .16, .16, '#fff6df', { b: .05 }); K.box(0, .52, 0, 30, .12, .12, '#fff6df', { b: .04 }); for (let i = 0; i < 11; i++) { K.box(i * 3 - 15, 0, 0, .2, 1.14, .2, i % 2 ? '#fff6df' : PAL.red, { b: .04 }); } });
  K.solid(0, 0, -16, 31, 1.1, .5); K.solid(-16.4, 0, 0, .5, 1.1, 31); K.solid(16.4, 0, 0, .5, 1.1, 31);
  // five wooden horses that run along the back wall for ever
  K.box(0, 1.5, -17.6, 27, .3, .9, [WDD, WD], { b: .06 }); K.box(0, 1.8, -17.2, 27, .12, .12, GOLD, { b: .03, gloss: .7 }); K.box(0, 1.8, -17.85, 27, 3.4, .1, '#2a7d74', { b: .02 }); for (let i = 0; i < 9; i++) K.ball(-12 + i * 3, 4.5 - (i % 2) * .5, -17.78, .34, i % 2 ? '#e9d6ae' : '#3f978c', { seg: 12, vseg: 6 }); K.bulbLine([[-13.5, 5.3, -17.7], [13.5, 5.3, -17.7]], .55, .09, '#ffc65a');
  const C = [['#c98a4a', PAL.red], ['#efe0c0', PAL.teal], ['#6b3a22', PAL.mustard], ['#b5652f', '#8a4fa0']]; C.forEach(([c, d], i) => { K.batch('run' + i, { origin: [0, 0, 0] }); K.use('run' + i, () => { for (const [g, k] of horseParts(c, d)) K.add(three(put(g, [0, 0, 0], [0, Math.PI / 2, 0], .72)), 0, 0, 0, k); }); });
  // grandstands with a crowd, and awnings over them
  for (const s of [-1, 1]) { for (let r = 0; r < 2; r++) K.box(s * (17.5 - r * 0), .3 + r * 1.2, 0, 1.1 - r * .5, .3, 28, [WDD, WD], { b: .04 }); for (let i = 0; i < 12; i++) K.box(s * 17.3, 5.4, -12.65 + i * 2.3, 1.7, .12, 2.3, i % 2 ? '#fff0d2' : PAL.red, { b: .02, rz: s * -.42 }); K.lamp(s * 14, 4.4, -6, 9, '#ffd08a', .9); K.lamp(s * 14, 4.4, 7, 9, '#ffd08a', .9); }
  crowd(K, [-1, 1].flatMap(s => Array.from({ length: 9 }, (_, i) => [s * 17.3, .6 + (i % 2) * 1.2, -10.4 + i * 2.6, -s * Math.PI / 2])), 5);
  // hay in the corners, high enough to stand on
  for (const [x, z] of [[-14.4, -13.8], [14.4, -13.8], [-14.4, 14.8], [14.4, 14.8]]) for (const [dx, dz, y, w] of [[0, 0, 0, 2.6], [0, 0, 1.0, 1.5], [Math.sign(-x) * 2.2, .1, 0, 1.6]]) { K.box(x + dx, y, z + dz, w, 1, 1.7, ['#b9822e', '#e6b04a'], { b: .12 }); for (const q of [-.28, .28]) K.box(x + dx + q * w, y - .01, z + dz, .09, 1.04, 1.74, '#8a3a1c', { b: .02 }); K.solid(x + dx, y, z + dz, w, 1, 1.7, { walk: true }); }
  // the tote board over the door, and a winning post
  K.box(0, 3, 17.8, 13, 4.2, .2, [WDD, '#1f3a30'], { b: .1 }); for (let i = 0; i < 6; i++) { K.box(-4.6 + i * 1.84, 5.6, 17.62, 1.2, 1, .1, ['#c4301f', '#e2ad45', '#2a7d74', '#fff0d2', '#8a4fa0', '#1d0f0c'][i], { b: .05 }); for (let j = 0; j < 3; j++) K.box(-4.6 + i * 1.84, 3.4 + j * .7, 17.62, 1.0, .16, .08, (i * 3 + j) % 4 ? '#ffd58a' : '#5a7a66', { b: .02, glow: .5 }); }
  for (const s of [-1, 1]) { K.cyl(s * 9.2, 0, 17, .16, 5, '#fff6df', { seg: 12 }); K.ball(s * 9.2, 5.2, 17, .42, PAL.red, { gloss: .5 }); K.solid(s * 9.2, 0, 17, .5, 5, .5); }
  return { ...S, bossSpawn: { x: 0, z: -5 }, spawnPoints: S.spawnPoints.map(([x, z]) => [Math.max(-14.6, Math.min(14.6, x)), z]), moods: { ...S.moods, ...LIT({ amb: [1.1, .86, .62], key: [1.6, 1, .55] }, { amb: [.34, .40, .52], key: [.95, .62, .40] }) }, anim(dt, t, m) { S.a = (S.a || 0) + dt * go(S, 'w', 1.5 + SET.stage * 1.6 + SET.turn * 4, dt); for (let i = 0; i < 4; i++) { const r = m['run' + i], p = ((S.a * (.8 + i * .13) + i * 7.3) % 27 + 27) % 27, e = Math.min(1, p / 1.2, (27 - p) / 1.2); r.position.set(p - 13.5, 1.72 + Math.abs(Math.sin(S.a * 3 + i)) * .16, -17.42 + (i % 2) * .3); r.rotation.z = Math.sin(S.a * 3 + i + .7) * .08; r.scale.setScalar(Math.max(.01, e)); } } };
}
