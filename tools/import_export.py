#!/usr/bin/env python3
"""Add frames from an animation editor gear export to that item's atlas in www/img/sprites/.

    python3 tools/import_export.py <editor repo>/exports/<folder> gear_<item id>

Run it once per animation: frames are merged by name (idle_0, run_2 ...), newer ones replacing older ones.
Export the gear layers only, with the Player layer hidden or deleted and nothing on it moved off the body.
"""
import json, os, sys
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'www', 'img', 'sprites')


def crops(folder, name):
    data = json.load(open(f'{folder}/{name}.json'))
    sheet = Image.open(f'{folder}/{name}.png').convert('RGBA')
    return data['unit'], {k: (f, sheet.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h']))) for k, f in data['frames'].items()}


def main(folder, name):
    unit, new = crops(folder, os.path.basename(folder.rstrip('/')))
    frames = crops(OUT, name)[1] if os.path.exists(f'{OUT}/{name}.json') else {}
    frames.update(new)
    x = y = row = width = 0
    for f, im in frames.values():
        if x and x + im.width > 2048:
            x, y, row = 0, y + row + 2, 0
        f.update(x=x, y=y)
        x += im.width + 2
        row, width = max(row, im.height), max(width, x)
    sheet = Image.new('RGBA', (width, y + row))
    for f, im in frames.values():
        sheet.paste(im, (f['x'], f['y']))
    sheet.save(f'{OUT}/{name}.png', optimize=True)
    json.dump(dict(image=f'{name}.png', unit=unit, frames={k: f for k, (f, _) in frames.items()}, anims={}),
              open(f'{OUT}/{name}.json', 'w'), separators=(',', ':'))
    print(name, 'now has', len(frames), 'frames')


if __name__ == '__main__':
    main(*sys.argv[1:])
