import cv2, numpy as np
src = cv2.imread('src.png'); H0, W0 = src.shape[:2]; S = 2
big = cv2.resize(src, (W0*S, H0*S), interpolation=cv2.INTER_LANCZOS4).astype(np.float32)
blur = cv2.GaussianBlur(big, (0,0), 1.2); big = np.clip(big + (big-blur)*0.6, 0, 255)
# Background = the purple backlight gradient: strands are thin, so a wide
# grey-opening removes them and leaves only the smooth light behind.
k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31))
bg = np.dstack([cv2.morphologyEx(big[...,c], cv2.MORPH_OPEN, k) for c in range(3)])
bg = cv2.GaussianBlur(bg, (0,0), 18)
fg = np.clip(big - bg*1.0, 0, 255)
a = np.clip(fg.max(axis=2) / 115.0, 0, 1)
a = np.clip((a - 0.04) / 0.96, 0, 1) ** 0.85
# keep a soft edge vignette so nothing ends in a hard line
h, w = a.shape; yy, xx = np.mgrid[0:h,0:w].astype(np.float32)
e = np.clip(np.minimum.reduce([xx/(w*.05), (w-1-xx)/(w*.05), yy/(h*.05), (h-1-yy)/(h*.05)]), 0, 1)
a *= e
a[a < 0.035] = 0
col = np.where(a[...,None] > 1e-3, np.clip(fg / np.maximum(a[...,None], 1e-3), 0, 255), 0)
col = np.clip(col * np.array([1.08, 0.97, 1.04], np.float32), 0, 255)
out = np.dstack([col, a*255]).astype(np.uint8)
cv2.imwrite('hand_clean.webp', out, [cv2.IMWRITE_WEBP_QUALITY, 78])
# preview on page background
page = np.full_like(big, (20, 17, 16))
comp = page*(1-a[...,None]) + col*a[...,None]
cv2.imwrite('clean_preview.png', np.hstack([cv2.resize(big,(W0,H0)), cv2.resize(comp,(W0,H0))]).astype(np.uint8))
import os; print(os.path.getsize('hand_clean.webp'))
