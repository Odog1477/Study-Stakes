// Run: node --test tools/tests/
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { direct, openingStage } from '../../src/world/core/director.ts';
import { findPath, isFree } from '../../src/world/core/pathfinding.ts';
import { TOWN, TOWN_OBSTACLES, TOWN_SPOTS } from '../../src/world/core/townLayout.ts';

const GROUND = { step: 0.25, radius: TOWN.radius };
const POINTS = [[2.2, 2.6], [-4.6, 0.9], [2.2, 8], [-2, -4], ...TOWN_SPOTS.map((s) => s.stand)];

test('every spot in the square can be reached without walking through anything', () => {
  for (const from of POINTS) {
    for (const to of POINTS) {
      let a = from;
      for (const b of findPath(TOWN_OBSTACLES, TOWN.size, from, to, GROUND)) {
        for (let t = 0.02; t <= 1; t += 0.02) {
          const x = a[0] + (b[0] - a[0]) * t;
          const z = a[1] + (b[1] - a[1]) * t;
          assert.ok(isFree(TOWN_OBSTACLES, TOWN.size / 2, x, z, 0.1, TOWN.radius), `${from} -> ${to} clips at ${x.toFixed(2)}, ${z.toFixed(2)}`);
        }
        a = b;
      }
      assert.ok(Math.hypot(a[0] - to[0], a[1] - to[1]) < 0.01, `${from} -> ${to} ended at ${a}`);
    }
  }
});

test('tapping the edge of the island keeps the avatar on it', () => {
  for (const to of [[11, 11], [-12, 0], [0, 12]]) {
    const end = findPath(TOWN_OBSTACLES, TOWN.size, [2.2, 2.6], to, GROUND).at(-1) ?? [2.2, 2.6];
    assert.ok(Math.hypot(...end) <= TOWN.radius);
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
