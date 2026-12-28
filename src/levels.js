// The walk through a level: which door is next, when the round starts, and where guests come in. Rooms without zones never use any of this.
import * as THREE from 'three';
const v = new THREE.Vector3(), WAIT = 7; // seconds before the crowd stops waiting for you

export class Walk {
  constructor(g) { this.g = g; this.goal = 0; this.wait = false; this.here = 0; this.hud = { on: false, x: 0, y: 0, a: 0 }; }
  get on() { return !!this.g.world?.zones; }
  zone(p) { return this.g.world.zoneAt(p.x, p.z); }
  /** a room was loaded: every door shut, you in the first zone */
  load() { this.goal = 0; this.wait = this.lead = false; this.here = 0; this.hud.on = false; this.line = null; if (this.on) { this.g.world.shutGates(); this.g.world.spawnPoints = this.g.world.zones[0].spawnPoints; } }
  /** round w begins. fresh: the room was loaded for it, so a late start is put straight into its zone */
  begin(w, fresh) {
    const g = this.g, W = g.world; if (!this.on) return; const n = Math.min(3, (w - 1) % 5); this.goal = n; W.spawnPoints = W.zones[n].spawnPoints; this.t = 0; this.wait = n > 0;
    if (fresh && n) { for (let i = 0; i < n; i++) this.open(i, true); const s = W.zones[n].start; g.player.pos.set(s.x, 0, s.z); g.player.yaw = s.yaw || 0; this.wait = false; return; }
    for (let i = 0; i < n - 1; i++) this.open(i, true); if (n) { this.lead = true; this.line = 'Next: ' + W.zones[n].name; if (!W.gates[n - 1].open) g.after(.35, () => { if (g.world === W && this.goal === n) this.open(n - 1); }); }
  }
  open(i, now) {
    const g = this.g, G = g.world.gates[i]; if (!G || G.open) return; g.world.openGate(i, now); g.space.opened(G.box); if (now) return;
    v.set(G.x, 1.6, G.z); g.sfx('reel_stop', v, 1, .5); g.sfx('enemy_slam', v, .7, 1.25); g.sfx('chip_burst', v, .8); g.fx.confetti(v.setY(G.h), 40); g.fx.smoke(v.set(G.x, .4, G.z), 1.6); g.shakeAt(G, .5);
  }
  /** hold the round until you are in its zone, or the wait is over */
  hold(dt) { if (!this.wait) return false; this.t += dt; if (this.here === this.goal || this.t > WAIT) this.wait = false; return this.wait; }
  update() {
    const g = this.g, h = this.hud; h.on = false; if (!this.on) return; const p = g.player.pos, W = g.world, z = this.here = this.zone(p);
    if (this.lead && z >= this.goal) { this.lead = false; this.line = null; } const G = this.lead && g.state !== 'between' && !g.player.dead ? W.gates[z] : null;
    W.showWay(G ? z : -1, W.zones[z].start); if (!G || !G.open) return;
    // the doorway glows by itself. The arrow is only for when you cannot see it
    const cam = g.camera; v.set(G.x, 1.8, G.z).applyMatrix4(cam.matrixWorldInverse); const back = v.z > -.1, x = v.x, y = v.y, d = Math.hypot(G.x - p.x, G.z - p.z); v.applyMatrix4(cam.projectionMatrix);
    const seen = !back && Math.abs(v.x) < .92 && Math.abs(v.y) < .8 && (d < 3 || g.space.los(cam.position.x, cam.position.y, cam.position.z, G.x, 2.2, G.z)); if (seen) return;
    h.on = true; if (!back && Math.abs(v.x) < .7 && Math.abs(v.y) < .5) { h.x = v.x; h.y = v.y + .16; h.a = Math.PI / 2; } else { const a = Math.atan2(back ? 0 : -y, x || .001); h.x = Math.cos(a) * .74; h.y = -Math.sin(a) * .3; h.a = a; }
  }
  // ---- for the crowd: is this spot somewhere it makes sense to appear
  fair(x, z) { return !this.on || this.g.world.zoneAt(x, z) === this.zone(this.g.player.pos); }
  goals(e) { const W = this.g.world; return this.on ? W.zones[W.zoneAt(e.pos.x, e.pos.z)].spawnPoints : W.spawnPoints; }
  /** 0 when a guest may walk in here, less when you would see it happen close by */
  score(s, d) { return this.on && d < 16 && this.g.space.los(this.g.player.pos.x, this.g.player.pos.y + 1.6, this.g.player.pos.z, s.x, 1.4, s.z) ? -14 : 0; }
}
