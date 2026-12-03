// Where things are in the home room. Pure data with no imports: the app uses it
// for walking and tapping, and tools/assets/make-home-glb.mjs uses the same
// numbers to model the furniture, so the two can't drift apart.
//
// World units are metres, floor centre is the origin. The two visible walls
// are on the -x edge (left on screen) and the -z edge (right on screen).

export const HOME = { size: 5, wallHeight: 2.75 };

export interface Rect {
  minX: number;
  minZ: number;
  maxX: number;
  maxZ: number;
}

/** Floor areas the avatar walks around. */
export const OBSTACLES: Rect[] = [
  { minX: -2.5, minZ: 0.72, maxX: -0.3, maxZ: 2.2 }, // bed
  { minX: -2.5, minZ: 0.15, maxX: -1.95, maxZ: 0.72 }, // nightstand
  { minX: -2.5, minZ: -1.95, maxX: -2.05, maxZ: -0.55 }, // bookcase
  { minX: -2.5, minZ: -2.5, maxX: -0.5, maxZ: -2.0 }, // dresser and corner
  { minX: 0.72, minZ: -2.5, maxX: 1.45, maxZ: -0.92 }, // desk
  { minX: 0.05, minZ: -1.95, maxX: 0.72, maxZ: -1.4 }, // chair
  { minX: 1.75, minZ: -2.5, maxX: 2.5, maxZ: -1.6 }, // tall plant
  { minX: 2.02, minZ: 0.2, maxX: 2.42, maxZ: 0.64 }, // floor lamp
  { minX: 1.0, minZ: 0.25, maxX: 1.6, maxZ: 0.8 }, // cat
  { minX: 1.3, minZ: 1.0, maxX: 1.9, maxZ: 1.58 }, // green cushion
  { minX: 1.75, minZ: 1.65, maxX: 2.35, maxZ: 2.25 }, // candles
];

export type SpotId = 'desk' | 'shelf' | 'dresser' | 'bed' | 'cat';

export interface Spot<Id extends string = SpotId> {
  id: Id;
  /** Where the avatar stops. */
  stand: [number, number];
  /** Direction it then faces, as a point on the floor. */
  face: [number, number];
  /** Seat position, when the avatar sits here. */
  seat?: [number, number, number];
  /** Tappable box: centre and size. */
  hit: { center: [number, number, number]; size: [number, number, number] };
}

export const SPOTS: Spot[] = [
  { id: 'desk', stand: [0.35, -1.12], face: [1.4, -1.68], seat: [0.36, 0.47, -1.68], hit: { center: [0.78, 0.6, -1.65], size: [1.4, 1.2, 1.5] } },
  { id: 'shelf', stand: [-1.7, -1.25], face: [-2.5, -1.25], hit: { center: [-2.27, 1.1, -1.25], size: [0.46, 2.2, 1.4] } },
  { id: 'dresser', stand: [-1.1, -1.7], face: [-1.1, -2.5], hit: { center: [-1.15, 0.5, -2.25], size: [1.2, 1.1, 0.5] } },
  { id: 'bed', stand: [-0.05, 1.45], face: [1.5, 1.9], hit: { center: [-1.4, 0.4, 1.45], size: [2.2, 0.8, 1.5] } },
  { id: 'cat', stand: [0.75, 0.95], face: [1.3, 0.5], hit: { center: [1.3, 0.15, 0.52], size: [0.6, 0.35, 0.55] } },
];

export interface Lamp {
  p: [number, number, number];
  color: [number, number, number];
  power: number;
  radius: number;
  halo: number;
}

/** Places that glow at night. Used for baking and for the soft halos. */
export const LAMPS: Lamp[] = [
  { p: [-2.2, 0.95, 0.42], color: [1, 0.62, 0.28], power: 0.6, radius: 0.12, halo: 1.0 }, // bedside globe
  { p: [2.22, 1.5, 0.42], color: [1, 0.64, 0.3], power: 1.25, radius: 0.14, halo: 1.3 }, // floor lamp
  { p: [1.25, 1.02, -1.1], color: [1, 0.68, 0.34], power: 0.4, radius: 0.08, halo: 0.65 }, // desk lamp
  { p: [2.05, 0.36, 1.95], color: [1, 0.55, 0.2], power: 0.3, radius: 0.06, halo: 0.6 }, // candles
];

/** Arched window on the -z wall. `spring` is where the arch starts. */
export const WINDOW = { x: 1.1, halfWidth: 0.62, sill: 1.0, spring: 1.75 };
