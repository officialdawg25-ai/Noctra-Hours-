# Hand trace pipeline

Regenerates the hero hand assets from the supplied hand graphic.

1. `python3 -I trace.py <crop.png> <outdir> 0.025` — extracts every visible strand as a polyline (ridge filter → skeleton → strand graph) and the graphic's glowing nodes → `trace.json`.
2. `python3 -I export_clean.py` (same dir) — the current production asset. Removes the photo's backlight haze ("steam") by background subtraction (morphological opening per channel → blur → subtract), derives alpha from the remaining luminance, and writes `hand_clean.webp`. The shipped `public/hero/hand.webp` is this output re-encoded with Pillow (quality 80, method 6, alpha_quality 70).
3. `python3 -I export.py` (run inside the out dir, beside `src.png` and `trace.json`) — writes `handTrace.js` (and the older soft-alpha `hand.webp`, superseded by step 2).

Copy the results to `public/hero/hand.webp` and `src/hero/emergence/handTrace.js`.
Requires: numpy, opencv-python-headless, scikit-image, scipy.
