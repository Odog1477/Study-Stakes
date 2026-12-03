// Models the town in code and bakes assets/world/models/town_square.glb.
// Run: node tools/assets/make-town-glb.mjs   (RAYS=16 for a quick preview)
import * as THREE from 'three';
import { BENCHES, EDGE, FRONT, HIGH, LOW, POSTS, RIVER, SQUARE_BEDS, STAIRS, STALLS, TOWN_LAMPS, TREES, townHeight, WATER } from '../../src/world/core/townLayout.ts';
import { add, at, ball, bake, BOOKS, C, current, cyl, grid, hash, lathe, noise, pick, pot, rbox, rnd, rr, tube } from './bake.mjs';

const { PI, sin, cos, abs, min, max, hypot, floor, round } = Math;

// Pattern ids, drawn by src/world/render/townLook.ts.
const M = { plain: 0, brick: 1, setts: 2, ashlar: 3, slate: 4, boards: 5, stucco: 6, grass: 7, water: 8, flags: 9, rings: 10, leaf: 11, glass: 12 };
const STONE = '#B3A593', TRIM = '#EFE2C9', WALNUT = '#5A3D2D', SLATE = '#646A73', TILE = '#8F6454', BARK = '#5B4436', GOLD = '#FFC77D', IRON = '#33343C';

// Hard-edged box. Most joinery is this; far cheaper than a rounded one.
const box = (w, h, d, color, p, o = {}) => add(new THREE.BoxGeometry(w, h, d, max(1, round(w / 0.6)), max(1, round(h / 0.6)), 1), color, { p, ...o });

// --- ground --------------------------------------------------------------------
// Flat sheet with enough vertices for soft lamplight. `keep` cuts holes.
function sheet(x0, x1, z0, z1, y, color, mat, o = {}) {
  const c = o.cell ?? 0.5, nx = max(1, round((x1 - x0) / c)), nz = max(1, round((z1 - z0) / c));
  add(grid(nx, nz, (u, v) => [x0 + (x1 - x0) * u, typeof y === 'function' ? y(x0 + (x1 - x0) * u, z1 - (z1 - z0) * v) : y, z1 - (z1 - z0) * v]), color, { mat, thin: true, cf: o.cf });
}
const wear = (c, x, _y, z) => c.multiplyScalar(0.86 + 0.28 * noise(x * 0.55 + 30, z * 0.55 + 30));

current.g = 'ground';
sheet(-9, FRONT, -9, FRONT, 0, '#82796F', M.rings, { cf: wear });
sheet(-EDGE, FRONT, -EDGE, -9, 0, '#7C756E', M.setts, { cf: wear, cell: 1 }); // yards behind the buildings
sheet(-EDGE, -9, -9, 0.1, 0, '#7C756E', M.setts, { cf: wear, cell: 1 });
sheet(-EDGE, -9, 0.1, FRONT, 0, '#7C756E', M.setts, { cf: wear });
sheet(-EDGE, 20, -20.5, -EDGE, HIGH, '#8A8279', M.flags, { cf: wear });
sheet(-20.5, -EDGE, -14, 20, HIGH, '#7F776F', M.setts, { cf: wear });
sheet(-20, -EDGE, -20, -14, HIGH, '#78885C', M.grass, { cf: wear });
sheet(-EDGE, RIVER, FRONT, RIVER, LOW, '#8A8178', M.flags, { cf: wear });
sheet(FRONT, RIVER, -EDGE, FRONT, LOW, '#7C746C', M.setts, { cf: wear });
// Planted strips. Curbs make them read as designed, not left over.
function bed(x0, x1, z0, z1, flowers = true) {
  const y = townHeight((x0 + x1) / 2, (z0 + z1) / 2);
  for (const z of [z0, z1]) box(x1 - x0, 0.2, 0.14, STONE, [(x0 + x1) / 2, y + 0.08, z], { mat: M.ashlar });
  for (const x of [x0, x1]) box(0.14, 0.2, z1 - z0, STONE, [x, y + 0.08, (z0 + z1) / 2], { mat: M.ashlar });
  sheet(x0, x1, z0, z1, y + 0.11, '#5F6F48', M.grass);
  const n = round((x1 - x0) * (z1 - z0) * 5);
  for (let i = 0; i < n; i++) {
    const x = rr(x0 + 0.2, x1 - 0.2), z = rr(z0 + 0.2, z1 - 0.2);
    tuft(x, y + 0.1, z, rr(0.16, 0.34), flowers && rnd() < 0.55 ? pick(['#E9D9C0', '#B9A3C9', '#D98F7C', '#E6B565']) : null);
  }
}
function tuft(x, y, z, h, flower) {
  for (let k = 0; k < 4; k++) {
    const a = k * 1.57 + x * 7, d = h * 0.5;
    add(grid(1, 1, (u, v) => [cos(a) * v * d + (u - 0.5) * 0.09 * sin(a), v * h, sin(a) * v * d - (u - 0.5) * 0.09 * cos(a)]), pick(['#6C7F4B', '#869A5C', '#566C46']), { p: [x, y, z], thin: true, occ: false });
  }
  if (flower) add(new THREE.OctahedronGeometry(0.055), flower, { p: [x, y + h, z], occ: false });
}

for (const b of SQUARE_BEDS) { bed(...b); const [x0, x1, z0, z1] = b, n = round((x1 - x0) * (z1 - z0) * 1.6); for (let i = 0; i < n; i++) leafy([rr(x0 + 0.35, x1 - 0.35), 0.34, rr(z0 + 0.35, z1 - 0.35)], 0.3, 34, 0.1, pick(['#60774A', '#7C8F5A', '#8C7A52'])); }

// Steps, with side walls.
for (const s of STAIRS) {
  const X = s.along === 'x', a0 = X ? s.minX : s.minZ, a1 = X ? s.maxX : s.maxZ, n = round(abs(s.y[0] - s.y[1]) / 0.17), run = (a1 - a0) / n, rise = (s.y[0] - s.y[1]) / n;
  const wide = X ? s.maxZ - s.minZ : s.maxX - s.minX, mid = X ? (s.minZ + s.maxZ) / 2 : (s.minX + s.maxX) / 2;
  for (let i = 0; i < n; i++) {
    const t = a0 + run * (i + 0.5), y = s.y[0] - rise * (i + 0.5), g = new THREE.BoxGeometry(X ? run + 0.04 : wide, 0.3, X ? wide : run + 0.04, X ? 1 : 5, 1, X ? 5 : 1);
    add(g, '#B8AB9A', { p: [X ? t : mid, y - 0.11, X ? mid : t], mat: M.ashlar, cf: (c, _x, yy) => { if (yy > 0.1) c.multiplyScalar(1.06); } });
  }
  for (const e of [-1, 1]) for (let i = 0; i < n; i += 2) {
    const t = a0 + run * (i + 1), y = s.y[0] - rise * (i + 1), q = mid + e * (wide / 2 + 0.1);
    box(X ? run * 2.02 : 0.2, 1.5, X ? 0.2 : run * 2.02, STONE, [X ? t : q, y - 0.35, X ? q : t], { mat: M.ashlar });
  }
}

