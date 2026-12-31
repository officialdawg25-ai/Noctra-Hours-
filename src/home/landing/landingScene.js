// THE LANDING: a night final approach and touchdown on a coastal runway,
// scrubbed by scroll. Everything here is deterministic in (p, time) so the
// same scroll position always shows the same frame.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { buildAircraft } from '../descent/aircraft.js';
import { SKY_VERT, SKY_FRAG, GROUND_VERT, GROUND_FRAG, LIGHTS_VERT, LIGHTS_FRAG, SMOKE_VERT, SMOKE_FRAG } from './landingShaders.js';

const QUALITY = {
  high: { dpr: 1.5, cityScale: 1, bloom: true, samples: 4 },
  medium: { dpr: 1.25, cityScale: 0.75, bloom: true, samples: 0 },
  low: { dpr: 1, cityScale: 0.45, bloom: false, samples: 0 },
};

const MOON = new THREE.Vector3(0.52, 0.2, -0.83).normalize();
const CITY_CENTRE = new THREE.Vector2(-4600, -5600);
const CITY_DIR = CITY_CENTRE.clone().normalize();
const FOG_D = 0.00011;
const T_TOTAL = 62;
const T_TD = 38; // touchdown
const V_APP = 72; // m/s on final
const Z_TD = -420; // touchdown point, past the threshold
const Z0 = Z_TD + V_APP * T_TD;
const GS = Math.tan((3 * Math.PI) / 180);
const GEAR_Y = -4.3; // wheel bottom below the aircraft origin
const MAIN_X = -1.2;

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const span = (p, a, b) => clamp01((p - a) / (b - a));
const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

export function coastX(z) { return 2200 + 500 * Math.sin(z / 2600) + 220 * Math.sin(z / 900 + 1.3); }

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- aircraft motion ----------------------------------------------------
// Returns world position of the aircraft origin, pitch (rad), roll, speed.
export function aircraftAt(t) {
  if (t <= T_TD) {
    const z = Z0 - V_APP * t;
    const zFlare = (12 - 3) / GS - 300; // wheels 12 m up on the glideslope
    let w; let pitch;
    if (z > zFlare) { w = (z + 300) * GS + 3; pitch = 2.4; }
    else {
      const s = clamp01((zFlare - z) / (zFlare - Z_TD));
      w = 12 * Math.pow(1 - s, 1.28);
      pitch = lerp(2.4, 6.2, smooth(s));
    }
    const th = (pitch * Math.PI) / 180;
    const y = w + (-GEAR_Y * Math.cos(th) - MAIN_X * Math.sin(th));
    const roll = 0.025 * Math.sin(t * 0.37) * clamp01((z - Z_TD) / 600);
    return { pos: new THREE.Vector3(0.6 * Math.sin(t * 0.21) * clamp01((z - Z_TD) / 800), y, z), pitch: th, roll, v: V_APP, ground: false, tau: -1 };
  }
  const tau = t - T_TD;
  const v = Math.max(14, 70 - 2.3 * tau);
  const dist = tau < 24.3 ? 70 * tau - 1.15 * tau * tau : 70 * 24.3 - 1.15 * 24.3 * 24.3 + 14 * (tau - 24.3);
  const pitchDeg = 6.2 * (1 - smooth(clamp01(tau / 5.5)));
  const th = (pitchDeg * Math.PI) / 180;
  const y = -GEAR_Y * Math.cos(th) - MAIN_X * Math.sin(th) - (pitchDeg < 0.4 ? 0.06 : 0) ;
  return { pos: new THREE.Vector3(0, y, Z_TD - dist), pitch: th, roll: 0, v, ground: true, tau };
}

