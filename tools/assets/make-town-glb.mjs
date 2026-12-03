// Models the town square in code and bakes assets/world/models/town_square.glb.
// Run: node tools/assets/make-town-glb.mjs   (RAYS=48 for a quick preview)
import * as THREE from 'three';
import { COTTAGE, LIBRARY, POND, POSTS, TOWN, TOWN_LAMPS, TREES } from '../../src/world/core/townLayout.ts';
import { add, at, ball, bake, bush, C, cyl, grain, grid, hash, lathe, noise, pick, pot, rbox, rr, tube, vine } from './bake.mjs';

const { PI, sin, cos, abs, min, max, hypot, floor } = Math;
const N = 'nature', G = 'ground';
const stone = ['#B9AFC0', '#AFA6BA', '#C4B9C2', '#A79FB6', '#C9BDBD'];
const GLASS = '#FFCF8C';

const onPath = (x, z) =>
  hypot(x, z) < 4.15 || (abs(x - 0.5) < 0.85 && z > -5.3 && z < -3) || (abs(z - 0.9) < 0.7 && x > -5.8 && x < -3) || (abs(x - 1.3) < 0.65 && z > 3 && z < 6.4);

// --- island ------------------------------------------------------------------
add(grid(128, 46, (u, v) => {
  const a = -u * PI * 2, r = TOWN.island * v, edge = max(0, (r - 11.4) / 1);
  return [cos(a) * r, -0.02 - edge * edge * 0.35 + (r > 10 ? 0.16 * noise(cos(a) * 6 + 9, sin(a) * 6 + 9) * min(1, r - 10) : 0), sin(a) * r];
}), '#7C9A6A', {
  g: G, thin: true,
  cf: (c, x, _y, z) => {
    const n = noise(x * 0.9 + 40, z * 0.9 + 40), f = noise(x * 5 + 7, z * 5 + 3);
    c.lerp(new THREE.Color(n > 0.5 ? '#8FAE72' : '#64875F'), abs(n - 0.5) * 1.3).multiplyScalar(0.9 + 0.2 * f);
    if (hypot(x, z) < 4.3) c.lerp(new THREE.Color('#8A7F86'), 0.75);
  },
});
// Cliff. Steeper than the camera's downward angle, or it would never be seen.
add(grid(150, 12, (u, v) => {
  const a = u * PI * 2, n = noise(cos(a) * 5 + 20, sin(a) * 5 + 20), depth = 2.2 + 3.4 * n, t = 1 - v;
  const rock = t * 0.9 * noise(cos(a) * 14 + 50, sin(a) * 14 + t * 9 + 50) - t * 0.35;
  return [cos(a) * (12.43 - 2.6 * t * t + rock), -0.2 - depth * t, sin(a) * (12.43 - 2.6 * t * t + rock)];
}), '#8E81A6', { g: G, thin: true, cf: (c, x, y, z) => {
  const a = Math.atan2(z, x), k = noise(a * 9 + 30, y * 3 + 9);
  if (y > -0.42 - 0.5 * noise(a * 22 + 60, 4)) c.set('#6F8F62');
  c.multiplyScalar(0.72 + 0.5 * k);
} });

