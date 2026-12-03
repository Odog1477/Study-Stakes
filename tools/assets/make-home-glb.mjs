// Models the home room in code and bakes assets/world/models/home_room.glb.
// Run: node tools/assets/make-home-glb.mjs   (RAYS=48 for a quick preview)
import * as THREE from 'three';
import { HOME, LAMPS, WINDOW } from '../../src/world/core/homeLayout.ts';
import { add, at, ball, bake, BOOKS, bush, C, cyl, grain, grid, hash, lathe, leaf, noise, pick, pot, rbox, rnd, rr, shade, tube, vine } from './bake.mjs';

const H = HOME.size / 2;
const WALL = HOME.wallHeight;
const { PI, sin, cos, abs, min, max, sqrt, floor, hypot } = Math;

// --- shell -----------------------------------------------------------------
add(rbox(5.34, 0.26, 5.34, 0.05, 0.3), C.walnut, { p: [0, -0.15, 0], cf: grain(0, 0.2) });
add(rbox(5.18, 0.02, 5.18, 0.005, 0.4), '#3A251A', { p: [0, -0.012, 0] });
for (let i = 0; i < 25; i++) {
  let z = -H - rr(0, 0.9);
  const x = -H + 0.1 + i * 0.2;
  while (z < H) {
    const len = rr(0.9, 1.6), a = max(-H, z), b = min(H, z + len);
    z += len;
    if (b - a < 0.03) continue;
    const k = rr(0.86, 1.12), L = b - a, id = rnd() * 90;
    add(grid(4, max(1, Math.round(L / 0.055)), (u, v) => [(u - 0.5) * 0.191, 0, (0.5 - v) * (L - 0.009)]), pick(['#B27B4C', '#BA8353', '#A97245']), {
      p: [x, 0.003, (a + b) / 2], thin: true,
      cf: (c, px, _y, pz) => c.multiplyScalar(k * (0.9 + 0.2 * noise(px * 55 + id, pz * 2.4 + id))),
    });
  }
}

// Walls. `walls` is a separate mesh so the equipped room can tint it.
const inArch = (x, y, grow) => {
  const dx = abs(x - WINDOW.x), w = WINDOW.halfWidth + grow;
  return y > WINDOW.sill - grow && (y < WINDOW.spring ? dx < w : hypot(dx, y - WINDOW.spring) < w);
};
const plaster = (c, x, y) => c.multiplyScalar(0.965 + 0.06 * noise(x * 3, y * 3));
const wallCells = (keep) => {
  const nx = 72, ny = 40, g = new THREE.PlaneGeometry(5, WALL, nx, ny), ix = [], s = g.index.array, p = g.attributes.position;
  for (let i = 0; i < s.length; i += 6) {
    let x = 0, y = 0;
    for (let k = 0; k < 6; k++) { x += p.getX(s[i + k]) / 6; y += p.getY(s[i + k]) / 6; }
    if (keep(x, y + WALL / 2)) for (let k = 0; k < 6; k++) ix.push(s[i + k]);
  }
  g.setIndex(ix);
  return g;
};
add(wallCells(() => true), '#FFFFFF', { p: [-H, WALL / 2, 0], r: [0, PI / 2, 0], g: 'walls', cf: plaster });
add(wallCells((x, y) => !inArch(x, y, 0.045)), '#FFFFFF', { p: [0, WALL / 2, -H], g: 'walls', cf: plaster });
for (const side of [0, 1]) {
  at([0, 0, 0], side ? PI / 2 : 0, () => {
    // Built for the -z wall; the rotated copy lands on the -x wall.
    const flip = side ? -1 : 1;
    add(rbox(5.34, 0.12, 0.2, 0.04, 0.2), C.walnut, { p: [0, WALL + 0.04, -H - 0.09], cf: grain(0, 0.2) });
    add(rbox(0.2, WALL + 0.2, 0.17, 0.04, 0.2), C.walnut, { cf: grain(1, 0.2), p: [flip * (H + 0.07), WALL / 2 - 0.02, -H - 0.085] });
    add(rbox(5, 0.11, 0.035, 0.012, 0.1), C.cream, { p: [0, 0.055, -H + 0.017] });
    add(rbox(5, 0.045, 0.05, 0.015, 0.1), C.cream, { p: [0, 0.9, -H + 0.022] });
    for (let i = 0; i < 25; i++) add(rbox(0.188, 0.8, 0.02, 0.008, 0.12), '#E6D6BA', { p: [-H + 0.1 + i * 0.2, 0.49, -H + 0.01] });
  });
}

