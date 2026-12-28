// The other bosses: one for each of the waves 5, 10, 15 and 20. A pack holds everything the fight needs to know about him:
// {type, moves(h), near, rest, range, back, cue, name, how, game(Turns, h), IN, OUT, base, busy, scenery(show)}. Bodies: *-art.js, rooms: *-room.js
import { lou } from './lou.js';
import { jack } from './jack.js';
import { nine } from './nine.js';
import { slim } from './slim.js';
export const ALT = { lou, jack, nine, slim };
export const altCue = Object.assign({}, ...Object.values(ALT).map(p => p.cue));
