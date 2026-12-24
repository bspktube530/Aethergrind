#!/usr/bin/env python3
"""Cut an AI-generated sprite sheet into a packed atlas (PNG + JSON) for the game.

    python3 tools/slice_sheet.py tools/sheets/hero.json

The config (see tools/sheets/hero.json and docs/SPRITES.md) says where each frame is on the sheet,
what to erase (weapons the game draws itself, baked-in props, ...), where the hands/tips/head are,
and how to normalise the size.  Output goes to www/img/sprites/<name>.png and <name>.json.
Sheets must already have a transparent background (alpha channel).
"""
import json, sys, os
import numpy as np
from PIL import Image
import cv2

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'www', 'img', 'sprites')


def erase(arr, ox, oy, rules):
    """rules: [{rect:[x0,y0,x1,y1] in SHEET coords, mode: all|blue|green|light}] -> alpha=0 inside."""
    h, w = arr.shape[:2]
    for r in rules:
        x0, y0, x1, y1 = r['rect']
        x0, x1, y0, y1 = max(0, x0 - ox), min(w, x1 - ox), max(0, y0 - oy), min(h, y1 - oy)
        if x1 <= x0 or y1 <= y0:
            continue
        sub = arr[y0:y1, x0:x1]
        R, G, B = sub[..., 0].astype(int), sub[..., 1].astype(int), sub[..., 2].astype(int)
        mode = r.get('mode', 'all')
        if mode == 'all':
            m = np.ones(R.shape, bool)
        elif mode == 'blue':
            m = (B >= 175) & (B > R + 10)
        elif mode == 'green':
            m = (G > R + 30) & (G > B + 30)
        elif mode == 'light':
            m = (R + G + B) > 560
        else:
            raise SystemExit('unknown erase mode ' + mode)
        sub[..., 3][m] = 0


def drop_strays(arr):
    """Remove slivers of neighbouring frames: any blob touching the crop edge that is not the main figure."""
    m = (arr[..., 3] > 8).astype(np.uint8)
    d = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(d)
    if n <= 2:
        return
    main = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    h, w = m.shape
    for i in range(1, n):
        if i == main:
            continue
        x, y, bw, bh, area = st[i]
        if x <= 1 or x + bw >= w - 1 or y <= 1 or area < 500:
            arr[..., 3][lab == i] = 0


def hair_mask(arr):
    R, G, B = arr[..., 0].astype(int), arr[..., 1].astype(int), arr[..., 2].astype(int)
    return (arr[..., 3] > 200) & (R > 85) & (R < 190) & (G > 38) & (G < 108) & (B < 72) & (R - G >= 35) & (R - B >= 60) & (G > B)


MASKS = {}   # blob name -> boolean mask (frame boxes may overlap, a mask keeps only this frame's own pixels)


def find_frames(sheet, cfg):
    """Yield (name, box, band) for every frame described by the config."""
    out = []
    for band in cfg.get('bands', []):
        y0, y1 = band['y']
        cuts = [0] + band['cuts'] + [sheet.shape[1]]
        for i, name in enumerate(band['frames']):
            out.append((name, [cuts[i], y0, cuts[i + 1], y1], band))
    if 'auto' in cfg:   # connected blobs in reading order
        a = cfg['auto']
        m = (sheet[..., 3] > 40).astype(np.uint8)
        if 'rect' in a:   # only look inside this region of the sheet
            rx0, ry0, rx1, ry1 = a['rect']; keep = np.zeros_like(m); keep[ry0:ry1, rx0:rx1] = 1; m = m * keep
        k = a.get('dilate', 9)
        d = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
        n, lab, st, _ = cv2.connectedComponentsWithStats(d)
        ids = [i for i in range(1, n) if st[i][4] >= a.get('min_area', 400)]
        blobs = [(int(st[i][1]), int(st[i][0]), int(st[i][2]), int(st[i][3]), i) for i in ids]
        rowh = a.get('row_height', 250)
        blobs.sort(key=lambda b: (round((b[0] + b[3] / 2) / rowh), b[1]))
        shared = {k2: v for k2, v in a.get('band', {}).items()}
        for (y, x, w, h, i), name in zip(blobs, a['names']):
            out.append((name, [x, y, x + w, y + h], shared))
            if a.get('mask'): MASKS[name] = (lab[y:y + h, x:x + w] == i)
        if len(blobs) != len(a['names']):
            print('WARNING: auto found %d blobs for %d names' % (len(blobs), len(a['names'])))
    for name, box in cfg.get('boxes', {}).items():
        out.append((name, box, {}))
    return out


