import * as THREE from 'three';

// Builds the cloud noise textures off the main thread (falls back to the main
// thread where workers are unavailable). The result is cached for the page.
let pending = null;

function toTextures({ shape, detail, weather }) {
  const vol = (src, format) => {
    const t = new THREE.Data3DTexture(src.data, src.size, src.size, src.size);
    t.format = format;
    t.type = THREE.UnsignedByteType;
    t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.unpackAlignment = 1;
    t.needsUpdate = true;
    return t;
  };
  const w = new THREE.DataTexture(weather.data, weather.size, weather.size, THREE.RGBAFormat, THREE.UnsignedByteType);
  w.wrapS = w.wrapT = THREE.RepeatWrapping;
  w.minFilter = w.magFilter = THREE.LinearFilter;
  w.needsUpdate = true;
  return { shape: vol(shape, THREE.RGBAFormat), detail: vol(detail, THREE.RedFormat), weather: w };
}

export function loadCloudTextures() {
  if (pending) return pending;
  pending = new Promise((resolve, reject) => {
    const viaMain = () => import('./cloudNoise.js').then(m => resolve({ shape: m.shapeVolume(64), detail: m.detailVolume(32), weather: m.weatherMap(256) })).catch(reject);
    let worker;
    try {
      worker = new Worker(new URL('./cloudNoise.worker.js', import.meta.url), { type: 'module' });
    } catch {
      viaMain();
      return;
    }
    worker.onmessage = (e) => { resolve(e.data); worker.terminate(); };
    worker.onerror = () => { worker.terminate(); viaMain(); };
    worker.postMessage({});
  }).then(toTextures);
  return pending;
}
