// Every place the player can be. Adding one means a layout file, a model script
// and an entry here. Pure data: no React, no three.js.
import { HOME, OBSTACLES, SPOTS, type Rect, type Spot } from './homeLayout';
import type { Point } from './pathfinding';
import { TOWN, TOWN_OBSTACLES, TOWN_SPOTS, townHeight } from './townLayout';

export type PlaceId = 'square' | 'home';

/** Where the avatar appears, and which way it faces. */
export interface Arrival {
  at: Point;
  yaw: number;
}

export interface Place {
  id: PlaceId;
  name: string;
  size: number;
  /** Round places limit walking to this distance from the centre. */
  radius?: number;
  /** Pathfinding cell size. Larger places use coarser cells. */
  step?: number;
  /** Ground height, for places with levels. */
  height?: (x: number, z: number) => number;
  /** Avatar size against real-world proportions. */
  scale?: number;
  obstacles: Rect[];
  spots: readonly Spot<string>[];
  start: Arrival;
  /** Arrival point when coming from another place. */
  from?: Partial<Record<PlaceId, Arrival>>;
  /** Spots that lead somewhere. */
  doors: Record<string, PlaceId>;
}

export const PLACES: Record<PlaceId, Place> = {
  home: { id: 'home', name: 'Home', size: HOME.size, obstacles: OBSTACLES, spots: SPOTS, start: { at: [0.2, 1.1], yaw: 0.75 }, doors: {} },
  square: {
    id: 'square',
    name: 'Lantern Square',
    size: TOWN.size,
    height: townHeight,
    scale: 1.14,
    step: 0.25,
    obstacles: TOWN_OBSTACLES,
    spots: TOWN_SPOTS,
    start: { at: [2.2, 4.0], yaw: 0.78 },
    from: { home: { at: [-17, 3], yaw: 1.57 } },
    doors: { house: 'home' },
  },
};

export const arrival = (to: PlaceId, from: PlaceId | null): Arrival => (from && PLACES[to].from?.[from]) || PLACES[to].start;
