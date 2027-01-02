#!/usr/bin/env python3
"""Give every painted armour set the placement the user made for the Brood set in the animation editor.

    python3 tools/place_gear.py <editor repo>/exports idle [more animations ...]

Reads player_<anim>_brood{helm,body,legs,boots,gloves}/layers.json and writes www/img/sprites/gear_<item id>.{png,json}.
The Brood pieces are the user's own pixels. The other sets use their art from armor_melee, lined up with the
Brood art, trimmed where the boot starts, and drawn with the same position, size and rotation. Gloves come from the editor's gloves sheet, where the same
number is the same pose in every set, so only the set name is swapped.
Always pass every finished animation: the atlases are rebuilt from scratch.
The ranger and mage chests, gloves, trousers and boots also get their run frames here (run_chests, run_gloves, run_pants, run_boots).
"""
import json, math, os, sys
import numpy as np, cv2
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = f'{ROOT}/www/img/sprites'
SHEET = Image.open(f'{OUT}/armor_melee.png').convert('RGBA')
FRAMES = json.load(open(f'{OUT}/armor_melee.json'))['frames']
UNIT = 0.44646
# The ranged and magic sets come from their own sheet (tools/slice_batches.py): join it on below the melee one.
STYLES = Image.open(f'{OUT}/armor_styles.png').convert('RGBA')
both = Image.new('RGBA', (max(SHEET.width, STYLES.width), SHEET.height + STYLES.height))
both.paste(SHEET, (0, 0))
both.paste(STYLES, (0, SHEET.height))
FRAMES.update({k: dict(v, y=v['y'] + SHEET.height) for k, v in json.load(open(f'{OUT}/armor_styles.json'))['frames'].items()})
SHEET = both

# slot -> (export name, armour sheet piece, point of the art that is lined up between sets)
SLOTS = {'head': ('helm', 'helm_icon', 'bottom'), 'body': ('body', 'body_worn', 'top'),
         'legs': ('legs', 'legs_worn', 'top'), 'feet': ('boots', 'boots_worn', 'bottom')}
SETS = {'bronze': 'bronze_{helm,body,legs,boots,gauntlets}', 'iron': 'iron_{helm,body,legs,boots,gauntlets}',
        'steel': 'steel_{head,body,legs,feet,hands}', 'brood': 'brood_melee_{head,body,legs,feet,hands}',
        'mire': 'mire_melee_{head,body,legs,feet,hands}', 'warcamp': 'war_melee_{head,body,legs,feet,hands}'}
# Ranged and magic sets: their art has no boots on the legs and no legs on the boots, so nothing is trimmed.
STYLE_SETS = {'leather': 'leather_{cap,vest,legs,boots,gloves}', 'ranger': 'ranger_{head,body,legs,feet,hands}',
              'mire_range': 'mire_range_{head,body,legs,feet,hands}', 'war_range': 'war_range_{head,body,legs,feet,hands}',
              'brood_range': 'brood_range_{head,body,legs,feet,hands}', 'silk': 'cloth_{hood,robe,skirt,shoes,gloves}',
              'adept': 'adept_{head,body,legs,feet,hands}', 'mire_magic': 'mire_magic_{head,body,legs,feet,hands}',
              'war_magic': 'war_magic_{head,body,legs,feet,hands}', 'brood_magic': 'brood_magic_{head,body,legs,feet,hands}'}
SETS.update(STYLE_SETS)
# Melee sets redrawn in the newer style: set -> its running sheet (the item sheet is the batch before it). The user's
# placement still lines up on the old Brood drawings; like the ranged and magic art, the new pieces need no trimming.
REDRAWN = {'brood': 148, 'bronze': 150, 'iron': 152, 'steel': 154, 'mire': 156, 'warcamp': 158}
ART = {s: f'{s}2' for s in REDRAWN}
FULL = {*STYLE_SETS, *ART}

# Art to draw instead of the piece that was placed, at the same spot. The chest icons are the ones without sleeves.
SWAP = {'body': 'body_icon'}

# Where each set's boot starts, in pixels of its own art: legs keep what is above the line, boots what is below.
LEG_LINE = {'bronze': [(0, 80), (15, 81), (50, 86), (75, 86), (108, 80), (200, 79)],
            'iron': [(0, 77), (20, 78), (50, 84), (75, 84), (105, 78), (200, 77)],
            'steel': [(0, 79), (20, 80), (50, 85), (75, 85), (105, 80), (200, 79)],
            'mire': [(0, 84), (20, 85), (50, 89), (75, 89), (108, 84), (200, 83)],
            'warcamp': [(0, 84), (20, 85), (50, 89), (75, 89), (108, 84), (200, 83)]}
