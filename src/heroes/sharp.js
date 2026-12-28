import { Hero } from './base.js';
class H extends Hero {}
// STUB: plays like Lucky until this hero is built
export default { id: 'sharp', name: 'The Sharp', game: 'Poker', tagline: 'Play the hand you are dealt', desc: 'Throws a hand of cards, then plays it as a poker hand.', color: '#0fa3a0', price: 3000, start: 'snake', weapons: {}, models: {}, art: {}, charms: {}, perks: {}, make: (g, def) => new H(g, def) };
