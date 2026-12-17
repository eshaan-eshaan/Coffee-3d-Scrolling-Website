# Cleans one generated cut-out: keeps only the object itself, drops stray marks in the empty area, and crops.
#   python clean.py [--soft] <in> <out.png> [left top right bottom]     the crop box is in fractions of the image (default: whole image)
# --soft keeps faint parts joined to the object, such as a soft contact shadow; without it they count as stray marks.
# Every picture in a set must use the SAME crop box, or the object will jump when the site blends one into the next.
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

args = sys.argv[1:]
soft = '--soft' in args
src, out, *box = [v for v in args if v != '--soft']
a = np.array(Image.open(src).convert('RGBA'))
alpha = a[..., 3]
if alpha.min() > 16:
    sys.exit('This picture has no real transparency.')
level = 8 if soft else 96
labels, n = nd.label(alpha > level)
sizes = nd.sum(alpha > level, labels, range(1, n + 1))
main = labels == (np.argmax(sizes) + 1)
near = nd.binary_dilation(main, iterations=max(6, a.shape[0] // 160))     # soft edges and loose flakes that touch the object stay
removed = int(((alpha > 8) & ~near).sum())
alpha = np.where(near, alpha, 0)
alpha = np.where(alpha < 10, 0, alpha).astype('uint8')
a[..., 3] = alpha
a[alpha == 0] = 0
h, w = alpha.shape
l, t, r, b = [float(v) for v in box] if box else (0, 0, 1, 1)
crop = (round(l * w), round(t * h), round(r * w), round(b * h))
Image.fromarray(a).crop(crop).save(out, optimize=True)
ys, xs = np.where(main)
print(f'object {xs.min()},{ys.min()} to {xs.max()},{ys.max()} of {w}x{h}; stray pixels removed: {removed}; saved {crop[2]-crop[0]}x{crop[3]-crop[1]}')
