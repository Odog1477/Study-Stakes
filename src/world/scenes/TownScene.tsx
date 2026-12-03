// The town square with a camera that follows the avatar. No Supabase here.
import { Suspense, useEffect, useRef } from 'react';
import type { DirectionalLight, HemisphereLight, PointLight } from 'three';

import { PLACES, type Arrival } from '../core/places';
import type { TownSpotId } from '../core/townLayout';
import { invalidate, useFrame } from '../render/fiber';
import { IsoCamera, type CameraRig } from '../render/IsoCamera';
import { PerfProbe, type PerfSample } from '../render/PerfProbe';
import type { RoomLook } from '../render/roomLook';
import { TownSquare } from '../render/TownSquare';
import { WorldAvatar, type Goal } from '../render/WorldAvatar';
import { Ready } from './HomeScene';

interface Props {
  rig: CameraRig;
  look: RoomLook;
  goal: Goal;
  start: Arrival;
  outfitId?: string;
  ambient: boolean;
  phone: boolean;
  insetTop: number;
  insetBottom: number;
  onFloor: (x: number, z: number) => void;
  onSpot: (id: TownSpotId) => void;
  onArrive: (spot: string | null) => void;
  onMove: (x: number, z: number) => void;
  onReady: () => void;
  onSample?: (s: PerfSample) => void;
}

/** Zoom 1 shows the whole island. */
const FIT_WIDTH = 25.5;

function Light({ look, ambient }: { look: RoomLook; ambient: boolean }) {
  const sky = useRef<HemisphereLight>(null);
  const sun = useRef<DirectionalLight>(null);
  const tree = useRef<PointLight>(null);

  useEffect(() => {
    if (!ambient) return;
    const t = setInterval(() => invalidate(), 33);
    return () => clearInterval(t);
  }, [ambient]);

  useFrame((_, dt) => {
    const { day, lamp, moving } = look.tick(Math.min(dt, 0.1), ambient);
    if (sky.current) sky.current.intensity = 1.1 + day * 1.2;
    if (sun.current) sun.current.intensity = 0.5 + day * 1.5;
    if (tree.current) tree.current.intensity = 9 * lamp * (1 - day * 0.85);
    if (moving) invalidate();
  });

  return (
    <>
      <hemisphereLight ref={sky} args={['#DCD8FF', '#8C7F9C', 1.1]} />
      <directionalLight ref={sun} position={[5.5, 12.5, 9.5]} color="#FFE7CF" intensity={0.5} />
      <pointLight ref={tree} position={[0.4, 2, 0.6]} color="#FFB065" distance={9} decay={1.3} />
    </>
  );
}

export function TownScene({ rig, look, goal, start, outfitId, ambient, phone, insetTop, insetBottom, onFloor, onSpot, onArrive, onMove, onReady, onSample }: Props) {
  return (
    <>
      <IsoCamera rig={rig} fitWidth={FIT_WIDTH} targetY={0.8} insetTop={insetTop} insetBottom={insetBottom} />
      <Light look={look} ambient={ambient} />
      <Suspense fallback={null}>
        <TownSquare look={look} onFloor={onFloor} onSpot={onSpot} />
        <WorldAvatar place={PLACES.square} start={start} speed={2.3} goal={goal} outfitId={outfitId} ambient={ambient} phone={phone} onArrive={onArrive} onMove={onMove} />
        <Ready onReady={onReady} />
      </Suspense>
      {onSample && <PerfProbe onSample={onSample} />}
    </>
  );
}
