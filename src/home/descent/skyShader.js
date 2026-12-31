// Atmosphere for THE DESCENT, rendered as linear HDR radiance:
//  - a sky-view LUT from physically based single scattering (Rayleigh + Mie),
//    shared by the sky, the haze, the cloud ambient light and the aircraft's
//    reflections, so everything is lit by the same atmosphere;
//  - a raymarched cumulus deck from tileable Perlin-Worley volumes with
//    dual-lobe phase, multiple-scattering octaves and sun shadowing;
//  - a sea beneath it that receives the clouds' shadows.
// Clouds are marched at reduced resolution and accumulated over frames; a
// final pass adds god rays, depth of field, motion blur, bloom and ACES.

export const SKY_VERT = /* glsl */`
varying vec2 vNdc;
void main() {
  vNdc = position.xy;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

export const COPY_VERT = /* glsl */`varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// ---- sky-view LUT -------------------------------------------------------
// u: azimuth, v: elevation with more texels near the horizon.
const LUT_MAP = /* glsl */`
#define PI 3.14159265
vec2 dirToLut(vec3 rd) {
  float az = atan(rd.x, -rd.z);
  float el = asin(clamp(rd.y, -1.0, 1.0));
  float v = 0.5 + 0.5 * sign(el) * sqrt(abs(el) / (0.5 * PI));
  return vec2(az / (2.0 * PI) + 0.5, v);
}
vec3 lutToDir(vec2 uv) {
  float s = uv.y - 0.5;
  float el = sign(s) * (2.0 * s) * (2.0 * s) * 0.5 * PI;
  float az = (uv.x - 0.5) * 2.0 * PI;
  return vec3(sin(az) * cos(el), sin(el), -cos(az) * cos(el));
}`;

export const ATMOS_LUT_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform vec3 uSunDir;
uniform float uSunI;
${LUT_MAP}
#define RP 6371e3
#define RA 6471e3
vec2 rsi(vec3 r0, vec3 rd, float sr) {
  float a = dot(rd, rd), b = 2.0 * dot(rd, r0), c = dot(r0, r0) - sr * sr;
  float d = b * b - 4.0 * a * c;
  if (d < 0.0) return vec2(1e5, -1e5);
  return vec2((-b - sqrt(d)) / (2.0 * a), (-b + sqrt(d)) / (2.0 * a));
}
vec3 atmosphere(vec3 r, vec3 r0, vec3 pSun) {
  const vec3 kRlh = vec3(5.5e-6, 13.0e-6, 22.4e-6);
  const float kMie = 21e-6, shRlh = 8e3, shMie = 1.2e3, g = 0.758;
  vec2 p = rsi(r0, r, RA);
  if (p.x > p.y) return vec3(0.0);
  p.y = min(p.y, 2.0e5);
  p.x = max(p.x, 0.0);
  const int I = 20; const int J = 6;
  float iStep = (p.y - p.x) / float(I);
  float iTime = p.x + iStep * 0.5;
  vec3 totR = vec3(0.0), totM = vec3(0.0);
  float odR = 0.0, odM = 0.0;
  float mu = dot(r, pSun), mumu = mu * mu, gg = g * g;
  float pR = 3.0 / (16.0 * PI) * (1.0 + mumu);
  float pM = 3.0 / (8.0 * PI) * ((1.0 - gg) * (mumu + 1.0)) / (pow(1.0 + gg - 2.0 * mu * g, 1.5) * (2.0 + gg));
  for (int i = 0; i < I; i++) {
    vec3 iPos = r0 + r * iTime;
    float h = length(iPos) - RP;
    float oR = exp(-h / shRlh) * iStep, oM = exp(-h / shMie) * iStep;
    odR += oR; odM += oM;
    float jStep = rsi(iPos, pSun, RA).y / float(J);
    float jTime = jStep * 0.5, jR = 0.0, jM = 0.0;
    for (int j = 0; j < J; j++) {
      vec3 jPos = iPos + pSun * jTime;
      float hj = length(jPos) - RP;
      jR += exp(-hj / shRlh) * jStep; jM += exp(-hj / shMie) * jStep;
      jTime += jStep;
    }
    vec3 attn = exp(-(kMie * (odM + jM) + kRlh * (odR + jR)));
    totR += oR * attn; totM += oM * attn;
    iTime += iStep;
  }
  return uSunI * (pR * kRlh * totR + pM * kMie * totM);
}
void main() {
  vec3 rd = lutToDir(vUv);
  // Below the horizon the deck and sea take over; keep a smooth horizon value.
  vec3 r = normalize(vec3(rd.x, max(rd.y, 0.004), rd.z));
  vec3 c = atmosphere(r, vec3(0.0, RP + 2500.0, 0.0), uSunDir);
  gl_FragColor = vec4(c, 1.0);
}`;

// ---- clouds, sky and sea ------------------------------------------------
export const skyFrag = ({ steps, lightSteps }) => /* glsl */`
precision highp float;
precision highp sampler3D;
varying vec2 vNdc;
uniform vec3 uCamPos;
uniform mat4 uInvProj;
uniform mat4 uCamWorld;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uAmbHigh;
uniform vec3 uAmbLow;
uniform float uTime;
uniform float uMaxDist;
uniform float uFg;
uniform float uUnder;
uniform float uDusk;
uniform float uFrame;
uniform vec2 uRes;
uniform sampler3D uShape;
uniform sampler3D uDetail;
uniform sampler2D uWeather;
uniform sampler2D uSkyLut;

