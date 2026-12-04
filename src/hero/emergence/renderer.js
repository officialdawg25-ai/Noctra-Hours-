// THE EMERGENCE — Canvas 2D renderer.
// The strands traced from the supplied hand graphic draw themselves right → left.
// Each stroke is a mask that uncovers the original image along that strand, so what
// appears is the graphic itself. The full image then settles in, a light forms in the
// palm, flashes, and becomes a torch beam that reveals the brand name.

import { T, phaseAt, strandTiming, imageAt, flashAt, lightAt, torchAt, range, lerp, clamp, easeInOut } from './timeline.js';

export const PALM = [0.4167, 0.5496]; // palm centre in the graphic (fraction of width/height)
const MASK_LINE = 3; // strand width in mask pixels (mask = image natural size)

export function detectTier() {
  const nav = typeof navigator === 'undefined' ? {} : navigator;
  const cores = nav.hardwareConcurrency || 4;
  const mem = nav.deviceMemory || 4;
  if ((nav.connection && nav.connection.saveData) || cores <= 2 || mem <= 2) return 'low';
  return cores <= 4 || mem < 4 ? 'medium' : 'high';
}

function makeSprite(rgb = '255,255,255') {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, `rgba(${rgb},1)`);
  grad.addColorStop(0.2, `rgba(${rgb},.5)`);
  grad.addColorStop(0.55, `rgba(${rgb},.12)`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return c;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Prepares traced strands: oriented right → left, with timings and cumulative lengths (in image fractions). */
export function prepareStrands(STRANDS, Q, aspect) {
  const rand = mulberry32(11);
  return STRANDS.map((flat) => {
    let xs = [];
    let ys = [];
    for (let i = 0; i < flat.length; i += 2) {
      xs.push(flat[i] / Q);
      ys.push(flat[i + 1] / Q);
    }
    // draw each strand from its right-hand end towards the left
    if (xs[0] < xs[xs.length - 1]) {
      xs = xs.reverse();
      ys = ys.reverse();
    }
    const cum = [0];
    for (let i = 1; i < xs.length; i++) cum.push(cum[i - 1] + Math.hypot((xs[i] - xs[i - 1]) * aspect, ys[i] - ys[i - 1]));
    const xMax = Math.max(...xs);
    return { xs, ys, cum, len: cum[cum.length - 1], drawn: 0, ...strandTiming(xMax, rand(), rand()) };
  });
}

export class EmergenceRenderer {
  constructor(canvas, { image, strands, nodes, Q, aspect, reduced = false, onFrame, onPhase }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    if (!this.ctx) throw new Error('Canvas 2D unavailable');
    this.image = image;
    this.aspect = aspect;
    this.strands = prepareStrands(strands, Q, aspect);
    this.nodes = nodes.map(([x, y, r], i) => ({ x: x / Q, y: y / Q, r, delay: T.traceStart + (1 - x / Q) * T.traceSpan + 0.4, seed: (i * 0.618) % 1 }));
    this.reduced = reduced;
    this.onFrame = onFrame;
    this.onPhase = onPhase;
    this.t = 0;
    this.phase = '';
    this.visible = true;
    this.running = false;
    this.frame = 0;
    this.sprite = makeSprite();
    this.warm = makeSprite('255,240,214');
    // mask & reveal layers live in the image's natural pixel space
    this.mask = document.createElement('canvas');
    this.mask.width = image.naturalWidth;
    this.mask.height = image.naturalHeight;
    this.mctx = this.mask.getContext('2d');
    this.reveal = document.createElement('canvas');
    this.reveal.width = image.naturalWidth;
    this.reveal.height = image.naturalHeight;
    this.rctx = this.reveal.getContext('2d');
    this.maskComplete = false;
    this.target = null; // brand name rect (section coordinates), supplied by the component
    this.tick = this.tick.bind(this);
    this.onVisibility = () => (document.hidden ? this.stop() : this.start());
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  setTarget(rect) {
    this.target = rect;
    if (!this.running) this.render();
  }

  resize(w, h) {
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
    const tier = detectTier();
    this.dpr = Math.min(window.devicePixelRatio || 1, tier === 'high' ? 2 : tier === 'medium' ? 1.5 : 1);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.mobile = this.w < 700 || this.w < this.h * 0.8;
    // composition: hand on the right on desktop, across the top on mobile
    if (this.mobile) {
      const iw = this.w * 1.12;
      this.rect = { x: -this.w * 0.08, y: this.h * 0.075, w: iw, h: iw / this.aspect };
    } else {
      const iw = Math.min(this.w * 0.6, this.h * 0.92 * this.aspect);
      const ih = iw / this.aspect;
      this.rect = { x: this.w - iw * 0.93, y: this.h * 0.5 - ih * 0.5, w: iw, h: ih };
    }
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
    // clamp dt so a stalled or background tab never skips the story
    this.t += Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.frame++;
    // once settled, idle at ~30fps (node shimmer and palm ember only)
    if (this.t < T.end + 0.4 || this.frame % 2 === 0) this.render();
    this.raf = requestAnimationFrame(this.tick);
  }

  // Extend each strand's stroke on the mask up to its current head (incremental).
  updateMask(t) {
    if (this.maskComplete) return true;
    const m = this.mctx;
    const W = this.mask.width;
    const H = this.mask.height;
    m.strokeStyle = '#fff';
    m.lineWidth = MASK_LINE;
    m.lineCap = 'round';
    m.lineJoin = 'round';
    let done = true;
    m.beginPath();
    for (const s of this.strands) {
      const p = this.reduced ? 1 : easeInOut(range(t, s.delay, s.delay + s.duration));
      if (p < 1) done = false;
      const head = p * s.len;
      if (head <= s.drawn) continue;
      const from = s.drawn;
      s.drawn = head;
      let i = 0;
      while (i < s.cum.length - 2 && s.cum[i + 1] < from) i++;
      const f0 = clamp((from - s.cum[i]) / Math.max(1e-9, s.cum[i + 1] - s.cum[i]));
      m.moveTo((s.xs[i] + (s.xs[i + 1] - s.xs[i]) * f0) * W, (s.ys[i] + (s.ys[i + 1] - s.ys[i]) * f0) * H);
      i++;
      while (i < s.cum.length && s.cum[i] <= head) {
        m.lineTo(s.xs[i] * W, s.ys[i] * H);
        i++;
      }
      if (i < s.cum.length) {
        const f = clamp((head - s.cum[i - 1]) / Math.max(1e-9, s.cum[i] - s.cum[i - 1]));
        m.lineTo((s.xs[i - 1] + (s.xs[i] - s.xs[i - 1]) * f) * W, (s.ys[i - 1] + (s.ys[i] - s.ys[i - 1]) * f) * H);
      }
    }
    m.stroke();
    if (done) this.maskComplete = true;
    return done;
  }

  headPoint(s, t) {
    const p = easeInOut(range(t, s.delay, s.delay + s.duration));
    if (p <= 0 || p >= 1) return null;
    const head = p * s.len;
    let i = 0;
    while (i < s.cum.length - 2 && s.cum[i + 1] < head) i++;
    const f = clamp((head - s.cum[i]) / Math.max(1e-9, s.cum[i + 1] - s.cum[i]));
    return [s.xs[i] + (s.xs[i + 1] - s.xs[i]) * f, s.ys[i] + (s.ys[i + 1] - s.ys[i]) * f];
  }

  glow(sprite, x, y, size, alpha) {
    if (alpha <= 0.004) return;
    this.ctx.globalAlpha = Math.min(1, alpha);
    this.ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
  }

  render() {
    const ctx = this.ctx;
    const { w, h, dpr, rect: R } = this;
    if (!R) return;
    const t = this.reduced ? T.end + 2 : this.t;
    const phase = this.reduced ? 'settled' : phaseAt(t);
    if (phase !== this.phase) {
      this.phase = phase;
      if (this.onPhase) this.onPhase(phase);
    }
    const toX = (fx) => R.x + fx * R.w;
    const toY = (fy) => R.y + fy * R.h;
    const img = this.reduced ? 1 : imageAt(t);
    const flash = this.reduced ? 0 : flashAt(t);
    const light = lightAt(t);
    const torch = this.reduced ? { beam: 0, sweep: 1, reveal: 1, active: true } : torchAt(t);
    const px = toX(PALM[0]);
    const py = toY(PALM[1]);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, w, h);

    // 1 — the traced strands, uncovering the original graphic along their paths
    if (img < 1) {
      this.updateMask(t);
      const r = this.rctx;
      r.globalCompositeOperation = 'source-over';
      r.clearRect(0, 0, this.reveal.width, this.reveal.height);
      r.drawImage(this.mask, 0, 0);
      r.globalCompositeOperation = 'source-in';
      r.drawImage(this.image, 0, 0);
      ctx.drawImage(this.reveal, R.x, R.y, R.w, R.h);
      // freshly drawn filaments read slightly brighter than the settled graphic
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.3 * (1 - img);
      ctx.drawImage(this.reveal, R.x, R.y, R.w, R.h);
      // leading sparks at each strand's tracing head
      const sz = Math.max(6, R.w * 0.012);
      for (const s of this.strands) {
        const hp = this.headPoint(s, t);
        if (hp) this.glow(this.sprite, toX(hp[0]), toY(hp[1]), sz, 0.3);
      }
    }
    // 2 — the complete graphic settles in
    if (img > 0) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = img;
      ctx.drawImage(this.image, R.x, R.y, R.w, R.h);
    }

    ctx.globalCompositeOperation = 'lighter';
    // 3 — the graphic's own light nodes: ignite as the tracing passes, then gently shimmer
    const ns = Math.max(5, R.w * 0.011);
    for (const n of this.nodes) {
      const on = this.reduced ? 1 : range(t, n.delay, n.delay + 0.35);
      if (on <= 0) continue;
      const pop = on < 1 ? 1 + Math.sin(on * Math.PI) * 1.4 : 1;
      const shimmer = 0.32 + 0.18 * Math.sin(t * (1.1 + n.seed) + n.seed * 30);
      this.glow(this.warm, toX(n.x), toY(n.y), ns * pop, on * (this.reduced ? 0.3 : shimmer) * (1 + light * 0.4));
    }

    // 4 — light forming in the palm, the flash, and the torch beam
    if (light > 0) {
      const u = R.w;
      this.glow(this.sprite, px, py, u * (0.08 + 0.32 * light), 0.55 * light);
      this.glow(this.warm, px, py, u * (0.03 + 0.05 * light), 0.95 * light);
      ctx.globalAlpha = Math.min(1, light * 1.3);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(px, py, 1 + light * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (flash > 0.002) {
      this.glow(this.sprite, px, py, R.w * (0.25 + 1.1 * flash), 0.65 * flash);
      ctx.globalAlpha = 0.45 * flash;
      const sw = Math.min(w, R.w * (0.6 + 1.6 * flash));
      ctx.drawImage(this.sprite, px - sw / 2, py - 2.5, sw, 5);
    }
    let spot = null;
    if (this.target && torch.active) {
      const T0 = this.target;
      const sx = lerp(T0.x - T0.w * 0.08, T0.x + T0.w * 1.04, torch.sweep);
      const sy = T0.y + T0.h * 0.45;
      const sr = Math.max(T0.h * 1.25, T0.w * 0.17);
      spot = { x: sx - T0.x, y: sy - T0.y, r: lerp(sr, Math.hypot(T0.w, T0.h) * 1.3, torch.reveal) };
      if (torch.beam > 0.01) {
        // soft cone from the palm to the pool of light on the name
        const dx = sx - px;
        const dy = sy - py;
        const d = Math.hypot(dx, dy) || 1;
        const nx = -dy / d;
        const ny = dx / d;
        // layered wedges give the cone soft, volumetric edges
        const g = ctx.createLinearGradient(px, py, sx, sy);
        g.addColorStop(0, 'rgba(240,238,252,.2)');
        g.addColorStop(0.35, 'rgba(228,226,244,.07)');
        g.addColorStop(1, 'rgba(222,222,240,.035)');
        ctx.fillStyle = g;
        for (const [k, a] of [[0.35, 0.55], [0.6, 0.4], [0.85, 0.3], [1.15, 0.2]]) {
          const spread = sr * k;
          ctx.globalAlpha = torch.beam * a;
          ctx.beginPath();
          ctx.moveTo(px + nx * 1.5, py + ny * 1.5);
          ctx.lineTo(sx + nx * spread, sy + ny * spread);
          ctx.lineTo(sx - nx * spread, sy - ny * spread);
          ctx.lineTo(px - nx * 1.5, py - ny * 1.5);
          ctx.closePath();
          ctx.fill();
        }
        // pool of light behind the letters
        this.glow(this.sprite, sx, sy, sr * 2.6, 0.22 * torch.beam);
      }
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (this.onFrame) this.onFrame({ t, spot, torch });
  }
}
