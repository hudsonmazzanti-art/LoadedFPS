// Studio Seven: a quiz show with a full house, a wall of bulbs and three doors
import * as THREE from 'three';
import { PAL } from '../config.js';
import { three } from '../world/kit.js';
import * as P from '../world/props.js';
import { SET, go, LIT, pattern, shell, crowd } from '../world/bossrooms.js';
import { slimWarm } from './slim.js';
const { GOLD, WD, WDD } = P, TAU = Math.PI * 2, ORANGE = '#e8822e', DOOR = ['#c4412f', '#d9a03a', '#8a4a86'];
export function studio(K, sym) {
  slimWarm();
  const S = shell(K, sym, { title: 'Studio Seven', sign: ['#b8431f', '#fff0d2', '#5a1c10'], sign3: [0, 8.1, -17.35, 7.6, 1.25], dado: '#7a3a1c', ceil: ['#1c4a4c', '#23585a'], bg: '#0c1c1e', shade: ORANGE, light: '#ffd9a0', boxes: null, scale: 6, floorTint: '#d2cabc',
    floorTex: (g, w, h) => { g.fillStyle = '#c9a878'; g.fillRect(0, 0, w, h); g.fillStyle = '#c09d6c'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(i * 128, j * 128, 128, 128); g.strokeStyle = '#b08d5e'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); } },
    wallTex: (g, w, h) => { g.fillStyle = '#2b8f88'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 128 + 64, y = j * 128 + 64; g.fillStyle = '#267f79'; g.beginPath(); g.roundRect(x - 54, y - 54, 108, 108, 40); g.fill(); g.fillStyle = '#e8a04a'; g.beginPath(); g.roundRect(x - 30, y - 30, 60, 60, 24); g.fill(); g.fillStyle = '#2b8f88'; g.beginPath(); g.roundRect(x - 13, y - 13, 26, 26, 11); g.fill(); } } });
  // the stage: rings in the floor round a big seven
  for (const [r, c, y] of [[7.4, '#b08d62', .012], [6.6, '#dcbc88', .02], [5.4, '#5d9c94', .028], [4.4, '#dcbc88', .036]]) K.floorDisc(0, 0, r, y, c, { seg: 56 }); { const s = new THREE.Shape([[-1.6, 2], [1.7, 2], [1.7, 1.1], [.3, -2.2], [-.9, -2.2], [.45, 1.0], [-1.6, 1.0]].map(v => new THREE.Vector2(...v))); K.add(three(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2)), 0, .046, 0, '#5d9c94', {}); }
  // three doors on a low stage at the back, numbers over them
  K.box(0, 0, -16.7, 24, .5, 2.4, ['#7a3a1c', '#a8683a'], { b: .08 }); K.box(0, .5, -15.55, 24, .1, .12, GOLD, { b: .03, gloss: .7 }); K.bulbLine([[-11.8, .3, -15.44], [11.8, .3, -15.44]], .6, .09, '#ffc65a'); K.solid(0, 0, -16.9, 36, 3, 2.6);
  DOOR.forEach((c, i) => { const x = (i - 1) * 7.2; K.box(x, .5, -17.6, 4.6, 5.2, .3, GOLD, { b: .1, gloss: .5 }); K.box(x, .5, -17.42, 3.9, 4.7, .16, '#1d0f0c', { b: .04 }); K.batch('door' + i, { origin: [x, .5, -17.2] }); K.use('door' + i, () => { for (const s of [-1, 1]) { K.box(s * .97, 0, 0, 1.86, 4.6, .16, c, { b: .05 }); K.box(s * .97, .4, .1, 1.3, 1.6, .06, '#fff0d2', { b: .03 }); K.box(s * .97, 2.4, .1, 1.3, 1.7, .06, '#fff0d2', { b: .03 }); K.ball(s * .28, 2.1, .16, .13, GOLD, { gloss: .8 }); } }); K.cyl(x, 6.35, -17.5, .72, .16, '#fff0d2', { rx: Math.PI / 2, seg: 26 }); K.torus(x, 6.35, -17.4, .72, .09, GOLD, { stand: true, seg: 26 }); for (let k = 0; k <= i; k++) K.box(x + (k - i / 2) * .3, 5.98, -17.36, .17, .74, .08, c, { b: .03 }); for (const s of [-1, 1]) K.bulbLine([[x + s * 2.2, .9, -17.3], [x + s * 2.2, 5.4, -17.3]], .5, .085, '#ffe2a0'); });
  // curtains at the sides of the stage
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) K.cyl(s * (12.4 + i * .82), .4, -17.2 + (i % 2) * .16, .46, 7.4, i % 2 ? '#a82a33' : '#8e222c', { seg: 12 }); K.box(0, 7.1, -17.05, 34, .5, .3, '#8e222c', { b: .1 }); for (let i = 0; i < 17; i++) K.ball(-16 + i * 2, 7.05, -17.0, .34, '#a82a33', { seg: 10, vseg: 7 });
  // the audience, two rows a side behind a rail
  for (const s of [-1, 1]) { for (let r = 0; r < 2; r++) K.box(s * (16.9 + r * .7), .1 + r * .95, 1, .9, .3, 24, [WDD, WD], { b: .05 }); K.box(s * 16.0, .95, 1, .16, .14, 24.6, GOLD, { b: .05, gloss: .6 }); K.box(s * 16.0, 0, 1, .12, .95, 24.6, ['#7a3a1c', ORANGE], { b: .04 }); K.solid(s * 17.1, 0, 1, 2.3, 1.2, 34.4); }
  crowd(K, [-1, 1].flatMap(s => Array.from({ length: 9 }, (_, i) => [s * (17.0 + (i % 2) * .5), .3 + (i % 2) * .9, -9 + i * 2.5, -s * Math.PI / 2])), 7);
  // two cameras on tripods in the front corners, a clap sign over the door
  for (const s of [-1, 1]) { K.at(s * 12.4, 0, 15.6, Math.PI - s * .5, () => { for (const q of [0, 2.1, 4.2]) K.box(Math.sin(q) * .5, 0, Math.cos(q) * .5, .12, 1.75, .12, WDD, { b: .03, rx: -Math.cos(q) * .28, rz: Math.sin(q) * .28 }); K.box(0, 1.65, 0, 1.1, 1.0, 1.7, ['#22857e', '#2fa79d'], { b: .1 }); K.cyl(0, 2.15, .85, .36, .6, '#1d0f0c', { rx: Math.PI / 2, seg: 18 }); K.torus(0, 2.15, 1.45, .36, .07, GOLD, { stand: true, seg: 18 }); for (const d of [-.42, .42]) K.cyl(-.1, 3.05, d, .44, .2, '#1d0f0c', { rz: Math.PI / 2, seg: 20 }); K.bulb(0, 2.85, .8, .09, '#ff5a3a', {}); }); K.round(s * 12.4, 0, 15.6, 1.1, 3.4); }
  K.box(0, 5.2, 17.6, 8.4, 1.9, .3, [WDD, '#b8431f'], { b: .12 }); K.bulbLine([[-4, 5.3, 17.4], [4, 5.3, 17.4], [4, 7.0, 17.4], [-4, 7.0, 17.4], [-4, 5.3, 17.4]], .5, .09, '#ffc65a'); for (let i = 0; i < 5; i++) { const x = (i - 2) * 1.45, s = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k / 5 * Math.PI, R = k % 2 ? .24 : .56; s[k ? 'lineTo' : 'moveTo'](Math.sin(a) * R, Math.cos(a) * R); } K.extrude(s, .1, x, 6.15, 17.38, '#fff0d2', { ry: Math.PI }); }
  for (const x of [-9, 9]) for (const z of [-9, 9]) K.lamp(x, 6.5, z, 9, x * z > 0 ? '#ffd9a0' : '#a8e4da', .9, { shadow: false });
  void PAL; void TAU;
  return { ...S, bossSpawn: { x: 0, z: -4.5 }, spawnPoints: [[-11.5, -9.5], [11.5, -9.5], [-11.5, 9.5], [11.5, 9.5], [-14.0, 0], [14.0, 0], [5.5, 14.0], [-5.5, 14.0], [0, -12]], moods: { ...S.moods, ...LIT({ amb: [.95, .95, .88], key: [1.5, 1.15, .8] }, { amb: [.32, .42, .48], key: [1.0, .62, .36] }) }, anim(dt, t, m) {
    const k = S.a = (S.a || 0) + dt * go(S, 'w', 1 + SET.stage * .6 + SET.turn * 3, dt); for (let i = 0; i < 3; i++) { const u = Math.pow(Math.max(0, Math.sin(k * .9 + i * 2.1)), 6); m['door' + i].scale.x = 1 - u * .82; m['door' + i].position.y = .5 + Math.abs(Math.sin(k * 3 + i)) * .03; } } };
}
