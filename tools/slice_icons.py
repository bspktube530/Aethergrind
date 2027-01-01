#!/usr/bin/env python3
"""Painted icon sheets (ui105..120.jpg) -> www/img/icons/*.webp and www/js/render/iconart.js."""
import os
import cv2
import numpy as np
from PIL import Image
from chroma import ART

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'www', 'img', 'icons')
LIST = os.path.join(HERE, '..', 'www', 'js', 'render', 'iconart.js')

SHEETS = {  # batch: (columns, rows, names in reading order)
    105: (4, 4, 'axe pickaxe fishing_rod ash_log dusk_log mire_log ironbark_log copper_ore tin_ore iron_ore bogiron_ore blackiron_ore rough_gem goblin_scrap goblin_hide goblin_rags'),
    106: (4, 4, 'raw_silverfin raw_mire_eel raw_bog_pike raw_ash_carp burnt_fish cooked_silverfin cooked_mire_eel cooked_bog_pike cooked_ash_carp bread meadowleaf goblin_tooth king_tusk hobgoblin_plate hobgoblin_hide warbanner_cloth'),
    107: (4, 4, 'nightbloom gloomcap hexbloom spider_silk spider_hide spider_fang brood_leg brood_fang brood_eye brood_web brood_hide brood_sigil pit_warbrand spark_shard'),
    108: (4, 4, 'fang_amulet hunter_amulet sage_amulet might_ring keen_ring mind_ring war_bracelet archer_bracer rune_bangle arrow copper_arrow iron_arrow bog_arrow black_arrow venom_sac pit_laurel'),
    109: (4, 4, ' '.join('skill_' + s for s in 'attack strength defence ranged magic hitpoints woodcutting mining fishing herbalism smithing crafting fletching cooking firemaking runecrafting'.split())),
    110: (5, 3, ' '.join('ability_' + s for s in 'double_slash rend whirlwind earthsplitter skullcrusher bloodrage executioner bladestorm shield_bash iron_skin holy_smite aegis war_cry judgement hammer_dawn'.split())),
    111: (5, 3, ' '.join('ability_' + s for s in 'rapid_fire power_shot multishot arrow_storm ricochet frost_arrow deadeye snipe poison_arrow wolf_companion alpha_pack dire_wolves plague_arrow toxic_rain snare_shot'.split())),
    112: (5, 3, ' '.join('ability_' + s for s in 'magic_bolt fireball flame_wave meteor immolate chain_lightning blizzard storm_surge blood_lance raise_skeleton lich_form soul_siphon hemorrhage army_dead bone_storm'.split())),
    113: (3, 3, ' '.join('passive_' + s for s in 'dmg cdr cost mana regen dr dot summon stun'.split())),
    114: (4, 4, ' '.join('ui_' + s for s in 'bag skills abilities quests bestiary menu map log portal reputation power boss lock timer sort stash'.split())),
    115: (4, 4, ' '.join('mark_' + s for s in 'new turnin chat chest board fight left right chop mine fish herb cook craft shop waystone'.split())),
    116: (4, 4, ' '.join('fx_' + s for s in 'dodge food hit crit block heal mana heart bleed burn poison stun frozen webbed ward powerup'.split())),
    117: (4, 3, 'coin_spin0 coin_spin1 coin_spin2 coin_spin3 coin_spin4 coin_spin5 coin_flat coin_stack coin_stacks coin_heap coin_hoard coin_pouch'),
    118: (4, 4, ' '.join('quest_' + s for s in 'hunt wood mine fish herb boss delivery arena easy hard elite reward rep scroll done wanted'.split())),
    120: (4, 2, ' '.join('frame_' + s for s in 'common uncommon rare epic legendary unique empty selected'.split())),
}


def keyed(a):
    """Flat magenta or green -> alpha. Only pixels next to the background are softened, so purple art stays solid."""
    a = a.astype(float)
    bg = np.median(a[:4].reshape(-1, 3), axis=0)
    green = bg[1] > 180
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    spill = g - np.maximum(r, b) if green else np.minimum(r, b) - g
    full = bg[1] - max(bg[0], bg[2]) if green else min(bg[0], bg[2]) - bg[1]
    hard = (spill > 0.7 * full) & (np.abs(a - bg).max(axis=2) < 110)
    band = cv2.dilate(hard.astype(np.uint8), np.ones((5, 5))) > 0
    tinted = spill > 45                 # glows and fringes: keep following the key colour outwards, outlines stop it
    grow = band.astype(np.uint8)
    for _ in range(40):
        grow = (cv2.dilate(grow, np.ones((3, 3))) > 0) & (tinted | band)
        grow = grow.astype(np.uint8)
    band = grow > 0
    soft = np.clip(1 - (spill - 30) / (full - 40), 0, 1)
    alpha = np.where(band, soft, 1.0)
    alpha[hard] = 0
    alpha[alpha < 0.08] = 0
    fg = np.clip((a - (1 - alpha[..., None]) * bg) / np.maximum(alpha[..., None], 0.15), 0, 255)
    if green:
        fg[..., 1] = np.where(band, np.minimum(fg[..., 1], np.maximum(fg[..., 0], fg[..., 2]) + 8), fg[..., 1])
    else:
        over = np.clip(np.minimum(fg[..., 0], fg[..., 2]) - fg[..., 1] - 25, 0, 255) * band
        fg[..., 0] -= over
        fg[..., 2] -= over
    return np.dstack([fg, alpha * 255]).astype(np.uint8)


