// The town with a camera that follows the avatar. No Supabase here.
import { Suspense, useCallback, useEffect, useRef } from 'react';
import type { DirectionalLight, HemisphereLight, PointLight } from 'three';

import { PLACES, type Arrival } from '../core/places';
import { TOWN_LAMPS, townHeight, type TownSpotId } from '../core/townLayout';
import { invalidate, useFrame } from '../render/fiber';
import type { CameraRig } from '../render/IsoCamera';
import { PerfProbe, type PerfSample } from '../render/PerfProbe';
import { TownCamera } from '../render/TownCamera';
import type { TownLook } from '../render/townLook';
import { TownSquare } from '../render/TownSquare';
import { WorldAvatar, type Goal } from '../render/WorldAvatar';
import { Ready } from './HomeScene';

interface Props {
  rig: CameraRig;
  look: TownLook;
  goal: Goal;
  start: Arrival;
  outfitId?: string;
  ambient: boolean;
  phone: boolean;
  onFloor: (x: number, z: number) => void;
  onSpot: (id: TownSpotId) => void;
  onArrive: (spot: string | null) => void;
  onMove: (x: number, z: number) => void;
  onReady: () => void;
  onSample?: (s: PerfSample) => void;
}

export function TownScene({ rig, look, goal, start, outfitId, ambient, phone, onFloor, onSpot, onArrive, onMove, onReady, onSample }: Props) {
  const sky = useRef<HemisphereLight>(null);
  const sun = useRef<DirectionalLight>(null);
  const lamp = useRef<PointLight>(null);

  useEffect(() => {
    if (!ambient) return;
    const t = setInterval(() => invalidate(), 33);
    return () => clearInterval(t);
  }, [ambient]);

  useFrame((_, dt) => {
    const s = look.tick(Math.min(dt, 0.1), ambient);
    if (sky.current) sky.current.intensity = 0.95 + s.day * 1.35;
    if (sun.current) sun.current.intensity = 0.25 + s.day * 1.8;
    if (lamp.current) lamp.current.intensity = 7 * s.lamp * (1 - s.day * 0.9);
    if (s.moving) invalidate();
  });

  // The town's light is baked, so the avatar borrows the nearest lamp.
  const moved = useCallback(
    (x: number, z: number) => {
      const y = townHeight(x, z);
      look.setPlayer(x, y, z);
      let best = Infinity;
      for (const l of TOWN_LAMPS) {
        const d = Math.hypot(l.p[0] - x, l.p[1] - y - 1, l.p[2] - z);
        if (d >= best) continue;
        best = d;
        lamp.current?.position.set(...l.p);
      }
      onMove(x, z);
    },
    [look, onMove],
  );

  return (
    <>
      <TownCamera rig={rig} look={look} height={townHeight} />
      <hemisphereLight ref={sky} args={['#C9D3EE', '#8A7566', 0.95]} />
      <directionalLight ref={sun} position={[5, 8.5, 10]} color="#FFE9CF" intensity={0.25} />
      <pointLight ref={lamp} color="#FFB468" distance={9} decay={1.4} />
      <Suspense fallback={null}>
        <TownSquare look={look} onFloor={onFloor} onSpot={onSpot} />
        <WorldAvatar place={PLACES.square} start={start} speed={2.6} goal={goal} outfitId={outfitId} ambient={ambient} phone={phone} onArrive={onArrive} onMove={moved} />
        <Ready onReady={onReady} />
      </Suspense>
      {onSample && <PerfProbe onSample={onSample} />}
    </>
  );
}
