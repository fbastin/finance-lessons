"""Draws the lesson-01 paths in ink on the blank sheet of a desk photo, for the list of lessons.

usage (at the root of the repository):
  node tools/hero/paths.mjs > /tmp/paths.json
  python3 tools/hero/hero.py tools/hero/desk.jpg /tmp/paths.json shared/img/hero.jpg
  then resize to 1600 px wide (quality 82).

desk.jpg comes from an image model (Qwen-Image-Edit, text to image) (a top-down desk with a blank cream sheet, no drawing:
models write fake numbers on any chart they draw). The sheet is found as the bright, pale
region; the paths are drawn on it with a log scale, and multiplied onto the paper like ink.
"""
import json, math, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter

desk_path, paths_path, out_path = sys.argv[1:4]
desk = Image.open(desk_path).convert('RGB')
d = json.load(open(paths_path))
W, H = desk.size

# The sheet: pixels that are bright and not very saturated. It lies in perspective, a
# quadrilateral found by its extreme points. The chart is turned on the sheet so that time
# runs up to the right: its origin is the lowest corner, its time axis goes to the rightmost
# corner, its wealth axis to the leftmost.
import numpy as np
a = np.asarray(desk.convert('HSV')).astype(int)
from scipy import ndimage
mask = (a[..., 2] > 170) & (a[..., 1] < 90) & (a[..., 1] > 12)   # pale, but not the white window
labels, n = ndimage.label(ndimage.binary_opening(mask, iterations=3))
sizes = ndimage.sum(mask, labels, range(1, n + 1))
ys, xs = np.nonzero(labels == 1 + int(np.argmax(sizes)))       # the largest pale region
def corner(score):
    i = np.argmax(score)
    return float(xs[i]), float(ys[i])
TL, BL, BR, TR = corner(-xs + 0.01 * ys), corner(ys + 0.01 * xs), corner(xs - 0.01 * ys), corner(-ys - 0.01 * xs)
print('sheet corners', BL, BR, TR, TL)

# The drawing is made on a flat sheet of CW x CH pixels, then warped onto the quadrilateral.
CW, CH = 2400, 2000
mx, my = 0.10 * CW, 0.12 * CH
px0, px1, py0, py1 = mx, CW - mx, my, CH - my
T = d['T']
finals = sorted(v for p in d['paths'] for v in p)
lo = min(finals[int(0.01 * len(finals))], 1) / 1.1
hi = max(finals[int(0.995 * len(finals))], d['mean'][-1]) * 1.05
S = 1
X = lambda t: px0 + (px1 - px0) * t / T
Y = lambda v: py1 - (py1 - py0) * (math.log(max(v, lo)) - math.log(lo)) / (math.log(hi) - math.log(lo))

ink = Image.new('RGB', (CW, CH), 'white')
g = ImageDraw.Draw(ink)
NAVY, ORANGE, GRID, GREY = (31, 52, 102), (196, 96, 46), (205, 214, 226), (150, 150, 150)

def dashed(points, color, width, on, off):
    acc, draw_on = 0.0, True
    for (ax, ay), (bx, by) in zip(points, points[1:]):
        seg = math.hypot(bx - ax, by - ay)
        pos = 0.0
        while pos < seg:
            left = (on if draw_on else off) - acc
            step = min(left, seg - pos)
            if draw_on:
                f0, f1 = pos / seg, (pos + step) / seg
                g.line([(ax + (bx - ax) * f0, ay + (by - ay) * f0), (ax + (bx - ax) * f1, ay + (by - ay) * f1)], fill=color, width=width)
            pos += step
            acc += step
            if acc >= (on if draw_on else off) - 1e-9:
                acc, draw_on = 0.0, not draw_on

# A faint grid: every 5 years, and the wealths 0.5, 1, 2, 5, 10, 20.
for yr in range(0, 31, 5):
    g.line([(X(yr * 12), py0), (X(yr * 12), py1)], fill=GRID, width=4)
for v in [0.5, 1, 2, 5, 10, 20]:
    if lo <= v <= hi:
        g.line([(px0, Y(v)), (px1, Y(v))], fill=GRID, width=4)
g.line([(px0, py0), (px0, py1), (px1, py1)], fill=NAVY, width=7)
dashed([(px0, Y(1)), (px1, Y(1))], GREY, 4, 8, 22)

# The paths, light; then the median (dashed navy) and the expectation (dotted orange).
layer = Image.new('L', ink.size, 0)
gl = ImageDraw.Draw(layer)
for p in d['paths']:
    gl.line([(X(t), Y(v)) for t, v in enumerate(p)], fill=255, width=3, joint='curve')
ink.paste(Image.new('RGB', ink.size, (118, 128, 150)), mask=layer.point(lambda v: int(v * 0.42)))
dashed([(X(t), Y(v)) for t, v in enumerate(d['median'])], NAVY, 13, 60, 34)
dashed([(X(t), Y(v)) for t, v in enumerate(d['mean'])], ORANGE, 14, 12, 30)

# Homography from the photo (output) to the flat drawing (input), for Image.transform.
def homography(src, dst):
    A, b = [], []
    for (x, y), (u, v) in zip(src, dst):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.append(u)
        A.append([0, 0, 0, x, y, 1, -v * x, -v * y]); b.append(v)
    return np.linalg.solve(np.array(A, float), np.array(b, float)).tolist()
coeffs = homography([TL, TR, BR, BL], [(0, 0), (CW, 0), (CW, CH), (0, CH)])
ink = ink.transform((W, H), Image.PERSPECTIVE, coeffs, Image.BICUBIC, fillcolor='white')
ink = ink.filter(ImageFilter.GaussianBlur(0.5))
out = ImageChops.multiply(desk, ink)
out.save(out_path, quality=84, optimize=True, progressive=True)
print('wrote', out_path)
