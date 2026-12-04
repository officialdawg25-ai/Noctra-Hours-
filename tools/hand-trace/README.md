# Hand trace pipeline

Regenerates the hero hand assets from the supplied hand graphic.

1. `python3 -I trace.py <crop.png> <outdir> 0.025` — extracts every visible strand as a polyline (ridge filter → skeleton → strand graph) and the graphic's glowing nodes → `trace.json`.
2. `python3 -I export.py` (run inside the out dir, beside `src.png` and `trace.json`) — writes `hand.webp` (2× upscale, soft alpha so it blends into the page) and `handTrace.js`.

Copy the results to `public/hero/hand.webp` and `src/hero/emergence/handTrace.js`.
Requires: numpy, opencv-python-headless, scikit-image, scipy.
