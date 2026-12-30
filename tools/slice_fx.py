#!/usr/bin/env python3
"""Spell and arrow effects (fx_<name>.jpg, 8 frames on a 4x2 grid) -> the `fx` atlas.
Frames 0-2 are in flight, 3-7 the impact. Black sheets become see-through glows; the arrow sheet is magenta."""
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
MOVES = {'slash': 1.0, 'spin': 1.2, 'crack': 1.2, 'aura': 1.0, 'pillar': 1.0}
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
    pack(OUT, frames, UNIT, max_w=3000, anims={n: {'frames': [f'{n}_{i}' for i in range(8)], 'ms': 90} for n in (*SCALE, *MOVES)})
    print(len(frames), 'frames')


if __name__ == '__main__':
    main()
