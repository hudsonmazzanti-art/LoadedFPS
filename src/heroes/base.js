// A hero is a different casino game in your hands. The definition says what they own, this class is their half of the run.
// Every hook is optional. Return true from beginReload/tap/volley to say "handled, skip the slot-machine version".
import { useDeck } from '../cards.js';
export class Hero {
  constructor(g, def) { this.g = g; this.def = def; useDeck(def); }
  perk(id) { return this.g.save.heroes[this.def.id]?.perks?.[id] || 0; }  // level of a permanent upgrade bought for this hero
  card(id) { return this.g.stat.has.has(id); }                            // holding this card of the hero's own deck, e.g. 'S14'
  charm(id) { return this.g.kit.has(id); }                                // run-long upgrade won at the tables
  arm() {}                   // right after the starting weapon is in g.slots
  fix(reels) {}              // slot reels stopped, before they are read
  spun(syms, tier) {}        // a slot spin landed
  start() {}                 // new run, after stats are reset
  recalc(st) {}              // adjust this.g.stat (dmg, rate, maxHp, speed, chips, luck, dashMax) after cards change
  mount(gun) {}              // a weapon came into hand (g.vm is its model)
  beginReload(first) { return false; }
  tap() { return false; }    // the thing in your hand was tapped (R on a keyboard)
  volley(cfg, gun, o, d, muzzle) { return false; } // fire: eye position, aim direction, muzzle position. All world space, do not keep the vectors
  wants(cfg, o, d) { return null; } // autofire for something held close: true or false. null means look under the crosshair as always
  modDamage(e, dm, kind) { return dm; }
  onKill(e, kind) {}
  onHurt(dm) {}
  onDash() {}
  update(dt, raw) {}         // every frame of a run, after the player moved
  clear() {}                 // map change, wave over or run over: remove anything you put in the scene
  hud(h) {}                  // h.hero = plain data, handed to def.hud.update(el, data) each frame. Bring your own projectiles: move them in update()
}