def main(path):
    cfg = json.load(open(path))
    sheet = np.array(Image.open(os.path.join(ROOT, cfg['sheet'])).convert('RGBA'))
    erase_rules = cfg.get('erase', {})
    frames = [f for f in find_frames(sheet, cfg) if not f[0].startswith('_')]   # names starting with _ are skipped
    raw = {}
    for name, box, band in frames:
        x0, y0, x1, y1 = box
        crop = sheet[y0:y1, x0:x1].copy()
        if name in MASKS: crop[~MASKS[name]] = 0
        erase(crop, x0, y0, erase_rules.get(name, []))
        drop_strays(crop)
        al = crop[..., 3]
        ys, xs = np.where(al > 8)
        if not len(xs):
            print('empty frame', name); continue
        raw[name] = dict(crop=crop, box=box, band=band)

    # per-band size normalisation: match the median hair width to the reference band
    for name, r in raw.items():
        hm = hair_mask(r['crop'])
        oy_, ox_ = np.where(r['crop'][..., 3] > 200)
        hm[int(oy_.min() + (oy_.max() - oy_.min()) * 0.5):] = False    # hair is in the top half; boots are brown too
        hm = cv2.morphologyEx(hm.astype(np.uint8), cv2.MORPH_OPEN, np.ones((9, 9), np.uint8)).astype(bool)   # drops thin brown tool handles and rods
        ys, xs = np.where(hm)
        r['hair'] = (xs.min() + r['box'][0], xs.max() + r['box'][0], ys.min() + r['box'][1], ys.max() + r['box'][1]) if len(xs) > 60 else None
    bands = {}
    for name, r in raw.items():
        bands.setdefault(id(r['band']), []).append(name)
    ref_w = cfg.get('hairWidth')
    scale_of = {}
    for bid, names in bands.items():
        band = raw[names[0]]['band']
        ws = [raw[n]['hair'][1] - raw[n]['hair'][0] for n in names if raw[n]['hair']]
        s = band.get('scale', 1.0)
        if band.get('norm') and ws:
            med = float(np.median(ws))
            if ref_w is None:
                ref_w = med
            s *= max(0.8, min(1.25, ref_w / med))
        for n in names:
            scale_of[n] = s * cfg.get('scale', 1.0) * cfg.get('frameScale', {}).get(n, 1.0)

    print('hairWidth ref:', ref_w)
    # baseline per band = lowest opaque pixel of the band (ground), unless overridden
    base = {}
    for bid, names in bands.items():
        bot = []
        for n in names:
            r = raw[n]; ys, xs = np.where(r['crop'][..., 3] > 200)
            if len(ys): bot.append(ys.max() + r['box'][1])
        band = raw[names[0]]['band']
        base[bid] = band.get('baseline', max(bot) if bot else 0)

    packed, meta = [], {}
    for name, r in raw.items():
        s = scale_of.get(name, cfg.get('scale', 1.0))
        x0, y0 = r['box'][0], r['box'][1]
        crop = r['crop']
        al = crop[..., 3]
        ys, xs = np.where(al > 200)
        cx = xs.mean() + x0 if not cfg.get('anchorX', {}).get(name) else cfg['anchorX'][name]
        bl = cfg.get('baseline', {}).get(name, base.get(id(r['band']), ys.max() + y0))
        ty, tx = np.where(al > 8)
        bx0, bx1, by0, by1 = tx.min(), tx.max() + 1, ty.min(), ty.max() + 1
        im = Image.fromarray(crop[by0:by1, bx0:bx1])
        nw, nh = max(1, round(im.width * s)), max(1, round(im.height * s))
        im = im.resize((nw, nh), Image.LANCZOS)
        # anchor in sheet coords -> frame coords
        axs, ays = (cx - (x0 + bx0)) * s, (bl - (y0 + by0)) * s
        m = dict(w=nw, h=nh, ax=round(axs, 2), ay=round(ays, 2))
        def rel(p):
            return [round((p[0] - cx) * s, 2), round((p[1] - bl) * s, 2)]
        if name in cfg.get('hands', {}): m['hand'] = rel(cfg['hands'][name])
        if name in cfg.get('hands2', {}): m['hand2'] = rel(cfg['hands2'][name])
        if name in cfg.get('tips', {}): m['tip'] = rel(cfg['tips'][name])
        if name in cfg.get('heads', {}):   # explicit head box [cx, cy, w, h] in sheet px (for art without painted-hair detection)
            hb = cfg['heads'][name]; m['head'] = rel(hb[:2]) + [round(hb[2] * s, 2), round(hb[3] * s, 2)]
        elif r['hair']:
            hx0, hx1, hy0, hy1 = r['hair']
            c2 = rel([(hx0 + hx1) / 2, (hy0 + hy1) / 2])
            m['head'] = c2 + [round((hx1 - hx0) * s, 2), round((hy1 - hy0) * s, 2)]
        m['px_h'] = round((ys.max() - ys.min()) * s, 2)
        packed.append((name, im)); meta[name] = m

    # shelf packing
    W = 2048; x = y = rowh = 0; pad = 2
    for name, im in packed:
        if x + im.width + pad > W: x = 0; y += rowh + pad; rowh = 0
        meta[name].update(x=x, y=y); x += im.width + pad; rowh = max(rowh, im.height)
    H = y + rowh + pad
    atlas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for name, im in packed:
        atlas.paste(im, (meta[name]['x'], meta[name]['y']))
    ref = cfg.get('refFrame')
    unit = cfg.get('unitHeight', 74) / meta[ref]['px_h'] if ref else cfg.get('unit', 1)
    os.makedirs(OUT, exist_ok=True)
    nm = cfg['name']
    atlas.save(os.path.join(OUT, nm + '.png'), optimize=True)
    data = dict(image=nm + '.png', unit=round(unit, 5), frames=meta, anims=cfg.get('anims', {}))
    json.dump(data, open(os.path.join(OUT, nm + '.json'), 'w'), separators=(',', ':'))
    print('%s: %d frames, atlas %dx%d, unit %.4f units/px' % (nm, len(meta), W, H, unit))


if __name__ == '__main__':
    main(sys.argv[1])
