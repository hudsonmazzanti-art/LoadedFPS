// Voices of the other bosses. Same parts as the voices in audio.js: V(length, f, level, extra), say(s, notes, volume, colour), laugh(n, pitch, vowel, gap)
export function altVoices(SFX, { V, say, laugh, mtof }) {
  const NOSE = { breath: .15, growl: 12 }, post = [67, 72, 76, 79, 79, 79, 76, 76, 76, 72, 76, 72, 67];
  Object.assign(SFX, {
    // Longshot Lou: a nasal gabble that never stops for air, and a bugle
    boss_smug_lou: V(1.1, s => say(s, laugh(7, 235, 'e', .12, .985, 1.2), 1.3, NOSE)), boss_hurt_lou: V(.6, s => { say(s, [[0, .4, 420, 190, 'a']], 1.4, NOSE); s.honk(300, 0, .12, .5); }, -12), boss_talk_lou: V(.8, s => say(s, Array.from({ length: 7 }, (_, i) => [i * .095, .075, 215 + (i * 37 % 60), 235 + (i * 53 % 50), 'eaioeia'[i]]), 1.3, NOSE), -15),
    boss_in_lou: V(2.8, s => { for (let i = 0; i < 12; i++) s.clack(i % 3 ? 640 : 470, i * .1 + (i % 3) * .015, .3 + i * .05, { d: .04 }); post.forEach((m, i) => s.brass([m], 1.25 + i * .085, .08, .4)); s.brass([67, 72, 76], 2.38, .4, .35); }, -10, { duck: .4 }),
    boss_out_lou: V(3.2, s => { say(s, [[0, .5, 260, 420, 'a'], [.5, .5, 420, 300, 'o']], 1.3, NOSE); for (let i = 0; i < 16; i++) s.clack(i % 3 ? 640 : 470, .3 + i * .085, .7 - i * .04, { d: .04 }); s.whistle(1500, 240, 1.7, .75, .7); s.sub(160, 34, 2.5, .5, 1.8); s.honk(150, 2.5, .3, .7); s.boing(170, 2.55, .5, .7); }, -10, { duck: .4, wet: 2 }),
    alt_gallop: V(1.3, s => { for (let i = 0; i < 13; i++) s.clack(i % 3 ? 560 : 400, i * .092 + (i % 3) * .012, .75, { d: .045 }); s.n('lowpass', 200, 0, 1.2, 1.2, { a: .1 }); }, -13, { max: 2 }),
    alt_bugle: V(1.0, s => { [67, 72, 76, 79].forEach((m, i) => s.brass([m], i * .11, .1, .5)); s.brass([79, 84], .46, .4, .45); }, -13),
    alt_shutter: V(.4, s => { s.clack(1500, 0, .8, { d: .02 }); s.n('highpass', 3000, .01, .2, 1.4); s.clack(900, .09, .5, { d: .03 }); }, -10),
    alt_hoof: V(.2, s => { s.clack(560, 0, .8, { d: .04 }); s.clack(430, .06, .6, { d: .04 }); }, -15, { max: 3, n: 3 }),
    alt_shout: V(.9, s => { say(s, [[0, .7, 300, 210, 'a']], 1.7, { growl: 30, breath: .2 }); s.honk(210, 0, .5, .7); }, -8, { duck: .2 }),
  });
}
