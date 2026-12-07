import test from 'node:test';
import assert from 'node:assert/strict';
import { filamentGeometry, smoothPath, stageForLength } from '../src/scroll/filament.js';

test('filament passes through every stage node, left to right', () => {
  const nodes = [24, 216, 408, 600, 792, 984];
  const geo = filamentGeometry({ width: 1156, height: 88, nodes, gridLeft: 0 });
  assert.equal(geo.strands.length, 3);
  assert.deepEqual(geo.nodeX, nodes);
  for (const d of geo.strands) {
    assert.match(d, /^M[\d.-]+,[\d.-]+( C[\d., -]+)+$/);
    assert.ok(!d.includes('NaN'));
  }
  for (const [i, x] of nodes.entries()) assert.ok(geo.strands[0].includes(`${x.toFixed(1)},${geo.nodeY[i].toFixed(1)}`));
});

test('smoothPath handles degenerate input', () => {
  assert.equal(smoothPath([]), '');
  assert.equal(smoothPath([[0, 0]]), '');
});

test('stage index follows the drawn length', () => {
  const lengths = [30, 220, 410];
  assert.equal(stageForLength(lengths, 0), -1);
  assert.equal(stageForLength(lengths, 30), 0);
  assert.equal(stageForLength(lengths, 300), 1);
  assert.equal(stageForLength(lengths, 9999), 2);
});
