#!/usr/bin/env python3
"""Background life (town130..145.jpg) -> the `ambient` atlas. Every frame of one animation keeps the same
anchor: a fixed point of its grid cell, nudged by matching a still part of the first frame."""
import os
import cv2
import numpy as np
from PIL import Image
from chroma import ART, scaled, pack
from slice_icons import keyed
from slice_portal import glow_alpha
from slice_scenery import unpink

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'www', 'img', 'sprites', 'ambient')
UNIT = 0.5

# batch: (columns, rows, [(name, size in game units, 'w'|'h', anchor, still part as fractions of frame 0 or None)])
SHEETS = {
    130: (4, 3, [('sparrow', 24, 'w', 'mid', (0.65, 0.3, 1, 0.75)), ('crow', 30, 'w', 'mid', (0.65, 0.4, 1, 0.75)), ('butterfly', 24, 'w', 'mid', None)]),
    131: (4, 3, [('chicken', 24, 'h', 'foot', (0, 0.55, 0.7, 1)), ('cat', 28, 'h', 'foot', (0, 0, 0.6, 0.6)), ('dog', 24, 'h', 'foot', (0, 0, 0.5, 1))]),
    133: (4, 3, [('squirrel', 28, 'h', 'foot', (0, 0.75, 1, 1)), ('rabbit', 20, 'h', 'foot', None), ('deer', 58, 'h', 'foot', (0, 0.5, 0.55, 1))]),
    134: (4, 2, [('leaf', 11, 'w', 'mid', None), ('fireflies', 64, 'w', 'mid', None)]),
    135: (4, 3, [('crawler', 16, 'h', 'mid', None), ('dangler', 34, 'h', 'top', None), ('eggsac', 40, 'h', 'foot', None)]),
    136: (4, 2, [('bat', 28, 'w', 'mid', None), ('roost', 30, 'h', 'top', (0, 0, 1, 0.15))]),
    137: (4, 3, [('eyes_red', 24, 'w', 'mid', None), ('eyes_spider', 24, 'w', 'mid', None), ('eyes_goblin', 22, 'w', 'mid', None)]),
    138: (4, 3, [('frog', 16, 'h', 'foot', None), ('dragonfly', 26, 'w', 'mid', (0, 0.6, 0.5, 0.85)), ('bubble', 22, 'w', 'foot', None)]),
    140: (4, 2, [('folk', 56, 'h', 'foot', None), ('jeerers', 52, 'h', 'foot', None)]),
    141: (4, 2, [('fog', 170, 'w', 'mid', None), ('embers', 64, 'h', 'foot', None)]),
    132: (4, 3, [('banner', 64, 'h', 'top', (0, 0, 1, 0.2)), ('laundry', 100, 'w', 'foot', (0, 0.6, 0.15, 1)), ('lamp', 92, 'h', 'foot', (0, 0, 0.35, 1))]),
    139: (4, 3, [('torch', 88, 'h', 'foot', (0, 0.6, 1, 1)), ('warflag', 96, 'h', 'foot', (0, 0, 0.25, 1)), ('vulture', 56, 'h', 'foot', (0, 0.75, 1, 1))]),
    # animals that came unasked (142-145 are our own numbers for them)
    142: (4, 3, [('boar', 30, 'h', 'foot', None), ('badger', 22, 'h', 'foot', (0, 0, 0.35, 1)), ('owl', 30, 'h', 'foot', (0, 0.8, 1, 1))]),
    143: (4, 3, [('fox', 28, 'h', 'foot', None), ('hedgehog', 16, 'h', 'foot', None), ('raven', 30, 'h', 'foot', (0, 0.8, 1, 1))]),
    144: (4, 3, [('raccoon', 24, 'h', 'foot', None), ('weasel', 19, 'h', 'foot', None), ('beaver', 28, 'h', 'foot', (0, 0.4, 0.3, 1))]),
    145: (4, 3, [('woodpecker', 34, 'h', 'foot', (0.65, 0, 1, 1)), ('goat', 38, 'h', 'foot', None), ('mouse', 13, 'h', 'foot', (0, 0.75, 0.4, 1))]),
}
ON_BLACK = {134, 137, 141}


