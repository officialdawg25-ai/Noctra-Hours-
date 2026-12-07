// A procedural ocean in a single WebGL fragment shader: no 3D library needed.
// The camera looks over an open sea towards a low light on the horizon. The
// surface is a sum of directional swell, chop and current bands, with ripples
// injected where letters fall in.

const VERT = `
attribute vec2 p;
void main(){ gl_Position = vec4(p, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uHorizon;      // horizon height, 0..1 from the bottom
uniform vec4 uRipple[4];     // xy: world position, z: start time, w: strength
uniform float uQuality;      // 0 low .. 1 high

#define CAM_H 2.2

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

// Height and gradient of the sea at world position w.
vec3 sea(vec2 w, float t){
  float h = 0.0; vec2 g = vec2(0.0);
  // swell, chop and cross-currents (direction, wavelength, amplitude, speed)
  vec4 W[6];
  W[0] = vec4(normalize(vec2(0.2, 1.0)), 9.0, 0.32);
  W[1] = vec4(normalize(vec2(-0.6, 1.0)), 5.2, 0.18);
  W[2] = vec4(normalize(vec2(0.9, 0.7)), 3.1, 0.10);
  W[3] = vec4(normalize(vec2(-1.0, 0.25)), 1.9, 0.06);
  W[4] = vec4(normalize(vec2(0.35, -1.0)), 1.15, 0.035);
  W[5] = vec4(normalize(vec2(1.0, 0.1)), 0.7, 0.02);
  for (int i = 0; i < 6; i++) {
    float k = 6.2831 / W[i].z;
    float c = sqrt(9.8 / k) * 0.55;
    float ph = k * dot(W[i].xy, w) - c * k * t * 0.35;
    h += W[i].w * sin(ph);
    g += W[i].w * k * cos(ph) * W[i].xy;
  }
  // slow current bands drifting across the surface
  float n = noise(w * 0.18 + vec2(t * 0.05, -t * 0.03));
  h += (n - 0.5) * 0.25;
  // ripples where something fell in
  for (int i = 0; i < 4; i++) {
    vec4 r = uRipple[i];
    float age = t - r.z;
    if (r.w > 0.0 && age > 0.0 && age < 7.0) {
      vec2 d = w - r.xy;
      float dist = length(d) + 1e-4;
      float front = age * 2.4;
      float env = exp(-pow((dist - front) * 1.6, 2.0)) * exp(-age * 0.55) * r.w;
      float ph = (dist - front) * 7.0;
      h += 0.22 * env * sin(ph);
      g += 0.22 * env * 7.0 * cos(ph) * (d / dist);
    }
  }
  return vec3(h, g);
}

vec3 sky(vec3 rd){
  float y = max(rd.y, 0.0);
  vec3 top = vec3(0.012, 0.016, 0.03);
  vec3 hor = vec3(0.05, 0.09, 0.17);
  vec3 col = mix(hor, top, pow(y, 0.45));
  // low brand-blue light on the horizon
  float sun = max(dot(rd, normalize(vec3(0.0, 0.05, 1.0))), 0.0);
  col += vec3(0.33, 0.52, 0.95) * pow(sun, 60.0) * 0.9;
  col += vec3(0.18, 0.3, 0.6) * pow(sun, 8.0) * 0.25;
  return col;
}

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  float t = uTime;
  // camera ray: horizon sits at uHorizon
  vec2 sp = vec2((uv.x - 0.5) * aspect, uv.y - uHorizon);
  vec3 rd = normalize(vec3(sp.x, sp.y, 1.25));
  vec3 col;
  if (rd.y >= -0.002) {
    col = sky(rd);
  } else {
    float dist = CAM_H / -rd.y;
    vec2 w = vec2(rd.x, rd.z) * dist;
    vec3 s = sea(w, t);
    // fade detail with distance to avoid aliasing
    float fade = exp(-dist * 0.025);
    vec3 n = normalize(vec3(-s.y * fade, 1.0, -s.z * fade));
    vec3 r = reflect(rd, n);
    float fres = 0.04 + 0.96 * pow(1.0 - max(dot(n, -rd), 0.0), 5.0);
    vec3 deep = vec3(0.005, 0.03, 0.07);
    vec3 body = mix(vec3(0.02, 0.14, 0.26), deep, clamp(dist * 0.03, 0.0, 1.0));
    // light scattering through wave crests
    float crest = clamp(s.x * 1.6 + 0.2, 0.0, 1.0);
    body += vec3(0.02, 0.18, 0.3) * crest * fade * 0.8;
    col = mix(body, sky(r), fres);
    // glittering light path towards the horizon light
    vec3 L = normalize(vec3(0.0, 0.05, 1.0));
    float spec = pow(max(dot(r, L), 0.0), 220.0);
    col += vec3(0.75, 0.88, 1.0) * spec * 2.6;
    // drifting motes under the surface
    if (uQuality > 0.5) {
      vec2 q = w * 1.4 + vec2(t * 0.12, t * 0.05);
      vec2 cell = floor(q); vec2 f = fract(q) - 0.5;
      float m = hash(cell);
      float sparkle = smoothstep(0.08, 0.0, length(f - (vec2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5) * 0.6));
      col += vec3(0.4, 0.62, 1.0) * sparkle * step(0.93, m) * fade * (0.5 + 0.5 * sin(t * 2.0 + m * 40.0)) * 0.35;
    }
    // atmospheric depth near the horizon
    col = mix(col, sky(vec3(rd.x, 0.0, 1.0)), 1.0 - exp(-dist * 0.018));
  }
  // soft haze band so sea and sky meet without a hard line
  float band = exp(-abs(sp.y) * 38.0);
  col = mix(col, vec3(0.09, 0.16, 0.3) + vec3(0.25, 0.4, 0.8) * pow(max(1.0 - abs(sp.x) * 0.9, 0.0), 3.0) * 0.35, band * 0.7);
  // vignette and a little film grain
  col *= 1.0 - 0.35 * pow(length(uv - vec2(0.5, 0.45)) * 1.1, 2.2);
  col += (hash(gl_FragCoord.xy + t) - 0.5) * 0.012;
  gl_FragColor = vec4(pow(max(col, 0.0), vec3(0.95)), 1.0);
}
`;

