import * as THREE from 'three';
import { SKY_VERT, skyFrag, RESOLVE_FRAG, DISPLAY_FRAG } from './skyShader.js';
import { buildAircraft } from './aircraft.js';
import { loadCloudTextures } from './cloudTextures.js';

// THE DESCENT — scene controller. Everything visible is a pure function of
// (progress, time), so scrolling backwards, resizing or landing mid-page always
// produces the correct frame.
//
// Timeline (progress 0..1 of the hero's scroll track):
//   0.00–0.11  arrival above the deck, headline on screen
//   0.12–0.46  the anamorphic pass: the sky narrows into a framed "screen";
//              an aircraft approaches from the left, breaks out of the frame
//              toward the viewer and sweeps past
//   0.48–0.88  descent through the clouds as the evening deepens
//   0.88–1.00  below the deck, over the open sea at dusk (hands over to the
//              ocean chapter)

const QUALITY = {
  high: { scale: 0.5, steps: 76, lightSteps: 4, fg: true, dpr: 1.5, fps: 60 },
  medium: { scale: 0.42, steps: 54, lightSteps: 3, fg: true, dpr: 1.25, fps: 60 },
  low: { scale: 0.34, steps: 36, lightSteps: 2, fg: false, dpr: 1, fps: 30 },
};

const clamp01 = x => Math.max(0, Math.min(1, x));
const span = (p, a, b) => clamp01((p - a) / (b - a));
const smooth = t => t * t * (3 - 2 * t);
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;
const DEG = Math.PI / 180;

export const SUN_DIR = new THREE.Vector3(0.5, 0.13, -0.86).normalize();
const SURROUND = new THREE.Color('#07080a');

// Camera altitude (m), pitch (deg), forward travel (m) and evening (0..1).
export function cameraAt(p) {
  const descent = easeInOut(span(p, 0.48, 0.9));
  const alt = lerp(3900, 420, descent);
  const dive = Math.sin(span(p, 0.48, 0.9) * Math.PI);
  const pitch = lerp(-6, -2.5, smooth(span(p, 0.84, 1))) - 24 * dive;
  const forward = -p * 2400 - descent * 2600;
  const dusk = smooth(span(p, 0.45, 1));
  return { alt, pitch, forward, dusk };
}

// How far the sky is narrowed into the frame (0 = full screen).
export function frameAt(p) {
  return smooth(span(p, 0.12, 0.18)) * (1 - smooth(span(p, 0.4, 0.47)));
}

// Window rectangle (in CSS px) for a given frame amount.
export function frameRect(f, w, h) {
  const portrait = h > w;
  const ix = f * w * (portrait ? 0.06 : 0.075);
  const top = f * h * (portrait ? 0.2 : 0.16);
  const bottom = f * h * (portrait ? 0.2 : 0.13);
  return { x: ix, y: bottom, w: w - 2 * ix, h: h - top - bottom, top };
}

// The aircraft, relative to the camera: from far left, toward and past the viewer.
const PATH_S = new THREE.Vector3(-1100, -200, -3400);
const PATH_E = new THREE.Vector3(22, -30, -40);
export function aircraftAt(p, portrait = false) {
  const q = span(p, 0.14, 0.43);
  if (q <= 0 || q >= 1) return null;
  // Distance shrinks geometrically, so the aircraft grows on screen at a steady
  // rate instead of popping into view at the end.
  const e = (1 - Math.pow(0.012, q)) / (1 - 0.012);
  const S = portrait ? new THREE.Vector3(-700, -210, -3400) : PATH_S;
  const E = portrait ? new THREE.Vector3(14, -30, -40) : PATH_E;
  const v = new THREE.Vector3().subVectors(E, S);
  return {
    pos: new THREE.Vector3().lerpVectors(S, E, e),
    yaw: Math.atan2(-v.z, v.x),
    pitch: Math.atan2(v.y, Math.hypot(v.x, v.z)),
    roll: -0.1 + 0.16 * smooth(q),
    q,
  };
}

