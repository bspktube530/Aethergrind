#!/usr/bin/env python3
"""The town portal (portal_open / portal_close, 4x2 on black) -> the `portal` atlas, anchored at its middle."""
import os
import numpy as np
from PIL import Image
from chroma import ART, scaled, pack

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'www', 'img', 'sprites', 'portal')
UNIT = 0.5


def glow_alpha(name):
    """Light on black: brightness becomes opacity."""
    a = np.array(Image.open(f'{ART}/{name}.jpg').convert('RGB')).astype(float)
    alpha = np.clip((a.max(axis=2) - 14) / 200, 0, 1)
    fg = np.clip(a / np.maximum(a.max(axis=2, keepdims=True) / 255, np.maximum(alpha, 0.1)[..., None]), 0, 255)
    return np.dstack([fg, alpha * 255]).astype(np.uint8)


def main():
    frames = {}
    for kind in ('open', 'close'):
        a = glow_alpha(f'portal_{kind}')
        H, W = a.shape[:2]
        for i in range(8):
            cell = a[(i // 4) * H // 2:(i // 4 + 1) * H // 2, (i % 4) * W // 4:(i % 4 + 1) * W // 4]
            ys, xs = np.nonzero(cell[..., 3] > 30)
            if not len(ys):
                continue
            img = Image.fromarray(cell[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
            frames[f'{kind}_{i}'] = img
    k = 112 / UNIT / frames['open_7'].height
    out = {}
    for name, img in frames.items():
        im = scaled(img, k)
        out[name] = (im, im.width / 2, im.height / 2)
    pack(OUT, out, UNIT, max_w=2048)
    print(len(out), 'portal frames')


if __name__ == '__main__':
    main()