#define CB 1500.0
#define CT 3500.0
#define STEPS ${steps}
#define LSTEPS ${lightSteps}
${LUT_MAP}

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) { s += a * noise(p); p = m * p; a *= 0.5; }
  return s;
}
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float remap(float v, float a, float b, float c, float d) { return c + (v - a) / (b - a) * (d - c); }

// ---- sky ----
vec3 skyLut(vec3 rd) { return texture2D(uSkyLut, dirToLut(rd)).rgb; }
vec3 skyCol(vec3 rd) {
  vec3 c = skyLut(rd);
  float s = dot(rd, uSunDir);
  // Sun disc (0.27° radius) with limb darkening; very bright so it blooms.
  float d = acos(clamp(s, -1.0, 1.0)) / 0.0047;
  float limb = d < 1.0 ? (0.4 + 0.6 * sqrt(1.0 - d * d)) : 0.0;
  c += uSunCol * limb * 900.0 * smoothstep(1.0, 0.86, d);
  if (rd.y < 0.0) c = mix(c, skyLut(vec3(rd.x, 0.0, rd.z)) * 0.85, clamp(-rd.y * 6.0, 0.0, 1.0));
  return c;
}
// Under the deck: the grey cloud base overhead and a slot of evening light on
// the horizon where the deck ends.
vec3 underSky(vec3 rd) {
  float y = max(rd.y, 0.0);
  float s = max(dot(normalize(vec3(rd.x, 0.0, rd.z)), normalize(vec3(uSunDir.x, 0.0, uSunDir.z))), 0.0);
  vec3 base = mix(uAmbLow * 0.5, vec3(0.05, 0.065, 0.09), 0.55) * mix(1.0, 0.75, uDusk);
  vec3 slot = skyLut(normalize(vec3(rd.x, 0.01, rd.z))) * (0.3 + 0.55 * pow(s, 6.0));
  // through gaps in the deck: the real sky, a little veiled
  vec3 up = skyLut(normalize(vec3(rd.x, max(rd.y, 0.02), rd.z))) * 0.85 + base * 0.3;
  return mix(slot, up, smoothstep(0.0, 0.06, y));
}
vec3 bgSky(vec3 rd) { return mix(skyCol(rd), underSky(rd), uUnder); }
vec3 hazeSky(vec3 rd) { return mix(skyLut(normalize(vec3(rd.x, 0.02, rd.z))), underSky(normalize(vec3(rd.x, 0.0, rd.z))), uUnder); }