// Plaza: rings of hand-laid stones around the lantern tree.
for (let i = 0; i < 9; i++) {
  const r0 = 1.28 + i * 0.315, n = Math.round((2 * PI * (r0 + 0.15)) / 0.46), shift = rr(0, 1);
  for (let k = 0; k < n; k++) {
    const a0 = ((k + shift) / n) * PI * 2, a1 = a0 + (PI * 2) / n - 0.035 / r0, h = 0.012 + rr(0, 0.014);
    add(grid(3, 2, (u, v) => { const a = a1 + (a0 - a1) * u, r = r0 + 0.285 * v; return [cos(a) * r, h + 0.012 * sin(u * PI) * sin(v * PI), sin(a) * r]; }), i === 8 ? '#9A8FAE' : i === 4 ? '#D3B9A9' : pick(stone), { g: G, thin: true, occ: false });
  }
}
const slab = (x, z, w, d) => add(grid(3, 3, (u, v) => {
  const px = (u - 0.5) * 2, pz = (0.5 - v) * 2, k = 1 - 0.16 * abs(px * pz);
  return [x + (px * w * k) / 2, 0.012 + 0.014 * (1 - px * px) * (1 - pz * pz), z + (pz * d * k) / 2];
}), pick(stone), { g: G, thin: true, occ: false });
for (let z = -3.95; z > -4.75; z -= 0.42) for (let i = -1; i <= 1; i++) slab(0.5 + i * 0.55 + rr(-0.03, 0.03), z, 0.5, 0.37);
for (let x = -4.2; x > -5.6; x -= 0.42) for (let i = 0; i < 2; i++) slab(x, 0.65 + i * 0.52 + rr(-0.03, 0.03), 0.37, 0.47);
for (let z = 4.3; z < 6.3; z += 0.5) slab(1.3 + rr(-0.12, 0.12), z, 0.78, 0.4);

// Grass tufts and flowers. Cheap, and they break up the lawn.
for (let i = 0; i < 520; i++) {
  const a = rr(0, PI * 2), r = 11.6 * Math.sqrt(rr(0.1, 1)), x = cos(a) * r, z = sin(a) * r;
  if (onPath(x, z) || hypot(x - POND.x, z - POND.z) < POND.r + 0.2 || (abs(x - LIBRARY.x) < 3.4 && z < -5.4 && z > -9.4) || (x < -5.8 && x > -9.2 && abs(z - COTTAGE.z) < 2)) continue;
  const flower = hash(i, 5) < 0.28;
  for (let k = 0; k < 3; k++) {
    const b = k * 2.1 + i, h = rr(0.09, 0.2);
    add(grid(1, 2, (u, v) => [cos(b) * (0.02 + v * v * 0.07) + (u - 0.5) * 0.045 * (1 - v), v * h, sin(b) * (0.02 + v * v * 0.07)]), pick(['#8FB26E', '#6E9560', '#A4C07E']), { g: N, thin: true, occ: false, p: [x, 0, z] });
  }
  if (flower) add(new THREE.OctahedronGeometry(0.045), pick(['#F4E3C6', '#E9A7A0', '#C3B1E6', '#F2C56F']), { g: N, occ: false, p: [x, 0.19, z] });
}

// --- foliage -------------------------------------------------------------------
function puff(p, r, color, light) {
  const g = new THREE.SphereGeometry(1, 16, 11), q = g.attributes.position;
  const id = rr(0, 50);
  for (let i = 0; i < q.count; i++) {
    const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = 0.86 + 0.28 * noise(x * 2.6 + id, y * 2.6 + z * 2.6 + id);
    q.setXYZ(i, x * k, y * k * 0.86, z * k);
  }
  g.computeVertexNormals();
  add(g, color, { g: N, p, s: r, cf: (c, x, y, z) => c.lerp(new THREE.Color(light), max(0, min(1, 0.45 * y + 0.75 * noise(x * 7 + id, y * 7 + z * 7) - 0.1))) });
}
const bark = (c, x, y, z) => c.multiplyScalar(0.8 + 0.4 * noise(x * 24 + z * 24, y * 3));
for (const [x, z, s] of TREES) at([x, 0, z], rr(0, 6), () => {
  const [a, b] = pick([['#4F7F66', '#86B07C'], ['#5B7F8C', '#93B5AE'], ['#5E8A5C', '#A2BF7A']]);
  add(cyl(0.1 * s, 0.2 * s, 1.5 * s, 9, 4), C.walnut, { g: N, p: [0, 0.7 * s, 0], cf: bark });
  puff([0, 2.1 * s, 0], 0.98 * s, a, b);
  for (let i = 0; i < 4; i++) puff([cos(i * 1.57) * 0.62 * s, (1.75 + 0.35 * (i % 2)) * s, sin(i * 1.57) * 0.62 * s], 0.62 * s, a, b);
  puff([0.1 * s, 2.85 * s, 0], 0.6 * s, a, b);
});
for (let i = 0; i < 30; i++) {
  const a = -1.15 + i * 0.135 + rr(-0.04, 0.04), r = rr(10.5, 11.3);
  puff([cos(a) * r, 0.2, sin(a) * r], rr(0.3, 0.55), pick(['#4F7F66', '#5B7F8C', '#5E8A5C']), '#9BBB85');
}

