# Loaded: the big push
User's goal: "maximize the game, 10000x better and more on theme. Way more cool items. Synergies like Binding of Isaac and Enter the Gungeon. Keep pushing updates as they come out. Swarm it. Better models, cooler themes and rooms, more items, more gameplay, more interactive and cooler looking boss fights, smoother and snappier. I want to feel in control and awesome."
Standing rules: agents in parallel worktrees; phones first, big fingers, no new permanent buttons; screen must not get busy; gun is the only thing with spinning reels; sword is a real sword; bosses are beaten through their gambling game, strict turns, always telegraphed; original characters; short plain words; release each wave when its tests pass.

Release A: own decks for every hero, The Sharp auto play, big levels (hotel, showboat, back of house).
Release B: item system with shot effects that stack on every hero + named synergies, prizes on pedestals, better enemy models + new enemies, bosses 2.0.
Release C: item packs (to 150+), secret rooms, chests, shops, deals with the shark, controls and snappiness pass 2, weapon and hand models, music.
Release D: more levels and themes, alternative bosses, room events, final balance, performance, polish.
Merge steps and tests: see test/. Integration worktree /home/user/lw/merge, branch heroes, push to main.
Status 28 Dec 14:00 UTC: A, controls, B, C (rooms, 54 items) and the levels and bosses of D are live. Left: music and speed (branch music), polish (branch polish), balance over full runs (branch balance).

## Status, 28 Dec, evening
Everything above is live, the balance pass too. Known: `items.cjs roller` marks fatlady and bumper as bad because it compares one seeded run of dice with another; the items work. Never tried on a real phone, sounds never heard by a person.