// --- window ----------------------------------------------------------------
{
  const { x, halfWidth: w, sill, spring } = WINDOW, path = [];
  path.push([x - w, sill, 0], [x - w, (sill + spring) / 2, 0], [x - w, spring, 0]);
  for (let i = 1; i < 16; i++) path.push([x - w * cos((PI * i) / 16), spring + w * sin((PI * i) / 16), 0]);
  path.push([x + w, spring, 0], [x + w, (sill + spring) / 2, 0], [x + w, sill, 0]);
  const g = tube(path, 0.065, 60, 8);
  add(g, C.ivory, { p: [0, 0, -H + 0.015] });
  add(rbox(0.035, spring + w - sill, 0.05, 0.01, 0.12), C.ivory, { p: [x, (sill + spring + w) / 2, -H - 0.02] });
  for (const y of [1.38, spring]) add(rbox(2 * w, 0.035, 0.05, 0.01, 0.12), C.ivory, { p: [x, y, -H - 0.02] });
  add(rbox(1.56, 0.06, 0.24, 0.02, 0.1), C.oakL, { p: [x, sill - 0.03, -H + 0.1], cf: grain(0) });
  add(cyl(0.016, 0.016, 2.0, 8, 10), C.brass, { p: [x, 2.5, -H + 0.12], r: [0, 0, PI / 2] });
  for (const e of [-1, 1]) {
    add(ball(0.035, 10), C.brass, { p: [x + e * 1.0, 2.5, -H + 0.12] });
    add(grid(30, 18, (u, v) => {
      const pinch = 1 - 0.42 * Math.exp(-(((v - 0.36) / 0.16) ** 2));
      return [x + e * (0.96 - 0.3 * u * pinch), 0.98 + v * 1.53, -H + 0.12 + 0.035 * sin(u * 26) * pinch];
    }), '#F3DFC4', { thin: true });
    add(new THREE.TorusGeometry(0.1, 0.014, 6, 14), C.clay, { p: [x + e * 0.87, 1.53, -H + 0.12], r: [PI / 2, 0, 0], s: [1, 0.6, 1] });
  }
}

// --- plants ----------------------------------------------------------------
// Tall statement plant in the right corner.
at([2.08, 0, -2.05], 0.3, () => {
  for (let i = 0; i < 3; i++) add(cyl(0.015, 0.012, 0.2, 6), C.brass, { p: [0.17 * cos(i * 2.1), 0.09, 0.17 * sin(i * 2.1)] });
  at([0, 0.14, 0], 0, () => pot(0.22, 0.36, C.cream));
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, h = 0.55 + 0.065 * i, o = 0.12 + 0.26 * hash(i, 3), tip = [cos(a) * o, h + 0.42, sin(a) * o];
    add(tube([[0, 0.45, 0], [cos(a) * o * 0.3, h * 0.6 + 0.35, sin(a) * o * 0.3], tip], 0.009, 8, 5), C.leafD);
    leaf(rr(0.36, 0.48), 0.29, -0.55, pick([C.leaf, '#5D8E50', C.leafL]), { p: tip, r: [-0.45, PI / 2 - a, 0, 'YXZ'] });
  }
});

