# Removes the small corner mark from an opaque image by covering it with the best-matching nearby patch of the same surface.
#   python unmark.py <in> <out.png> <x> <y>      x y = centre of the mark in pixels
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

src, out, cx, cy = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
img = np.asarray(Image.open(src).convert('RGB')).astype(float)
H, W = img.shape[:2]
lum = img @ [0.299, 0.587, 0.114]
chroma = img.max(-1) - img.min(-1)

# 1. find the mark: brighter and greyer than the surface around it, connected to the given centre
r = 34
win = np.zeros((H, W), bool); win[cy - r:cy + r, cx - r:cx + r] = True
bg = np.median(lum[win])
local = np.zeros_like(lum)
local[cy - 2 * r:cy + 2 * r, cx - 2 * r:cx + 2 * r] = nd.median_filter(lum[cy - 2 * r:cy + 2 * r, cx - 2 * r:cx + 2 * r], size=31)
cand = win & (lum > local + 9) & (chroma < 40)
lab, n = nd.label(cand)
keep = lab == lab[cy, cx] if lab[cy, cx] else lab == (np.argmax(nd.sum(cand, lab, range(1, n + 1))) + 1)
mask = nd.binary_dilation(keep, iterations=3)

# 2. pick the offset whose surroundings look most like the mark's surroundings, from a place the mark does not cover
ring = nd.binary_dilation(mask, iterations=8) & ~mask
ys, xs = np.where(ring)
my, mx = np.where(mask)
best = None
for dy in range(-70, 71, 2):
    for dx in range(-70, 71, 2):
        if abs(dx) < 24 and abs(dy) < 24:
            continue
        if (my + dy).min() < 0 or (my + dy).max() >= H or (mx + dx).min() < 0 or (mx + dx).max() >= W:
            continue
        if (ys + dy).min() < 0 or (ys + dy).max() >= H or (xs + dx).min() < 0 or (xs + dx).max() >= W:
            continue
        src_px = img[my + dy, mx + dx]
        if (src_px @ [0.299, 0.587, 0.114]).min() < bg * 0.6:      # the source patch must be plain surface, not a hole
            continue
        cost = ((img[ys + dy, xs + dx] - img[ys, xs]) ** 2).mean()
        if best is None or cost < best[0]:
            best = (cost, dy, dx)
cost, dy, dx = best

# 3. seamless clone: keep the patch's texture (its gradients) but take the colour at the edge from the surroundings
y0, y1, x0, x1 = my.min() - 2, my.max() + 3, mx.min() - 2, mx.max() + 3
f = img[y0:y1, x0:x1].copy()
g = img[y0 + dy:y1 + dy, x0 + dx:x1 + dx]
m = mask[y0:y1, x0:x1]
lap = 4 * g - (np.roll(g, 1, 0) + np.roll(g, -1, 0) + np.roll(g, 1, 1) + np.roll(g, -1, 1))
f[m] = g[m]
for _ in range(4000):
    nb = np.roll(f, 1, 0) + np.roll(f, -1, 0) + np.roll(f, 1, 1) + np.roll(f, -1, 1)
    f[m] = ((nb + lap) / 4)[m]
blend = img.copy()
blend[y0:y1, x0:x1] = f
Image.fromarray(np.clip(blend, 0, 255).round().astype('uint8')).save(out, optimize=True)
print(f'mark pixels {int(keep.sum())}, covered {int(mask.sum())}, patch offset dx {dx} dy {dy}, match error {cost:.0f}')