BOOT_LINE = {'bronze': [(0, 53), (4, 54), (51, 60), (58, 63), (66, 61), (95, 51), (200, 50)],
             'iron': [(0, 53), (4, 54), (51, 60), (58, 63), (66, 61), (95, 51), (200, 50)],
             'steel': [(0, 52), (5, 53), (48, 58), (55, 62), (63, 60), (95, 49), (200, 48)],
             'mire': [(0, 53), (7, 54), (50, 60), (60, 64), (69, 62), (96, 51), (200, 50)],
             'warcamp': [(0, 61), (11, 56), (38, 65), (55, 68), (75, 66), (95, 50), (200, 49)]}
BOOT_SPLIT = [(52, 0), (52, 80), (61, 96), (61, 200)]   # left of this line is the left boot


def art(name):
    f = FRAMES[name]
    return SHEET.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h']))


def colour(img):
    """The main colour of a chest piece, for the sleeve that stays on the player's arm."""
    a = np.array(img)
    px = a[(a[..., 3] > 200) & (a[..., :3].mean(axis=2) > 35)][:, :3]
    return '#%02x%02x%02x' % tuple(int(v) for v in np.median(px, axis=0))


def glove(exports, name):
    """A glove from the editor's sheet, which sits next to the exports folder."""
    base = f'{exports}/../www/game/sprites/gloves'
    f = json.load(open(f'{base}.json'))['frames'][name]
    return Image.open(f'{base}.png').convert('RGBA').crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h']))


def save(s, slot, got, extra):
    prefix, names = SETS[s].split('{')
    name = 'gear_' + prefix + names.rstrip('}').split(',')[[*SLOTS, 'hands'].index(slot)]
    sheet = Image.new('RGBA', (sum(f[0].width + 2 for f in got.values()), max(f[0].height for f in got.values())))
    meta, x = {}, 0
    for key, (img, ax, ay) in got.items():
        sheet.paste(img, (x, 0))
        meta[key] = dict(x=x, y=0, w=img.width, h=img.height, ax=ax, ay=ay)
        x += img.width + 2
    sheet.save(f'{OUT}/{name}.png', optimize=True)
    json.dump(dict(image=f'{name}.png', unit=UNIT, frames=meta, anims={}, **extra), open(f'{OUT}/{name}.json', 'w'), separators=(',', ':'))


# which drawn pose matches each numbered glove of the melee sheet (the rest use the front view)
GLOVE_POSE = {'15': 'side'}


def gloves(exports, anims):
    running = run_gloves()
    for s in SETS:
        got = {}
        for anim in anims:
            for key, fr in json.load(open(f'{exports}/player_{anim}_broodgloves/layers.json'))['frames'].items():
                parts = []
                for l in fr['layers']:
                    mine = glove(exports, l['frame'])
                    if s in FULL:
                        other = art(f'{ART.get(s, s)}_glove_{GLOVE_POSE.get(l["frame"].split("_")[-1], "front")}')
                        k = mine.height / other.height
                        other = other.resize((round(other.width * k), mine.height), Image.LANCZOS)
                    else:
                        other = glove(exports, l['frame'].replace('brood_', f'{s}_'))
                    # sets differ by a few pixels: line the pictures up on their centres
                    parts.append((other, l, ((mine.width - other.width) / 2, (mine.height - other.height) / 2)))
                got[key] = render(parts)
        got.update(running.get(s, {}))
        save(s, 'hands', got, {})


def anchor(img, edge):
    x0, y0, x1, y1 = img.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox()
    return (x0 + x1) / 2, (y0 if edge == 'top' else y1)


def despeck(a):
    n, lab, stats, _ = cv2.connectedComponentsWithStats((a[..., 3] > 20).astype(np.uint8))
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] < 90:
            a[lab == i, 3] = 0
    return a


def below(line, w, h):
    """Pixels under a polyline."""
    xs, ys = zip(*line)
    return np.arange(h)[:, None] >= np.interp(np.arange(w), xs, ys)[None, :]


def trim(img, keep):
    """Cut away everything outside `keep` and close the cut with the cartoon outline."""
    a = np.array(img)
    gone = (a[..., 3] > 40) & ~keep
    edge = cv2.dilate(gone.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool) & keep & (a[..., 3] > 40)
    a[edge, :3] = (10, 6, 12)
    a[~keep, 3] = 0
    return Image.fromarray(despeck(a))


