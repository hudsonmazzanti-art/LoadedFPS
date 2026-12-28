# Bits: hanging things on weapons and hands

`createWeaponModel(id, skin)` returns `bits`, a map of empty `THREE.Object3D`s that ride on the moving parts. Add a mesh and it follows recoil, fidgets, swings and hands.

```js
const vm = game.vm, at = vm.bits.barrel;
if (at) { at.add(charm); charm.scale.setScalar(.02); }   // units: 1 = about a metre, a gun is .6 long
```

| name | where | which |
| --- | --- | --- |
| `barrel` | side of the barrel, good for a hanging charm | all but dice |
| `top` | on or beside the passenger (bull, pig, king). Tall things block the crosshair: stay under .03 | all but dice and dauber |
| `side` | left cheek at the name plate, or the guard of the sword: stickers | guns, sword, cages |
| `butt` | under the grip, or on the pommel: straps, tassels | all but dice and dauber |
| `eject` | where casings leave | guns, sword |
| `handL` `handR` | back of each glove or its cuff | wherever that hand is shown |
| `ringL` `ringR` | a knuckle | wherever that hand is shown |

- Always test for `undefined`. Models built with `hands: false` (shop, pickups) have no hand spots.
- A model is cached per weapon and skin and kept between runs. Remove what you add in your own reset.
- Axes are the gun's: -Z forward, +Y up, +X right. On the sword and dauber the blade runs along -Z.
- One mesh is one draw call. Three bits at once is plenty. Use `loungeMaterial(vm.skinId, { fog: false })` from `kit.js` on a `Kit(...).flat()` mesh so it shades like the gun.
- For a swinging charm read `vm.st.lx` and `vm.st.ly`, the sideways and vertical lag of the weapon, or use `spr()` from `critters.js`.
- `vm.st` also has `fired` (true for one frame), `joy` (jackpot, 1 to 0), `win`, `lowK` (nearly empty), `run`, `fi`/`fk` (fidget number and progress).
- `vm.bones` holds every moving part by name if a spot is not enough. `vm.fidget(0..2)` and `vm.cheer()` start a flourish.
- Add a spot in a builder with `K.spot(name, part, x, y, z)` in the same coordinates as the geometry around it.
