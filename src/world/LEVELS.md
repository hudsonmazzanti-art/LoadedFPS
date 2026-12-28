# Levels: bigger rooms you walk through

A level is a world file like lounge.js, but larger and split into FOUR zones, one per round of an act (rounds 1-4, then the boss room).
Round 1 is fought in zone 0. When round n is cleared, gate n-1 opens and the fight moves into zone n. Earlier zones stay open.

A level's builder returns everything lounge.js returns, plus:
- `bounds: { minX, maxX, minZ, maxZ }`. Whole level about 56 x 40 up to 70 x 44 (the old rooms are 36 x 36). Leave it out for 36 x 36.
- `zones: [{ name, spawnPoints: [[x, z] x 6 or more], start: { x, z, yaw } }] x 4`. A zone is 18 to 30 m on each side: these fights have up to 16 enemies and need room to circle. `start` is just inside its gate.
- `gates: [{ x, z, w, h, axis: 'x' | 'z' }] x 3`. gate i joins zone i to i+1. The engine draws the door and its collider; you leave a framed opening. w 4 to 6, h about 3.4. `axis` is the direction the opening spans.
- `spawnPoints` = zone 0's list, `playerSpawn` = zone 0's start. `machines`: 1 or 2 per zone at most, 4 in total.
- Walls between zones are full height, with colliders, so you cannot see or shoot through except at the gate.
- Every zone has its own look, its own landmark, low cover, at least one raised spot reachable by steps or a jump pad, no dead ends and no spots where a player or enemy gets stuck. Floors are at y 0; raised parts are colliders with steps of at most .45.
- Phones: from any point no more draw calls or triangles than about 1.3 x the worst of lounge/vault/rooftop. Merge like the old rooms do.

## Rooms that live (kit.js, live.js)

- `K.react(kind, x, y, z, r, fn, { col, vol, back, bits, pay, on })`: what `fn` draws can be shot off, darkened or lit up. Kinds are in live.js: glass, globe, lamp, slot, bell, piano, drum, balloon, duck, bubble, crate, sign. `back` = seconds until whole again, `pay` = chips, once. Things that hide must not have a collider of their own. Globes, pendants and slot machines from props.js do this already.
- `K.batch(name, { rig: true, origin })`: an untextured part you move from `anim` through `m[name]` (position, rotation, scale, visible). All of them share one draw call per zone. Keep it under about 48 parts a zone. `zone: 'all'` is never hidden: use it for what is seen outside.
- `K.target(kind, name, x, y, z, r, fn, o)`: a rig part that can be shot while it moves.
- `K.mover(name, x, y, z, path(t, o, S), sweep, (k, solid) => {...})`: a moving piece with colliders. It carries whoever stands on it. `path` must be smooth; `sweep` is how far its boxes get. Guests slip round it, so leave 1.5 m on both sides.
- Returned `spins: [{ x, z, r, y0, y1, w }]`: floors that turn you. Paths go round them unless you stand on one.
- Returned `live(g, dt, t, S, live)` with `state`: the level's own twist, run every step.
- `K.water = true`: light ripples over everything.
- parts.js: shared walls, steps, portals. old.js: what moves in the lounge, vault and rooftop.
- Tests: `node test/rooms-live.cjs [maps]`, `node test/levels.cjs <level>`, `node test/world.mjs <map> check`.