// --- bed -------------------------------------------------------------------
at([-1.43, 0, 1.45], 0, () => {
  add(rbox(0.07, 0.95, 1.5, 0.03, 0.1), C.oak, { p: [-1.0, 0.47, 0], cf: grain(2) });
  for (let i = -3; i <= 3; i++) add(rbox(0.03, 0.5, 0.16, 0.014, 0.12), C.oakL, { p: [-0.955, 0.62, i * 0.2], cf: grain(1) });
  add(rbox(2.04, 0.2, 1.46, 0.03, 0.12), C.oak, { p: [0.02, 0.2, 0], cf: grain(0) });
  for (const x of [-0.92, 0.96]) for (const z of [-0.65, 0.65]) add(cyl(0.035, 0.025, 0.12, 8), C.walnut, { p: [x, 0.06, z] });
  add(rbox(1.96, 0.2, 1.38, 0.08, 0.1), C.ivory, { p: [0.02, 0.38, 0] });
  // Patchwork quilt: puffed squares on top, hanging folds at the sides and foot.
  const patch = ['#C9775A', '#E7C88E', '#8FA884', '#F0DFC2', '#D99A86', '#6F8F78'];
  const quilt = (u, v) => {
    const s = (v - 0.5) * 2.04, t = u * 1.82 - 0.42;
    const drop = (d) => (d <= 0 ? [0, 0] : d < 0.14 ? [0.09 * sin((d / 0.14) * (PI / 2)), -0.09 * (1 - cos((d / 0.14) * (PI / 2)))] : [0.09, -0.09 - (d - 0.14)]);
    const [oz, dz] = drop(abs(s) - 0.66), [ox, dx] = drop(t - 0.95);
    const puff = 0.022 * abs(sin(u * PI * 9) * sin(v * PI * 10)) ** 0.5, fold = 0.018 * sin(t * 17) * min(1, -dz * 5) , foldx = 0.018 * sin(s * 17) * min(1, -dx * 5);
    const hang = min(dz, dx);
    return [min(t, 0.95) + ox + foldx + (dx < -0.05 ? puff : 0), 0.505 + hang + (hang > -0.05 ? puff : 0) + 0.012 * noise(u * 6, v * 6), Math.sign(s) * (min(abs(s), 0.66) + oz + fold + (dz < -0.05 ? puff : 0))];
  };
  for (let i = 0; i < 9; i++) for (let j = 0; j < 10; j++) {
    add(grid(7, 7, (u, v) => quilt((i + u) / 9, (j + v) / 10)), patch[(i * 2 + j * 3 + floor(hash(i, j) * 3)) % patch.length], { thin: true });
  }
  add(grid(10, 40, (u, v) => [-0.52 + 0.24 * u, 0.55 + 0.03 * sin(u * PI), (v - 0.5) * 1.46]), C.ivory, { thin: true });
  const pillow = (w, h, d, color, o, cf) => {
    for (const e of [1, -1]) add(grid(14, 14, (u, v) => {
      const a = (u - 0.5) * 2, b = (v - 0.5) * 2;
      return [a * (w / 2) * (1 - 0.09 * (1 - b * b)), e * (h / 2) * sqrt(max(0, (1 - a ** 4) * (1 - b ** 4))), -b * e * (d / 2) * (1 - 0.09 * (1 - a * a))];
    }), color, { ...o, cf });
  };
  pillow(0.44, 0.2, 0.62, C.ivory, { p: [-0.72, 0.62, -0.34], r: [0, 0.05, 0.55] });
  pillow(0.44, 0.2, 0.62, C.ivory, { p: [-0.72, 0.62, 0.34], r: [0, -0.06, 0.55] });
  pillow(0.36, 0.17, 0.4, C.clay, { p: [-0.5, 0.67, -0.22], r: [0, 0.2, 0.75] }, (c, x, _y, z) => { if (sin(z * 60) > 0.55) c.set('#E9B79B'); });
  pillow(0.32, 0.15, 0.34, C.sage, { p: [-0.46, 0.66, 0.22], r: [0, -0.25, 0.7] });
  // Open book left on the quilt.
  at([0.25, 0.55, 0.25], 0.5, () => book(0.3));
});
function book(w) {
  for (const e of [-1, 1]) add(grid(8, 4, (u, v) => [e * u * w * 0.5, 0.02 + 0.022 * sin(u * PI) - 0.008 * u, (v - 0.5) * w * 0.72]), '#FBF3E0', { thin: true, cf: (c, x, _y, z) => { if (abs(x) > 0.02 && abs(x) < w * 0.43 && sin(z * 190) > 0.5) c.multiplyScalar(0.8); } });
  add(rbox(w * 1.04, 0.014, w * 0.76, 0.005, 0.1), C.clay, { p: [0, 0.007, 0] });
}

// --- bedside ----------------------------------------------------------------
at([-2.22, 0, 0.42], 0, () => {
  add(rbox(0.46, 0.5, 0.48, 0.025, 0.1), C.oakL, { p: [0, 0.31, 0], cf: grain(2) });
  for (const y of [0.2, 0.42]) {
    add(rbox(0.02, 0.18, 0.4, 0.01, 0.1), C.cream, { p: [0.232, y, 0] });
    add(ball(0.018, 8), C.brass, { p: [0.252, y, 0] });
  }
  for (const x of [-0.17, 0.17]) for (const z of [-0.18, 0.18]) add(cyl(0.02, 0.015, 0.08, 6), C.walnut, { p: [x, 0.04, z] });
  add(lathe([[0, 0], [0.085, 0], [0.09, 0.02], [0.06, 0.09], [0.075, 0.16], [0.04, 0.23], [0, 0.24]], 18), C.clay, { p: [0.02, 0.56, 0] });
  add(ball(0.135, 20), '#FFDDA6', { p: [0.02, 0.95, 0], glow: 0.72, occ: false });
  add(rbox(0.16, 0.03, 0.12, 0.006), C.deep, { p: [0.12, 0.577, 0.15], r: [0, 0.4, 0] });
  add(rbox(0.14, 0.025, 0.11, 0.006), C.gold, { p: [0.12, 0.605, 0.15], r: [0, 0.1, 0] });
});