def cells(img, cols, rows):
    """Each drawing goes to the cell its middle is in, so sparks and drips stay with their icon."""
    solid = (img[..., 3] > 60).astype(np.uint8)
    n, lab, stats, mid = cv2.connectedComponentsWithStats(solid)
    h, w = solid.shape
    own = {}
    for k in range(1, n):
        if stats[k, cv2.CC_STAT_AREA] < 12:
            continue
        cx, cy = mid[k]
        own.setdefault((int(cy * rows / h), int(cx * cols / w)), []).append(k)
    for j in range(rows):
        for i in range(cols):
            ks = own.get((j, i))
            if not ks:
                yield None
                continue
            m = cv2.dilate(np.isin(lab, ks).astype(np.uint8), np.ones((5, 5))) > 0
            part = img.copy()
            part[..., 3][~m] = 0
            ys, xs = np.nonzero(part[..., 3] > 20)
            yield part[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def ability_bar():
    """Batch 119 is one wide piece: cut it out whole."""
    img = keyed(np.array(Image.open(f'{ART}/ui119.jpg').convert('RGB')))
    ys, xs = np.nonzero(img[..., 3] > 20)
    bar = Image.fromarray(img[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
    bar = bar.resize((760, round(760 * bar.height / bar.width)), Image.LANCZOS)
    bar.save(f'{OUT}/abilitybar.webp', quality=90, method=6)
    # a thin-bordered copy for upright phones: the sockets stay as they are, the wood and iron around them are squeezed
    xs, ys = (0, 66, 693, 760), (0, 38, 174, bar.height)
    wide, tall = (18, 627, 18), (14, 136, 14)
    slim = Image.new('RGBA', (sum(wide), sum(tall)))
    for i in range(3):
        for j in range(3):
            part = bar.crop((xs[i], ys[j], xs[i + 1], ys[j + 1])).resize((wide[i], tall[j]), Image.LANCZOS)
            slim.paste(part, (sum(wide[:i]), sum(tall[:j])))
    slim.save(f'{OUT}/abilitybar_slim.webp', quality=90, method=6)


def main():
    os.makedirs(OUT, exist_ok=True)
    made = []
    for batch, (cols, rows, names) in SHEETS.items():
        src = f'{ART}/ui{batch}.jpg'
        if not os.path.exists(src):
            continue
        names = names.split()
        parts = list(cells(keyed(np.array(Image.open(src).convert('RGB'))), cols, rows))
        spin = max((max(p.shape[:2]) for n, p in zip(names, parts) if n.startswith('coin_spin') and p is not None), default=0)
        for name, part in zip(names, parts):
            assert part is not None, f'{batch}: no drawing for {name}'
            im = Image.fromarray(part)
            if name.startswith('mark_'):                      # badge with a point under it: keep its shape
                im = im.resize((96, round(96 * im.height / im.width)), Image.LANCZOS)
            else:
                side = spin if name.startswith('coin_spin') else max(im.size)
                box = Image.new('RGBA', (side, side))
                box.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
                size = 160 if name.startswith('frame_') else 96    # slot frames are drawn bigger than icons
                im = box.resize((size, size), Image.LANCZOS)
            im.save(f'{OUT}/{name}.webp', quality=90, method=6)
            made.append(name)
        assert all(p is None for p in parts[len(names):]), f'{batch}: more drawings than names'
    ability_bar()
    with open(LIST, 'w') as f:
        f.write('// Written by tools/slice_icons.py: the icons that have a painted picture in img/icons.\n')
        f.write(f"export const ICON_ART = new Set('{' '.join(made)}'.split(' '));\n")
    print(len(made), 'icons')
    sheet = Image.new('RGBA', (16 * 100, (len(made) + 15) // 16 * 120), (30, 30, 44, 255))
    for i, name in enumerate(made):
        im = Image.open(f'{OUT}/{name}.webp').convert('RGBA')
        sheet.alpha_composite(im, ((i % 16) * 100, (i // 16) * 120))
    return sheet


if __name__ == '__main__':
    sheet = main()
    if os.environ.get('CONTACT'):
        sheet.save(os.environ['CONTACT'])
