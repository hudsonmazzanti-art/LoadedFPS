// Pictures of Auntie Bingo to look at. usage: node test/bingo-look.cjs [w] [h] [touch 0/1] [tag]
const path = require('path'), [w = 390, h = 844, t = 1, tag = 'port'] = process.argv.slice(2).map((v, i) => i === 3 ? v : +v);
(async () => { const { b, p, errs } = await require('./bingo-lib.cjs').open(w, h, !!t); const shot = async n => { await p.waitForTimeout(350); await p.screenshot({ path: path.resolve(__dirname, `../shots/bingo-${tag}-${n}.png`) }); }, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.far = () => { const P = G.player, s = -Math.sin(P.yaw), c = -Math.cos(P.yaw); P.pitch = -.12; G.enemies.forEach((e, i) => { const l = 4 + i * .8, o = (i % 3 - 1) * 1.8; e.pos.set(P.pos.x + s * l - c * o, 0, P.pos.z + c * l + s * o); e.vel.set(0, 0, 0); }); }; sim(60 * 5, { hold: 1 }); for (const e of G.enemies) { e.hp = e.maxHp = 9e3; } sim(60); step(1 / 60); }); await shot('1idle');
  await ev(() => { sim(75); step(1 / 60); }); await shot('2fire');
  await ev(() => { const H = G.hero; H.deal(); H.d.fill(false); H.lines = []; for (const i of [3, 4, 5, 0]) H.daub(i, null, true); sim(20, { hold: 1 }); step(1 / 60); }); await shot('3line');
  await ev(() => { G.hero.daub(6, null, true); G.hero.call(); sim(16, { hold: 1 }); step(1 / 60); }); await shot('4call'); await ev(() => { sim(34, { hold: 1 }); step(1 / 60); }); await shot('5call');
  await ev(() => { G.giveGun('raffle'); sim(60 * 2); step(1 / 60); }); await shot('6raffle');
  await ev(() => { G.giveGun('dauber'); G.hero.deal(); sim(150, { hold: 1 }); far(); sim(30, { hold: 1 }); far(); step(1 / 60); }); await shot('7dauber');
  await ev(() => { far(); G.fireCd = 0; sim(1); sim(4, { hold: 1 }); far(); step(1 / 60); }); await shot('8up'); await ev(() => { sim(9, { hold: 1 }); step(1 / 60); }); await shot('8slam');
  await ev(() => { wave(5); G.swap(); G.slots[G.cur].id; sim(60 * 9); step(1 / 60); }); await shot('9boss');
  console.log(errs[0] || 'looked'); await b.close(); })();
