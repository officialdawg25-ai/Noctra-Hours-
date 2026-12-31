// GLSL for THE LANDING: night sky, procedural ground (runway, taxiways,
// coastline, sea, farmland) and point lights with halos.

export const COMMON = /* glsl */ `
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float hash13(vec3 p3){ p3 = fract(p3 * 0.1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a * vnoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }
float fbm3(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 3; i++){ s += a * vnoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }

uniform vec3 uMoon;
uniform vec2 uCityDir;
uniform float uTime;

// Night sky: deep blue zenith, light pollution low over the city, moon.
vec3 skyBase(vec3 rd){
  float h = max(rd.y, 0.0);
  vec3 c = mix(vec3(0.020, 0.025, 0.036), vec3(0.0022, 0.0038, 0.010), pow(h, 0.42));
  vec2 az = normalize(rd.xz + 1e-5);
  float city = pow(max(dot(az, uCityDir), 0.0), 2.5);
  c += vec3(0.085, 0.042, 0.017) * city * exp(-h * 11.0);
  c += vec3(0.022, 0.014, 0.008) * exp(-h * 26.0);
  float m = max(dot(rd, uMoon), 0.0);
  c += vec3(0.05, 0.06, 0.08) * pow(m, 18.0) * 0.5;
  return c;
}
`;

export const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = position;
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
}`;

export const SKY_FRAG = /* glsl */ `
${COMMON}
varying vec3 vDir;
void main(){
  vec3 rd = normalize(vDir);
  vec3 c = skyBase(rd);
  float h = max(rd.y, 0.0);
  // stars
  vec3 sp = rd * 420.0; vec3 cell = floor(sp); float sh = hash13(cell);
  if (sh > 0.986) {
    vec3 o = vec3(hash13(cell + 7.1), hash13(cell + 3.7), hash13(cell + 1.3)) - 0.5;
    float d = length(fract(sp) - 0.5 - o * 0.6);
    float tw = 0.75 + 0.25 * sin(uTime * (1.5 + sh * 4.0) + sh * 90.0);
    c += vec3(0.75, 0.8, 1.0) * smoothstep(0.11, 0.0, d) * (sh - 0.986) * 160.0 * tw * smoothstep(0.02, 0.25, h);
  }
  // moon
  float m = dot(rd, uMoon);
  float disk = smoothstep(0.99993, 0.99996, m);
  vec3 moonC = vec3(2.2, 2.15, 2.0) * (0.86 + 0.14 * fbm3(rd.xy * 3000.0));
  // high stratocumulus lit by the moon from above and the city from below
  float cov = 0.0; vec3 cc = vec3(0.0);
  if (rd.y > 0.004) {
    vec2 P = rd.xz / rd.y * 2600.0;
    float n = fbm(P * 0.00028 + vec2(uTime * 0.0016, 0.0));
    float d2 = fbm(P * 0.0011 - vec2(uTime * 0.003, 0.0));
    cov = smoothstep(0.46, 0.78, n * 0.8 + d2 * 0.3) * smoothstep(0.004, 0.09, rd.y);
    vec2 az = normalize(rd.xz + 1e-5);
    float city = pow(max(dot(az, uCityDir), 0.0), 2.0) * exp(-h * 5.0);
    float moonLit = pow(max(m, 0.0), 6.0);
    cc = vec3(0.018, 0.021, 0.028) * (0.5 + d2) + vec3(0.16, 0.08, 0.035) * city * (0.4 + d2) + vec3(0.12, 0.13, 0.15) * moonLit * (1.0 - n) * 1.4;
  }
  c += moonC * disk * (1.0 - cov * 0.92) + vec3(0.35, 0.37, 0.42) * pow(max(m, 0.0), 1800.0) * (1.0 - cov * 0.6);
  c = mix(c, cc, cov * 0.92);
  gl_FragColor = vec4(c, 1.0);
}`;

export const GROUND_VERT = /* glsl */ `
varying vec3 vW;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

