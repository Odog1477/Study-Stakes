// The plan of the town. Pure data, shared by the app and by
// tools/assets/make-town-glb.mjs. Metres, middle of the square at the origin.
// The camera looks from +x +z, and the ground steps up towards -x and -z, so
// streets stay visible behind the buildings in front of them.
import type { Lamp, Rect, Spot } from './homeLayout';

export const TOWN = { size: 39 };

/** Upper terrace, and the quay below the square. */
export const HIGH = 3.4;
export const LOW = -1.2;
export const WATER = -1.95;
/** Edges: the terrace starts at -EDGE on both axes, the quay at FRONT. */
export const EDGE = 14.6;
export const FRONT = 11;
export const RIVER = 16.5;

/** Flights of steps. `along` is the axis they climb on, from `low` to `high`. */
export interface Stair extends Rect {
  along: 'x' | 'z';
  /** Heights at the minimum and maximum of that axis. */
  y: [number, number];
}
export const STAIRS: Stair[] = [
  { minX: 5, maxX: 7.4, minZ: -EDGE, maxZ: -9, along: 'z', y: [HIGH, 0] }, // to Library Hill
  { minX: -EDGE, maxX: -9, minZ: -2.3, maxZ: 0.1, along: 'x', y: [HIGH, 0] }, // to Lamplight Lane
  { minX: -1.2, maxX: 1.8, minZ: FRONT, maxZ: FRONT + 2.4, along: 'z', y: [0, LOW] }, // to Willow Quay
  { minX: FRONT, maxX: FRONT + 2.4, minZ: 1, maxZ: 4, along: 'x', y: [0, LOW] }, // to Market Quay
];

/** Ground height anywhere in the walkable town. */
export function townHeight(x: number, z: number): number {
  for (const s of STAIRS) {
    if (x < s.minX || x > s.maxX || z < s.minZ || z > s.maxZ) continue;
    const t = s.along === 'x' ? (x - s.minX) / (s.maxX - s.minX) : (z - s.minZ) / (s.maxZ - s.minZ);
    return s.y[0] + (s.y[1] - s.y[0]) * t;
  }
  if (x < -EDGE || z < -EDGE) return HIGH;
  return x > FRONT || z > FRONT ? LOW : 0;
}

/**
 * Where a ray from the camera meets the ground, for taps on a town with levels.
 * Returns null when it leaves the town.
 */
export function townHit(o: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }): [number, number] | null {
  if (d.y >= -0.01) return null;
  const from = Math.max(0, (HIGH + 0.1 - o.y) / d.y);
  const to = (LOW - 0.1 - o.y) / d.y;
  for (let t = from; t <= to; t += 0.08) {
    const x = o.x + d.x * t;
    const z = o.z + d.z * t;
    if (o.y + d.y * t <= townHeight(x, z)) return [x, z];
  }
  return null;
}

const rect = (minX: number, maxX: number, minZ: number, maxZ: number): Rect => ({ minX, maxX, minZ, maxZ });
const round = (x: number, z: number, r: number) => rect(x - r, x + r, z - r, z + r);

export const POSTS: [number, number][] = [
  // square
  [-6.6, -2.6], [4.1, -6.6], [8.6, -6.2], [8.9, 5.2], [4.6, 9.2], [-5.6, 9.4], [-6.6, 4.9], [-2.6, -6.6],
  // upper streets
  [-3.6, -15.1], [8.6, -15.1], [-15.1, -5.4], [-15.1, 6.4], [-15.1, -11.2],
  // quays
  [-7, 15.9], [4.4, 15.9], [15.9, 7.6], [15.9, -3.4], [15.4, 15.4],
];

/** Quays, courtyard, lane and square trees: x, z, scale. */
export const TREES: [number, number, number][] = [
  [-12.6, 9.9, 0.8], [-11, 15.2, 0.95], [8.6, 15.0, 0.8], [15.0, 11.2, 0.8], [-18.5, -14.9, 0.8], [-5.6, -17.2, 0.75], [-16.9, 11.8, 0.85],
];
export const BENCHES: [number, number, number][] = [
  // x, z, yaw
  [-3.4, 15.2, 0], [1.8, 15.2, 0], [15.2, 0.9, 1.571], [-10.8, 10.35, 3.142], [-17.2, -15.5, 0.785], [5.2, 4.4, -2.356], [-3.9, 4.6, 2.356],
];
/** Planted beds in the square: x0, x1, z0, z1. */
export const SQUARE_BEDS: [number, number, number, number][] = [
  [6.4, 8.9, 9.1, 10.5], [9.1, 10.5, 6.4, 10.5], [-3.6, -1.9, 9.3, 10.4], [5.9, 7.6, -2.6, 0.2], [-2.6, 0.2, 5.9, 7.2],
];
export const STALLS: [number, number][] = [[12.1, -7.6], [12.1, -4.6], [12.1, -1.6]];

