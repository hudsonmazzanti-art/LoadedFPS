import { Hero } from './base.js';
class H extends Hero {}
// STUB: plays like Lucky until this hero is built
export default { id: 'bingo', name: 'Auntie Bingo', game: 'Bingo', tagline: 'Eyes down', desc: 'Fires numbered balls from a bingo cage. Fill a line on your card and call it in.', color: '#ff7fa5', price: 15000, start: 'snake', weapons: {}, models: {}, art: {}, charms: {}, perks: {}, make: (g, def) => new H(g, def) };
