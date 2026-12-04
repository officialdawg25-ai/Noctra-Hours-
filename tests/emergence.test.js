import test from 'node:test';
import assert from 'node:assert/strict';
import { T, phaseAt, poseAt, flashAt, lightAt, revealAt } from '../src/hero/emergence/timeline.js';
import { createHandFibers, fingerFrames, fiberNodes, project, MAX_NODES } from '../src/hero/emergence/handModel.js';

test('emergence phases run in order: dark → emerge → form → open → light → reveal → settled', () => {
  const order = ['dark', 'emerge', 'form', 'open', 'light', 'reveal', 'settled'];
  let last = 0;
  for (let t = 0; t <= T.end + 2; t += 0.05) {
    const i = order.indexOf(phaseAt(t));
    assert.ok(i >= last, `phase regressed at ${t}`);
    last = i;
  }
  assert.equal(last, order.length - 1);
});

test('hand is curled and side-on while forming, open and facing the viewer after opening', () => {
  const closed = poseAt(T.openStart - 0.1);
  const open = poseAt(T.openEnd + 0.1);
  assert.ok(closed.curls.every((c) => c > 0.9));
  assert.ok(open.curls.every((c) => c < 0.15));
  assert.ok(Math.abs(open.yaw) < Math.abs(closed.yaw));
});

test('flash is a single controlled pulse and the palm light builds before it', () => {
  assert.equal(flashAt(T.flash - 0.01), 0);
  assert.ok(flashAt(T.flash + 0.12) > 0.99);
  assert.ok(flashAt(T.flash + 1.5) < 0.05);
  assert.ok(lightAt(T.lightStart + 0.5) < lightAt(T.flash - 0.1));
  assert.equal(revealAt(T.flash - 0.2).brand, 0);
  assert.equal(revealAt(T.settle + 0.2).glide, 1);
});

test('every fiber produces finite geometry in every pose', () => {
  const fibers = createHandFibers(230);
  const local = Array.from({ length: MAX_NODES }, () => [0, 0, 0]);
  const out = [0, 0, 0];
  for (const t of [1, T.openStart, T.openEnd, T.settle + 3]) {
    const pose = poseAt(t);
    const frames = fingerFrames(pose);
    for (const f of fibers) {
      const n = fiberNodes(f, frames, local);
      assert.ok(n >= 4 && n <= MAX_NODES);
      for (let i = 0; i < n; i++) {
        project(local[i], pose, { ax: 500, ay: 400, unit: 200 }, out);
        assert.ok(Number.isFinite(out[0]) && Number.isFinite(out[1]));
      }
    }
  }
});

test('strands enter from the right: forearm nodes sit right of the fingertips once composed', () => {
  const pose = poseAt(T.openEnd + 0.1);
  const frames = fingerFrames(pose);
  const local = Array.from({ length: MAX_NODES }, () => [0, 0, 0]);
  const [lane] = createHandFibers(40).filter((f) => f.kind === 'lane' && f.f === 2);
  const n = fiberNodes(lane, frames, local);
  const a = project(local[0], pose, { ax: 0, ay: 0, unit: 100 }, [0, 0, 0]);
  const b = project(local[n - 1], pose, { ax: 0, ay: 0, unit: 100 }, [0, 0, 0]);
  assert.ok(a[0] > b[0]);
});
