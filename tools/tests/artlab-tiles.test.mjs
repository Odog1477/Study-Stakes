// The Art lab must list every tile texture the Blender bake writes, or a wall loses its texture.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

test('every baked slice tile is listed in artLab.ts', () => {
  const dir = new URL('../../assets/world/textures/slice/', import.meta.url);
  const baked = readdirSync(dir).filter((f) => f.startsWith('tile_')).map((f) => f.replace('.jpg', '')).sort();
  const src = readFileSync(new URL('../../src/world/assets/artLab.ts', import.meta.url), 'utf8');
  const listed = [...src.matchAll(/^\s+(tile_\w+):/gm)].map((m) => m[1]).sort();
  assert.deepEqual(listed, baked);
});
