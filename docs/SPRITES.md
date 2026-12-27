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

## Pixel-art props (render/pixart.js)
Small SpriteCook PNGs in `www/img/pix/` (sources copied to `tools/sheets/src/pix/`): spiders (bosses keep the vector spider), tree (recoloured per tree type, swaying), copper rock (ore recoloured per rock type, grey when empty), fishing spot, pickaxe icon. They are drawn nearest-neighbour, bottom-centre anchored; missing files fall back to the vector art.

## Frames from the animation editor
`python3 tools/import_export.py <body export> <name> [<gear export> <name>]` copies an export from
aethergrind_animation_editor into `www/img/sprites/`. A helmet with its own frames is listed in `CUSTOM_HELMS`
(`render/herosprite.js`): while it is worn, the headless body (`hero_nohead`) is drawn under it.
So far: Brood melee helm, idle only.
