// Run: node --test tools/tests/
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { direct, openingStage } from '../../src/world/core/director.ts';
import { findPath, isFree } from '../../src/world/core/pathfinding.ts';
import { HIGH, LOW, TOWN, TOWN_OBSTACLES, TOWN_SPOTS, townHeight, townHit } from '../../src/world/core/townLayout.ts';

const GROUND = { step: 0.25 };
const POINTS = [[3.4, 3.4], [-17, 3], [4, 14], [14, 2], [-15.5, -16.9], [-9.6, 9.6], ...TOWN_SPOTS.map((s) => s.stand)];

test('every spot in the square can be reached without walking through anything', () => {
  for (const from of POINTS) {
    for (const to of POINTS) {
      let a = from;
      for (const b of findPath(TOWN_OBSTACLES, TOWN.size, from, to, GROUND)) {
        for (let t = 0.02; t <= 1; t += 0.02) {
          const x = a[0] + (b[0] - a[0]) * t;
          const z = a[1] + (b[1] - a[1]) * t;
          assert.ok(isFree(TOWN_OBSTACLES, TOWN.size / 2, x, z, 0.1), `${from} -> ${to} clips at ${x.toFixed(2)}, ${z.toFixed(2)}`);
        }
        a = b;
      }
      assert.ok(Math.hypot(a[0] - to[0], a[1] - to[1]) < 0.01, `${from} -> ${to} ended at ${a}`);
    }
  }
});

test('walking never jumps between levels, and every level can be reached', () => {
  const seen = new Set();
  for (const to of POINTS) {
    let a = POINTS[0];
    let y = townHeight(...a);
    for (const b of findPath(TOWN_OBSTACLES, TOWN.size, a, to, GROUND)) {
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05);
      for (let i = 1; i <= n; i++) {
        const x = a[0] + ((b[0] - a[0]) * i) / n;
        const z = a[1] + ((b[1] - a[1]) * i) / n;
        const next = townHeight(x, z);
        assert.ok(Math.abs(next - y) < 0.12, `jump of ${(next - y).toFixed(2)} at ${x.toFixed(2)}, ${z.toFixed(2)} going to ${to}`);
        y = next;
      }
      a = b;
    }
    seen.add(y);
  }
  assert.deepEqual([...seen].sort(), [LOW, 0, HIGH].sort());
});

test('taps land on the level they point at', () => {
  const c = Math.cos(0.419) * Math.SQRT1_2;
  for (const [x, z] of POINTS) {
    const y = townHeight(x, z);
    const d = { x: -c, y: -Math.sin(0.419), z: -c };
    const hit = townHit({ x: x - d.x * 29, y: y - d.y * 29, z: z - d.z * 29 }, d);
    assert.ok(hit && Math.hypot(hit[0] - x, hit[1] - z) < 0.3, `${x}, ${z} -> ${hit}`);
  }
});

const run = (s, ...events) => events.reduce(direct, s);

test('opening shot plays once, then travel covers, swaps and loads', () => {
  let s = run(openingStage('square', true), { type: 'ready' });
  assert.equal(s.phase, 'intro');
  s = run(s, { type: 'introDone' }, { type: 'travel', to: 'home' });
  assert.deepEqual([s.phase, s.place], ['leaving', 'square']);
  s = run(s, { type: 'covered' });
  assert.deepEqual([s.phase, s.place, s.from], ['loading', 'home', 'square']);
  s = run(s, { type: 'ready' }, { type: 'travel', to: 'square' }, { type: 'covered' }, { type: 'ready' });
  assert.deepEqual([s.phase, s.place, s.from], ['exploring', 'square', 'home']);
});

test('taps during a transition are ignored', () => {
  const s = run(openingStage('square', false), { type: 'ready' }, { type: 'travel', to: 'home' });
  assert.equal(direct(s, { type: 'travel', to: 'square' }), s);
  assert.equal(direct(s, { type: 'ready' }), s);
  assert.equal(direct(s, { type: 'introDone' }), s);
});