// --- lantern tree -----------------------------------------------------------------
add(tube([[0, 0, 0], [0.08, 0.7, 0.04], [-0.06, 1.5, 0], [0.04, 2.5, 0]], 0.24, 14, 10), '#6B5068', { g: N, cf: bark });
for (let i = 0; i < 6; i++) add(tube([[0, 0.28, 0], [cos(i * 1.05) * 0.3, 0.1, sin(i * 1.05) * 0.3], [cos(i * 1.05) * 0.62, -0.03, sin(i * 1.05) * 0.62]], 0.085, 6, 6), '#6B5068', { g: N, cf: bark });
for (let i = 0; i < 5; i++) {
  const a = i * 1.257 + 0.3, x = cos(a), z = sin(a);
  add(tube([[0, 1.7, 0], [x * 0.5, 2.35, z * 0.5], [x * 1.15, 2.8, z * 1.15]], 0.085, 10, 7), '#6B5068', { g: N, cf: bark });
  puff([x * 1.15, 3.05, z * 1.15], 0.86, '#C98DA8', '#F3C6CB');
  puff([x * 0.7 + 0.1, 3.65, z * 0.7], 0.72, '#B78BBE', '#EFC3D6');
}
puff([0, 4.1, 0], 0.82, '#C98DA8', '#F7D3D2');
// Paper lanterns hang at different heights; more will light with your streak later.
for (let i = 0; i < 13; i++) {
  const a = i * 2.4, r = 0.75 + 0.75 * hash(i, 2), y = 1.75 + 0.6 * hash(i, 7), x = cos(a) * r, z = sin(a) * r;
  add(cyl(0.005, 0.005, 2.9 - y, 4), C.ink, { g: N, p: [x, (2.9 + y) / 2, z], occ: false });
  add(lathe([[0.03, 0], [0.085, 0.03], [0.115, 0.1], [0.085, 0.17], [0.03, 0.2]], 12), pick(['#FFC27A', '#FFD9A0', '#FFAE86']), { g: N, p: [x, y - 0.2, z], glow: 0.62, occ: false });
}
// Round bench.
add(new THREE.TorusGeometry(0.98, 0.15, 6, 48), C.oakL, { p: [0, 0.4, 0], r: [PI / 2, 0, 0], s: [1, 1, 0.2], cf: (c, x, y) => c.multiplyScalar(abs(sin(Math.atan2(y, x) * 12)) < 0.12 ? 0.6 : 1) });
for (let i = 0; i < 8; i++) add(rbox(0.08, 0.38, 0.08, 0.02, 0.4), C.walnut, { p: [cos(i * PI / 4) * 0.98, 0.19, sin(i * PI / 4) * 0.98] });

