# How exactly does one cleaned stage line up with another?   python align.py bean-025 bean-190
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

A, B = [np.array(Image.open(f'../image-prompts/clean/{n}.png')).astype(float) for n in sys.argv[1:3]]
a, b = A[..., 3] > 127, B[..., 3] > 127
m = nd.binary_erosion(a & b, iterations=25)
edges = [nd.sobel(nd.gaussian_filter(X[..., :3].mean(-1), 2), 0) * m for X in (A, B)]
F = np.fft.ifft2(np.fft.fft2(edges[0]) * np.conj(np.fft.fft2(edges[1]))).real
i = np.unravel_index(F.argmax(), F.shape)
shift = [int(v - s if v > s // 2 else v) for v, s in zip(i, F.shape)]
colour = '#' + ''.join(f'{int(v):02X}' for v in B[m][:, :3].mean(0))
print(f'outline overlap {100 * (a & b).sum() / (a | b).sum():.2f}%, texture shift {shift} px, mean colour {colour}')
