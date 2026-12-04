// THE EMERGENCE — master timeline. Pure functions of time (seconds), so the sequence
// can be seeked, skipped, rendered statically or unit-tested.

export const T = {
  traceStart: 0.5, // first strands begin tracing at the right-hand side
  traceSpan: 3.1, // right → left sweep of strand start times
  imageIn: 4.7, // full graphic settles in once the tracing completes
  imageFull: 6.0,
  lightStart: 5.9, // light forms in the palm
  flash: 7.3,
  sweepStart: 7.45, // torch beam sweeps across the brand name
  sweepEnd: 9.35,
  litEnd: 9.95, // name fully illuminated
  copy: 9.9, // headline and actions appear
  settle: 10.6,
  end: 10.6
};

export const PHASES = ['dark', 'trace', 'form', 'light', 'torch', 'settled'];

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const range = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = (t) => t * t * (3 - 2 * t);
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const easeIn = (t) => t * t * t;

export function phaseAt(t) {
  if (t < T.traceStart) return 'dark';
  if (t < T.imageIn) return 'trace';
  if (t < T.lightStart) return 'form';
  if (t < T.sweepStart) return 'light';
  if (t < T.copy) return 'torch';
  return 'settled';
}

/** Start time and duration for a strand whose rightmost point sits at x (0..1). */
export function strandTiming(xMax, r1, r2) {
  const delay = T.traceStart + (1 - xMax) * T.traceSpan + r1 * 0.45;
  return { delay, duration: 0.45 + r2 * 0.65 };
}

/** Opacity of the complete original graphic laid over the traced strands. */
export const imageAt = (t) => smooth(range(t, T.imageIn, T.imageFull));

/** Controlled flash: fast attack, quick decay. Peaks at 1. */
export function flashAt(t) {
  const d = t - T.flash;
  if (d < 0) return 0;
  if (d < 0.1) return smooth(d / 0.1);
  return Math.exp(-(d - 0.1) * 4);
}

/** Palm light: builds to the flash, then holds as the torch, then settles to an ember. */
export function lightAt(t) {
  if (t < T.lightStart) return 0;
  if (t < T.flash) return 0.1 + 0.9 * easeIn(range(t, T.lightStart, T.flash));
  if (t < T.sweepEnd) return lerp(1, 0.75, range(t, T.flash, T.flash + 0.5));
  return lerp(0.75, 0.32, smooth(range(t, T.sweepEnd, T.settle)));
}

/** Torch: beam strength, sweep position (0 = before the first letter, 1 = past the last), and spot radius growth to a full reveal. */
export function torchAt(t) {
  const on = range(t, T.flash, T.sweepStart + 0.15) * (1 - smooth(range(t, T.sweepEnd, T.settle)));
  return {
    beam: on,
    sweep: easeInOut(range(t, T.sweepStart, T.sweepEnd)),
    reveal: smooth(range(t, T.sweepEnd - 0.15, T.litEnd)), // 0 → spot only, 1 → whole name lit
    active: t >= T.sweepStart - 0.2
  };
}
