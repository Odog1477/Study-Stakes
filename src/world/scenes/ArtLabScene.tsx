// Developer-only test of two things the next town depends on:
//   1. a street corner modelled and lit in Blender (tools/blender/bake_slice.py)
//   2. animated people on a shared skeleton (tools/blender/rig_test.py)
// Only three.js's built-in materials are used, so nothing here blocks a later change of renderer.
import { Suspense, useEffect, useMemo } from 'react';
import {
  AnimationMixer, BackSide, BufferAttribute, Color, DoubleSide, MathUtils, Mesh, MeshBasicMaterial, MeshLambertMaterial,
  PerspectiveCamera, RepeatWrapping, SphereGeometry, SRGBColorSpace, Texture, TextureLoader, Vector3, type BufferGeometry, type Object3D,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

import { ART_LAB, TILE_SIZE } from '../assets/artLab';
import { useFrame, useLoader, useThree } from '../render/fiber';
import { PerfProbe, type PerfSample } from '../render/PerfProbe';

export type ArtMood = 'golden' | 'night';
export type ArtView = 'street' | 'people';
export type ArtClip = 'walk' | 'idle' | 'sit';
/** made: clips keyed by hand in rig_test.py. library: CC0 clips retargeted onto the same rig. */
export type ArtMotion = 'made' | 'library';

/** Brightest values the baked files can hold. Same numbers as in bake_slice.py. */
const LIGHT: Record<ArtMood, number> = { golden: 2.5, night: 1.2 };
const DETAIL = 6;
const SKY: Record<ArtMood, { low: string; high: string; fog: string; sun: string; power: number; fill: string }> = {
  golden: { low: '#f0b98a', high: '#6f86b4', fog: '#e3b893', sun: '#ffb27a', power: 3.2, fill: '#b9a7b8' },
  night: { low: '#3c4878', high: '#10162f', fog: '#2a3459', sun: '#ffb366', power: 1.3, fill: '#55659c' },
};

/** Where the test camera is. The screen's gestures call these methods. */
export class OrbitView {
  yaw = 0;
  pitch = 0;
  distance = 0;
  constructor() {
    this.reset('street');
  }
  reset(view: ArtView) {
    this.yaw = view === 'street' ? -49.5 : 25;
    this.pitch = view === 'street' ? 19 : 9;
    this.distance = view === 'street' ? 12.5 : 9;
  }
  turn(dx: number, dy: number) {
    this.yaw -= dx * 0.35;
    this.pitch = MathUtils.clamp(this.pitch + dy * 0.2, 2, 60);
  }
  zoom(k: number) {
    this.distance = MathUtils.clamp(this.distance * k, 1.2, 24);
  }
}

/** The player's spot in the street, in glTF axes, and the direction they walk. */
const SPOT = new Vector3(-19.9, 5.62, 1.95);
const AHEAD = new Vector3(-0.76, 0.11, -0.65);

function Camera({ orbit, view }: { orbit: OrbitView; view: ArtView }) {
  const set = useThree((s) => s.set);
  const get = useThree((s) => s.get);
  useEffect(() => {
    const before = get().camera;
    set({ camera: new PerspectiveCamera(46, 1, 0.1, 300) });
    return () => set({ camera: before });
  }, [get, set]);
  useFrame((state) => {
    const cam = state.camera as PerspectiveCamera;
    if (!cam.isPerspectiveCamera) return;
    const t = view === 'street' ? SPOT : ORIGIN;
    const y = t.y + (view === 'street' ? 1.5 : 0.95);
    const a = MathUtils.degToRad(orbit.yaw);
    const p = MathUtils.degToRad(orbit.pitch);
    cam.position.set(t.x - Math.sin(a) * Math.cos(p) * orbit.distance, y + Math.sin(p) * orbit.distance, t.z + Math.cos(a) * Math.cos(p) * orbit.distance);
    cam.lookAt(t.x, y, t.z);
    cam.aspect = state.size.width / state.size.height;
    if (view === 'street') cam.setViewOffset(state.size.width, state.size.height, 0, -0.13 * state.size.height, state.size.width, state.size.height);
    else cam.clearViewOffset();
    cam.updateProjectionMatrix();
  });
  return null;
}

function Sky({ mood }: { mood: ArtMood }) {
  const geometry = useMemo(() => {
    const g = new SphereGeometry(220, 16, 12);
    const p = g.getAttribute('position');
    const low = new Color(SKY[mood].low);
    const high = new Color(SKY[mood].high);
    const out = new Float32Array(p.count * 3);
    const c = new Color();
    for (let i = 0; i < p.count; i++) c.copy(low).lerp(high, MathUtils.clamp(p.getY(i) / 120, 0, 1)).toArray(out, i * 3);
    g.setAttribute('color', new BufferAttribute(out, 3));
    return g;
  }, [mood]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial vertexColors side={BackSide} fog={false} />
    </mesh>
  );
}

function prepare(t: Texture, tile?: [number, number]) {
  t.colorSpace = SRGBColorSpace;
  t.flipY = false; // glTF's convention
  if (tile) {
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(1 / tile[0], 1 / tile[1]);
    t.anisotropy = 4;
  } else {
    t.channel = 1;
  }
  t.needsUpdate = true;
  return t;
}

const TILE_NAMES = Object.keys(ART_LAB.tiles);

function Corner({ mood }: { mood: ArtMood }) {
  const gltf = useLoader(GLTFLoader, ART_LAB.corner as string);
  const maps = useLoader(TextureLoader, Object.values(ART_LAB.tiles) as string[]);
  const light = useLoader(TextureLoader, ART_LAB.light[mood] as string);

  const scene = useMemo(() => {
    const lit = prepare(light.clone());
    const root = gltf.scene.clone(true);
    root.traverse((o: Object3D) => {
      const m = o as Mesh;
      if (!m.isMesh) return;
      const name = (Array.isArray(m.material) ? m.material[0] : m.material).name;
      const i = TILE_NAMES.indexOf(name);
      if (i >= 0) {
        const kind = name.split('_')[1] as keyof typeof TILE_SIZE;
        m.material = new MeshBasicMaterial({ map: prepare(maps[i].clone(), TILE_SIZE[kind]), lightMap: lit, lightMapIntensity: LIGHT[mood] * Math.PI });
        // The walls carry no colour of their own.
        m.geometry.deleteAttribute('color');
      } else {
        const g = m.geometry.clone() as BufferGeometry;
        if (mood === 'night' && g.getAttribute('color_1')) g.setAttribute('color', g.getAttribute('color_1'));
        m.geometry = g;
        m.material = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, color: new Color().setScalar(DETAIL) });
      }
    });
    return root;
  }, [gltf, maps, light, mood]);

  return <primitive object={scene} />;
}

