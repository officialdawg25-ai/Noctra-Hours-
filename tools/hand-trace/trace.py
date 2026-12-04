"""Trace the supplied hand image into individual strand polylines + glow nodes.

Usage: python3 -I trace.py <src.png> <outdir>
"""
import json, sys, math
import numpy as np
import cv2
from skimage.filters import sato
from skimage.morphology import skeletonize, remove_small_objects
from skimage.feature import blob_log

src, out = sys.argv[1], sys.argv[2]
S = 3  # working upscale
img = cv2.imread(src, cv2.IMREAD_COLOR)[:, :, ::-1].astype(np.float32) / 255
H0, W0 = img.shape[:2]
big = cv2.resize(img, (W0 * S, H0 * S), interpolation=cv2.INTER_LANCZOS4)
lum = big @ np.array([0.3, 0.55, 0.15], np.float32)

# Isolate thin bright filaments from the soft haze.
bg = cv2.GaussianBlur(lum, (0, 0), 6)
detail = np.clip(lum - bg, 0, None)
ridge = sato(cv2.GaussianBlur(detail, (0, 0), 0.8), sigmas=[1.5, 2.4], black_ridges=False)
ridge /= ridge.max()
np.save(f'{out}/ridge.npy', ridge)

thr = float(sys.argv[3]) if len(sys.argv) > 3 else 0.06
mask = ridge > thr
mask = remove_small_objects(mask, max_size=30)
skel = skeletonize(mask)

# --- skeleton graph → strands ------------------------------------------------
ys, xs = np.nonzero(skel)
pix = set(zip(ys.tolist(), xs.tolist()))
NB = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
def nbrs(p):
    y, x = p
    return [(y + dy, x + dx) for dy, dx in NB if (y + dy, x + dx) in pix]
deg = {p: len(nbrs(p)) for p in pix}
nodes = {p for p, d in deg.items() if d != 2}
visited_edges = set()
edges = []
def walk(a, b):
    path = [a, b]
    prev, cur = a, b
    while cur not in nodes:
        nxt = [q for q in nbrs(cur) if q != prev]
        if not nxt:
            break
        # prefer 4-neighbours to avoid diagonal shortcuts
        nxt.sort(key=lambda q: abs(q[0] - cur[0]) + abs(q[1] - cur[1]))
        prev, cur = cur, nxt[0]
        if (prev, cur) in visited_edges:
            break
        visited_edges.add((prev, cur))
        path.append(cur)
    return path
for n in nodes:
    for m in nbrs(n):
        if (n, m) in visited_edges:
            continue
        visited_edges.add((n, m))
        p = walk(n, m)
        visited_edges.add((p[-1], p[-2]))
        edges.append(p)
# pure loops (no nodes)
seen = set(q for e in edges for q in e)
for p in list(pix):
    if p in seen:
        continue
    loop = [p]
    seen.add(p)
    cur = p
    while True:
        nx = [q for q in nbrs(cur) if q not in seen]
        if not nx:
            break
        cur = nx[0]
        seen.add(cur)
        loop.append(cur)
    if len(loop) > 6:
        edges.append(loop)

# Merge edges through junctions by tangent continuity → long flowing strands.
def tangent(path, end):
    seg = path[-6:] if end else path[:6][::-1]
    (y0, x0), (y1, x1) = seg[0], seg[-1]
    v = np.array([x1 - x0, y1 - y0], float)
    return v / (np.linalg.norm(v) + 1e-9)
ends = {}
for i, e in enumerate(edges):
    ends.setdefault(e[0], []).append((i, 0))
    ends.setdefault(e[-1], []).append((i, 1))
used = [False] * len(edges)
strands = []
def extend(path):
    while True:
        tip = path[-1]
        t = tangent(path, True)
        best, bi = 0.55, None
        for (j, side) in ends.get(tip, []):
            if used[j]:
                continue
            e = edges[j] if side == 0 else edges[j][::-1]
            c = float(np.dot(t, tangent(e, False) * -1 * -1))
            if c > best:
                best, bi = c, (j, e)
        if not bi:
            return path
        used[bi[0]] = True
        path = path + bi[1][1:]
order = sorted(range(len(edges)), key=lambda i: -len(edges[i]))
for i in order:
    if used[i]:
        continue
    used[i] = True
    p = extend(list(edges[i]))
    p = extend(p[::-1])
    strands.append(p)

# Simplify, measure, sample colour from the source.
result = []
for p in strands:
    arr = np.array([[x, y] for y, x in p], np.float32)
    length = float(np.sum(np.linalg.norm(np.diff(arr, axis=0), axis=1))) if len(arr) > 1 else 0
    if length < 10 * S / 2:
        continue
    # smooth the pixel staircase, then simplify
    k = 5
    if len(arr) > k * 2:
        sm = arr.copy()
        for i in range(len(arr)):
            a, b = max(0, i - k), min(len(arr), i + k + 1)
            sm[i] = arr[a:b].mean(axis=0)
        sm[0], sm[-1] = arr[0], arr[-1]
        arr = sm
    approx = cv2.approxPolyDP(arr.reshape(-1, 1, 2), 0.9, False).reshape(-1, 2)
    if len(approx) < 2:
        continue
    yy = np.clip(arr[:, 1].astype(int), 0, big.shape[0] - 1)
    xx = np.clip(arr[:, 0].astype(int), 0, big.shape[1] - 1)
    vals = big[yy, xx]
    li = vals @ np.array([0.3, 0.55, 0.15], np.float32)
    col = vals[li >= np.percentile(li, 70)].mean(axis=0)
    strength = float(ridge[yy, xx].mean())
    result.append({'p': (approx / S).round(2).tolist(), 'c': (col * 255).round().astype(int).tolist(), 's': round(strength, 3), 'len': length / S})

# Glow nodes: small bright warm/white points.
small_l = img @ np.array([0.3, 0.55, 0.15], np.float32)
blobs = blob_log(np.clip(small_l - cv2.GaussianBlur(small_l, (0, 0), 3), 0, None), min_sigma=0.6, max_sigma=2.2, threshold=0.09)
dots = []
for y, x, s in blobs:
    yi, xi = int(y), int(x)
    v = small_l[yi, xi]
    c = img[yi, xi]
    # nodes are near-white / warm; strand highlights are blue-violet
    if v < 0.8 or (c[2] - c[0]) > 0.06:
        continue
    dots.append({'x': round(float(x), 1), 'y': round(float(y), 1), 'r': round(float(s * 1.414), 2), 'c': (c * 255).round().astype(int).tolist(), 'v': round(float(v), 2)})

json.dump({'w': W0, 'h': H0, 'strands': result, 'dots': dots}, open(f'{out}/trace.json', 'w'))
print('edges', len(edges), 'strands', len(result), 'dots', len(dots), 'points', sum(len(r['p']) for r in result))