// --- left wall: shelf, frames, fairy lights ----------------------------------
add(rbox(0.22, 0.04, 1.5, 0.014, 0.1), C.oak, { p: [-H + 0.12, 2.02, 1.4], cf: grain(2) });
for (const z of [0.85, 1.95]) add(rbox(0.14, 0.1, 0.03, 0.01), C.walnut, { p: [-H + 0.08, 1.95, z] });
at([-H + 0.12, 2.04, 0.85], 0, () => { pot(0.085, 0.14, C.clay); at([0, 0.13, 0], 0, () => bush(0.03, 13, 0.16)); });
at([-H + 0.12, 2.04, 1.98], 0, () => { pot(0.08, 0.13, C.cream); at([0, 0.12, 0], 0, () => bush(0.03, 12, 0.15)); });
vine(-H + 0.2, 2.15, 0.78, 0.62, [1, 0.1]);
vine(-H + 0.2, 2.15, 0.93, 0.4, [1, 0.2]);
vine(-H + 0.2, 2.15, 1.93, 0.36, [1, 0]);
vine(-H + 0.2, 2.15, 2.05, 0.6, [1, 0]);
for (let i = 0, z = 1.16; i < 8; i++) {
  const t = rr(0.028, 0.048), h = rr(0.17, 0.25);
  add(rbox(0.14, h, t, 0.004, 0.2), BOOKS[(i * 3) % 10], { p: [-H + 0.12, 2.04 + h / 2, z + t / 2], r: [i === 7 ? 0.22 : 0, 0, 0] });
  z += t + 0.003;
}
const frame = (y, z, h, w, color, art) => at([-H + 0.018, y, z], 0, () => {
  add(rbox(0.03, h, w, 0.01, 0.1), color);
  add(grid(10, 10, (u, v) => [0.0165, (v - 0.5) * (h - 0.07), (0.5 - u) * (w - 0.07)]), '#fff', { thin: true, cf: art });
});
frame(1.48, 1.12, 0.42, 0.34, C.walnut, (c, _x, y, z) => c.set(hypot(y - 0.05, z) < 0.06 ? '#E7B75F' : y < -0.03 + 0.04 * sin(z * 24) ? '#5E8064' : '#F3E3C8'));
frame(1.42, 1.56, 0.3, 0.26, C.brass, (c, _x, y, z) => c.set(abs(z) < 0.02 + max(0, 0.04 - abs(y - 0.03)) ? '#C9775A' : '#FAF1E2'));
frame(1.5, 1.94, 0.36, 0.3, C.oakL, (c, _x, y, z) => c.set(y > 0.02 + z * 0.4 ? '#9DB7C9' : y > -0.07 - z * 0.3 ? '#8FA884' : '#4D6B55'));
{
  const pts = [], bulbs = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48, sag = 0.2 * abs(sin(t * PI * 4));
    const p = [-H + 0.035, 2.56 - sag, -0.35 + t * 2.75];
    pts.push(p);
    if (i % 3 === 1) bulbs.push(p);
  }
  add(tube(pts, 0.006, 120, 4), C.dark);
  for (const b of bulbs) add(ball(0.03, 8), '#FFD890', { p: [b[0] + 0.015, b[1] - 0.035, b[2]], glow: 1, occ: false });
}

