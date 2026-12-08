import cv2, numpy as np, json, sys
img = cv2.imread(sys.argv[1], cv2.IMREAD_GRAYSCALE)
H, W = img.shape
print('size', W, H)
_, bw = cv2.threshold(img, 128, 255, cv2.THRESH_BINARY_INV)
# bird region: y < 380
bird = bw.copy(); bird[380:] = 0
cnts, _ = cv2.findContours(bird, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
polys = []
for c in cnts:
    a = cv2.contourArea(c)
    if a < 60: continue
    ap = cv2.approxPolyDP(c, 0.012 * cv2.arcLength(c, True), True)
    pts = ap.reshape(-1, 2).tolist()
    polys.append({'area': a, 'pts': pts})
for p in sorted(polys, key=lambda p: -p['area']): print(int(p['area']), p['pts'])
json.dump(polys, open(sys.argv[2], 'w'))
