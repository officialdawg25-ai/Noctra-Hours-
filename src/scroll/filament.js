// Pure geometry for the process filament: no DOM, so it can be unit-tested.

// Build a main strand plus two fainter companion strands that run left to
// right through each stage node with a gentle organic wave.
export function filamentGeometry({ width, height, nodes, gridLeft = 0 }) {
  const mid = height / 2;
  const amp = Math.min(14, height * 0.22);
  const nodeX = nodes.slice();
  const nodeY = nodeX.map((_, i) => mid + (i % 2 === 0 ? -amp * 0.35 : amp * 0.35));
  const start = [Math.max(0, gridLeft), nodeY.length ? nodeY[0] + amp * 0.25 : mid];
  const end = [width, mid - amp * 0.4];
  const points = [start, ...nodeX.map((x, i) => [x, nodeY[i]]), end];

  const strands = [
    smoothPath(points),
    smoothPath(points.map(([x, y], i) => [x, y + Math.sin(i * 1.7 + 0.6) * amp * 0.9])),
    smoothPath(points.map(([x, y], i) => [x, y + Math.cos(i * 1.3 + 1.1) * amp * 1.1])),
  ];
  return { strands, nodeX, nodeY };
}

// Catmull-Rom through the points, as cubic Bezier segments.
export function smoothPath(points) {
  if (points.length < 2) return '';
  const f = (n) => n.toFixed(1);
  let d = `M${f(points[0][0])},${f(points[0][1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f(c1[0])},${f(c1[1])} ${f(c2[0])},${f(c2[1])} ${f(p2[0])},${f(p2[1])}`;
  }
  return d;
}

// Index of the last stage node the strand has reached, or -1 before the first.
export function stageForLength(nodeLengths, drawnLength) {
  let stage = -1;
  for (let i = 0; i < nodeLengths.length; i++) {
    if (drawnLength >= nodeLengths[i] - 0.5) stage = i;
  }
  return stage;
}