def left_of_split(w, h, s):
    if s in FULL:   # the two boots stand side by side with a gap down the middle
        return np.arange(w)[None, :] < np.full((h, 1), w / 2)
    ys, xs = zip(*[(y, x) for x, y in BOOT_SPLIT])
    return np.arange(w)[None, :] < np.interp(np.arange(h), ys, xs)[:, None]


def find(piece, whole):
    """Where a cut-out piece sits inside the art it was cut from."""
    p, a = np.array(piece, np.int32), np.array(whole, np.int32)
    h, w = p.shape[:2]
    solid = p[..., 3] > 200
    return min(((ox, oy) for oy in range(a.shape[0] - h + 1) for ox in range(a.shape[1] - w + 1)),
               key=lambda o: np.abs(a[o[1]:o[1] + h, o[0]:o[0] + w][solid] - p[solid]).sum())


def render(parts, k=4):
    """parts: (image, layer placement, offset of the image's top left inside the layer's own pixels)."""
    ox, oy, W, H = -110, -210, 220, 230
    canvas = Image.new('RGBA', (W * k, H * k))
    for img, l, (dx, dy) in parts:
        c, s, z = math.cos(math.radians(l['rot'])), math.sin(math.radians(l['rot'])), l['scale']
        fx = -1 if l['flip'] else 1
        # output pixel -> world -> layer pixel -> image pixel
        ux, uy = ox - l['x'], oy - l['y']
        m = (c / (z * fx * k), s / (z * fx * k), (ux * c + uy * s) / (z * fx) + l['w'] / 2 - dx,
             -s / (z * k), c / (z * k), (-ux * s + uy * c) / z + l['h'] / 2 - dy)
        canvas.alpha_composite(img.convert('RGBa').transform(canvas.size, Image.AFFINE, m, Image.BICUBIC).convert('RGBA'))
    out = canvas.convert('RGBa').resize((W, H), Image.LANCZOS).convert('RGBA')
    x0, y0, x1, y1 = out.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    return out.crop((x0, y0, x1, y1)), -ox - x0, -oy - y0


# ---- Running boots of the ranger and mage sets (tools/art/batches/boots_run.jpg: ten rows of eight pairs).
# Where each foot is on the eight run frames: centre in that frame's pixels and clockwise turn, far foot then near.
RUN_FEET = [((12.5, 151, 52), (95.5, 164.5, -48)), ((15, 139, 82), (71.5, 165, -28)), ((17, 150, 55), (23.5, 178, -20)),
            ((18.5, 173.5, 16), (77.5, 156.5, -18)), ((14, 153, 52), (99, 166, -48)), ((15.5, 143.5, 74), (71.5, 168, -28)),
            ((22, 151, 32), (24.5, 175, -8)), ((17.5, 174, 16), (78, 156, -18))]
RUN_BOOT_HEIGHT = 38
BEHIND_LEG = {2: 20, 6: 23}   # frames where the far foot passes behind the standing leg, which starts at this column
RUN_ROWS = ['leather', 'ranger', 'mire_range', 'war_range', 'brood_range', 'silk', 'adept', 'mire_magic', 'war_magic', 'brood_magic']


def run_boots():
    from chroma import cells, scaled
    run = json.load(open(f'{OUT}/hero_run.json'))['frames']
    sheet = cells('boots_run', 16, len(RUN_ROWS))
    redrawn = {s: cells(n, 16, 4) for s, n in REDRAWN.items()}
    mask = Image.open(f'{OUT}/hero_run_parts_mask.png').convert('RGBA')
    out = {}
    for row, s in enumerate([*RUN_ROWS, *REDRAWN]):
        # the drawings barely differ from frame to frame, so the upright first pair is turned to fit every pose
        pair = [(redrawn[s][32 + i] if s in REDRAWN else sheet[row * 16 + i])[0] for i in (0, 1)]
        pair = [scaled(b, RUN_BOOT_HEIGHT / b.height) for b in pair]
        got = {}
        for n, feet in enumerate(RUN_FEET):
            f = run[f'sprint_{n}']
            far, near = [(img, dict(x=x - f['ax'], y=y - f['ay'], w=img.width, h=img.height, scale=1, rot=turn, flip=False), (0, 0))
                         for img, (x, y, turn) in zip(pair, feet)]
            if n in BEHIND_LEG:
                img, ax, ay = hide(render([far]), f, mask, (3,), right_of=BEHIND_LEG[n])
                far = (img, dict(x=img.width / 2 - ax, y=img.height / 2 - ay, w=img.width, h=img.height, scale=1, rot=0, flip=False), (0, 0))
            got[f'sprint_{n}'] = render([far, near])
        out[s] = got
    return out