// --- building kit: facade faces local +z ---------------------------------------------
function roof(w, d, rise, y, color) {
  const half = d / 2, len = hypot(half, rise), tilt = Math.atan2(rise, half), cols = Math.round(w / 0.27), rows = Math.round(len / 0.3);
  for (const e of [1, -1]) {
    add(grid(4, 4, (u, v) => [(u - 0.5) * w * e, y + rise * v - 0.02, e * half * (1 - v)]), color, { thin: true });
    if (e < 0) continue; // the far slope is never seen
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const t0 = r / rows, off = (r % 2) * 0.5, k0 = rr(0.86, 1.1);
      const x = ((k + off) / cols - 0.5) * w;
      if (x + w / cols > w / 2 + 0.16) continue;
      add(grid(3, 2, (u, v) => {
        const s = len * t0 - 0.05 + v * (len / rows + 0.04), lift = 0.02 + 0.035 * sin(u * PI) + 0.035 * (1 - v);
        return [x + u * (w / cols) * 0.97, y + s * sin(tilt) + lift * cos(tilt), half - s * cos(tilt) + lift * sin(tilt)];
      }), color, { thin: true, occ: false, cf: (c, _x, _y, _z) => c.multiplyScalar(k0) });
    }
  }
  add(tube([[-w / 2 - 0.03, y + rise + 0.04, 0], [0, y + rise + 0.04, 0], [w / 2 + 0.03, y + rise + 0.04, 0]], 0.07, 10, 8), color, { cf: (c) => c.multiplyScalar(0.8) });
  for (const e of [1, -1]) for (const s of [1, -1]) add(tube([[e * w / 2, y - 0.02, s * half], [e * w / 2, y + rise / 2, s * half / 2], [e * w / 2, y + rise, 0]], 0.055, 4, 6), C.walnut);
}
function gable(w, d, rise, y, color) {
  for (const e of [1, -1]) add(grid(10, 8, (u, v) => [e * w / 2, y + rise * v, e * (0.5 - u) * d * (1 - v)]), color, { thin: true });
}
function arch(x, y, z, w, h, color, o = {}) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, PI, false);
  add(new THREE.ShapeGeometry(s, 10), color, { p: [x, y, z], ...o });
}
function windowAt(x, y, z, w, h, frame) {
  arch(x, y, z + 0.012, w, h, GLASS, { glow: 0.5, occ: false, cf: (c, _x, py) => c.multiplyScalar(0.72 + 0.4 * (py / h)) });
  const r = w / 2, path = [[x - r, y, z], [x - r, y + h - r, z]];
  for (let i = 1; i < 10; i++) path.push([x - r * cos((PI * i) / 10), y + h - r + r * sin((PI * i) / 10), z]);
  path.push([x + r, y + h - r, z], [x + r, y, z]);
  add(tube(path, 0.045, 26, 6), frame);
  add(rbox(0.03, h - 0.04, 0.03, 0.006, 0.4), frame, { p: [x, y + h / 2, z + 0.025], occ: false });
  for (const k of [0.36, 0.66]) add(rbox(w, 0.028, 0.03, 0.006, 0.4), frame, { p: [x, y + h * k, z + 0.025], occ: false });
  add(rbox(w + 0.2, 0.06, 0.16, 0.02, 0.4), frame, { p: [x, y - 0.03, z + 0.05] });
}
const lantern = (x, y, z) => {
  add(rbox(0.13, 0.19, 0.13, 0.02, 0.4), '#FFD596', { p: [x, y, z], glow: 0.75, occ: false });
  add(new THREE.ConeGeometry(0.13, 0.1, 4), C.ink, { p: [x, y + 0.145, z], r: [0, PI / 4, 0] });
  add(tube([[x, y + 0.18, z], [x, y + 0.28, z - 0.06], [x, y + 0.24, z - 0.3]], 0.014, 8, 5), C.ink);
};
const plaster = (c, x, y, z) => c.multiplyScalar(0.94 + 0.1 * noise((x + z) * 2.6 + 20, y * 2.6 + 20));