// --- bookcase ----------------------------------------------------------------
at([-2.28, 0, -1.25], 0, () => {
  const w = 1.36, d = 0.38, h = 2.12;
  for (const e of [-1, 1]) add(rbox(d, h, 0.05, 0.014, 0.12), C.oak, { p: [0, h / 2, e * (w / 2 - 0.025)], cf: grain(1) });
  add(rbox(0.02, h - 0.04, w - 0.06, 0.004, 0.1), C.walnut, { p: [-d / 2 + 0.01, h / 2, 0] });
  const ys = [0.07, 0.48, 0.89, 1.3, 1.7, h];
  for (const y of ys) add(rbox(d, 0.042, w, 0.012, 0.1), C.oak, { p: [0, y - 0.02, 0], cf: grain(2) });
  for (let s = 0; s < 5; s++) {
    let z = w / 2 - 0.07;
    while (z > -w / 2 + 0.12) {
      const kind = rnd();
      if (kind < 0.1 && z > -0.4) {
        const zz = z - 0.12;
        at([0.04, ys[s], zz], rnd() * 3, () => { pot(0.07, 0.11, pick([C.cream, C.clay, C.blue])); at([0, 0.1, 0], 0, () => bush(0.02, 8, 0.12)); });
        z -= 0.25;
      } else if (kind < 0.17 && z > -0.35) {
        for (let k = 0; k < 4; k++) add(rbox(0.2, 0.042, 0.26, 0.006, 0.2), pick(BOOKS), { p: [0.02, ys[s] + 0.021 + k * 0.043, z - 0.15], r: [0, rr(-0.15, 0.15), 0] });
        z -= 0.32;
      } else {
        const t = rr(0.03, 0.058), bh = rr(0.2, 0.31), bd = rr(0.19, 0.25), col = pick(BOOKS);
        add(rbox(bd, bh, t, 0.004, 0.16), col, { p: [-0.14 + bd / 2, ys[s] + bh / 2, z - t / 2], cf: (c, _x, y) => { if (abs(abs(y) - bh * 0.36) < 0.02) c.lerp(new THREE.Color(C.gold), 0.5); } });
        z -= t + 0.002;
      }
    }
  }
  at([0.02, h, 0.42], 0, () => { pot(0.12, 0.17, C.clay); at([0, 0.15, 0], 0, () => bush(0.05, 18, 0.22)); });
  at([0.02, h, -0.4], 0, () => { pot(0.1, 0.15, C.cream); at([0, 0.14, 0], 0, () => bush(0.04, 14, 0.18, [C.leafL, '#86AF69'])); });
  add(ball(0.13, 18), C.blue, { p: [0.02, h + 0.2, 0.02], cf: (c, x, y, z) => { if (noise(x * 14 + 4, y * 14 + z * 9) > 0.55) c.set('#8FA884'); } });
  add(new THREE.TorusGeometry(0.15, 0.009, 6, 24), C.brass, { p: [0.02, h + 0.2, 0.02], r: [0, PI / 4, 0.3] });
  add(lathe([[0, 0], [0.08, 0], [0.06, 0.02], [0.015, 0.04], [0.015, 0.07], [0, 0.07]], 14), C.brass, { p: [0.02, h, 0.02] });
});
vine(-2.06, 2.26, -0.75, 0.95, [1, 0.25]);
vine(-2.07, 2.26, -0.9, 0.55, [1, 0]);
vine(-2.07, 2.24, -1.68, 0.75, [1, 0]);

// --- dresser with record player ----------------------------------------------
at([-1.15, 0, -2.24], 0, () => {
  add(rbox(1.16, 0.62, 0.42, 0.025, 0.1), C.walnut, { p: [0, 0.43, 0], cf: grain(0) });
  for (const x of [-0.28, 0.28]) for (const y of [0.28, 0.57]) {
    add(rbox(0.52, 0.26, 0.022, 0.01, 0.1), '#9A6845', { p: [x, y, 0.212], cf: grain(0) });
    add(cyl(0.012, 0.012, 0.12, 6), C.brass, { p: [x, y, 0.236], r: [0, 0, PI / 2] });
  }
  for (const x of [-0.5, 0.5]) for (const z of [-0.15, 0.15]) add(cyl(0.024, 0.016, 0.13, 8), C.brass, { p: [x, 0.06, z] });
  add(rbox(0.46, 0.09, 0.34, 0.02, 0.1), C.oakL, { p: [0.28, 0.785, 0.01], cf: grain(0) });
  add(cyl(0.14, 0.14, 0.014, 30), '#2B2730', { p: [0.24, 0.838, 0.01] });
  add(cyl(0.048, 0.048, 0.016, 18), C.clay, { p: [0.24, 0.84, 0.01] });
  add(tube([[0.44, 0.85, -0.1], [0.43, 0.88, 0], [0.34, 0.86, 0.07]], 0.007, 10, 5), C.brass);
  at([-0.4, 0.74, 0], 0, () => { add(lathe([[0, 0], [0.05, 0], [0.085, 0.08], [0.07, 0.15], [0.035, 0.19], [0.045, 0.22], [0.03, 0.22]], 18), C.blue); });
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9, tip = [-0.4 + cos(a) * 0.12, 1.14 + 0.06 * hash(i, 1), sin(a) * 0.08];
    add(tube([[-0.4, 0.92, 0], tip], 0.004, 4, 4), C.leafD);
    add(ball(0.034, 8), pick([C.gold, C.rose, C.ivory]), { p: tip });
  }
  add(cyl(0.035, 0.035, 0.1, 12), C.ivory, { p: [-0.12, 0.79, 0.06] });
  add(cyl(0.028, 0.028, 0.15, 12), C.rose, { p: [-0.04, 0.815, -0.03] });
});
// Round mirror above the dresser.
add(new THREE.TorusGeometry(0.31, 0.03, 8, 40), C.brass, { p: [-1.15, 1.62, -H + 0.03] });
add(new THREE.CircleGeometry(0.31, 36), '#A9BDBD', { p: [-1.15, 1.62, -H + 0.02], cf: (c, x, y) => c.multiplyScalar(0.75 + 0.5 * (0.5 + (x + y) * 0.8)) });

