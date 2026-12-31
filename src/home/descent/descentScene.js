import * as THREE from 'three';
import { SKY_VERT, COPY_VERT, ATMOS_LUT_FRAG, skyFrag, RESOLVE_FRAG, COMPOSE_FRAG, FINAL_FRAG, ENV_FRAG } from './skyShader.js';
import { lightingFor, SUN_I } from './atmosphere.js';
import { buildAircraft } from './aircraft.js';
import { loadCloudTextures } from './cloudTextures.js';

// THE DESCENT — scene controller. Everything visible is a pure function of
// (progress, time), so scrolling backwards, resizing or landing mid-page always
// produces the correct frame.
//
// Timeline (progress 0..1 of the hero's scroll track):
//   0.00–0.11  arrival above the deck, headline on screen
//   0.14–0.43  the pass: an aircraft approaches from the far left, grows
//              toward the viewer and sweeps past; the camera pans with it
//   0.48–0.88  descent through the clouds as the evening deepens
//   0.88–1.00  below the deck, over the open sea at dusk (hands over to the
//              ocean chapter)

const QUALITY = {
  high: { scale: 0.5, steps: 76, lightSteps: 4, fg: true, dpr: 1.5, fps: 60, shadow: 2048, samples: 4 },
  medium: { scale: 0.42, steps: 54, lightSteps: 3, fg: true, dpr: 1.25, fps: 60, shadow: 1024, samples: 2 },
  low: { scale: 0.36, steps: 38, lightSteps: 2, fg: false, dpr: 1, fps: 30, shadow: 0, samples: 0 },
};

const clamp01 = x => Math.max(0, Math.min(1, x));
const span = (p, a, b) => clamp01((p - a) / (b - a));
const smooth = t => t * t * (3 - 2 * t);
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;
const DEG = Math.PI / 180;

// The sun sinks from late afternoon to just above the horizon as the camera descends.
const SUN_AZ = Math.atan2(0.5, 0.86);
export function sunAt(dusk) {
  const el = lerp(9, 1.6, dusk) * DEG;
  return new THREE.Vector3(Math.sin(SUN_AZ) * Math.cos(el), Math.sin(el), -Math.cos(SUN_AZ) * Math.cos(el));
}
export const SUN_DIR = sunAt(0);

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

// The aircraft, relative to the camera: from far left, toward and past the viewer.
const PATH_S = new THREE.Vector3(-1100, -200, -3400);
const PATH_E = new THREE.Vector3(22, -30, -40);
const PATH_SP = new THREE.Vector3(-700, -210, -3400);
const PATH_EP = new THREE.Vector3(14, -30, -40);
function pathPos(q, portrait) {
  // Distance shrinks geometrically, so the aircraft grows on screen at a steady
  // rate instead of popping into view at the end.
  const e = (1 - Math.pow(0.012, q)) / (1 - 0.012);
  return new THREE.Vector3().lerpVectors(portrait ? PATH_SP : PATH_S, portrait ? PATH_EP : PATH_E, e);
}
export function aircraftAt(p, portrait = false) {
  const q = span(p, 0.14, 0.43);
  if (q <= 0 || q >= 1) return null;
  const v = new THREE.Vector3().subVectors(portrait ? PATH_EP : PATH_E, portrait ? PATH_SP : PATH_S);
  return {
    pos: pathPos(q, portrait),
    yaw: Math.atan2(-v.z, v.x),
    pitch: Math.atan2(v.y, Math.hypot(v.x, v.z)),
    roll: -0.1 + 0.16 * smooth(q),
    q,
  };
}

