import test from 'node:test';
import assert from 'node:assert/strict';
import { T, phaseAt, strandTiming, imageAt, flashAt, lightAt, torchAt } from '../src/hero/emergence/timeline.js';
import { STRANDS, NODES, Q, ASPECT } from '../src/hero/emergence/handTrace.js';

test('emergence phases run in order: dark → trace → form → light → torch → settled', () => {
  const order = ['dark', 'trace', 'form', 'light', 'torch', 'settled'];
  let last = 0;
  for (let t = 0; t <= T.end + 2; t += 0.05) {
    const i = order.indexOf(phaseAt(t));
    assert.ok(i >= last, `phase regressed at ${t}`);
    last = i;
  }
  assert.equal(last, order.length - 1);
});

test('tracing sweeps right → left: right-hand strands start before left-hand strands', () => {
  assert.ok(strandTiming(0.95, 0, 0).delay < strandTiming(0.2, 0, 0).delay);
  const latest = strandTiming(0, 1, 1);
  assert.ok(latest.delay + latest.duration <= T.imageFull + 0.2, 'all strands traced before the graphic settles');
});

test('the light forms in the palm before a single controlled flash, then the torch reveals the name', () => {
  assert.equal(imageAt(T.imageIn - 0.1), 0);
  assert.equal(imageAt(T.imageFull + 0.1), 1);
  assert.equal(lightAt(T.lightStart - 0.1), 0);
  assert.ok(lightAt(T.flash - 0.05) > lightAt(T.lightStart + 0.3));
  assert.equal(flashAt(T.flash - 0.01), 0);
  assert.ok(flashAt(T.flash + 0.1) > 0.99);
  assert.ok(flashAt(T.flash + 1.2) < 0.05);
  assert.equal(torchAt(T.sweepStart).sweep, 0);
  assert.equal(torchAt(T.sweepEnd).sweep, 1);
  assert.equal(torchAt(T.litEnd + 0.1).reveal, 1);
});

test('traced hand data is complete and in range', () => {
  assert.ok(STRANDS.length > 500);
  assert.ok(NODES.length > 30);
  assert.ok(ASPECT > 1);
  for (const s of STRANDS) {
    assert.ok(s.length >= 4 && s.length % 2 === 0);
    for (const v of s) assert.ok(v >= -Q * 0.01 && v <= Q * 1.01);
  }
});