// --- desk --------------------------------------------------------------------
at([1.09, 0, -1.68], 0, () => {
  add(rbox(0.68, 0.05, 1.5, 0.018, 0.08), C.oak, { p: [0, 0.74, 0], cf: grain(2) });
  for (const x of [-0.28, 0.28]) add(rbox(0.055, 0.72, 0.055, 0.015, 0.12), C.oak, { p: [x, 0.36, 0.69], cf: grain(1) });
  add(rbox(0.6, 0.6, 0.4, 0.02, 0.1), C.oakL, { p: [0, 0.41, -0.52], cf: grain(2) });
  add(rbox(0.04, 0.1, 1.0, 0.01, 0.1), C.walnut, { p: [0.27, 0.66, 0.18], cf: grain(2) });
  at([-0.08, 0.765, 0.02], PI / 2, () => book(0.36));
  add(cyl(0.006, 0.006, 0.2, 5), C.gold, { p: [-0.1, 0.83, 0.2], r: [PI / 2, 0, 0.5] });
  // Mug, book stack, pencil pot, lamp.
  add(lathe([[0, 0], [0.042, 0], [0.048, 0.02], [0.048, 0.1], [0.041, 0.1], [0.04, 0.085], [0, 0.085]], 18), C.ivory, { p: [-0.05, 0.766, 0.38], cf: (c, _x, y) => { if (y > 0.03 && y < 0.055) c.set(C.deep); } });
  add(new THREE.TorusGeometry(0.028, 0.008, 6, 14), C.ivory, { p: [0.005, 0.82, 0.42], r: [0, -0.8, 0] });
  [C.deep, C.gold, C.clay, C.cream].forEach((c, i) => add(rbox(0.25 - i * 0.02, 0.04, 0.18, 0.006, 0.1), c, { p: [0.1, 0.786 + i * 0.041, -0.5], r: [0, 0.2 * (i % 2) - 0.05, 0] }));
  add(cyl(0.042, 0.036, 0.1, 14), C.blue, { p: [0.2, 0.816, 0.26] });
  for (let i = 0; i < 5; i++) add(cyl(0.005, 0.005, 0.16, 5), pick([C.gold, C.clay, C.leaf]), { p: [0.2 + 0.018 * cos(i * 1.3), 0.89, 0.26 + 0.018 * sin(i * 1.3)], r: [0.12 * sin(i), 0, 0.12 * cos(i * 2)] });
  add(lathe([[0, 0], [0.085, 0], [0.085, 0.015], [0.02, 0.03], [0.014, 0.2], [0, 0.2]], 18), C.brass, { p: [0.16, 0.765, 0.58] });
  add(lathe([[0.065, 0.14], [0.14, 0]], 24), '#F6CF95', { p: [0.16, 0.95, 0.58], glow: 0.4, occ: false, cf: shade(0.14) });
  at([0.2, 0.765, -0.28], 0, () => { pot(0.06, 0.09, C.clay); at([0, 0.08, 0], 0, () => bush(0.015, 11, 0.11, [C.leafL, C.leaf])); });
});
at([1.45, 1.0, -2.38], 0, () => { pot(0.055, 0.085, C.clay); at([0, 0.08, 0], 0, () => bush(0.015, 10, 0.12)); });
at([0.78, 1.0, -2.38], 0, () => { pot(0.05, 0.08, C.cream); at([0, 0.075, 0], 0, () => bush(0.015, 9, 0.1, [C.leafL])); });
// Chair: faces the desk (+x).
at([0.34, 0, -1.68], 0, () => {
  add(rbox(0.44, 0.05, 0.44, 0.022, 0.1), C.walnut, { p: [0, 0.42, 0], cf: grain(0) });
  add(rbox(0.4, 0.05, 0.4, 0.024, 0.08), C.clay, { p: [0, 0.452, 0] });
  for (const x of [-0.18, 0.18]) for (const z of [-0.18, 0.18]) add(cyl(0.02, 0.016, 0.42, 8, 3), C.walnut, { p: [x * 1.06, 0.2, z * 1.06], r: [z * 0.3, 0, -x * 0.3] });
  for (const z of [-0.18, 0, 0.18]) add(cyl(0.014, 0.014, 0.44, 8, 3), C.walnut, { p: [-0.23, 0.64, z], r: [0, 0, 0.12] });
  add(rbox(0.045, 0.14, 0.46, 0.02, 0.08), C.walnut, { p: [-0.255, 0.86, 0], r: [0, 0, 0.12], cf: grain(2) });
});

