// Atmosphere for THE DESCENT: analytic sky + sun, a raymarched cumulus deck and
// a procedural landscape below it. One full-screen pass, rendered at reduced
// resolution. The same shader also renders a "foreground" pass that only
// accumulates cloud nearer than a given distance, so the aircraft can sit in
// front of distant cloud yet disappear into near cloud.

export const SKY_VERT = /* glsl */`
varying vec2 vNdc;
void main() {
  vNdc = position.xy;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

export const skyFrag = ({ steps, octaves, lightSample }) => /* glsl */`
precision highp float;
varying vec2 vNdc;
uniform vec3 uCamPos;
uniform mat4 uInvProj;
uniform mat4 uCamWorld;
uniform vec3 uSunDir;
uniform float uTime;
uniform float uMaxDist;
uniform float uFg;
uniform float uUnder;
uniform vec2 uRes;

#define CB 1500.0
#define CT 2650.0
#define STEPS ${steps}
#define OCT ${octaves}

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise3(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm3(vec3 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 3; i++) { s += a * noise3(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; }
  return s;
}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < OCT; i++) { s += a * noise(p); p = m * p; a *= 0.5; }
  return s;
}

vec3 skyCol(vec3 rd) {
  float y = clamp(rd.y, 0.0, 1.0);
  vec3 zen = vec3(0.13, 0.29, 0.58);
  vec3 hor = vec3(0.80, 0.80, 0.80);
  vec3 c = mix(hor, zen, pow(y, 0.42));
  float s = max(dot(rd, uSunDir), 0.0);
  c += vec3(1.0, 0.70, 0.40) * (pow(s, 5.0) * 0.32 + pow(s, 48.0) * 0.55);
  c += vec3(1.0, 0.96, 0.88) * smoothstep(0.99986, 0.99993, s) * 2.0;
  c = mix(c, vec3(1.0, 0.80, 0.58), exp(-abs(rd.y) * 8.0) * 0.38 * pow(s * 0.5 + 0.5, 3.0));
  if (rd.y < 0.0) c = mix(c, vec3(0.62, 0.62, 0.64), clamp(-rd.y * 6.0, 0.0, 1.0));
  // Beneath the deck the sky is the grey cloud base, not blue.
  return mix(c, vec3(0.46, 0.49, 0.54), uUnder);
}

float gDetail = 1.0;
float cloudDensity(vec3 p) {
  float hn = (p.y - CB) / (CT - CB);
  if (hn < 0.0 || hn > 1.0) return 0.0;
  vec2 q = p.xz * 0.00042 + vec2(uTime * 0.0035, uTime * 0.0012);
  // Large-scale coverage from 2D noise; billowing structure from 3D noise.
  float base = fbm(q + vec2(hn * 0.35, 0.0));
  float shape = smoothstep(0.0, 0.07, hn) * smoothstep(1.0, 0.64, hn);
  float cov = mix(0.30, 0.6, hn * hn);
  float d = base * 0.95 - cov;
  if (d < -0.18) return 0.0;
  float detail = fbm3(vec3(p.x, p.y * 1.6, p.z) * 0.0021 + vec3(uTime * 0.012, 0.0, 0.0));
  d += (detail - 0.5) * 0.36 * gDetail;
  return clamp(d * 3.4, 0.0, 1.0) * shape;
}

