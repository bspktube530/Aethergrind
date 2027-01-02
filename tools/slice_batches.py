#!/usr/bin/env python3
"""Build the game's atlases from the generated sprite batches in tools/art/batches (see docs/SPRITES.md).

Batch numbers are the ones in the sprite list the art was generated from. Run from the repo root:
    python3 tools/slice_batches.py
Writes monsters (mon_*.png), npcs, summons, weapons, capes and armor_styles into www/img/sprites.
"""
import os
import numpy as np
from PIL import Image
from chroma import cells, scaled, pack, ART

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = f'{ROOT}/www/img/sprites'
RES = 3.2   # most pixels kept per game unit


def area(c):
    return float((np.array(c[0])[..., 3] > 128).sum())


def feet_x(img):
    """Horizontal middle of the lower part of a drawing."""
    a = np.array(img)[..., 3] > 128
    xs = np.nonzero(a[int(a.shape[0] * 0.6):])[1]
    return float(np.median(xs))


def anchored(cs, idx, cols=4, W=1344):
    """Frames `idx` of one sheet row share an anchor, so lunges and hops keep their movement.
    The row's ground is the lowest point of its drawings; x is the standing pose's feet, per cell."""
    got = [cs[i] for i in idx]
    cw = W / cols
    ground = float(np.median([c[1][3] for c in got]))
    stand = [feet_x(c[0]) + c[1][0] - (i % cols) * cw for i, c in zip(idx, got)]
    ox = float(np.median(stand))
    return [(c[0], (i % cols) * cw + ox - c[1][0], ground - c[1][1]) for i, c in zip(idx, got)]


def shrink(fr, k):
    return (scaled(fr[0], k), fr[1] * k, fr[2] * k, *fr[3:])


# ---- Monsters: sheet A = idle (row 1) + walk (row 2), sheet B = attack + death, specials = one move per row.
# name -> (A, B, specials, standing height in game units at the size the game draws it)
MONSTERS = {
    'forest_spider': (2, 3, None, 33),
    'webland_spider': (4, 5, None, 42),
    'broodkeeper': (6, 7, None, 56),
    'broodmother': (8, 9, 10, 100),
    'arena_champion': (11, 12, 13, 92),
    'goblin': (14, 15, None, 52),
    'goblin_elite': (16, 17, None, 64),
    'hobgoblin': (18, 19, None, 82),
    'goblin_king': (20, 21, 22, 128),
    'arena_warchief': (23, 24, 25, 136),
}


def monster(name, A, B, S, units):
    out = {}
    a = cells(A)
    # batch 8 was cut from a screenshot whose buttons covered part of the fourth pose
    stand = [0, 1, 2] if name == 'broodmother' else [0, 1, 2, 3]
    ref = float(np.median([area(a[i]) for i in stand]))
    height = float(np.median([a[i][0].height for i in stand]))
    for anim, idx in (('idle', stand), ('walk', list(range(4, 8)))):
        got = anchored(a, idx)
        if len(got) == 3:
            got.append(got[1])
        for n, fr in enumerate(got):
            out[f'{anim}_{n}'] = fr
    b = cells(B)
    k = (ref / area(b[3])) ** 0.5          # the recover pose is the standing one: match its size to sheet A
    for anim, row in (('attack', range(0, 4)), ('death', range(4, 8))):
        for n, fr in enumerate(anchored(b, list(row))):
            out[f'{anim}_{n}'] = shrink(fr, k)
    if S:
        s = cells(S)
        ks = (ref / float(np.median([area(s[3]), area(s[7])]))) ** 0.5
        for anim, row in (('sp1', range(0, 4)), ('sp2', range(4, 8))):
            for n, fr in enumerate(anchored(s, list(row))):
                out[f'{anim}_{n}'] = shrink(fr, ks)
    px = min(1.0, units * RES / height)
    out = {k_: shrink(v, px) for k_, v in out.items()}
    pack(f'{OUT}/mon_{name}', out, units / (height * px), height=units)