// --- rug, floor cushions, small things ------------------------------------------
{
  const R = 1.12, weave = (c, x, y) => c.multiplyScalar(0.94 + 0.1 * hash(x * 40, y * 40));
  const ring = (a, b, n, color) => add(new THREE.RingGeometry(a, b, 96, n), color, { p: [0.72, 0.016, 0.72], r: [-PI / 2, 0, 0], cf: weave });
  ring(0.001, 0.2, 3, C.gold); ring(0.2, 0.5, 5, '#F3E3C8'); ring(0.5, 0.56, 1, C.clay); ring(0.56, 0.94, 7, '#EAD3A8'); ring(0.94, 1.03, 2, '#F3E3C8'); ring(1.03, R, 2, C.clay);
  const petal = (a, r0, r1, wid, color) => add(grid(4, 8, (u, v) => {
    const r = r0 + (r1 - r0) * v, w = (u - 0.5) * wid * sin(PI * v) ** 0.8;
    return [cos(a) * r - sin(a) * w, 0, sin(a) * r + cos(a) * w];
  }), color, { p: [0.72, 0.021, 0.72], thin: true, occ: false });
  for (let i = 0; i < 16; i++) petal((i * PI) / 8, 0.6, 0.91, 0.17, i % 2 ? '#6F8F78' : C.sage);
  for (let i = 0; i < 12; i++) petal((i * PI) / 6, 0.23, 0.46, 0.085, C.rose);
  add(new THREE.TorusGeometry(R, 0.02, 6, 96), C.clay, { p: [0.72, 0.012, 0.72], r: [PI / 2, 0, 0], s: [1, 1, 0.8] });
}
const cushion = (p, r, h, color, stripe) => {
  add(new THREE.SphereGeometry(1, 28, 14), color, { p, s: [r, h, r], cf: (c, x, _y, z) => { if (sin(Math.atan2(z, x) * 12) > 0.6) c.set(stripe); } });
  add(ball(0.022, 8), C.gold, { p: [p[0], p[1] + h, p[2]] });
};
cushion([1.6, 0.12, 1.28], 0.29, 0.13, C.deep, '#628068');
cushion([0.05, 0.1, 2.12], 0.25, 0.11, C.rose, '#E8B8A4');
[C.gold, C.deep, C.clay].forEach((c, i) => add(rbox(0.28 - i * 0.02, 0.045, 0.2, 0.007, 0.1), c, { p: [0.98, 0.045 + i * 0.047, 1.36], r: [0, 0.5 + i * 0.25, 0] }));
at([0.62, 0.03, 1.4], -0.4, () => book(0.28));
for (const e of [0, 1]) at([-0.12 + e * 0.05, 0, 1.02 + e * 0.14], 1.5 + e * 0.25, () => {
  add(new THREE.SphereGeometry(1, 14, 8), C.rose, { p: [0, 0.025, 0], s: [0.05, 0.025, 0.115] });
  add(new THREE.SphereGeometry(1, 12, 8, 0, PI * 2, 0, PI / 2), '#E8B8A4', { p: [0, 0.025, 0.04], s: [0.055, 0.05, 0.075] });
});
// Candle tray in the front corner.
at([2.05, 0, 1.95], 0, () => {
  add(cyl(0.25, 0.22, 0.035, 26, 1), C.walnut, { p: [0, 0.02, 0] });
  for (const [x, z, h, r] of [[-0.07, -0.05, 0.22, 0.055], [0.09, -0.01, 0.14, 0.06], [-0.01, 0.11, 0.1, 0.05]]) {
    add(cyl(r, r, h, 16, 3), C.ivory, { p: [x, 0.037 + h / 2, z], glow: 0.14, occ: false });
    add(ball(0.02, 8), '#FFCB70', { p: [x, 0.037 + h + 0.035, z], s: [0.8, 1.9, 0.8], glow: 1.3, occ: false });
  }
});
// Floor lamp.
at([2.22, 0, 0.42], 0, () => {
  add(lathe([[0, 0], [0.15, 0], [0.15, 0.02], [0.02, 0.035], [0, 0.035]], 24), C.brass);
  add(cyl(0.013, 0.013, 1.4, 8, 12), C.brass, { p: [0, 0.72, 0] });
  add(lathe([[0.13, 0.3], [0.17, 0.2], [0.235, 0]], 28), '#F8D7A2', { p: [0, 1.38, 0], glow: 0.42, occ: false, cf: shade(0.3) });
  add(new THREE.CircleGeometry(0.125, 20), '#FFE9BE', { p: [0, 1.66, 0], r: [-PI / 2, 0, 0], glow: 0.7, occ: false });
});
// Yarn basket by the bed foot.
at([-2.2, 0, -0.18], 0, () => {
  add(lathe([[0, 0], [0.14, 0], [0.17, 0.08], [0.18, 0.2], [0.165, 0.2], [0.15, 0.05], [0, 0.05]], 22), C.oakL, { cf: (c, _x, y) => c.multiplyScalar(sin(y * 170) > 0 ? 1 : 0.82) });
  add(ball(0.085, 14), C.clay, { p: [-0.05, 0.19, 0.03] });
  add(ball(0.075, 14), C.sage, { p: [0.07, 0.18, 0.04] });
  add(ball(0.07, 14), C.gold, { p: [0.01, 0.19, -0.07] });
});