vec3 groundCol(vec3 p, float t) {
  vec2 g = p.xz;
  float n = fbm(g * 0.0008);
  float n2 = fbm(g * 0.0042 + 7.0);
  // Lowveld palette: ochre soil, olive bush, terracotta, pale grass.
  vec3 soil = mix(vec3(0.46, 0.36, 0.24), vec3(0.30, 0.33, 0.19), smoothstep(0.35, 0.66, n));
  soil = mix(soil, vec3(0.58, 0.49, 0.35), smoothstep(0.55, 0.82, n2) * 0.55);
  vec2 f = fract(g / vec2(160.0, 110.0));
  float edge = smoothstep(0.0, 0.035, f.x) * smoothstep(1.0, 0.965, f.x) * smoothstep(0.0, 0.05, f.y) * smoothstep(1.0, 0.95, f.y);
  float fields = smoothstep(0.45, 0.6, fbm(g * 0.0005 + 3.0));
  float near = exp(-t * 0.00025);
  soil *= mix(1.0, mix(0.9, 1.0, edge), fields * near);
  soil = mix(soil, soil * vec3(0.92, 1.05, 0.9) * (0.85 + 0.3 * hash(floor(g / vec2(160.0, 110.0)))), fields * 0.7);

  // Roads: a warped grid that ties the settlements together.
  vec2 w = g + 260.0 * vec2(fbm(g * 0.0004), fbm(g * 0.0004 + 3.0));
  vec2 rg = abs(fract(w / vec2(1100.0, 820.0)) - 0.5);
  float dRoad = min((0.5 - rg.x) * 1100.0, (0.5 - rg.y) * 820.0);
  float aa = 2.0 + t * 0.0016;
  float road = (1.0 - smoothstep(3.0, 3.0 + aa, dRoad)) * mix(0.35, 1.0, near);

  float town = smoothstep(0.6, 0.74, fbm(g * 0.00028 + 11.0));
  vec2 cell = floor(g / 34.0);
  vec2 jitter = vec2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5;
  float lit = step(0.6, hash(cell)) * town;
  float dl = length(fract(g / 34.0) - 0.5 - jitter * 0.6) * 34.0;
  float lights = lit * (0.4 + 0.6 * hash(cell + 1.3)) * (1.0 - smoothstep(1.2, 2.2 + t * 0.0022, dl));
  soil = mix(soil, vec3(0.34, 0.33, 0.32), town * 0.55);

  float sunLight = mix(1.0, 0.42, uUnder);
  vec3 amb = mix(vec3(1.05, 0.95, 0.82), vec3(0.62, 0.66, 0.74), uUnder);
  vec3 col = soil * amb * sunLight;
  col = mix(col, vec3(0.52, 0.5, 0.47) * sunLight, road * 0.75);
  vec3 warm = vec3(1.0, 0.76, 0.46);
  col += warm * (lights * 2.2 + road * town * 0.45) * (0.3 + 0.7 * uUnder);
  // Aerial perspective.
  vec3 fogC = mix(skyCol(normalize(vec3(p.x - uCamPos.x, 0.0, p.z - uCamPos.z) + vec3(0.0, 0.001, 0.0))), vec3(0.47, 0.50, 0.55), uUnder);
  return mix(col, fogC, 1.0 - exp(-t * mix(0.00007, 0.00011, uUnder)));
}

vec4 march(vec3 ro, vec3 rd, float tMax) {
  float t0, t1;
  if (abs(rd.y) < 1e-4) {
    if (ro.y < CB || ro.y > CT) return vec4(0.0, 0.0, 0.0, 1.0);
    t0 = 0.0; t1 = 30000.0;
  } else {
    float ta = (CB - ro.y) / rd.y, tb = (CT - ro.y) / rd.y;
    t0 = max(min(ta, tb), 0.0); t1 = max(ta, tb);
  }
  t1 = min(t1, min(tMax, 42000.0));
  if (t1 <= t0) return vec4(0.0, 0.0, 0.0, 1.0);
  float dt = (t1 - t0) / float(STEPS);
  float t = t0 + dt * hash(gl_FragCoord.xy + fract(uTime * 0.37));
  vec3 acc = vec3(0.0);
  float T = 1.0;
  vec3 sunC = vec3(1.0, 0.84, 0.66) * mix(1.02, 0.5, uUnder);
  float fwd = pow(max(dot(rd, uSunDir), 0.0), 7.0);
  vec3 hazeC = skyCol(normalize(vec3(rd.x, 0.02, rd.z)));
  for (int i = 0; i < STEPS; i++) {
    vec3 p = ro + rd * t;
    gDetail = exp(-t * 0.00006);   // distant cloud: smoother, no grain
    float d = cloudDensity(p);
    if (d > 0.008) {
      float hn = (p.y - CB) / (CT - CB);
      ${lightSample
        ? 'float ds = cloudDensity(p + uSunDir * 110.0); float lit = exp(-ds * 2.4);'
        : 'float lit = mix(0.35, 1.0, hn);'}
      vec3 amb = mix(vec3(0.34, 0.39, 0.48), vec3(0.80, 0.83, 0.88), hn);
      vec3 c = amb * 0.78 + sunC * lit * (0.42 + 0.5 * hn) + sunC * fwd * lit * 0.6;
      float a = 1.0 - exp(-d * dt * 0.013);
      c = mix(c, hazeC, (1.0 - exp(-t * 0.000045)) * 0.9);
      acc += T * a * c;
      T *= 1.0 - a;
      if (T < 0.02) break;
    }
    t += dt;
  }
  return vec4(acc, T);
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
  vec3 bg = rd.y < 0.0 ? groundCol(ro + rd * tg, tg) : skyCol(rd);
  if (rd.y < 0.0) bg = mix(bg, skyCol(normalize(vec3(rd.x, 0.0, rd.z))), smoothstep(-0.02, 0.0, rd.y));
  vec4 cl = march(ro, rd, tg);
  vec3 col = bg * cl.a + cl.rgb;
  // Gentle filmic shoulder + vignette.
  col = col * (1.0 + col / 2.2) / (1.0 + col);
  vec2 uv = gl_FragCoord.xy / uRes;
  col *= mix(1.0, 0.82, smoothstep(0.55, 1.15, length(uv - 0.5) * 1.4));
  gl_FragColor = vec4(col, 1.0);
}`;
