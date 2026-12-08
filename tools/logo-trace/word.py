import cv2, numpy as np, sys
img = cv2.imread(sys.argv[1], cv2.IMREAD_GRAYSCALE)
y0, y1, x0, x1 = 470, 560, 210, 920
crop = img[y0:y1, x0:x1]
S = 8
big = cv2.resize(crop, None, fx=S, fy=S, interpolation=cv2.INTER_CUBIC)
big = cv2.GaussianBlur(big, (0, 0), S * 0.45)
_, bw = cv2.threshold(big, 120, 255, cv2.THRESH_BINARY_INV)
cnts, hier = cv2.findContours(bw, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
d = []
for c in cnts:
    if cv2.contourArea(c) < 40 * S: continue
    ap = cv2.approxPolyDP(c, 0.35 * S, True).reshape(-1, 2) / S
    ap[:, 0] += x0; ap[:, 1] += y0
    d.append('M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in ap) + 'Z')
ys = [c[:, 0, 1].min() / S + y0 for c in cnts]; ye = [c[:, 0, 1].max() / S + y0 for c in cnts]
xs = [c[:, 0, 0].min() / S + x0 for c in cnts]; xe = [c[:, 0, 0].max() / S + x0 for c in cnts]
print('bbox', min(xs), min(ys), max(xe), max(ye), 'paths', len(d), 'chars', sum(map(len, d)))
open(sys.argv[2], 'w').write(''.join(d))
