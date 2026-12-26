// Level-design checks for the greybox. Run: node --test tools/greybox/check.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as g from './layout.mjs';

const graph = g.walkGraph();
const place = (id) => { const p = g.PLACES.find((q) => q[0] === id); return [p[2], p[3]]; };

test('every place can be reached from the square', () => {
  for (const [id, name] of g.PLACES) {
    const r = g.walk(graph, place('square'), place(id));
    assert.ok(r, `${name} is cut off`);
    console.log(`  square to ${name}: ${r.metres.toFixed(0)} m, ${(r.metres / g.WALK_SPEED).toFixed(0)} s`);
  }
});

test('key places have a second, separate route', () => {
  const pairs = [['square', 'hall'], ['square', 'quay'], ['square', 'hill'], ['square', 'artisan'], ['square', 'garden'], ['artisan', 'quay'], ['garden', 'hall'], ['hill', 'hall'], ['belvedere', 'artisan'], ['home', 'square']];
  for (const [a, b] of pairs) {
    const first = g.walk(graph, place(a), place(b));
    const ends = [place(a), place(b)];
    const used = first.path.filter((n) => ends.every(([x, z]) => Math.hypot(n.x - x, n.z - z) > 14));
    const second = g.walk(graph, place(a), place(b), (m) => used.some((n) => Math.abs(n.y - m.y) < 1.5 && Math.hypot(n.x - m.x, n.z - m.z) < 2.5));
    assert.ok(second, `${a} to ${b} has only one route`);
    console.log(`  ${a} to ${b}: ${first.metres.toFixed(0)} m, or ${second.metres.toFixed(0)} m another way`);
  }
});

test('slopes are walkable and stairs are believable', () => {
  for (const p of g.PATHS) for (let i = 0; i < p.pts.length - 1; i++) {
    const [a, b] = [p.pts[i], p.pts[i + 1]];
    const grade = Math.abs(b[2] - a[2]) / Math.hypot(b[0] - a[0], b[1] - a[1]);
    const limit = p.steps?.includes(i) ? 0.6 : p.over ? 0.26 : 0.19;
    assert.ok(grade <= limit, `${p.name} segment ${i}: ${(grade * 100).toFixed(0)}%`);
  }
});

test('there is headroom under the Rooftop Walk', () => {
  let crossed = 0;
  for (const s of g.SURFACES.filter((q) => q.id === 'skybridge')) for (const p of s.line) {
    for (const u of g.SURFACES) {
      if (u.over || u.id === 'yard') continue;
      const y = g.heightOn(u, p.x, p.z);
      if (y === null) continue;
      crossed++;
      assert.ok(p.y - y > 2.9, `${u.name}: ${(p.y - y).toFixed(1)} m`);
    }
  }
  assert.ok(crossed, 'the walk should cross a street');
});

test('designed views are clear', () => {
  for (const line of g.SIGHTLINES) assert.equal(g.clear(line), null, line.name);
});

test('no building stands on a street', () => {
  for (const b of g.BUILDINGS.filter((q) => q.kind === 'massing')) for (const [x, z] of g.corners(b)) {
    for (const s of g.SURFACES) if (!s.over) assert.equal(g.heightOn(s, x, z), null, `${s.name} at ${x.toFixed(0)},${z.toFixed(0)}`);
  }
  console.log(`  ${g.BUILDINGS.length} buildings, ${g.BUILDINGS.filter((b) => b.kind === 'massing').length} of them placeholder massing`);
});

test('the elevated camera keeps its distance and hides little', () => {
  let all = 0, hidden = 0, many = 0, steep = 0;
  for (const s of g.SURFACES.filter((q) => q.kind === 'path')) for (const p of s.line) {
    if (g.ground(p.x, p.z, p.y) === null) continue;
    for (const way of [1, -1]) {
      all++;
      const h = g.heading(p.x, p.z, p.y), k = g.heading(p.x, p.z, p.y, [h[0] * way, h[1] * way]);
      const v = g.elevated(p.x, p.y, p.z, ...k), n = g.hiding(p.x, p.y, p.z, ...k, v).length;
      hidden += n > 0; many += n > 2; steep += v.pitch > 50;
      assert.ok(v.d >= 14.9);
    }
  }
  console.log(`  of ${all} points: something is cut away at ${hidden}, more than two buildings at ${many}, steeper than 50 degrees at ${steep}`);
  assert.ok(many / all < 0.1 && steep / all < 0.1);
});

test('the guided camera has room almost everywhere', () => {
  const tight = [];
  let all = 0;
  for (const s of g.SURFACES.filter((q) => q.kind === 'path')) for (const p of s.line) {
    if (g.ground(p.x, p.z, p.y) === null) continue;
    for (const way of [1, -1]) {
      all++;
      const h = g.heading(p.x, p.z, p.y);
      const { d } = g.boom(p.x, p.y, p.z, ...g.heading(p.x, p.z, p.y, [h[0] * way, h[1] * way]));
      if (d < 4.5) tight.push(`${s.name} ${p.x.toFixed(0)},${p.z.toFixed(0)} (${d.toFixed(1)} m)`);
    }
  }
  console.log(`  closer than 4.5 m at ${tight.length} of ${all} points: ${tight.join('; ')}`);
  assert.ok(tight.length / all < 0.05);
});
