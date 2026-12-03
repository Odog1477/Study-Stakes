// Geometry for the avatar placeholder: a small stylised figure made of merged,
// vertex-coloured pieces, one geometry per moving part. Faces +z, feet at y = 0.
import {
  BufferGeometry,
  CapsuleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  Float32BufferAttribute,
  LatheGeometry,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type V3 = [number, number, number];
interface Piece {
  g: BufferGeometry;
  c: string;
  p?: V3;
  r?: V3;
  s?: V3;
}

function build(pieces: Piece[]) {
  const parts = pieces.map(({ g, c, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] }) => {
    const q = g.index ? g.toNonIndexed() : g;
    q.deleteAttribute('uv');
    q.applyMatrix4(new Matrix4().compose(new Vector3(...p), new Quaternion().setFromEuler(new Euler(...r)), new Vector3(...s)));
    const col = new Color(c);
    const n = q.attributes.position.count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3);
    q.setAttribute('color', new Float32BufferAttribute(a, 3));
    return q;
  });
  const out = mergeGeometries(parts) ?? new BufferGeometry();
  parts.forEach((q) => q.dispose());
  return out;
}

const ball = (r = 1, n = 12) => new SphereGeometry(r, n, Math.round(n * 0.7));
const SKIN = '#F4CBA8';
const HAIR = '#6B432C';
const HAIR_LIGHT = '#7A4F35';

/** Colours follow the outfits in the shop (src/lib/cosmetics.ts). */
const OUTFIT: Record<string, { top: string; trim: string; legs: string; shoes: string }> = {
  hoodie: { top: '#D29A4C', trim: '#F3E3C8', legs: '#4A5568', shoes: '#F3E7D3' },
  beanie: { top: '#7F9F76', trim: '#F3E3C8', legs: '#6B4A33', shoes: '#C9785B' },
  wizard: { top: '#6E619A', trim: '#E7B75F', legs: '#3F3960', shoes: '#4E3424' },
  astro: { top: '#E9E5DC', trim: '#C9785B', legs: '#DAD5CA', shoes: '#8C94A0' },
};

