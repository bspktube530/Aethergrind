#!/usr/bin/env python3
"""World art (scenery01..16.jpg) -> the `world` atlas: rocks, buildings, clutter and landmarks.
Every sprite is resized to its height in game units, anchored at the middle of its foot."""
import os
import cv2
import numpy as np
from PIL import Image
from slice_icons import keyed
from chroma import ART, cells, scaled, pack

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'www', 'img', 'sprites', 'world')
UNIT = 0.5      # game units per atlas pixel

# name: height in game units (the hero is about 75), sheet by sheet, left to right, top to bottom
SHEETS = [
    [('copper_rock', 44), ('iron_rock', 44), ('web_eggs', 46), ('glow_mushrooms', 46), ('stump', 40), ('waystone', 76), ('amber_crystals', 56), ('roots', 36)],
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


def unpink(img):
    """Take the magenta cast out of see-through parts (only for drawings with nothing purple in them)."""
    a = np.array(img).astype(int)
    spill = np.clip(np.minimum(a[..., 0], a[..., 2]) - a[..., 1] - 12, 0, 255)
    a[..., 0] -= spill
    a[..., 2] -= spill
    return Image.fromarray(a.astype(np.uint8))


def soft(name):
    """Magenta un-mixed pixel by pixel, for thin or see-through drawings (webs, ripples, steam)."""
    a = np.array(Image.open(f'{ART}/{name}.jpg').convert('RGB')).astype(float)
    bg = np.median(a[:6].reshape(-1, 3), axis=0)
    spill = np.clip(np.minimum(a[..., 0], a[..., 2]) - a[..., 1], 0, None)
    alpha = np.clip(1 - spill / (min(bg[0], bg[2]) - bg[1]), 0, 1)
    alpha[alpha < 0.12] = 0
    alpha[alpha > 0.93] = 1
    fg = np.clip((a - (1 - alpha[..., None]) * bg) / np.maximum(alpha[..., None], 0.12), 0, 255)
    return np.dstack([fg, alpha * 255]).astype(np.uint8)


def add_later_sheets(art):
    """Sheets 11-16: the drawings that were missing from the first ten."""
    def take(sheet, cols, rows, names, min_area=40):
        return {n: c[0] for n, c in zip(names, cells(sheet, cols, rows, min_area)) if c}

    def fit(imgs, sizes):        # name: (height in units, or the name whose scale it shares)
        k = {}
        for name, h in sizes.items():
            k[name] = k[h] if isinstance(h, str) else h / UNIT / imgs[name].height
            art[name] = scaled(imgs[name], k[name])

    trees = take('scenery11', 4, 2, ['ash_tree', 'dusk_tree', 'mire_tree', 'iron_bark', 'stump_ash', 'stump_dusk', 'stump_mire', 'stump_iron'])
    fit(trees, {'ash_tree': 140, 'dusk_tree': 'ash_tree', 'mire_tree': 'ash_tree', 'iron_bark': 'ash_tree',
                'stump_ash': 34, 'stump_dusk': 'stump_ash', 'stump_mire': 'stump_ash', 'stump_iron': 'stump_ash'})
    fit(take('scenery12', 2, 1, ['bog_rock', 'black_rock']), {'bog_rock': 46, 'black_rock': 'bog_rock'})
    herbs = take('scenery13', 4, 2, ['meadow_flowers', 'night_flowers', 'gloomcap', 'hex_flowers',
                                     'picked_meadow', 'picked_night', 'picked_gloomcap', 'picked_hex'])
    fit(herbs, {'meadow_flowers': 44, 'night_flowers': 'meadow_flowers', 'gloomcap': 'meadow_flowers', 'hex_flowers': 'meadow_flowers',
                'picked_meadow': 'meadow_flowers', 'picked_night': 'meadow_flowers', 'picked_gloomcap': 'meadow_flowers', 'picked_hex': 'meadow_flowers'})
    board = take('scenery15', 3, 2, ['quest_board', 'chest_closed', 'chest_open', 'waystone_dark', 'signpost', 'king_hall'])
    fit(board, {'quest_board': 96, 'chest_closed': 50, 'chest_open': 'chest_closed', 'waystone_dark': 76, 'signpost': 96, 'king_hall': 220})
    ground = take('scenery16', 3, 2, ['grass_tuft', 'corner_web', 'small_web', 'puddle', 'reeds', 'goblin_tent'])
    webs = take(soft('scenery16'), 3, 2, ['_', 'corner_web', 'small_web'], min_area=6)
    ground.update(corner_web=webs['corner_web'], small_web=webs['small_web'])
    ground['goblin_tent'] = unpink(ground['goblin_tent'])
    fit(ground, {'grass_tuft': 26, 'corner_web': 96, 'small_web': 56, 'puddle': 20, 'reeds': 56, 'goblin_tent': 100})


def animations():
    """Fishing spot and cookfire, four frames each. Every frame keeps the same anchor so nothing jitters."""
    sheet = soft('scenery14')
    H, W = sheet.shape[:2]
    frames = {}
    for i in range(4):
        fish = sheet[:H // 2, i * W // 4:(i + 1) * W // 4]
        red = (fish[..., 0] > 160) & (fish[..., 1] < 90) & (fish[..., 2] < 110) & (fish[..., 3] > 200)
        ys, xs = np.nonzero(red)
        bx, by = (xs.min() + xs.max()) / 2, ys.max() + 14       # the bobber sits at the same spot in every frame
        fire = sheet[H // 2:, i * W // 4:(i + 1) * W // 4]
        for name, cell, k in (('fishing', fish, 0.2), ('cookfire', fire, 0.27)):
            ys, xs = np.nonzero(cell[..., 3] > 60)
            box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
            ax, ay = (bx, by) if name == 'fishing' else ((box[0] + box[2]) / 2, box[3] - 2)
            small = scaled(Image.fromarray(cell[box[1]:box[3], box[0]:box[2]]), k / UNIT)
            frames[f'{name}_{i}'] = (small, (ax - box[0]) * k / UNIT, (ay - box[1]) * k / UNIT)
    return frames


# Chimney tops and the windmill's hub, in pixels of town126.jpg.
MILL_AXLE = (585, 297)
CHIMNEY = {'tavern': (983, 62), 'forge_shed': (277, 530), 'apothecary': (713, 498)}
HUB = (235, 134)


def effects(art, anchors):
    """Batch 128 (smoke) and 129 (water), cut from fixed points so the frames do not jump about."""
    sheet = lambda name: keyed(np.array(Image.open(f'{ART}/{name}.jpg').convert('RGB')))
    def add(name, part, anchor, k):
        img = Image.fromarray(part)
        x0, y0, x1, y1 = img.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()
        art[name] = scaled(img.crop((x0, y0, x1, y1)), k)
        anchors[name] = ((anchor[0] - x0) / (x1 - x0), (anchor[1] - y0) / (y1 - y0))

    # smoke: everything above the rim of the sheet's own chimney, anchored on its middle
    smoke = sheet('town128')
    for i in range(8):
        left, top, rim = (i % 4) * 336, (i // 4) * 378, 317 + (i // 4) * 380
        add(f'smoke{i}', smoke[top:rim, left:left + 336], (167 + (i % 4) * 336.3 - left, rim - top), 0.46)

    water = sheet('town129')
    # the splash on the mill wheel: only the water, anchored on the hub of the wheel it was painted against
    for i in range(4):
        part = water[0:356, i * 336:(i + 1) * 336].copy()
        r, g, b, a = [part[..., c].astype(int) for c in range(4)]
        wet = ((b >= r - 4) & (np.maximum(r, b) > 120) & (a > 30)).astype(np.uint8)
        wet = cv2.morphologyEx(wet, cv2.MORPH_OPEN, np.ones((3, 3)))
        fade = np.clip((356 - np.arange(356)) / 60, 0, 1)[:, None]
        part[..., 3] = (part[..., 3] * cv2.dilate(wet, np.ones((3, 3))) * fade).astype(np.uint8)
        add(f'wheel_water{i}', part, (46, 345), 0.514)
    for i in range(2):      # the two narrow jets play on the fountain
        add(f'fountain{i}', water[420:730, i * 336:(i + 1) * 336], (170 + i * 338 - i * 336, 295), 0.17)


def town(art):
    """Batches 126 and 127: buildings redrawn without their moving parts, and the parts. Returns extra frame fields."""
    names = ['windmill', 'watermill', 'tavern', 'forge_shed', 'apothecary', 'wizard_tower']
    extra, anchors = {}, {}
    for name, cell in zip(names, cells('town126', 3, 2, min_area=40)):
        img, (x0, y0, x1, y1) = cell
        old = art[name]
        k = 190 / UNIT / img.height if name == 'windmill' else old.width / img.width     # the old windmill height included its sails
        art[name] = scaled(unpink(img) if name != 'apothecary' else img, k)
        foot = ((x0 + x1) / 2, y1)
        off = lambda p: [round((p[0] - foot[0]) * k * UNIT, 1), round((p[1] - foot[1]) * k * UNIT, 1)]   # game units from the foot
        if name in CHIMNEY:
            extra[name] = {'chimney': off(CHIMNEY[name])}
        if name == 'windmill':
            extra[name] = {'hub': off(HUB)}
        if name == 'watermill':
            extra[name] = {'hub': off(MILL_AXLE)}
    parts = [c[0] for c in cells('town127', 3, 2, min_area=40)]
    sails, wheel, sign, vane, pennant, window = parts
    art['sails'] = scaled(sails, 150 / UNIT / sails.width)
    art['water_wheel'] = scaled(wheel, 90 / UNIT / wheel.width)
    art['vane'] = scaled(vane, 44 / UNIT / vane.height)
    art['pennant'] = scaled(pennant, 76 / UNIT / pennant.height)
    art['lit_window'] = scaled(window, 30 / UNIT / window.height)
    # the sign: its iron bracket stays still, the board and chains below the rod swing
    k = 52 / UNIT / sign.height
    cut = round(sign.height * 0.245)
    art['sign_bracket'] = scaled(sign.crop((0, 0, sign.width, cut)), k)
    art['sign_board'] = scaled(sign.crop((0, cut, sign.width, sign.height)), k)
    anchors['sails'] = anchors['water_wheel'] = (0.5, 0.5)
    anchors['sign_bracket'] = (0.04, 1.0)
    anchors['sign_board'] = (0.62, 0.0)
    for name in ('barn', 'barracks', 'gatehouse'):      # the highest point of a roof, where a flag or vane stands
        alpha = np.array(art[name])[..., 3] > 120
        y = np.nonzero(alpha.any(axis=1))[0][0]
        x = np.nonzero(alpha[y:y + 6])[1].mean()
        extra[name] = {'peak': [round((x - art[name].width / 2) * UNIT, 1), round((y - art[name].height + 2) * UNIT, 1)]}
    effects(art, anchors)
    return extra, anchors


def main():
    art = {}
    for i, sheet in enumerate(SHEETS):
        got = cells(f'scenery{i + 1:02d}', 4, 2, min_area=40)
        for (name, h), cell in zip(sheet, got):
            img = cell[0]
            art[name] = scaled(img, h / UNIT / img.height)

    for name in ('web_eggs', 'forge_shed', 'tavern'):      # pink left in thin webs and chimney smoke
        art[name] = unpink(art[name])

    add_later_sheets(art)

    extra, anchors = town(art)
    frames = {n: (im, im.width / 2, im.height - 2, extra.get(n, {})) for n, im in art.items()}
    for n, (ax, ay) in anchors.items():
        frames[n] = (art[n], art[n].width * ax, art[n].height * ay)
    frames.update(animations())
    pack(OUT, frames, UNIT, max_w=3000)
    print(len(frames), 'sprites')


if __name__ == '__main__':
    main()