// Camera: chase on final, swing down to a runway-side position for the
// touchdown, then a slow track as the aircraft rolls out.
const G1 = new THREE.Vector3(-84, 4.2, -575);
export function cameraAt(t, a, aspect) {
  const narrow = aspect < 1;
  const k = clamp01(t / 20);
  const off = new THREE.Vector3(lerp(-34, -52, k), lerp(12, 6, k), lerp(88, 52, k));
  if (narrow) off.multiplyScalar(1.35);
  const chase = a.pos.clone().add(off);
  const chaseLook = a.pos.clone().add(new THREE.Vector3(-3, -4, -140));
  const w = smooth(span(t, 17, 31));
  const track = a.pos.clone().add(new THREE.Vector3(narrow ? -78 : -58, 3.2 - a.pos.y + 0.5, narrow ? 52 : 38));
  track.y = 3.4;
  const g = (narrow ? new THREE.Vector3(-150, 4.6, -610) : G1.clone()).lerp(track, smooth(span(t, 39.5, 46)));
  const pos = chase.lerp(g, w);
  const look = chaseLook.lerp(a.pos.clone().add(new THREE.Vector3(0, 5.5, -10)), smooth(span(t, 15, 29)));
  const fov = lerp(lerp(40, 27, w), 36, smooth(span(t, 42, 50))) * (narrow ? 1.45 : 1);
  return { pos, look, fov };
}

// ---- light buffers -------------------------------------------------------
class LightBuffer {
  constructor() { this.p = []; this.c = []; this.s = []; this.k = []; this.ph = []; this.m = []; }
  add(x, y, z, r, g, b, size = 3, kind = 0, phase = 0, move = [0, 0, 0, 0]) {
    this.p.push(x, y, z); this.c.push(r, g, b); this.s.push(size); this.k.push(kind); this.ph.push(phase); this.m.push(...move);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aSize', new THREE.Float32BufferAttribute(this.s, 1));
    g.setAttribute('aKind', new THREE.Float32BufferAttribute(this.k, 1));
    g.setAttribute('aPhase', new THREE.Float32BufferAttribute(this.ph, 1));
    g.setAttribute('aMove', new THREE.Float32BufferAttribute(this.m, 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    return g;
  }
}

function airportLights(L) {
  const W = [1.0, 0.93, 0.82];
  // runway edge (white, yellow on the last 600 m), centreline, threshold, end
  for (let d = 0; d <= 3000; d += 60) {
    const c = d > 2400 ? [1.0, 0.75, 0.25] : W;
    for (const s of [-1, 1]) L.add(s * 24, 0.5, -d, c[0] * 2.4, c[1] * 2.4, c[2] * 2.4, 0.45);
  }
  for (let d = 0; d <= 3000; d += 15) {
    const red = d > 2700 || (d > 2100 && (d / 15) % 2 === 1);
    L.add(0, 0.12, -d, red ? 2.0 : 1.5, red ? 0.12 : 1.4, red ? 0.06 : 1.25, 0.45);
  }
  for (let x = -24; x <= 24; x += 3) {
    L.add(x, 0.4, 1, 0.2, 2.6, 0.9, 0.45);
    L.add(x, 0.4, -3001, 2.6, 0.1, 0.05, 0.45);
  }
  // touchdown zone barrettes
  for (let d = 30; d <= 900; d += 30) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) L.add(s * (11 + i * 1.5), 0.15, -d, 1.2, 1.15, 1.05, 0.4);
  // approach lighting: barrettes every 30 m, crossbars, sequenced flashers
  for (let d = 30; d <= 900; d += 30) {
    for (let i = -2; i <= 2; i++) L.add(i * 1.1, 0.8 + d * 0.004, d, 2.2, 2.05, 1.85, 0.8);
    if (d === 300) for (let i = -10; i <= 10; i++) if (Math.abs(i) > 2) L.add(i * 1.5, 1.6, d, 2.2, 2.05, 1.85, 0.8);
    if (d === 150 || d === 60) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) L.add(s * (6 + i * 1.5), 1.0, d, 2.4, 0.12, 0.06, 0.7);
    if (d >= 330) L.add(0, 2.2 + d * 0.004, d, 6, 6.2, 7, 1.2, 1, 1 - (d - 330) / 600);
  }
  // PAPI, left side abeam the aiming point
  [3.5, 3.17, 2.83, 2.5].forEach((ang, i) => L.add(-34 - i * 9, 0.8, -330, 3.6, 0, 0, 1.1, 3, ang));
  // taxiway edges (blue) and centreline (green)
  for (let d = 0; d <= 3000; d += 40) {
    for (const s of [-1, 1]) L.add(-180 + s * 13, 0.35, -d, 0.15, 0.45, 2.0, 0.5);
    L.add(-180, 0.1, -d - 20, 0.1, 1.4, 0.4, 0.35);
  }
  for (const cd of [400, 1300, 2200, 2960]) for (let x = -170; x <= -30; x += 20) for (const s of [-1, 1]) L.add(x, 0.35, -cd + s * 13, 0.15, 0.45, 2.0, 0.5);
  // apron floodlights and terminal glazing
  const r = rng(31);
  for (let d = 1180; d <= 2020; d += 95) for (const x of [-230, -400]) L.add(x, 26, -d, 3.2, 2.4, 1.6, 2.4);
  for (let d = 1200; d <= 2000; d += 6) for (let fl = 0; fl < 3; fl++) if (r() > 0.25) L.add(-590 + fl * 0.2, 5 + fl * 5, -d, 1.2, 0.95, 0.65, 0.9);
  for (let d = 1300; d <= 1900; d += 120) L.add(-600, 40, -d, 2.5, 0.1, 0.05, 1.4, 5, r()); // obstruction lights
  L.add(-640, 58, -1640, 1.2, 1.6, 2.4, 2.0, 5, 0.3); // tower cab
}

