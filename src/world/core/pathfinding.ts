// Finds a walking route around furniture. Pure TypeScript: no React, no three.js.
import type { Rect } from './homeLayout';

export type Point = [number, number];

/** Options for places that are not a small square room. */
export interface Ground {
  /** Cell size of the search grid. */
  step?: number;
  /** Walking is limited to this distance from the centre. */
  radius?: number;
}

/** True when a body of radius `r` fits at the point. */
export function isFree(obstacles: Rect[], half: number, x: number, z: number, r = 0.14, radius = Infinity) {
  if (Math.hypot(x, z) > radius - r) return false;
  if (Math.abs(x) > half - r || Math.abs(z) > half - r) return false;
  return !obstacles.some((o) => x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r);
}

// Testing every cell of a whole town is slow on a phone, and the answer never changes.
const grids = new WeakMap<Rect[], boolean[]>();

function clearLine(obstacles: Rect[], half: number, a: Point, b: Point, radius?: number) {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    if (!isFree(obstacles, half, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, undefined, radius)) return false;
  }
  return true;
}

/**
 * Waypoints from `from` to the free spot nearest `to` (excluding the start).
 * Breadth-first over a fine grid, then corners are cut where the line is clear.
 */
export function findPath(obstacles: Rect[], size: number, from: Point, to: Point, { step = 0.125, radius }: Ground = {}): Point[] {
  const half = size / 2;
  const n = Math.round(size / step);
  const at = (i: number): Point => [((i % n) + 0.5) * step - half, (Math.floor(i / n) + 0.5) * step - half];
  const free = grids.get(obstacles) ?? Array.from({ length: n * n }, (_, i) => isFree(obstacles, half, ...at(i), undefined, radius));
  grids.set(obstacles, free);
  const nearest = (p: Point, ok: (i: number) => boolean) => {
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i < n * n; i++) {
      if (!ok(i)) continue;
      const c = at(i);
      const d = Math.hypot(c[0] - p[0], c[1] - p[1]);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  };

  const start = nearest(from, (i) => free[i]);
  const prev = new Int32Array(n * n).fill(-1);
  prev[start] = start;
  const queue = [start];
  for (let q = 0; q < queue.length; q++) {
    const cur = queue[q];
    const col = cur % n;
    for (const next of [col > 0 ? cur - 1 : -1, col < n - 1 ? cur + 1 : -1, cur - n, cur + n]) {
      if (next < 0 || next >= n * n || !free[next] || prev[next] >= 0) continue;
      prev[next] = cur;
      queue.push(next);
    }
  }

  // Only cells that were actually reached count, so a blocked tap still walks somewhere sensible.
  const goal = nearest(to, (i) => prev[i] >= 0);
  const cells: Point[] = [];
  for (let i = goal; i !== start; i = prev[i]) cells.unshift(at(i));
  if (isFree(obstacles, half, ...to, undefined, radius) && clearLine(obstacles, half, cells[cells.length - 1] ?? from, to, radius)) cells.push(to);

  const path: Point[] = [];
  let here = from;
  for (let i = 0; i < cells.length; ) {
    let j = cells.length - 1;
    while (j > i && !clearLine(obstacles, half, here, cells[j], radius)) j--;
    here = cells[j];
    path.push(here);
    i = j + 1;
  }
  return path;
}