# ---- People and summons: one atlas each, frames <id>_<anim>_<n>.
def npcs():
    out = {}
    for batch, names in ((28, ('guide', 'merchant')), (29, ('crafter', 'guide2')), (30, ('merchant2', 'crafter2'))):
        c = cells(batch)
        for r, who in enumerate(names):
            idx = [r * 4 + n for n in range(4)]
            height = float(np.median([c[i][0].height for i in idx]))
            frames = anchored(c, idx)
            if who == 'merchant':   # his hat changes colour in frames 1 and 4: keep the two that match
                frames = [frames[1], frames[2], frames[1], frames[2]]
            px = 72 * RES / height
            for n, fr in enumerate(frames):
                out[f'{who}_{n}'] = shrink(fr, min(1.0, px))
    pack(f'{OUT}/npcs', out, 1 / RES)


def summons():
    out = {}
    for batch, who, units in ((26, 'wolf', 36), (27, 'skeleton', 58)):
        c = cells(batch)
        height = float(np.median([c[i][0].height for i in range(4)]))
        px = min(1.0, units * RES / height)
        for anim, row in (('walk', range(0, 4)), ('attack', range(4, 8))):
            for n, fr in enumerate(anchored(c, list(row))):
                im, ax, ay = shrink(fr, px)
                out[f'{who}_{anim}_{n}'] = (im, ax, ay)
    pack(f'{OUT}/summons', out, 1 / RES)


# ---- Held items: the anchor is where the fist goes. (height in game units, grip as a fraction down from the top)
def held():
    out = {}

    def add(name, c, units, gx=0.5, gy=0.5):
        im = scaled(c[0], units * RES / c[0].height)
        if gx is None:   # the grip is wherever the drawing is at that height
            a = np.array(im)[..., 3] > 128
            row = int(a.shape[0] * gy)
            xs = np.nonzero(a[max(0, row - 2):row + 3])[1]
            out[name] = (im, float(xs.mean()), im.height * gy)
        else:
            out[name] = (im, im.width * gx, im.height * gy)

    c = cells(31)
    for i, name in enumerate(['rusty_sword', 'bronze_sword', 'iron_sword', 'steel_sword', 'mire_blade', 'war_cleaver', 'broodfang_blade']):
        add(name, c[i], 50, None, 0.84)
    c = cells(32, 3, 2)
    for i, name in enumerate(['ash_bow', 'hunter_bow', 'ranger_bow', 'mire_bow', 'war_bow', 'widowstring_bow']):
        add(name, c[i], 62, None, 0.5)
        a = np.array(out[name][0])[..., 3] > 128
        ax, ay = out[name][1:3]
        ends = []
        for rows in (range(0, a.shape[0]), range(a.shape[0] - 1, -1, -1)):   # where the string is tied on
            y = next(y for y in rows if a[y].any())
            y += 8 if rows.step > 0 else -8
            ends.append([round(float(np.nonzero(a[y])[0].mean()) - ax, 1), round(y - ay, 1)])
        out[name] = (*out[name], {'ends': ends})
    c = cells(33, 3, 2)
    for i, name in enumerate(['apprentice_staff', 'ember_staff', 'adept_staff', 'mire_staff', 'war_staff', 'eye_broodmother']):
        add(name, c[i], 62, None, 0.68)
    c = cells(34)
    for i, (name, units) in enumerate([('plank_shield', 34), ('iron_shield', 38), ('apprentice_orb', 19), ('ember_orb', 19),
                                      ('storm_orb', 19), ('apprentice_tome', 21), ('grimoire', 21)]):
        add(name, c[i], units)
    pack(f'{OUT}/weapons', out, 1 / RES)


def capes():
    """Side-view capes: batch 35 = four running drawings per cape, batch35_idle = two standing ones (middle columns).
    The anchor is the clasp at the front of the collar, the right-most point of every drawing."""
    out = {}
    run, idle = cells(35), cells('batch35_idle')
    for r, name in enumerate(['brood_cape', 'goblin_king_cape']):
        standing = [c for c in idle[r * 4:r * 4 + 4] if c]
        k = 38 * RES / float(np.median([c[0].height for c in standing]))
        for prefix, got in ((name, run[r * 4:r * 4 + 4]), (f'{name}_idle', standing)):
            for n, cell in enumerate(got):
                im = scaled(cell[0], k)
                a = np.array(im)[..., 3] > 128
                right = int(np.nonzero(a.any(axis=0))[0].max())
                y = float(np.nonzero(a[:, right - 7:right + 1])[0].mean())
                out[f'{prefix}_{n}'] = (im, right - 4.0, y - 4.0)
    pack(f'{OUT}/capes', out, 1 / RES)


