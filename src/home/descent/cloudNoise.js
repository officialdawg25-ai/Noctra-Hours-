// Tileable noise volumes for the cloud deck, generated once on the client.
//  - shape  (RGBA, N^3):  R = Perlin-Worley (billowy base), G/B/A = Worley fbm at
//                         increasing frequency, used to carve the base shape.
//  - detail (R,   M^3):   high-frequency Worley fbm that erodes cloud edges.
//  - weather (RG, W^2):   R = coverage, G = cloud type (how tall it grows).
// Deterministic (seeded), so every visit renders the same sky.

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Tileable Worley (cellular) noise: returns 1 - distance to nearest feature.
function worleyField(cells, rand) {
  const pts = new Float32Array(cells * cells * cells * 3);
  for (let i = 0; i < pts.length; i++) pts[i] = rand();
  return (x, y, z) => {
    // x,y,z in [0,1)
    const fx = x * cells, fy = y * cells, fz = z * cells;
    const ix = Math.floor(fx), iy = Math.floor(fy), iz = Math.floor(fz);
    let best = 9;
    for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const cx = ix + dx, cy = iy + dy, cz = iz + dz;
      const wx = ((cx % cells) + cells) % cells, wy = ((cy % cells) + cells) % cells, wz = ((cz % cells) + cells) % cells;
      const k = ((wz * cells + wy) * cells + wx) * 3;
      const px = cx + pts[k] - fx, py = cy + pts[k + 1] - fy, pz = cz + pts[k + 2] - fz;
      const d = px * px + py * py + pz * pz;
      if (d < best) best = d;
    }
    return 1 - Math.min(1, Math.sqrt(best));
  };
}

// Tileable gradient (Perlin) noise with a given period.
function perlinField(period, rand) {
  const g = new Float32Array(period * period * period * 3);
  for (let i = 0; i < period * period * period; i++) {
    const t = rand() * Math.PI * 2, u = rand() * 2 - 1, s = Math.sqrt(1 - u * u);
    g[i * 3] = s * Math.cos(t); g[i * 3 + 1] = s * Math.sin(t); g[i * 3 + 2] = u;
  }
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  const grad = (ix, iy, iz, x, y, z) => {
    const k = ((((iz % period) + period) % period * period + (((iy % period) + period) % period)) * period + (((ix % period) + period) % period)) * 3;
    return g[k] * x + g[k + 1] * y + g[k + 2] * z;
  };
  return (x, y, z) => {
    const fx = x * period, fy = y * period, fz = z * period;
    const ix = Math.floor(fx), iy = Math.floor(fy), iz = Math.floor(fz);
    const rx = fx - ix, ry = fy - iy, rz = fz - iz;
    const u = fade(rx), v = fade(ry), w = fade(rz);
    const l = (a, b, t) => a + (b - a) * t;
    const n = l(
      l(l(grad(ix, iy, iz, rx, ry, rz), grad(ix + 1, iy, iz, rx - 1, ry, rz), u), l(grad(ix, iy + 1, iz, rx, ry - 1, rz), grad(ix + 1, iy + 1, iz, rx - 1, ry - 1, rz), u), v),
      l(l(grad(ix, iy, iz + 1, rx, ry, rz - 1), grad(ix + 1, iy, iz + 1, rx - 1, ry, rz - 1), u), l(grad(ix, iy + 1, iz + 1, rx, ry - 1, rz - 1), grad(ix + 1, iy + 1, iz + 1, rx - 1, ry - 1, rz - 1), u), v),
      w);
    return n * 0.5 + 0.5;
  };
}

const remap = (v, a, b, c, d) => c + ((v - a) / (b - a)) * (d - c);
const sat = v => (v < 0 ? 0 : v > 1 ? 1 : v);

export function shapeVolume(N = 64) {
  const rand = rng(1337);
  const p1 = perlinField(4, rand), p2 = perlinField(8, rand), p3 = perlinField(16, rand);
  const w1 = worleyField(4, rand), w2 = worleyField(8, rand), w3 = worleyField(16, rand), w4 = worleyField(32, rand);
  const data = new Uint8Array(N * N * N * 4);
  let i = 0;
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, w = z / N;
    const per = p1(u, v, w) * 0.625 + p2(u, v, w) * 0.25 + p3(u, v, w) * 0.125;
    const a = w1(u, v, w), b = w2(u, v, w), c = w3(u, v, w), d = w4(u, v, w);
    const wf1 = a * 0.625 + b * 0.25 + c * 0.125;
    const wf2 = b * 0.625 + c * 0.25 + d * 0.125;
    const wf3 = c * 0.75 + d * 0.25;
    // Perlin-Worley: Perlin remapped by inverted Worley gives rounded billows.
    const pw = sat(remap(per, wf1 - 1, 1, 0, 1));
    data[i++] = Math.round(sat(pw) * 255);
    data[i++] = Math.round(sat(wf1) * 255);
    data[i++] = Math.round(sat(wf2) * 255);
    data[i++] = Math.round(sat(wf3) * 255);
  }
  return { data, size: N };
}

export function detailVolume(M = 32) {
  const rand = rng(4242);
  const w1 = worleyField(4, rand), w2 = worleyField(8, rand), w3 = worleyField(16, rand);
  const data = new Uint8Array(M * M * M);
  let i = 0;
  for (let z = 0; z < M; z++) for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
    const u = x / M, v = y / M, w = z / M;
    data[i++] = Math.round(sat(w1(u, v, w) * 0.625 + w2(u, v, w) * 0.25 + w3(u, v, w) * 0.125) * 255);
  }
  return { data, size: M };
}

export function weatherMap(W = 256) {
  const rand = rng(99);
  // 2D slices of tileable 3D Perlin give tileable 2D fbm.
  const f = [perlinField(4, rand), perlinField(8, rand), perlinField(16, rand), perlinField(32, rand)];
  const t = [perlinField(3, rand), perlinField(6, rand)];
  const data = new Uint8Array(W * W * 4);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / W;
    const cov = f[0](u, v, 0.3) * 0.5 + f[1](u, v, 0.3) * 0.25 + f[2](u, v, 0.3) * 0.15 + f[3](u, v, 0.3) * 0.1;
    const typ = t[0](u, v, 0.7) * 0.7 + t[1](u, v, 0.7) * 0.3;
    const k = (y * W + x) * 4;
    data[k] = Math.round(sat(remap(cov, 0.3, 0.72, 0, 1)) * 255);
    data[k + 1] = Math.round(sat(remap(typ, 0.35, 0.7, 0, 1)) * 255);
    data[k + 2] = 0;
    data[k + 3] = 255;
  }
  return { data, size: W };
}