// --- library -------------------------------------------------------------------------
at([LIBRARY.x, 0, LIBRARY.z], 0, () => {
  const { width: w, depth: d, wall } = LIBRARY, f = d / 2, roofC = '#7B78AB', trim = '#F1E6D6', wallC = '#D8C7BE';
  add(rbox(w + 0.36, 0.34, d + 0.36, 0.05, 0.3), '#9389A2', { p: [0, 0.15, 0], cf: grain(0, 0.2) });
  add(rbox(w, wall, d, 0.04, 0.2), wallC, { p: [0, 0.3 + wall / 2, 0], cf: plaster });
  add(rbox(w + 0.14, 0.14, d + 0.14, 0.03, 0.3), trim, { p: [0, 0.3 + wall, 0] });
  for (const x of [-3.12, -1.05, 1.05, 3.12]) {
    add(rbox(0.26, wall - 0.1, 0.16, 0.03, 0.22), trim, { p: [x, 0.3 + wall / 2, f + 0.03] });
    add(rbox(0.36, 0.14, 0.24, 0.03, 0.3), trim, { p: [x, 0.4, f + 0.05] });
  }
  for (const z of [-1.2, 1.2]) add(rbox(0.16, wall - 0.1, 0.26, 0.03, 0.22), trim, { p: [w / 2 + 0.02, 0.3 + wall / 2, z] });
  for (const x of [-2.08, 2.08]) windowAt(x, 1.0, f + 0.03, 1.15, 1.85, trim);
  at([w / 2, 0, 0], PI / 2, () => windowAt(0, 1.0, 0.03, 1.2, 1.85, trim));
  roof(w + 0.6, d + 0.6, 1.55, 0.36 + wall, roofC);
  gable(w, d, 1.5 * (d / (d + 0.6)), 0.34 + wall, wallC);
  // Entrance tower.
  at([0, 0, f - 0.35], 0, () => {
    add(rbox(1.75, 4.7, 1.0, 0.04, 0.2), '#E0D0C4', { p: [0, 2.6, 0], cf: plaster });
    add(rbox(1.95, 0.13, 1.18, 0.03, 0.3), trim, { p: [0, 3.5, 0] });
    add(rbox(1.98, 0.15, 1.22, 0.03, 0.3), trim, { p: [0, 4.98, 0] });
    add(new THREE.ConeGeometry(1.55, 1.5, 4, 8), roofC, { p: [0, 5.8, 0], r: [0, PI / 4, 0], s: [1, 1, 0.68], cf: (c, _x, y) => c.multiplyScalar(0.82 + 0.3 * abs(sin(y * 13))) });
    add(ball(0.09, 10), C.gold, { p: [0, 6.6, 0] });
    add(new THREE.CircleGeometry(0.46, 28), '#FFE2AE', { p: [0, 4.22, 0.515], glow: 0.5, occ: false });
    add(new THREE.TorusGeometry(0.48, 0.05, 8, 32), C.brass, { p: [0, 4.22, 0.52] });
    for (let i = 0; i < 12; i++) add(rbox(0.025, 0.07, 0.015, 0.004, 1), C.ink, { p: [sin(i * PI / 6) * 0.38, 4.22 + cos(i * PI / 6) * 0.38, 0.53], r: [0, 0, -i * PI / 6], occ: false });
    add(rbox(0.035, 0.3, 0.015, 0.004, 1), C.ink, { p: [0.05, 4.34, 0.535], r: [0, 0, -0.45], occ: false });
    add(rbox(0.035, 0.22, 0.015, 0.004, 1), C.ink, { p: [-0.09, 4.2, 0.535], r: [0, 0, 1.35], occ: false });
    arch(0, 0.32, 0.515, 1.22, 2.15, trim, {});
    arch(0, 0.32, 0.525, 1.04, 2.04, '#6E4A48', { cf: (c, x) => { if (abs(x) < 0.02) c.multiplyScalar(0.5); } });
    for (const e of [-1, 1]) {
      arch(e * 0.26, 1.1, 0.535, 0.34, 0.8, GLASS, { glow: 0.5, occ: false });
      add(ball(0.035, 8), C.gold, { p: [e * 0.07, 1.2, 0.56] });
    }
    // Open-book sign above the door.
    for (const e of [-1, 1]) add(grid(8, 4, (u, v) => [e * u * 0.42, 2.82 + 0.06 * sin(u * PI) + (v - 0.5) * 0.36, 0.6 + 0.05 * sin(u * PI)]), '#FBF1DC', { thin: true, cf: (c, x, y) => { if (abs(x) > 0.06 && abs(x) < 0.36 && sin(y * 62) > 0.6) c.multiplyScalar(0.75); } });
    add(rbox(0.94, 0.45, 0.06, 0.02, 0.3), C.clay, { p: [0, 2.82, 0.555] });
    for (let i = 0; i < 3; i++) add(rbox(2.2 - i * 0.25, 0.11, 0.3, 0.025, 0.3), '#A79DB2', { p: [0, 0.055 + i * 0.1, 1.3 - i * 0.26] });
    lantern(-0.85, 1.5, 0.82); lantern(0.85, 1.5, 0.82);
  });
  for (const x of [-1.55, 1.55]) at([x, 0, f + 0.75], 0, () => { pot(0.24, 0.36, C.clay); puff([0, 0.66, 0], 0.36, '#4F7F66', '#9BBB85'); });
  for (const x of [-2.9, -2.6, 2.75]) vine(x, 3.25, f + 0.16, rr(1.0, 1.9), [0, 1]);
  for (let i = 0; i < 6; i++) vine(w / 2 + 0.12, 3.2, 1.6 - i * 0.16, rr(0.7, 2.0), [1, 0]);
});