function cityLights(L, scale) {
  const r = rng(7);
  const SOD = [1.0, 0.52, 0.18], LED = [0.86, 0.9, 1.0], WARM = [1.0, 0.76, 0.48];
  const onLand = (x, z) => x < coastX(z) - 60;
  const nearRunway = (x, z) => Math.abs(x + 120) < 520 && z < 1100 && z > -3500;
  const towns = [
    { x: CITY_CENTRE.x, z: CITY_CENTRE.y, r: 3600, block: 110, rot: 0.32, dens: 0.75 },
    { x: -1900, z: 4200, r: 1500, block: 95, rot: -0.2, dens: 0.55 },
    { x: 1100, z: -7600, r: 1900, block: 100, rot: 0.1, dens: 0.6 },
    { x: -7600, z: 1500, r: 1600, block: 120, rot: 0.6, dens: 0.45 },
    { x: 600, z: 5200, r: 1100, block: 90, rot: 0.5, dens: 0.5 },
  ];
  for (let i = 0; i < 16; i++) towns.push({ x: (r() - 0.7) * 22000, z: (r() - 0.5) * 26000, r: 350 + r() * 600, block: 80, rot: r() * 3, dens: 0.4 });
  for (const t of towns) {
    const cs = Math.cos(t.rot), sn = Math.sin(t.rot);
    for (let gx = -t.r; gx <= t.r; gx += t.block) {
      for (let gz = -t.r; gz <= t.r; gz += 26 / Math.sqrt(scale)) {
        for (const swap of [false, true]) {
          const u = swap ? gz : gx, v = swap ? gx : gz;
          const rr = Math.hypot(u, v) / t.r;
          if (rr > 1) continue;
          const jitter = (r() - 0.5) * 6;
          const x = t.x + (u + jitter) * cs - v * sn, z = t.z + (u + jitter) * sn + v * cs;
          if (!onLand(x, z) || nearRunway(x, z)) continue;
          if (r() > t.dens * (1 - rr * rr * 0.85) * scale) continue;
          const pick = r();
          const c = pick < 0.62 ? SOD : pick < 0.84 ? LED : WARM;
          const k = 0.55 + r() * 0.9;
          L.add(x, 6 + r() * 4, z, c[0] * k, c[1] * k, c[2] * k, 1.6 + r() * 1.2, 7, r());
        }
      }
    }
  }
  // coastal road and highways, with moving traffic
  const road = (pts, every, traffic) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      for (let s = 0; s < len; s += every) {
        const x = ax + ((bx - ax) * s) / len, z = az + ((bz - az) * s) / len;
        if (nearRunway(x, z)) continue;
        L.add(x, 10, z, SOD[0] * 1.1, SOD[1] * 1.1, SOD[2] * 1.1, 2.0, 7, r());
      }
      for (let c = 0; c < (len / 1000) * traffic; c++) {
        const dir = r() > 0.5 ? 1 : -1;
        const sx = dir > 0 ? ax : bx, sz = dir > 0 ? az : bz;
        const mv = [(bx - ax) * dir, 0, (bz - az) * dir, 24 / len];
        const off = dir * 4;
        const nx = (-(bz - az) / len) * off, nz = ((bx - ax) / len) * off;
        L.add(sx + nx, 1.2, sz + nz, dir > 0 ? 2.2 : 2.0, dir > 0 ? 2.0 : 0.12, dir > 0 ? 1.7 : 0.06, 1.0, 4, r(), mv);
      }
    }
  };
  const coast = [];
  for (let z = 9000; z >= -12000; z -= 400) coast.push([coastX(z) - 140, z]);
  road(coast, 45, 6);
  road([[-900, 6000], [-900, -1200], [-1400, -3200], [-3000, -4600], [-4600, -5600]], 48, 9);
  road([[-560, -1500], [-900, -1500]], 30, 3);
  road([[-900, 1000], [-2400, 2600], [-1900, 4200]], 50, 5);
  road([[-4600, -5600], [-7600, 1500]], 55, 6);
}