# ---- Armour of the ranged and magic sets, in the same frame names and pixel sizes as armor_melee.
SETS = {36: 'leather', 37: 'ranger', 38: 'mire_range', 39: 'war_range', 40: 'brood_range',
        41: 'silk', 42: 'adept', 43: 'mire_magic', 44: 'war_magic', 45: 'brood_magic'}


def open_hood(img):
    """Cut the dark inside out of a hood, so the player's face shows through it."""
    import cv2
    a = np.array(img)
    lum = a[..., :3].astype(int)
    solid = a[..., 3] > 200
    for limit in (105, 80, 66, 54, 44):      # dark hoods need a darker idea of what 'inside' is
        dark = solid & (lum.max(axis=2) < limit)
        core = cv2.erode(dark.astype(np.uint8), np.ones((7, 7), np.uint8))
        n, lab, stats, cen = cv2.connectedComponentsWithStats(core)
        if n < 2:
            return img
        big = max(range(1, n), key=lambda i: stats[i, 4] - abs(cen[i][0] - a.shape[1] * 0.62) * 20)
        hole = cv2.dilate((lab == big).astype(np.uint8), np.ones((7, 7), np.uint8)).astype(bool) & dark
        if hole.sum() < solid.sum() * 0.42:
            break
    hull = np.zeros(dark.shape, np.uint8)      # fill in the shaded folds inside the opening, not the trim
    pts = np.argwhere(hole)[:, ::-1].astype(np.int32)
    cv2.fillConvexPoly(hull, cv2.convexHull(pts), 1)
    hole |= hull.astype(bool) & (lum.max(axis=2) < limit * 1.43) & (a[..., 3] > 0)
    a[hole, 3] = 0
    return Image.fromarray(a)


REDRAWN = {147: 'brood2', 149: 'bronze2', 151: 'iron2', 153: 'steel2', 155: 'mire2', 157: 'warcamp2'}   # melee sets redrawn in the newer style: item sheet -> name

def armour():
    import json
    melee = json.load(open(f'{OUT}/armor_melee.json'))['frames']
    size = lambda n: (melee[n]['w'], melee[n]['h'])
    out = {}
    for batch, s in {**SETS, **REDRAWN}.items():
        c = cells(batch, 3, 2)
        hood, chest, legs, boots, g1, g2 = (x[0] for x in c)
        put = lambda name, im: out.__setitem__(f'{s}_{name}', (im, im.width / 2, im.height / 2))
        helm = scaled(hood, size('bronze_helm_icon')[1] * 1.08 / hood.height)
        put('helm_icon', helm)
        put('helm_worn', helm if s in REDRAWN.values() else open_hood(helm))
        body = scaled(chest, size('bronze_body_icon')[1] / chest.height)
        put('body_icon', body)
        put('body_worn', body)
        legs = scaled(legs, 96 / legs.height)        # melee greaves above the boot line are about this tall
        put('legs_icon', legs)
        put('legs_worn', legs)
        boots = scaled(boots, size('bronze_boots_worn')[0] * 0.96 / boots.width)
        put('boots_icon', boots)
        put('boots_worn', boots)
        pair = Image.new('RGBA', (g1.width + g2.width + 6, max(g1.height, g2.height)))
        pair.paste(g1, (0, 0))
        pair.paste(g2, (g1.width + 6, 0))
        pair = scaled(pair, size('bronze_gloves_icon')[1] / pair.height)
        put('gloves_icon', pair)
        put('gloves_worn', pair)
        put('glove_front', scaled(g1, 112 / g1.height))
        put('glove_side', scaled(g2, 112 / g2.height))
    pack(f'{OUT}/armor_styles', out, 0.44646)


if __name__ == '__main__':
    from PIL import Image
    for name, spec in MONSTERS.items():
        monster(name, *spec)
    npcs()
    summons()
    held()
    capes()
    armour()
    print('built')
else:
    from PIL import Image
