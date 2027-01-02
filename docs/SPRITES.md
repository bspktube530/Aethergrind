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

## Body variants and custom gear frames
`tools/cut_parts.py` turns the traced outlines in `tools/parts/outlines.py` into `<atlas>_parts_mask.png` for `hero`
and `hero_run`. Head, chest, legs, boots and hands can each be left out, giving 32 variants of every frame
(the lich frames are not cut: gear is not drawn on the lich).
Gear placed in the animation editor is built by `tools/place_gear.py`: the user places the Brood set, and the other
painted sets get the same position, size and rotation. `CUSTOM_GEAR` (`render/herosprite.js`) lists the items.
While one is worn, its body part is left out. Leg frames are drawn behind the body; chest (over the arms), helm and boots on top.
So far: idle only.

## Sprite batches (tools/art/batches)
Generated sheets on flat magenta or green, numbered as in the sprite list. `tools/slice_batches.py` cuts them (with
`tools/chroma.py`) into `mon_*` (monsters), `npcs`, `summons`, `weapons`, `capes` and `armor_styles` (ranged and magic sets),
drawn by `render/painted.js`. Vector art is only the fallback when an atlas is missing.
`chest_run.jpg`, `boots_run.jpg`, `gloves_run.jpg` and `pants_run.jpg` hold the running chests, boots, gloves and trousers of the ranger and mage sets; `place_gear.py` fits them to the run frames.
Capes are side views: `batch35.jpg` running, `batch35_idle.jpg` standing.
Batch 8 (Broodmother idle/walk) was cut from a phone screenshot; replace `batch08.jpg` with the original to sharpen it.

## Run cycle
`tools/slice_run.py` builds `hero_run.{png,json}` and its parts mask from batch 1 (8 frames). `tools/cut_parts.py` only
makes the `hero` mask.

## World art (`world` atlas)

`tools/slice_scenery.py` cuts `tools/art/batches/scenery01..16.jpg` into `www/img/sprites/world.*`.
Each sprite has a name and a height in game units; `render/world.js` places set pieces and clutter per area, and
`render/scenery.js` uses the same atlas for rocks, herbs, stumps, the cookfire, waystones, chests and the arena portal.

Sheets 11-16 added the trees and stumps, Bogiron and Blackiron, the herbs full and picked, the fishing and
cookfire frames, the quest board, arena chest, unlit waystone, signpost, Goblin King's hall, grass, webs, puddle,
reeds and goblin tent. `scenery01..10.jpg` sheets are 4x2; the later ones vary (see the slicer).

## Effects (`fx` atlas)

`tools/slice_fx.py` cuts `tools/art/batches/fx_*.jpg`. `render/fxart.js` plays them.

- venom, arcane, lightning, ice, fire, shadow, holy, arrow: 8 frames, 0-2 in flight, 3-7 impact.
- Whole 8-frame moves: slash, spin, crack, aura, pillar, burst (white ones tinted per ability), wave (Flame Wave),
  blizzard, circle (summons).
- meteor: 4 falling, 4 blast. blood: 6-frame loop, the returning half of drain abilities.
- spark (you are hit), dust (kills, boss slams), chips/sparks/splash/leaves (gathering), levelup, beam (rare loot,
  tinted by rarity).
- web_0 ball (projectile), web_1 net (Net Throw), web_2 cocoon (webbed by a spider).

## Painted backgrounds (`www/img/bg`)

`tools/slice_bg.py` turns `tools/art/batches/bg73..104.jpg` into `<theme>_{sky,far,mid,ground}.webp`, four per area in
the order town, forest, nest, arena, frontier, pit, bog, warcamp. `render/bg.js` draws them: add a theme to `PLACE`
and `HAVE` there (and its deep soil colour in `scenery.js`) when its pictures arrive. Sky, far and middle are
mirrored on every other repeat; the ground repeats exactly every half sheet.
In so far: town, forest, nest, arena, frontier and warcamp (73-92, 101-104). Pit (93-96) and bog (97-100) still to come.
`spare_snow_*.jpg` and `spare_dusk_sky.jpg` in `tools/art/batches` are not tied to an area yet.

## Painted icons (`www/img/icons`)

`tools/slice_icons.py` cuts `tools/art/batches/ui105..115.jpg` into one webp per icon (items by item id, `skill_*`,
`ability_*`, `passive_<stat>`, `ui_*` menu icons, `mark_*` floating world badges) and writes
`www/js/render/iconart.js`, the list `render/icons.js` checks before drawing its own. To add a sheet, add its names to
`SHEETS`. Batches 116-118 and 120 add combat/status icons (`fx_`), coins (`coin_`), quest art and seals (`quest_`) and the item
slot frames (`frame_`, 160px). Batch 119 is the ability bar (`abilitybar.webp`); its socket positions are percentages in
`style.css`. `tools/slice_ui.py` cuts batches 121-123 (and `ui123b`): empty-slot shapes (`img/icons/gear_*`), and the nine-sliced
panels, buttons and bars in `img/ui`.

`tools/art/spare` holds extra item sheets (jewellery, potions, staves and so on) that no item in the game uses yet.
## Town portal and moving buildings
- `tools/slice_portal.py` turns `portal_open.jpg` / `portal_close.jpg` (4x2 on black) into the `portal` atlas.
- `town126.jpg` / `town127.jpg` (buildings without moving parts, and the parts) are cut by `slice_scenery.py`.
  `render/world.js` turns the sails, swings the tavern sign, ripples the flags plays the painted chimney smoke (batch 128), turns
  the watermill wheel in Brindlewick under batch 129's splash and runs jets in the Greyhaven fountain. The lit window is
  not placed yet. `tools/art/spare/windmill_frames_*.jpg` are unused: the code turns the sails smoothly.
- `tools/art/spare/portal_rune_circle.jpg` is a second portal opening on a rune circle, kept for later.

## Background life (batches 130-141)

`tools/slice_ambient.py` cuts `town130..141.jpg` into the `ambient` atlas; `www/js/render/ambient.js` places it per area.
Batch 139 is the warcamp torch, war banner and vulture; 142-145 are extra animals.
