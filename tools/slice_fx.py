#!/usr/bin/env python3
"""Spell and arrow effects (fx_<name>.jpg, 8 frames on a 4x2 grid) -> the `fx` atlas.
Elements: frames 0-2 are in flight, 3-7 the impact. Black sheets become see-through glows; magenta sheets are
un-mixed or keyed."""
import os
import numpy as np
from PIL import Image
from chroma import ART, key, scaled, pack
from slice_scenery import soft, unpink

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'www', 'img', 'sprites', 'fx')
SHRINK = 0.75        # the glows are soft, so a smaller atlas looks the same
UNIT = 0.25 / SHRINK  # game units per atlas pixel
SCALE = {'venom': 0.9, 'arcane': 0.9, 'lightning': 0.9, 'ice': 0.9, 'fire': 0.9, 'shadow': 0.9, 'holy': 0.9, 'arrow': 0.75}


# Whole-animation effects (8 frames in order). The white ones are tinted per ability in the game.
MOVES = {'slash': 1.0, 'spin': 1.2, 'crack': 1.2, 'aura': 1.0, 'pillar': 1.0, 'burst': 1.0}
ON_GROUND = ('crack', 'aura', 'pillar')


def moves(frames):
    for name, size in MOVES.items():
        sheet = soft('fx_crack') if name == 'crack' else glow_key(name)
        H, W = sheet.shape[:2]
        cw, ch = W // 4, H // 2
        cell = [sheet[(i // 4) * ch:(i // 4 + 1) * ch, (i % 4) * cw:(i % 4 + 1) * cw] for i in range(8)]
        k = size * SHRINK
        for i, c in enumerate(cell):
            peak = cell[3 if i < 4 else 4]          # one anchor per row, taken from its biggest frame
            x0, y0, x1, y1 = bbox(peak, 60)
            ax, ay = cw / 2, (y0 + y1) / 2
            if name in ON_GROUND:                    # the widest line of the lower half is the ground
                wide = [np.count_nonzero(peak[y, :, 3] > 60) if y > ch * 0.5 else 0 for y in range(ch)]
                ay = float(np.argmax(wide))
            bx0, by0, bx1, by1 = bbox(c, 14)
            frames[f'{name}_{i}'] = (scaled(unpink(Image.fromarray(c[by0:by1, bx0:bx1])) if name == 'crack' else Image.fromarray(c[by0:by1, bx0:bx1]), k), (ax - bx0) * k, (ay - by0) * k)


def solid_key(name, gain=3.0):
    """Black background, for art with solid parts (rocks, smoke, blood): looks on black exactly as drawn."""
    a = np.array(Image.open(f'{ART}/fx_{name}.jpg').convert('RGB')).astype(float)
    alpha = np.clip((a.max(axis=2) - 6) * gain, 0, 255)
    rgb = np.clip(a * 255 / np.maximum(alpha[..., None], 1), 0, 255)
    return np.dstack([rgb, alpha]).astype(np.uint8)


def grid(sheet, cols, rows):
    ch, cw = sheet.shape[0] // rows, sheet.shape[1] // cols
    return [sheet[(i // cols) * ch:(i // cols + 1) * ch, (i % cols) * cw:(i % cols + 1) * cw] for i in range(cols * rows)]


def warm(cell):
    """Dust is tan: hold blue and red against green so no magenta is left in the thin parts."""
    c = cell.astype(int)
    c[..., 2] = np.minimum(c[..., 2], c[..., 1] * 0.8)
    c[..., 0] = np.minimum(c[..., 0], c[..., 1] * 1.25)
    return c.astype(np.uint8)


def put(frames, name, cell, k, ax, ay, floor=14, feather=0, grey=False, clean=False):
    """One frame cut from a cell, anchored at (ax, ay) in cell pixels."""
    x0, y0, x1, y1 = bbox(cell, floor)
    c = cell[y0:y1, x0:x1].copy()
    if feather:                       # soften the straight edge where a smoke trail ran off its cell
        for axis in (0, 1):
            ramp = np.clip(np.arange(c.shape[axis]) / feather, 0, 1)
            c[..., 3] = (c[..., 3] * (ramp[:, None] if axis == 0 else ramp[None, :])).astype(np.uint8)
    if grey:                          # white, so the game can tint it
        c[..., :3] = c[..., :3].max(axis=2, keepdims=True)
    im = Image.fromarray(c)
    frames[name] = (scaled(unpink(im) if clean else im, k * SHRINK), (ax - x0) * k * SHRINK, (ay - y0) * k * SHRINK)


def ground_line(cell):
    """The widest line in the lower half: where a ring or crater meets the floor."""
    h = cell.shape[0]
    return float(np.argmax([np.count_nonzero(cell[y, :, 3] > 60) if y > h * 0.5 else 0 for y in range(h)]))


def extras(frames):
    """Flame wave, meteor, blizzard, blood, summoning circle, hits, gathering, level up, loot beam and webs."""
    wave = grid(solid_key('wave'), 4, 2)
    blizzard = grid(solid_key('blizzard', 2.0), 4, 2)
    circle = grid(glow_key('circle'), 4, 2)
    for i in range(8):
        cw = wave[i].shape[1]
        row = 3 if i < 4 else 4
        put(frames, f'wave_{i}', wave[i], 1.0, cw / 2, bbox(wave[row], 120)[3] - 4, feather=14)
        put(frames, f'blizzard_{i}', blizzard[i], 1.1, cw / 2, bbox(blizzard[row], 120)[3] - 8)
        put(frames, f'circle_{i}', circle[i], 0.7, cw / 2, ground_line(circle[row]))
    meteor = grid(solid_key('meteor'), 4, 2)
    for i in range(4):
        x0, y0, x1, y1 = bbox(meteor[i], 120)
        put(frames, f'meteor_{i}', meteor[i], 1.1, x1 - 70 - i * 8, y1 - 70 - i * 8, feather=26)      # on the rock
        put(frames, f'meteor_{4 + i}', meteor[4 + i], 1.1, meteor[i].shape[1] / 2, ground_line(meteor[5]))
    blood = grid(solid_key('blood'), 4, 2)
    for i, c in enumerate(blood[1:7]):      # the first and last drawings are cut off at the edge
        x0, y0, x1, y1 = bbox(c, 60)
        put(frames, f'blood_{i}', c, 0.6, x0 + 110, (y0 + y1) / 2)

    hits = grid(soft('fx_hitdust'), 4, 2)
    for i in range(4):
        x0, y0, x1, y1 = bbox(hits[1], 120)
        put(frames, f'spark_{i}', hits[i], 0.7, (x0 + x1) / 2, (y0 + y1) / 2, floor=40, clean=True)
        put(frames, f'dust_{i}', warm(hits[4 + i]), 0.7, hits[i].shape[1] / 2, bbox(hits[5], 120)[3] - 4, floor=30, clean=True)
    gather = grid(soft('fx_gather'), 2, 4)
    for row, name in enumerate(('chips', 'sparks', 'splash', 'leaves')):
        base = bbox(gather[row * 2], 120)[3] - 6
        for i in range(2):
            put(frames, f'{name}_{i}', gather[row * 2 + i], 0.7, gather[0].shape[1] / 2, base, floor=40, clean=True)

    gold = grid(glow_key('gold'), 4, 2)
    x0, y0, x1, y1 = bbox(gold[2], 90)
    for i in range(4):
        put(frames, f'levelup_{i}', gold[i], 1.1, gold[i].shape[1] / 2, (y0 + y1) / 2)
        put(frames, f'beam_{i}', gold[4 + i], 1.5, gold[i].shape[1] / 2, ground_line(gold[6]), grey=True, feather=40)

    webs = soft('fx_webs')
    third = webs.shape[1] // 3
    for i, (k, foot) in enumerate(((0.35, False), (0.65, False), (0.72, True))):
        c = webs[:, i * third:(i + 1) * third]
        x0, y0, x1, y1 = bbox(c, 120)
        put(frames, f'web_{i}', c, k, (x0 + x1) / 2, y1 if foot else (y0 + y1) / 2, floor=40, clean=True)


def glow_key(name):
    """Black background -> alpha from brightness, colour un-darkened to match."""
    a = np.array(Image.open(f'{ART}/fx_{name}.jpg').convert('RGB')).astype(float)
    gain = 1.6 if name == 'shadow' else 1.2
    alpha = np.clip((a.max(axis=2) - 6) * gain, 0, 255)
    rgb = np.clip(a * 255 / np.maximum(a.max(axis=2, keepdims=True), 1), 0, 255)
    # keep some of the drawn shading rather than flattening every pixel to full brightness
    rgb = rgb * 0.6 + a * 0.4
    return np.dstack([rgb, alpha]).astype(np.uint8)


def arrow_key():
    a = key('fx_arrow').astype(int)
    spill = np.clip(np.minimum(a[..., 0], a[..., 2]) - a[..., 1] - 25, 0, 255)      # pink haze round the impacts
    a[..., 0] -= spill
    a[..., 2] -= spill
    return a.astype(np.uint8)


def bbox(img, floor=24):
    ys, xs = np.nonzero(img[..., 3] > floor)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def main():
    frames = {}
    for name, size in SCALE.items():
        k = size * SHRINK
        sheet = arrow_key() if name == 'arrow' else glow_key(name)
        H, W = sheet.shape[:2]
        cw, ch = W // 4, H // 2
        cell = [sheet[(i // 4) * ch:(i // 4 + 1) * ch, (i % 4) * cw:(i % 4 + 1) * cw] for i in range(8)]
        box = [bbox(c) for c in cell]
        mid_y = (box[5][1] + box[5][3]) / 2      # the impacts share one centre so they do not jitter
        for i, c in enumerate(cell):
            x0, y0, x1, y1 = box[i]
            if name == 'arrow':
                solid = np.nonzero((c[..., 3] > 200))
                ax, ay = x1 - 8, np.median(solid[0])
            elif name == 'lightning' and i in (1, 2):
                ax, ay = x0, (ch / 2) + 8 if i == 2 else (y0 + y1) / 2      # the bolt is stretched from its left end
                ay = 195 if i == 2 else ay
            elif i < 3:      # in flight: anchored on the head, which leads
                ax, ay = x1 - min((y1 - y0) / 2, (x1 - x0) / 2), (y0 + y1) / 2
            elif i == 3:
                ax, ay = (x0 + x1) / 2, (y0 + y1) / 2
            else:
                ax, ay = cw / 2, mid_y
            im = Image.fromarray(c[y0:y1, x0:x1])
            small = scaled(im, k)
            frames[f'{name}_{i}'] = (small, (ax - x0) * k, (ay - y0) * k)
    moves(frames)
    extras(frames)
    counts = {**{n: 8 for n in (*SCALE, *MOVES, 'wave', 'meteor', 'blizzard', 'circle')}, 'blood': 6, 'spark': 4, 'dust': 4,
              'chips': 2, 'sparks': 2, 'splash': 2, 'leaves': 2, 'levelup': 4, 'beam': 4, 'web': 3}
    pack(OUT, frames, UNIT, max_w=3000, anims={n: {'frames': [f'{n}_{i}' for i in range(c)], 'ms': 90} for n, c in counts.items()})
    print(len(frames), 'frames')


if __name__ == '__main__':
    main()