// Runway: threshold at z = 0, landing toward -z, 3000 m by 45 m.
export const GROUND_FRAG = /* glsl */ `
${COMMON}
varying vec3 vW;
uniform vec3 uLLPos; uniform vec3 uLLDir; uniform float uLLI;
uniform float uFogD;
uniform sampler2D uCity; uniform vec3 uCityRect;

float coastX(float z){ return 2200.0 + 500.0 * sin(z / 2600.0) + 220.0 * sin(z / 900.0 + 1.3); }
float box(vec2 p, vec2 a, vec2 b){ vec2 s = step(a, p) * step(p, b); return s.x * s.y; }

// White paint on the runway (x across, d = distance past the threshold).
float runwayPaint(float x, float d){
  float ax = abs(x);
  float m = 0.0;
  m += step(abs(ax - 21.6), 0.45) * step(0.0, d) * step(d, 3000.0);                 // edge lines
  m += step(ax, 0.46) * step(60.0, d) * step(d, 2940.0) * step(mod(d - 60.0, 50.0), 30.0); // centre line
  m += step(ax, 21.6) * step(abs(d - 1.0), 0.6);                                     // threshold bar
  if (d > 6.0 && d < 36.0 && ax > 3.0 && ax < 20.0) m += step(mod(ax - 3.0, 2.15), 1.5); // piano keys
  m += box(vec2(ax, d), vec2(5.5, 300.0), vec2(14.5, 360.0));                         // aiming point
  for (int i = 0; i < 6; i++) {                                                     // touchdown zone
    float dz = 150.0 * float(i + 1); if (i == 1) continue;
    float n = i < 2 ? 3.0 : (i < 4 ? 2.0 : 1.0);
    if (d > dz && d < dz + 22.5 && ax > 5.0 && ax < 5.0 + n * 3.4) m += step(mod(ax - 5.0, 3.4), 1.8);
  }
  float dd = 3000.0 - d;                                                             // far end, mirrored
  m += box(vec2(ax, dd), vec2(5.5, 300.0), vec2(14.5, 360.0));
  if (dd > 6.0 && dd < 36.0 && ax > 3.0 && ax < 20.0) m += step(mod(ax - 3.0, 2.15), 1.5);
  return clamp(m, 0.0, 1.0);
}

void main(){
  vec3 P = vW;
  vec3 V = cameraPosition - P; float dist = length(V); V /= dist;
  float x = P.x, z = P.z, d = -z;
  float aa = clamp(dist * 0.0009, 0.0, 1.0); // fade fine detail with distance
  vec3 N = vec3(0.0, 1.0, 0.0);
  vec3 alb; float spec = 0.0; bool sea = x > coastX(z) + 30.0 * (vnoise(vec2(z * 0.004, 3.0)) - 0.5);
  vec3 col;
  // city glow from the light-density map
  vec2 cuv = (P.xz - uCityRect.xy) / uCityRect.z;
  float cityD = (cuv.x > 0.0 && cuv.x < 1.0 && cuv.y > 0.0 && cuv.y < 1.0) ? texture2D(uCity, cuv).r : 0.0;
  if (sea) {
    float ts = uTime * 0.6;
    vec2 q = P.xz * 0.045;
    float e = 0.15;
    float h0 = fbm3(q + vec2(ts, ts * 0.4)), hx = fbm3(q + vec2(e, 0.0) + vec2(ts, ts * 0.4)), hz = fbm3(q + vec2(0.0, e) + vec2(ts, ts * 0.4));
    N = normalize(vec3((h0 - hx) * 1.6, 1.0, (h0 - hz) * 1.6));
    N = normalize(mix(N, vec3(0.0, 1.0, 0.0), clamp(dist / 9000.0, 0.0, 0.85)));
    vec3 R = reflect(-V, N);
    float fr = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
    vec3 refl = skyBase(R);
    float g = pow(max(dot(R, uMoon), 0.0), 900.0) * 9.0 + pow(max(dot(R, uMoon), 0.0), 60.0) * 0.12;
    col = vec3(0.002, 0.004, 0.007) + refl * fr + vec3(0.8, 0.82, 0.86) * g;
    float shore = coastX(z) - x;
    col += vec3(0.02, 0.022, 0.026) * smoothstep(-40.0, 0.0, shore) * (0.5 + 0.5 * sin(shore * 0.25 + uTime * 1.2)); // surf
    col += vec3(0.07, 0.04, 0.018) * cityD * fr * 2.0;
  } else {
    // land: dark fields with a patchwork of crops and hedgerows
    vec2 fp = mat2(0.94, 0.34, -0.34, 0.94) * P.xz;
    vec2 cell = floor(fp / vec2(180.0, 260.0));
    float fh = hash12(cell);
    float tex = fbm(P.xz * 0.012);
    alb = mix(vec3(0.038, 0.042, 0.03), vec3(0.06, 0.055, 0.04), fh) * (0.7 + 0.6 * tex);
    vec2 fe = abs(fract(fp / vec2(180.0, 260.0)) - 0.5);
    alb *= 1.0 - 0.18 * (1.0 - aa) * smoothstep(0.485, 0.5, max(fe.x, fe.y));
    // airfield grass, mown and darker
    float field = box(vec2(abs(x), d), vec2(0.0, -400.0), vec2(320.0, 3400.0));
    alb = mix(alb, vec3(0.03, 0.036, 0.026) * (0.8 + 0.4 * tex), field);
    // taxiway, connectors and apron
    float taxi = step(abs(x + 180.0), 11.5) * step(-30.0, d) * step(d, 3030.0);
    for (int i = 0; i < 4; i++) {
      float cd = i == 0 ? 400.0 : (i == 1 ? 1300.0 : (i == 2 ? 2200.0 : 2960.0));
      taxi = max(taxi, step(abs(d - cd), 11.5) * step(-180.0, x) * step(x, -20.0));
    }
    float apron = box(vec2(x, d), vec2(-560.0, 1150.0), vec2(-192.0, 2050.0));
    float pave = max(taxi, apron);
    vec3 conc = vec3(0.075, 0.075, 0.072) * (0.85 + 0.3 * fbm3(P.xz * 0.2));
    alb = mix(alb, conc, pave);
    float tline = step(abs(x + 180.0), 0.22) * taxi + apron * step(abs(mod(d, 70.0) - 35.0), 0.2) * step(abs(x + 340.0), 120.0);
    alb = mix(alb, vec3(0.42, 0.32, 0.06), tline * (1.0 - aa));
    // runway
    float onRw = step(abs(x), 22.5) * step(-60.0, d) * step(d, 3060.0);
    if (onRw > 0.5) {
      float asph = 0.05 * (0.82 + 0.36 * fbm(P.xz * vec2(0.6, 0.08)));
      float rubber = exp(-pow((d - 480.0) / 330.0, 2.0)) * exp(-pow(abs(x) - 4.5, 2.0) / 22.0);
      asph *= 1.0 - 0.55 * rubber;
      float paint = runwayPaint(x, d) * (0.75 + 0.25 * vnoise(P.xz * 1.7));
      alb = mix(vec3(asph), vec3(0.62), paint * (1.0 - aa * 0.6));
      if (d < 0.0) alb = vec3(0.04);
      spec = 0.35;
    }
    // light: moon, sky, landing light pool, light-fixture pools, city and apron glow
    vec3 Lm = uMoon;
    vec3 light = vec3(0.08, 0.09, 0.115) * max(Lm.y, 0.0) * 0.55 + vec3(0.012, 0.014, 0.02);
    vec3 toL = P - uLLPos; float dl = length(toL);
    float cone = smoothstep(0.93, 0.99, dot(toL / dl, uLLDir));
    float ll = uLLI * cone * max(-toL.y / dl, 0.0) / (1.0 + dl * dl * 0.004);
    light += vec3(1.0, 0.96, 0.9) * ll;
    // edge lights every 60 m, centreline every 15 m
    float dzE = d - floor(d / 60.0 + 0.5) * 60.0;
    float rw = step(-5.0, d) * step(d, 3005.0);
    float edge = exp(-(pow(abs(x) - 24.0, 2.0) + dzE * dzE) / 10.0) * rw;
    float dzC = d - floor(d / 15.0 + 0.5) * 15.0;
    float cl = exp(-(x * x + dzC * dzC) / 2.5) * rw * 0.35;
    light += vec3(1.0, 0.9, 0.75) * (edge * 0.9 + cl);
    light += vec3(0.25, 0.6, 1.0) * exp(-pow(abs(x + 180.0) - 13.0, 2.0) / 6.0) * exp(-pow(d - floor(d / 40.0 + 0.5) * 40.0, 2.0) / 6.0) * step(0.0, d) * step(d, 3000.0) * 0.35;
    light += vec3(1.0, 0.62, 0.3) * apron * 0.22 * (0.8 + 0.2 * vnoise(P.xz * 0.02));
    light += vec3(1.0, 0.55, 0.22) * cityD * 0.55;
    col = alb * light;
    // landing-light glint on the asphalt
    if (spec > 0.0) {
      vec3 L = normalize(uLLPos - P); vec3 H = normalize(L + V);
      col += spec * vec3(1.0, 0.95, 0.88) * pow(max(dot(N, H), 0.0), 60.0) * ll * 0.4;
    }
  }
  // haze, tinted by the sky toward the view direction
  float fog = 1.0 - exp(-dist * uFogD);
  vec3 fc = skyBase(normalize(vec3(-V.x, 0.02, -V.z))) * 1.05 + vec3(0.03, 0.016, 0.006) * cityD;
  col = mix(col, fc, fog);
  gl_FragColor = vec4(col, 1.0);
}`;

