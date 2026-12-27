#!/usr/bin/env python3
"""Bring a sprite export from aethergrind_animation_editor into www/img/sprites/.

    python3 tools/import_export.py <editor repo>/exports/<body> <name> [<editor repo>/exports/<gear> <name>]

The first export is a body variant: it is lined up with the same frames of the hero atlas (feet stay on the ground)
and takes over their hand / head points. A gear export drawn over that body gets the same correction.
"""
import json, os, sys
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'www', 'img', 'sprites')


def load(folder):
    n = os.path.basename(folder.rstrip('/'))
    return json.load(open(f'{folder}/{n}.json')), Image.open(f'{folder}/{n}.png').convert('RGBA')


def place(img, f):
    c = Image.new('RGBA', (400, 400))
    c.alpha_composite(img.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h'])), (200 - round(f['ax']), 300 - round(f['ay'])))
    return np.array(c).astype(int)


def offset(a, b):   # shift of b that best matches a, judged on the lower body (the part variants keep)
    return min((np.abs(np.roll(b, (dy, dx), (0, 1))[250:310] - a[250:310]).mean(), dx, dy) for dx in range(-8, 9) for dy in range(-8, 9))[1:]


def save(data, img, name):
    data['image'] = name + '.png'
    img.save(f'{OUT}/{name}.png', optimize=True)
    json.dump(data, open(f'{OUT}/{name}.json', 'w'), separators=(',', ':'))


def main(args):
    hero = json.load(open(f'{OUT}/hero.json'))
    sheet = Image.open(f'{OUT}/hero.png').convert('RGBA')
    body, body_img = load(args[0])
    shifts = {}
    for key, f in body['frames'].items():
        h = hero['frames'][key]
        dx, dy = shifts[key] = offset(place(sheet, h), place(body_img, f))
        f['ax'] -= dx
        f['ay'] -= dy
        f.update({p: h[p] for p in ('hand', 'hand2', 'head', 'tip', 'px_h') if p in h})
        print(key, 'shift', (dx, dy))
    save(body, body_img, args[1])
    if len(args) > 2:
        gear, gear_img = load(args[2])
        for key, f in gear['frames'].items():
            dx, dy = shifts[key]
            f['ax'] -= dx
            f['ay'] -= dy
        save(gear, gear_img, args[3])


if __name__ == '__main__':
    main(sys.argv[1:])