// --- sleeping cat (its own mesh, so it can breathe) -----------------------------
at([1.3, 0.02, 0.52], 0.5, () => {
  const o = { g: 'cat' }, fur = '#D98E4F';
  const tabby = (c, x, _y, z) => { if (sin(Math.atan2(z, x) * 13) > 0.45) c.set('#B86E38'); };
  add(new THREE.SphereGeometry(1, 32, 18), fur, { ...o, p: [0, 0.09, 0], s: [0.225, 0.115, 0.19], cf: tabby });
  add(new THREE.SphereGeometry(1, 20, 14), fur, { ...o, p: [0.14, 0.085, 0.13], s: [0.092, 0.078, 0.084], cf: (c, _x, y, z) => { if (z > 0.6 && y < 0.1) c.set('#F8E7CF'); } });
  for (const e of [-1, 1]) add(new THREE.ConeGeometry(0.032, 0.055, 8), '#B86E38', { ...o, p: [0.14 + e * 0.05, 0.168, 0.115], r: [0, 0, -e * 0.25] });
  add(tube([[-0.16, 0.05, -0.08], [-0.23, 0.04, 0.04], [-0.15, 0.04, 0.18], [0.0, 0.04, 0.215], [0.07, 0.04, 0.2]], 0.032, 24, 8), fur, { ...o, cf: (c, x, _y, z) => { if (sin((x - z) * 46) > 0.3) c.set('#B86E38'); } });
  add(ball(0.034, 10), '#F8E7CF', { ...o, p: [0.075, 0.04, 0.2] });
  for (const e of [-1, 1]) add(tube([[-0.022, 0, 0], [0, -0.01, 0.004], [0.022, 0, 0]], 0.0045, 6, 4), C.dark, { ...o, p: [0.14 + e * 0.034, 0.095, 0.213] });
  add(ball(0.009, 6), '#B4574A', { ...o, p: [0.14, 0.078, 0.216] });
});

// --- bake ------------------------------------------------------------------
const fairy = [0, 0.9, 1.8, 2.4].map((z) => ({ p: [-2.38, 2.36, z - 0.2], color: [1, 0.66, 0.3], power: 0.16, radius: 0.12 }));
bake({
  name: 'home_room',
  groups: ['room', 'walls', 'cat'],
  pivots: { cat: [1.3, 0.02, 0.52] },
  lights: [...LAMPS, ...fairy],
  sunDir: [0.3, 1.5, -2.75],
  generator: 'Study Stake make-home-glb',
});