// Retaining walls with a coping and iron railing.
function wall(x0, z0, x1, z1, top, bottom, rail = true) {
  const X = abs(x1 - x0) > abs(z1 - z0), len = X ? x1 - x0 : z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, h = top - bottom;
  add(rbox(X ? len : 0.34, h, X ? 0.34 : len, 0.02, 0.55), '#A08E7E', { p: [cx, bottom + h / 2, cz], mat: M.ashlar, cf: (c, x, y, z) => c.multiplyScalar(0.8 + 0.3 * noise((x + z) * 0.8 + 9, y + 9)) });
  box(X ? len : 0.46, 0.12, X ? 0.46 : len, '#C4B7A3', [cx, top + 0.06, cz]);
  if (!rail) return;
  const n = round(len / 0.24);
  for (let i = 0; i <= n; i++) {
    const t = -len / 2 + (len * i) / n, big = i % 8 === 0;
    add(cyl(big ? 0.035 : 0.013, big ? 0.035 : 0.013, big ? 0.86 : 0.74, 4), IRON, { p: [cx + (X ? t : 0), top + (big ? 0.5 : 0.46), cz + (X ? 0 : t)], occ: false });
    if (big) add(ball(0.06, 6), IRON, { p: [cx + (X ? t : 0), top + 0.96, cz + (X ? 0 : t)], occ: false });
  }
  for (const y of [0.22, 0.82]) box(X ? len : 0.04, 0.035, X ? 0.04 : len, IRON, [cx, top + y, cz], { occ: false });
}
wall(-EDGE, -EDGE - 0.1, 5, -EDGE - 0.1, HIGH, 0); wall(7.4, -EDGE - 0.1, 13, -EDGE - 0.1, HIGH, LOW);
wall(-EDGE - 0.1, -EDGE, -EDGE - 0.1, -2.3, HIGH, 0); wall(-EDGE - 0.1, 0.1, -EDGE - 0.1, 13.2, HIGH, LOW);
wall(-EDGE, FRONT, -1.2, FRONT, 0, LOW); wall(1.8, FRONT, FRONT, FRONT, 0, LOW);
wall(FRONT, -EDGE, FRONT, 1, 0, LOW); wall(FRONT, 4, FRONT, FRONT, 0, LOW);
wall(-40, RIVER, RIVER, RIVER, LOW, WATER - 0.6); wall(RIVER, -40, RIVER, RIVER, LOW, WATER - 0.6);

// --- openings ---------------------------------------------------------------------
// Everything below is drawn on a facade that faces local +z at z = 0.
const ROOMS = ['#F5AE5E', '#EFA04E', '#F7BE78', '#E8934A'];
function pane(x, y, w, h, z, lit = 0.62) {
  const on = lit > 0;
  add(new THREE.PlaneGeometry(w, h, 2, 3), on ? pick(ROOMS) : '#51617A', { p: [x, y + h / 2, z], mat: M.glass, glow: on ? lit * rr(0.5, 0.95) : 0, occ: false, cf: (c, px, py) => {
    if (!on) return;
    c.multiplyScalar(0.62 + 0.45 * (0.5 + py / h));
    if (abs(px) > w * 0.4) c.lerp(new THREE.Color('#C98A5B'), 0.5); // drawn curtains
  } });
}
let distant = false; // houses on the hill get simpler joinery
function windowAt(x, y, w, h, o = {}) {
  const t = o.trim ?? TRIM, lit = o.dark ? 0 : 0.62;
  pane(x, y, w, h, distant ? 0.05 : 0.03, lit);
  if (distant) {
    add(new THREE.PlaneGeometry(w + 0.26, h + 0.26), t, { p: [x, y + h / 2, 0.03], occ: false });
    add(new THREE.PlaneGeometry(0.05, h), t, { p: [x, y + h / 2, 0.07], occ: false }); add(new THREE.PlaneGeometry(w, 0.05), t, { p: [x, y + h * 0.55, 0.07], occ: false });
    return;
  }
  for (const e of [-1, 1]) box(0.1, h + 0.1, 0.12, t, [x + e * (w / 2 + 0.03), y + h / 2, 0.05]);
  box(w + 0.3, 0.14, 0.15, t, [x, y + h + 0.07, 0.06]);
  box(w + 0.36, 0.08, 0.24, t, [x, y - 0.05, 0.1]);
  box(0.035, h, 0.04, t, [x, y + h / 2, 0.05], { occ: false });
  for (const k of o.tall ? [0.33, 0.66] : [0.55]) box(w, 0.035, 0.04, t, [x, y + h * k, 0.05], { occ: false });
  if (o.shutter) for (const e of [-1, 1]) {
    box(w * 0.48, h + 0.06, 0.05, o.shutter, [x + e * (w * 0.76 + 0.07), y + h / 2, 0.06], { mat: M.boards });
  }
  if (o.flowers) {
    box(w + 0.2, 0.2, 0.24, WALNUT, [x, y - 0.2, 0.2], { mat: M.boards });
    for (let i = 0; i < 9; i++) leafy([x - w / 2 + (w * i) / 8, y - 0.04 - (i % 3) * 0.04, 0.24 + (i % 2) * 0.08], 0.14, 5, 0.12, i % 2 ? pick(['#D98F7C', '#E9D9C0', '#B9A3C9', '#E6B565']) : '#6F8350');
  }
}
function door(x, w, h, color, o = {}) {
  box(w + 0.34, h + 0.2, 0.14, o.trim ?? TRIM, [x, (h + 0.2) / 2, 0.03]);
  box(w, h, 0.08, color, [x, h / 2, 0.1], { mat: M.boards });
  box(w * 0.62, h * 0.3, 0.02, GOLD, [x, h * 0.72, 0.15], { glow: 0.6, occ: false });
  box(w * 0.66, 0.03, 0.03, color, [x, h * 0.72, 0.17], { occ: false }); box(0.03, h * 0.3, 0.03, color, [x, h * 0.72, 0.17], { occ: false });
  box(w * 0.62, h * 0.34, 0.03, color, [x, h * 0.3, 0.15], { cf: (c) => c.multiplyScalar(1.18) });
  add(ball(0.04, 6), C.brass, { p: [x + w * 0.36, h * 0.48, 0.18], occ: false });
  box(w + 0.6, 0.12, 0.55, '#C0B29E', [x, 0.04, 0.3], { mat: M.ashlar });
}
const hexes = ['#E9D9C0', '#B9A3C9', '#D98F7C', '#E6B565'];
function sconce(x, y, z = 0.32) {
  add(tube([[x, y + 0.3, 0.02], [x, y + 0.42, z * 0.6], [x, y + 0.24, z]], 0.018, 8, 4), IRON, { occ: false });
  add(cyl(0.1, 0.07, 0.24, 6), GOLD, { p: [x, y + 0.05, z], glow: 0.95, occ: false });
  add(new THREE.ConeGeometry(0.15, 0.13, 6), IRON, { p: [x, y + 0.23, z], occ: false });
}
function awning(x, w, y, a, b) {
  const n = round(w / 0.3);
  for (let i = 0; i < n; i++) {
    add(grid(1, 3, (u, v) => [x - w / 2 + ((i + u) * w) / n, y - 0.48 * (1 - v) - 0.05 * sin(PI * v), 0.95 * (1 - v) + 0.08]), i % 2 ? a : b, { thin: true });
    add(grid(2, 1, (u, v) => [x - w / 2 + ((i + u) * w) / n, y - 0.48 - 0.16 * (1 - v) - 0.05 * sin(u * PI) * (1 - v), 1.03]), i % 2 ? a : b, { thin: true, occ: false });
  }
}
// Glazed shopfront: timber frame, stall riser, fascia and hanging sign.
function shopfront(w, color, o) {
  const h = 2.35, dx = o.door ?? 0, dw = 0.95;
  box(w, 0.5, 0.2, color, [0, 0.25, 0.1], { mat: M.boards });
  box(w + 0.2, 0.46, 0.26, color, [0, h + 0.16, 0.12]);
  box(w + 0.34, 0.08, 0.38, TRIM, [0, h + 0.43, 0.16]);
  box(w * 0.56, 0.2, 0.02, GOLD, [0, h + 0.16, 0.26], { glow: 0.22, occ: false, cf: (c, x) => { if (abs(sin(x * 24)) < 0.35) c.multiplyScalar(0.25); } });
  const bays = [[-w / 2 + 0.08, dx - dw / 2 - 0.1], [dx + dw / 2 + 0.1, w / 2 - 0.08]].filter(([a, b]) => b - a > 0.4);
  for (const [a, b] of bays) {
    const m = (a + b) / 2, bw = b - a;
    pane(m, 0.5, bw, h - 0.55, 0.1, 0.72);
    box(bw - 0.1, 0.04, 0.3, WALNUT, [m, 0.95, 0.16], { occ: false });
    o.goods?.(m, bw);
    for (let x = a; x <= b + 0.01; x += bw / max(1, round(bw / 0.7))) box(0.06, h - 0.5, 0.1, color, [x, 0.5 + (h - 0.55) / 2, 0.17], { occ: false });
    box(bw, 0.06, 0.1, color, [m, 1.85, 0.17], { occ: false });
  }
  for (const e of [-1, 1]) box(0.2, h, 0.24, color, [e * (w / 2 + 0.02), h / 2, 0.12]);
  door(dx, dw - 0.15, 2.05, o.doorColor ?? color, { trim: color });
  if (o.awning) awning(0, w + 0.1, h + 0.02, ...o.awning);
  if (o.sign) { // hanging sign on an iron bracket
    const x = -w / 2 - 0.05;
    box(0.04, 0.04, 0.95, IRON, [x, 3.3, 0.5], { occ: false });
    add(cyl(0.34, 0.34, 0.06, 20), WALNUT, { p: [x, 2.88, 0.62], r: [0, 0, PI / 2], occ: false });
    add(cyl(0.28, 0.28, 0.08, 20), o.sign, { p: [x, 2.88, 0.62], r: [0, 0, PI / 2], glow: 0.15, occ: false });
  }
}