export function supportsWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!c.getContext('webgl2');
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
        vec3 c = mix(vec3(0.86, 0.85, 0.84), vec3(0.2, 0.36, 0.66), pow(clamp(y, 0.0, 1.0), 0.5));
        c = mix(c, vec3(0.9, 0.88, 0.86), smoothstep(0.0, -0.25, y));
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

export async function createDescentScene(canvas, opts = {}) {
  const tex = await loadCloudTextures();
  return new DescentScene(canvas, { ...opts, tex });
}

export class DescentScene {
  constructor(canvas, { quality = 'high', tex } = {}) {
    this.canvas = canvas;
    this.q = QUALITY[quality] || QUALITY.high;
    this.qualityName = quality;
    this.progress = 0;
    this.running = false;
    this.time = 0;
    this.lastNow = 0;
    this.frameTimes = [];
    this.onSlow = null;
    this.frameNo = 0;
    this.historyValid = false;
    this.lastKey = '';

    const r = new THREE.WebGLRenderer({ canvas, antialias: quality !== 'low', alpha: false, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.0;
    r.autoClear = false;
    r.setClearColor(SURROUND, 1);
    this.renderer = r;

    this.camera = new THREE.PerspectiveCamera(46, 1, 0.5, 60000);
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
      uDusk: { value: 0 },
      uFrame: { value: 0 },
      uRes: { value: new THREE.Vector2(1, 1) },
      uShape: { value: tex.shape },
      uDetail: { value: tex.detail },
      uWeather: { value: tex.weather },
    };
    const tri = fullscreenTriangle();
    this.tri = tri;
    this.skyMat = new THREE.ShaderMaterial({ uniforms: this.skyUniforms, vertexShader: SKY_VERT, fragmentShader: skyFrag(this.q), depthTest: false, depthWrite: false });
    this.skyScene = new THREE.Scene();
    const skyMesh = new THREE.Mesh(tri, this.skyMat);
    skyMesh.frustumCulled = false;
    this.skyScene.add(skyMesh);

    const rtOpts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    this.rtCur = new THREE.WebGLRenderTarget(4, 4, rtOpts);
    this.rtHist = [new THREE.WebGLRenderTarget(4, 4, rtOpts), new THREE.WebGLRenderTarget(4, 4, rtOpts)];
    this.histIdx = 0;
    this.rtFg = new THREE.WebGLRenderTarget(4, 4, rtOpts);

    const quad = (mat) => { const m = new THREE.Mesh(tri, mat); m.frustumCulled = false; const s = new THREE.Scene(); s.add(m); return s; };
    this.resolveMat = new THREE.ShaderMaterial({ uniforms: { tCur: { value: null }, tPrev: { value: null }, uAlpha: { value: 1 } }, vertexShader: COPY_VERT, fragmentShader: RESOLVE_FRAG, depthTest: false, depthWrite: false });
    this.resolveScene = quad(this.resolveMat);
    this.displayMat = new THREE.ShaderMaterial({ uniforms: { tMap: { value: null }, uTexel: { value: new THREE.Vector2() }, uTime: { value: 0 } }, vertexShader: COPY_VERT, fragmentShader: DISPLAY_FRAG, depthTest: false, depthWrite: false });
    this.displayScene = quad(this.displayMat);
    this.fgMat = new THREE.ShaderMaterial({
      uniforms: { tMap: { value: this.rtFg.texture } }, vertexShader: COPY_VERT, fragmentShader: COPY_FRAG,
      depthTest: false, depthWrite: false, transparent: true,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.fgScene = quad(this.fgMat);

    this.scene = new THREE.Scene();
    this.scene.environment = skyEnvironment(r);
    this.sun = new THREE.DirectionalLight(0xffe2c4, 3.0);
    this.sun.position.copy(SUN_DIR).multiplyScalar(100);
    this.scene.add(this.sun);
    this.scene.add(new THREE.HemisphereLight(0xb4c8e8, 0xd8d2c8, 0.9));
    this.aircraft = buildAircraft(r);
    this.aircraft.rotation.order = 'YXZ';
    this.aircraft.visible = false;
    this.scene.add(this.aircraft);

    this.clipNear = new THREE.Plane();
    this.clipFar = new THREE.Plane();

    this.resize();
  }

  resize() {
    const c = this.canvas;
    const w = Math.max(1, c.clientWidth), h = Math.max(1, c.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, this.q.dpr);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.cssW = w; this.cssH = h; this.dpr = dpr;
    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 1 ? Math.min(74, 2 * Math.atan(Math.tan(31 * DEG) / aspect) / DEG) : 46;
    this.camera.updateProjectionMatrix();
    // Clouds are soft: march at a fraction of CSS resolution regardless of DPR.
    const rw = Math.max(2, Math.round(w * this.q.scale)), rh = Math.max(2, Math.round(h * this.q.scale));
    this.rtCur.setSize(rw, rh);
    this.rtHist[0].setSize(rw, rh);
    this.rtHist[1].setSize(rw, rh);
    this.rtFg.setSize(rw, rh);
    this.skyUniforms.uRes.value.set(rw, rh);
    this.displayMat.uniforms.uTexel.value.set(0.6 / rw, 0.6 / rh);
    this.portrait = aspect < 1;
    this.historyValid = false;
    if (!this.running) this.draw();
  }

  setProgress(p) {
    this.progress = clamp01(p);
    if (!this.running) this.draw();
  }

  scissorPx(rect) {
    const d = this.dpr;
    this.renderer.setScissor(rect.x, rect.y, rect.w, rect.h); // three multiplies by pixel ratio
    return d;
  }

  draw() {
    const p = this.progress;
    const r = this.renderer;
    const { alt, pitch, forward, dusk } = cameraAt(p);
    const a = aircraftAt(p, this.portrait);
    const cam = this.camera;
    cam.position.set(0, alt, forward);
    // A gentle drift, plus a little buffeting as the aircraft sweeps close by.
    let shake = 0;
    if (a) shake = Math.exp(-a.pos.length() / 70) * 0.35;
    cam.rotation.set(
      pitch * DEG + Math.sin(this.time * 23.0) * shake * DEG,
      Math.sin(this.time * 0.05) * 0.6 * DEG + Math.sin(this.time * 17.0 + 1.3) * shake * DEG,
      Math.sin(this.time * 0.07) * 0.25 * DEG);
    cam.updateMatrixWorld();

    const u = this.skyUniforms;
    u.uCamPos.value.copy(cam.position);
    u.uInvProj.value.copy(cam.projectionMatrixInverse);
    u.uCamWorld.value.copy(cam.matrixWorld);
    u.uTime.value = this.time;
    u.uUnder.value = smooth(span(1500 - alt, -60, 500));
    u.uDusk.value = dusk;
    u.uFrame.value = this.frameNo++ % 64;

    // ---- clouds: march, then fold into the history to remove sampling noise ----
    const key = p.toFixed(4) + '|' + this.cssW + 'x' + this.cssH;
    const moved = key !== this.lastKey;
    this.lastKey = key;
    u.uFg.value = 0;
    u.uMaxDist.value = 1e9;
    r.setScissorTest(false);
    r.setRenderTarget(this.rtCur);
    r.render(this.skyScene, this.ortho);
    const prev = this.rtHist[this.histIdx], next = this.rtHist[1 - this.histIdx];
    this.resolveMat.uniforms.tCur.value = this.rtCur.texture;
    this.resolveMat.uniforms.tPrev.value = prev.texture;
    this.resolveMat.uniforms.uAlpha.value = !this.historyValid ? 1 : moved ? 0.5 : 0.14;
    r.setRenderTarget(next);
    r.render(this.resolveScene, this.ortho);
    this.histIdx = 1 - this.histIdx;
    this.historyValid = true;

    // ---- aircraft placement ----
    if (a) {
      this.aircraft.visible = true;
      this.aircraft.position.copy(cam.position).add(a.pos);
      this.aircraft.rotation.set(a.roll + Math.sin(this.time * 0.9) * 0.012, a.yaw, a.pitch);
      this.aircraft.updateMatrixWorld();
    } else {
      this.aircraft.visible = false;
    }
    const planeDist = a ? a.pos.length() : 1e9;

    // The frame ("window") sits at this depth: parts of the aircraft nearer than
    // it are drawn over the surround — the anamorphic break-out.
    const f = frameAt(p);
    const windowDist = 150;
    const rect = frameRect(f, this.cssW, this.cssH);

    const useFg = a && this.q.fg && planeDist > windowDist * 0.9;
    if (useFg) {
      u.uFg.value = 1;
      u.uMaxDist.value = Math.max(1, planeDist - 8);
      r.setRenderTarget(this.rtFg);
      r.render(this.skyScene, this.ortho);
    }

    // ---- compose to screen ----
    r.setRenderTarget(null);
    r.setScissorTest(false);
    r.clear();
    const framed = f > 0.001;
    this.displayMat.uniforms.tMap.value = this.rtHist[this.histIdx].texture;
    this.displayMat.uniforms.uTime.value = this.time;
    if (framed) { r.setScissorTest(true); this.scissorPx(rect); }
    r.render(this.displayScene, this.ortho);
    if (framed) {
      // Hairline frame, painted with scissored clears (cheap, crisp at any DPR).
      const col = this.lineColor || (this.lineColor = new THREE.Color());
      col.copy(SURROUND).lerp(new THREE.Color(0.55, 0.6, 0.68), f);
      r.setClearColor(col, 1);
      const L = (x, y, w, h) => { r.setScissor(x, y, w, h); r.clear(true, false, false); };
      L(rect.x - 1, rect.y - 1, rect.w + 2, 1);
      L(rect.x - 1, rect.y + rect.h, rect.w + 2, 1);
      L(rect.x - 1, rect.y, 1, rect.h);
      L(rect.x + rect.w, rect.y, 1, rect.h);
      r.setClearColor(SURROUND, 1);
      this.scissorPx(rect);
    }

    if (a) {
      r.clearDepth();
      if (framed) {
        const fwd = new THREE.Vector3();
        cam.getWorldDirection(fwd);
        const Q = cam.position.clone().addScaledVector(fwd, windowDist);
        // Far part: only inside the window.
        this.clipFar.setFromNormalAndCoplanarPoint(fwd, Q);
        r.clippingPlanes = [this.clipFar];
        r.setScissorTest(true); this.scissorPx(rect);
        r.render(this.scene, cam);
        // Near part: everywhere, over the surround.
        this.clipNear.setFromNormalAndCoplanarPoint(fwd.clone().negate(), Q);
        r.clippingPlanes = [this.clipNear];
        r.setScissorTest(false);
        r.render(this.scene, cam);
        r.clippingPlanes = [];
      } else {
        r.render(this.scene, cam);
      }
      if (useFg) {
        if (framed) { r.setScissorTest(true); this.scissorPx(rect); }
        r.render(this.fgScene, this.ortho);
      }
    }
    r.setScissorTest(false);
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

  // Deterministic still frame (used to render the lightweight posters):
  // several passes so the accumulated clouds converge.
  renderStill(p, time = 40, passes = 24) {
    this.progress = clamp01(p);
    this.historyValid = false;
    for (let i = 0; i < passes; i++) { this.time = time; this.draw(); }
  }

  destroy() {
    this.stop();
    this.scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
    });
    this.scene.environment && this.scene.environment.dispose();
    [this.skyMat, this.resolveMat, this.displayMat, this.fgMat].forEach(m => m.dispose());
    [this.rtCur, this.rtFg, ...this.rtHist].forEach(t => t.dispose());
    this.tri.dispose();
    this.renderer.dispose();
  }
}
