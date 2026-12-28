# Items

Effects sit on the shot, whoever fires it. Guns, cards, dice, balls, dauber and greatsword all go through `engine.js`, so an item written once works for all four heroes and mixes with every other item. An item only adds numbers or reacts to moments. It never knows about other items; named combos do that.

## Files

| file | what |
| --- | --- |
| `packs/*.js` | the items and combos. **One file per pack, one agent per file.** Every file in the folder is collected by itself (esbuild plugin `collect.mjs`), nothing to register |
| `index.js` | merges packs into `CHARMS` (old charms and new items are one table), `COMBOS`, `rollItems`, `finishes`, `combosOf` |
| `engine.js` | `Items` (`g.items`): the numbers, the hooks, flying things, puddles, holes, friends, status effects |
| `stage.js` | draws all that with instancing. `prizes.js`: name cards. Items are chosen on `src/ui/pick.js`, never in the room; when and how good is in `src/rooms/plan.js`. `rollItems` leans towards what goes with your things, `joins(set, id)` says what that is. `bits.js`: trinkets in the hand |
| `paper.js` | the cut paper look of all models: material and shape helpers |
| `art.js` | drawing helpers for badges. `../ui/book.js`: the house book and the pause grid |

Pack agents: only add `packs/<your letter>-<name>.js`. If you must touch `engine.js`, add one small general thing (a mod, a hook, a tool), never something for one item.

## An item

```js
import { COL } from '../engine.js';
import { K, C, R, M, g, eyes, o, l } from '../art.js';
export default { name: 'mypack', items: {
  hotsauce: { tier: 1, name: 'Hot sauce', desc: 'Your shots set people on fire', col: COL.fire, bit: 'flame', mods: { burn: 1 }, art: g(o(50, 50, 30, R)) + eyes(50, 50) },
}, combos: {}, props: {} };
```

- key: the id. Letters, digits, `_`, 24 at most. It goes into saves, so never rename one. An id used twice stops the build of the game with an error; look at `ALL` first.
- `tier` 1 bronze, 2 silver, 3 gold (changes everything). `name` up to about 22 letters. `desc` one line of plain words, no dashes, under about 75 letters: it is read on a small sign while running.
- `art` svg on a 100 by 100 grid, ink lines of 4, colours from `art.js`. `eyes()` on things that should be alive.
- `bit` the trinket on the hand: `flame drop bolt ring bomb hat pearl chip card die heart star shard dove`. `shape` changes what every flying extra looks like.
- `col` the colour shots take on. `shot: false` when the item does not colour every shot.
- `hero: 'sharp'` for one hero only, `skip: ['roller']` to keep it from some. Try hard to need neither.
- `mods` numbers that add up (below). `stats(st, I, s)` change `g.stat` (`maxHp`, `speed`, `rate`, `dmg`, `chips`, `tiny`...). `on` hooks (below). `pal` a friend (below).
- `s` is this item's own memory, emptied each run. Keep nothing in module variables.

### mods

All start at 0 and add up, capped in `CAPS`.

`dmg rate` shares (0.25 is +25%) · `crit` chance, `critX` harder crits · `size` shot size and reach of melee · `count` extra shots side by side · `homing` · `bounce` walls and people · `pierce` · `split` small shots out of every hit · `chain` lightning to that many more · `burn frost poison` · `blast` explosion on hit · `pull` · `back` shot returns · `orbit` spent shots circle you · `knock` · `trailFire trailGoo trailIce` floor puddles

Melee reads the same numbers in `swing()`: count and back cut again, bounce jumps to the next person, orbit leaves a blade.

### hooks: `on: { name(I, data, s) {} }`

| hook | data | when |
| --- | --- | --- |
| `gain` | | picked up |
| `round` `spawn` | `{w}` `{e}` | round starts, a guest walks in |
| `fire` | `{cfg, gun, n}` | each trigger pull, before the shot leaves. The place for `I.boost` |
| `hit` | `{e, dm, pt, d, q, crit, head, depth, big}` | each direct hit. `q` is how much of a full hit it was (a pellet is small, a cannon is big): scale by it. `depth` 0 is the real shot, more is something an item made |
| `bounce` `end` | `{p, f}` `{p, d, dm, hit}` | a shot bounced, a shot is over |
| `kill` | `{e, p, x, y, z, over}` | knocked out. Use `p.clone()` if you keep it |
| `freeze` | `{e}` | somebody froze |
| `hurt` `dash` `jump` `land` | | you |
| `trick` | `{n}` 1 to 3 | the hero's big moment: slot match, played hand, point or seven, bingo |
| `load` `chip` | `{v}` | fresh reels, cards, dice, balls. A chip picked up |
| `update` | dt | every step. Cheap things only, use a timer |
| `power` | enemy or undefined | **return a factor** for all damage |
| `time` | | **return a factor** for the speed of everybody else |

### tools on `I`

`I.g` the game · `I.boost({ size: 1 }, 3, COL.gold)` change only the shot being fired (mods, damage factor, colour) · `I.dmg(40)` base number to real damage · `I.boom(p, R, n, col, skip)` · `I.zap(e, n, dm)` lightning · `I.shoot({ p, d, sp, dm, q, home, bounce, pierce, life, r, shape, col, mode, on })`, `I.ring(p, n, dm, o)`, `I.toss(p, e, dm, o)` flying things that carry all your shot effects · `I.patch(x, y, z, 'fire'|'goo'|'ice', r, sec)` · `I.well(p, R, sec, dps, done)` · `I.thing(prop, p, sec, { scale, fly, done })` a prop in the room · `I.burn I.poison I.chill I.freeze I.mark I.touch` · `I.near(p, R, skip)`, `I.aimed()` find somebody · `I.later(sec, f)` instead of setTimeout · `I.snd` (thinned out) and `I.g.sfx` · `I.say('Hey!', p, col)` · `I.combo(id)`, `I.has(id)`, `I.M` the summed mods.

