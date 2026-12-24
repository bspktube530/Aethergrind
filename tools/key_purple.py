"""Turn a purple-background sheet into a transparent PNG (flood keyed, interior marks on the character are kept).
usage: python3 tools/key_purple.py in.png out.png"""
import sys, numpy as np, cv2
from PIL import Image
src = np.array(Image.open(sys.argv[1]).convert('RGB')).astype(int)
r, g, b = src[..., 0], src[..., 1], src[..., 2]
bg = ((b - g > 55) & (b > 140)).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(bg, connectivity=4)
kill = np.zeros_like(bg, bool)
for i in range(1, n):
    if st[i, cv2.CC_STAT_AREA] > 3000: kill |= lab == i   # big regions only: small purple marks on the character (watermark) stay
# soften the fringe: pixels touching removed background that still lean purple
ring = cv2.dilate(kill.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & ~kill
kill |= ring & (b - g > 30)
out = np.dstack([src.astype(np.uint8), np.where(kill, 0, 255).astype(np.uint8)])
Image.fromarray(out, 'RGBA').save(sys.argv[2])
print('keyed', sys.argv[2])
