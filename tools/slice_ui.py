#!/usr/bin/env python3
"""Interface sheets: silhouettes (121) into img/icons, panels, buttons and bars (122, 123) into img/ui."""
import os
import cv2
import numpy as np
from PIL import Image
from chroma import ART
from slice_icons import keyed, cells, OUT

UI = os.path.join(OUT, '..', 'ui')


def load(name):
    return keyed(np.array(Image.open(f'{ART}/{name}.jpg').convert('RGB')))


def pieces(img, count):
    """The big separate drawings, in reading order."""
    n, _, stats, mid = cv2.connectedComponentsWithStats((img[..., 3] > 60).astype(np.uint8))
    big = sorted(range(1, n), key=lambda k: -stats[k, cv2.CC_STAT_AREA])[:count]
    big.sort(key=lambda k: (int(mid[k][1] // 150), mid[k][0]))
    for k in big:
        x, y, w, h = stats[k, :4]
        yield img[y:y + h, x:x + w]


def save(part, name, scale):
    im = Image.fromarray(part)
    im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    im.save(f'{UI}/{name}.webp', quality=90, method=6)
    return im.size


def main():
    os.makedirs(UI, exist_ok=True)
    gear = 'head cape neck weapon body shield legs hands ring feet ammo food'.split()
    for name, part in zip(gear, cells(load('ui121'), 4, 3)):
        im = Image.fromarray(part)
        side = max(im.size)
        box = Image.new('RGBA', (side, side))
        box.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
        box.resize((96, 96), Image.LANCZOS).save(f'{OUT}/gear_{name}.webp', quality=90, method=6)
    for name, part in zip('panel banner parchment tooltip'.split(), pieces(load('ui122'), 4)):
        print(name, save(part, name, 0.5))
    for name, part in zip('btn btn_down btn_red btn_close tab tab_on'.split(), pieces(load('ui123'), 6)):
        print(name, save(part, name, 0.4))
    bars = list(pieces(load('ui123b'), 5))
    print('bar_frame', save(bars[0], 'bar_frame', 0.5))
    print('bar_boss', save(bars[4], 'bar_boss', 0.5))
    # every bar has the same inside, so it is measured once on the red one and cut from the same place on each
    hsv = cv2.cvtColor(bars[1][..., :3], cv2.COLOR_RGB2HSV)
    lit = ((hsv[..., 1] > 170) & (hsv[..., 2] > 110)).astype(np.uint8)
    _, _, stats, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(lit, cv2.MORPH_OPEN, np.ones((9, 9))))
    x, y, w, h = stats[1 + stats[1:, cv2.CC_STAT_AREA].argmax(), :4]
    for name, part in zip('red blue green purple'.split(), bars[1:]):
        left = (part.shape[1] - w) // 2          # the boss bar is wider by its two skulls
        save(part[y:y + h, left:left + w], f'fill_{name}', 0.5)
    # the boss frame is shown empty, so its purple is painted over with the dark inside of the plain bar
    boss = np.array(Image.open(f'{UI}/bar_boss.webp').convert('RGBA'))
    hsv = cv2.cvtColor(boss[..., :3], cv2.COLOR_RGB2HSV)
    fill = ((hsv[..., 1] > 110) & (hsv[..., 0] > 125) & (hsv[..., 0] < 165) & (boss[..., 3] > 200)).astype(np.uint8)
    fill = cv2.dilate(cv2.morphologyEx(fill, cv2.MORPH_OPEN, np.ones((5, 5))), np.ones((7, 7)))
    boss[fill > 0, :3] = (38, 30, 27)
    Image.fromarray(boss).save(f'{UI}/bar_boss.webp', quality=90, method=6)


if __name__ == '__main__':
    main()
