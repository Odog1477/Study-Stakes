// Street-level-ish perspective camera. It follows the player and never turns,
// because faces pointing away from this direction are not in the model.
import { useEffect, useRef } from 'react';
import { MathUtils, PerspectiveCamera, Vector3 } from 'three';

import { useFrame, useThree } from './fiber';
import type { CameraRig } from './IsoCamera';
import type { TownLook } from './townLook';

const PITCH = MathUtils.degToRad(20);
const FOV = 36;
/** Distance to the player at zoom 1. */
const DISTANCE = 31;
/** How far below the middle of the screen the player stands, as a share of its height. */
const LOW = 0.13;

const BACK = new Vector3(Math.cos(PITCH) * Math.SQRT1_2, Math.sin(PITCH), Math.cos(PITCH) * Math.SQRT1_2);
const UP = new Vector3(-Math.sin(PITCH) * Math.SQRT1_2, Math.cos(PITCH), -Math.sin(PITCH) * Math.SQRT1_2);

interface Props {
  rig: CameraRig;
  look: TownLook;
  height: (x: number, z: number) => number;
}

export function TownCamera({ rig, look, height }: Props) {
  const set = useThree((s) => s.set);
  const get = useThree((s) => s.get);
  const view = useRef({ x: 0, y: 0, z: 0, d: 0, lift: 0, placed: false });

  useEffect(() => {
    const before = get().camera;
    set({ camera: new PerspectiveCamera(FOV, 1, 1, 220) });
    return () => set({ camera: before });
  }, [get, set]);

  useFrame((state, dt) => {
    const v = view.current;
    const to = { x: rig.panX, y: height(rig.panX, rig.panZ) + 0.8, z: rig.panZ, d: DISTANCE / rig.zoom, lift: rig.lift };
    const k = v.placed ? 1 - Math.exp(-Math.min(dt, 0.1) * rig.ease) : 1;
    v.placed = true;
    let left = 0;
    for (const key of ['x', 'y', 'z', 'd', 'lift'] as const) {
      const gap = to[key] - v[key];
      v[key] += gap * k;
      left = Math.max(left, Math.abs(gap) * (key === 'lift' ? 0.01 : 1));
    }

    const cam = state.camera as PerspectiveCamera;
    if (!cam.isPerspectiveCamera) return;
    const { width, height: h } = state.size;
    const perPixel = (2 * v.d * Math.tan(MathUtils.degToRad(FOV / 2))) / h;
    cam.position.set(v.x, v.y, v.z).addScaledVector(UP, -v.lift * perPixel).addScaledVector(BACK, v.d);
    cam.quaternion.setFromRotationMatrix(cam.matrix.lookAt(BACK, ORIGIN, Y));
    cam.aspect = width / h;
    // Shift the lens rather than the camera, so more skyline shows above the player.
    cam.setViewOffset(width, h, 0, -LOW * h, width, h);
    look.setFocus(v.d);
    if (left > 0.003) state.invalidate();
  });

  return null;
}

const ORIGIN = new Vector3();
const Y = new Vector3(0, 1, 0);
