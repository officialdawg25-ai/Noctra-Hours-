// Renders the poster frames used when the live scene is unavailable.
// 1. npx vite --port 5173   2. node tools/descent-poster/render.cjs <outdir>
// Produces <outdir>/<name>-l.png (1600×1000) and <name>-p.png (900×1600);
// convert to WebP into public/descent/.
const { chromium } = require('playwright');
const out = process.argv[2] || '.';
const FRAMES = { arrival: 0, aircraft: 0.29, ground: 0.97 };
const SIZES = { l: [1600, 1000], p: [900, 1600] };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [k, [w, h]] of Object.entries(SIZES)) {
    const pg = await b.newPage({ viewport: { width: w, height: h } });
    for (const [name, p] of Object.entries(FRAMES)) {
      await pg.goto(`http://localhost:5173/tools/descent-poster/capture.html?p=${p}&q=high`);
      await pg.waitForFunction('window.__done === true', null, { timeout: 180000 });
      await pg.screenshot({ path: `${out}/${name}-${k}.png` });
      console.log(name, k);
    }
    await pg.close();
  }
  await b.close();
})();
