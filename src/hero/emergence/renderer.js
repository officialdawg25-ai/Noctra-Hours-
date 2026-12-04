// THE EMERGENCE — Canvas 2D renderer.
// One requestAnimationFrame loop, driven by the pure timeline. No dependencies.

import { createHandFibers, fingerFrames, fiberNodes, project, mulberry32, PALM_LIGHT, MAX_NODES } from './handModel.js';
import { T, PHASES, phaseAt, poseAt, flashAt, lightAt, revealAt, range, lerp, clamp, easeInOut, easeOut, easeIn } from './timeline.js';

const TAIL = 22; // samples in each strand's incoming tail
const SEG = 6; // spline samples between hand nodes
const MAX_PTS = TAIL + (MAX_NODES - 1) * SEG + 1;
const FREE_PTS = 30;
const STRAND = '226,229,236';

export const TIERS = {
  high: { fibers: 230, free: 46, links: 260, particles: 200, dpr: 2 },
  medium: { fibers: 150, free: 30, links: 160, particles: 130, dpr: 1.5 },
  low: { fibers: 84, free: 18, links: 70, particles: 70, dpr: 1 }
};
const TIER_ORDER = ['high', 'medium', 'low'];

export function detectTier(width) {
  const nav = typeof navigator === 'undefined' ? {} : navigator;
  const cores = nav.hardwareConcurrency || 4;
  const mem = nav.deviceMemory || 4;
  const saveData = nav.connection && nav.connection.saveData;
  if (saveData || cores <= 2 || mem <= 2) return 'low';
  if (width < 760 || cores <= 4 || mem < 4) return 'medium';
  return 'high';
}

function makeSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.18, 'rgba(240,243,248,.55)');
  grad.addColorStop(0.5, 'rgba(220,226,236,.14)');
  grad.addColorStop(1, 'rgba(220,226,236,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return c;
}

