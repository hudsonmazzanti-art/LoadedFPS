# LOADED: build contract

A mobile + desktop browser FPS. **Every reload spins three slot reels mounted on your gun, and what lands decides what your bullets do.**
You can tap reload again to skill-stop each reel. Kills drop chips into a pot; after each wave you pick a playing-card perk
(five-card hand = poker hand = damage multiplier), then choose to cash out or let it ride. A roulette wheel picks each wave's twist.
Play money only: nothing is ever bought with real money, and printed odds are the true odds.

**Update: the art direction is now a 1930s rubber-hose cartoon** (inked outlines, pie-cut eyes, white gloves, big band score; fonts Spicy Rice and Grandstander). Where the 1970s notes below disagree, this line wins.

**Art direction: 1970s Vegas lounge.** Tomato red, tangerine, mustard, cream, chocolate, with turquoise as support and hot pink as
sharp accent (see PAL in src/config.js). Sunburst mirrors, wood panelling, globe lamps, marquee bulbs, shag, terrazzo, loud geometric carpet.
Chunky, rounded, toy-like low-poly with confident silhouettes. Think a Saul Bass poster turned into a stop-motion set.
NOT neon-purple cyberpunk, NOT navy and gold, NOT realistic. No emoji as art. No external assets: all geometry, textures and sound are made in code.

## Tech
- ES modules in `src/`, `import * as THREE from 'three'` (0.188, in node_modules). esbuild bundles to a single HTML. No other deps. No network.
- Units are metres, Y up. Player eye height 1.65. **WebGLRenderer, no shadow maps, no post-processing.** Target 60fps on a mid phone.
- Materials: MeshLambertMaterial or MeshBasicMaterial (vertexColors + CanvasTexture encouraged). MeshStandard/Physical only if truly needed. Paint gradients/AO into vertex colours or textures.
- Colours in output are sRGB (default three colour management). CanvasTextures need `colorSpace = THREE.SRGBColorSpace`.
- No per-frame allocations in update/animate paths. Share geometry/materials/textures at module scope. Everything pooled or reusable.
- Read ids and sizes from `src/config.js` and `src/cards.js`. DO NOT edit those, nor any file you do not own. If something there is a blocker, say so in your final report.
- Test your own module on a test page of your own at `test/<module>.html|mjs`, bundled by esbuild, with Playwright screenshots into `shots/<module>-*.png`. LOOK at the screenshots
  with the Read tool and iterate until it looks like a polished commercial game. Playwright: `require('playwright')` works from anywhere (CommonJS); launch chromium with
  args ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'].  The machine has only 4 cores shared by several agents: close browsers when done, no long soak tests.
- Your exports must match exactly what is below. Extra exports are OK.

## src/audio.js  (audio agent)
Pure WebAudio synthesis. No samples files.
```
createAudio() -> {
  unlock(),                       // call from a user gesture; idempotent; safe if AudioContext missing
  play(name, {vol=1, pitch=1, pan=0, delay=0}={}),   // unknown name = no-op; never throws; voice-limited per name
  setMusic(state),                // 'off'|'menu'|'shop'|'fight'|'boss'|'results'. Crossfades on the beat, loops forever
  setIntensity(x),                // 0..1 adds/removes music layers live (heat combo)
  setLowHealth(x),                // 0..1 muffles music, adds heartbeat
  setLoaded(bool),                // 'LOADED' frenzy mode: music goes huge (key lift/filter open/extra layers)
  setVolumes({master, sfx, music}), suspend(), resume() }
```
SFX names: shot_snake, shot_penny, shot_double, shot_black, shot_roller, shot_craps, dry, reel_spin (short whirr tick loop ~0.12s, called repeatedly), reel_stop (chunky clunk; pitch rises per reel through the pitch arg),
reel_perfect, mag_ready, pair, jackpot, mega (777), hit, crit, headshot, kill, kill_combo (pitch arg climbs), chip (pickup; pitch arg climbs), chip_burst, hurt, death, dash, jump, land, step, pad,
drink, burn, shock, explode, ricochet, dice_roll, wheel_tick, wheel_win, card_deal, card_flip, card_pick, hand_up (poker hand improved), ui_tap, ui_back, buy, deny, dip_open, dip_reveal, dip_legend,
wave_start, wave_clear, cashout, lose, boss_intro, boss_roar, enemy_card, enemy_laser, enemy_charge_laser, enemy_slam, enemy_jump, enemy_tp, enemy_laugh, enemy_spawn, bandit_giggle, bandit_escape, warning.
Music: original funky 70s lounge/exotica/blaxploitation-chase: wah clavinet, upright/slap bass, hats, congas, brass stabs, vibraphone, Rhodes. menu = slinky ~96bpm; fight = driving ~124bpm; boss = ~140bpm heavier.