interface PeopleProps {
  count: number;
  clip: ArtClip;
  motion: ArtMotion;
  outfit: 'jacket' | 'coat' | 'mixed';
  inStreet: boolean;
}

function People({ count, clip, motion, outfit, inStreet }: PeopleProps) {
  const gltf = useLoader(GLTFLoader, (motion === 'library' ? ART_LAB.library : ART_LAB.person) as string);
  const people = useMemo(() => {
    const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
    return Array.from({ length: count }, (_, i) => {
      const root = clone(gltf.scene);
      const coat = outfit === 'coat' || (outfit === 'mixed' && i % 2 === 1);
      root.traverse((o: Object3D) => {
        if (o.name.startsWith('jacket')) o.visible = !coat;
        if (o.name.startsWith('coat')) o.visible = coat;
        const m = o as Mesh;
        if (!m.isMesh) return;
        m.material = material;
        m.frustumCulled = false;
      });
      const mixer = new AnimationMixer(root);
      const anim = gltf.animations.find((a) => a.name === clip);
      if (anim) {
        mixer.clipAction(anim).play();
        mixer.update(i * 0.37);
      }
      return { root, mixer };
    });
  }, [gltf, count, clip, outfit]);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    people.forEach(({ root, mixer }, i) => {
      mixer.update(Math.min(dt, 0.1));
      if (inStreet) {
        const d = clip === 'walk' ? ((t * 0.95 + i * 1.7) % 7) - 2.5 : 0;
        const side = count > 1 ? ((i % 3) - 1) * 0.9 : 0;
        root.position.set(SPOT.x + AHEAD.x * d - AHEAD.z * side, SPOT.y + AHEAD.y * d, SPOT.z + AHEAD.z * d + AHEAD.x * side);
        root.rotation.y = Math.atan2(AHEAD.x, AHEAD.z);
      } else if (clip === 'walk' && count > 1) {
        const a = (i / count) * Math.PI * 2 + t * 0.45;
        root.position.set(Math.cos(a) * 2.1, 0, Math.sin(a) * 2.1);
        root.rotation.y = -a + Math.PI;
      } else {
        const row = Math.ceil(Math.sqrt(count));
        root.position.set(((i % row) - (row - 1) / 2) * 0.95, 0, (Math.floor(i / row) - (row - 1) / 2) * -0.95);
        root.rotation.y = 0;
      }
    });
  });

  return (
    <group>
      {people.map(({ root }, i) => (
        <primitive key={i} object={root} />
      ))}
    </group>
  );
}

function Loaded({ onLoaded }: { onLoaded: () => void }) {
  useEffect(() => {
    onLoaded();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

interface Props extends Omit<PeopleProps, 'inStreet'> {
  orbit: OrbitView;
  view: ArtView;
  mood: ArtMood;
  onSample: (s: PerfSample) => void;
  onLoaded: () => void;
}

export function ArtLabScene({ orbit, view, mood, onSample, onLoaded, ...people }: Props) {
  const sky = SKY[mood];
  return (
    <>
      <Camera orbit={orbit} view={view} />
      <Sky mood={mood} />
      <fog attach="fog" args={[sky.fog, 25, 150]} />
      {/* These two lights only reach the people. The street has its light baked in. */}
      <hemisphereLight args={[sky.fill, '#6a5140', mood === 'night' ? 1.4 : 1.8]} />
      <directionalLight color={sky.sun} intensity={sky.power} position={[6, 3.4, 4]} />
      <Suspense fallback={null}>
        {view === 'street' && <Corner mood={mood} />}
        <People {...people} inStreet={view === 'street'} />
        <Loaded onLoaded={onLoaded} />
      </Suspense>
      <PerfProbe onSample={onSample} />
    </>
  );
}

const ORIGIN = new Vector3();