function cityDensityTexture(L) {
  const N = 128, X0 = -16000, Z0 = -18000, SIZE = 30000;
  const a = new Float32Array(N * N);
  for (let i = 0; i < L.k.length; i++) {
    if (L.k[i] !== 7) continue;
    const u = Math.floor(((L.p[i * 3] - X0) / SIZE) * N), v = Math.floor(((L.p[i * 3 + 2] - Z0) / SIZE) * N);
    if (u >= 0 && u < N && v >= 0 && v < N) a[v * N + u] += 1;
  }
  const b = new Float32Array(N * N);
  for (let pass = 0; pass < 2; pass++) {
    const src = pass ? b : a, dst = pass ? a : b;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let s = 0, w = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= N || yy >= N) continue;
        s += src[yy * N + xx]; w++;
      }
      dst[y * N + x] = s / w;
    }
  }
  const data = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { const v = Math.min(255, Math.round(Math.sqrt(a[i] / 60) * 255)); data[i * 4] = v; data[i * 4 + 3] = 255; }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  return { tex, rect: new THREE.Vector3(X0, Z0, SIZE) };
}

function landingGear(mat, dark) {
  const g = new THREE.Group();
  const strut = (x, z, top, len, r) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat);
    m.position.set(x, top - len / 2, z);
    g.add(m);
  };
  const wheel = (x, y, z, r, w) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 20), dark);
    m.rotation.x = Math.PI / 2;
    m.position.set(x, y, z);
    g.add(m);
  };
  for (const s of [-1, 1]) {
    strut(MAIN_X, s * 3.7, -1.3, 2.4, 0.16);
    for (const dx of [-0.75, 0.75]) for (const dz of [-0.33, 0.33]) wheel(MAIN_X + dx, GEAR_Y + 0.62, s * 3.7 + dz, 0.62, 0.4);
  }
  strut(13.6, 0, -1.6, 2.1, 0.11);
  for (const dz of [-0.24, 0.24]) wheel(13.6, GEAR_Y + 0.45, dz, 0.45, 0.3);
  return g;
}

