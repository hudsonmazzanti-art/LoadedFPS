# How everything in Loaded looks
The user, on hands made of stuck together spheres: "hideous... a bunch of circles. Try for a stylized approach. I don't need AAA graphics. I want a consistent and cohesive feel."

**One sentence: a cut paper cartoon from the 1930s, inked by one hand.** Every model must look drawn by the same person as the cards and signs.

1. **One clean form, never stuck together balls.** Anything soft (hands, heads, bodies, noses, tails, cheeks) is ONE surface from `src/sculpt.js` (`stroke` + `lump` melted by `sculpt`), or one lathe, or one plate. Spheres that touch are only allowed when the thing really is balls (bingo balls, pearls).
2. **Silhouette first.** It must read as a flat black shape at 60 px. Two or three big shapes, one exaggerated feature, then stop. Thick to thin: limbs slim at the joint, plump at the end. No symmetrical blobs, no medium sized filler parts.
3. **Two tones and a hard edge.** Light, shade (warmer and darker, never grey), and on shiny things one small hard highlight. No soft gradients, no plastic sheen. Weapons and hands get this in `loungeMaterial`. Enemies and bosses do the same in their material: same light direction (from upper left, view space -.42 .72 .55), same shade colour (paint x .60 .42 .40, white gloves x .80 .62 .52).
4. **Ink where shapes meet.** The film pass inks outlines. Folds inside a form (between fingers, mouth corners, eyelids, trouser creases) need a drawn line: neighbouring stroke ids in `sculpt` give it, or `hose`/`press` marks that are thick in the middle and pointed at the ends.
5. **Few colours.** Cream, lacquer red, mustard, teal, wine, walnut, ink, plus one accent per character. Flat areas. Pattern only where it says what the thing is (dots on dice, stripes on a chip), never as texture noise. Gold is a flat warm mustard with one hard streak.
6. **Hands:** white gloves, three fingers and a thumb, slim knuckles, plump tips, fingers lie against each other with an ink line, one rolled cuff, one plain sleeve with one band. Use `glove()` from `src/weapons/hands.js` or the same recipe at enemy scale.
7. **Faces:** pie cut eyes, one brow shape, one mouth. Expressions come from big simple changes.
8. **Less.** If a detail cannot be seen on a phone in half a second, remove it.

Check every model: a close-up, a phone-size view, and next to a card and a hand. If one of them looks as if it came from another game, fix that one.