// --- buildings -------------------------------------------------------------------------
function pitched(w, d, rise, y, color, o = {}) { // ridge runs along x
  const half = d / 2 + 0.34, len = hypot(half, rise), tilt = Math.atan2(rise, half);
  for (const e of [1, -1]) add(rbox(w + 0.5, 0.13, len, 0.015, distant ? 1.2 : 0.5), color, { p: [0, y + rise / 2, -d / 2 + (e * half) / 2], r: [e * tilt, 0, 0], mat: M.slate });
  box(w + 0.56, 0.12, 0.22, color, [0, y + rise + 0.05, -d / 2], { cf: (c) => c.multiplyScalar(0.75) });
  for (const e of [1, -1]) {
    add(grid(distant ? 3 : 6, distant ? 2 : 5, (u, v) => [(e * w) / 2, y + (rise - 0.1) * v, -d / 2 + e * (0.5 - u) * d * (1 - v)]), o.wall, { mat: o.mat, thin: true });
    for (const s of [1, -1]) add(rbox(0.08, 0.2, len, 0.01, 2), TRIM, { p: [e * (w / 2 + 0.27), y + rise / 2 - 0.04, -d / 2 + (s * half) / 2], r: [s * tilt, 0, 0] });
  }
  box(w + 0.4, 0.1, 0.12, '#4B4A50', [0, y - 0.02, half - d / 2 + 0.02], { occ: false }); // gutter
  for (const x of o.dormers ?? []) dormer(x, y, rise, d, color, o);
  for (const [x, z] of o.chimneys ?? [[w * 0.36, -d / 2 - 0.1]]) {
    box(0.6, 1.5, 0.5, '#9A5D49', [x, y + rise + 0.1, z], { mat: M.brick });
    box(0.72, 0.12, 0.62, STONE, [x, y + rise + 0.88, z]);
    for (const e of [-0.15, 0.15]) add(cyl(0.08, 0.1, 0.32, 7), '#B5694E', { p: [x + e, y + rise + 1.08, z] });
  }
}
function dormer(x, y, rise, d, color, o) {
  const z = -0.55, yy = y + 0.28;
  box(0.95, 1.0, 1.4, o.wall, [x, yy + 0.4, z - 0.6], { mat: o.mat });
  at([x, yy, z + 0.11], 0, () => windowAt(0, 0.18, 0.5, 0.6, {}));
  for (const e of [1, -1]) add(rbox(0.78, 0.08, 1.8, 0.01, 1), color, { p: [x + e * 0.3, yy + 1.08, z - 0.55], r: [0, 0, -e * 0.62], mat: M.slate });
  add(grid(2, 2, (u, v) => [x + (u - 0.5) * 0.95 * (1 - v), yy + 0.88 + 0.36 * v, z + 0.12]), o.wall, { thin: true });
}
function gabled(w, d, rise, y, color, o) { // ridge runs along z, gable to the street
  at([0, 0, -d / 2], PI / 2, () => at([0, 0, w / 2], 0, () => pitched(d, w, rise, y, color, { ...o, chimneys: [[d * 0.1, -w * 0.3]], dormers: [] })));
  if (w > 3) at([0, y, 0], 0, () => windowAt(0, 0.35, 0.62, 0.8, { trim: o.trim }));
}
/** Two-storey house. Origin is the middle of its front, at street level. */
function house(x, y, z, face, o) {
  at([x, y, z], face === 'x' ? PI / 2 : 0, () => {
    const { w, d = 4, wall, mat = M.stucco, roof, rise = 1.55, ground = 2.65, upper = 1.8, n = 3 } = o, h = ground + upper, trim = o.trim ?? TRIM;
    add(rbox(w, h, d, 0.02, distant ? 1.3 : 0.55), wall, { p: [0, h / 2, -d / 2], mat, cf: (c, px, py) => c.multiplyScalar((0.82 + 0.22 * min(1, (py + h / 2) / 1.2)) * (0.93 + 0.14 * noise(px * 1.3 + x, py * 1.3 + z + 50))) });
    box(w + 0.16, 0.42, 0.16, STONE, [0, 0.21, 0.02], { mat: M.ashlar });
    box(w + 0.12, 0.13, 0.14, trim, [0, ground + 0.1, 0.03]);
    box(w + 0.24, 0.2, 0.28, trim, [0, h - 0.06, 0.08]);
    if (o.quoins) for (let i = 0; i < 10; i++) for (const e of [-1, 1]) box(i % 2 ? 0.26 : 0.4, 0.36, 0.1, trim, [e * (w / 2 - (i % 2 ? 0.1 : 0.17)), 0.62 + i * 0.4, 0.02]);
    if (o.timber) {
      for (let i = 0; i <= n; i++) box(0.14, upper, 0.1, WALNUT, [-w / 2 + 0.08 + ((w - 0.16) * i) / n, ground + upper / 2 + 0.05, 0.03], { mat: M.boards });
      for (const e of [-1, 1]) add(new THREE.BoxGeometry(0.11, 1.5, 0.08), WALNUT, { p: [e * (w / 2 - w / n / 2), ground + 0.6, 0.03], r: [0, 0, e * 0.6], occ: false });
    }
    for (let i = 0; i < n; i++) {
      const wx = -w / 2 + (w * (i + 0.5)) / n;
      windowAt(wx, ground + 0.5, o.ww ?? 0.66, 1.12, { trim, dark: rnd() < 0.16, shutter: o.shutter, flowers: o.flowers?.includes(i) });
    }
    if (o.shop) shopfront(w - 0.4, o.shop.color, o.shop);
    else {
      const dx = o.doorAt ?? 0;
      door(dx, 0.92, 2.0, o.door ?? WALNUT, { trim });
      if (o.steps !== false) box(1.5, 0.1, 0.9, '#C0B29E', [dx, 0, 0.45], { mat: M.ashlar });
      for (let i = 0; i < n; i++) { const wx = -w / 2 + (w * (i + 0.5)) / n; if (abs(wx - dx) > 0.75) windowAt(wx, 0.95, o.ww ?? 0.66, 1.2, { trim, shutter: o.shutter, flowers: o.flowers?.includes(i + 10) }); }
    }
    // The side the camera can see, on houses that stand free.
    if (o.side) at([face === 'x' ? -w / 2 : w / 2, 0, -d / 2], face === 'x' ? -PI / 2 : PI / 2, () => {
      for (const k of [-1, 1]) { windowAt(k * d * 0.24, ground + 0.5, 0.6, 1.05, { trim, dark: k < 0 }); windowAt(k * d * 0.24, 0.95, 0.6, 1.15, { trim }); }
      box(d + 0.1, 0.42, 0.12, STONE, [0, 0.21, 0.02], { mat: M.ashlar });
      box(d + 0.1, 0.13, 0.12, trim, [0, ground + 0.1, 0.03]);
    });
    if (o.front === 'gable') gabled(w, d, rise, h, roof, { wall, mat, trim });
    else pitched(w, d, rise, h, roof, { wall, mat, dormers: o.dormers, chimneys: o.chimneys });
    o.extra?.(w, d, h);
  });
}