// ---- clouds ----
vec2 wind() { return vec2(uTime * 2.2, uTime * 0.7); }
float gDetail = 1.0;
float density(vec3 p, bool cheap) {
  if (p.y < CB || p.y > CT) return 0.0;
  vec2 wq = (p.xz + wind() * 0.6) / 26000.0;
  vec4 w = texture2D(uWeather, wq);
  float cov = w.r;
  if (cov < 0.02) return 0.0;
  float top = CB + (CT - CB) * mix(0.36, 1.0, w.g * w.g);
  float hn = (p.y - CB) / (top - CB);
  if (hn > 1.0) return 0.0;
  float hg = clamp(remap(hn, 0.0, 0.08, 0.0, 1.0), 0.0, 1.0) * clamp(remap(hn, 0.45 + 0.25 * w.g, 1.0, 1.0, 0.0), 0.0, 1.0);
  vec3 q = vec3(p.x + wind().x, p.y, p.z + wind().y) / 4200.0;
  vec4 s = texture(uShape, q);
  float wf = s.g * 0.625 + s.b * 0.25 + s.a * 0.125;
  float base = remap(s.r, wf - 1.0, 1.0, 0.0, 1.0) * hg;
  cov *= 0.82;
  float c = clamp(remap(base, 1.0 - cov, 1.0, 0.0, 1.0), 0.0, 1.0) * cov;
  if (c <= 0.0 || cheap) return c;
  float dn = texture(uDetail, p / 760.0 + vec3(uTime * 0.004, 0.0, 0.0)).r;
  float dm = mix(dn, 1.0 - dn, clamp(hn * 4.0, 0.0, 1.0));
  c = clamp(remap(c, dm * 0.42 * gDetail, 1.0, 0.0, 1.0), 0.0, 1.0);
  return c;
}

float hgP(float mu, float g) { float g2 = g * g; return (1.0 - g2) / (12.566 * pow(1.0 + g2 - 2.0 * g * mu, 1.5)); }

vec4 march(vec3 ro, vec3 rd, float tMax) {
  float t0, t1;
  if (abs(rd.y) < 1e-4) {
    if (ro.y < CB || ro.y > CT) return vec4(0.0, 0.0, 0.0, 1.0);
    t0 = 0.0; t1 = 40000.0;
  } else {
    float ta = (CB - ro.y) / rd.y, tb = (CT - ro.y) / rd.y;
    t0 = max(min(ta, tb), 0.0); t1 = max(ta, tb);
  }
  t1 = min(t1, min(tMax, 42000.0));
  if (t1 <= t0) return vec4(0.0, 0.0, 0.0, 1.0);

  float mu = dot(rd, uSunDir);
  float phase = mix(hgP(mu, 0.78), hgP(mu, -0.25), 0.35);
  vec3 sunC = uSunCol * mix(1.0, 0.3, uUnder);
  vec3 hazeC = hazeSky(rd);
  float jitter = ign(gl_FragCoord.xy + uFrame * vec2(5.588, 3.17));
  float t = t0;
  float dt = 30.0 + t0 * 0.012;
  t += dt * jitter;
  vec3 acc = vec3(0.0);
  float T = 1.0;
  for (int i = 0; i < STEPS; i++) {
    if (t > t1 || T < 0.015) break;
    dt = clamp(30.0 + t * 0.012, 30.0, 520.0);
    vec3 p = ro + rd * t;
    gDetail = exp(-t * 0.00007);
    float c = density(p, false);
    if (c > 0.002) {
      float sigma = c * 0.075;
      float od = 0.0;
      float ls = 55.0;
      vec3 lp = p;
      for (int j = 0; j < LSTEPS; j++) {
        lp += uSunDir * ls;
        od += density(lp, true) * ls;
        ls *= 2.0;
      }
      od *= 0.075;
      float e = exp(-od) * phase + 0.5 * exp(-od * 0.5) * hgP(mu, 0.39) + 0.25 * exp(-od * 0.25) * hgP(mu, 0.2);
      float powder = 1.0 - exp(-c * 9.0);
      e *= mix(1.0, powder, 0.55 * (0.5 - 0.5 * mu));
      float hn = clamp((p.y - CB) / (CT - CB), 0.0, 1.0);
      vec3 amb = mix(uAmbLow, uAmbHigh, sqrt(hn));
      // below the deck, cloud bases are lit by the bright horizon and the sea
      amb = mix(amb, hazeC * 0.7 + vec3(0.02, 0.03, 0.045), uUnder * (1.0 - hn));
      vec3 S = sunC * e * 13.0 + amb * mix(1.0, 1.1, uUnder) * (0.45 + 0.55 * hn);
      // aerial perspective: distant cloud takes on the colour of the air
      S = mix(S, hazeC, 1.0 - exp(-t * 0.00003));
      float Tr = exp(-sigma * dt);
      acc += T * S * (1.0 - Tr);
      T *= Tr;
    } else if (c <= 0.0) {
      t += dt * 0.6;
    }
    t += dt;
  }
  // Thin out the haze in front of the clouds as well.
  return vec4(acc, T);
}

