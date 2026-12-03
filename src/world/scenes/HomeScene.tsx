// The home environment: room, avatar, camera and the few real-time lights that
// only the avatar needs (the room's own lighting is baked). No Supabase here.
import { Suspense, useEffect, useRef } from 'react';
import type { DirectionalLight, HemisphereLight, PointLight } from 'three';

import { LAMPS, type SpotId } from '../core/homeLayout';
import { invalidate, useFrame } from '../render/fiber';
import { WorldAvatar, type Goal } from '../render/WorldAvatar';
import { HomeRoom } from '../render/HomeRoom';
import { IsoCamera, type CameraRig } from '../render/IsoCamera';
import { PerfProbe, type PerfSample } from '../render/PerfProbe';
import type { RoomLook } from '../render/roomLook';

interface Props {
  rig: CameraRig;
  look: RoomLook;
  goal: Goal;
  outfitId?: string;
  /** Idle motion (breathing, rain, dust). Off when reduced motion is on or the screen is hidden. */
  ambient: boolean;
  onFloor: (x: number, z: number) => void;
  onSpot: (id: SpotId) => void;
  onArrive: (spot: SpotId | null) => void;
  onReady: () => void;
  onSample?: (s: PerfSample) => void;
  insetTop: number;
  insetBottom: number;
  phone?: boolean;
}

const FIT_WIDTH = 7.55;

export function Ready({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    onReady();
    invalidate();
  }, [onReady]);
  return null;
}

/** Eases time of day, and keeps idle motion at about 30 fps instead of 60 to save battery. */
function Atmosphere({ look, ambient }: { look: RoomLook; ambient: boolean }) {
  const sky = useRef<HemisphereLight>(null);
  const key = useRef<DirectionalLight>(null);
  const floorLamp = useRef<PointLight>(null);
  const bedLamp = useRef<PointLight>(null);

  useEffect(() => {
    if (!ambient) return;
    const t = setInterval(() => invalidate(), 33);
    return () => clearInterval(t);
  }, [ambient]);

  useFrame((_, rawDt) => {
    const { day, lamp, moving } = look.tick(Math.min(rawDt, 0.1), ambient);
    const warm = lamp * (1 - day * 0.8);
    if (sky.current) sky.current.intensity = 0.35 + lamp * (1 - day) * 0.8 + day * 2.25;
    if (key.current) key.current.intensity = 0.25 + lamp * (1 - day) * 0.45 + day * 1.35;
    if (floorLamp.current) floorLamp.current.intensity = 6.5 * warm;
    if (bedLamp.current) bedLamp.current.intensity = 3.5 * warm;
    if (moving) invalidate();
  });

  return (
    <>
      <hemisphereLight ref={sky} args={['#FFF1DC', '#A8744E', 1.15]} />
      <directionalLight ref={key} position={[3, 6, 5]} color="#FFE3BF" intensity={0.35} />
      <pointLight ref={floorLamp} position={[LAMPS[1].p[0], 1.35, LAMPS[1].p[2] + 0.3]} color="#FFB065" distance={6} decay={1.6} />
      <pointLight ref={bedLamp} position={LAMPS[0].p} color="#FFA85C" distance={5} decay={1.6} />
    </>
  );
}

export function HomeScene({ rig, look, goal, outfitId, ambient, onFloor, onSpot, onArrive, onReady, onSample, insetTop, insetBottom, phone }: Props) {
  return (
    <>
      <IsoCamera rig={rig} fitWidth={FIT_WIDTH} targetY={0.72} insetTop={insetTop} insetBottom={insetBottom} />
      <Atmosphere look={look} ambient={ambient} />
      <Suspense fallback={null}>
        <HomeRoom look={look} ambient={ambient} onFloor={onFloor} onSpot={onSpot} />
        <WorldAvatar goal={goal} outfitId={outfitId} ambient={ambient} phone={phone} onArrive={(s) => onArrive(s as SpotId | null)} />
        <Ready onReady={onReady} />
      </Suspense>
      {onSample && <PerfProbe onSample={onSample} />}
    </>
  );
}
