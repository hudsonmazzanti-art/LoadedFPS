# Loaded
A first-person shooter where every reload spins three slot reels on your gun. Runs in phone and desktop browsers. Play money only.

- Play: open `docs/index.html` (one self-contained file, works offline). GitHub Pages serves it from the `/docs` folder.
- Build: `npm install && npm run build`, then copy `dist/index.html` to `docs/`. Dev build with debug handles: `npm run dev`.
- Test: `npm test` for rules, collision and pathing. `node test/bot.cjs 3 390 844 1 bot` plays three waves; `node test/live.cjs` checks real touch input and every menu.
- Tuning: guns, enemies, prices, odds and house rules are in `src/config.js`; perk cards and poker hands in `src/cards.js`.

All art, sound and music is generated in code. Libraries: three.js. Fonts: Shrikhand, Bowlby One, Familjen Grotesk (OFL).