// Transmittance of sunlight through the deck, seen from a point on the sea.
float cloudShadow(vec3 p) {
  float od = 0.0;
  for (int i = 0; i < 5; i++) {
    float h = CB + (CT - CB) * (float(i) + 0.5) / 5.0;
    vec3 q = p + uSunDir * ((h - p.y) / max(uSunDir.y, 0.02));
    od += density(q, true);
  }
  return exp(-od * 0.075 * (CT - CB) / 5.0 * 0.35);
}

// ---- the sea ----
vec3 seaCol(vec3 p, vec3 rd, float t) {
  vec2 g = p.xz;
  float tm = uTime;
  vec2 e = vec2(0.6, 0.0);
  float fade = exp(-t * 0.00022);
  float h0 = fbm(g * 0.012 + vec2(tm * 0.08, tm * 0.03)) + 0.5 * fbm(g * 0.045 - vec2(tm * 0.11, 0.0));
  float hx = fbm((g + e.xy) * 0.012 + vec2(tm * 0.08, tm * 0.03)) + 0.5 * fbm((g + e.xy) * 0.045 - vec2(tm * 0.11, 0.0));
  float hz = fbm((g + e.yx) * 0.012 + vec2(tm * 0.08, tm * 0.03)) + 0.5 * fbm((g + e.yx) * 0.045 - vec2(tm * 0.11, 0.0));
  vec3 n = normalize(vec3((h0 - hx) * 2.2 * fade, 1.0, (h0 - hz) * 2.2 * fade));
  vec3 r = reflect(rd, n);
  r.y = abs(r.y);
  float fres = 0.02 + 0.98 * pow(1.0 - max(dot(-rd, n), 0.0), 5.0);
  float sh = cloudShadow(p);
  vec3 water = vec3(0.004, 0.014, 0.026) * (0.3 + 0.7 * sh) + uAmbLow * 0.02;
  vec3 refl = mix(hazeSky(r) * 0.55, underSky(r), uUnder);
  vec3 col = mix(water, refl, fres);
  // sun glitter, in and out of the clouds' shadows
  vec3 sd = normalize(vec3(uSunDir.x, max(uSunDir.y, 0.01), uSunDir.z));
  float gl = pow(max(dot(r, sd), 0.0), 260.0) * 6.0 + pow(max(dot(r, sd), 0.0), 30.0) * 0.12;
  col += uSunCol * gl * sh * mix(0.6, 0.35, uUnder) * fade;
  // distant coastal lights on the horizon at dusk
  float far = smoothstep(20000.0, 34000.0, t) * uUnder;
  float cell = floor(atan(rd.x, -rd.z) * 900.0);
  float lit = step(0.72, hash(vec2(cell, 3.0))) * smoothstep(0.45, -0.1, abs(rd.x + 0.15));
  col += vec3(1.0, 0.55, 0.22) * lit * far * 0.8 * (0.5 + 0.5 * hash(vec2(cell, 9.0))) * uDusk;
  return mix(col, hazeSky(rd), 1.0 - exp(-t * 0.00008));
}