// --- planting ---------------------------------------------------------------------------
// A cluster of real leaves, shaded as one soft volume.
function leafy(p, r, n, size, color, o = {}) {
  for (let i = 0; i < n; i++) {
    const u = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + p[0] * 5, q = Math.sqrt(1 - u * u), k = r * rr(0.72, 1.05), s = size * rr(0.75, 1.25);
    const c = [p[0] + cos(a) * q * k, p[1] + u * k * (o.flat ?? 0.85), p[2] + sin(a) * q * k], t = rr(0, 6.3);
    // Diamond leaf lying roughly on the surface of the cluster, tilted at random.
    const nx = cos(a) * q + rr(-0.5, 0.5), ny = u + rr(-0.2, 0.7), nz = sin(a) * q + rr(-0.5, 0.5), N = new THREE.Vector3(nx, ny, nz).normalize();
    const A = new THREE.Vector3(cos(t), 0.2, sin(t)).cross(N).normalize(), B = N.clone().cross(A);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1].flatMap((_, j) => { const e = [[1, 0], [0, 0.55], [-1, 0], [0, -0.55]][j]; return [0, 1, 2].map((m) => c[m] + s * (A.getComponent(m) * e[0] + B.getComponent(m) * e[1])); }), 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(12).fill(0.577), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const l = 0.66 + 0.4 * max(-0.5, u) + rr(-0.16, 0.2);
    add(g, color, { thin: true, round: [p[0], p[1] - r * 0.35, p[2]], occ: o.occ ?? i % 3 === 0, glow: o.glow ?? 0, cf: (cc) => cc.multiplyScalar(l) });
  }
}
function tree(x, y, z, s, colors, n = 70, glow = 0) {
  at([x, y, z], 0, () => {
    add(tube([[0, -0.1, 0], [0.06 * s, 0.9 * s, 0.03], [-0.05 * s, 1.8 * s, 0], [0.03, 2.8 * s, 0]], 0.13 * s, 10, 7), BARK, { mat: M.boards });
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + x, X = cos(a), Z = sin(a), c = pick(colors);
      add(tube([[0, 1.3 * s, 0], [X * 0.4 * s, 1.9 * s, Z * 0.4 * s], [X * 0.85 * s, 2.5 * s, Z * 0.85 * s]], 0.05 * s, 5, 5), BARK, { occ: false });
      add(new THREE.IcosahedronGeometry(0.46 * s, 1), c, { p: [X * 0.8 * s, 2.7 * s, Z * 0.8 * s], cf: (k) => k.multiplyScalar(0.72), glow });
      leafy([X * 0.8 * s, (2.65 + 0.25 * (i % 2)) * s, Z * 0.8 * s], 0.86 * s, n, 0.125 * Math.sqrt(s), c, { glow });
    }
    add(new THREE.IcosahedronGeometry(0.58 * s, 1), colors[0], { p: [0, 3.3 * s, 0], cf: (k) => k.multiplyScalar(0.72), glow });
    leafy([0, 3.35 * s, 0], 1.0 * s, n + 30, 0.125 * Math.sqrt(s), colors[0], { glow });
  });
}
function pine(x, y, z, s) {
  add(cyl(0.08 * s, 0.14 * s, 0.9 * s, 6), BARK, { p: [x, y + 0.4 * s, z] });
  const c = pick(['#3F5A4C', '#4A6552', '#375146']);
  for (let i = 0; i < 5; i++) {
    const r = (1.25 - i * 0.23) * s, n = 9;
    add(grid(n, 2, (u, v) => { const a = -u * PI * 2 + i, k = r * (1 - v * 0.92) * (round(u * n) % 2 ? 1 : 0.78); return [x + cos(a) * k, y + (0.75 + i * 0.62 + v * 1.0) * s, z + sin(a) * k]; }), c, { thin: true, cf: (cc, _x, yy) => cc.multiplyScalar(0.75 + 0.12 * ((yy - y) / s)) });
  }
}
const hedge = (x, y, z, w, h, d) => { box(w, h, d, '#4A5C40', [x, y + h / 2, z], { mat: M.leaf }); for (let i = 0; i < w * d * 30 + w * 6; i++) leafy([x + rr(-w, w) / 2, y + h * rr(0.6, 1.05), z + d / 2 + rr(-0.5, 0.05) * d], 0.1, 2, 0.1, '#6B7F52', { occ: false }); };
function ivy(x0, x1, y0, y1, z) {
  const n = round((x1 - x0) * (y1 - y0) * 34);
  for (let i = 0; i < n; i++) { const x = rr(x0, x1), t = rnd() ** 1.6, y = y1 - (y1 - y0) * t; if (noise(x * 2 + 5, y * 1.2) < 0.3 + t * 0.3) continue; leafy([x, y, z + 0.05], 0.05, 1, rr(0.1, 0.17), pick(['#5F7A48', '#7B9357', '#8A6A48']), { occ: false }); }
}
const planter = (x, y, z, s = 1, c = '#B06A50') => at([x, y, z], 0, () => { pot(0.28 * s, 0.42 * s, c); leafy([0, 0.72 * s, 0], 0.36 * s, 46, 0.12, '#60774A'); leafy([0, 0.8 * s, 0], 0.36 * s, 12, 0.08, pick(hexes)); });

