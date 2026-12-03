// The home room: baked model, window view, lamp halos, dust, and the invisible
// boxes that make furniture tappable.
import { useEffect, useMemo, useRef } from 'react';
import { BufferGeometry, Float32BufferAttribute, type Mesh, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { ASSETS } from '../assets/manifest';
import { HOME, LAMPS, SPOTS, WINDOW, type Lamp, type SpotId } from '../core/homeLayout';
import { useFrame, useLoader, type ThreeEvent } from './fiber';
import { SCREEN_RIGHT, SCREEN_UP, type RoomLook } from './roomLook';

/** Soft glow quads for a place's lamps. */
export function haloGeometry(lamps: Lamp[], fairyLights = false) {
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const quad = (p: readonly number[], size: number, c: readonly number[]) => {
    const n = pos.length / 3;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const v = new Vector3(p[0], p[1], p[2]).addScaledVector(SCREEN_RIGHT, a * size).addScaledVector(SCREEN_UP, b * size);
      pos.push(v.x, v.y, v.z);
      uv.push((a + 1) / 2, (b + 1) / 2);
      col.push(c[0], c[1], c[2]);
    }
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  for (const l of lamps) quad(l.p, l.halo, l.color);
  // Fairy lights follow the same curve as the model.
  for (let i = 1; fairyLights && i <= 48; i += 3) {
    const t = i / 48;
    quad([-2.45, 2.525 - 0.2 * Math.abs(Math.sin(t * Math.PI * 4)), -0.35 + t * 2.75], 0.17, [1, 0.62, 0.26]);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

function moteGeometry() {
  const p: number[] = [];
  for (let i = 0; i < 46; i++) {
    const r = (k: number) => (Math.abs(Math.sin((i + 1) * k) * 4375.85) % 1) - 0.5;
    p.push(r(12.9) * 4.4, 1.3 + r(78.2) * 2, r(37.7) * 4.4);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  return g;
}

interface Props {
  look: RoomLook;
  ambient: boolean;
  onFloor: (x: number, z: number) => void;
  onSpot: (id: SpotId) => void;
}

export function HomeRoom({ look, ambient, onFloor, onSpot }: Props) {
  // The native fiber entry patches three's loaders to resolve bundled module ids.
  const gltf = useLoader(GLTFLoader, ASSETS.home_room.source as unknown as string);
  const geo = useMemo(() => {
    const get = (name: string) => (gltf.scene.getObjectByName(name) as Mesh).geometry;
    return { room: get('room'), walls: get('walls'), cat: get('cat'), halo: haloGeometry(LAMPS, true), motes: moteGeometry() };
  }, [gltf]);
  const cat = useRef<Mesh>(null);
  const t = useRef(0);

  useEffect(
    () => () => {
      geo.halo.dispose();
      geo.motes.dispose();
    },
    [geo],
  );

  useFrame((_, dt) => {
    if (!ambient || !cat.current) return;
    t.current += Math.min(dt, 0.05);
    cat.current.scale.y = 1 + 0.035 * Math.sin(t.current * 1.9);
  });

  const tapSpot = (id: SpotId) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSpot(id);
  };

  const { x, halfWidth: w, sill, spring } = WINDOW;
  const top = spring + w;
  return (
    <>
      <mesh material={look.backdrop} frustumCulled={false} renderOrder={-10}>
        <planeGeometry args={[2, 2]} />
      </mesh>
      <mesh geometry={geo.room} material={look.room} />
      <mesh geometry={geo.walls} material={look.walls} />
      <mesh ref={cat} geometry={geo.cat} material={look.room} position={[1.3, 0.02, 0.52]} />
      <mesh material={look.view} position={[x, (sill + top) / 2, -HOME.size / 2 - 0.045]}>
        <planeGeometry args={[2 * w + 0.14, top - sill + 0.14]} />
      </mesh>
      <mesh geometry={geo.halo} material={look.halo} renderOrder={10} />
      <points geometry={geo.motes} material={look.motes} renderOrder={11} />

      {/* Tap targets. Hidden meshes are still hit-tested. */}
      <mesh
        visible={false}
        rotation-x={-Math.PI / 2}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          onFloor(e.point.x, e.point.z);
        }}>
        <planeGeometry args={[HOME.size, HOME.size]} />
      </mesh>
      {SPOTS.map((s) => (
        <mesh key={s.id} visible={false} position={s.hit.center} onClick={tapSpot(s.id)}>
          <boxGeometry args={s.hit.size} />
        </mesh>
      ))}
    </>
  );
}
