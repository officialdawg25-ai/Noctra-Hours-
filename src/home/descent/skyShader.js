// Atmosphere for THE DESCENT: analytic sky and sun, a raymarched cumulus deck
// built from tileable Perlin-Worley volumes, and a dusk sea beneath it.
// Rendered at reduced resolution, then accumulated over frames to remove
// sampling noise. The same shader renders a "foreground" pass that only
// accumulates cloud nearer than a given distance, so the aircraft can sit in
// front of distant cloud yet disappear into near cloud.

export const SKY_VERT = /* glsl */`
varying vec2 vNdc;
void main() {
  vNdc = position.xy;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

export const skyFrag = ({ steps, lightSteps }) => /* glsl */`
precision highp float;
precision highp sampler3D;
varying vec2 vNdc;
uniform vec3 uCamPos;
uniform mat4 uInvProj;
uniform mat4 uCamWorld;
uniform vec3 uSunDir;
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

#define CB 1500.0
#define CT 3500.0
#define STEPS ${steps}
#define LSTEPS ${lightSteps}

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
// Interleaved gradient noise: low-discrepancy per-pixel jitter.
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float remap(float v, float a, float b, float c, float d) { return c + (v - a) / (b - a) * (d - c); }

// ---- sky ----
vec3 sunColor() {
  // Golden hour above the deck, a deeper, redder light as the evening goes on.
  return mix(vec3(1.0, 0.86, 0.68), vec3(1.0, 0.56, 0.32), uDusk) * mix(1.25, 0.9, uDusk);
}
vec3 skyCol(vec3 rd) {
  float y = clamp(rd.y, 0.0, 1.0);
  vec3 zen = mix(vec3(0.1, 0.25, 0.58), vec3(0.05, 0.09, 0.2), uDusk);
  vec3 hor = mix(vec3(0.78, 0.8, 0.84), vec3(0.72, 0.52, 0.42), uDusk);
  vec3 c = mix(hor, zen, pow(y, 0.45));
  float s = max(dot(rd, uSunDir), 0.0);
  vec3 sc = sunColor();
  c += sc * (pow(s, 8.0) * 0.16 + pow(s, 64.0) * 0.32);
  c += vec3(1.0, 0.95, 0.85) * smoothstep(0.999955, 0.99998, s) * 4.0;
  c += sc * pow(s, 1400.0) * 0.45;
  c = mix(c, sc * 0.95, exp(-abs(rd.y) * 9.0) * 0.4 * pow(s * 0.5 + 0.5, 3.0));
  if (rd.y < 0.0) c = mix(c, hor * 0.8, clamp(-rd.y * 6.0, 0.0, 1.0));
  return c;
}
// Under the deck: the grey cloud base overhead, a bright slot of evening light
// on the horizon where the deck ends.
vec3 underSky(vec3 rd) {
  float y = max(rd.y, 0.0);
  float s = max(dot(normalize(vec3(rd.x, 0.0, rd.z)), normalize(vec3(uSunDir.x, 0.0, uSunDir.z))), 0.0);
  vec3 base = mix(vec3(0.27, 0.3, 0.36), vec3(0.12, 0.14, 0.2), uDusk);
  vec3 slot = mix(vec3(0.95, 0.72, 0.52), vec3(0.95, 0.46, 0.28), uDusk) * (0.35 + 0.9 * pow(s, 6.0));
  return mix(slot, base, smoothstep(0.0, 0.06, y));
}
vec3 bgSky(vec3 rd) { return mix(skyCol(rd), underSky(rd), uUnder); }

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
  // Flat base, rounded cauliflower tops.
  float hg = clamp(remap(hn, 0.0, 0.08, 0.0, 1.0), 0.0, 1.0) * clamp(remap(hn, 0.45 + 0.25 * w.g, 1.0, 1.0, 0.0), 0.0, 1.0);
  vec3 q = vec3(p.x + wind().x, p.y, p.z + wind().y) / 4200.0;
  vec4 s = texture(uShape, q);
  float wf = s.g * 0.625 + s.b * 0.25 + s.a * 0.125;
  float base = remap(s.r, wf - 1.0, 1.0, 0.0, 1.0) * hg;
  cov *= 0.82;
  float c = clamp(remap(base, 1.0 - cov, 1.0, 0.0, 1.0), 0.0, 1.0) * cov;
  if (c <= 0.0 || cheap) return c;
  // Erode edges: wispy near the base, billowy towards the top.
  float dn = texture(uDetail, p / 760.0 + vec3(uTime * 0.004, 0.0, 0.0)).r;
  float dm = mix(dn, 1.0 - dn, clamp(hn * 4.0, 0.0, 1.0));
  c = clamp(remap(c, dm * 0.42 * gDetail, 1.0, 0.0, 1.0), 0.0, 1.0);
  return c;
}