// --- the square's buildings -----------------------------------------------------------------
current.g = 'north';
// Town hall: stone, formal, clock tower. The hub's landmark.
at([0.5, 0, -8.9], 0, () => {
  const w = 6.4, d = 4.4, h = 5.2, s = '#CBB99B';
  add(rbox(w, h, d, 0.02, 0.5), s, { p: [0, h / 2, -d / 2], mat: M.ashlar, cf: (c, _x, y) => c.multiplyScalar(0.84 + 0.2 * min(1, (y + h / 2) / 1.5)) });
  box(w + 0.3, 0.6, 0.3, '#A99A85', [0, 0.3, 0], { mat: M.ashlar });
  box(w + 0.3, 0.2, 0.3, TRIM, [0, 2.9, 0.06]); box(w + 0.5, 0.3, 0.5, TRIM, [0, h, 0.1]);
  for (const x of [-2.5, 2.5]) { windowAt(x, 0.95, 0.85, 1.6, { tall: true }); windowAt(x, 3.3, 0.85, 1.4, { tall: true }); }
  for (const x of [-3.05, -1.75, 1.75, 3.05]) { box(0.3, h - 0.6, 0.18, TRIM, [x, h / 2 + 0.3, 0.06]); }
  pitched(w, d, 1.5, h + 0.1, SLATE, { wall: s, mat: M.ashlar, chimneys: [[-2.4, -3]] });
  at([0, 0, 0.5], 0, () => { // tower
    add(rbox(2.5, 8.6, 2.3, 0.02, 0.5), '#D3C2A5', { p: [0, 4.3, -1.15], mat: M.ashlar });
    for (const y of [2.9, 5.4, 8.5]) box(2.75, 0.2, 2.55, TRIM, [0, y, -1.15]);
    for (const e of [-1, 1]) for (let i = 0; i < 20; i++) box(i % 2 ? 0.24 : 0.38, 0.34, 0.08, TRIM, [e * (1.13 - (i % 2 ? 0 : 0.06)), 0.6 + i * 0.4, 0.02], { occ: false });
    windowAt(0, 3.45, 1.0, 1.5, { tall: true });
    for (const r of [0, PI / 2]) at([r ? 1.25 : 0, 7, r ? -1.15 : 0], r, () => {
      add(new THREE.CircleGeometry(0.78, 30), '#FFE3B0', { p: [0, 0, 0.05], glow: 0.62, occ: false });
      add(new THREE.TorusGeometry(0.82, 0.08, 6, 30), C.brass, { p: [0, 0, 0.05] });
      for (let i = 0; i < 12; i++) box(0.04, 0.13, 0.02, IRON, [sin(i * PI / 6) * 0.64, cos(i * PI / 6) * 0.64, 0.08], { r: [0, 0, -i * PI / 6], occ: false });
      box(0.05, 0.55, 0.02, IRON, [0.07, 0.24, 0.1], { r: [0, 0, -0.3], occ: false }); box(0.06, 0.4, 0.02, IRON, [-0.17, -0.06, 0.1], { r: [0, 0, 1.25], occ: false });
    });
    for (const e of [-1, 1]) for (const f of [0, -2.1]) box(0.22, 1.2, 0.22, TRIM, [e * 1.05, 9.2, f - 0.1]);
    add(lathe([[0.5, 0], [0.42, 0.12], [0.32, 0.4], [0.26, 0.62], [0, 0.72]], 16), C.brass, { p: [0, 8.8, -1.15], glow: 0.2 }); box(1.9, 0.1, 0.1, WALNUT, [0, 9.56, -1.15]);
    box(2.7, 0.16, 2.5, TRIM, [0, 9.86, -1.15]);
    add(new THREE.ConeGeometry(1.85, 2.6, 4, 6), SLATE, { p: [0, 11.2, -1.15], r: [0, PI / 4, 0], mat: M.slate });
    add(cyl(0.02, 0.03, 0.9, 5), C.brass, { p: [0, 12.8, -1.15] }); add(ball(0.1, 8), C.brass, { p: [0, 12.5, -1.15] });
    box(1.9, 3.0, 0.2, TRIM, [0, 1.5, 0.05]);
    at([0, 0.35, 0.1], 0, () => door(0, 1.25, 2.3, '#4F5F52'));
    for (let i = 0; i < 2; i++) box(2.9 - i * 0.4, 0.17, 0.5, '#C0B29E', [0, 0.08 + i * 0.17, 0.5 - i * 0.22], { mat: M.ashlar });
    sconce(-1.2, 2.0); sconce(1.2, 2.0);
  });
  for (const x of [-2.5, 2.5]) planter(x * 0.92, 0, 0.55, 1.15, '#8E8578');
});
// Cafe on the corner.
house(-6.1, 0, -8.9, 'z', { w: 4.2, wall: '#8A4F3F', mat: M.brick, roof: SLATE, n: 3, dormers: [-1, 1], flowers: [0, 2], shop: { color: '#46594C', door: 0.9, awning: ['#E9DCC2', '#6F8468'], sign: '#D9A860', goods: (m) => { for (let i = 0; i < 4; i++) add(ball(0.09, 8), pick(['#B9763E', '#D59A5A', '#8E5430']), { p: [m - 0.4 + i * 0.25, 1.05, 0.16], s: [1.3, 0.8, 1], occ: false }); } }, extra: () => sconce(-1.95, 1.9) });
for (const [x, z] of [[-6.7, -7.3], [-4.9, -7.2]]) at([x, 0, z], x, () => {
  add(cyl(0.34, 0.34, 0.04, 16), '#D9C6A4', { p: [0, 0.74, 0] }); add(cyl(0.03, 0.03, 0.72, 5), IRON, { p: [0, 0.37, 0] }); add(cyl(0.2, 0.22, 0.04, 10), IRON, { p: [0, 0.02, 0] });
  add(lathe([[0.03, 0], [0.05, 0.05], [0.05, 0.1]], 8), '#F2E6D2', { p: [0.1, 0.76, 0.05] }); add(cyl(0.035, 0.035, 0.09, 8), GOLD, { p: [-0.1, 0.81, -0.04], glow: 0.9, occ: false });
  for (const e of [-1, 1]) at([e * 0.55, 0, 0], e * PI / 2, () => { box(0.34, 0.04, 0.34, '#8C5A3C', [0, 0.44, 0]); box(0.34, 0.4, 0.03, '#8C5A3C', [0, 0.68, 0.16], { mat: M.boards }); for (const a of [-0.14, 0.14]) for (const b of [-0.14, 0.14]) box(0.025, 0.44, 0.025, IRON, [a, 0.22, b], { occ: false }); });
});
// Bakery, beyond the long steps.
house(9.25, 0, -8.9, 'z', { w: 3.5, wall: '#D7BE98', roof: TILE, n: 2, front: 'gable', timber: true, side: true, flowers: [0, 1], shop: { color: '#8D5A41', door: -0.7, awning: ['#F0E3CB', '#B86E54'], sign: '#E6B565' } });

// West row: the shopping side.
current.g = 'west';
house(-8.9, 0, -5.05, 'x', { w: 4.5, wall: '#7F92A0', roof: TILE, n: 3, dormers: [0], side: true, shop: { color: '#54392B', door: 0, sign: '#8FA6B8', goods: (m, w) => { box(0.5, 0.3, 0.12, '#A9714B', [m, 1.15, 0.16], { occ: false }); box(0.5, 0.32, 0.05, '#A9714B', [m, 1.35, 0.12], { occ: false }); add(cyl(0.08, 0.14, 0.16, 10), '#FFE3B0', { p: [m + w * 0.3, 1.45, 0.16], glow: 0.5, occ: false }); } }, quoins: true });
house(-8.9, 0, 2.45, 'x', { w: 4.2, wall: '#B9967F', mat: M.brick, roof: SLATE, n: 3, shop: { color: '#7C6A86', door: 1.2, awning: ['#EDE0CC', '#8F7B9B'], sign: '#B9A3C9', goods: (m) => { for (const e of [-0.25, 0.25]) { add(lathe([[0.04, 0], [0.13, 0.2], [0.09, 0.36], [0.14, 0.5], [0.04, 0.58]], 10), pick(['#C97B5F', '#A3B094', '#8FA6B8']), { p: [m + e, 0.98, 0.14], occ: false }); } } }, flowers: [0, 1, 2] });
house(-8.9, 0, 6.75, 'x', { w: 3.9, wall: '#E1CFAE', roof: '#6A5148', n: 2, front: 'gable', timber: true, side: true, shop: { color: '#3F5563', door: 0.9, sign: '#E9DCC2', goods: (m, w) => { for (let i = 0; i < 9; i++) box(0.05, rr(0.22, 0.32), 0.14, pick(BOOKS), [m - w * 0.36 + i * 0.075, 1.12, 0.16], { occ: false }); } } });
at([-8, 0, 6.6], PI / 2, () => { // flower cart
  box(1.1, 0.34, 0.6, '#6F8468', [0, 0.62, 0], { mat: M.boards });
  for (const e of [-1, 1]) add(new THREE.TorusGeometry(0.28, 0.035, 6, 18), WALNUT, { p: [0.25, 0.3, e * 0.34] });
  for (let i = 0; i < 9; i++) leafy([-0.45 + (i % 5) * 0.22, 0.92 + (i % 2) * 0.08, i < 5 ? 0.15 : -0.12], 0.17, 16, 0.08, hexes[i % 4]);
});
ivyOn(-8.9, 0, 8.2);
function ivyOn(x, y, z) { at([x, y, z], PI / 2, () => ivy(-0.2, 0.5, 0.4, 4.2, 0.06)); }

