import * as THREE from 'three';
import { SKY_VERT, skyFrag } from './skyShader.js';
import { buildAircraft } from './aircraft.js';

// THE DESCENT — scene controller. Everything visible is a pure function of
// (progress, time), so scrolling backwards, resizing or landing mid-page always
// produces the correct frame.

const QUALITY = {
  high: { scale: 0.5, steps: 34, octaves: 5, lightSample: true, fg: true, dpr: 1.5, fps: 60 },
  medium: { scale: 0.4, steps: 22, octaves: 4, lightSample: true, fg: true, dpr: 1.25, fps: 60 },
  low: { scale: 0.3, steps: 14, octaves: 4, lightSample: false, fg: false, dpr: 1, fps: 30 },
};

const clamp01 = x => Math.max(0, Math.min(1, x));
const span = (p, a, b) => clamp01((p - a) / (b - a));
const smooth = t => t * t * (3 - 2 * t);
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;
const DEG = Math.PI / 180;

export const SUN_DIR = new THREE.Vector3(0.55, 0.16, -0.82).normalize();

// Camera altitude (m), pitch (deg) and forward travel (m) for a progress value.
export function cameraAt(p) {
  const approach = easeInOut(span(p, 0.05, 0.3));       // settle toward the cloud tops
  const descent = easeInOut(span(p, 0.52, 0.92));        // fall through the deck
  const alt = lerp(lerp(4300, 2920, approach), 230, descent);
  const pitchDive = Math.sin(span(p, 0.52, 0.94) * Math.PI); // look down, then level out
  const pitch = lerp(-7.5, -13, approach) - 22 * pitchDive + 6 * smooth(span(p, 0.86, 1));
  const forward = -p * 2600 - descent * 1800;
  return { alt, pitch, forward };
}

// Aircraft offset relative to the camera while it crosses the frame.
export function aircraftAt(p) {
  const q = span(p, 0.2, 0.55);
  if (q <= 0 || q >= 1) return null;
  // Constant speed, level flight just above the cloud tops with a ~3° descent,
  // heading away from the camera so it is swallowed by the deck and the haze.
  const x0 = -205, x1 = 430, z0 = -112, z1 = -820, y0 = -58, y1 = -215;
  const e = Math.pow(q, 1.45); // lingers while close, recedes faster as it leaves
  return {
    x: lerp(x0, x1, e),
    y: lerp(y0, y1, e),
    z: lerp(z0, z1, e),
    yaw: Math.atan2(z0 - z1, x1 - x0),
    roll: 0.06 * Math.sin(q * Math.PI),
    pitch: -Math.atan2(y0 - y1, Math.hypot(x1 - x0, z1 - z0)),
    fade: 1 - smooth(span(q, 0.84, 0.99)),
    q,
  };
}

export function supportsWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

function fullscreenTriangle() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  return g;
}

const COPY_VERT = /* glsl */`varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const COPY_FRAG = /* glsl */`uniform sampler2D tMap; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tMap, vUv); }`;

function skyEnvironment(renderer) {
  // A small gradient sky with a sun, prefiltered for reflections on the paint.
  const scene = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uSun: { value: SUN_DIR } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uSun; varying vec3 vDir;
      void main(){ vec3 d = normalize(vDir); float y = d.y;
        vec3 c = mix(vec3(0.85, 0.86, 0.88), vec3(0.2, 0.36, 0.66), pow(clamp(y, 0.0, 1.0), 0.5));
        c = mix(c, vec3(0.78, 0.79, 0.81), smoothstep(0.0, -0.25, y));
        float s = max(dot(d, uSun), 0.0); c += vec3(1.0, 0.8, 0.55) * (pow(s, 12.0) * 1.2 + pow(s, 400.0) * 18.0);
        gl_FragColor = vec4(c, 1.0); }`,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), mat));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(scene, 0.02).texture;
  pmrem.dispose();
  mat.dispose();
  return env;
}

