// CPU side of the descent's atmosphere: the same single-scattering model as the
// sky-view LUT shader, evaluated for a few directions to light the clouds and
// the aircraft consistently with the sky (sun colour, ambient, haze).
const RP = 6371e3, RA = 6471e3;
const KR = [5.5e-6, 13.0e-6, 22.4e-6], KM = 21e-6, HR = 8e3, HM = 1.2e3, G = 0.758;
export const SUN_I = 22;

function rsi(ro, rd, sr) {
  const b = 2 * (rd[0] * ro[0] + rd[1] * ro[1] + rd[2] * ro[2]);
  const c = ro[0] ** 2 + ro[1] ** 2 + ro[2] ** 2 - sr * sr;
  const d = b * b - 4 * c;
  if (d < 0) return [1e5, -1e5];
  return [(-b - Math.sqrt(d)) / 2, (-b + Math.sqrt(d)) / 2];
}

export function skyRadiance(rd, sun, alt = 2500, I = 12, J = 4) {
  const ro = [0, RP + alt, 0];
  const p = rsi(ro, rd, RA);
  if (p[0] > p[1]) return [0, 0, 0];
  const t0 = Math.max(p[0], 0), t1 = Math.min(p[1], 2e5);
  const ds = (t1 - t0) / I;
  const tr = [0, 0, 0], tm = [0, 0, 0];
  let odR = 0, odM = 0, t = t0 + ds * 0.5;
  const mu = rd[0] * sun[0] + rd[1] * sun[1] + rd[2] * sun[2];
  const pR = (3 / (16 * Math.PI)) * (1 + mu * mu);
  const pM = (3 / (8 * Math.PI)) * ((1 - G * G) * (mu * mu + 1)) / (Math.pow(1 + G * G - 2 * mu * G, 1.5) * (2 + G * G));
  for (let i = 0; i < I; i++) {
    const P = [ro[0] + rd[0] * t, ro[1] + rd[1] * t, ro[2] + rd[2] * t];
    const h = Math.hypot(P[0], P[1], P[2]) - RP;
    const oR = Math.exp(-h / HR) * ds, oM = Math.exp(-h / HM) * ds;
    odR += oR; odM += oM;
    const dj = rsi(P, sun, RA)[1] / J;
    let tj = dj * 0.5, jR = 0, jM = 0;
    for (let j = 0; j < J; j++) {
      const hj = Math.hypot(P[0] + sun[0] * tj, P[1] + sun[1] * tj, P[2] + sun[2] * tj) - RP;
      jR += Math.exp(-hj / HR) * dj; jM += Math.exp(-hj / HM) * dj;
      tj += dj;
    }
    for (let k = 0; k < 3; k++) {
      const at = Math.exp(-(KM * (odM + jM) + KR[k] * (odR + jR)));
      tr[k] += oR * at; tm[k] += oM * at;
    }
    t += ds;
  }
  return [0, 1, 2].map(k => SUN_I * (pR * KR[k] * tr[k] + pM * KM * tm[k]));
}

// Direct sunlight transmittance at altitude `alt`.
export function sunTransmittance(sun, alt = 2500) {
  const ro = [0, RP + alt, 0];
  const len = rsi(ro, sun, RA)[1];
  const J = 32, dj = len / J;
  let oR = 0, oM = 0;
  for (let j = 0; j < J; j++) {
    const t = (j + 0.5) * dj;
    const h = Math.hypot(ro[0] + sun[0] * t, ro[1] + sun[1] * t, ro[2] + sun[2] * t) - RP;
    oR += Math.exp(-h / HR) * dj; oM += Math.exp(-h / HM) * dj;
  }
  return KR.map(k => Math.exp(-(k * oR + KM * 1.1 * oM)));
}

// Everything the scene needs from the atmosphere for a given sun direction.
export function lightingFor(sun) {
  const T = sunTransmittance(sun);
  const sunCol = T.map(v => v * 1.6);
  const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
  const avg = dirs => { const s = [0, 0, 0]; dirs.forEach(d => { const r = skyRadiance(norm(d), sun); s[0] += r[0]; s[1] += r[1]; s[2] += r[2]; }); return s.map(x => x / dirs.length); };
  const upper = avg([[0, 1, 0], [0.7, 0.7, 0], [-0.7, 0.7, 0], [0, 0.7, 0.7], [0, 0.7, -0.7], [1, 0.25, 0], [-1, 0.25, 0], [0, 0.25, 1], [0, 0.25, -1]]);
  const horizon = avg([[1, 0.03, 0], [-1, 0.03, 0], [0, 0.03, 1], [0, 0.03, -1]]);
  // Cloud tops see the sky; cloud bases see the deck and the sea.
  const ambHigh = upper.map((v, k) => v * 0.9 + horizon[k] * 0.35);
  const ambLow = ambHigh.map((v, k) => v * 0.45 + sunCol[k] * 0.04);
  const fog = horizon.map(v => v * 0.9);
  return { sunCol, ambHigh, ambLow, fog, sunT: T };
}
