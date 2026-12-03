// Where things are in the town square. Pure data, shared by the app and by
// tools/assets/make-town-glb.mjs. Metres, island centre at the origin. The
// camera looks from +x +z, so buildings stand at -x and -z with doors facing in.
import type { Lamp, Rect, Spot } from './homeLayout';

export const TOWN = { size: 24, radius: 9.6, island: 12.4 };

/** Buildings: footprint centre, size along the facade, depth, and wall height. */
export const LIBRARY = { x: 0.5, z: -7.5, width: 6.4, depth: 3.6, wall: 2.9 };
export const COTTAGE = { x: -7.5, z: 0.9, width: 3.8, depth: 3.2, wall: 2.1 };
export const POND = { x: 5.6, z: 3.4, r: 1.7 };

const round = (x: number, z: number, r: number): Rect => ({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r });

export const TREES: [number, number, number][] = [
  // x, z, scale
  [-5.2, -7.6, 1.15], [-7.6, -5.4, 1.3], [-9.6, -3.4, 1.05], [-9.4, 5.0, 1.1], [-7.2, 6.9, 0.95], [6.0, -8.2, 1.2], [8.4, -5.8, 1.1], [9.9, -2.6, 0.9],
  [-3.0, -10.2, 1.2], [4.0, -10.6, 1.1], [-10.9, 1.6, 1.15],
];
export const POSTS: [number, number][] = [[-3.1, -3.2], [3.3, -3.7], [-3.4, 3.3], [2.3, 4.8]];

export const TOWN_OBSTACLES: Rect[] = [
  { minX: LIBRARY.x - 3.5, maxX: LIBRARY.x + 3.5, minZ: -9.6, maxZ: -5.3 },
  { minX: -9.3, maxX: -5.65, minZ: COTTAGE.z - 2.1, maxZ: COTTAGE.z + 2.1 },
  { minX: -5.25, maxX: -4.95, minZ: -1.2, maxZ: 0.25 }, // fence, with a gap for the path
  { minX: -5.25, maxX: -4.95, minZ: 1.55, maxZ: 3.0 },
  round(0, 0, 1.2), // lantern tree and its bench
  round(POND.x, POND.z, POND.r),
  { minX: 3.9, maxX: 5.5, minZ: -3.45, maxZ: -3.0 }, // notice board
  { minX: 0.4, maxX: 2.2, minZ: 6.5, maxZ: 7.1 }, // bench
  ...POSTS.map(([x, z]) => round(x, z, 0.14)),
  ...TREES.map(([x, z, s]) => round(x, z, 0.35 * s)),
];

export type TownSpotId = 'library' | 'cottage' | 'tree' | 'board';

export const TOWN_SPOTS: Spot<TownSpotId>[] = [
  { id: 'library', stand: [0.5, -4.35], face: [0.5, -7], hit: { center: [0.5, 2.0, -7.3], size: [6.8, 4.2, 4.0] } },
  { id: 'cottage', stand: [-4.6, 0.9], face: [-7, 0.9], hit: { center: [-7.4, 1.5, 0.9], size: [3.5, 3.2, 4.2] } },
  { id: 'tree', stand: [1.2, 1.5], face: [0, 0], hit: { center: [0, 2.0, 0], size: [2.2, 4.2, 2.2] } },
  { id: 'board', stand: [4.7, -2.4], face: [4.7, -3.2], hit: { center: [4.7, 0.9, -3.2], size: [1.7, 1.8, 0.5] } },
];

const WARM: [number, number, number] = [1, 0.66, 0.32];
export const TOWN_LAMPS: Lamp[] = [
  ...POSTS.map(([x, z]): Lamp => ({ p: [x, 2.05, z], color: WARM, power: 1.5, radius: 0.12, halo: 1.3 })),
  { p: [-0.5, 2.0, 0.9], color: [1, 0.6, 0.36], power: 1.3, radius: 0.4, halo: 1.7 }, // lantern tree
  { p: [1.0, 2.1, -0.2], color: [1, 0.6, 0.36], power: 1.1, radius: 0.4, halo: 1.6 },
  { p: [-0.35, 1.55, -5.1], color: WARM, power: 0.9, radius: 0.1, halo: 0.9 }, // library door
  { p: [1.35, 1.55, -5.1], color: WARM, power: 0.9, radius: 0.1, halo: 0.9 },
  { p: [-5.5, 1.55, 1.65], color: WARM, power: 0.8, radius: 0.1, halo: 0.9 }, // cottage door
];
