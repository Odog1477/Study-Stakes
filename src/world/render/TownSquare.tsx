// The town: baked model in district-sized meshes, lamp halos and tap targets.
import { useEffect, useMemo } from 'react';
import { Mesh } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { ASSETS } from '../assets/manifest';
import { LOW, TOWN_LAMPS, TOWN_SPOTS, townHit, type TownSpotId } from '../core/townLayout';
import { useLoader, type ThreeEvent } from './fiber';
import { haloGeometry } from './HomeRoom';
import type { TownLook } from './townLook';

/** Meshes that can hide the player: the two rows below the upper streets, and trees. */
const IN_FRONT = new Set(['north', 'west', 'trees']);

interface Props {
  look: TownLook;
  onFloor: (x: number, z: number) => void;
  onSpot: (id: TownSpotId) => void;
}

export function TownSquare({ look, onFloor, onSpot }: Props) {
  const gltf = useLoader(GLTFLoader, ASSETS.town_square.source as unknown as string);
  const parts = useMemo(() => gltf.scene.children.filter((c): c is Mesh => c instanceof Mesh), [gltf]);
  const halo = useMemo(() => haloGeometry(TOWN_LAMPS), []);
  useEffect(() => () => halo.dispose(), [halo]);

  return (
    <>
      <mesh material={look.backdrop} frustumCulled={false} renderOrder={-10}>
        <planeGeometry args={[2, 2]} />
      </mesh>
      {parts.map((p) => (
        <mesh key={p.name} geometry={p.geometry} material={IN_FRONT.has(p.name) ? look.seeThrough : look.town} />
      ))}
      <mesh geometry={halo} material={look.halo} renderOrder={10} />

      {/* Tap targets. Hidden meshes are still hit-tested. The plane only supplies the
          ray; townHit works out which level of the town it lands on. */}
      <mesh
        visible={false}
        position-y={LOW - 0.2}
        rotation-x={-Math.PI / 2}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          const hit = townHit(e.ray.origin, e.ray.direction);
          if (hit) onFloor(...hit);
        }}>
        <planeGeometry args={[160, 160]} />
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