// Camera operator: pans to follow the aircraft with a little lag (inertia),
// banks slightly into the pan, then settles back for the descent.
export function trackAt(p, portrait = false) {
  const q = span(p, 0.14, 0.43);
  const lagged = pathPos(Math.max(0, q - 0.07), portrait);
  const yawT = Math.atan2(-lagged.x, -lagged.z);
  const pitchT = Math.atan2(lagged.y, Math.hypot(lagged.x, lagged.z));
  const w = smooth(span(p, 0.15, 0.3)) * (1 - smooth(span(p, 0.42, 0.52)));
  const yaw = Math.max(-0.5, Math.min(0.5, yawT)) * 0.62 * w;
  const pitch = Math.max(-0.3, Math.min(0.3, pitchT + 6 * DEG)) * 0.5 * w;
  return { yaw, pitch, roll: -yaw * 0.12 };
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

export async function createDescentScene(canvas, opts = {}) {
  const tex = await loadCloudTextures();
  return new DescentScene(canvas, { ...opts, tex });
}

const v3 = a => new THREE.Vector3(a[0], a[1], a[2]);

export class DescentScene {
  constructor(canvas, { quality = 'high', tex } = {}) {
    this.canvas = canvas;
    this.q = QUALITY[quality] || QUALITY.high;
    this.qualityName = quality;
    this.progress = 0;
    this.pDisp = 0;
    this.running = false;
    this.time = 0;
    this.lastNow = 0;
    this.frameTimes = [];
    this.onSlow = null;
    this.frameNo = 0;
    this.historyValid = false;
    this.lastKey = '';
    this.lightKey = -1;

    const r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NoToneMapping; // tone mapping happens once, in the final pass
    r.autoClear = false;
    r.setClearColor(0x000000, 0);
    if (this.q.shadow) { r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; }
    this.renderer = r;

    this.camera = new THREE.PerspectiveCamera(46, 1, 0.5, 60000);
    this.camera.rotation.order = 'YXZ';
    this.ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const tri = fullscreenTriangle();
    this.tri = tri;
    const quad = (mat) => { const m = new THREE.Mesh(tri, mat); m.frustumCulled = false; const sc = new THREE.Scene(); sc.add(m); return sc; };
    const post = (fragmentShader, uniforms, extra = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: COPY_VERT, fragmentShader, depthTest: false, depthWrite: false, ...extra });

    // sky-view LUT
    this.rtLut = new THREE.WebGLRenderTarget(192, 108, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping });
    this.lutMat = post(ATMOS_LUT_FRAG, { uSunDir: { value: new THREE.Vector3() }, uSunI: { value: SUN_I } });
    this.lutScene = quad(this.lutMat);

    this.skyUniforms = {
      uCamPos: { value: new THREE.Vector3() },
      uInvProj: { value: new THREE.Matrix4() },
      uCamWorld: { value: new THREE.Matrix4() },
      uSunDir: { value: new THREE.Vector3().copy(SUN_DIR) },
      uSunCol: { value: new THREE.Vector3(1, 1, 1) },
      uAmbHigh: { value: new THREE.Vector3(0.3, 0.4, 0.5) },
      uAmbLow: { value: new THREE.Vector3(0.1, 0.15, 0.2) },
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
      uSkyLut: { value: this.rtLut.texture },
    };
    this.skyMat = new THREE.ShaderMaterial({ uniforms: this.skyUniforms, vertexShader: SKY_VERT, fragmentShader: skyFrag(this.q), depthTest: false, depthWrite: false });
    this.skyScene = quad(this.skyMat);

    const lo = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    this.rtCur = new THREE.WebGLRenderTarget(4, 4, lo);
    this.rtHist = [new THREE.WebGLRenderTarget(4, 4, lo), new THREE.WebGLRenderTarget(4, 4, lo)];
    this.histIdx = 0;
    this.rtFg = new THREE.WebGLRenderTarget(4, 4, lo);
    this.rtScene = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, samples: this.q.samples });

    this.resolveMat = post(RESOLVE_FRAG, { tCur: { value: null }, tPrev: { value: null }, uAlpha: { value: 1 } });
    this.resolveScene = quad(this.resolveMat);
    this.composeMat = post(COMPOSE_FRAG, { tMap: { value: null }, uSize: { value: new THREE.Vector2(4, 4) } });
    this.composeScene = quad(this.composeMat);
    this.fgMat = post('uniform sampler2D tMap; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tMap, vUv); }', { tMap: { value: this.rtFg.texture } }, {
      transparent: true, blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    });
    this.fgScene = quad(this.fgMat);
    this.finalU = {
      tScene: { value: this.rtScene.texture }, tCloud: { value: null },
      uTexel: { value: new THREE.Vector2() }, uCloudTexel: { value: new THREE.Vector2() },
      uSunUv: { value: new THREE.Vector2() }, uRays: { value: 0 }, uSunCol: { value: this.skyUniforms.uSunCol.value },
      uDof: { value: 0 }, uMotion: { value: new THREE.Vector2() }, uCamMotion: { value: new THREE.Vector2() },
      uExposure: { value: 1 }, uTime: { value: 0 }, uAspect: { value: 1 },
    };
    this.finalMat = post(FINAL_FRAG, this.finalU);
    this.finalScene = quad(this.finalMat);

    // aircraft, lit by the same sun and sky
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xb8c0cc, 1.0e-4);
    this.sun = new THREE.DirectionalLight(0xffffff, 3.6);
    if (this.q.shadow) {
      this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(this.q.shadow, this.q.shadow);
      const sc = this.sun.shadow.camera;
      sc.left = -24; sc.right = 24; sc.top = 24; sc.bottom = -24; sc.near = 1; sc.far = 500;
      this.sun.shadow.bias = -0.0004;
      this.sun.shadow.normalBias = 0.03;
      this.sun.shadow.radius = 3;
    }
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);
    this.aircraft = buildAircraft(r);
    this.aircraft.rotation.order = 'YXZ';
    this.aircraft.visible = false;
    this.scene.add(this.aircraft);

    this.prevVP = new THREE.Matrix4();
    this.prevPlane = new THREE.Vector3();
    this.hadPrev = false;
    this.updateLighting(0);
    this.resize();
  }

  // Sun position, sky LUT, cloud and aircraft lighting for this point of the evening.
  updateLighting(dusk) {
    const key = Math.round(dusk * 64);
    if (key === this.lightKey) return;
    this.lightKey = key;
    const sun = sunAt(key / 64);
    const L = lightingFor([sun.x, sun.y, sun.z]);
    const u = this.skyUniforms;
    u.uSunDir.value.copy(sun);
    u.uSunCol.value.copy(v3(L.sunCol));
    u.uAmbHigh.value.copy(v3(L.ambHigh));
    u.uAmbLow.value.copy(v3(L.ambLow));
    this.lutMat.uniforms.uSunDir.value.copy(sun);
    const r = this.renderer;
    r.setRenderTarget(this.rtLut);
    r.render(this.lutScene, this.ortho);
    r.setRenderTarget(null);
    this.sun.color.setRGB(L.sunCol[0], L.sunCol[1], L.sunCol[2]);
    this.sunDir = sun;
    this.scene.fog.color.setRGB(L.fog[0], L.fog[1], L.fog[2]);
    // Reflections: rebuild the prefiltered environment only at the start of the
    // evening (the aircraft is only on screen then).
    if (!this.scene.environment || key === 0) {
      if (this.scene.environment) this.scene.environment.dispose();
      const es = new THREE.Scene();
      const em = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: { uSkyLut: { value: this.rtLut.texture }, uSunDir: { value: sun.clone() }, uSunCol: { value: v3(L.sunCol) }, uAmbHigh: { value: v3(L.ambHigh) } },
        vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: ENV_FRAG,
      });
      es.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), em));
      const pmrem = new THREE.PMREMGenerator(r);
      this.scene.environment = pmrem.fromScene(es, 0.0).texture;
      pmrem.dispose();
      em.dispose();
    }
    this.historyValid = false;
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
    const rw = Math.max(2, Math.round(w * this.q.scale)), rh = Math.max(2, Math.round(h * this.q.scale));
    [this.rtCur, this.rtHist[0], this.rtHist[1], this.rtFg].forEach(t => t.setSize(rw, rh));
    const fw = Math.round(w * dpr), fh = Math.round(h * dpr);
    this.rtScene.setSize(fw, fh);
    this.skyUniforms.uRes.value.set(rw, rh);
    this.composeMat.uniforms.uSize.value.set(rw, rh);
    this.finalU.uTexel.value.set(1 / fw, 1 / fh);
    this.finalU.uCloudTexel.value.set(1 / rw, 1 / rh);
    this.finalU.uAspect.value = aspect;
    this.portrait = aspect < 1;
    this.historyValid = false;
    this.hadPrev = false;
    if (!this.running) this.draw();
  }

  setProgress(p) {
    this.progress = clamp01(p);
    if (!this.running) { this.pDisp = this.progress; this.draw(); }
  }

  draw() {
    const p = this.pDisp;
    const r = this.renderer;
    const { alt, pitch, forward, dusk } = cameraAt(p);
    this.updateLighting(dusk);
    const a = aircraftAt(p, this.portrait);
    const tr = trackAt(p, this.portrait);
    const cam = this.camera;
    cam.position.set(0, alt, forward);
    // Buffeting as the aircraft sweeps close by, and a slow handheld drift.
    let shake = 0;
    if (a) shake = Math.exp(-a.pos.length() / 70) * 0.35;
    cam.rotation.set(
      pitch * DEG + tr.pitch + Math.sin(this.time * 23.0) * shake * DEG + Math.sin(this.time * 0.31) * 0.12 * DEG,
      tr.yaw + Math.sin(this.time * 0.05) * 0.6 * DEG + Math.sin(this.time * 17.0 + 1.3) * shake * DEG,
      tr.roll + Math.sin(this.time * 0.07) * 0.25 * DEG);
    cam.updateMatrixWorld();

    const u = this.skyUniforms;
    u.uCamPos.value.copy(cam.position);
    u.uInvProj.value.copy(cam.projectionMatrixInverse);
    u.uCamWorld.value.copy(cam.matrixWorld);
    u.uTime.value = this.time;
    const under = smooth(span(1500 - alt, -60, 500));
    u.uUnder.value = under;
    u.uDusk.value = dusk;
    u.uFrame.value = this.frameNo++ % 64;

    // ---- clouds: march at low resolution, fold into the history ----
    const key = p.toFixed(4) + '|' + this.cssW + 'x' + this.cssH;
    const moved = key !== this.lastKey;
    this.lastKey = key;
    u.uFg.value = 0;
    u.uMaxDist.value = 1e9;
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
    const hist = this.rtHist[this.histIdx];

    // ---- aircraft ----
    if (a) {
      const pl = this.aircraft;
      pl.visible = true;
      pl.position.copy(cam.position).add(a.pos);
      pl.rotation.set(a.roll + Math.sin(this.time * 0.9) * 0.012, a.yaw, a.pitch);
      pl.updateMatrixWorld();
      this.sun.position.copy(pl.position).addScaledVector(this.sunDir, 200);
      this.sun.target.position.copy(pl.position);
      this.sun.target.updateMatrixWorld();
      const L = pl.userData.lights;
      if (L) {
        const c = (this.time * 0.85) % 1;
        const on = c < 0.03 || Math.abs(c - 0.1) < 0.02;
        L.strobes.forEach(m => { m.visible = on; });
        L.beacon.scale.setScalar(0.4 + 0.9 * Math.pow(Math.max(0, Math.sin(this.time * 4.7)), 8));
      }
    } else {
      this.aircraft.visible = false;
    }
    const planeDist = a ? a.pos.length() : 1e9;

    const useFg = a && this.q.fg;
    if (useFg) {
      u.uFg.value = 1;
      u.uMaxDist.value = Math.max(1, planeDist - 8);
      r.setRenderTarget(this.rtFg);
      r.render(this.skyScene, this.ortho);
    }

    // ---- HDR scene: clouds, aircraft, cloud in front of the aircraft ----
    r.setRenderTarget(this.rtScene);
    r.clear(true, true, false);
    this.composeMat.uniforms.tMap.value = hist.texture;
    r.render(this.composeScene, this.ortho);
    if (a) {
      r.render(this.scene, cam);
      if (useFg) r.render(this.fgScene, this.ortho);
    }

    // ---- motion: aircraft and camera, screen space, from the previous frame ----
    const vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    const F = this.finalU;
    F.uMotion.value.set(0, 0);
    F.uCamMotion.value.set(0, 0);
    if (this.hadPrev) {
      const toUv = (m, wp) => { const v = new THREE.Vector4(wp.x, wp.y, wp.z, 1).applyMatrix4(m); return v.w > 0 ? new THREE.Vector2(v.x / v.w, v.y / v.w).multiplyScalar(0.5) : null; };
      const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
      const far = cam.position.clone().addScaledVector(fwd, 20000);
      const c0 = toUv(this.prevVP, far);
      if (c0) F.uCamMotion.value.set(-c0.x, -c0.y).multiplyScalar(0.5).clampLength(0, 0.03);
      if (a) {
        const u1 = toUv(vp, this.aircraft.position), u0 = toUv(this.prevVP, this.prevPlane);
        if (u1 && u0) F.uMotion.value.subVectors(u1, u0).multiplyScalar(0.5).clampLength(0, 0.07);
      }
    }
    this.prevVP.copy(vp);
    if (a) this.prevPlane.copy(this.aircraft.position);
    this.hadPrev = true;

    // ---- final: post, tone mapping, to the screen ----
    const sw = cam.position.clone().addScaledVector(this.sunDir, 20000);
    const sv = new THREE.Vector4(sw.x, sw.y, sw.z, 1).applyMatrix4(vp);
    if (sv.w > 0) {
      const sx = sv.x / sv.w * 0.5 + 0.5, sy = sv.y / sv.w * 0.5 + 0.5;
      F.uSunUv.value.set(sx, sy);
      const inside = (1 - smooth(span(Math.max(Math.abs(sx - 0.5), Math.abs(sy - 0.5)), 0.55, 0.95)));
      F.uRays.value = inside * lerp(1, 0.6, under);
    } else F.uRays.value = 0;
    F.tCloud.value = hist.texture;
    F.uDof.value = a ? smooth(1 - clamp01((planeDist - 60) / 650)) * 0.85 : 0;
    F.uExposure.value = lerp(0.66, 1.25, under) * lerp(1, 1.2, dusk);
    F.uTime.value = this.time;
    r.setRenderTarget(null);
    r.render(this.finalScene, this.ortho);
  }

  frame = now => {
    if (!this.running) return;
    const dt = this.lastNow ? Math.min(0.1, (now - this.lastNow) / 1000) : 0.016;
    const minStep = 1 / this.q.fps - 0.002;
    if (this.lastNow && dt < minStep) { this.raf = requestAnimationFrame(this.frame); return; }
    this.lastNow = now;
    this.time += dt;
    // camera inertia: the shot eases toward the scroll position
    const d = this.progress - this.pDisp;
    this.pDisp = Math.abs(d) < 1e-5 ? this.progress : this.pDisp + d * (1 - Math.exp(-dt * 7));
    this.draw();
    this.sampleSpeed(now);
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.frame);
  };

  sampleSpeed(now) {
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

  // Deterministic still frame (used to render the posters): several passes so
  // the accumulated clouds converge; no motion blur.
  renderStill(p, time = 40, passes = 24) {
    this.progress = this.pDisp = clamp01(p);
    this.historyValid = false;
    for (let i = 0; i < passes; i++) { this.time = time; this.hadPrev = false; this.draw(); }
  }

  destroy() {
    this.stop();
    this.scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) { ['map', 'bumpMap', 'aoMap'].forEach(k => o.material[k] && o.material[k].dispose()); o.material.dispose(); }
    });
    if (this.scene.environment) this.scene.environment.dispose();
    [this.skyMat, this.resolveMat, this.composeMat, this.fgMat, this.finalMat, this.lutMat].forEach(m => m.dispose());
    [this.rtCur, this.rtFg, this.rtScene, this.rtLut, ...this.rtHist].forEach(t => t.dispose());
    this.tri.dispose();
    this.renderer.dispose();
  }
}
