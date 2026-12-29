#!/usr/bin/env python3
"""Build the run cycle (hero_run.png/.json and its body parts mask) from the drawn sheet tools/art/run_cycle.png.

The sheet is 2 rows of 5. It is scaled so the head matches the idle frames, each row's lowest foot is the
ground, and the body parts are read from the flat colours (shirt, pants, boots, hair and skin).
"""
import json, os
import numpy as np, cv2
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = f'{ROOT}/www/img/sprites'
SCALE, HEAD_X = 0.36, 7   # sheet px per drawn px; where the head sits in front of the feet anchor
# (near fist, far fist) centre of each frame, in drawn pixels
FISTS = [((93, 325), (215, 323)), ((397, 325), (525, 298)), ((705, 300), (822, 278)), ((978, 318), (1138, 295)), ((1285, 335), (1413, 347)),
         ((95, 828), (195, 803)), ((405, 836), (533, 798)), ((708, 808), (838, 792)), ((1022, 833), (1112, 832)), ((1358, 860), (1410, 843))]
# the drawings in running order (numbered row by row): land, stance, push off, knee drive, flight
ORDER = [3, 4, 9, 8, 5, 0, 1, 6, 7, 2]
FIST_R = 27
ARMS = 6   # kept: only used while building, it is left out of the mask
HEAD, CHEST, LEGS, BOOTS, HANDS = 1, 2, 3, 4, 5


def parts(a, fists):
    """Part number of every pixel of one frame (0 = arms, always kept)."""
    r, g, b = (a[..., i].astype(int) for i in range(3))
    seen = a[..., 3] > 0
    dark = np.maximum(np.maximum(r, g), b) < 45
    teal = seen & ~dark & (b > r + 25) & (g > r + 20)
    grey = seen & ~dark & ~teal & (abs(r - g) < 25) & (b >= r - 5) & (r < 130)
    warm = seen & ~dark & ~teal & ~grey
    lab = np.full(r.shape, -1)
    lab[teal], lab[grey] = CHEST, LEGS
    n, comp, stats, cen = cv2.connectedComponentsWithStats(warm.astype(np.uint8), connectivity=4)
    head = 1 + int(np.argmax(stats[1:, 4]))
    neck = np.nonzero(teal)[0].min() + 12
    yy, xx = np.mgrid[:r.shape[0], :r.shape[1]]
    for i in range(1, n):
        m = comp == i
        if i == head or cen[i][1] < neck:
            lab[m] = HEAD
        else:
            skin = (r[m] > 200).mean() > 0.5
            lab[m] = ARMS if skin else BOOTS
            if skin:
                for fx, fy in fists:
                    lab[m & ((xx - fx) ** 2 + (yy - fy) ** 2 < FIST_R ** 2)] = HANDS
    # the near sleeve is the left of the two patches of lit shirt: it stays with the arm, like on the other frames
    nt, cloth, st, cen_t = cv2.connectedComponentsWithStats((teal & (g > 85)).astype(np.uint8), connectivity=4)
    patches = [i for i in range(1, nt) if st[i, 4] > 250]
    assert len(patches) == 2, len(patches)
    sleeve = min(patches, key=lambda i: cen_t[i][0])
    lit = np.isin(cloth, patches)
    _, near = cv2.distanceTransformWithLabels((~lit).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    owner = np.zeros(near.max() + 1, int)
    owner[near[lit]] = cloth[lit]
    lab[teal & (owner[near] == sleeve)] = ARMS
    return spread(np.maximum(lab, 0), seen)   # outlines go with whatever coloured part is closest


def spread(values, seen):
    """Give every seen pixel without a value the closest one (soft edges created by scaling down)."""
    known = values > 0
    _, near = cv2.distanceTransformWithLabels((~known).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    lookup = np.zeros(near.max() + 1, int)
    lookup[near[known]] = values[known]
    return np.where(seen, lookup[near], 0)


def main():
    art = np.array(Image.open(f'{ROOT}/tools/art/run_cycle.png').convert('RGBA'))
    solid = (art[..., 3] > 200).astype(np.uint8)
    art[~cv2.dilate(solid, np.ones((5, 5), np.uint8)).astype(bool), 3] = 0   # drop the glow around the drawing
    n, lab, stats, cen = cv2.connectedComponentsWithStats((art[..., 3] > 0).astype(np.uint8))
    ids = sorted((i for i in range(1, n) if stats[i, 4] > 5000), key=lambda i: (cen[i][1] > 512, cen[i][0]))
    assert len(ids) == 10, len(ids)
    ground = [max(stats[i, 1] + stats[i, 3] for i in ids[r * 5:r * 5 + 5]) for r in (0, 1)]
    frames, cells, x = {}, [], 0
    for n_, k in enumerate(ORDER):
        i = ids[k]
        X, Y, W, H = (int(v) for v in stats[i, :4])
        a = art[Y:Y + H, X:X + W].copy()
        a[lab[Y:Y + H, X:X + W] != i] = 0
        fists = [(fx - X, fy - Y) for fx, fy in FISTS[k]]
        p = parts(a, fists)
        w, h = round(W * SCALE), round(H * SCALE)
        img = Image.fromarray(a).convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA')
        mask = cv2.resize(p.astype(np.uint8), (w, h), interpolation=cv2.INTER_NEAREST).astype(int)
        mask = spread(mask, np.array(img)[..., 3] > 0)
        mask[mask == ARMS] = 0
        # the head box: from the hair, which is the widest part of the upper body
        top = np.nonzero((p == HEAD).any(axis=0))[0]
        rows = np.nonzero((p == HEAD).any(axis=1))[0]
        cx, cy = (top[0] + top[-1]) / 2 * SCALE, (rows[0] + rows[-1]) / 2 * SCALE
        ax, ay = round(float(cx) - HEAD_X, 2), round(float((ground[k // 5] - Y) * SCALE - 1), 2)
        hand, hand2 = ([round(fx * SCALE - ax, 2), round(fy * SCALE - ay, 2)] for fx, fy in fists)
        head = [HEAD_X, round(float(cy) - ay - 8, 2), round(float(top[-1] - top[0]) * SCALE * 0.85, 2), 50]
        frames[f'sprint_{n_}'] = dict(x=x, y=0, w=w, h=h, ax=ax, ay=ay, hand=hand, hand2=hand2, head=head, px_h=h - 3)
        cells.append((x, img, mask))
        x += w + 2
    height = max(f['h'] for f in frames.values())
    sheet = Image.new('RGBA', (x, height))
    masks = np.zeros((height, x, 4), np.uint8)
    for x0, img, mask in cells:
        sheet.paste(img, (x0, 0))
        area = masks[:mask.shape[0], x0:x0 + mask.shape[1]]
        area[mask > 0] = (0, 0, 0, 255)
        area[..., 0][mask > 0] = mask[mask > 0] * 40
    sheet.save(f'{OUT}/hero_run.png', optimize=True)
    Image.fromarray(masks).save(f'{OUT}/hero_run_parts_mask.png', optimize=True)
    json.dump(dict(image='hero_run.png', unit=0.44646, frames=frames, anims={'run': {'frames': list(frames), 'ms': 55}}),
              open(f'{OUT}/hero_run.json', 'w'), separators=(',', ':'))
    print(len(frames), 'run frames,', sheet.size)


if __name__ == '__main__':
    main()
