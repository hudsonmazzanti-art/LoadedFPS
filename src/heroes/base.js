// A hero is a different casino game in your hands. The definition says what they own, this class is their half of the run.
// Every hook is optional. Return true from beginReload/tap/volley to say "handled, skip the slot-machine version".
import { CARD_TEXT } from '../cards.js';
export class Hero {
  constructor(g, def) { this.g = g; this.def = def; CARD_TEXT.by = def.cardText || {}; } // def.cardText: { C11: [name, desc] } rewords suit cards that talk about reels
  perk(id) { return this.g.save.heroes[this.def.id]?.perks?.[id] || 0; }  // level of a permanent upgrade bought for this hero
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
  modDamage(e, dm, kind) { return dm; }
  onKill(e, kind) {}
  onHurt(dm) {}
  onDash() {}
  update(dt, raw) {}         // every frame of a run, after the player moved
  clear() {}                 // map change, wave over or run over: remove anything you put in the scene
  hud(h) {}                  // h.hero = plain data, handed to def.hud.update(el, data) each frame. Bring your own projectiles: move them in update()
}
