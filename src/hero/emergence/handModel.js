// THE EMERGENCE — procedural filament hand.
// A lightweight 3D skeleton (local units, y down, z towards the viewer) whose
// pose is driven by the timeline. Strands ("fibers") are defined relative to the
// skeleton so they stay structurally attached while the hand opens.

const PALM_CENTER = [0, 0.05, 0];

const norm = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// Fingers: knuckle base, open direction (fingers via spread angle), phalanx lengths,
// widths at base/joints/tip, maximum curl per joint (radians) and fold axis.
export const FINGERS = [
  { id: 'thumb', base: [-0.37, 0.2, 0.04], dir: norm([-0.66, -0.75, 0.1]), fold: norm([0.8, 0.1, 0.6]), lens: [0.36, 0.27, 0.22], w: [0.27, 0.235, 0.2, 0.12], curl: [0.55, 0.8, 0.7], weight: 0.15 },
  { id: 'index', base: [-0.33, -0.44, 0], spread: -0.16, lens: [0.37, 0.24, 0.19], w: [0.215, 0.2, 0.18, 0.12], curl: [1.15, 1.55, 1.0], weight: 0.22 },
  { id: 'middle', base: [-0.1, -0.5, 0], spread: -0.03, lens: [0.42, 0.27, 0.2], w: [0.225, 0.21, 0.19, 0.125], curl: [1.2, 1.6, 1.0], weight: 0.24 },
  { id: 'ring', base: [0.11, -0.47, 0], spread: 0.1, lens: [0.39, 0.25, 0.19], w: [0.215, 0.2, 0.18, 0.12], curl: [1.2, 1.6, 1.0], weight: 0.21 },
  { id: 'pinky', base: [0.33, -0.39, 0], spread: 0.26, lens: [0.3, 0.19, 0.16], w: [0.185, 0.17, 0.15, 0.1], curl: [1.15, 1.5, 0.95], weight: 0.18 }
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Builds joint frames for every finger at the given pose. */
export function fingerFrames(pose) {
  return FINGERS.map((f, i) => {
    const c = pose.curls[i];
    let d0;
    let n0;
    if (f.id === 'thumb') {
      d0 = f.dir;
      n0 = f.fold;
    } else {
      const s = f.spread * (1 - 0.65 * c) * pose.spread;
      d0 = [Math.sin(s), -Math.cos(s), 0];
      n0 = [0, 0, 1];
    }
    const lat = norm(cross(d0, n0));
    const base = [f.base[0], f.base[1] + 0.03 * c, f.base[2] + 0.06 * c];
    const joints = [base];
    const depth = [];
    const dirs = [];
    let phi = 0;
    for (let k = 0; k < 3; k++) {
      phi += f.curl[k] * c;
      const cs = Math.cos(phi);
      const sn = Math.sin(phi);
      const dir = [d0[0] * cs + n0[0] * sn, d0[1] * cs + n0[1] * sn, d0[2] * cs + n0[2] * sn];
      dirs.push(dir);
      depth.push([n0[0] * cs - d0[0] * sn, n0[1] * cs - d0[1] * sn, n0[2] * cs - d0[2] * sn]);
      const p = joints[k];
      joints.push([p[0] + dir[0] * f.lens[k], p[1] + dir[1] * f.lens[k], p[2] + dir[2] * f.lens[k]]);
    }
    depth.push(depth[2]);
    return { joints, depth, dirs, lat, w: f.w };
  });
}

// Offset a (fractional) joint position by an angle around the finger's cross-section.
function surface(frame, kf, phi, widthScale = 1) {
  const k = Math.min(2, Math.floor(kf));
  const t = kf - k;
  const a = frame.joints[k];
  const b = frame.joints[k + 1];
  const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const d = kf >= 3 ? frame.depth[3] : frame.depth[k];
  const r = ((frame.w[k] + (frame.w[k + 1] - frame.w[k]) * t) / 2) * widthScale;
  const c = Math.cos(phi) * r;
  const s = Math.sin(phi) * r;
  return [p[0] + frame.lat[0] * c + d[0] * s, p[1] + frame.lat[1] * c + d[1] * s, p[2] + frame.lat[2] * c + d[2] * s];
}

/**
 * Fiber kinds:
 *  - lane:    forearm → wrist → palm → along a finger surface to its tip
 *  - outline: forearm → wrist → palm edge → up one side of a finger → around the tip → down
 *  - palm:    forearm → wrist → ends inside the palm / knuckle line (structural)
 * Returns the number of local nodes written into `out` (array of [x,y,z]).
 */
export function fiberNodes(fiber, frames, out) {
  const fr = frames[fiber.f];
  const isThumb = fiber.f === 0;
  let n = 0;
  const startPhi = fiber.kind === 'outline' ? (fiber.side > 0 ? 0 : Math.PI) : fiber.phi;
  const b = surface(fr, 0, startPhi, fiber.kind === 'outline' ? 1.04 : 0.92);
  const sz = Math.sin(startPhi);
  const armA = fiber.arm;
  out[n++] = [Math.cos(armA) * 0.3 + b[0] * 0.1, 1.5, Math.sin(armA) * 0.2 + fiber.jz];
  out[n++] = [Math.cos(armA) * 0.2 + b[0] * 0.45 + (isThumb ? -0.06 : 0), 0.76, Math.sin(armA) * 0.15];
  if (fiber.kind === 'palm') {
    out[n++] = [fiber.px * 0.8, 0.28, sz * 0.12 + 0.02];
    out[n++] = [fiber.px, fiber.py, sz * 0.08 + 0.03];
    return n;
  }
  if (!isThumb) out[n++] = [b[0] * 0.92, 0.12, sz * 0.12 + 0.02];
  if (fiber.kind === 'lane') {
    // helical wrap around the finger, tapering into the tip
    for (let k = 0; k <= 6; k++) {
      const kf = k / 2;
      out[n++] = surface(fr, kf, fiber.phi + fiber.twist * kf, k === 6 ? 0.45 : 0.95);
    }
    return n;
  }
  // outline: up one side, across the tip cap, down the other side
  const side = fiber.side > 0 ? 0 : Math.PI;
  const other = fiber.side > 0 ? Math.PI : 0;
  for (let k = 0; k < 4; k++) out[n++] = surface(fr, k, side, k === 3 ? 1.6 : 1.02);
  const tip = fr.joints[3];
  const dir = fr.dirs[2];
  out[n++] = [tip[0] + dir[0] * 0.055, tip[1] + dir[1] * 0.055, tip[2] + dir[2] * 0.055];
  for (let k = 3; k >= 1; k--) out[n++] = surface(fr, k, other, k === 3 ? 1.6 : 1.02);
  return n;
}

/** Rotates a local point by the hand pose and projects it into screen space. */
export function project(p, pose, view, out) {
  let x = -(p[0] - PALM_CENTER[0]);
  let y = p[1] - PALM_CENTER[1];
  let z = p[2] - PALM_CENTER[2];
  // pitch (about x)
  let c = Math.cos(pose.pitch);
  let s = Math.sin(pose.pitch);
  let y2 = y * c - z * s;
  let z2 = y * s + z * c;
  y = y2; z = z2;
  // yaw (about y)
  c = Math.cos(pose.yaw);
  s = Math.sin(pose.yaw);
  const x2 = x * c + z * s;
  z2 = -x * s + z * c;
  x = x2; z = z2;
  // tilt (about z)
  c = Math.cos(pose.tilt);
  s = Math.sin(pose.tilt);
  const x3 = x * c - y * s;
  y2 = x * s + y * c;
  const persp = 6 / (6 - z);
  const k = view.unit * pose.scale * persp;
  out[0] = view.ax + x3 * k;
  out[1] = view.ay + y2 * k;
  out[2] = z;
  return out;
}

/** Local position of the light that forms in the palm. */
export const PALM_LIGHT = [0.02, 0.02, 0.16];

/** Generates a deterministic set of hand fibers, ordered so any prefix is a balanced subset. */
export function createHandFibers(count, seed = 7) {
  const rand = mulberry32(seed);
  const fibers = [];
  // Silhouette outlines first: always drawn, so the hand stays recognisable at any quality tier.
  FINGERS.forEach((_, f) => {
    for (const side of [1, -1]) fibers.push({ kind: 'outline', f, side, phi: 0, jx: (rand() - 0.5) * 0.4, jz: (rand() - 0.5) * 0.05, structural: true });
  });
  const rest = [];
  const laneCount = Math.max(0, count - fibers.length);
  const palmCount = Math.round(laneCount * 0.14);
  for (let i = 0; i < laneCount - palmCount; i++) {
    let r = rand();
    let f = 0;
    for (; f < FINGERS.length - 1; f++) {
      r -= FINGERS[f].weight;
      if (r <= 0) break;
    }
    rest.push({ kind: 'lane', f, phi: rand() * Math.PI * 2, twist: (rand() < 0.5 ? -1 : 1) * (0.5 + rand() * 1.4), jx: (rand() - 0.5) * 0.5, jz: (rand() - 0.5) * 0.05 });
  }
  for (let i = 0; i < palmCount; i++) {
    rest.push({ kind: 'palm', f: 1 + Math.floor(rand() * 4), phi: rand() * Math.PI * 2, px: (rand() - 0.5) * 0.8, py: -0.42 + rand() * 0.5, jx: (rand() - 0.5) * 0.5, jz: (rand() - 0.5) * 0.05 });
  }
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return fibers.concat(rest).map((fiber, i) => ({
    ...fiber,
    id: i,
    seed: rand(),
    // angle around the forearm tube, loosely ordered by the strand's lateral position
    arm: fiber.kind === 'outline' ? (fiber.f === 0 ? Math.PI : fiber.f === 4 ? 0 : Math.PI * (0.25 + rand() * 0.5)) : (rand() * Math.PI * 2),
    // tube front surface (facing the viewer once open) reads slightly brighter
    depthLight: fiber.kind === 'outline' ? 1 : 0.62 + 0.38 * Math.max(0, Math.sin(fiber.phi)),
    entryY: rand(),
    delay: fiber.kind === 'outline' ? 1.05 + rand() * 0.5 : 0.75 + rand() * 1.55,
    duration: fiber.kind === 'outline' ? 3.25 + rand() * 0.35 : 2.55 + rand() * 1.05,
    pulseDelay: rand() * 1.5,
    // sparse luminous nodes along the filament (fraction of its length)
    nodes: rand() < 0.55 ? [0.55 + rand() * 0.45] : rand() < 0.5 ? [0.45 + rand() * 0.25, 0.8 + rand() * 0.2] : [],
    alpha: fiber.kind === 'outline' ? 0.5 : 0.18 + rand() * 0.2
  }));
}

export const MAX_NODES = 13;
