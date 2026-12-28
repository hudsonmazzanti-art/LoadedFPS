// Voices of the other bosses. Same parts as the voices in audio.js: V(length, f, level, extra), say(s, notes, volume, colour), laugh(n, pitch, vowel, gap)
export function altVoices(SFX, { V, say, laugh, mtof }) {
  const NOSE = { breath: .15, growl: 12 }, post = [67, 72, 76, 79, 79, 79, 76, 76, 76, 72, 76, 72, 67];
  Object.assign(SFX, {
    // Longshot Lou: a nasal gabble that never stops for air, and a bugle
    boss_smug_lou: V(1.1, s => say(s, laugh(7, 235, 'e', .12, .985, 1.2), 1.3, NOSE)), boss_hurt_lou: V(.6, s => { say(s, [[0, .4, 420, 190, 'a']], 1.4, NOSE); s.honk(300, 0, .12, .5); }, -12), boss_talk_lou: V(.8, s => say(s, Array.from({ length: 7 }, (_, i) => [i * .095, .075, 215 + (i * 37 % 60), 235 + (i * 53 % 50), 'eaioeia'[i]]), 1.3, NOSE), -15),
    boss_in_lou: V(2.8, s => { for (let i = 0; i < 12; i++) s.clack(i % 3 ? 640 : 470, i * .1 + (i % 3) * .015, .3 + i * .05, { d: .04 }); post.forEach((m, i) => s.brass([m], 1.25 + i * .085, .08, .4)); s.brass([67, 72, 76], 2.38, .4, .35); }, -10, { duck: .4 }),
    boss_out_lou: V(3.2, s => { say(s, [[0, .5, 260, 420, 'a'], [.5, .5, 420, 300, 'o']], 1.3, NOSE); for (let i = 0; i < 16; i++) s.clack(i % 3 ? 640 : 470, .3 + i * .085, .7 - i * .04, { d: .04 }); s.whistle(1500, 240, 1.7, .75, .7); s.sub(160, 34, 2.5, .5, 1.8); s.honk(150, 2.5, .3, .7); s.boing(170, 2.55, .5, .7); }, -10, { duck: .4, wet: 2 }),
    // Bumper Jack: bells, springs and a big hollow belly
    boss_smug_jack: V(1.1, s => { for (let i = 0; i < 6; i++) { s.bell(mtof(76 + (i % 3) * 4), i * .12, .3, .5); s.boing(150 + i * 14, i * .12, .16, .5); } say(s, laugh(4, 120, 'u', .22), 1.2, { growl: 14, sub: .7 }); }), boss_hurt_jack: V(.8, s => { s.bell(mtof(64), 0, .6, .9); s.bell(mtof(63), .04, .6, .7); s.boing(190, .04, .6, .9); say(s, [[0, .4, 220, 110, 'o']], 1.3, { growl: 20, sub: .6 }); }, -11), boss_talk_jack: V(.6, s => { s.boing(170, 0, .2, .7); s.bell(mtof(81), .16, .3, .6); say(s, [[.1, .16, 130, 150, 'u'], [.3, .22, 160, 110, 'o']], 1.3, { growl: 14, sub: .7 }); }, -15),
    boss_in_jack: V(2.8, s => { s.n('bandpass', 500, 0, .5, 1.2, { to: 1500, a: .3, q: 2 }); [0.3, .75, 1.2, 1.55].forEach((t, i) => { s.boing(150 + i * 30, t, .35, 1 - i * .12); s.bell(mtof(72 + i * 4), t, .5, .8); s.sub(150, 46, t, .25, 1.4 - i * .2); }); for (let i = 0; i < 10; i++) s.bell(mtof(79 + (i % 3) * 5), 1.75 + i * .075, .25, .45); }, -10, { duck: .4 }),
    boss_out_jack: V(3.3, s => { for (let i = 0; i < 9; i++) s.honk(110, i * .13, .09, .7); s.o('triangle', 440, .2, 1.4, .7, { to: 60, vib: 60, vr: 12 }); s.boing(120, 1.2, .9, 1); s.boing(200, 1.7, .6, .8); s.boing(300, 2.1, .4, .6); s.whistle(900, 160, 2.4, .6, .8); s.bell(mtof(48), 2.95, .3, 1); }, -10, { duck: .4, wet: 2 }),
    alt_flip: V(.35, s => { s.clack(300, 0, 1.3, { d: .06 }); s.bonk(240, 0, 1); s.boing(260, .02, .22, .5); }, -9, { max: 2 }),
    alt_steel: V(.4, s => { s.bell(mtof(91), 0, .3, .5); s.clack(1700, 0, .9, { d: .03 }); s.sub(140, 70, 0, .1, .8); }, -12, { n: 3, max: 3 }),
    alt_tilt: V(1.2, s => { for (let i = 0; i < 4; i++) s.honk(120, i * .24, .16, .8); s.n('lowpass', 160, 0, 1.1, 2, { a: .3 }); s.sub(56, 40, 0, 1.1, 1); }, -11),
    // Count Nine: a soft low purr, an organ, and midnight on a bell
    boss_smug_nine: V(1.2, s => say(s, [[0, .22, 150, 170, 'o'], [.28, .22, 165, 150, 'o'], [.56, .5, 185, 120, 'a']], 1.5, { vib: 14, breath: .3, sub: .5 })), boss_hurt_nine: V(.7, s => { say(s, [[0, .5, 420, 210, 'e']], 1.3, { vib: 40, breath: .3 }); s.n('bandpass', 2600, 0, .2, .8, { q: 3 }); }, -12), boss_talk_nine: V(.6, s => say(s, [[0, .2, 140, 175, 'u'], [.22, .3, 175, 125, 'a']], 1.4, { vib: 12, breath: .35, sub: .5 }), -14),
    boss_in_nine: V(3.0, s => { [[0, [50, 57, 62, 65]], [.7, [48, 55, 60, 64]], [1.4, [45, 52, 57, 61]], [2.1, [50, 57, 62, 69]]].forEach(([t, c]) => c.forEach(m => s.o('triangle', mtof(m), t, .72, .28, { vib: 5, vr: 6 }))); for (let i = 0; i < 9; i++) s.n('bandpass', 1300 + (i % 3) * 300, .2 + i * .1, .06, .7, { q: 2 }); s.n('bandpass', 700, 2.0, .35, 1.3, { q: 1.5, to: 2200 }); s.sub(130, 45, 2.15, .3, 1.1); }, -11, { duck: .4 }),
    boss_out_nine: V(3.4, s => { for (let i = 0; i < 5; i++) s.bell(mtof(50), i * .32, .5, .9 - i * .1); say(s, [[.1, .8, 360, 520, 'a'], [.95, .7, 520, 200, 'o']], 1.2, { vib: 40, breath: .3 }); for (let i = 0; i < 14; i++) s.n('bandpass', 1800 + (i % 2) * 500, 1.75 + i * .075, .045, .7, { q: 3 }); s.whistle(1800, 2500, 1.8, .2, .4); s.whistle(2300, 1500, 2.3, .25, .4); s.bonk(300, 2.9, 1); s.honk(500, 2.98, .12, .5); }, -10, { duck: .4, wet: 2 }),
    alt_toll: V(1.3, s => { s.bell(mtof(50), 0, 1.1, 1.2); s.bell(mtof(57), 0, .8, .5); s.sub(98, 90, 0, .6, .5); }, -10),
    alt_flap: V(.5, s => { for (let i = 0; i < 6; i++) s.n('bandpass', 900 + (i % 2) * 500, i * .07, .05, 1, { q: 1.6 }); }, -12, { max: 3, n: 3 }),
    alt_lid: V(.3, s => { s.bonk(180, 0, .9); s.clack(420, .01, .7, { d: .05 }); }, -13, { max: 4, n: 3 }),
    alt_bite: V(.25, s => { s.clack(1500, 0, 1, { d: .02 }); s.clack(1100, .05, .8, { d: .02 }); }, -13, { max: 4, n: 3 }),
    alt_gallop: V(1.3, s => { for (let i = 0; i < 13; i++) s.clack(i % 3 ? 560 : 400, i * .092 + (i % 3) * .012, .75, { d: .045 }); s.n('lowpass', 200, 0, 1.2, 1.2, { a: .1 }); }, -13, { max: 2 }),
    alt_bugle: V(1.0, s => { [67, 72, 76, 79].forEach((m, i) => s.brass([m], i * .11, .1, .5)); s.brass([79, 84], .46, .4, .45); }, -13),
    alt_shutter: V(.4, s => { s.clack(1500, 0, .8, { d: .02 }); s.n('highpass', 3000, .01, .2, 1.4); s.clack(900, .09, .5, { d: .03 }); }, -10),
    alt_hoof: V(.2, s => { s.clack(560, 0, .8, { d: .04 }); s.clack(430, .06, .6, { d: .04 }); }, -15, { max: 3, n: 3 }),
    alt_shout: V(.9, s => { say(s, [[0, .7, 300, 210, 'a']], 1.7, { growl: 30, breath: .2 }); s.honk(210, 0, .5, .7); }, -8, { duck: .2 }),
  });
}
