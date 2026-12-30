#!/usr/bin/env python3
"""Build the run cycle (hero_run.png/.json and its body parts mask) from batch 1 of the generated sheets.

The 8 drawings are played in sheet order. They are scaled so the head matches the idle frames, each row's lowest
foot is the ground, and the body parts are read from the flat colours (shirt, pants, boots, hair and skin).
"""
import json, os
import numpy as np, cv2
from PIL import Image
from chroma import cells

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = f'{ROOT}/www/img/sprites'
HEAD_X = 7   # where the head sits in front of the feet anchor
# (near fist, far fist) centre of each frame, in sheet pixels
FISTS = [((215, 240), (128, 232)), ((470, 245), (547, 247)), ((875, 208), (815, 205)), ((1222, 215), (1138, 207)),
         ((215, 620), (128, 603)), ((548, 625), (470, 600)), ((875, 585), (815, 582)), ((1225, 610), (1137, 591))]
FIST_R = 20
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
    near_fist = comp[(xx - fists[0][0]) ** 2 + (yy - fists[0][1]) ** 2 < FIST_R ** 2]
    near_arm = int(np.bincount(near_fist[near_fist > 0]).argmax())   # the patch of skin the near fist belongs to
    for i in range(1, n):
        m = comp == i
        if stats[i, 4] < 60:   # soft specks along an outline, not a boot: they go with whatever is closest
            continue
        if i == head or cen[i][1] < neck:
            lab[m] = HEAD
        else:
            skin = (r[m] > 200).mean() > 0.5
            lab[m] = ARMS if skin else BOOTS
            if skin:
                for k, (fx, fy) in enumerate(fists):
                    if k and i == near_arm:   # the far fist's circle reaches the near elbow: that is not a hand
                        continue
                    lab[m & ((xx - fx) ** 2 + (yy - fy) ** 2 < FIST_R ** 2)] = HANDS
    # the near sleeve is the left of the two patches of lit shirt: it stays with the arm, like on the other frames
    nt, cloth, st, cen_t = cv2.connectedComponentsWithStats((teal & (g > 85)).astype(np.uint8), connectivity=4)
    patches = [i for i in range(1, nt) if st[i, 4] > 120]
    sleeve = min(patches, key=lambda i: cen_t[i][0]) if len(patches) > 1 else -1
    lit = np.isin(cloth, patches)
    if not lit.any():
        return spread(np.maximum(lab, 0), seen)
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
    got = cells(1)
    idle = json.load(open(f'{OUT}/hero.json'))['frames']['idle_0']
    found, heads = [], []
    for k, (img, (X, Y, X1, Y1)) in enumerate(got):
        a = np.array(img)
        fists = [(fx - X, fy - Y) for fx, fy in FISTS[k]]
        p = parts(a, fists)
        cols = np.nonzero((p == HEAD).any(axis=0))[0]
        heads.append(cols[-1] - cols[0])
        found.append((a, p, fists))
    # match the hair width of the standing hero, so the run needs no resizing
    scale = float(idle['head'][2] / 0.85 / np.median(heads))
    ground = [max(got[i][1][3] for i in range(r * 4, r * 4 + 4)) for r in (0, 1)]
    frames, cells_, x = {}, [], 0
    for k, (a, p, fists) in enumerate(found):
        Y = got[k][1][1]
        H, W = a.shape[:2]
        w, h = round(W * scale), round(H * scale)
        img = Image.fromarray(a).convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA')
        mask = cv2.resize(p.astype(np.uint8), (w, h), interpolation=cv2.INTER_NEAREST).astype(int)
        mask = spread(mask, np.array(img)[..., 3] > 0)
        mask[mask == ARMS] = 0
        # the head box: from the hair, which is the widest part of the upper body
        top = np.nonzero((p == HEAD).any(axis=0))[0]
        rows = np.nonzero((p == HEAD).any(axis=1))[0]
        cx, cy = (top[0] + top[-1]) / 2 * scale, (rows[0] + rows[-1]) / 2 * scale
        ax, ay = round(float(cx) - HEAD_X, 2), round(float((ground[k // 4] - Y) * scale - 1), 2)
        hand, hand2 = ([round(fx * scale - ax, 2), round(fy * scale - ay, 2)] for fx, fy in fists)
        head = [HEAD_X, round(float(cy) - ay - 8, 2), round(float(top[-1] - top[0]) * scale * 0.85, 2), 50]
        frames[f'sprint_{k}'] = dict(x=x, y=0, w=w, h=h, ax=ax, ay=ay, hand=hand, hand2=hand2, head=head, px_h=h - 3)
        cells_.append((x, img, mask))
        x += w + 2
    height = max(f['h'] for f in frames.values())
    sheet = Image.new('RGBA', (x, height))
    masks = np.zeros((height, x, 4), np.uint8)
    for x0, img, mask in cells_:
        sheet.paste(img, (x0, 0))
        area = masks[:mask.shape[0], x0:x0 + mask.shape[1]]
        area[mask > 0] = (0, 0, 0, 255)
        area[..., 0][mask > 0] = mask[mask > 0] * 40
    sheet.save(f'{OUT}/hero_run.png', optimize=True)
    Image.fromarray(masks).save(f'{OUT}/hero_run_parts_mask.png', optimize=True)
    json.dump(dict(image='hero_run.png', unit=0.44646, frames=frames, anims={'run': {'frames': list(frames), 'ms': 70}}),
              open(f'{OUT}/hero_run.json', 'w'), separators=(',', ':'))
    print(len(frames), 'run frames,', sheet.size)


if __name__ == '__main__':
    main()