// --- upper terrace ------------------------------------------------------------------------------
current.g = 'library';
at([1, HIGH, -18], 0, () => {
  const w = 7.6, d = 4.8, h = 4.1, s = '#BFAE95';
  add(rbox(w, h, d, 0.02, 0.5), s, { p: [0, h / 2, -d / 2], mat: M.ashlar, cf: (c, _x, y) => c.multiplyScalar(0.85 + 0.2 * min(1, (y + h / 2) / 1.2)) });
  box(w + 0.3, 0.5, 0.3, '#A09180', [0, 0.25, 0], { mat: M.ashlar });
  box(w + 0.4, 0.28, 0.45, TRIM, [0, h, 0.1]);
  for (const x of [-3.0, -1.85, 1.85, 3.0]) windowAt(x, 0.85, 0.72, 2.55, { tall: true });
  for (const x of [-3.6, -2.42, 2.42, 3.6]) box(0.26, h - 0.5, 0.28, TRIM, [x, h / 2 + 0.2, 0.1]);
  pitched(w, d, 1.9, h + 0.1, '#4E6270', { wall: s, mat: M.ashlar, dormers: [-2.5, 2.5], chimneys: [[3, -3]] });
  at([0, 0, 0.35], 0, () => { // entrance bay
    box(2.3, h + 0.4, 0.8, '#D0BFA3', [0, (h + 0.4) / 2, -0.4], { mat: M.ashlar });
    add(grid(8, 4, (u, v) => [(u - 0.5) * 2.7 * (1 - v), h + 0.4 + 1.1 * v, 0.04]), '#D0BFA3', { thin: true, mat: M.ashlar });
    for (const e of [1, -1]) add(rbox(1.75, 0.12, 1.4, 0.01, 1), '#4E6270', { p: [e * 0.68, h + 0.98, -0.5], r: [0, 0, -e * 0.68], mat: M.slate });
    add(new THREE.CircleGeometry(0.42, 20), GOLD, { p: [0, h - 0.45, 0.05], glow: 0.6, occ: false }); add(new THREE.TorusGeometry(0.44, 0.06, 6, 22), TRIM, { p: [0, h - 0.45, 0.06] });
    at([0, 0.1, 0.02], 0, () => door(0, 1.3, 2.4, '#5C3A2C')); sconce(-0.98, 1.9); sconce(0.98, 1.9);
  });
  for (const x of [-1.6, 1.6]) planter(x, 0, 0.7, 1.1, '#8E8578');
  ivy(-3.8, -3.0, 0.6, 3.9, 0.2); ivy(2.7, 3.8, 0.8, 4, 0.2);
});
house(-9.2, HIGH, -18, 'z', { w: 4.4, wall: '#A35F49', mat: M.brick, roof: SLATE, n: 3, door: '#3F5563', doorAt: 1.2, flowers: [1], side: true });
house(8.9, HIGH, -18, 'z', { w: 4, wall: '#DCC8A3', roof: TILE, n: 2, door: '#6F8468', timber: true, front: 'gable', flowers: [0, 1], doorAt: -0.9 });
bed(-6.6, -4.0, -17.9, -16.5); bed(5.2, 6.6, -17.9, -16.7);

current.g = 'lane';
const LANE = [
  [-10.4, 3.9, '#8FA08A', M.stucco, SLATE, '#5A3D2D', {}], [-6.2, 3.9, '#96523F', M.brick, '#5D5A66', '#2F4858', { quoins: true, dormers: [0] }],
  [-1.6, 4.2, '#E3D0AE', M.stucco, TILE, '#7B4A3A', { shutter: '#6F8468' }], [3, 4.1, '#8C9FAE', M.stucco, SLATE, '#B4563F', { home: true }],
  [7.4, 4, '#B0705A', M.brick, '#6A5148', '#46594C', { front: 'gable' }], [11.2, 3, '#CDB48C', M.stucco, SLATE, '#5E5470', { timber: true, n: 2 }],
];
for (const [z, w, wallC, mat, roof, doorC, o] of LANE) house(-18, HIGH, z, 'x', { w, wall: wallC, mat, roof, n: 3, door: doorC, flowers: o.home ? [0, 1, 2, 10, 12] : [1, 10], ww: 0.6, ...o, extra: o.home ? () => { sconce(0.75, 1.75); leafy([0, 2.15, 0.25], 0.2, 30, 0.08, '#60774A'); } : undefined });
for (const z of [-8.3, -3.9, 0.7, 5.2]) planter(-17.6, HIGH, z, 1);
bed(-17.8, -16.2, 12, 13);
// Quiet garden: hedges, sundial, one lamp.
hedge(-17, HIGH, -19.6, 5, 1.1, 0.6); box(0.6, 1.1, 5, '#4A5C40', [-19.6, HIGH + 0.55, -17], { mat: M.leaf });
for (let i = 0; i < 60; i++) leafy([-19.3, HIGH + rr(0.2, 1.15), rr(-19.4, -14.5)], 0.1, 3, 0.1, '#6B7F52', { occ: false });
add(lathe([[0.34, 0], [0.34, 0.1], [0.16, 0.2], [0.13, 0.8], [0.3, 0.9], [0.3, 0.97], [0, 0.97]], 12), STONE, { p: [-16.9, HIGH, -16.9], mat: M.ashlar });
add(cyl(1.5, 1.5, 0.04, 28), '#A79B8C', { p: [-16.9, HIGH + 0.01, -16.9], mat: M.flags });
for (let i = 0; i < 60; i++) { const a = rr(0, 6.28), r = rr(1.6, 2.4); tuft(-16.9 + cos(a) * r, HIGH, -16.9 + sin(a) * r, rr(0.15, 0.35), rnd() < 0.5 ? pick(hexes) : null); }

// --- hill: view only ------------------------------------------------------------------------------
current.g = 'hill';
const rises = (x, z) => { const d = max(-x - 20, -z - 20); return d < 0 ? HIGH : HIGH + min(7, d * 0.16) + 5 * max(0, min(1, (d - 22) / 14)) + 1.0 * noise(x * 0.12 + 40, z * 0.12 + 40); };
sheet(-62, -19.5, -62, 34, (x, z) => rises(x, z) - 0.05, '#56694A', M.grass, { cell: 2.2, cf: wear });
sheet(-19.5, 34, -62, -19.5, (x, z) => rises(x, z) - 0.05, '#56694A', M.grass, { cell: 2.2, cf: wear });
const WALLS = [['#D9C7A4', M.stucco], ['#9A5A46', M.brick], ['#8E9EAA', M.stucco], ['#A8B098', M.stucco], ['#C9A583', M.stucco]];
const far = (x, z, face) => { const [c, m] = pick(WALLS); house(x, rises(x - (face === 'x' ? 2 : 0), z - (face === 'z' ? 2 : 0)) - 0.5, z, face, { w: rr(3.4, 4.4), wall: c, mat: m, roof: pick([SLATE, TILE, '#6A5148', '#5D5A66']), n: 2, door: WALNUT, front: rnd() < 0.4 ? 'gable' : undefined, side: true }); };
distant = true;
for (const z of [-15, -8.5, -3, 4.5, 10]) far(-27 + rr(-0.6, 0.6), z, 'x');
for (const x of [-14.5, -7.5, 0.5, 6, 12]) far(x, -27 + rr(-0.6, 0.6), 'z');
far(-25.5, -18.8, 'x'); far(-18.4, -25.8, 'z');
for (const z of [-20, -11, -1, 7]) far(-36, z, 'x');
for (const x of [-21, -11, -2, 8]) far(x, -36, 'z');
distant = false;
current.g = 'woods';
for (let i = 0; i < 95; i++) {
  const side = i % 2, t = rr(-50, 22), d = rr(22.5, 52), x = side ? t : -d, z = side ? -d : t;
  if (hypot(x + 24, z + 24) < 6 || (x + z < -46 && abs(x - z) < 5)) continue;
  if ((d > 25 && d < 32.5 && t < 15) || (d > 34.5 && d < 41 && t < 12)) { if (rnd() < 0.75) continue; }
  pine(x, rises(x, z), z, rr(1, 1.9));
}
// The Beacon: an old chapel and its light, closing the view up from the square.
at([-22.6, rises(-24, -24) - 0.2, -22.6], PI / 4, () => {
  const s = '#C2B297';
  add(rbox(5, 4.2, 7, 0.02, 0.6), s, { p: [0, 2.1, -3.5], mat: M.ashlar, cf: (c, _x, y) => c.multiplyScalar(0.85 + 0.15 * min(1, (y + 2) / 2)) });
  at([0, 0, -3.5], PI / 2, () => at([0, 0, 2.5], 0, () => pitched(7, 5, 2.6, 4.2, SLATE, { wall: s, mat: M.ashlar, chimneys: [] })));
  for (const x of [-1.6, 1.6]) windowAt(x, 1.2, 0.6, 1.9, { tall: true });
  at([0, 0.1, 0.05], 0, () => door(0, 1.2, 2.2, '#5C3A2C')); sconce(-0.95, 1.8); sconce(0.95, 1.8);
  add(new THREE.CircleGeometry(0.62, 24), GOLD, { p: [0, 4.1, 0.06], glow: 0.75, occ: false, mat: M.glass }); add(new THREE.TorusGeometry(0.66, 0.08, 6, 24), TRIM, { p: [0, 4.1, 0.08] });
  for (let i = 0; i < 4; i++) box(1.24, 0.05, 0.05, TRIM, [0, 4.1, 0.09], { r: [0, 0, (i * PI) / 4], occ: false });
  add(cyl(1.0, 1.25, 8.2, 14, 8), '#CDBDA2', { p: [0, 4.1, -5], mat: M.ashlar }); add(cyl(1.3, 1.1, 0.3, 14), TRIM, { p: [0, 8.3, -5] });
  add(cyl(0.72, 0.72, 1.2, 10), '#FFDCA0', { p: [0, 9, -5], glow: 1.4, occ: false });
  for (let i = 0; i < 8; i++) add(cyl(0.05, 0.05, 1.2, 4), IRON, { p: [cos(i * PI / 4) * 0.8, 9, -5 + sin(i * PI / 4) * 0.8], occ: false });
  add(new THREE.ConeGeometry(1.2, 1.5, 12, 3), SLATE, { p: [0, 10.35, -5], mat: M.slate });
});