// Point lights: a crisp core and a soft halo, with per-kind behaviour.
// kind 0 steady, 1 sequenced flasher, 2 strobe, 3 PAPI, 4 moving car,
// 5 beacon, 6 forward landing light, 7 shimmering city light.
export const LIGHTS_VERT = /* glsl */ `
attribute vec3 color; attribute float aSize; attribute float aKind; attribute float aPhase; attribute vec4 aMove;
uniform float uTime, uScale, uMinPx, uFogD, uGain;
varying vec3 vCol; varying float vCore; varying float vSz;
void main(){
  vec3 p = position;
  vec3 col = color; float I = 1.0;
  int k = int(aKind + 0.5);
  if (k == 4) p += aMove.xyz * fract(aPhase + uTime * aMove.w);
  vec4 wp = modelMatrix * vec4(p, 1.0);
  if (k == 1) { float c = fract(uTime * 2.0 - aPhase); I = c < 0.035 ? 1.0 : exp(-(c - 0.035) * 90.0); }
  else if (k == 2) { float c = fract(uTime * 0.85 + aPhase); I = step(c, 0.03) + step(abs(c - 0.1), 0.02); }
  else if (k == 3) { vec3 dv = cameraPosition - wp.xyz; float ang = degrees(atan(dv.y, length(dv.xz))); col = (ang > aPhase ? vec3(1.0, 0.92, 0.85) : vec3(1.0, 0.07, 0.03)) * color.r; }
  else if (k == 5) { I = 0.12 + 0.88 * pow(max(sin((uTime + aPhase) * 4.7), 0.0), 10.0); }
  else if (k == 6) { vec3 fwd = normalize((modelMatrix * vec4(1.0, -0.06, 0.0, 0.0)).xyz); vec3 toC = normalize(cameraPosition - wp.xyz); I = 0.015 + 2.2 * pow(max(dot(fwd, toC), 0.0), 26.0); }
  else if (k == 7) { I = 0.86 + 0.14 * sin(uTime * (0.8 + aPhase * 3.0) + aPhase * 60.0); }
  vec4 mv = viewMatrix * wp;
  float dist = max(-mv.z, 0.5);
  float core = aSize * uScale / dist;
  I *= clamp(core / uMinPx, 0.16, 1.0) * exp(-dist * uFogD) * uGain;
  vCore = clamp(core, uMinPx * 0.5, uMinPx * 5.0);
  vSz = clamp(vCore * 8.0, 2.0, 220.0);
  vCol = col * I;
  gl_PointSize = vSz;
  gl_Position = projectionMatrix * mv;
  if (I < 0.001) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;

export const LIGHTS_FRAG = /* glsl */ `
varying vec3 vCol; varying float vCore; varying float vSz;
void main(){
  float r = length(gl_PointCoord - 0.5) * vSz;
  float core = exp(-r * r / (vCore * vCore * 0.35));
  float halo = exp(-r / (vCore * 1.3 + 0.8)) * 0.16;
  vec3 c = vCol * (core + halo) * smoothstep(0.5 * vSz, 0.42 * vSz, r);
  gl_FragColor = vec4(c, 1.0);
}`;

export const SMOKE_VERT = /* glsl */ `
attribute float aSize; attribute float aAlpha;
uniform float uScale;
varying float vA;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = clamp(aSize * uScale / max(-mv.z, 0.5), 1.0, 512.0);
  vA = aAlpha;
  gl_Position = projectionMatrix * mv;
}`;

export const SMOKE_FRAG = /* glsl */ `
varying float vA;
void main(){
  vec2 q = gl_PointCoord - 0.5;
  float r = length(q) * 2.0;
  float a = smoothstep(1.0, 0.2, r) * vA;
  gl_FragColor = vec4(vec3(0.16, 0.16, 0.17), a);
}`;
