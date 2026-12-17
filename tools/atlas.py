# Cuts a 4 x 4 sprite sheet of beans into an atlas: each bean alone, centred in its own 512 px cell, stray marks removed.
#   python atlas.py <sheet> <out-atlas.png> [reference-atlas.png]
# With a reference (the green atlas), each bean is placed where the reference bean of the same cell sits, so the two
# atlases line up cell by cell and can be blended.
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

src, out, *ref = sys.argv[1:]
a = np.array(Image.open(src).convert('RGBA')); H, W = a.shape[:2]; C = 512
atlas = np.zeros((C * 4, C * 4, 4), np.uint8); report = []
R = np.array(Image.open(ref[0]).convert('RGBA')) if ref else None
for r in range(4):
    for c in range(4):
        cell = a[r * H // 4:(r + 1) * H // 4, c * W // 4:(c + 1) * W // 4].copy(); al = cell[..., 3]
        lab, n = nd.label(al > 96); sizes = nd.sum(al > 96, lab, range(1, n + 1)); main = lab == (np.argmax(sizes) + 1)
        keep = nd.binary_dilation(main, iterations=6) & (al > 8)
        cell[~keep] = 0
        ys, xs = np.where(keep); cy, cx = (ys.min() + ys.max()) / 2, (xs.min() + xs.max()) / 2
        if R is not None:                                                          # line up with the reference bean's centre
            ra = R[r * C:(r + 1) * C, c * C:(c + 1) * C, 3]; ry, rx = np.where(ra > 8); ty, tx = (ry.min() + ry.max()) / 2, (rx.min() + rx.max()) / 2
        else: ty = tx = C / 2
        dy, dx = int(round(ty - cy)), int(round(tx - cx))
        y0, x0 = r * C + dy, c * C + dx
        h, w = cell.shape[:2]
        ys0, xs0 = max(0, -y0 + r * C), max(0, -x0 + c * C)
        sub = cell[ys0:min(h, (r + 1) * C - y0), xs0:min(w, (c + 1) * C - x0)]
        atlas[y0 + ys0:y0 + ys0 + sub.shape[0], x0 + xs0:x0 + xs0 + sub.shape[1]] = np.where(sub[..., 3:] > 0, sub, atlas[y0 + ys0:y0 + ys0 + sub.shape[0], x0 + xs0:x0 + xs0 + sub.shape[1]])
        report.append(f'r{r}c{c}: bean {xs.max() - xs.min() + 1}x{ys.max() - ys.min() + 1}, stray px removed {int(((al > 8) & ~keep).sum())}')
Image.fromarray(atlas).save(out, optimize=True)
print('\n'.join(report))
