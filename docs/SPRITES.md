# Sprite sheets

Painted sheets (transparent PNG) are cut into atlases by `tools/slice_sheet.py` and drawn by `www/js/render/atlas.js`.

1. Put the sheet in `tools/sheets/src/` and copy `tools/sheets/hero.json` as a template.
2. Describe each row (`bands`: y range, x `cuts` between frames, `frames` names) or give `boxes` / `auto` blobs.
3. `erase` removes things the game draws itself (weapons, props) from named frames; `hands` / `tips` give attach points
   (sheet coordinates); the slicer also finds `head` (hair box) automatically.
4. `python3 tools/slice_sheet.py tools/sheets/<name>.json` writes `www/img/sprites/<name>.png/.json`. Commit both.
5. `loadAtlas(name)` in `main.js` loads it; `drawFrame(c, atlas, frame)` draws with the feet anchor at (0,0).

The hero: `render/herosprite.js` maps pose -> frame (`pickFrame`), draws the equipped weapon at the frame's `hand`,
palette-swaps armour (`tinted`), and overlays helmet/cape/shield. Add new animations by adding frames and a `pickFrame` branch.
If the atlas is missing the old vector hero is drawn. `hero_parts` (body parts) is loaded for future layered equipment.

## Pixel-art run test (hero_run_px)
`tools/key_purple.py` keys a purple-background sheet to transparency (watermark marks on the character are left alone), then `tools/sheets/hero_run_px.json` slices row 1 of the Ludo sheet (6 frames, `heads` gives explicit head boxes). `herosprite.js` plays it while running when the atlas is present; the colour-test armour recolouring is skipped for it. Delete `hero_run_px` from `main.js` to go back to the painted run.