export class DescentScene {
  constructor(canvas, { quality = 'high' } = {}) {
    this.canvas = canvas;
    this.q = QUALITY[quality] || QUALITY.high;
    this.qualityName = quality;
    this.progress = 0;
    this.running = false;
    this.time = 0;
    this.lastNow = 0;
    this.frameTimes = [];
    this.onSlow = null;

    const r = new THREE.WebGLRenderer({ canvas, antialias: quality === 'high', alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.autoClear = false;
    this.renderer = r;

    this.camera = new THREE.PerspectiveCamera(45, 1, 1, 60000);
    this.camera.rotation.order = 'YXZ';
    this.ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.skyUniforms = {
      uCamPos: { value: new THREE.Vector3() },
      uInvProj: { value: new THREE.Matrix4() },
      uCamWorld: { value: new THREE.Matrix4() },
      uSunDir: { value: SUN_DIR },
      uTime: { value: 0 },
      uMaxDist: { value: 1e9 },
      uFg: { value: 0 },
      uUnder: { value: 0 },
      uRes: { value: new THREE.Vector2(1, 1) },
    };
    const tri = fullscreenTriangle();
    this.skyMat = new THREE.ShaderMaterial({ uniforms: this.skyUniforms, vertexShader: SKY_VERT, fragmentShader: skyFrag(this.q), depthTest: false, depthWrite: false });
    this.skyScene = new THREE.Scene();
    const skyMesh = new THREE.Mesh(tri, this.skyMat);
    skyMesh.frustumCulled = false;
    this.skyScene.add(skyMesh);

    const rtOpts = { type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    this.rtBg = new THREE.WebGLRenderTarget(4, 4, rtOpts);
    this.rtFg = new THREE.WebGLRenderTarget(4, 4, rtOpts);

    this.bgCopy = new THREE.Mesh(tri, new THREE.ShaderMaterial({ uniforms: { tMap: { value: this.rtBg.texture } }, vertexShader: COPY_VERT, fragmentShader: COPY_FRAG, depthTest: false, depthWrite: false }));
    this.bgCopy.frustumCulled = false;
    this.fgCopy = new THREE.Mesh(tri, new THREE.ShaderMaterial({
      uniforms: { tMap: { value: this.rtFg.texture } }, vertexShader: COPY_VERT, fragmentShader: COPY_FRAG,
      depthTest: false, depthWrite: false, transparent: true,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    }));
    this.fgCopy.frustumCulled = false;
    this.bgScene = new THREE.Scene(); this.bgScene.add(this.bgCopy);
    this.fgScene = new THREE.Scene(); this.fgScene.add(this.fgCopy);

    this.scene = new THREE.Scene();
    this.scene.environment = skyEnvironment(r);
    const sun = new THREE.DirectionalLight(0xffe0c0, 2.6);
    sun.position.copy(SUN_DIR).multiplyScalar(100);
    this.scene.add(sun);
    this.scene.add(new THREE.HemisphereLight(0xa9c0e0, 0x8a7f72, 0.7));
    this.aircraft = buildAircraft(r);
    this.aircraft.rotation.order = 'YXZ';
    this.aircraft.visible = false;
    this.scene.add(this.aircraft);

    this.resize();
  }

  setAircraftOpacity(o) {
    if (o === this.aircraftOpacity) return;
    this.aircraftOpacity = o;
    if (!this.aircraftMats) {
      this.aircraftMats = new Set();
      this.aircraft.traverse(m => { if (m.material) this.aircraftMats.add(m.material); });
    }
    for (const m of this.aircraftMats) {
      if (!m.userData.baseTransparent) m.userData.baseTransparent = m.transparent ? 'yes' : 'no';
      m.transparent = o < 1 || m.userData.baseTransparent === 'yes';
      m.opacity = o;
    }
  }

  resize() {
    const c = this.canvas;
    const w = Math.max(1, c.clientWidth), h = Math.max(1, c.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, this.q.dpr);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    const aspect = w / h;
    this.camera.aspect = aspect;
    // Keep a cinematic horizontal field of view on portrait screens.
    this.camera.fov = aspect < 1 ? Math.min(74, 2 * Math.atan(Math.tan(31 * DEG) / aspect) / DEG) : 46;
    this.camera.updateProjectionMatrix();
    const rw = Math.max(2, Math.round(w * dpr * this.q.scale)), rh = Math.max(2, Math.round(h * dpr * this.q.scale));
    this.rtBg.setSize(rw, rh);
    this.rtFg.setSize(rw, rh);
    this.skyUniforms.uRes.value.set(rw, rh);
    this.portrait = aspect < 1;
    if (!this.running) this.draw();
  }

  setProgress(p) {
    this.progress = clamp01(p);
    if (!this.running) this.draw();
  }

  draw() {
    const p = this.progress;
    const { alt, pitch, forward } = cameraAt(p);
    const cam = this.camera;
    cam.position.set(0, alt, forward);
    cam.rotation.set(pitch * DEG, Math.sin(this.time * 0.05) * 0.6 * DEG, 0);
    cam.updateMatrixWorld();

    const u = this.skyUniforms;
    u.uCamPos.value.copy(cam.position);
    u.uInvProj.value.copy(cam.projectionMatrixInverse);
    u.uCamWorld.value.copy(cam.matrixWorld);
    u.uTime.value = this.time;
    u.uUnder.value = smooth(span(1500 - alt, -40, 420));

    const a = aircraftAt(p);
    const r = this.renderer;
    if (a) {
      // Framing differs on portrait screens: bring the aircraft a little closer to centre.
      const k = this.portrait ? 0.4 : 1;
      this.aircraft.visible = true;
      this.aircraft.position.set(a.x * k, alt + a.y, forward + a.z);
      this.aircraft.rotation.set(a.roll + Math.sin(this.time * 0.7) * 0.01, a.yaw, a.pitch);
      this.setAircraftOpacity(a.fade);
    } else {
      this.aircraft.visible = false;
    }

    u.uFg.value = 0;
    u.uMaxDist.value = 1e9;
    r.setRenderTarget(this.rtBg);
    r.render(this.skyScene, this.ortho);

    const useFg = a && this.q.fg;
    if (useFg) {
      u.uFg.value = 1;
      u.uMaxDist.value = Math.max(1, cam.position.distanceTo(this.aircraft.position) - 6);
      r.setRenderTarget(this.rtFg);
      r.render(this.skyScene, this.ortho);
    }

    r.setRenderTarget(null);
    r.clear();
    r.render(this.bgScene, this.ortho);
    if (a) {
      r.clearDepth();
      r.render(this.scene, cam);
      if (useFg) r.render(this.fgScene, this.ortho);
    }
  }

  frame = now => {
    if (!this.running) return;
    const dt = this.lastNow ? Math.min(0.1, (now - this.lastNow) / 1000) : 0.016;
    const minStep = 1 / this.q.fps - 0.002;
    if (this.lastNow && dt < minStep) { this.raf = requestAnimationFrame(this.frame); return; }
    this.lastNow = now;
    this.time += dt;
    this.draw();
    this.sampleSpeed(now);
    if (!this.running) return; // a quality change may have replaced this scene
    this.raf = requestAnimationFrame(this.frame);
  };

  sampleSpeed(now) {
    // Frame-to-frame interval is the honest measure (GPU time is async).
    if (this.prevFrame) this.frameTimes.push(now - this.prevFrame);
    this.prevFrame = now;
    if (this.frameTimes.length === 45) {
      const sorted = [...this.frameTimes].sort((x, y) => x - y);
      const median = sorted[22];
      this.frameTimes = [];
      const budget = this.q.fps === 30 ? 45 : 26;
      if (median > budget && this.onSlow) this.onSlow(this.qualityName, median);
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastNow = 0;
    this.prevFrame = 0;
    this.frameTimes = [];
    this.raf = requestAnimationFrame(this.frame);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  // Deterministic still frame (used to render the lightweight posters).
  renderStill(p, time = 40) {
    this.time = time;
    this.progress = clamp01(p);
    this.draw();
  }

  destroy() {
    this.stop();
    this.scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
    });
    this.scene.environment && this.scene.environment.dispose();
    this.skyMat.dispose();
    this.rtBg.dispose();
    this.rtFg.dispose();
    this.renderer.dispose();
  }
}
