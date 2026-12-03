// Every place the player can be. Adding one means a layout file, a model script
// and an entry here. Pure data: no React, no three.js.
import { HOME, OBSTACLES, SPOTS, type Rect, type Spot } from './homeLayout';
import type { Point } from './pathfinding';
import { TOWN, TOWN_OBSTACLES, TOWN_SPOTS } from './townLayout';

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
    radius: TOWN.radius,
    step: 0.25,
    obstacles: TOWN_OBSTACLES,
    spots: TOWN_SPOTS,
    start: { at: [2.2, 2.6], yaw: 0.78 },
    from: { home: { at: [-4.6, 0.9], yaw: 1.57 } },
    doors: { cottage: 'home' },
  },
};

export const arrival = (to: PlaceId, from: PlaceId | null): Arrival => (from && PLACES[to].from?.[from]) || PLACES[to].start;
