import { Hero } from './base.js';
class H extends Hero {}
// STUB: plays like Lucky until this hero is built
export default { id: 'roller', name: 'Big Bones', game: 'Craps', tagline: 'Set the point, hit the point', desc: 'Throws giant dice. Make your point and everything blows up. Do not roll a seven.', color: '#f3b63a', price: 8000, start: 'snake', weapons: {}, models: {}, art: {}, charms: {}, perks: {}, make: (g, def) => new H(g, def) };
