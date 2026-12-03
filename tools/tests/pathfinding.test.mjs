// Run: node --test tools/tests/pathfinding.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HOME, OBSTACLES, SPOTS } from '../../src/world/core/homeLayout.ts';
import { findPath, isFree } from '../../src/world/core/pathfinding.ts';

const START = [0.2, 1.1];
const walk = (from, to) => {
  let a = from;
  for (const b of findPath(OBSTACLES, HOME.size, from, to)) {
    for (let t = 0.02; t <= 1; t += 0.02) {
      const x = a[0] + (b[0] - a[0]) * t;
      const z = a[1] + (b[1] - a[1]) * t;
      assert.ok(isFree(OBSTACLES, HOME.size / 2, x, z, 0.1), `clips furniture at ${x.toFixed(2)}, ${z.toFixed(2)}`);
    }
    a = b;
  }
  return a;
};

test('every spot can be reached from every other without clipping furniture', () => {
  const points = [START, ...SPOTS.map((s) => s.stand)];
  for (const a of points) {
    for (const b of points) {
      const end = walk(a, b);
      assert.ok(Math.hypot(end[0] - b[0], end[1] - b[1]) < 0.01, `${a} -> ${b} ended at ${end}`);
    }
  }
});

test('tapping furniture or outside the room stops at a free point', () => {
  for (const to of [[-1.4, 1.45], [9, 9], [1.1, -1.7], [-9, 0]]) {
    assert.ok(isFree(OBSTACLES, HOME.size / 2, ...walk(START, to)));
  }
});