// --- river and quays --------------------------------------------------------------------------------
current.g = 'quay';
sheet(-70, 70, RIVER, 70, WATER, '#3E5A70', M.water, { cell: 3 }); sheet(RIVER, 70, -70, RIVER, WATER, '#3E5A70', M.water, { cell: 3 });
bed(-13, -6, 13.2, 14.4); bed(3.2, 7.6, 11.5, 12.6, true); bed(11.6, 12.8, 5.6, 9.6);
for (const [x, z] of STALLS) at([x, LOW, z], PI / 2, () => {
  const [a, b] = pick([['#E9DCC2', '#B86E54'], ['#E9DCC2', '#6F8468'], ['#EDE0CC', '#8FA6B8']]);
  for (const e of [-1, 1]) for (const f of [-0.7, 0.45]) box(0.08, 2.1, 0.08, WALNUT, [e * 1.05, 1.05, f]);
  box(2.2, 0.8, 0.7, '#8C5A3C', [0, 0.4, 0.2], { mat: M.boards });
  for (let i = 0; i < 4; i++) at([-0.8 + i * 0.53, 0.84, 0.25], 0, () => { box(0.46, 0.14, 0.5, '#B98250', [0, 0.04, 0], { mat: M.boards }); const c = pick(['#C9583F', '#E0A040', '#8FA05A', '#8A5A7A', '#E7D3A8']); for (let k = 0; k < 9; k++) add(ball(0.075, 6), c, { p: [-0.15 + (k % 3) * 0.15, 0.14, -0.15 + floor(k / 3) * 0.15], occ: false }); });
  for (let i = 0; i < 8; i++) add(grid(1, 3, (u, v) => [-1.2 + (i + u) * 0.3, 2.45 - 0.5 * v - 0.06 * sin(PI * v), -0.85 + 1.75 * v]), i % 2 ? a : b, { thin: true });
  for (let i = 0; i < 8; i++) add(grid(1, 1, (u, v) => [-1.2 + (i + u) * 0.3, 1.95 - 0.17 * v, 0.91]), i % 2 ? a : b, { thin: true, occ: false });
  add(cyl(0.09, 0.07, 0.2, 6), GOLD, { p: [0, 1.75, 0.2], glow: 0.95, occ: false });
});
for (const [x, z, r] of [[-5, 18.1, 0.12], [9, 18.4, -0.15], [18.2, 5, 1.7]]) at([x, WATER, z], r, () => { // rowing boats
  const c = pick(['#7C4A36', '#4C6473', '#6F8468']);
  for (const e of [-1, 1]) add(grid(10, 3, (u, v) => { const t = (u - 0.5) * 2, k = 1 - abs(t) ** 2.4; return [t * 1.45, 0.02 + 0.42 * v + 0.16 * t * t, e * 0.52 * k * (0.6 + 0.4 * v)]; }), c, { thin: true, mat: M.boards });
  for (const t of [-0.6, 0.2]) box(0.2, 0.04, 0.85, '#B98250', [t, 0.32, 0]);
  add(grid(8, 2, (u, v) => { const t = (u - 0.5) * 2; return [t * 1.2, 0.1, (v - 0.5) * 0.8 * (1 - abs(t) ** 2.4)]; }), '#5A3D2D', { thin: true });
});

