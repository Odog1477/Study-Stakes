// The town square: baked model, lamp halos, dust, and tap targets.
import { useEffect, useMemo } from 'react';
import type { Mesh } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { ASSETS } from '../assets/manifest';
import { TOWN, TOWN_LAMPS, TOWN_SPOTS, type TownSpotId } from '../core/townLayout';
import { useLoader, type ThreeEvent } from './fiber';
import { haloGeometry } from './HomeRoom';
import type { RoomLook } from './roomLook';

interface Props {
  look: RoomLook;
  onFloor: (x: number, z: number) => void;
  onSpot: (id: TownSpotId) => void;
}

const PARTS = ['ground', 'room', 'nature'];

export function TownSquare({ look, onFloor, onSpot }: Props) {
  const gltf = useLoader(GLTFLoader, ASSETS.town_square.source as unknown as string);
  const parts = useMemo(() => PARTS.map((name) => (gltf.scene.getObjectByName(name) as Mesh).geometry), [gltf]);
  const halo = useMemo(() => haloGeometry(TOWN_LAMPS), []);
  useEffect(() => () => halo.dispose(), [halo]);

  return (
    <>
      <mesh material={look.backdrop} frustumCulled={false} renderOrder={-10}>
        <planeGeometry args={[2, 2]} />
      </mesh>
      {parts.map((g, i) => (
        <mesh key={PARTS[i]} geometry={g} material={look.room} />
      ))}
      <mesh geometry={halo} material={look.halo} renderOrder={10} />

      {/* Tap targets. Hidden meshes are still hit-tested. */}
      <mesh
        visible={false}
        rotation-x={-Math.PI / 2}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          onFloor(e.point.x, e.point.z);
        }}>
        <circleGeometry args={[TOWN.island, 24]} />
      </mesh>
      {TOWN_SPOTS.map((s) => (
        <mesh
          key={s.id}
          visible={false}
          position={s.hit.center}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation();
            onSpot(s.id);
          }}>
          <boxGeometry args={s.hit.size} />
        </mesh>
      ))}
    </>
  );
}
