#!/usr/bin/env python3
"""Turn tools/parts/outlines.py into www/img/sprites/<atlas>_parts_mask.png: one mask the size of each player atlas.

A pixel's red value / 40 says which body part it is: 1 head, 2 chest, 3 legs, 4 boots, 5 hands (transparent = always kept).
The game and the animation editor erase the worn parts at run time, which gives all 32 body variants of every frame.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPRITES = os.path.join(ROOT, 'www', 'img', 'sprites')
sys.path.insert(0, os.path.join(ROOT, 'tools', 'parts'))
from outlines import F

HEAD, CHEST, LEGS, BOOTS, HANDS = 1, 2, 3, 4, 5


def mask_of(polys, w, h):
    m = Image.new('1', (w, h), 0)
    d = ImageDraw.Draw(m)
    for p in polys:
        d.polygon(p, fill=1, outline=1)
    return np.array(m, bool)


def around(y, x, r, h, w):
    return slice(max(0, y - r), min(h, y + r + 1)), slice(max(0, x - r), min(w, x + r + 1))


def label(px, spec):
    h, w = px.shape[:2]
    R, G, B, A = (px[..., i].astype(int) for i in range(4))
    solid = A > 8
    lum = 0.3 * R + 0.59 * G + 0.11 * B
    teal = (G > R + 25) & (B > R + 25)
    skin = (R > 170) & (G > 95) & (R > B + 40)
    dark = lum < 42
    m = {k: mask_of(v, w, h) for k, v in spec.items()}
    out = np.zeros((h, w), np.uint8)
    free = solid.copy()

    def take(where, part):
        out[where & free] = part
        free[where & free] = False

    pants = (np.maximum(np.maximum(R, G), B) - np.minimum(np.minimum(R, G), B) < 30) & (lum >= 42) & (lum < 110)
    take(m['hands'] & ~teal & ~pants, HANDS)   # the fist and its outline, not the cloth beside it
    free[m['keep'] & ~teal] = False          # arms and tools stay
    free[m['keep'] & teal & ~m['chest']] = False
    # near-arm sleeves are inside `keep`: leave them on the arm
    free[m['keep']] = False
    take(m['head'] & ~teal, HEAD)
    take(m['boots'], BOOTS)
    take(m['legs'] & ~teal & ~skin, LEGS)
    take(m['chest'] & ~skin, CHEST)
    take(teal, CHEST)

    # outlines left hanging with nothing coloured beside them go with the part they outlined
    for _ in range(3):
        colour = solid & (out == 0) & ~dark & (A > 160)
        for y, x in zip(*np.nonzero(solid & (out == 0))):
            box = around(y, x, 3, h, w)
            if not colour[box].any():
                near = out[around(y, x, 5, h, w)]
                if near.any():
                    out[y, x] = np.bincount(near[near > 0]).argmax()
    # crumbs too small to be anything join whatever part they touch
    seen = np.zeros((h, w), bool)
    for y0, x0 in zip(*np.nonzero(solid & (out == 0))):
        if seen[y0, x0]:
            continue
        seen[y0, x0] = True
        stack, blob, touch = [(y0, x0)], [], []
        while stack:
            y, x = stack.pop()
            blob.append((y, x))
            for ny in range(max(0, y - 1), min(h, y + 2)):
                for nx in range(max(0, x - 1), min(w, x + 2)):
                    if out[ny, nx]:
                        touch.append(out[ny, nx])
                    elif solid[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        stack.append((ny, nx))
        if len(blob) < 60 and touch:
            part = np.bincount(touch).argmax()
            for y, x in blob:
                out[y, x] = part
    return out


def main():
    for atlas in sorted({a for a, _ in F}):
        data = json.load(open(f'{SPRITES}/{atlas}.json'))
        sheet = np.array(Image.open(f'{SPRITES}/{atlas}.png').convert('RGBA'))
        parts = np.zeros(sheet.shape, np.uint8)
        for (a, name), spec in F.items():
            if a != atlas:
                continue
            f = data['frames'][name]
            y, x, h, w = f['y'], f['x'], f['h'], f['w']
            lab = label(sheet[y:y + h, x:x + w], spec)
            parts[y:y + h, x:x + w][lab > 0] = 0
            parts[y:y + h, x:x + w, 0] = lab * 40
            parts[y:y + h, x:x + w, 3] = (lab > 0) * 255
        Image.fromarray(parts).save(f'{SPRITES}/{atlas}_parts_mask.png', optimize=True)
        print(atlas, 'done')


if __name__ == '__main__':
    main()
