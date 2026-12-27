# Loaded
A first-person shooter where every reload spins three slot reels on your gun. Runs in phone and desktop browsers. Play money only.

- Play: open `docs/index.html` (one self-contained file, works offline). The same file is at the top level, so GitHub Pages works from either `/ (root)` or `/docs`.
- Build: `npm install && npm run build`, then copy `dist/index.html` to `docs/` and to the top level. Dev build with debug handles: `npm run dev`.
- Test: `npm test` for rules, collision and pathing. `node test/bot.cjs 3 390 844 1 bot` plays three waves; `node test/live.cjs` checks real touch input and every menu.
- Tuning: guns, enemies, prices, odds and house rules are in `src/config.js`; perk cards and poker hands in `src/cards.js`.

The look is a 1930s rubber-hose cartoon: inked outlines, aged colour and film grain (`src/film.js`), with an optional black-ink mode in Settings.

All art, sound and music is generated in code. Libraries: three.js. Fonts: Spicy Rice, Bowlby One, Grandstander (OFL).