Damage: pass numbers through `I.dmg` once. `dm` in a hook is already final. Never call `g.bulletHit` from a hook, use `g.damage` or the tools.

### friends

`pal: { prop, every, range, y, scale, act(I, p, e, s), fly(I, p, dt, s) }` floats beside you and acts every so many seconds on the nearest guest. `p.p` is where it is. Set `p.free` in `fly` to steer it yourself. Four at once at most. Models in the pack: `props: { cat: P => [P.part(P.ball(.4), '#fffaf0', 0, .2), ...] }`, about a metre tall, front to -Z. Friends turn their face to the player.

Look: read `/STYLE.md`. No balls stuck together. `P` has `part(geo, col, x, y, z, rx, ry, rz)` and, from `paper.js`: `sculpt([stroke(...), lump(...)], { cell, melt })` for one soft form (cell about .035 to .045 for a metre), `lathe([[r, y], ...], colours)` for one turned form, `plate(points, thickness)` for a cut-out, `dot(x, y, w, h)` paints a flat oval on the form sculpted **last** (call it before the next `sculpt`), `eyes(x, y, size, tall)`, `spring`, `dip`. Three to six pieces, two or three colours. See them with `node test/items-props.cjs`.

## Status effects mix by themselves

Poison and fire: burst. Frozen and lightning: shatter into shards. Frozen and fire: steam. Burning puddle on goo: swamp gas. Bosses cannot be frozen or pushed.

## Combos

```js
combos: { friday: { name: 'Friday the thirteenth', desc: 'It happens every seventh shot now', need: ['thirteen', 'luckynum|triple'], col: COL.red, mods: { crit: .06 } } }
```

`need`: hold one of each entry, `|` means either. Items of other packs and old charms are fine; an unknown id is an error at start. A combo may have `mods`, `stats` and `on` like an item, or the item itself asks `I.combo('friday')`. The pop-up, the glow on the sign, the card table hint, the pause list and the book come for free. It must do something you can see, not only +10%.

## Forms: own 3 of a family and you turn into something

```js
forms: { f_shark: { name, desc, of: ['shark', 'drain', ...], n: 3, col, mods, stats, on, wear: { tint: '#7fa9b3', bits: [{ at: ['top', 'handR'], prop: 'w_fin', s: .08, p: [0, 0, 0], r: [0, 0, 0] }] } } }
```

A form is a combo that takes any `n` (3 when left out) of `of`, so it shows in the book, the pause list and on the pick screen by itself. `wear.tint` colours the gloves, `wear.bits` puts small props on the weapon or the hands: the first spot in `at` that this weapon has is used (`barrel top side butt eject handL handR ringL ringR`). See `wear.js` and `packs/f-turns.js`.

## More hooks and tools

`flop {near}` luck let you down (no pair, seven out, no poker hand, a rack without a call), `near` when it was close. `dodge {from}` you dashed through an attack. `guard {dm}` returns a factor for damage you are about to take, 0 lets it pass. `won {w}` the round is over. `I.stun(e, seconds)` makes people stagger, never bosses, with a pause in between.

A pack may also bring `shapes: { pie: P => [parts] }` (about one unit across, for `shape:` in `I.shoot` and `I.toss`).

`src/items/bag.js` has small helpers: `beat(s, q, n)` is true every n hits' or shots' worth, so fast and slow weapons get the same share; `heft(I, cfg)` is the worth of one shot; `floor`, `me`, `fwd`, `out`, `steal`, `theirs`. Pictures: `node test/items-props2.cjs`, and `forms` or `act` in `items-look.cjs`.

## Limits (phones)

`LIM` in `engine.js`: 12 things circling you, 40 flying things, 9 new ones a step, 9 follow-up effects a step, 20 puddles, 4 explosions drawn at once, 48 waiting calls. Things made by items count as `depth` 1 and more and stop by themselves at 3. Do not add meshes, lights or materials per hit. No loops over all enemies in every hit. A set of 20 items must stay under about 3 ms a step on the test machine.

`I.dmg(n)` already holds `thing` from `src/balance.js`: items are few (about 13 in a run), so each one hits hard.

Old charms (`src/charms.js`, `src/charm-kit.js`) are items too. Leave their ids alone.

## Tests

```
node build.mjs --dev
node test/items.cjs lucky hotsauce,gum     one hero, some items. Add a line to T for each new id: [options, (withIt, without) => true]
node test/items.cjs lucky hotsauce sword    the same with one weapon
node test/items.cjs all                    everything, combos, book
node test/items-fuzz.cjs 24 14 '' 5        random hands of 12 to 20 (sets, seconds, hero, seed). Watch ms and dps
node test/items-look.cjs 1100 1400 badges  all badges. Also: combo stack pals pause book title, at 390 844 and 1280 720, then hero
HERO=sharp KIT=1 ITEMS=10 FAST=1 node test/bot.cjs 1 390 844 1 x 13 1    a whole round 13 with ten random items.
```

Look at the pictures: badge readable at 48 pixels, sign not cut, screen not full of smoke.
