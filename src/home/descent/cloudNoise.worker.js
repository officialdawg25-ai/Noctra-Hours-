import { shapeVolume, detailVolume, weatherMap } from './cloudNoise.js';

self.onmessage = (e) => {
  const { shape = 64, detail = 32, weather = 256 } = e.data || {};
  const a = shapeVolume(shape), b = detailVolume(detail), c = weatherMap(weather);
  self.postMessage({ shape: a, detail: b, weather: c }, [a.data.buffer, b.data.buffer, c.data.buffer]);
};
