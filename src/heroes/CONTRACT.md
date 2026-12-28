# Heroes: how the parts fit

`src/heroes/<id>.js` default export:
`{ id, name, game, tagline, desc, color, price, start, weapons, models, art, charms, perks, unlocks, hud, make }`

- `weapons` same shape as WEAPONS in config.js. Ids must be unique across the game. `start` is the free one.
- `models[id]` same shape as GUNS in weapons/guns.js: `{ muzzle, kick, plain: true, build(K, hands), anim(p, s, st, dt), pose(aspect, out, p) }`. `plain` means no slot reels. `pose` sets the resting place in view.
- Whatever the player taps to reload or play their hand must be a mesh named `reels` under the model root (it may be invisible; it needs a geometry bounding box). The touch button follows its screen rectangle.
- `art[id]` SVG drawing for the shop, 200x100, see ui/gunart.js.
- `charms` run-long upgrades, same shape as CHARMS, only offered to this hero. Behaviour lives in the hero class: `this.charm('id')`.
- `charmArt[id]` badge drawing, 100x100 SVG. `cardText` rewords cards that talk about reels. A weapon with `silent: true` plays no shot sound of its own.
- `perks` permanent upgrades bought with chips: `{ id: { name, desc, max, base } }`, level via `this.perk('id')`. Price: compCost style, base * 1.8^level.
- `unlocks` hero rank rewards: `[{ rank, kind: 'weapon'|'charm'|'perk'|'start', id, text }]`. Rank 1 to 12. A charm listed here is not offered until that rank. A weapon listed here cannot be bought until that rank.
- `hud` `{ html, css, update(el, data, set) }`: a small widget in `.h-hero`. Must stay clear of the crosshair, buttons, boss text and top bar on 360x640, 390x844, 844x390 and desktop.
- `make(g, def)` returns a Hero (base.js lists the hooks).

Save: `save.hero`, `save.heroes[id] = { owned, weapon, xp, perks }`, `save.weapons[id]` ownership for every weapon.
Style: rubber-hose cartoon, ink outlines, cream/red/mustard/teal/pink. Original characters only. Plain short words on screen.
Controls: everything must work with autofire plus one tap target (the thing in your hand), jump, dash, swap. No new buttons.

Added with unlocks
- `g.heroUnlock(id)`: true once this hero's rank has reached the `unlocks` entry with that id. Use it for `kind: 'start'`.
- Optional hero fields: `portrait()` returns SVG for a 148 x 164 box centred on 0,0 (heroart.js has drawings for all four). A charm may carry its own `art`; without one it shows a star.
- Hero hooks: `arm()` after the first weapon is in hand, `fix(reels)` before a spin is read, `spun(symbols, tier)` after.
- Weapon field `snd`: use another weapon's shot sound.
- House jobs for each hero read `kills`, `bosses` and `beat` from `g.tr`; nothing to do in the hero file. Ranks, stakes, jobs and prices are in `src/progress.js`.
- `node test/unlocks.mjs` checks every unlock id and prints the price of everything.