# ---- Running gloves of the ranger and mage sets (tools/art/batches/gloves_run.jpg, same row order as the boots).
# Each fist on the run frames, near hand then far: centre in frame pixels and clockwise turn (along the forearm).
RUN_HANDS = [
    ((91.6, 110.6, 40), (39.4, 104, 90)),
    ((43, 109, 95), (87, 110, 40)),
    ((50, 99, -5), (16.4, 95, 110)),
    ((80, 112.6, 40), (32, 107, 80)),
    ((95, 114, 40), (42.4, 104.4, 90)),
    ((88, 112, 35), (45, 97, 115)),
    ((50, 98.2, -5), (16.4, 94, 110)),
    ((82, 112.4, 35), (32, 108, 80)),
]
RUN_GLOVE_HEIGHT = (23, 19)   # near, far


def run_gloves():
    from chroma import cells, scaled
    run = json.load(open(f'{OUT}/hero_run.json'))['frames']
    mask = Image.open(f'{OUT}/hero_run_parts_mask.png').convert('RGBA')
    sheet = cells('gloves_run', 16, len(RUN_ROWS))
    out = {}
    redrawn = {s: cells(n, 8, 4) for s, n in REDRAWN.items()}
    for row, s in enumerate([*RUN_ROWS, *REDRAWN]):
        fist = (redrawn[s][24 + 3] if s in REDRAWN else sheet[row * 16 + 7])[0]   # the side-on fist with the cuff to the left
        got = {}
        for n, hands in enumerate(RUN_HANDS):
            f = run[f'sprint_{n}']
            for which, (x, y, turn) in enumerate(hands):
                img = scaled(fist, RUN_GLOVE_HEIGHT[which] / fist.height)
                # the cuff reaches back up the arm, so the drawing's middle sits behind the fist's
                x -= math.cos(math.radians(turn)) * 4
                y -= math.sin(math.radians(turn)) * 4
                layer = dict(x=x - f['ax'], y=y - f['ay'], w=img.width, h=img.height, scale=1, rot=turn, flip=False)
                cell = render([(img, layer, (0, 0))])
                if which:   # the far hand: the torso and legs are in front of it
                    gx = hands[which][0]
                    cell = hide(cell, f, mask, (2, 3), right_of=gx + 4) if n != 1 else hide(cell, f, mask, (2, 3), left_of=gx - 7)
                got[f'sprint_{n}' + ('_far' if which else '')] = cell
        out[s] = got
    return out