export function makeAvatar(outfitId: string) {
  const o = OUTFIT[outfitId] ?? OUTFIT.hoodie;
  const profile = [[0, 0], [0.16, 0], [0.19, 0.03], [0.185, 0.16], [0.15, 0.32], [0.09, 0.39], [0, 0.4]];
  const torso: Piece[] = [
    { g: new LatheGeometry(profile.map((p) => new Vector2(p[0], p[1])), 24), c: o.top, p: [0, 0.33, 0] },
    { g: new TorusGeometry(0.178, 0.02, 8, 24), c: o.trim, p: [0, 0.355, 0], r: [Math.PI / 2, 0, 0] },
    { g: new TorusGeometry(0.1, 0.042, 8, 20), c: o.top, p: [0, 0.715, -0.015], r: [Math.PI / 2 - 0.15, 0, 0] },
    { g: ball(), c: o.trim, p: [0, 0.46, 0.15], s: [0.09, 0.055, 0.035] },
  ];
  if (outfitId === 'wizard') torso.push({ g: new CylinderGeometry(0.17, 0.25, 0.22, 24, 1, true), c: o.top, p: [0, 0.27, 0] });
  if (outfitId === 'astro') torso.push({ g: ball(), c: '#B9BEC6', p: [0, 0.55, -0.17], s: [0.13, 0.16, 0.07] });

  const head: Piece[] = [
    { g: ball(1, 24), c: SKIN, s: [0.262, 0.248, 0.25] },
    { g: ball(), c: SKIN, p: [0.255, -0.03, 0], s: [0.04, 0.055, 0.035] },
    { g: ball(), c: SKIN, p: [-0.255, -0.03, 0], s: [0.04, 0.055, 0.035] },
    { g: ball(), c: '#E59C84', p: [0.15, -0.085, 0.193], r: [0, 0.6, 0], s: [0.042, 0.026, 0.012] },
    { g: ball(), c: '#E59C84', p: [-0.15, -0.085, 0.193], r: [0, -0.6, 0], s: [0.042, 0.026, 0.012] },
    { g: new TorusGeometry(0.036, 0.009, 6, 14, Math.PI), c: '#8A4B3C', p: [0, -0.098, 0.24], r: [0, 0, Math.PI] },
    { g: new CapsuleGeometry(0.0085, 0.045, 4, 8), c: HAIR, p: [0.095, 0.062, 0.232], r: [0, 0.3, 1.4] },
    { g: new CapsuleGeometry(0.0085, 0.045, 4, 8), c: HAIR, p: [-0.095, 0.062, 0.232], r: [0, -0.3, -1.4] },
    // Hair: a cap tilted back, then overlapping locks for the fringe and nape.
    { g: new SphereGeometry(1, 26, 14, 0, Math.PI * 2, 0, Math.PI * 0.53), c: HAIR, p: [0, 0.016, -0.02], r: [-0.62, 0, 0], s: [0.285, 0.28, 0.28] },
  ];
  // Side-swept fringe: longer locks fall from a parting on one side.
  const locks: [number, number, number, number, number][] = [
    [0.5, 0.205, 0.95, 0.1, 0.055],
    [0.18, 0.2, 1.1, 0.13, 0.06],
    [-0.16, 0.175, 1.0, 0.14, 0.062],
    [-0.52, 0.14, 0.75, 0.13, 0.06],
    [-0.9, 0.09, 0.4, 0.12, 0.06],
    [0.92, 0.12, -0.45, 0.12, 0.058],
  ];
  const hat = outfitId === 'beanie' || outfitId === 'wizard';
  locks.forEach(([a, high, tilt, long, wid], i) => {
    // Under a hat only the ends of the fringe show.
    const y = hat ? Math.min(high, 0.075) : high;
    const len = hat ? 0.06 : long;
    const r = Math.sqrt(1 - (y / 0.275) ** 2) * 0.262;
    head.push({ g: ball(), c: i % 2 ? HAIR : HAIR_LIGHT, p: [Math.sin(a) * r, y, Math.cos(a) * r], r: [-0.35, a, -tilt], s: [wid, len, 0.042] });
  });
  if (!hat) head.push({ g: ball(), c: HAIR_LIGHT, p: [0.04, 0.285, -0.04], r: [0.5, 0, -0.7], s: [0.035, 0.085, 0.035] });
  for (let i = 0; i < 7; i++) {
    const a = Math.PI - 1.35 + i * 0.45;
    head.push({ g: ball(), c: i % 2 ? HAIR : HAIR_LIGHT, p: [Math.sin(a) * 0.215, -0.09, Math.cos(a) * 0.2], s: [0.085, 0.115, 0.08] });
  }
  if (outfitId === 'beanie') {
    head.push(
      { g: new SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), c: '#C9785B', p: [0, 0.09, -0.035], r: [-0.22, 0, 0], s: [0.305, 0.265, 0.305] },
      { g: new TorusGeometry(0.292, 0.036, 8, 28), c: '#F3E3C8', p: [0, 0.1, -0.03], r: [Math.PI / 2 - 0.22, 0, 0] },
      { g: ball(0.062), c: '#F3E3C8', p: [0, 0.355, -0.095] },
    );
  } else if (outfitId === 'wizard') {
    head.push(
      { g: new CylinderGeometry(0.4, 0.42, 0.022, 30), c: '#6E619A', p: [0, 0.145, -0.04], r: [-0.18, 0, 0] },
      { g: new ConeGeometry(0.25, 0.5, 24), c: '#6E619A', p: [0, 0.385, -0.085], r: [-0.18, 0, 0.08] },
      { g: new TorusGeometry(0.235, 0.022, 8, 26), c: '#E7B75F', p: [0, 0.18, -0.045], r: [Math.PI / 2 - 0.18, 0, 0] },
    );
  } else if (outfitId === 'astro') {
    head.push({ g: new TorusGeometry(0.2, 0.045, 10, 28), c: '#B9BEC6', p: [0, -0.215, 0], r: [Math.PI / 2, 0, 0] });
  }

  const arm = (side: number) =>
    build([
      { g: new CapsuleGeometry(0.055, 0.17, 6, 14), c: o.top, p: [side * 0.015, -0.11, 0] },
      { g: new TorusGeometry(0.045, 0.016, 6, 14), c: o.trim, p: [side * 0.015, -0.21, 0], r: [Math.PI / 2, 0, 0] },
      { g: ball(0.05), c: SKIN, p: [side * 0.015, -0.25, 0] },
    ]);
  const leg = () =>
    build([
      { g: new CapsuleGeometry(0.073, 0.17, 6, 14), c: o.legs, p: [0, -0.12, 0] },
      { g: ball(), c: o.shoes, p: [0, -0.3, 0.03], s: [0.08, 0.06, 0.115] },
    ]);
  const eye = (side: number): Piece[] => [
    { g: ball(), c: '#34231D', p: [side * 0.095, 0, 0], r: [0, side * 0.32, 0], s: [0.03, 0.042, 0.014] },
    { g: ball(), c: '#FFFFFF', p: [side * 0.095 + 0.009, 0.015, 0.013], s: [0.0105, 0.0125, 0.006] },
  ];
  return {
    torso: build(torso),
    head: build(head),
    armL: arm(1),
    armR: arm(-1),
    legL: leg(),
    legR: leg(),
    eyes: build([...eye(1), ...eye(-1)]),
  };
}