function aircraftLights() {
  const L = new LightBuffer();
  L.add(-4.7, 0.35, -16.7, 3.0, 0.06, 0.04, 0.35); // left nav, red
  L.add(-4.7, 0.35, 16.7, 0.06, 2.6, 0.7, 0.35); // right nav, green
  L.add(-5.0, 0.35, -16.75, 9, 9, 10, 0.55, 2, 0); // strobes
  L.add(-5.0, 0.35, 16.75, 9, 9, 10, 0.55, 2, 0);
  L.add(-18.7, 1.0, 0, 7, 7, 8, 0.4, 2, 0.05);
  L.add(1.5, 2.12, 0, 3.6, 0.1, 0.05, 0.4, 5, 0); // beacons
  L.add(1.5, -2.12, 0, 3.6, 0.1, 0.05, 0.4, 5, 0.6);
  for (const s of [-1, 1]) L.add(4.6, -1.35, s * 3.3, 14, 13.4, 12.5, 0.55, 6); // landing lights, wing roots
  L.add(13.9, -3.2, 0, 10, 9.6, 9, 0.4, 6); // taxi light on the nose gear
  return L;
}

function nightEnvironment(renderer) {
  // Cool sky above, the warm glow of the airfield and city below.
  const scene = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uMoon: { value: MOON } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uMoon; varying vec3 vDir;
      void main(){ vec3 d = normalize(vDir);
        vec3 c = mix(vec3(0.05, 0.06, 0.085), vec3(0.015, 0.02, 0.04), clamp(d.y, 0.0, 1.0));
        c = mix(c, vec3(0.16, 0.1, 0.06), smoothstep(0.05, -0.3, d.y));
        c += vec3(0.25, 0.13, 0.05) * exp(-abs(d.y) * 14.0);
        float m = max(dot(d, uMoon), 0.0); c += vec3(0.6, 0.65, 0.75) * pow(m, 300.0) * 6.0;
        gl_FragColor = vec4(c, 1.0); }`,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), mat));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(scene, 0.02).texture;
  pmrem.dispose();
  mat.dispose();
  return env;
}

class LandingScene {
  constructor(canvas, quality) {
    this.canvas = canvas;
    this.q = QUALITY[quality] || QUALITY.high;
    this.p = 0;
    this.time = 0;
    this.running = false;
    this.raf = 0;
    const r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.15;
    r.setClearColor(0x02040a, 1);
    this.renderer = r;

    const scene = new THREE.Scene();
    this.scene = scene;
    this.camera = new THREE.PerspectiveCamera(40, 1, 1, 60000);

    const common = { uMoon: { value: MOON }, uCityDir: { value: CITY_DIR }, uTime: { value: 0 } };
    this.common = common;
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 48, 24), new THREE.ShaderMaterial({
      vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, uniforms: common, side: THREE.BackSide, depthWrite: false,
    }));
    sky.renderOrder = -2;
    sky.frustumCulled = false;
    sky.onBeforeRender = (_r, _s, cam) => { sky.position.copy(cam.position); sky.updateMatrixWorld(); };
    scene.add(sky);

    const L = new LightBuffer();
    airportLights(L);
    cityLights(L, this.q.cityScale);
    const city = cityDensityTexture(L);
    this.cityTex = city.tex;

    this.groundU = {
      ...common,
      uLLPos: { value: new THREE.Vector3() }, uLLDir: { value: new THREE.Vector3(0, -0.1, -1) }, uLLI: { value: 0 },
      uFogD: { value: FOG_D }, uCity: { value: city.tex }, uCityRect: { value: city.rect },
    };
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(90000, 90000), new THREE.ShaderMaterial({
      vertexShader: GROUND_VERT, fragmentShader: GROUND_FRAG, uniforms: this.groundU, depthWrite: false,
    }));
    ground.rotation.x = -Math.PI / 2;
    ground.renderOrder = -1;
    ground.frustumCulled = false;
    scene.add(ground);

    this.lightU = { uTime: common.uTime, uScale: { value: 500 }, uMinPx: { value: 1.2 }, uFogD: { value: FOG_D * 0.7 }, uGain: { value: 1 } };
    const lightMat = new THREE.ShaderMaterial({
      vertexShader: LIGHTS_VERT, fragmentShader: LIGHTS_FRAG, uniforms: this.lightU,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const worldLights = new THREE.Points(L.geometry(), lightMat);
    worldLights.frustumCulled = false;
    worldLights.renderOrder = 3;
    scene.add(worldLights);
    this.lightCount = L.k.length;

    // aircraft
    const plane = buildAircraft(r);
    const gearMat = new THREE.MeshStandardMaterial({ color: 0x9a9ea6, roughness: 0.45, metalness: 0.6 });
    const tyre = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.85 });
    plane.add(landingGear(gearMat, tyre));
    const al = new THREE.Points(aircraftLights().geometry(), lightMat);
    al.frustumCulled = false;
    al.renderOrder = 4;
    plane.add(al);
    plane.rotation.order = 'YXZ';
    this.aircraft = plane;
    scene.add(plane);

    scene.environment = nightEnvironment(r);
    scene.environmentIntensity = 1;
    // lighting for the paint: moon, sky, and the airfield's own glow from below
    scene.add(new THREE.HemisphereLight(0x1a2236, 0x2a1a0e, 0.55));
    const moon = new THREE.DirectionalLight(0xb8c6e0, 0.55);
    moon.position.copy(MOON).multiplyScalar(100);
    scene.add(moon);
    this.under = new THREE.PointLight(0xffc89a, 0, 120, 1.4);
    scene.add(this.under);
    this.fill = new THREE.DirectionalLight(0xffb070, 0.0);
    scene.add(this.fill);
    scene.add(this.fill.target);

    // tyre smoke
    this.smokeN = 36;
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(this.smokeN * 3), 3));
    sg.setAttribute('aSize', new THREE.Float32BufferAttribute(new Float32Array(this.smokeN), 1));
    sg.setAttribute('aAlpha', new THREE.Float32BufferAttribute(new Float32Array(this.smokeN), 1));
    sg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.smokeU = { uScale: this.lightU.uScale };
    this.smoke = new THREE.Points(sg, new THREE.ShaderMaterial({ vertexShader: SMOKE_VERT, fragmentShader: SMOKE_FRAG, uniforms: this.smokeU, transparent: true, depthWrite: false }));
    this.smoke.renderOrder = 2;
    this.smoke.frustumCulled = false;
    scene.add(this.smoke);
    this.smokeSeeds = Array.from({ length: this.smokeN }, (_, i) => { const rr = rng(100 + i); return [rr(), rr(), rr()]; });

    // post
    const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: this.q.samples });
    this.composer = new EffectComposer(r, rt);
    this.composer.addPass(new RenderPass(scene, this.camera));
    if (this.q.bloom) {
      this.bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), 0.6, 0.5, 1.0);
      this.composer.addPass(this.bloom);
    }
    this.composer.addPass(new OutputPass());
    this.resize();
  }

  resize() {
    const w = this.canvas.clientWidth || 2, h = this.canvas.clientHeight || 2;
    const dpr = Math.min(window.devicePixelRatio || 1, this.q.dpr);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    this.dpr = dpr;
    this.h = h * dpr;
  }

  setProgress(p) { this.p = clamp01(p); }

  update() {
    const t = this.p * T_TOTAL;
    const a = aircraftAt(t);
    const cam = cameraAt(t, a, this.camera.aspect);
    const plane = this.aircraft;
    plane.position.copy(a.pos);
    plane.rotation.set(a.roll, Math.PI / 2, a.pitch);
    plane.updateMatrixWorld();

    const c = this.camera;
    c.position.copy(cam.pos);
    // a little handheld life, stronger as the aircraft passes close
    const near = Math.max(0, 1 - cam.pos.distanceTo(a.pos) / 140);
    const tt = this.time;
    c.position.x += Math.sin(tt * 1.3) * 0.12 + Math.sin(tt * 23) * 0.04 * near;
    c.position.y += Math.sin(tt * 1.7 + 1) * 0.1 + Math.sin(tt * 31) * 0.05 * near;
    if (c.position.y < 1.6) c.position.y = 1.6;
    c.fov = cam.fov;
    c.updateProjectionMatrix();
    c.lookAt(cam.look);
    c.updateMatrixWorld();

    this.common.uTime.value = this.time;
    this.lightU.uScale.value = this.h / (2 * Math.tan((c.fov * Math.PI) / 360));
    this.lightU.uMinPx.value = 1.15 * this.dpr;

    // landing light pool
    const ll = new THREE.Vector3(6, -1.3, 0).applyMatrix4(plane.matrixWorld);
    const dir = new THREE.Vector3(1, -0.16, 0).transformDirection(plane.matrixWorld);
    this.groundU.uLLPos.value.copy(ll);
    this.groundU.uLLDir.value.copy(dir);
    this.groundU.uLLI.value = 90;

    // the airfield lights the belly as it gets low
    const low = clamp01(1 - (a.pos.y - 5) / 60);
    this.under.position.set(a.pos.x - 10, 1.5, a.pos.z);
    this.under.intensity = 40 * low;
    this.fill.position.set(a.pos.x - 60, 8, a.pos.z + 40);
    this.fill.target.position.copy(a.pos);
    this.fill.intensity = 0.3 * low + 0.1;

    // tyre smoke: puffs born at the main gear in the first second after touchdown
    const pos = this.smoke.geometry.attributes.position, sz = this.smoke.geometry.attributes.aSize, al = this.smoke.geometry.attributes.aAlpha;
    for (let i = 0; i < this.smokeN; i++) {
      const [r1, r2, r3] = this.smokeSeeds[i];
      const born = T_TD + (i / this.smokeN) * 1.1;
      const age = t - born;
      if (age < 0 || age > 7) { al.setX(i, 0); continue; }
      const ab = aircraftAt(born);
      const side = i % 2 ? 1 : -1;
      const drift = 1 - Math.exp(-age * 1.4);
      pos.setXYZ(i, ab.pos.x + side * 3.7 + (r1 - 0.5) * 3 * age + side * 2.5 * drift, 0.8 + age * (0.6 + r2), ab.pos.z - 8 * drift);
      sz.setX(i, 2.2 + age * (3 + r3 * 2));
      al.setX(i, (0.42 * Math.exp(-age * 0.55)) * clamp01(age * 8));
    }
    pos.needsUpdate = true; sz.needsUpdate = true; al.needsUpdate = true;
  }

  draw() {
    this.update();
    this.composer.render();
  }

  frame = (now) => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.frame);
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0.016;
    this.last = now;
    this.time += dt;
    // adapt resolution if frames are slow
    this.acc = (this.acc || 0) * 0.95 + dt * 0.05;
    this.n = (this.n || 0) + 1;
    if (this.n > 90 && this.acc > 0.034 && this.q.dpr > 1) {
      this.q = { ...this.q, dpr: Math.max(1, this.q.dpr - 0.25) };
      this.n = 0;
      this.resize();
    }
    this.draw();
  };

  start() { if (this.running) return; this.running = true; this.last = 0; this.raf = requestAnimationFrame(this.frame); }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }

  renderStill(p, time = 12) { this.p = clamp01(p); this.time = time; this.draw(); }

  destroy() {
    this.stop();
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
    });
    this.cityTex.dispose();
    if (this.scene.environment) this.scene.environment.dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }
}

export function supportsWebGL2() {
  try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch { return false; }
}

export function createLandingScene(canvas, { quality = 'high' } = {}) {
  return new LandingScene(canvas, quality);
}