# ---- Running trousers of the ranger and mage sets (tools/art/batches/pants_run.jpg: a drawing for every run frame).
def run_pants():
    """Each drawing is stretched and slid until it best covers the player's legs on that frame. The fit is found once,
    on the plain silk trousers, and reused for every set so that they all sit the same way."""
    from chroma import cells
    run = json.load(open(f'{OUT}/hero_run.json'))['frames']
    mask = Image.open(f'{OUT}/hero_run_parts_mask.png').convert('RGBA')
    sheet = cells('pants_run', 8, len(RUN_ROWS))
    redrawn = {s: cells(n, 8, 4) for s, n in REDRAWN.items()}
    out = {s: {} for s in [*RUN_ROWS, *REDRAWN]}
    for n in range(8):
        f = run[f'sprint_{n}']
        part = np.array(mask.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h'])))
        legs = ((part[..., 3] > 128) & (np.round(part[..., 0] / 40) == 3)).astype(np.uint8)
        legs = cv2.morphologyEx(legs, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        legs = np.pad(legs.astype(bool), 30)
        ys, xs = np.nonzero(legs)
        plain = sheet[RUN_ROWS.index('silk') * 8 + n][0]
        shape = plain.getchannel('A')

        def score(cx, top, w, h):
            small = np.array(shape.resize((w, h), Image.BILINEAR)) > 110
            x, y = cx - w // 2 + 30, top + 30
            got = np.zeros_like(legs)
            if x < 0 or y < 0 or x + w > got.shape[1] or y + h > got.shape[0]:
                return 0
            got[y:y + h, x:x + w] = small
            return (got & legs).sum() / (got | legs).sum()

        best = [int((xs.min() + xs.max()) / 2) - 30, int(ys.min()) - 30, int(np.ptp(xs)), int(np.ptp(ys))]
        value = score(*best)
        for step in (6, 3, 1):
            better = True
            while better:
                better = False
                for i in range(4):
                    for d in (step, -step):
                        trial = list(best)
                        trial[i] += d
                        if min(trial[2:]) > 8 and score(*trial) > value:
                            best, value, better = trial, score(*trial), True
        cx, top, w, h = best
        sx, sy = w / plain.width, h / plain.height
        for row, s in enumerate(RUN_ROWS):
            img = sheet[row * 8 + n][0]
            img = img.resize((max(1, round(img.width * sx)), max(1, round(img.height * sy))), Image.LANCZOS)
            layer = dict(x=cx - f['ax'], y=top + img.height / 2 - f['ay'], w=img.width, h=img.height, scale=1, rot=0, flip=False)
            out[s][f'sprint_{n}'] = render([(img, layer, (0, 0))])
        for s, sheet2 in redrawn.items():      # their own sheets: simply stretched over the fitted box
            img = sheet2[8 + n][0].resize((w, h), Image.LANCZOS)
            layer = dict(x=cx - f['ax'], y=top + h / 2 - f['ay'], w=w, h=h, scale=1, rot=0, flip=False)
            out[s][f'sprint_{n}'] = render([(img, layer, (0, 0))])
    return out


# ---- Running chest pieces of the ranger and mage sets (tools/art/batches/chest_run.jpg: a drawing for every run frame).
def run_chests():
    """Hung on the shirt of each run frame, leaning with it. The swinging near arm is cut out of the drawing so that
    it passes in front, as does its glove."""
    from chroma import cells
    run = json.load(open(f'{OUT}/hero_run.json'))['frames']
    mask = Image.open(f'{OUT}/hero_run_parts_mask.png').convert('RGBA')
    hero = Image.open(f'{OUT}/hero_run.png').convert('RGBA')
    sheet = cells('chest_run', 8, len(RUN_ROWS))
    shirts = []
    for n in range(8):
        f = run[f'sprint_{n}']
        box = (f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h'])
        part, a = np.array(mask.crop(box)), np.array(hero.crop(box))
        kind = np.round(part[..., 0] / 40).astype(int)
        shirt = cv2.morphologyEx(((part[..., 3] > 128) & (kind == 2)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        ys, xs = np.nonzero(shirt)
        top, bottom = ys.min(), ys.max()
        band = max(4, (bottom - top) // 4)
        upper, lower = xs[ys < top + band].mean(), xs[ys > bottom - band].mean()
        lean = math.degrees(math.atan2(upper - lower, bottom - top))
        # the arm in front: the skin and sleeve (not shirt, not trousers) joined to the near fist
        arm = ((a[..., 3] > 20) & np.isin(kind, (0, 5))).astype(np.uint8)
        _, comp = cv2.connectedComponents(cv2.erode(arm, np.ones((2, 2), np.uint8)))
        x, y = (int(round(v)) for v in RUN_HANDS[n][0][:2])
        near = comp[max(0, y - 9):y + 10, max(0, x - 9):x + 10]
        near = np.isin(comp, np.bincount(near[near > 0]).argmax()) if (near > 0).any() else np.zeros_like(arm, bool)
        shirts.append((f, (upper + lower) / 2, (top + bottom) / 2, bottom - top, min(lean, 14), near))
    tall = float(np.median([s[3] for s in shirts])) * 1.18   # a little over the shirt: collar and hem
    out = {}
    redrawn, adept = {s: cells(n, 8, 4) for s, n in REDRAWN.items()}, cells(146, 8, 1)
    for row, s in enumerate([*RUN_ROWS, *REDRAWN]):
        got = {}
        for n, (f, cx, cy, _, lean, near) in enumerate(shirts):
            if s == 'adept':   # its row was drawn as a skirt: redrawn as batch 146, whose first pose is upright
                img = adept[0][0]
            elif s in REDRAWN:
                img = redrawn[s][n][0]
            else:
                img = sheet[row * 8 + n][0]
            k = tall / img.height
            img = img.resize((max(1, round(img.width * k)), max(1, round(img.height * k))), Image.LANCZOS)
            layer = dict(x=cx - f['ax'], y=cy - f['ay'], w=img.width, h=img.height, scale=1, rot=lean, flip=False)
            piece, ax, ay = render([(img, layer, (0, 0))])
            # open where the arm is, with a dark line round it as if the arm lay on top
            ring = cv2.dilate(near.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool) & ~near
            piece = paint((piece, ax, ay), f, ring, (20, 10, 18))
            got[f'sprint_{n}'] = cut((piece, ax, ay), f, near)
        out[s] = got
    return out


def pixels(img, ax, ay, f, where):
    """Which solid pixels of a placed piece fall on `where` (a mask over hero_run frame `f`): their rows and columns."""
    ys, xs = np.nonzero(np.array(img)[..., 3])
    fx, fy = np.round(xs - ax + f['ax']).astype(int), np.round(ys - ay + f['ay']).astype(int)
    inside = (fx >= 0) & (fx < f['w']) & (fy >= 0) & (fy < f['h'])
    hit = np.zeros(len(xs), bool)
    hit[inside] = where[fy[inside], fx[inside]]
    return ys[hit], xs[hit]


def paint(cell, f, where, colour):
    img, ax, ay = cell
    a = np.array(img)
    a[(*pixels(img, ax, ay, f, where), slice(0, 3))] = colour
    return Image.fromarray(a)


def cut(cell, f, front):
    """Erase the pixels of a placed piece where `front` (a mask over hero_run frame `f`) is set."""
    img, ax, ay = cell
    a = np.array(img)
    a[(*pixels(img, ax, ay, f, front), 3)] = 0
    return Image.fromarray(a), ax, ay


def hide(cell, f, mask, parts, right_of=None, left_of=None):
    """Erase the pixels of a placed piece that those body parts (hero_run frame `f`) cover."""
    part = np.array(mask.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h'])))
    front = (part[..., 3] > 128) & np.isin(np.round(part[..., 0] / 40), parts)
    if right_of is not None:
        front[:, :max(0, round(right_of))] = False
    if left_of is not None:
        front[:, max(0, round(left_of)):] = False
    return cut(cell, f, front)


def main(exports, anims):
    for slot, (export, piece, edge) in SLOTS.items():
        brood = art(f'brood_{piece}')
        ref = anchor(brood, edge)
        frames = {s: {} for s in SETS}
        for anim in anims:
            folder = f'{exports}/player_{anim}_brood{export}'
            for key, fr in json.load(open(f'{folder}/layers.json'))['frames'].items():
                mine = []
                for l in fr['layers']:
                    img = Image.open(f'{folder}/{l["file"]}').convert('RGBA') if l.get('file') else art(l['frame'])
                    img = Image.fromarray(despeck(np.array(img)))
                    off = (0, 0) if img.size == brood.size else find(img, brood)
                    side = None
                    if slot == 'feet' and len(fr['layers']) > 1:
                        xs = np.nonzero(np.array(img)[..., 3] > 60)[1]
                        side = 'left' if xs.mean() + off[0] < 58 else 'right'
                    mine.append((img, l, off, side))
                for s in SETS:
                    other = art(f'{ART.get(s, s)}_helm_worn' if slot == 'head' and s in FULL else f'{ART.get(s, s)}_{SWAP.get(slot, piece)}')
                    at = anchor(other, edge)
                    parts = []
                    for img, l, off, side in mine:
                        a, w, h = other, *other.size
                        if slot == 'legs' and s not in FULL:
                            a = trim(a, ~below(LEG_LINE[s], w, h))
                        if slot == 'feet':
                            if s not in FULL:
                                a = trim(a, below(BOOT_LINE[s], w, h))
                            if side:
                                half = np.array(a)
                                half[left_of_split(w, h, s) != (side == 'left'), 3] = 0
                                a = Image.fromarray(despeck(half))
                        # this set's anchor lands on the Brood anchor, inside the Brood layer's pixels
                        parts.append((a, l, (ref[0] - at[0] - off[0], ref[1] - at[1] - off[1])))
                    frames[s][key] = render(parts)
        running = {'body': run_chests, 'legs': run_pants, 'feet': run_boots}.get(slot)
        if running:
            for s, got in running().items():
                frames[s].update(got)
        for s, got in frames.items():
            save(s, slot, got, {'tint': colour(art(f'{ART.get(s, s)}_{SWAP.get(slot, piece)}'))} if slot == 'body' else {})
    gloves(exports, anims)
    print('built', len(SETS) * (len(SLOTS) + 1), 'gear atlases for', ', '.join(anims))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2:])