void main() {
  vec4 vp = uInvProj * vec4(vNdc, 1.0, 1.0);
  vec3 rd = normalize((uCamWorld * vec4(normalize(vp.xyz / vp.w), 0.0)).xyz);
  vec3 ro = uCamPos;
  float tg = rd.y < 0.0 ? -ro.y / rd.y : 1e9;
  if (uFg > 0.5) {
    vec4 cl = march(ro, rd, min(uMaxDist, tg));
    gl_FragColor = vec4(cl.rgb, 1.0 - cl.a);
    return;
  }
  vec3 bg;
  if (rd.y < 0.0) {
    bg = seaCol(ro + rd * tg, rd, tg);
    bg = mix(bg, bgSky(normalize(vec3(rd.x, 0.0, rd.z))), smoothstep(-0.015, 0.0, rd.y));
  } else bg = bgSky(rd);
  vec4 cl = march(ro, rd, tg);
  vec3 col = bg * cl.a + cl.rgb;
  // alpha keeps the view-ray transmittance for the god-ray pass
  gl_FragColor = vec4(min(col, vec3(4000.0)), cl.a);
}`;

// Resolve: blend the new frame into the history (removes sampling noise).
export const RESOLVE_FRAG = /* glsl */`
uniform sampler2D tCur;
uniform sampler2D tPrev;
uniform float uAlpha;
varying vec2 vUv;
void main() {
  vec4 c = texture2D(tCur, vUv);
  vec4 h = texture2D(tPrev, vUv);
  // clamp extreme values (the sun) before blending so history never smears
  c.rgb = min(c.rgb, vec3(60.0));
  gl_FragColor = mix(h, c, uAlpha);
}`;

// Upsample the cloud history into the HDR scene target with a Catmull-Rom
// filter (sharper than bilinear); alpha 0 marks "background" for the post pass.
export const COMPOSE_FRAG = /* glsl */`
uniform sampler2D tMap;
uniform vec2 uSize;
varying vec2 vUv;
vec3 catmull(vec2 uv) {
  vec2 sp = uv * uSize - 0.5;
  vec2 tp = floor(sp);
  vec2 f = sp - tp;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
  vec2 w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
  vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));
  vec2 w3 = f * f * (-0.5 + 0.5 * f);
  vec2 w12 = w1 + w2;
  vec2 o12 = w2 / w12;
  vec2 t0 = (tp - 0.5) / uSize, t3 = (tp + 2.5) / uSize, t12 = (tp + 0.5 + o12) / uSize;
  vec3 c = vec3(0.0);
  c += texture2D(tMap, vec2(t12.x, t0.y)).rgb * w12.x * w0.y;
  c += texture2D(tMap, vec2(t0.x, t12.y)).rgb * w0.x * w12.y;
  c += texture2D(tMap, vec2(t12.x, t12.y)).rgb * w12.x * w12.y;
  c += texture2D(tMap, vec2(t3.x, t12.y)).rgb * w3.x * w12.y;
  c += texture2D(tMap, vec2(t12.x, t3.y)).rgb * w12.x * w3.y;
  return c / (w12.x * w0.y + w0.x * w12.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y);
}
void main() { gl_FragColor = vec4(max(catmull(vUv), vec3(0.0)), 0.0); }`;

// Final: depth of field on the background, directional motion blur, god rays,
// bloom, ACES filmic tone mapping (as three.js), sRGB, vignette and grain.
export const FINAL_FRAG = /* glsl */`
uniform sampler2D tScene;
uniform sampler2D tCloud;
uniform vec2 uTexel;
uniform vec2 uCloudTexel;
uniform vec2 uSunUv;
uniform float uRays;
uniform vec3 uSunCol;
uniform float uDof;
uniform vec2 uMotion;
uniform vec2 uCamMotion;
uniform float uExposure;
uniform float uTime;
uniform float uAspect;
varying vec2 vUv;

