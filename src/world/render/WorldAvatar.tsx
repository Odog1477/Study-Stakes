// Moves the avatar placeholder: walks around furniture, sits at the desk and
// writes, breathes and blinks. Blueprint Phase 2 replaces the figure with a
// rigged character; the `goal` interface can stay.
import { useEffect, useMemo, useRef } from 'react';
import { type Group, type Mesh, MeshBasicMaterial, MeshStandardMaterial } from 'three';

import { PLACES, type Arrival, type Place } from '../core/places';
import { findPath, type Point } from '../core/pathfinding';
import { makeAvatar } from './avatarModel';
import { invalidate, useFrame } from './fiber';

export interface Goal {
  /** Changes with every request, so tapping the same place twice works. */
  seq: number;
  to?: Point;
  spot?: string;
  /** Appear there instead of walking, for the map. */
  warp?: boolean;
}

const SPEED = 1.15;
const ease = (from: number, to: number, dt: number, k = 9) => from + (to - from) * (1 - Math.exp(-dt * k));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const spotById = (place: Place, id: string | null | undefined) => place.spots.find((s) => s.id === id);

const newState = (start: Arrival) => ({
  seq: 0,
  path: [] as Point[],
  spot: null as string | null,
  sitting: false,
  arrived: true,
  x: start.at[0],
  z: start.at[1],
  y: NaN,
  yaw: start.yaw,
  phone: 0,
  sit: 0,
  walk: 0,
  stride: 0,
  t: 0,
});

interface Props {
  goal: Goal;
  outfitId?: string;
  ambient: boolean;
  onArrive: (spot: string | null) => void;
  place?: Place;
  start?: Arrival;
  /** Walking speed in metres per second. */
  speed?: number;
  /** Holds up the in-game phone. */
  phone?: boolean;
  /** Called every frame the avatar is drawn, so a camera can follow. */
  onMove?: (x: number, z: number) => void;
}