export class EmergenceRenderer {
  constructor(canvas, { reduced = false, onFrame, onPhase, startAt = 0 } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true });
    if (!this.ctx) throw new Error('Canvas 2D unavailable');
    this.reduced = reduced;
    this.onFrame = onFrame;
    this.onPhase = onPhase;
    this.t = startAt;
    this.visible = true;
    this.running = false;
    this.raf = 0;
    this.last = 0;
    this.phase = '';
    this.frameCount = 0;
    this.costSamples = [];
    this.sprite = makeSprite();
    this.w = 1;
    this.h = 1;
    this.tierName = 'high';
    this.idlePulses = [];
    this.nextIdlePulse = 0;
    this.tick = this.tick.bind(this);
    this.onVisibility = () => {
      if (document.hidden) this.stop();
      else this.start();
    };
    document.addEventListener('visibilitychange', this.onVisibility);
    this.build();
  }

  build() {
    const max = TIERS.high;
    const rand = mulberry32(19);
    this.fibers = createHandFibers(max.fibers, 7);
    const scratch = Array.from({ length: MAX_NODES }, () => [0, 0, 0]);
    const neutral = fingerFrames({ curls: [0, 0, 0, 0, 0], spread: 1 });
    for (const f of this.fibers) {
      f.nodeCount = fiberNodes(f, neutral, scratch);
      f.pts = new Float32Array(MAX_PTS * 2);
      f.cum = new Float32Array(MAX_PTS);
      f.len = 0;
      f.count = 0;
      f.nodes2d = Array.from({ length: MAX_NODES }, () => new Float64Array(3));
      f.local = Array.from({ length: MAX_NODES }, () => [0, 0, 0]);
    }
    // Interconnecting filaments between neighbouring strands on the same finger/palm.
    const byFinger = [[], [], [], [], []];
    this.fibers.forEach((f, i) => { if (f.kind !== 'palm') byFinger[f.f].push(i); });
    this.links = [];
    for (let i = 0; i < max.links; i++) {
      const group = byFinger[Math.floor(rand() * 5)];
      if (group.length < 2) continue;
      const a = group[Math.floor(rand() * group.length)];
      let b = group[Math.floor(rand() * group.length)];
      if (a === b) b = group[(group.indexOf(a) + 1) % group.length];
      const fa = this.fibers[a];
      const fb = this.fibers[b];
      const u = 0.25 + rand() * 0.7;
      const ka = Math.min(fa.nodeCount - 1, 1 + Math.round(u * (fa.nodeCount - 2)));
      const kb = Math.min(fb.nodeCount - 1, Math.max(1, ka + Math.round((rand() - 0.5) * 2)));
      this.links.push({ a, b, ka, kb, alpha: 0.1 + rand() * 0.12 });
    }
    this.free = Array.from({ length: max.free }, () => ({
      y: rand(),
      stop: 0.06 + Math.pow(rand(), 1.4) * 0.66,
      bias: 0.15 + rand() * 0.4,
      phase: rand() * Math.PI * 2,
      amp: 0.4 + rand(),
      delay: 0.35 + rand() * 2.1,
      duration: 1.8 + rand() * 2.4,
      alpha: 0.1 + rand() * 0.2,
      x0: 20 + rand() * 90,
      pts: new Float32Array(FREE_PTS * 2)
    }));
    this.particles = Array.from({ length: max.particles }, () => ({
      a: rand() * Math.PI * 2,
      r: 0.9 + rand() * 2.6,
      delay: rand() * 0.9,
      spin: (rand() - 0.5) * 1.4,
      size: 0.6 + rand() * 1.1,
      out: 0.4 + rand() * 1.4
    }));
  }

  get tier() {
    return TIERS[this.tierName];
  }

  setTier(name) {
    this.tierName = name;
    this.resize(this.w, this.h);
  }

  resize(w, h) {
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
    const dpr = Math.min(window.devicePixelRatio || 1, this.tier.dpr);
    this.dpr = dpr;
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.mobile = this.w < 700 || this.w < this.h * 0.8;
    // pixels per hand unit
    this.unit = this.mobile ? Math.min(this.w * 0.2, this.h * 0.16) : Math.min(this.h * 0.25, this.w * 0.15);
    if (!this.running) this.render();
  }

  setVisible(v) {
    this.visible = v;
    if (v) this.start();
    else this.stop();
  }

  start() {
    if (this.running || this.reduced || !this.visible || document.hidden) return;
    this.running = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  seek(t) {
    this.t = t;
    if (!this.running) this.render();
  }

  destroy() {
    this.stop();
    document.removeEventListener('visibilitychange', this.onVisibility);
  }

  tick(now) {
    if (!this.running) return;
    // Clamp dt so a stalled or backgrounded tab never skips the story.
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.t += dt;
    this.frameCount++;
    // After the composition settles, idle at ~30fps to save battery.
    const settled = this.t > T.end + 0.5;
    if (!settled || this.frameCount % 2 === 0) {
      const t0 = performance.now();
      this.render();
      this.adapt(performance.now() - t0);
    }
    this.raf = requestAnimationFrame(this.tick);
  }

  adapt(cost) {
    if (this.t < 1.2) return;
    this.costSamples.push(cost);
    if (this.costSamples.length < 45) return;
    const avg = this.costSamples.reduce((a, b) => a + b, 0) / this.costSamples.length;
    this.costSamples.length = 0;
    const idx = TIER_ORDER.indexOf(this.tierName);
    if (avg > 11 && idx < TIER_ORDER.length - 1) this.setTier(TIER_ORDER[idx + 1]);
  }

  // ---------------------------------------------------------------- geometry
  buildFiber(f, frames, pose, view, t) {
    const n = fiberNodes(f, frames, f.local);
    for (let i = 0; i < n; i++) project(f.local[i], pose, view, f.nodes2d[i]);
    const pts = f.pts;
    const F = f.nodes2d[0];
    const G = f.nodes2d[1];
    let dx = G[0] - F[0];
    let dy = G[1] - F[1];
    const dl = Math.hypot(dx, dy) || 1;
    dx /= dl; dy /= dl;
    const ex = this.w + 30 + f.seed * 80;
    const ey = lerp(this.h * (0.04 + f.entryY * 0.92), F[1], 0.22);
    const dist = Math.hypot(ex - F[0], ey - F[1]);
    const sway = Math.sin(t * 0.38 + f.seed * 12) * this.h * 0.018;
    const c1x = ex - (ex - F[0]) * 0.42;
    const c1y = ey + sway;
    const c2x = F[0] - dx * dist * 0.38;
    const c2y = F[1] - dy * dist * 0.38;
    let k = 0;
    for (let i = 0; i < TAIL; i++) {
      const u = i / TAIL;
      const v = 1 - u;
      pts[k++] = v * v * v * ex + 3 * v * v * u * c1x + 3 * v * u * u * c2x + u * u * u * F[0];
      pts[k++] = v * v * v * ey + 3 * v * v * u * c1y + 3 * v * u * u * c2y + u * u * u * F[1];
    }
    const N = f.nodes2d;
    for (let i = 0; i < n - 1; i++) {
      const p0 = N[i > 0 ? i - 1 : i];
      const p1 = N[i];
      const p2 = N[i + 1];
      const p3 = N[i + 2 < n ? i + 2 : i + 1];
      for (let s = 0; s < SEG; s++) {
        const u = s / SEG;
        const u2 = u * u;
        const u3 = u2 * u;
        pts[k++] = 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * u + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3);
        pts[k++] = 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3);
      }
    }
    pts[k++] = N[n - 1][0];
    pts[k++] = N[n - 1][1];
    const count = k / 2;
    const cum = f.cum;
    cum[0] = 0;
    for (let i = 1; i < count; i++) cum[i] = cum[i - 1] + Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
    f.count = count;
    f.len = cum[count - 1];
  }

  // Strokes the polyline between arc lengths [from, to] (clamped to [i0, i1] indices).
  strokeRange(pts, cum, count, from, to, i0 = 0, i1 = count - 1) {
    const ctx = this.ctx;
    if (to <= from) return;
    let i = i0;
    while (i < i1 && cum[i + 1] < from) i++;
    if (i >= i1) return;
    const segStart = (from - cum[i]) / Math.max(1e-6, cum[i + 1] - cum[i]);
    const s = clamp(segStart);
    ctx.moveTo(pts[i * 2] + (pts[i * 2 + 2] - pts[i * 2]) * s, pts[i * 2 + 1] + (pts[i * 2 + 3] - pts[i * 2 + 1]) * s);
    i++;
    while (i <= i1 && cum[i] <= to) {
      ctx.lineTo(pts[i * 2], pts[i * 2 + 1]);
      i++;
    }
    if (i <= i1) {
      const e = (to - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
      ctx.lineTo(pts[i * 2 - 2] + (pts[i * 2] - pts[i * 2 - 2]) * e, pts[i * 2 - 1] + (pts[i * 2 + 1] - pts[i * 2 - 1]) * e);
    }
  }

  pointAt(f, len, out) {
    const { pts, cum, count } = f;
    let i = 0;
    while (i < count - 2 && cum[i + 1] < len) i++;
    const e = clamp((len - cum[i]) / Math.max(1e-6, cum[i + 1] - cum[i]));
    out[0] = pts[i * 2] + (pts[i * 2 + 2] - pts[i * 2]) * e;
    out[1] = pts[i * 2 + 1] + (pts[i * 2 + 3] - pts[i * 2 + 1]) * e;
    return out;
  }

  glow(x, y, size, alpha) {
    if (alpha <= 0.004) return;
    this.ctx.globalAlpha = Math.min(1, alpha);
    this.ctx.drawImage(this.sprite, x - size / 2, y - size / 2, size, size);
  }

  // ------------------------------------------------------------------ render
  render() {
    const ctx = this.ctx;
    const { w, h, dpr } = this;
    const t = this.reduced ? T.end + 4 : this.t;
    const idle = Math.max(0, t - T.settle);
    const tier = this.tier;
    const pose = poseAt(t, { mobile: this.mobile }, this.reduced ? 0 : idle);
    const view = { ax: pose.ax * w, ay: pose.ay * h, unit: this.unit };
    const frames = fingerFrames(pose);
    const flash = this.reduced ? 0 : flashAt(t);
    const light = lightAt(t);
    const reveal = revealAt(t);
    const lp = project(PALM_LIGHT, pose, view, [0, 0, 0]);

    const phase = this.reduced ? 'settled' : phaseAt(t);
    if (phase !== this.phase) {
      this.phase = phase;
      if (this.onPhase) this.onPhase(phase, PHASES.indexOf(phase));
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = `rgb(${STRAND})`;
    ctx.fillStyle = 'rgb(246,248,251)';

    // Hand brightness: illuminated by the palm light and flash, dims to let the brand read,
    // then recedes into an atmospheric element.
    const revealDim = lerp(1, 0.62, range(t, T.flash + 0.15, T.flash + 0.9));
    const handA = pose.alpha * revealDim * (1 + light * 0.45 + flash * 0.9);
    const tailA = lerp(1, 0.5, pose.settle);

    // 1 — free strands: atmosphere travelling right → left
    const freeN = Math.min(tier.free, this.free.length);
    ctx.lineWidth = 0.55;
    for (let i = 0; i < freeN; i++) {
      const s = this.free[i];
      const p = easeOut(range(t, s.delay, s.delay + s.duration));
      if (p <= 0) continue;
      const ex = w + s.x0;
      const ey = h * (0.05 + s.y * 0.9);
      const sx = w * s.stop;
      const sy = lerp(ey, lp[1], s.bias);
      const sw = Math.sin(t * 0.32 + s.phase) * h * 0.03 * s.amp;
      const c1x = lerp(ex, sx, 0.35);
      const c1y = ey + sw;
      const c2x = lerp(ex, sx, 0.7);
      const c2y = sy - sw * 0.6;
      const pts = s.pts;
      const end = FREE_PTS - 1;
      for (let k = 0; k <= end; k++) {
        const u = (k / end) * p;
        const v = 1 - u;
        pts[k * 2] = v * v * v * ex + 3 * v * v * u * c1x + 3 * v * u * u * c2x + u * u * u * sx;
        pts[k * 2 + 1] = v * v * v * ey + 3 * v * v * u * c1y + 3 * v * u * u * c2y + u * u * u * sy;
      }
      const a = s.alpha * lerp(1, 0.38, pose.settle);
      // fade towards the leading tip
      const chunks = 4;
      for (let c = 0; c < chunks; c++) {
        const k0 = Math.floor((c / chunks) * end);
        const k1 = Math.floor(((c + 1) / chunks) * end);
        ctx.globalAlpha = a * (1 - c * 0.22);
        ctx.beginPath();
        ctx.moveTo(pts[k0 * 2], pts[k0 * 2 + 1]);
        for (let k = k0 + 1; k <= k1; k++) ctx.lineTo(pts[k * 2], pts[k * 2 + 1]);
        ctx.stroke();
      }
      if (p < 1) this.glow(pts[end * 2], pts[end * 2 + 1], 7, 0.35 * a * 3);
    }

    // 2 — hand fibers
    const nF = Math.min(tier.fibers, this.fibers.length);
    const heads = this.heads || (this.heads = new Float32Array(this.fibers.length));
    const tmp = [0, 0];
    for (let i = 0; i < nF; i++) {
      const f = this.fibers[i];
      const prog = this.reduced ? 1 : easeInOut(range(t, f.delay, f.delay + f.duration));
      heads[i] = 0;
      if (prog <= 0) continue;
      this.buildFiber(f, frames, pose, view, t);
      const head = prog * f.len;
      heads[i] = head;
      const a = f.alpha * f.depthLight;
      // tail
      ctx.lineWidth = 0.6;
      ctx.globalAlpha = Math.min(1, a * 0.8 * tailA * (1 + flash * 0.5));
      ctx.beginPath();
      this.strokeRange(f.pts, f.cum, f.count, 0, Math.min(head, f.cum[TAIL]), 0, TAIL);
      ctx.stroke();
      // hand
      if (head > f.cum[TAIL]) {
        ctx.lineWidth = f.kind === 'outline' ? 0.85 : 0.7;
        ctx.globalAlpha = Math.min(1, a * handA);
        ctx.beginPath();
        this.strokeRange(f.pts, f.cum, f.count, f.cum[TAIL], head, TAIL, f.count - 1);
        ctx.stroke();
      }
      if (prog < 1) {
        this.pointAt(f, head, tmp);
        this.glow(tmp[0], tmp[1], 9, 0.55);
      }
      // luminous nodes along the filament
      for (const nf of f.nodes) {
        if (prog < nf) continue;
        this.pointAt(f, nf * f.len, tmp);
        const na = Math.min(1, 0.4 * handA * (0.7 + 0.3 * Math.sin(t * 1.3 + f.seed * 40)));
        this.glow(tmp[0], tmp[1], 6, na);
        ctx.globalAlpha = na;
        ctx.fillRect(tmp[0] - 0.6, tmp[1] - 0.6, 1.2, 1.2);
      }
    }

    // 3 — interconnecting filaments
    ctx.lineWidth = 0.45;
    const nL = Math.min(tier.links, this.links.length);
    for (let i = 0; i < nL; i++) {
      const L = this.links[i];
      if (L.a >= nF || L.b >= nF) continue;
      const fa = this.fibers[L.a];
      const fb = this.fibers[L.b];
      const la = fa.cum[TAIL + L.ka * SEG];
      const lb = fb.cum[TAIL + L.kb * SEG];
      const ready = Math.min(heads[L.a] - la, heads[L.b] - lb);
      if (ready <= 0) continue;
      const pa = fa.nodes2d[L.ka];
      const pb = fb.nodes2d[L.kb];
      ctx.globalAlpha = Math.min(1, L.alpha * handA * clamp(ready / (this.unit * 0.4)));
      ctx.beginPath();
      ctx.moveTo(pa[0], pa[1]);
      ctx.quadraticCurveTo((pa[0] + pb[0]) / 2 + (pa[1] - pb[1]) * 0.2, (pa[1] + pb[1]) / 2 + (pb[0] - pa[0]) * 0.2, pb[0], pb[1]);
      ctx.stroke();
    }

    if (!this.reduced) {
      // 4 — energy travelling along the strands into the palm
      if (t > T.lightStart && t < T.flash + 0.4) {
        ctx.lineWidth = 1.05;
        for (let i = 0; i < nF; i++) {
          const f = this.fibers[i];
          const s = T.lightStart + 0.2 + f.pulseDelay;
          const p = easeIn(range(t, s, s + 0.95));
          if (p <= 0 || p >= 1) continue;
          const target = f.cum[TAIL + 2 * SEG] || f.len;
          const pos = p * target;
          ctx.globalAlpha = 0.55 * Math.sin(p * Math.PI);
          ctx.beginPath();
          this.strokeRange(f.pts, f.cum, f.count, pos - this.unit * 0.45, pos);
          ctx.stroke();
        }
      }
      // ambient pulses once settled
      if (t > T.settle) {
        if (t > this.nextIdlePulse && this.idlePulses.length < 4) {
          this.idlePulses.push({ i: Math.floor(Math.random() * nF), s: t, d: 2.2 + Math.random() * 1.6 });
          this.nextIdlePulse = t + 0.5 + Math.random() * 0.9;
        }
        ctx.lineWidth = 0.9;
        this.idlePulses = this.idlePulses.filter((P) => {
          const p = (t - P.s) / P.d;
          if (p >= 1) return false;
          const f = this.fibers[P.i];
          if (!f || !f.len) return false;
          const pos = easeInOut(p) * f.len;
          ctx.globalAlpha = 0.3 * Math.sin(p * Math.PI) * pose.alpha;
          ctx.beginPath();
          this.strokeRange(f.pts, f.cum, f.count, pos - this.unit * 0.35, pos);
          ctx.stroke();
          return true;
        });
      }

      // 5 — particles converging into the palm, then released by the flash
      if (t > T.lightStart - 0.2 && t < T.flash + 1.6) {
        const nP = Math.min(tier.particles, this.particles.length);
        for (let i = 0; i < nP; i++) {
          const q = this.particles[i];
          const c = easeIn(range(t, T.lightStart - 0.2 + q.delay, T.flash - 0.05));
          let r = q.r * (1 - c) + 0.03;
          let a = (0.15 + 0.7 * c) * clamp((t - T.lightStart + 0.2 - q.delay) * 2);
          if (t > T.flash) {
            const d = t - T.flash;
            r = 0.03 + d * q.out;
            a = 0.9 * Math.exp(-d * 2.6);
          }
          const ang = q.a + q.spin * c;
          const x = lp[0] + Math.cos(ang) * r * this.unit;
          const y = lp[1] + Math.sin(ang) * r * this.unit * 0.7;
          ctx.globalAlpha = Math.min(1, a);
          ctx.fillRect(x - q.size / 2, y - q.size / 2, q.size, q.size);
        }
      }
    }

    // 6 — the light in the palm, and the controlled flash
    if (light > 0) {
      const u = this.unit;
      this.glow(lp[0], lp[1], u * (0.5 + 1.6 * light), 0.5 * light);
      this.glow(lp[0], lp[1], u * (0.12 + 0.18 * light), 0.9 * light);
      ctx.globalAlpha = Math.min(1, light * 1.2);
      ctx.beginPath();
      ctx.arc(lp[0], lp[1], 0.8 + light * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    if (flash > 0.002) {
      const u = this.unit;
      this.glow(lp[0], lp[1], u * (1.2 + 4.2 * flash), 0.62 * flash);
      // anamorphic horizontal streak — restrained, monochrome
      ctx.globalAlpha = 0.5 * flash;
      const sw = Math.min(w * 0.9, u * (3 + 7 * flash));
      ctx.drawImage(this.sprite, lp[0] - sw / 2, lp[1] - 3, sw, 6);
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (this.onFrame) this.onFrame({ t, light: { x: lp[0], y: lp[1] }, reveal, pose, mobile: this.mobile });
  }
}