vec3 RRTAndODTFit(vec3 v) { vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
vec3 acesFilmic(vec3 color) {
  const mat3 IN = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
  const mat3 OUT = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
  color *= uExposure / 0.6;
  color = OUT * RRTAndODTFit(IN * color);
  return clamp(color, 0.0, 1.0);
}
vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec4 s = texture2D(tScene, vUv);
  vec3 c = s.rgb;
  float plane = s.a;
  float jit = hash(gl_FragCoord.xy + fract(uTime) * 61.0);

  // Background: depth of field (focus on the aircraft) and camera motion blur.
  if (plane < 0.99 && (uDof > 0.01 || dot(uCamMotion, uCamMotion) > 1e-8)) {
    vec3 acc = vec3(0.0); float wsum = 0.0;
    for (int i = 0; i < 12; i++) {
      float fi = (float(i) + jit) / 12.0;
      float a = fi * 6.2832 * 2.618;
      vec2 o = vec2(cos(a), sin(a)) * sqrt(fi) * uDof * 7.0 * uTexel + uCamMotion * (fi - 0.5);
      vec4 q = texture2D(tScene, vUv + o);
      float w = 1.0 - q.a; // do not pull the sharp aircraft into the blur
      acc += q.rgb * w; wsum += w;
    }
    if (wsum > 0.0) c = mix(c, acc / wsum, 1.0 - plane);
  }
  // Aircraft: directional motion blur along its screen-space velocity.
  if (dot(uMotion, uMotion) > 1e-8) {
    vec3 acc = vec3(0.0); float aw = 0.0;
    for (int i = 0; i < 10; i++) {
      float fi = (float(i) + jit) / 10.0 - 0.5;
      vec4 q = texture2D(tScene, vUv + uMotion * fi);
      acc += q.rgb * q.a; aw += q.a;
    }
    float cover = aw / 10.0;
    if (aw > 0.0) c = mix(c, acc / aw, cover * (1.0 - 0.0 * plane));
  }
  // God rays: radial blur of the clear sky around the sun through the clouds.
  if (uRays > 0.001) {
    vec2 d = (uSunUv - vUv);
    float rays = 0.0, decay = 1.0;
    for (int i = 0; i < 28; i++) {
      vec2 uv = vUv + d * ((float(i) + jit) / 28.0);
      vec4 q = texture2D(tCloud, uv);
      vec2 ds = (uv - uSunUv) * vec2(uAspect, 1.0);
      float near = exp(-dot(ds, ds) * 40.0);
      rays += q.a * near * decay;
      decay *= 0.965;
    }
    vec2 dd = d * vec2(uAspect, 1.0);
    c += uSunCol * rays / 28.0 * uRays * 1.6 * exp(-length(dd) * 1.2);
  }
  // Bloom from the bright parts of the sky (sun, sunlit cloud edges).
  vec3 b = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.785 + jit;
    vec2 o = vec2(cos(a), sin(a)) * uCloudTexel * (2.5 + 3.5 * float(i & 1));
    b += max(texture2D(tCloud, vUv + o).rgb - 2.2, 0.0);
  }
  c += b / 8.0 * 0.06;

  c = srgb(acesFilmic(c));
  c *= mix(1.0, 0.8, smoothstep(0.55, 1.25, length((vUv - 0.5) * vec2(1.0, 1.0)) * 1.45));
  c += (hash(gl_FragCoord.xy + uTime * 7.0) - 0.5) * 0.012;
  gl_FragColor = vec4(c, 1.0);
}`;

// Environment for the aircraft's reflections: the same sky, with the sunlit
// cloud deck below the horizon.
export const ENV_FRAG = /* glsl */`
uniform sampler2D uSkyLut;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uAmbHigh;
varying vec3 vDir;
${LUT_MAP}
void main() {
  vec3 d = normalize(vDir);
  vec3 sky = texture2D(uSkyLut, dirToLut(vec3(d.x, max(d.y, 0.0), d.z))).rgb;
  float s = max(dot(d, uSunDir), 0.0);
  sky += uSunCol * pow(s, 1200.0) * 60.0;
  vec3 deck = uSunCol * 0.42 + uAmbHigh * 0.7;
  vec3 c = mix(sky, deck, smoothstep(0.0, -0.08, d.y));
  gl_FragColor = vec4(c, 1.0);
}`;
