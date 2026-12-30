#!/usr/bin/env python3
"""World art (scenery01..10.jpg, 4x2 sheets) -> the `world` atlas: rocks, buildings, clutter and landmarks.
Every sprite is resized to its height in game units, anchored at the middle of its foot."""
import os
import numpy as np, cv2
from PIL import Image
from chroma import cells, scaled, pack

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'www', 'img', 'sprites', 'world')
UNIT = 0.5      # game units per atlas pixel

# name: height in game units (the hero is about 75), sheet by sheet, left to right, top to bottom
SHEETS = [
    [('copper_rock', 44), ('iron_rock', 44), ('web_eggs', 46), ('gloomcap', 46), ('stump', 40), ('waystone', 76), ('amber_crystals', 56), ('roots', 36)],
    [('forge_shed', 150), ('storage_hut', 130), ('watchtower', 220), ('alchemy_tent', 140), ('barn', 150), ('gatehouse', 200), ('market_stall', 112), ('cook_shelter', 128)],
    [('obelisk', 130), ('spider_arch', 190), ('skull_totem', 130), ('brazier', 92), ('stone_bridge', 76), ('ruined_altar', 62), ('big_crystal', 130), ('spiked_pillar', 130)],
    [('crates', 58), ('barrels', 52), ('weapon_rack', 70), ('potion_shelf', 76), ('sacks', 44), ('barricade', 52), ('bone_pile', 34), ('lantern_post', 92)],
    [('silver_rock', 44), ('gold_rock', 44), ('blue_flowers', 38), ('berry_bush', 44), ('red_root', 42), ('fallen_log', 34), ('geode', 46), ('brown_mushrooms', 34)],
    [('tavern', 190), ('wizard_tower', 250), ('apothecary', 160), ('barracks', 185), ('windmill', 220), ('watermill', 175), ('chapel', 210), ('mine_entrance', 150)],
    [('knight_statue', 150), ('portal', 124), ('dragon_skeleton', 110), ('gryphon_fountain', 108), ('rune_arch', 160), ('great_tree', 210), ('crypt', 150), ('stone_circle', 96)],
    [('chest_pile', 52), ('campfire_spit', 60), ('wagon', 108), ('hanging_cage', 130), ('scholar_desk', 66), ('broken_cart', 50), ('urns', 56), ('scarecrow', 84)],
    [('spike_trap', 46), ('lever', 66), ('iron_gate', 130), ('pressure_plate', 30), ('winch', 74), ('pendulum', 110), ('arrow_trap', 70), ('skeleton_cage', 112)],
    [('brambles', 40), ('mossy_log', 36), ('rock_pile', 40), ('egg_mound', 44), ('hollow_log', 40), ('toxic_mushrooms', 52), ('burnt_campfire', 28), ('wreck', 50)],
]


def recolour(img, pick, hue=None, sat=1.0, val=1.0):
    """Shift the pixels chosen by pick(h, s, v) to another hue (OpenCV hue, 0-179)."""
    a = np.array(img)
    hsv = cv2.cvtColor(a[..., :3], cv2.COLOR_RGB2HSV).astype(float)
    m = pick(hsv[..., 0], hsv[..., 1], hsv[..., 2]) & (a[..., 3] > 0)
    if hue is not None:
        hsv[..., 0][m] = hue
    hsv[..., 1][m] = np.clip(hsv[..., 1][m] * sat, 0, 255)
    hsv[..., 2][m] = np.clip(hsv[..., 2][m] * val, 0, 255)
    a[..., :3] = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2RGB)
    return Image.fromarray(a)


def unpink(img):
    """Take the magenta cast out of see-through parts (only for drawings with nothing purple in them)."""
    a = np.array(img).astype(int)
    spill = np.clip(np.minimum(a[..., 0], a[..., 2]) - a[..., 1] - 12, 0, 255)
    a[..., 0] -= spill
    a[..., 2] -= spill
    return Image.fromarray(a.astype(np.uint8))


def main():
    art = {}
    for i, sheet in enumerate(SHEETS):
        got = cells(f'scenery{i + 1:02d}', 4, 2, min_area=40)
        for (name, h), cell in zip(sheet, got):
            img = cell[0]
            art[name] = scaled(img, h / UNIT / img.height)

    for name in ('web_eggs', 'forge_shed', 'tavern'):      # pink left in thin webs and chimney smoke
        art[name] = unpink(art[name])

    # Stand-ins until the matching drawings arrive: recolours of what was delivered.
    veins = lambda h, s, v: (s > 60) & ((h < 30) | (h > 165))                 # the warm ore in the iron rock
    art['bog_rock'] = recolour(art['iron_rock'], veins, hue=78, sat=1.2, val=1.45)
    art['black_rock'] = recolour(art['iron_rock'], veins, hue=115, sat=0.8, val=1.35)
    petals = lambda h, s, v: (h > 90) & (h < 165) & (v > 140)                 # the blue flower heads
    art['meadow_flowers'] = recolour(art['blue_flowers'], petals, hue=25, sat=2.6)
    art['night_flowers'] = recolour(art['blue_flowers'], petals, hue=135, sat=2.0, val=0.95)
    art['hex_flowers'] = recolour(art['blue_flowers'], petals, hue=167, sat=2.4)
    art['picked_flowers'] = recolour(art['blue_flowers'], petals, hue=45, sat=2.2, val=0.55)
    art['picked_gloomcap'] = recolour(art['gloomcap'], lambda h, s, v: (h > 70) & (h < 165), sat=0.25, val=0.6)
    art['waystone_dark'] = recolour(art['waystone'], lambda h, s, v: (h > 75) & (h < 125) & (s > 60), sat=0.12, val=0.45)

    frames = {n: (im, im.width / 2, im.height - 2) for n, im in art.items()}
    pack(OUT, frames, UNIT)
    print(len(frames), 'sprites')


if __name__ == '__main__':
    main()