// World position on the sea plane under screen point (x, y) in canvas pixels
// (y down). Mirrors the shader's camera so ripples land where letters fall.
export function screenToSea(x, y, w, h, horizon) {
  const aspect = w / h;
  const sx = (x / w - 0.5) * aspect;
  const sy = (1 - y / h) - horizon;
  if (sy >= 0) return null;
  const len = Math.hypot(sx, sy, 1.25);
  const rd = [sx / len, sy / len, 1.25 / len];
  const dist = 2.2 / -rd[1];
  return [dist * rd[0], dist * rd[2]];
}

export function supportsWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl') || c.getContext('experimental-webgl'));
  } catch {
    return false;
  }
}

export class OceanRenderer {
  constructor(canvas, { horizon = 0.62, lowPower = false } = {}) {
    this.canvas = canvas;
    this.horizon = horizon;
    this.lowPower = lowPower;
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power', preserveDrawingBuffer: false });
    if (!gl) throw new Error('webgl unavailable');
    this.gl = gl;
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'shader');
      gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.u = {};
    for (const n of ['uRes', 'uTime', 'uHorizon', 'uRipple', 'uQuality']) this.u[n] = gl.getUniformLocation(prog, n);
    this.ripples = new Float32Array(16);
    this.rippleSlot = 0;
    this.time = 0;
    this.running = false;
    this.last = 0;
    this.frame = this.frame.bind(this);
    this.resize();
  }

  resize() {
    const { canvas } = this;
    const rect = canvas.getBoundingClientRect();
    // The sea is soft by nature: render below device resolution and let CSS upscale.
    const scale = this.lowPower ? 0.5 : Math.min(window.devicePixelRatio || 1, 1.5) * 0.75;
    const w = Math.max(2, Math.round(rect.width * scale));
    const h = Math.max(2, Math.round(rect.height * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    this.cssW = rect.width;
    this.cssH = rect.height;
    this.gl.viewport(0, 0, w, h);
    if (!this.running) this.draw();
  }

  // Drop something in at canvas CSS position (x, y).
  splash(x, y, strength = 1) {
    const at = screenToSea(x, y, this.cssW, this.cssH, this.horizon);
    if (!at) return;
    const i = this.rippleSlot * 4;
    this.ripples[i] = at[0];
    this.ripples[i + 1] = at[1];
    this.ripples[i + 2] = this.time;
    this.ripples[i + 3] = strength;
    this.rippleSlot = (this.rippleSlot + 1) % 4;
    if (!this.running) this.draw();
  }

  draw() {
    const { gl, u, canvas } = this;
    gl.uniform2f(u.uRes, canvas.width, canvas.height);
    gl.uniform1f(u.uTime, this.time);
    gl.uniform1f(u.uHorizon, this.horizon);
    gl.uniform4fv(u.uRipple, this.ripples);
    gl.uniform1f(u.uQuality, this.lowPower ? 0 : 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  frame(now) {
    if (!this.running) return;
    const minStep = this.lowPower ? 1000 / 30 : 0;
    if (now - this.last >= minStep) {
      const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0.016;
      this.last = now;
      this.time += dt;
      this.draw();
    }
    this.raf = requestAnimationFrame(this.frame);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = 0;
    this.raf = requestAnimationFrame(this.frame);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  destroy() {
    this.stop();
    const ext = this.gl.getExtension('WEBGL_lose_context');
    if (ext) ext.loseContext();
  }
}