// --- home cottage ------------------------------------------------------------------------
at([COTTAGE.x, 0, COTTAGE.z], PI / 2, () => {
  const { width: w, depth: d, wall } = COTTAGE, f = d / 2, roofC = '#B8736B', trim = '#F4E9D8', wallC = '#F0DEC8';
  add(rbox(w + 0.2, 0.24, d + 0.2, 0.05, 0.3), '#9389A2', { p: [0, 0.1, 0] });
  add(rbox(w, wall, d, 0.05, 0.2), wallC, { p: [0, 0.2 + wall / 2, 0], cf: plaster });
  for (const x of [-w / 2, w / 2]) add(rbox(0.14, wall, 0.14, 0.03, 0.3), C.oak, { p: [x, 0.2 + wall / 2, f], cf: grain(1) });
  add(rbox(w + 0.1, 0.12, 0.12, 0.03, 0.2), C.oak, { p: [0, 0.16 + wall, f + 0.01], cf: grain(0) });
  roof(w + 0.75, d + 0.8, 1.75, 0.16 + wall, roofC);
  gable(w, d, 1.75 * (d / (d + 0.8)), 0.2 + wall, wallC);
  // Round-topped door, porch lantern, two windows.
  arch(0, 0.2, f + 0.01, 1.0, 1.82, trim, {});
  arch(0, 0.2, f + 0.022, 0.84, 1.72, '#5F7FA0', { cf: (c, x) => { if (abs(sin(x * 18)) < 0.12) c.multiplyScalar(0.7); } });
  add(new THREE.CircleGeometry(0.15, 18), GLASS, { p: [0, 1.48, f + 0.034], glow: 0.55, occ: false });
  add(ball(0.04, 8), C.gold, { p: [0.28, 0.98, f + 0.06] });
  add(rbox(1.3, 0.12, 0.5, 0.03, 0.3), '#A79DB2', { p: [0, 0.06, f + 0.3] });
  add(rbox(0.8, 0.02, 0.36, 0.008, 0.3), C.clay, { p: [0, 0.13, f + 0.32] });
  lantern(-0.75, 1.5, f + 0.38);
  windowAt(1.25, 0.85, f + 0.01, 0.78, 1.05, trim);
  windowAt(-1.25, 0.85, f + 0.01, 0.78, 1.05, trim);
  at([-w / 2, 0, 0], -PI / 2, () => windowAt(0, 0.85, 0.01, 0.85, 1.1, trim));
  for (const x of [1.25, -1.25]) {
    add(rbox(0.95, 0.15, 0.17, 0.03, 0.4), C.walnut, { p: [x, 0.71, f + 0.14] });
    for (let i = 0; i < 7; i++) add(ball(0.06, 7), pick([C.rose, '#F2C56F', '#C3B1E6', C.leafL, C.leaf]), { p: [x - 0.39 + i * 0.13, 0.83 + rr(0, 0.05), f + 0.15] });
  }
  add(rbox(0.46, 1.35, 0.46, 0.04, 0.2), '#B59A94', { p: [-0.95, wall + 1.75, 0.35], cf: (c, x, y) => c.multiplyScalar(abs(sin(y * 22)) < 0.15 ? 0.8 : 1) });
  add(rbox(0.58, 0.1, 0.58, 0.03, 0.3), '#9389A2', { p: [-0.95, wall + 2.45, 0.35] });
  for (const x of [-1.82, 1.82]) for (let i = 0; i < 3; i++) vine(x + i * 0.07, 2.15, f + 0.1, rr(0.7, 1.6), [0, 1]);
  // Picket fence and flower beds, with a gap at the path.
  for (const e of [-1, 1]) {
    for (let i = 0; i < 7; i++) add(rbox(0.09, 0.5, 0.035, 0.015, 0.6), trim, { p: [e * (0.78 + i * 0.21), 0.27, f + 0.8] });
    for (const y of [0.18, 0.38]) add(rbox(1.5, 0.05, 0.03, 0.012, 0.4), trim, { p: [e * 1.42, y, f + 0.77] });
    for (let i = 0; i < 5; i++) puff([e * (0.95 + i * 0.25), 0.16, f + 0.42 + rr(-0.05, 0.05)], 0.19, '#5E8A5C', pick(['#E9A7A0', '#C3B1E6', '#F2C56F', '#9BBB85']));
  }
  // Letterbox.
  add(cyl(0.03, 0.03, 0.75, 6), C.walnut, { p: [-0.62, 0.37, f + 1.0] });
  add(rbox(0.24, 0.2, 0.32, 0.06, 0.2), '#5F7FA0', { p: [-0.62, 0.82, f + 1.0] });
});