## src/world.js  (world agent)
```
createWorld(mapId, {quality:'high'|'low'}) -> {
  group, background: THREE.Color, fog: THREE.Fog,
  colliders: [{minX,minY,minZ,maxX,maxY,maxZ}],      // axis-aligned boxes only. Floor is y=0 and implicit. Outer walls included (tall, >= 8m)
  bounds: {minX,maxX,minZ,maxZ},                       // walkable outer limits
  playerSpawn: {x,z,yaw},                              // yaw 0 looks toward -Z
  spawnPoints: [{x,z}],                                // 8-14, spread out, clear of colliders by >= 1.2m
  pads: [{x,z,r,power}],                               // 2-4 trampolines (bar-stool cushions etc) power ~11 m/s up
  machines: [{x,z,yaw,object, setReels([a,b,c] symbol ids | null), setSpinning(bool), setLit(bool)}],  // 2 interactive slot machines, with colliders, front reachable
  setMood(mood),                                       // 'calm'|'fight'|'boss'|'jackpot'|'blackout'
  pulse(strength),                                     // flash marquee lights/bulbs for a big moment, decays by itself
  update(dt, t), dispose() }
```
Three maps: `lounge` (sunken casino lounge: roulette and card tables, curved bar, stage with curtains, giant sunburst, chandelier), `vault` (count room: walnut and brass vault, giant round vault door,
chip-stack pillars, cash pallets, conveyor), `rooftop` (night-sky-at-dusk rooftop pool: orange-to-wine sunset gradient sky, giant glowing hotel sign reading LOADED, palms, cabanas, pool as a shallow visual, city silhouette).
~36x36m playable; cover a mix of low (<=1.1m, jumpable) and tall; no dead ends; lanes >= 2.4m; stairs are boxes with rises <= .35; raised areas <= 1.8m and reachable. Colliders that enemies must route around are fine.
Under ~90 draw calls and ~120k triangles per map: MERGE static geometry (BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js'). InstancedMesh for repeats. Max 1 hemisphere + 1 directional + 2 point lights in total.

## src/enemies-art.js  (enemy agent)
```
createEnemyModel(type) -> {      // type in ENEMIES
  root: THREE.Group,             // origin at feet centre (for 'eye': origin at bottom of body), FACES +Z
  muzzle: THREE.Object3D,        // where projectiles leave
  head: THREE.Object3D,          // node to scale for "big heads" (pivot at neck)
  animate(dt, s),                // s = {t, speed (m/s now), mode:'idle'|'move'|'windup'|'attack'|'dead', p (0..1 progress in windup/attack/dead), hp (0..1), hurt (0..1 flash decays), spawn (0..1, 1 = fully in), burn(0..1), shock(0..1), air (bool), data (any type-specific)}
  reset() }                      // back to fresh so the model can be pooled
```
Each enemy <= 5 draw calls, <= 3.5k tris (bosses <= 14 calls, 12k tris). Match radius/height/head from ENEMIES. Must read instantly at 25m by silhouette and colour. White-hot flash on hurt.
Characters: stacker = waddling stack of poker chips with stubby legs, angry eyes, chomping gap in the stack; the stack visibly gets shorter as hp falls (head stays on top; keep head near config height, squash modestly). dealer = floating/gliding tuxedo mannequin with green visor, no
face, too many fingers, fan of cards; windup raises the card. dicer = tumbling die cube with grumpy pip face, s.data.roll = tumbling angle around local X, windup shakes and glows. eye = brass CCTV dome drone with one large iris that dilates, s.data.charge laser. bouncer = enormous
wide-shouldered suit with tiny head, earpiece, velvet-rope stanchion as club; windup lifts it, attack slams. joker = lanky playing-card harlequin with bells and huge grin; bandit = little sprinting golden slot machine with legs and swag bag. pitboss = 4.2m cigar-chewing mobster, roulette wheel as a spinning halo/hat behind
the head, rings on fists; s.data.attack in 'slam'|'spin'|'cards'|null. onearm = 5m walking slot machine mech, three big reels in its chest (`setReels(symbolIds|null)` extra method, spinning when s.data.spin), lever arm it slams, coin-tray mouth, light-bulb crown; head = the marquee bulb box on top.

## src/weapons-art.js  (weapon agent)
```
createWeaponModel(weaponId, skinId) -> {
  root: THREE.Group,       // first-person viewmodel. Origin at the grip, barrel points -Z, ~0.45-0.75m long. Includes one or two chunky gloved hands with a cuff
  muzzle: THREE.Object3D,
  setReel(i, pos),         // rotate physical reel i (0..2) so STRIP cell `pos` (float) faces the player's eye. THE signature feature: three chunky drums set in a housing on the back/top of the gun, large and legible at phone size
  setReelGlow(i, colorHex|null),
  animate(dt, s),          // s = {t, recoil 0..1 (1 just fired, decays), reload 0..1 or -1, bobX, bobY, ammo 0..1, loaded bool}. Moving parts: cylinder, slide, hammer, lever
  dispose() }
createPickup(kind) -> THREE.Object3D        // 'drink' (cocktail with umbrella, heals), 'die' (big glowing power-up die), 'gun_<weaponId>' (side-on display model, no hands)
createProjectile(kind) -> THREE.Object3D    // 'card','chip','laser','die','ball','coin'; small, few calls, poolable; faces +Z travel
getChipInstanced(capacity) -> THREE.InstancedMesh  // poker chip ~.28m wide lying flat in XZ, per-instance color supported, edge stripes
SYMBOL_ATLAS: drawSymbol(ctx, id, cx, cy, size)    // canvas-2D drawing of each reel symbol, crisp and bold. The UI and world agents draw their own copies until integration; put this one in src/symbols.js (you own it) and import it
```
Module-level preview: root is viewed by a 70deg vertical FOV camera (portrait: hands sit lower centre-right) with the root at about (0.2,-0.21,-0.42). Lit by a hemisphere + directional light in the scene.

## src/fx.js  (fx agent)
```
createFX(scene, camera, {quality}) -> {
  tracer(from, to, colorHex, width=1), muzzle(pos, dir, colorHex, size=1), impact(pos, normal, colorHex), explosion(pos, radius, colorHex), chipBurst(pos, count),
  enemyPop(pos, height, palette[]) ,   // satisfying death: chunks, chips, confetti
  coinFountain(pos, seconds), shockArc(from, to), fire(pos, scale) , ring(pos, radius, colorHex, seconds), telegraph(x,z,radius,seconds) , beam(from,to,colorHex,seconds,width), dashLines(), smoke(pos,scale), sparkle(pos,colorHex),
  damageNumber(pos, amount, kind),     // 'normal'|'crit'|'burn'|'shock'|'chips'. GPU sprites from a digit atlas, pooled, chunky 70s numerals, crits big & pink with pop scale
  text3d(pos, string, colorHex), confetti(pos,count), blobShadow manager: setShadows(arrayOfXYZRadius Float32Array, count),
  update(dt, camera), clear() }
```
All instanced/pooled; <= 12 draw calls in total with everything active; no allocation per call beyond pool writes; caps degrade gracefully. Stylised: hard-edged graphic shapes (starbursts, rings, halftone puffs, Saul Bass cut-paper) rather than soft photoreal blobs. Must not whiteout the screen on phones.

## src/ui.js + src/ui.css  (ui agent)
DOM/CSS/Canvas UI. Fonts via CSS families 'Shrikhand' (display) and 'Familjen Grotesk' (text) and 'Bowlby One' (numerals); a build step inlines them, just use the names with fallbacks.
`createUI(rootEl, {play(name,opts)})` returns:
```
{ touch: {root, move, look, stick, knob, fire, reload, jump, dash, swap, use, pause},   // DOM elements. I bind the events; you design them. move = left zone, look = right zone. Show/hide with ui.setTouch(bool)
  setTouch(bool), setDevice('touch'|'mouse'),
  title(data) , hideAll(), 
  // title data: {bank, best:{wave,pot}, weapon:{id,name}, settings, first(bool), canContinue:false}; calls data.on.play(), data.on.shop(), data.on.settings(), data.on.how()
  shop(data),      // {bank, save:{weapons:{id:true}, weapon, skins:{id:true}, skin, comps:{id:level}}, on:{buyWeapon(id)->newData|null, equipWeapon(id), buyComp(id)->newData|null, dip()->{result:skinId,dupe:bool,refund,data}|null, equipSkin(id), back(), preview(weaponId,skinId)}}
                   // three tabs: Guns, Comps, Skins. The 'Lucky dip' capsule machine opens a skin with a proper reveal; print RARITY odds next to it. A 3D preview canvas slot: element with id "gun-preview" which I fill
  settings(data),  // {values:{sens, aimAssist, autoFire, sfx, music, shake, fov, quality, reduceFlash, invertY, leftHanded}, on:{change(key,val), back(), reset()}}
  how(data),       // {on:{back()}} short illustrated how-to, three or four panels
  pause(data),     // {pot, wave, hand:[cards], on:{resume(), settings(), quit()}}
  showHud(), hideHud(),
  hud(s),          // called EVERY FRAME: diff before touching the DOM. s = {hp,maxHp,pot,ride,heat (1..10 int),heatFrac,wave,left (enemies),weapon:{id,name},ammo,mag,reels:[{pos,stopped,symbol}],reloading,
                   //   effects:{burn,shock,ricochet,blast,crit: level 0-3+},hand:{name,mult},cards:[card],loaded (0..1),boss:{name,frac}|null,spread (px),dash (float charges),dashMax,prompt:string|null,mod:{name,color}|null,second:{id,name}|null, low (0..1)}
  hit(kind),       // 'hit'|'crit'|'head'|'kill' hit marker
  hurtFrom(angleRad, strength),   // red arc around the crosshair, 0 = front, clockwise
  toast(text, tone), announce(title, sub, tone), // tone: 'good'|'bad'|'gold'|'info'
  jackpot({tier:'pair'|'jackpot'|'mega', symbol, title, sub}),   // tier jackpot/mega are screen-filling celebrations that never block aiming for long (<=1.4s, pointer-events none, centre 25% stays clear)
  wheel({mods, index, wave}) -> Promise,   // roulette wheel spins ~2.4s and lands ball on pocket index, holds .7s, resolves. pointer-events none, overlays gameplay, centre-top
  machine({reels:[3 symbol ids], title, tone}),  // in-arena slot machine result strip, non-blocking, ~1.6s
  between({wave, pot, ride, nextRide, payout, choices:[3 cards], hand:[cards], nextBoss:bool, rerollCost, canReroll, on:{reroll()->newChoices|null}}) -> Promise<{pick:index|null, discard:index|null, action:'ride'|'cash'}>
                   // step 1 deal three cards (flip animation), selecting one shows the poker hand it would make via evalHand and multiplier change; if hand is full (5) player chooses which to drop. step 2: two huge choices: Let it ride / Cash out, showing the payout honestly
  results({won, wave, pot, ride, kept, payout, kills, headshots, jackpots, bestHeat, time, bank, newBest, hand:[cards]}) -> Promise<'again'|'menu'>  // count-up tally
  countdown(n) , fade(bool)->Promise }
```
MUST work in portrait 360x640 up, landscape 667x375, tablet, desktop 1920x1080, inside an iframe. Safe-area insets. Touch targets >= 48px. `touch-action:none`, no text selection. Respect prefers-reduced-motion. Keyboard: Enter/1/2/3/Space on the between screen, Esc = back.
Default touch layout: thumb areas bottom-left (stick) and bottom-right (big fire, with reload, jump, dash arced around it). HUD: hp bottom-left above thumb zone or top-left on phones; pot + ride multiplier top centre; reels widget bottom centre with symbol art and ammo; heat meter; crosshair centre.
Sentence case for text; no tracked all-caps labels; nothing below 13px (12px absolute floor for tiny HUD tags).
## Core (lead owns): src/main.js, game.js, player.js, input.js, ai.js, save.js, index.html, build.mjs
