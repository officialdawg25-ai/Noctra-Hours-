// THE EMERGENCE — master timeline. Pure functions of time (seconds) so the whole
// sequence can be seeked, skipped, rendered statically or unit-tested.

export const T = {
  emerge: 0.45, // first strands enter from the right edge
  formEnd: 5.0, // all strands have constructed the hand
  openStart: 4.75,
  openEnd: 6.9,
  lightStart: 6.3,
  flash: 8.35,
  revealHold: 9.7, // brand has emerged from the palm and holds
  settle: 11.1, // final hero composition reached
  end: 11.1
};

export const PHASES = ['dark', 'emerge', 'form', 'open', 'light', 'reveal', 'settled'];

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const range = (t, a, b) => clamp((t - a) / (b - a));
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const easeIn = (t) => t * t * t;
export const smooth = (t) => t * t * (3 - 2 * t);

export function phaseAt(t) {
  if (t < T.emerge) return 'dark';
  if (t < 2.4) return 'emerge';
  if (t < T.openStart) return 'form';
  if (t < T.lightStart) return 'open';
  if (t < T.flash) return 'light';
  if (t < T.revealHold) return 'reveal';
  return 'settled';
}

/** Flash envelope: fast attack, controlled decay. Peaks at 1. */
export function flashAt(t) {
  const d = t - T.flash;
  if (d < 0) return 0;
  if (d < 0.12) return smooth(d / 0.12);
  return Math.exp(-(d - 0.12) * 3.4);
}

/** Palm light intensity: builds towards the flash, then settles into a quiet ember. */
export function lightAt(t) {
  if (t < T.lightStart) return 0;
  if (t < T.flash) return easeIn(range(t, T.lightStart, T.flash)) * 0.9 + 0.1 * range(t, T.lightStart, T.lightStart + 0.6);
  return lerp(1, 0.2, easeOut(range(t, T.flash, T.flash + 1.4)));
}

/**
 * Hand pose and composition at time t.
 * `layout` = { mobile:boolean } chooses composition targets.
 */
export function poseAt(t, layout = {}, idle = 0) {
  const open = range(t, T.openStart, T.openEnd);
  const curls = [0, 1, 2, 3, 4].map((i) => {
    // fingers unfold in a coordinated ripple: thumb, index → pinky
    const local = range(t, T.openStart + i * 0.09, T.openEnd - (4 - i) * 0.05);
    return lerp(1, 0.07, easeInOut(local)) + Math.sin(idle * 0.7 + i) * 0.012;
  });
  const e = easeInOut(open);
  const settle = easeInOut(range(t, T.revealHold, T.settle));
  const form = range(t, T.emerge, T.formEnd);
  const mobile = !!layout.mobile;
  return {
    curls,
    spread: lerp(0.55, 1, e),
    // side-on and curled → rotating to present the open palm towards the viewer
    yaw: lerp(1.0, 0.1, e) + lerp(0.08, 0, form) + Math.sin(idle * 0.45) * 0.025,
    pitch: lerp(-0.05, 0.32, e),
    tilt: lerp(-1.02, -1.26, e) + Math.sin(idle * 0.33) * 0.012,
    scale: lerp(0.93, 1, e) * lerp(1, mobile ? 0.86 : 0.88, settle),
    // composition anchor (fraction of viewport): centre stage → recedes right for the hero copy
    ax: mobile ? lerp(0.5, 0.62, settle) : lerp(0.52, 0.74, settle),
    ay: mobile ? lerp(0.34, 0.2, settle) : lerp(0.5, 0.47, settle) + Math.sin(idle * 0.5) * 0.004,
    alpha: lerp(1, mobile ? 0.5 : 0.86, settle),
    settle
  };
}

/** DOM-facing values for the brand lockup and copy. */
export function revealAt(t) {
  return {
    brand: easeOut(range(t, T.flash + 0.08, T.flash + 1.05)),
    glide: easeInOut(range(t, T.revealHold, T.revealHold + 1.25)),
    copy: t >= T.revealHold + 0.25
  };
}