export const TOWN_OBSTACLES: Rect[] = [
  // blocks of buildings
  rect(-EDGE, 5, -EDGE, -8.9),
  rect(7.4, FRONT, -EDGE, -8.9),
  rect(-EDGE, -8.9, -EDGE, -2.3),
  rect(-EDGE, -8.9, 0.1, 9),
  rect(-0.9, 1.9, -8.95, -8.1), // town hall steps
  // upper terrace: building fronts and outer edges
  rect(-13.5, 20, -20, -17.8),
  rect(12.6, 20, -20, -EDGE),
  rect(-20, -17.8, -13.5, 20),
  rect(-20, -EDGE, 13, 20),
  rect(-20, -13.5, -20, -19),
  rect(-20, -19, -20, -13.5),
  // balustrades and retaining walls
  rect(-EDGE, 5, -EDGE - 0.3, -EDGE), rect(7.4, 13, -EDGE - 0.3, -EDGE),
  rect(-EDGE - 0.3, -EDGE, -EDGE, -2.3), rect(-EDGE - 0.3, -EDGE, 0.1, 13),
  rect(-EDGE, -1.2, FRONT - 0.15, FRONT + 0.15), rect(1.8, FRONT + 0.15, FRONT - 0.15, FRONT + 0.15),
  rect(FRONT - 0.15, FRONT + 0.15, -EDGE, 1), rect(FRONT - 0.15, FRONT + 0.15, 4, FRONT),
  rect(-1.4, -1.2, FRONT, 13.4), rect(1.8, 2.0, FRONT, 13.4),
  rect(FRONT, 13.4, 0.8, 1), rect(FRONT, 13.4, 4, 4.2),
  // ends of the quays, and the water
  rect(-20, 20, RIVER - 0.2, 20), rect(RIVER - 0.2, 20, -20, 20), rect(-EDGE, -13.6, FRONT, 20), rect(FRONT, 20, -EDGE, -10.4),
  round(0, 0, 1.45), // lantern tree
  round(-6.7, -7.3, 0.4), round(-4.9, -7.2, 0.4), // cafe tables
  rect(-8.6, -7.4, 5.9, 7.3), // flower cart
  ...SQUARE_BEDS.map(([x0, x1, z0, z1]) => rect(x0 - 0.1, x1 + 0.1, z0 - 0.1, z1 + 0.1)),
  round(-16.9, -16.9, 0.9), // sundial in the quiet garden
  rect(FRONT, 12.85, -8.8, -0.4), // market stalls
  ...BENCHES.map(([x, z]) => round(x, z, 0.5)),
  ...POSTS.map(([x, z]) => round(x, z, 0.14)),
  ...TREES.map(([x, z, s]) => round(x, z, 0.5 * s)),
];

export type TownSpotId = 'hall' | 'tree' | 'cafe' | 'furniture' | 'tailor' | 'library' | 'house';

export const TOWN_SPOTS: Spot<TownSpotId>[] = [
  { id: 'hall', stand: [0.5, -7.5], face: [0.5, -10], hit: { center: [0.5, 3, -10.8], size: [6.4, 6, 4.4] } },
  { id: 'tree', stand: [1.75, 1.75], face: [0, 0], hit: { center: [0, 2.6, 0], size: [2.6, 5.2, 2.6] } },
  { id: 'cafe', stand: [-5.8, -8.2], face: [-5.8, -10], hit: { center: [-6, 2.6, -11], size: [4.4, 5.2, 4.1] } },
  { id: 'furniture', stand: [-8.2, -5], face: [-10, -5], hit: { center: [-11, 2.6, -5], size: [4.1, 5.2, 4.6] } },
  { id: 'tailor', stand: [-8.2, 2.5], face: [-10, 2.5], hit: { center: [-11, 2.6, 2.5], size: [4.1, 5.2, 4.2] } },
  { id: 'library', stand: [1, -17], face: [1, -19], hit: { center: [1, 6, -20.4], size: [7.6, 5.6, 5] } },
  { id: 'house', stand: [-17, 3], face: [-19, 3], hit: { center: [-20, 5.6, 3], size: [4.2, 4.8, 4] } },
];

const WARM: [number, number, number] = [1, 0.63, 0.29];
const lamp = (x: number, y: number, z: number, power: number, halo: number): Lamp => ({ p: [x, y, z], color: WARM, power, radius: 0.12, halo });
export const TOWN_LAMPS: Lamp[] = [
  ...POSTS.map(([x, z]) => lamp(x, townHeight(x, z) + 2.75, z, 3.3, 1.7)),
  lamp(0.9, 2.5, 0.9, 1.8, 1.5), lamp(-1.1, 2.7, 0.5, 1.5, 1.3), lamp(0.6, 2.9, -1.1, 1.5, 1.3), // in the tree
  lamp(-0.7, 2.1, -8.35, 1.1, 1), lamp(1.7, 2.1, -8.35, 1.1, 1), // town hall
  lamp(0.5, 9.35, -9.2, 0.7, 2), // belfry
  lamp(-8.4, 2.3, -8.7, 0.9, 0.8),
  lamp(0, HIGH + 2.2, -17.5, 1.2, 1), lamp(2, HIGH + 2.2, -17.5, 1.2, 1), // library
  lamp(-17.5, HIGH + 2, 2.2, 1.1, 0.9), // your door
  ...STALLS.map(([x, z]) => lamp(x, LOW + 1.9, z, 1.3, 0.9)),
];

/** Name of the part of town at a point, for the sign at the top of the screen. */
export function districtAt(x: number, z: number): string {
  if (x < -EDGE && z < -EDGE) return 'Quiet Garden';
  if (z < -EDGE) return 'Library Hill';
  if (x < -EDGE) return 'Lamplight Lane';
  if (z > FRONT) return 'Willow Quay';
  if (x > FRONT) return 'Market Quay';
  return x < -8.9 && z > 9 ? 'Binder\u2019s Court' : 'Lantern Square';
}