def solid_on_black(name):
    """A painted thing (not light) on black: everything the outline encloses stays opaque."""
    a = np.array(Image.open(f'{ART}/{name}.jpg').convert('RGB'))
    m = (a.max(axis=2) > 28).astype(np.uint8)
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    full = np.zeros_like(m)
    cv2.drawContours(full, cs, -1, 255, -1)
    return np.dstack([a, cv2.GaussianBlur(full, (3, 3), 0.7)])


def rows_of(alpha, rows):
    """Cut heights: the emptiest line near each even division."""
    H = alpha.shape[0]
    fill = (alpha > 40).sum(axis=1)
    cuts = [0]
    for r in range(1, rows):
        lo, hi = int((r - 0.28) * H / rows), int((r + 0.28) * H / rows)
        empty = np.nonzero(fill[lo:hi] == fill[lo:hi].min())[0] + lo
        cuts.append(int(empty[np.argmin(abs(empty - r * H / rows))]))
    return cuts + [H]


def main():
    frames = {}
    for batch, (cols, rows, names) in SHEETS.items():
        name_ = f'town{batch}'
        if batch in ON_BLACK:
            a = glow_alpha(name_)
        else:
            a = keyed(np.array(Image.open(f'{ART}/{name_}.jpg').convert('RGB')))
        cuts = rows_of(a[..., 3], rows)
        cw = a.shape[1] / cols
        for r, (name, size, side, anchor, still) in enumerate(names):
            sheet = solid_on_black(name_) if name == 'leaf' else a
            cells = [sheet[cuts[r]:cuts[r + 1], round(i * cw):round((i + 1) * cw)] for i in range(cols)]
            boxes = [Image.fromarray(c[..., 3]).point(lambda v: 255 if v > 24 else 0).getbbox() for c in cells]
            x0, y0, x1, y1 = boxes[0]
            k = size / UNIT / ((x1 - x0) if side == 'w' else (y1 - y0))
            px, py = (x0 + x1) / 2, {'mid': (y0 + y1) / 2, 'foot': y1, 'top': y0}[anchor]
            for i, (cell, box) in enumerate(zip(cells, boxes)):
                dx = dy = 0
                if still and i:
                    w, h = x1 - x0, y1 - y0
                    tx0, ty0 = x0 + int(still[0] * w), y0 + int(still[1] * h)
                    tpl = cells[0][ty0:y0 + int(still[3] * h), tx0:x0 + int(still[2] * w), 3].astype(np.float32)
                    pad = 40
                    field = np.pad(cell[..., 3].astype(np.float32), pad + max(tpl.shape))
                    base = pad + max(tpl.shape)
                    win = field[base + ty0 - pad:base + ty0 + pad + tpl.shape[0], base + tx0 - pad:base + tx0 + pad + tpl.shape[1]]
                    score = cv2.matchTemplate(win, tpl, cv2.TM_SQDIFF)
                    at = cv2.minMaxLoc(score)[2]
                    dx, dy = at[0] - pad, at[1] - pad
                elif anchor == 'mid' and name in ('butterfly', 'leaf', 'crawler'):
                    dx, dy = (box[0] + box[2]) / 2 - px, (box[1] + box[3]) / 2 - py
                img = Image.fromarray(cell[box[1]:box[3], box[0]:box[2]])
                if name in ('lamp', 'laundry', 'eggsac', 'dangler'):      # pink left in thin rope, silk and lamp glow
                    img = unpink(img)
                if name in ('lamp', 'torch'):      # the halo was painted over magenta: turn what is left of the pink to candle light
                    p = np.array(img).astype(int)
                    pink = (p[..., 0] > 120) & (p[..., 2] > p[..., 1] - 12) & (p[..., 0] > p[..., 1] + 20)
                    p[..., 1][pink] = (p[..., 0][pink] * 0.74).astype(int)
                    p[..., 2][pink] = (p[..., 0][pink] * 0.34).astype(int)
                    img = Image.fromarray(p.astype(np.uint8))
                im = scaled(img, k)
                frames[f'{name}{i}'] = (im, (px + dx - box[0]) * k, (py + dy - box[1]) * k)
    pack(OUT, frames, UNIT, max_w=2048)
    print(len(frames), 'ambient frames')


if __name__ == '__main__':
    main()