export function WorldAvatar({ goal, outfitId = 'hoodie', ambient, onArrive, place = PLACES.home, start = place.start, speed = SPEED, phone = false, onMove }: Props) {
  const body = useMemo(() => makeAvatar(outfitId), [outfitId]);
  const mats = useMemo(
    () => ({
      figure: new MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }),
      handset: new MeshBasicMaterial({ color: '#4A3328' }),
      shadow: new MeshBasicMaterial({ color: '#1B0F08', transparent: true, opacity: 0.3, depthWrite: false }),
    }),
    [],
  );
  useEffect(() => () => Object.values(body).forEach((g) => g.dispose()), [body]);

  const root = useRef<Group>(null);
  const torso = useRef<Group>(null);
  const head = useRef<Group>(null);
  const eyes = useRef<Mesh>(null);
  const armL = useRef<Mesh>(null);
  const armR = useRef<Mesh>(null);
  const legL = useRef<Mesh>(null);
  const legR = useRef<Mesh>(null);
  const shadow = useRef<Mesh>(null);
  const handset = useRef<Mesh>(null);
  const state = useRef(newState(start));

  useEffect(() => {
    invalidate();
  }, [goal, outfitId, phone]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const s = state.current;
    if (!root.current || !torso.current || !head.current || !eyes.current || !shadow.current) return;
    if (!armL.current || !armR.current || !legL.current || !legR.current) return;

    if (goal.seq !== s.seq) {
      s.seq = goal.seq;
      const to = spotById(place, goal.spot)?.stand ?? goal.to;
      if (s.sitting && goal.spot === s.spot) {
        onArrive(s.spot);
      } else if (to && goal.warp) {
        [s.x, s.z] = to;
        s.y = place.height?.(s.x, s.z) ?? 0;
        s.path = [];
        s.spot = goal.spot ?? null;
        s.sitting = false;
        s.arrived = false;
      } else if (to) {
        // Leave the chair from its open side before walking anywhere.
        const from: Point = (s.sitting && spotById(place, s.spot)?.stand) || [s.x, s.z];
        s.path = [...(s.sitting ? [from] : []), ...findPath(place.obstacles, place.size, from, to, place)];
        s.spot = goal.spot ?? null;
        s.sitting = false;
        s.arrived = false;
      }
    }

    let moving = false;
    if (s.path.length) {
      moving = true;
      const [px, pz] = s.path[0];
      const dx = px - s.x;
      const dz = pz - s.z;
      const d = Math.hypot(dx, dz);
      if (d <= speed * dt) {
        s.x = px;
        s.z = pz;
        s.path.shift();
      } else {
        s.x += (dx / d) * speed * dt;
        s.z += (dz / d) * speed * dt;
        s.yaw += wrap(Math.atan2(dx, dz) - s.yaw) * (1 - Math.exp(-dt * 11));
      }
    } else {
      const at = spotById(place, s.spot);
      if (!s.arrived) {
        s.arrived = true;
        s.sitting = !!at?.seat;
        onArrive(s.spot);
      }
      if (at) {
        const seat = s.sitting ? at.seat : undefined;
        if (seat) {
          s.x = ease(s.x, seat[0], dt, 6);
          s.z = ease(s.z, seat[2], dt, 6);
        }
        const turn = wrap(Math.atan2(at.face[0] - (seat ? seat[0] : s.x), at.face[1] - (seat ? seat[2] : s.z)) - s.yaw);
        s.yaw += turn * (1 - Math.exp(-dt * 7));
        moving = Math.abs(turn) > 0.01;
      }
    }

    const ground = place.height?.(s.x, s.z) ?? 0;
    s.y = Number.isNaN(s.y) ? ground : ease(s.y, ground, dt, 18);

    const sitTo = s.sitting ? 1 : 0;
    s.walk = ease(s.walk, s.path.length ? 1 : 0, dt, 10);
    s.sit = ease(s.sit, sitTo, dt, 6);
    if (s.path.length) s.stride += dt * 9.1 * Math.sqrt(speed / SPEED) * 1.15;
    if (ambient) s.t += dt;

    const hold = phone && !s.path.length ? 1 : 0;
    s.phone = ease(s.phone, hold, dt, 8);
    onMove?.(s.x, s.z);

    const swing = Math.sin(s.stride) * 0.75 * s.walk;
    const write = Math.sin(s.t * 5) * 0.05 * s.sit;
    const glance = Math.sin(s.t * 0.45) * Math.sin(s.t * 0.23);
    root.current.position.set(s.x, s.y + s.sit * 0.19, s.z);
    root.current.rotation.y = s.yaw;
    torso.current.position.y = Math.abs(Math.sin(s.stride)) * 0.028 * s.walk + Math.sin(s.t * 2) * 0.008;
    torso.current.rotation.set(s.sit * 0.08, 0, Math.sin(s.stride) * 0.035 * s.walk);
    legL.current.rotation.x = swing - s.sit * 1.45;
    legR.current.rotation.x = -swing - s.sit * 1.45;
    armL.current.rotation.set(-swing * 0.8 - s.sit * 1.1, 0, 0.2 - s.sit * 0.35);
    armR.current.rotation.set(swing * 0.8 - s.sit * 1.15 * (1 - s.phone) + write - s.phone * 1.75, 0, -0.2 + s.sit * 0.35 + write + s.phone * 0.45);
    if (handset.current) handset.current.scale.setScalar(Math.max(0.001, s.phone));
    head.current.rotation.set(s.sit * 0.2 + s.phone * 0.22 + Math.sin(s.t * 0.7) * 0.02, glance * 0.3 * (1 - s.walk) * (1 - s.sit * 0.7), Math.sin(s.t * 0.5) * 0.03);
    eyes.current.scale.y = s.t % 4.1 > 3.97 ? 0.12 : 1;
    shadow.current.position.set(s.x, s.y + 0.034, s.z);

    if (moving || s.walk > 0.01 || Math.abs(s.phone - hold) > 0.005 || Math.abs(s.sit - sitTo) > 0.005) invalidate();
  });

  return (
    <>
      <mesh ref={shadow} rotation-x={-Math.PI / 2} material={mats.shadow} renderOrder={1}>
        <circleGeometry args={[0.21, 28]} />
      </mesh>
      <group ref={root} scale={place.scale ?? 1}>
        <mesh ref={legL} geometry={body.legL} material={mats.figure} position={[0.085, 0.36, 0]} />
        <mesh ref={legR} geometry={body.legR} material={mats.figure} position={[-0.085, 0.36, 0]} />
        <group ref={torso}>
          <mesh geometry={body.torso} material={mats.figure} />
          <mesh ref={armL} geometry={body.armL} material={mats.figure} position={[0.165, 0.64, 0]} />
          <mesh ref={armR} geometry={body.armR} material={mats.figure} position={[-0.165, 0.64, 0]}>
            <mesh ref={handset} material={mats.handset} position={[-0.01, -0.31, 0.035]} scale={0.001}>
              <boxGeometry args={[0.085, 0.15, 0.018]} />
            </mesh>
          </mesh>
          <group ref={head} position={[0, 0.955, 0]}>
            <mesh geometry={body.head} material={mats.figure} />
            <mesh ref={eyes} geometry={body.eyes} material={mats.figure} position={[0, -0.022, 0.232]} />
          </group>
        </group>
      </group>
    </>
  );
}
