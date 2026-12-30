"""Cut the drawings out of a generated sheet: flat magenta or green background, drawings on a grid."""
import numpy as np, cv2
from PIL import Image

ART = __file__.rsplit('/', 1)[0] + '/art/batches'


def key(batch):
    """The sheet as RGBA with the background (and its coloured fringe) removed."""
    a = np.array(Image.open(f'{ART}/batch{batch:02d}.jpg' if isinstance(batch, int) else f'{ART}/{batch}.jpg').convert('RGB')).astype(int)
    bg = np.median(np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3)]), axis=0)
    green = bg[1] > 180
    dist = np.sqrt(((a - bg) ** 2).sum(axis=2))
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    # "how much of the key colour": also catches shaded or compressed background and faint grid lines
    spill = g - np.maximum(r, b) if green else np.minimum(r, b) - g
    gone = (dist < 100) | (spill > (60 if batch == 8 else 120))   # batch 8 is a screenshot with softer gaps
    alpha = np.where(gone, 0, 255).astype(np.uint8)
    edge = cv2.dilate(gone.astype(np.uint8), np.ones((7, 7), np.uint8)).astype(bool) & ~gone
    alpha[edge & (spill > 50)] = 0
    edge &= alpha > 0
    fix = edge & (spill > 0)
    out = a.copy()
    if green:
        out[..., 1][fix] = np.maximum(r, b)[fix]
    else:
        out[..., 0][fix] -= spill[fix]
        out[..., 2][fix] -= spill[fix]
    alpha = cv2.GaussianBlur(cv2.erode(alpha, np.ones((2, 2), np.uint8)), (3, 3), 0.6)
    return np.dstack([np.clip(out, 0, 255).astype(np.uint8), alpha])


def cells(batch, cols=4, rows=2, min_area=60):
    """One (image, box) per grid cell, row by row. A drawing belongs to the cell its middle is in,
    so a piece that pokes over a cell edge stays whole. box = (x0, y0, x1, y1) in sheet pixels."""
    a = batch if isinstance(batch, np.ndarray) else key(batch)
    H, W = a.shape[:2]
    n, lab, stats, cen = cv2.connectedComponentsWithStats((a[..., 3] > 40).astype(np.uint8))
    own = [[] for _ in range(cols * rows)]
    for i in range(1, n):
        x, y, w, h, area = stats[i]
        if area < min_area or w > W * 0.6 or h > H * 0.8:   # specks and grid lines
            continue
        if min(w, h) < 6 and max(w, h) > 60:
            continue
        cx, cy = cen[i]
        own[min(rows - 1, int(cy * rows / H)) * cols + min(cols - 1, int(cx * cols / W))].append(i)
    out = []
    for ids in own:
        if not ids:
            out.append(None)
            continue
        m = np.isin(lab, ids)
        soft = cv2.dilate(m.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
        ys, xs = np.nonzero(soft & (a[..., 3] > 0))
        box = (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)
        img = a[box[1]:box[3], box[0]:box[2]].copy()
        img[~soft[box[1]:box[3], box[0]:box[2]], 3] = 0
        out.append((Image.fromarray(img), box))
    return out


def scaled(img, k):
    size = (max(1, round(img.width * k)), max(1, round(img.height * k)))
    return img.convert('RGBa').resize(size, Image.LANCZOS).convert('RGBA')


def pack(path, frames, unit, max_w=2048, **extra):
    """frames: name -> (image, anchor x, anchor y[, more fields]). Writes path.png and path.json."""
    import json, os
    x = y = shelf = width = 0
    spots = {}
    for name, fr in frames.items():
        im = fr[0]
        if x + im.width > max_w:
            x, y, shelf = 0, y + shelf + 2, 0
        spots[name] = (x, y)
        x += im.width + 2
        shelf, width = max(shelf, im.height), max(width, x)
    sheet = Image.new('RGBA', (width, y + shelf))
    meta = {}
    for name, fr in frames.items():
        im, ax, ay = fr[:3]
        px, py = spots[name]
        sheet.paste(im, (px, py))
        meta[name] = dict(x=px, y=py, w=im.width, h=im.height, ax=round(ax, 2), ay=round(ay, 2), **(fr[3] if len(fr) > 3 else {}))
    sheet.save(f'{path}.png', optimize=True)
    json.dump(dict(image=f'{os.path.basename(path)}.png', unit=round(unit, 5), frames=meta, anims=extra.pop('anims', {}), **extra),
              open(f'{path}.json', 'w'), separators=(',', ':'))
