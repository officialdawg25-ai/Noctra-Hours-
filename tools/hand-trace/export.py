import json, cv2, numpy as np
src = cv2.imread('src.png')  # BGR 720x464
H0, W0 = src.shape[:2]
S = 2
big = cv2.resize(src, (W0*S, H0*S), interpolation=cv2.INTER_LANCZOS4).astype(np.float32)
blur = cv2.GaussianBlur(big, (0,0), 1.2)
big = np.clip(big + (big - blur) * 0.6, 0, 255)
# alpha: the hand itself stays fully opaque; the background haze dissolves softly into the page
h, w = big.shape[:2]
lum = (big @ np.array([0.11, 0.59, 0.3], np.float32)) / 255
hand = (lum > 0.2).astype(np.float32)
hand = cv2.dilate(hand, np.ones((9, 9), np.uint8))
hand = cv2.GaussianBlur(hand, (0, 0), 22)
hand = np.clip(hand * 2.2, 0, 1)
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
fx = np.minimum(xx / (w*0.22), (w-1-xx) / (w*0.08)); fy = np.minimum(yy / (h*0.25), (h-1-yy) / (h*0.16))
edge = np.clip(np.minimum(fx, fy), 0, 1)
edge = edge*edge*(3-2*edge)
haze = np.clip(lum * 3.0, 0, 1) * 0.55 * edge  # faint remnant of the original backlight
alpha = np.clip(np.maximum(hand, haze), 0, 1) * np.clip(edge * 1.6, 0, 1)
alpha = alpha*alpha*(3-2*alpha)
bgra = np.dstack([big, alpha*255]).astype(np.uint8)
cv2.imwrite('hand.webp', bgra, [cv2.IMWRITE_WEBP_QUALITY, 86])
d = json.load(open('trace.json'))
Q = 4000
strands = []
for s in d['strands']:
    pts = []
    for x, y in s['p']:
        pts += [round(x / W0 * Q), round(y / H0 * Q)]
    strands.append(pts)
dots = [[round(o['x']/W0*Q), round(o['y']/H0*Q), round(o['r'],2)] for o in d['dots']]
js = '// Generated from the supplied hand graphic by tools/trace-hand.py — do not edit by hand.\n'
js += f'export const Q = {Q};\nexport const ASPECT = {W0/H0:.5f};\n'
js += 'export const STRANDS = ' + json.dumps(strands, separators=(',',':')) + ';\n'
js += 'export const NODES = ' + json.dumps(dots, separators=(',',':')) + ';\n'
open('handTrace.js','w').write(js)
print(W0, H0, len(strands), len(dots))