// --- square furniture -----------------------------------------------------------------------
for (const [x, z] of POSTS) at([x, 0, z], 0, () => {
  add(lathe([[0, 0], [0.14, 0], [0.12, 0.08], [0.05, 0.16], [0.032, 0.5], [0.028, 1.82], [0, 1.82]], 12), C.ink);
  add(lathe([[0.07, 0], [0.12, 0.24], [0.04, 0.3]], 10), '#FFD596', { p: [0, 1.88, 0], glow: 0.72, occ: false });
  add(new THREE.ConeGeometry(0.17, 0.13, 10), C.ink, { p: [0, 2.22, 0] });
  add(ball(0.03, 6), C.gold, { p: [0, 2.31, 0] });
});
at([4.7, 0, -3.2], 0, () => { // notice board
  for (const x of [-0.72, 0.72]) add(rbox(0.09, 1.6, 0.09, 0.02, 0.3), C.walnut, { p: [x, 0.8, 0], cf: grain(1) });
  add(rbox(1.4, 0.85, 0.05, 0.02, 0.15), '#C79B6C', { p: [0, 1.05, 0], cf: (c, x, y) => c.multiplyScalar(0.88 + 0.2 * hash(x * 50, y * 50)) });
  for (const [x, y, w, h, c, r] of [[-0.42, 1.16, 0.3, 0.38, '#FBF1DC', 0.05], [-0.02, 1.2, 0.34, 0.26, '#C3B1E6', -0.06], [0.42, 1.1, 0.3, 0.4, '#FFE2AE', 0.04], [-0.05, 0.86, 0.3, 0.24, '#E9A7A0', 0.07], [-0.44, 0.8, 0.24, 0.18, '#9DB8D9', -0.08]]) {
    add(grid(3, 8, (u, v) => [(u - 0.5) * w, (v - 0.5) * h, 0]), c, { p: [x, y, 0.035], r: [0, 0, r], occ: false, thin: true, cf: (k, px, py) => { if (abs(px) < w * 0.35 && py < h * 0.2 && sin(py * 90) > 0.4) k.multiplyScalar(0.78); } });
    add(ball(0.018, 6), C.clay, { p: [x, y + h * 0.42, 0.05], occ: false });
  }
  roof(1.85, 0.6, 0.28, 1.58, '#7B78AB');
});
at([1.3, 0, 6.8], PI, () => { // bench looking out over the edge
  for (const y of [0.42, 0.44]) add(rbox(1.6, 0.05, 0.2, 0.02, 0.2), C.oakL, { p: [0, y, y > 0.43 ? 0.12 : -0.1], cf: grain(0) });
  for (const y of [0.64, 0.82]) add(rbox(1.6, 0.12, 0.04, 0.018, 0.2), C.oakL, { p: [0, y, -0.24], r: [-0.12, 0, 0], cf: grain(0) });
  for (const x of [-0.66, 0.66]) { add(rbox(0.06, 0.86, 0.06, 0.02, 0.3), C.ink, { p: [x, 0.43, -0.25] }); add(rbox(0.06, 0.42, 0.06, 0.02, 0.3), C.ink, { p: [x, 0.21, 0.16] }); }
});
// Pond.
add(new THREE.CircleGeometry(POND.r - 0.1, 44), '#3F6C93', { g: G, p: [POND.x, 0.02, POND.z], r: [-PI / 2, 0, 0], cf: (c, x, y) => c.lerp(new THREE.Color('#8FC3D6'), 0.5 * (hypot(x, y) / POND.r) ** 3) });
add(new THREE.RingGeometry(0.05, POND.r - 0.12, 40, 7), '#3F6C93', { g: G, p: [POND.x, 0.026, POND.z], r: [-PI / 2, 0, 0], occ: false, cf: (c, x, y) => c.lerp(new THREE.Color('#9CCBDD'), max(0, 0.55 * (hypot(x, y) / POND.r) ** 3 + (noise(x * 3 + 9, y * 9 + 9) > 0.72 ? 0.25 : 0))) });
for (let i = 0; i < 22; i++) { const a = i * 0.2856, r = POND.r + 0.02; add(ball(0.2, 9), pick(stone), { g: G, p: [POND.x + cos(a) * r, 0.02, POND.z + sin(a) * r], s: [rr(0.9, 1.3), rr(0.5, 0.8), rr(0.9, 1.2)], r: [0, a, 0] }); }
for (const [x, z, r] of [[-0.5, 0.3, 0.24], [0.1, 0.75, 0.18], [0.55, -0.5, 0.22], [-0.2, -0.7, 0.16]]) {
  add(new THREE.CircleGeometry(r, 18, 0.3, 5.7), '#6E9C68', { g: N, p: [POND.x + x, 0.045, POND.z + z], r: [-PI / 2, 0, 0] });
  if (r > 0.2) add(new THREE.ConeGeometry(0.07, 0.1, 7), '#F3C6CB', { g: N, p: [POND.x + x, 0.1, POND.z + z], r: [PI, 0, 0] });
}
at([3.9, 0, 4.9], 0.5, () => bush(0.05, 14, 0.5, ['#7FA96A', '#A2BF7A']));

const glowOf = (p, power) => ({ p, color: [1, 0.68, 0.34], power, radius: 0.35 });
bake({
  name: 'town_square',
  groups: [G, 'room', N],
  lights: [
    ...TOWN_LAMPS,
    glowOf([LIBRARY.x - 2.08, 1.9, -5.1], 0.8), glowOf([LIBRARY.x + 2.08, 1.9, -5.1], 0.8), glowOf([4.4, 1.9, -7.5], 0.7),
    glowOf([-5.4, 1.3, -0.35], 0.5), glowOf([-5.4, 1.3, 2.15], 0.5), glowOf([-7.5, 1.3, 3.4], 0.5),
  ],
  sunDir: [0.55, 1.25, 0.95],
  moon: [0.26, 0.31, 0.62],
  nightSky: [0.17, 0.18, 0.36],
  generator: 'Study Stake make-town-glb',
});