// --- trees, lamps, benches, lights over the square --------------------------------------------------------
current.g = 'trees';
TREES.forEach(([x, z, s], i) => tree(x, townHeight(x, z), z, s, [['#6E8352', '#8A9A5E'], ['#B08A52', '#C0A062'], ['#7C8F62', '#A0A66A']][i % 3], 95));
// The lantern tree: an old gold-leaved lime, ringed by a stone bench.
tree(0, 0.2, 0, 1.62, ['#D79C50', '#DDA657', '#CC8B48'], 480, 0.16);
add(lathe([[1.4, 0], [1.4, 0.44], [1.46, 0.46], [1.46, 0.54], [1.02, 0.54], [1.0, 0.3]], 40), '#C4B7A3', { mat: M.ashlar });
add(cyl(1.02, 1.02, 0.04, 24), '#5F6F48', { p: [0, 0.36, 0], mat: M.grass });
for (let i = 0; i < 16; i++) tuft(cos(i * 2.4) * rr(0.4, 0.85), 0.36, sin(i * 2.4) * rr(0.4, 0.85), 0.2, i % 2 ? pick(hexes) : null);
for (let i = 0; i < 26; i++) {
  const a = i * 2.4, r = 0.7 + 1.5 * hash(i, 2), y = 2.5 + 1.0 * hash(i, 7), x = cos(a) * r, z = sin(a) * r;
  add(cyl(0.006, 0.006, 3.9 - y, 3), IRON, { p: [x, (3.9 + y) / 2, z], occ: false });
  add(lathe([[0.04, 0], [0.11, 0.05], [0.13, 0.14], [0.1, 0.23], [0.04, 0.27]], 8), pick([GOLD, '#FFDDA6', '#FFB27A']), { p: [x, y - 0.26, z], glow: 0.95, occ: false });
}
current.g = 'furniture';
for (const [x, z] of POSTS) at([x, townHeight(x, z), z], x, () => {
  add(lathe([[0, 0], [0.19, 0], [0.19, 0.12], [0.1, 0.24], [0.08, 0.5], [0.055, 0.62], [0.042, 2.45], [0.08, 2.5], [0, 2.52]], 9), IRON);
  add(cyl(0.16, 0.1, 0.36, 6), '#FFD798', { p: [0, 2.72, 0], glow: 1.1, occ: false });
  add(new THREE.ConeGeometry(0.22, 0.2, 6), IRON, { p: [0, 3.0, 0], occ: false }); add(ball(0.04, 6), IRON, { p: [0, 3.13, 0], occ: false });
  for (let i = 0; i < 6; i++) add(cyl(0.008, 0.008, 0.36, 3), IRON, { p: [cos(i * PI / 3) * 0.14, 2.72, sin(i * PI / 3) * 0.14], occ: false });
});
for (const [x, z, r] of BENCHES) at([x, townHeight(x, z), z], r, () => {
  for (const k of [-0.16, 0, 0.16]) box(1.5, 0.045, 0.13, '#A9764C', [0, 0.45, k], { mat: M.boards });
  for (const y of [0.64, 0.8]) box(1.5, 0.12, 0.04, '#A9764C', [0, y, -0.25], { mat: M.boards });
  for (const e of [-0.64, 0.64]) { box(0.05, 0.88, 0.05, IRON, [e, 0.44, -0.27]); box(0.05, 0.45, 0.05, IRON, [e, 0.22, 0.2]); box(0.05, 0.04, 0.5, IRON, [e, 0.66, -0.04]); }
});
// Things left outside doors: the town is in use.
const aboard = (x, z, r, c) => at([x, 0, z], r, () => { for (const e of [1, -1]) box(0.5, 0.82, 0.04, WALNUT, [0, 0.4, e * 0.14], { r: [-e * 0.2, 0, 0] }); box(0.4, 0.6, 0.02, c, [0, 0.45, 0.165], { r: [-0.2, 0, 0], occ: false, cf: (k, _x, y) => { if (sin(y * 42) > 0.3) k.multiplyScalar(1.7); } }); });
aboard(-7.9, -8.25, 0.4, '#3E4A45'); aboard(-8.3, -2.95, 1.2, '#3E4A45'); aboard(7.95, -8.3, -0.2, '#5A3D2D');
const barrel = (x, z, s = 1) => { add(lathe([[0.2, 0], [0.27, 0.2], [0.28, 0.35], [0.26, 0.55], [0.21, 0.7], [0, 0.69]], 12), '#8C5F40', { p: [x, 0, z], s, mat: M.boards }); for (const y of [0.16, 0.54]) add(new THREE.TorusGeometry(0.265, 0.018, 4, 14), IRON, { p: [x, y * s, z], r: [PI / 2, 0, 0], s, occ: false }); };
barrel(-4.05, -8.45); barrel(-3.72, -8.1, 0.8); leafy([-4.05, 0.85, -8.45], 0.26, 34, 0.1, '#60774A');
for (const [x, y, z, w] of [[-8.5, 0.2, 0.75, 0.5], [-8.45, 0.56, 0.8, 0.38], [10.6, 0.2, -8.4, 0.5], [10.0, 0.18, -8.35, 0.42]]) box(w, w * 0.72, w, '#A9764C', [x, y, z], { mat: M.boards, r: [0, x, 0] });
at([4.35, 0, -8.35], 0, () => { add(cyl(0.2, 0.2, 1.05, 12), '#A8452F', { p: [0, 0.62, 0] }); add(ball(0.22, 12), '#A8452F', { p: [0, 1.14, 0], s: [1, 0.5, 1] }); add(cyl(0.22, 0.22, 0.12, 12), IRON, { p: [0, 0.06, 0] }); box(0.22, 0.035, 0.03, IRON, [0, 0.98, 0.2], { occ: false }); });
const bike = (x, y, z, r, c) => at([x, y, z], r, () => {
  for (const e of [-0.5, 0.5]) { add(new THREE.TorusGeometry(0.31, 0.02, 5, 20), IRON, { p: [e, 0.33, 0], occ: false }); for (let i = 0; i < 4; i++) add(cyl(0.005, 0.005, 0.6, 3), '#9A9A9A', { p: [e, 0.33, 0], r: [0, 0, i * 0.785], occ: false }); }
  const t = (a, b, k = 0.02) => add(tube([a, b], k, 2, 5), c, { occ: false });
  t([-0.5, 0.33, 0], [-0.14, 0.34, 0]); t([-0.5, 0.33, 0], [-0.2, 0.74, 0]); t([-0.14, 0.34, 0], [-0.24, 0.84, 0]); t([-0.2, 0.74, 0], [0.34, 0.8, 0]); t([-0.14, 0.34, 0], [0.34, 0.74, 0]); t([0.5, 0.33, 0], [0.31, 0.96, 0]);
  box(0.26, 0.06, 0.14, '#5A3D2D', [-0.25, 0.87, 0]); add(tube([[0.2, 0.98, 0.24], [0.33, 0.96, 0], [0.2, 0.98, -0.24]], 0.016, 8, 5), IRON, { occ: false }); box(0.28, 0.2, 0.3, '#B98250', [0.56, 0.85, 0], { mat: M.boards });
});
bike(-8.45, 0, 4.75, 1.5, '#6F8468'); bike(-17.55, HIGH, -1.0, 1.62, '#8FA6B8'); bike(12.0, LOW, 6.9, 1.57, '#A8452F');
at([4.75, 0.46, 4.0], -2.2, () => { // a cat asleep on the bench
  add(ball(0.15, 12), '#B98050', { p: [0, 0.1, 0], s: [1.5, 0.75, 1] }); add(ball(0.09, 10), '#C08A5A', { p: [0.2, 0.12, 0.05] }); for (const e of [-0.045, 0.045]) add(new THREE.ConeGeometry(0.03, 0.06, 4), '#B98050', { p: [0.21, 0.21, 0.05 + e] }); add(tube([[-0.2, 0.06, 0], [-0.12, 0.05, 0.16], [0.08, 0.05, 0.17]], 0.028, 8, 5), '#A87048');
});
// Strings of bulbs from the lantern tree to the buildings.
const strand = (a, b, sag) => {
  const f = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], n = round(hypot(b[0] - a[0], b[2] - a[2]) / 0.48);
  add(tube(Array.from({ length: 9 }, (_, i) => f(i / 8)), 0.011, 16, 3), IRON, { occ: false });
  for (let i = 1; i < n; i++) { const p = f(i / n); add(new THREE.OctahedronGeometry(0.062, 1), '#FFD798', { p: [p[0], p[1] - 0.08, p[2]], glow: 1.5, occ: false }); }
};
for (const b of [[-4.2, 4.5, -8.8], [4, 4.8, -8.8], [-8.8, 4.4, -3], [-8.8, 4.4, 4.6], [8.6, 2.9, -6.2], [8.9, 2.9, 5.2], [4.6, 2.9, 9.2], [-5.6, 2.9, 9.4]]) strand([0, 5.2, 0], b, 0.75);
for (const [x, z] of [[-2.3, -8.3], [3.4, -8.2], [-8.4, -2.75], [-8.4, 0.55], [10.4, 0.5], [10.4, 4.5], [-1.8, 10.4], [2.4, 10.4]]) planter(x, 0, z, 1.05, pick(['#B06A50', '#8E8578']));

const warm = (p, power, reach = 7) => ({ p, color: [1, 0.62, 0.3], power, radius: 0.45, reach });
bake({
  name: 'town_square',
  groups: ['ground', 'north', 'west', 'library', 'lane', 'hill', 'woods', 'quay', 'trees', 'furniture'],
  lights: [
    ...TOWN_LAMPS.map((l) => ({ ...l, reach: 9 })),
    // Light spilling out of shop windows and the strings of bulbs.
    warm([-6.6, 1.5, -8.0], 1.2), warm([9.6, 1.5, -8.0], 1.1), warm([-8.0, 1.5, -5], 1.3), warm([-8.0, 1.5, 2], 1.3), warm([-8.0, 1.5, 6.6], 1),
    warm([-4.4, 3.8, -4.4], 0.8, 9), warm([4.2, 3.6, -4], 0.7, 9), warm([4.6, 3.2, 4.6], 0.55, 9), warm([-4.4, 3.6, 3.6], 0.7, 9), warm([-21, HIGH + 2, -21], 1.4, 8),
    warm([-2, HIGH + 2, -17], 0.9), warm([4, HIGH + 2, -17], 0.9), warm([-17.2, HIGH + 1.4, -6], 0.7), warm([-17.2, HIGH + 1.4, 7.5], 0.7),
  ],
  sunDir: [0.5, 0.85, 1.0],
  sunColor: [5.4, 4.1, 2.7],
  moon: [0.16, 0.2, 0.36],
  nightSky: [0.2, 0.24, 0.42],
  view: [0.646, 0.407, 0.646],
  margin: 0.4,
  generator: 'Study Stake make-town-glb',
});