float hg(float mu, float g) { float g2 = g * g; return (1.0 - g2) / (12.566 * pow(1.0 + g2 - 2.0 * g * mu, 1.5)); }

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
  float phase = mix(hg(mu, 0.78), hg(mu, -0.25), 0.35);
  vec3 sunC = sunColor() * mix(1.0, 0.35, uUnder);
  vec3 hazeC = bgSky(normalize(vec3(rd.x, 0.03, rd.z)));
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
      // Light reaching this point: a few samples toward the sun.
      float od = 0.0;
      float ls = 55.0;
      vec3 lp = p;
      for (int j = 0; j < LSTEPS; j++) {
        lp += uSunDir * ls;
        od += density(lp, true) * ls;
        ls *= 2.0;
      }
      od *= 0.075;
      // Multiple-scattering approximation (three octaves) + powder on sun-facing edges.
      float e = exp(-od) * phase + 0.5 * exp(-od * 0.5) * hg(mu, 0.39) + 0.25 * exp(-od * 0.25) * hg(mu, 0.2);
      float powder = 1.0 - exp(-c * 9.0);
      e *= mix(1.0, powder, 0.55 * (0.5 - 0.5 * mu));
      float hn = clamp((p.y - CB) / (CT - CB), 0.0, 1.0);
      vec3 amb = mix(mix(vec3(0.34, 0.38, 0.47), vec3(0.17, 0.18, 0.26), uDusk), mix(vec3(0.74, 0.8, 0.9), vec3(0.42, 0.4, 0.5), uDusk), sqrt(hn));
      vec3 S = sunC * e * 13.0 + amb * mix(0.72, 0.5, uUnder) * (0.5 + 0.5 * hn);
      S = mix(S, hazeC, 1.0 - exp(-t * 0.000038));
      float Tr = exp(-sigma * dt);
      acc += T * S * (1.0 - Tr);
      T *= Tr;
    } else if (c <= 0.0) {
      // Empty air: stride further.
      t += dt * 0.6;
    }
    t += dt;
  }
  return vec4(acc, T);
}

// ---- the sea beneath the deck ----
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
  vec3 water = mix(vec3(0.02, 0.06, 0.1), vec3(0.01, 0.025, 0.05), uDusk);
  vec3 col = mix(water, bgSky(r), fres);
  col *= mix(0.45, 1.0, uUnder); // in the deck's shadow when seen from above
  // Glitter where the evening slot reflects.
  vec3 sd = normalize(vec3(uSunDir.x, 0.02, uSunDir.z));
  col += sunColor() * pow(max(dot(r, sd), 0.0), 220.0) * 2.2 * uUnder;
  // A thin line of distant coastal lights on the horizon.
  float far = smoothstep(20000.0, 34000.0, t) * uUnder;
  float cell = floor(atan(rd.x, -rd.z) * 900.0);
  float lit = step(0.72, hash(vec2(cell, 3.0))) * smoothstep(0.45, -0.1, abs(rd.x + 0.15));
  col += vec3(1.0, 0.74, 0.45) * lit * far * 1.6 * (0.5 + 0.5 * hash(vec2(cell, 9.0))) * uDusk;
  return mix(col, bgSky(normalize(vec3(rd.x, 0.0, rd.z))), 1.0 - exp(-t * 0.000075));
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
  gl_FragColor = vec4(col, 1.0);
}`;

// Resolve: blend the new frame into the history (removes sampling noise).
export const RESOLVE_FRAG = /* glsl */`
uniform sampler2D tCur;
uniform sampler2D tPrev;
uniform float uAlpha;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tCur, vUv).rgb;
  vec3 h = texture2D(tPrev, vUv).rgb;
  gl_FragColor = vec4(mix(h, c, uAlpha), 1.0);
}`;

// Display: soft 5-tap upsample, filmic shoulder, vignette and a whisper of grain.
export const DISPLAY_FRAG = /* glsl */`
uniform sampler2D tMap;
uniform vec2 uTexel;
uniform float uTime;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tMap, vUv).rgb * 0.4;
  c += texture2D(tMap, vUv + vec2(uTexel.x, 0.0)).rgb * 0.15;
  c += texture2D(tMap, vUv - vec2(uTexel.x, 0.0)).rgb * 0.15;
  c += texture2D(tMap, vUv + vec2(0.0, uTexel.y)).rgb * 0.15;
  c += texture2D(tMap, vUv - vec2(0.0, uTexel.y)).rgb * 0.15;
  c = c * (1.0 + c / 2.6) / (1.0 + c);
  c *= mix(1.0, 0.78, smoothstep(0.55, 1.2, length(vUv - 0.5) * 1.45));
  float g = fract(sin(dot(gl_FragCoord.xy + uTime, vec2(12.9898, 78.233))) * 43758.5453);
  c += (g - 0.5) * 0.012;
  gl_FragColor = vec4(c, 1.0);
}`;
