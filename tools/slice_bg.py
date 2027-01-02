#!/usr/bin/env python3
"""Painted backgrounds (bg73..104.jpg: sky, far, middle and ground for each area in turn) -> www/img/bg/*.webp."""
import os
import cv2
import numpy as np
from PIL import Image
from chroma import ART

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'www', 'img', 'bg')
AREAS = ['town', 'forest', 'nest', 'arena', 'frontier', 'pit', 'bog', 'warcamp']
LAYERS = ['sky', 'far', 'mid', 'ground']
PERIOD = 672        # the ground drawings repeat exactly every half sheet
HAZE = {'town_mid': ((190, 225, 245), 0.16), 'forest_mid': ((200, 232, 205), 0.22),
        'pit_mid': ((225, 185, 140), 0.14), 'bog_mid': ((195, 210, 198), 0.24)}   # keeps the characters readable


def unmix(a):
    """Take out a flat magenta or green background pixel by pixel, so webs and leaf edges stay soft."""
    a = a.astype(float)
    bg = np.median(a[:6].reshape(-1, 3), axis=0)
    green = bg[1] > 180
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    spill = g - np.maximum(r, b) if green else np.minimum(r, b) - g
    full = bg[1] - max(bg[0], bg[2]) if green else min(bg[0], bg[2]) - bg[1]
    alpha = np.clip(1 - (spill - 35) / (full - 45), 0, 1)
    alpha[alpha < 0.1] = 0
    alpha[alpha > 0.93] = 1
    fg = np.clip((a - (1 - alpha[..., None]) * bg) / np.maximum(alpha[..., None], 0.1), 0, 255)
    alpha = cv2.erode(alpha, np.ones((3, 3)))
    edge = cv2.erode(alpha, np.ones((7, 7))) < 1        # the soft pixels and the few just inside them
    if green:
        fg[..., 1][edge] = np.minimum(fg[..., 1], np.maximum(fg[..., 0], fg[..., 2]))[edge]
    else:
        over = np.clip(np.minimum(fg[..., 0], fg[..., 2]) - fg[..., 1] + 4, 0, 255) * edge
        fg[..., 0] -= over
        fg[..., 2] -= over
    return np.dstack([fg, alpha * 255]).astype(np.uint8)


def main():
    os.makedirs(OUT, exist_ok=True)
    for i, area in enumerate(AREAS):
        for j, layer in enumerate(LAYERS):
            src = f'{ART}/bg{73 + i * 4 + j}.jpg'
            if not os.path.exists(src):
                continue
            a = np.array(Image.open(src).convert('RGB'))
            name = f'{area}_{layer}'
            if layer == 'sky':
                Image.fromarray(a).save(f'{OUT}/{name}.webp', quality=86)
                continue
            out = unmix(a)
            if layer == 'ground':
                out = out[:, :PERIOD]
            rows = np.nonzero(out[..., 3].max(axis=1) > 40)[0]
            out = out[rows[0]:]                 # cut the empty top
            if name in HAZE:
                colour, k = HAZE[name]
                out = out.copy()
                out[..., :3] = (out[..., :3] * (1 - k) + np.array(colour) * k).astype(np.uint8)
            Image.fromarray(out).save(f'{OUT}/{name}.webp', quality=88, method=6)
            print(name, out.shape[1], out.shape[0], 'from row', rows[0])


if __name__ == '__main__':
    main()
