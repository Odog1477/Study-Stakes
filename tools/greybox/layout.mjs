// Greybox plan of the proposed town. A design study, not used by the app.
// Metres. x = east, z = south, y = up. Points are [x, z, y].
// The owner's map: Upper Town north, Lower Lanes in the middle, River south.

/** Open places. `over` means it stands above other ground (a roof terrace). */
export const PLAZAS = [
  { id: 'square', name: 'Lantern Square', district: 'square', y: 5, poly: [[-13, -6], [-5, -12], [7, -10], [14, -3], [12, 5], [4, 11], [-7, 9], [-12, 5]] },
  { id: 'hall', name: 'Hall Terrace', district: 'upper', y: 12, poly: [[-39, -50], [-22, -54.5], [-13, -48], [-16, -36], [-33, -34], [-38, -38]] },
  { id: 'green', name: 'Hill Green', district: 'hill', y: 13, poly: [[15, -39], [22, -42], [29, -36], [27, -29], [18, -28]] },
  { id: 'belvedere', name: 'Belvedere', district: 'hill', y: 18, poly: [[27, -52], [33, -55], [40, -52], [39, -45], [31, -44]] },
  { id: 'yard', name: 'Kiln Yard', district: 'artisan', y: 6, poly: [[29, -1], [37, -5], [44, 0], [42, 9], [33, 10]] },
  { id: 'bakers', name: 'Baker’s Yard', district: 'market', y: 7, poly: [[-41, -10], [-33, -10], [-32, -2], [-40, 0]] },
  { id: 'garden', name: 'Hidden Gardens', district: 'garden', y: 2, poly: [[-50, 23], [-40, 18], [-30, 22], [-28, 32], [-35, 38], [-48, 37]] },
  { id: 'quay', name: 'Riverside Quay', district: 'quay', y: 0.6, poly: [[-30, 42], [-12, 44], [8, 42], [26, 43], [42, 42], [42, 50], [24, 50], [4, 49], [-14, 50], [-29, 48]] },
  { id: 'landing', name: 'Boat Landing', district: 'quay', y: -0.1, over: true, poly: [[-12, 51.5], [5, 51.5], [5, 55], [-12, 55]] },
  { id: 'tearoof', name: 'Tea House roof', district: 'quay', y: 6, over: true, poly: [[16, 33], [25, 33], [25, 40], [16, 40]] },
];

/** Streets. `steps` lists the segments (by index) that are stairs. `front` = building style on each side. */
export const PATHS = [
  { id: 'market', name: 'Market Street', district: 'market', w: 5, front: 'shop', pts: [[-11, 1, 5], [-19, 3, 5.4], [-26, -3, 6.4], [-27, -13, 7.8], [-21, -21, 9.2], [-24, -30, 10.8], [-26, -36, 12]] },
  { id: 'hallsteps', name: 'Clock Steps', district: 'upper', w: 3.2, front: 'tall', steps: [0, 2], pts: [[-4, -11, 5], [-6, -18, 8.3], [-9, -23, 8.5], [-15, -30, 12], [-17, -37, 12]] },
  { id: 'highrow', name: 'High Row', district: 'upper', w: 3.8, front: 'tall', pts: [[-14, -44, 12], [-5, -47, 12.3], [4, -42, 12.7], [11, -38, 13], [17, -36, 13]] },
  { id: 'catsteps', name: 'Cat Steps', district: 'hill', w: 2.4, front: 'cottage', steps: [0, 1, 2], pts: [[20, -30, 13], [16, -23, 10], [18, -17, 7.6], [11, -7, 5]] },
  { id: 'rise', name: 'Chimney Rise', district: 'hill', w: 3, front: 'cottage', steps: [0, 1], pts: [[25, -37, 13], [26, -43, 15.6], [31, -47, 18]] },
  { id: 'crescent', name: 'Hill Crescent', district: 'hill', w: 4, front: 'cottage', steps: [3, 4], pts: [[38, -48, 18], [46, -43, 17], [51, -33, 15.4], [48, -23, 13.8], [42, -15, 9.4], [38, -8, 6.8], [37, -3, 6]] },
  { id: 'orchard', name: 'Orchard Walk', district: 'hill', w: 2.6, front: 'cottage', pts: [[27, -32, 13], [35, -33, 13.6], [43, -29, 14], [48, -26, 14.3]] },
  { id: 'artisan', name: 'Artisan Row', district: 'artisan', w: 4, front: 'shop', pts: [[12, 2, 5], [20, 5, 5.3], [26, 2, 5.8], [31, 3, 6]] },
  { id: 'kilnhill', name: 'Kiln Hill', district: 'artisan', w: 3.8, front: 'shop', pts: [[38, 8, 6], [44, 17, 4.6], [41, 27, 3], [36, 35, 1.7], [35, 43, 0.6]] },
  { id: 'lane', name: 'Lantern Lane', district: 'lanes', w: 2.8, front: 'tall', pts: [[1, 9, 5], [5, 17, 4.1], [-2, 25, 3], [-4, 33, 1.8], [1, 43, 0.6]] },
  { id: 'tanner', name: 'Tanner’s Cut', district: 'lanes', w: 2.6, front: 'tall', pts: [[-30, 27, 2], [-20, 31, 2.2], [-11, 27, 2.6], [-2, 25, 3], [10, 25, 2.9], [21, 28, 2.6], [31, 24, 2.8], [41, 26, 3.1]] },
  { id: 'westloop', name: 'Willow Way', district: 'garden', w: 3.2, front: 'cottage', pts: [[-19, 3, 5.4], [-27, 9, 4.2], [-31, 16, 2.8], [-37, 22, 2]] },
  { id: 'gardenquay', name: 'Reed Path', district: 'garden', w: 2.6, pts: [[-33, 35, 2], [-30, 40, 1.2], [-26, 44, 0.6]] },
  { id: 'wall', name: 'Old Wall Walk', district: 'garden', w: 2.6, steps: [0, 4], pts: [[-46, 25, 2], [-51, 16, 5.4], [-50, 5, 6.6], [-47, -5, 7.2], [-48, -17, 8.6], [-45, -27, 12], [-36, -38, 12]] },
  { id: 'thimble', name: 'Thimble Alley', district: 'market', w: 2.2, pts: [[-24, -17, 8.4], [-17, -19, 8.5], [-9.5, -23, 8.5]] },
  { id: 'pin', name: 'Pinmaker\u2019s Passage', district: 'market', w: 2.2, pts: [[-23.5, -29, 10.6], [-33, -27, 11.4], [-45, -26.5, 12]] },
  { id: 'bakerin', name: 'Crumb Alley', district: 'market', w: 2, pts: [[-26, -4, 6.5], [-30, -5, 6.8], [-34, -5, 7]] },
  { id: 'bakerout', name: 'Crumb Alley', district: 'market', w: 2, pts: [[-39, -5, 7], [-47, -5, 7.2]] },
  { id: 'skybridge', name: 'Rooftop Walk', district: 'artisan', w: 2.4, over: true, pts: [[35, 9, 6], [32, 17, 6.2], [26, 26, 6.3], [21, 34, 6]] },
  { id: 'teasteps', name: 'Tea House Steps', district: 'quay', w: 2.2, over: true, steps: [0, 1], pts: [[17, 37, 6], [11.5, 37, 3.4], [10, 43.5, 0.6]] },
  { id: 'landingsteps', name: 'Boat Landing', district: 'quay', w: 4, over: true, steps: [0], pts: [[-3, 48.8, 0.6], [-3, 52, -0.1]] },
  { id: 'bridge', name: 'Ferry Bridge', district: 'future', w: 4.4, over: true, pts: [[34, 48, 0.6], [35, 54, 2.1], [36, 60, 2.6], [37, 66, 2.1], [38, 73, 0.8]] },
];

/** Placed by hand. Everything else is placeholder massing generated along the streets. */
export const LANDMARKS = [
  { id: 'townhall', name: 'Town Hall', x: -33, z: -58.5, w: 17, d: 8, rot: -0.23, h: 10, roof: 4 },
  { id: 'clock', name: 'Clock Tower', x: -21.5, z: -60, w: 5, d: 5, rot: -0.23, h: 24, roof: 7, tower: true },
  { id: 'library', name: 'Grand Library', x: -49, z: -42, w: 12, d: 14, rot: 0.1, h: 9, roof: 5 },
  { id: 'observatory', name: 'Observatory', x: 25, z: -57.5, w: 8, d: 8, rot: 0, h: 8, round: true },
  { id: 'tree', name: 'Lantern Tree', x: 3, z: -2, w: 2, d: 2, rot: 0, h: 8, tree: true },
  { id: 'community', name: 'Community House', x: -11, z: 14, w: 10, d: 8, rot: -0.3, h: 7, roof: 4 },
  { id: 'cafe', name: 'Corner Café', x: 20, z: -5, w: 8, d: 7, rot: 0.5, h: 6.5, roof: 3.5 },
  { id: 'bakery', name: 'Bakery', x: -33.5, z: -15, w: 7, d: 7, rot: 0.1, h: 7, roof: 4 },
  { id: 'kiln', name: 'Kiln Chimney', x: 46.5, z: 5, w: 3, d: 3, rot: 0, h: 17, round: true },
  { id: 'greenhouse', name: 'Greenhouse', x: -43, z: 34, w: 9, d: 5, rot: 0.1, h: 3.4, roof: 2.2, glass: true },
  { id: 'teahouse', name: 'Tea House', x: 20.5, z: 36.5, w: 8.6, d: 6.6, rot: 0, h: 3.6, flat: 5.85 },
  { id: 'boathouse', name: 'Boathouse', x: -21, z: 53.4, w: 9, d: 6.4, rot: 0.06, h: 4.2, roof: 3, y: 0.4 },
  { id: 'home', name: 'Your first home', x: 56.5, z: -32, w: 6, d: 6, rot: 0.15, h: 4.5, roof: 3.2, home: true },
  { id: 'gate', name: 'Future district gate', x: 38.3, z: 75, w: 10, d: 3, rot: 0.1, h: 6, arch: true, roof: 3, y: 0.8 },
];

/** Buildings that cross a street: you walk underneath. Turned to face the street below. */
export const ARCHES = [
  { id: 'marketarch', name: 'Market Arch', on: 'market', near: [-15.4, 2.2], w: 9.4, d: 4, h: 5, roof: 3 },
  { id: 'clockarch', name: 'Clock Arch', on: 'hallsteps', near: [-7.5, -20.6], w: 7.5, d: 4, h: 4.5, roof: 3.2 },
  { id: 'riverarch', name: 'River Arch', on: 'lane', near: [-2, 36.5], w: 6.4, d: 5, h: 4.5, roof: 3.2 },
];

/** Views that must stay open. From a standing eye to a target point. */
export const SIGHTLINES = [
  { id: 'square-clock', name: 'Clock tower from Lantern Square', from: [4, 6], to: [-21.5, -60, 33] },
  { id: 'highrow-square', name: 'The square revealed from High Row', from: [3.4, -42.4], to: [3, -2, 11] },
  { id: 'belvedere-river', name: 'River and bridge from the Belvedere', from: [34, -47], to: [36, 60, 3] },
  { id: 'belvedere-square', name: 'Lantern Tree from the Belvedere', from: [32, -46], to: [3, -2, 12] },
  { id: 'belvedere-water', name: 'Open water from the Belvedere', from: [33, -46], to: [28, 66, -0.5] },
  { id: 'belvedere-roofs', name: 'Lower Lanes from the Belvedere', from: [33, -46], to: [20.5, 36.5, 9] },
  { id: 'quay-clock', name: 'Clock tower from the quay', from: [-18, 47], to: [-21.5, -60, 35] },
  { id: 'teahouse-kiln', name: 'Kiln chimney from the Tea House roof', from: [23, 35], to: [46.5, 5, 21] },
  { id: 'bridge-town', name: 'Whole town from the Ferry Bridge', from: [36, 60], to: [25, -57.5, 25] },
];

/** Left empty on purpose: room to step back and look. [x, z, radius] */
export const KEEP_OPEN = [[6.5, -49.5, 5], [35, -58, 5.5], [45, 47, 8], [-35, 46, 7], [5, 14.5, 4.5], [33, -38.5, 5], [3.6, -35, 4.5], [11, 38.5, 4.5], [14.5, -17.5, 3], [20, -22, 2.5], [-41.5, -42, 6], [-30, -52.5, 5]];

/** On a street, stops where the camera turns to a view. [x, z, look x, look z] */
export const VISTAS = [[3.8, -42.2, 3, -2]];

/** In squares, where the camera looks at each part of town: player at [x, z] looks towards [tx, tz]. */
export const CAMERA_ANCHORS = [
  [0, 4, -14, -40], [9, -2, 0, -30], [-9, 3, -20, -40], [2, 12, 1, -8], [-15, 2, -30, -6], [-26, -4, -28, -20], [-26, -14, -20, -30],
  [-22, -24, -27, -45], [-5, -13, -8, -30], [-12, -27, -19, -45], [-26, -42, -26, -60], [-6, -46, 12, -38], [4, -42, 3, 0], [13, -37, 30, -42],
  [22, -35, 34, -56], [26, -43, 34, -56], [34, -49, 30, 0], [47, -41, 52, -28], [49, -26, 42, -8], [40, -11, 37, 10], [17, -20, 21, -36], [14, -12, 18, -26],
  [37, -33, 50, -27], [20, 4, 36, 2], [36, 3, 47, 5], [43, 16, 40, 32], [39, 30, 35, 52], [32, 17, 22, 36], [20, 36, 20, 60], [5, 17, 1, 0], [-2, 25, -4, 40],
  [-3, 34, 2, 50], [10, 25, 25, 27], [-15, 29, -2, 25], [-27, 9, -36, 24], [-38, 27, -54, 18], [-50, 14, -49, -10], [-47, -10, -45, -36], [-36, -5, -27, -5],
  [-18, 46, 12, 42], [4, 46, 30, 48], [30, 46, 36, 62], [36, 62, 20, 10], [37, 70, 25, 10],
];

/** Key places, used by the checks and by the viewer's buttons. */
export const PLACES = [
  ['square', 'Lantern Square', 4, 5], ['market', 'Market Street', -26, -8], ['hall', 'Town Hall and Library', -25, -42],
  ['hill', 'Residential Hill', 22, -33], ['belvedere', 'Belvedere', 34, -48], ['artisan', 'Artisan Quarter', 34, 4],
  ['garden', 'Hidden Gardens', -38, 26], ['quay', 'Riverside Quay', 2, 46], ['bridge', 'Ferry Bridge', 36, 60], ['home', 'Your first home', 51, -33],
];

export const WATER = -0.6;
export const WALK_SPEED = 3.2;
export const bank = (x) => 51 + 1.2 * Math.sin(x / 13);
const BOUNDS = { x0: -74, x1: 74, z0: -78, z1: 92 };
export { BOUNDS };

// ---------- geometry ----------
const lerp = (a, b, t) => a + (b - a) * t;

function smooth(pts, steps) {
  const out = [];
  const at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < pts.length - 1; i++) {
    const n = Math.max(3, Math.round(Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) / 1.2));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push({ x: cr(at(i - 1)[0], at(i)[0], at(i + 1)[0], at(i + 2)[0], t), z: cr(at(i - 1)[1], at(i)[1], at(i + 1)[1], at(i + 2)[1], t), y: lerp(pts[i][2], pts[i + 1][2], t), step: !!steps?.includes(i) });
    }
  }
  const e = pts[pts.length - 1];
  out.push({ x: e[0], z: e[1], y: e[2], step: false });
  return out;
}

export function inPoly(poly, x, z) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

export const SURFACES = [
  ...PLAZAS.map((p) => ({ ...p, kind: 'plaza' })),
  ...PATHS.map((p) => ({ ...p, kind: 'path', line: smooth(p.pts, p.steps) })),
];
for (const s of SURFACES) {
  const ps = s.kind === 'plaza' ? s.poly : s.line.map((p) => [p.x, p.z]);
  const m = s.kind === 'plaza' ? 1 : s.w;
  s.box = [Math.min(...ps.map((p) => p[0])) - m, Math.max(...ps.map((p) => p[0])) + m, Math.min(...ps.map((p) => p[1])) - m, Math.max(...ps.map((p) => p[1])) + m];
}

for (const a of ARCHES) {
  const { line } = SURFACES.find((s) => s.id === a.on);
  let i = 1;
  line.forEach((p, k) => { if (k && k < line.length - 1 && Math.hypot(p.x - a.near[0], p.z - a.near[1]) < Math.hypot(line[i].x - a.near[0], line[i].z - a.near[1])) i = k; });
  Object.assign(a, { x: line[i].x, z: line[i].z, y: line[i].y, rot: Math.atan2(-(line[i + 1].x - line[i - 1].x), line[i + 1].z - line[i - 1].z), arch: true });
}

/** Height of a surface at a point, or null when the point is off it. */
export function heightOn(s, x, z, grow = 0) {
  if (x < s.box[0] || x > s.box[1] || z < s.box[2] || z > s.box[3]) return null;
  if (s.kind === 'plaza') {
    if (inPoly(s.poly, x, z)) return s.y;
    if (!grow) return null;
    for (let i = 0; i < s.poly.length; i++) {
      const a = s.poly[i], b = s.poly[(i + 1) % s.poly.length];
      if (segDist(x, z, a[0], a[1], b[0], b[1])[0] < grow) return s.y;
    }
    return null;
  }
  let best = s.w / 2 + grow, y = null;
  for (let i = 0; i < s.line.length - 1; i++) {
    const a = s.line[i], b = s.line[i + 1];
    const [d, t] = segDist(x, z, a.x, a.z, b.x, b.z);
    if (d < best) { best = d; y = lerp(a.y, b.y, t); }
  }
  return y;
}
function segDist(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return [Math.hypot(x - ax - dx * t, z - az - dz * t), t];
}

/** Walkable height nearest to `from` (so you can be under or on a bridge). */
export function ground(x, z, from, reach = 0.75) {
  let best = null;
  for (const s of SURFACES) {
    const y = heightOn(s, x, z);
    if (y === null || Math.abs(y - from) > reach) continue;
    if (best === null || Math.abs(y - from) < Math.abs(best - from)) best = y;
  }
  return best;
}
/** Lowest walkable height, ignoring what came before. */
export function anyGround(x, z) {
  let best = null;
  for (const s of SURFACES) {
    const y = heightOn(s, x, z);
    if (y !== null && (best === null || y < best)) best = y;
  }
  return best;
}

const samples = [];
for (const s of SURFACES) {
  if (s.over) continue;
  if (s.kind === 'path') for (const p of s.line) samples.push([p.x, p.z, p.y]);
  else for (let x = s.box[0]; x <= s.box[1]; x += 2.5) for (let z = s.box[2]; z <= s.box[3]; z += 2.5) if (inPoly(s.poly, x, z)) samples.push([x, z, s.y]);
}
/** Land between the streets. */
export function terrain(x, z) {
  const b = bank(x);
  if (z > b) {
    const far = z - b - 17;
    return far > 0 ? Math.min(0.75 + far * 0.05, 3) : -2.4;
  }
  for (const s of SURFACES) {
    if (s.over) continue;
    const y = heightOn(s, x, z, 0.5);
    if (y !== null) return y - 0.12;
  }
  let sum = 0, w = 0;
  for (const [sx, sz, sy] of samples) {
    const d = (sx - x) * (sx - x) + (sz - z) * (sz - z) + 0.2;
    const k = 1 / (d * d);
    sum += sy * k; w += k;
  }
  return sum / w - 0.12 + Math.max(0, -z - 60) * 0.5;
}

// ---------- buildings ----------
let seed = 20261202;
const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const range = (a, b) => lerp(a, b, rnd());
const STYLE = {
  shop: { w: [4.6, 7], d: [6, 8], h: [6, 9], roof: [2.6, 4], gap: 0.15 },
  tall: { w: [4, 6], d: [5.5, 7.5], h: [7.5, 11], roof: [3, 4.6], gap: 0.1 },
  cottage: { w: [5, 7], d: [5, 6.5], h: [4, 6.5], roof: [2.8, 3.8], gap: 2.2 },
};

export function corners(b, grow = 0) {
  const c = Math.cos(b.rot), s = Math.sin(b.rot), w = b.w / 2 + grow, d = b.d / 2 + grow;
  return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => [b.x + u * c - v * s, b.z + u * s + v * c]);
}
export function inBuilding(b, x, z, grow = 0) {
  const c = Math.cos(b.rot), s = Math.sin(b.rot), dx = x - b.x, dz = z - b.z;
  return Math.abs(dx * c + dz * s) < b.w / 2 + grow && Math.abs(-dx * s + dz * c) < b.d / 2 + grow;
}
function overlap(a, b) {
  if (Math.hypot(a.x - b.x, a.z - b.z) > (a.w + a.d + b.w + b.d) / 2) return false;
  for (const q of [a, b]) for (const [ax, az] of [[Math.cos(q.rot), Math.sin(q.rot)], [-Math.sin(q.rot), Math.cos(q.rot)]]) {
    const p = (k) => corners(k, -0.05).map(([x, z]) => x * ax + z * az);
    const pa = p(a), pb = p(b);
    if (Math.max(...pa) <= Math.min(...pb) || Math.max(...pb) <= Math.min(...pa)) return false;
  }
  return true;
}
function* footprint(b, n = 5) {
  const c = Math.cos(b.rot), s = Math.sin(b.rot);
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
    const u = (i / n - 0.5) * b.w, v = (j / n - 0.5) * b.d;
    yield [b.x + u * c - v * s, b.z + u * s + v * c];
  }
}
const top = (b) => (b.flat ?? b.y + b.h + (b.roof ?? 0));

export const eye = (f) => [f[0], f[1], (f[2] ?? Math.max(...SURFACES.map((s) => heightOn(s, f[0], f[1]) ?? -9))) + 1.6];
/** Points along a view, as [x, z, y]. */
export function* along(line) {
  const a = eye(line.from), b = line.to;
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.4);
  for (let i = 1; i < n; i++) yield [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), lerp(a[2], b[2], i / n)];
}

export const BUILDINGS = [];
for (const l of LANDMARKS) {
  const ys = [...footprint(l)].map(([x, z]) => terrain(x, z));
  l.y ??= Math.max(...ys);
  l.base = Math.min(...ys) - 0.5;
  BUILDINGS.push({ ...l, kind: 'landmark' });
}

function tryLot(x, z, rot, style, frontY, district, apart = 0) {
  const st = STYLE[style];
  const b = { x, z, rot, kind: 'massing', district, style, y: frontY };
  b.w = st._w; b.d = st._d; b.h = Math.min(range(...st.h), b.w * 1.9); b.roof = Math.min(range(...st.roof), b.w * 0.8);
  if (z > bank(x) - 3 || KEEP_OPEN.some((k) => Math.hypot(k[0] - x, k[1] - z) < k[2] + Math.min(b.w, b.d) / 2)) return;
  const ys = [];
  for (const [px, pz] of footprint(b)) {
    for (const s of SURFACES) {
      const y = heightOn(s, px, pz, 0.25);
      if (y !== null) return;
    }
    ys.push(terrain(px, pz));
  }
  b.base = Math.min(...ys) - 0.5;
  if (Math.max(...ys) > b.y + 3.2) b.y = Math.max(...ys) - 3;
  for (const o of [...BUILDINGS, ...ARCHES]) if (overlap({ ...b, w: b.w + apart, d: b.d + apart }, o)) return;
  for (const line of SIGHTLINES) for (const [px, pz, py] of along(line)) {
    if (inBuilding(b, px, pz, 0.5) && py < top(b) + 0.4) {
      b.h -= top(b) + 0.4 - py;
      if (b.h < 3) return;
    }
  }
  BUILDINGS.push(b);
  return true;
}

function frontage(line, style, half, district) {
  for (const side of [-1, 1]) {
    let i = 0, along = 0;
    const len = [0];
    for (let k = 1; k < line.length; k++) len.push(len[k - 1] + Math.hypot(line[k].x - line[k - 1].x, line[k].z - line[k - 1].z));
    const total = len[len.length - 1];
    while (along < total) {
      const st = STYLE[style];
      st._w = range(...st.w); st._d = range(...st.d);
      const mid = along + st._w / 2;
      while (i < line.length - 2 && len[i + 1] < mid) i++;
      const a = line[i], b = line[i + 1], t = (mid - len[i]) / (len[i + 1] - len[i] || 1);
      const dx = (b.x - a.x) / (len[i + 1] - len[i] || 1), dz = (b.z - a.z) / (len[i + 1] - len[i] || 1);
      let done = false;
      const full = [st._w, st._d];
      for (const [push, size] of [[0.35, 1], [0.8, 1], [0.35, 0.8], [0.35, 0.65], [1.2, 0.65], [0.35, 0.5]]) {
        st._w = full[0] * size; st._d = full[1] * size;
        const off = half + push + st._d / 2 + range(0, 0.35);
        done = tryLot(lerp(a.x, b.x, t) - dz * off * side, lerp(a.z, b.z, t) + dx * off * side, Math.atan2(dz, dx), style, lerp(a.y, b.y, t), district);
        if (done) break;
      }
      along += done ? st._w + st.gap * range(0.6, 1.4) : 1;
    }
  }
}
for (const s of SURFACES) {
  if (s.kind === 'path' && s.front) frontage(s.line, s.front, s.w / 2, s.district);
}
for (const [id, style] of [['square', 'tall'], ['hall', 'tall'], ['green', 'cottage'], ['yard', 'shop'], ['bakers', 'shop'], ['quay', 'tall']]) {
  const p = PLAZAS.find((q) => q.id === id);
  for (let i = 0; i < p.poly.length; i++) {
    const a = p.poly[i], b = p.poly[(i + 1) % p.poly.length];
    frontage([{ x: a[0], z: a[1], y: p.y }, { x: b[0], z: b[1], y: p.y }], style, 0, p.district);
  }
}

// second rows, courts and back gardens behind the street fronts
for (let i = 0; i < 2600; i++) {
  const x = range(-60, 60), z = range(-62, 50);
  let near = null, nd = 99;
  for (const s of SURFACES) if (s.kind === 'path' && s.front) for (let k = 0; k < s.line.length - 1; k++) {
    const d = Math.hypot(s.line[k].x - x, s.line[k].z - z);
    if (d < nd) { nd = d; near = [s, k]; }
  }
  if (nd > 15) continue;
  const [s, k] = near, a = s.line[k], b = s.line[k + 1], st = STYLE[s.front];
  st._w = range(...st.w) * 0.95; st._d = range(...st.d) * 0.9;
  tryLot(x, z, Math.atan2(b.z - a.z, b.x - a.x) + range(-0.12, 0.12), s.front, terrain(x, z), s.district, s.front === 'cottage' ? 3 : 1);
}

/** Trees: gardens inside the town, woods around it. [x, z, y, size] */
export const TREES = [];
for (let i = 0; i < 3600; i++) {
  const x = range(-108, 108), z = range(-108, 50);
  const edge = Math.abs(x) > 60 || z < -62;
  if (!edge && i % 3) continue;
  if (z > bank(x) - 2 || TREES.some((t) => Math.hypot(t[0] - x, t[1] - z) < 2.6)) continue;
  if (KEEP_OPEN.some((k) => Math.hypot(k[0] - x, k[1] - z) < k[2] + 2)) continue;
  if (SURFACES.some((s) => heightOn(s, x, z, 2.6) !== null) || [...BUILDINGS, ...ARCHES].some((b) => inBuilding(b, x, z, 1.6))) continue;
  const t = [x, z, terrain(x, z), range(0.75, 1.25)];
  if (SIGHTLINES.some((l) => { for (const q of along(l)) if (Math.hypot(q[0] - x, q[1] - z) < 2 && q[2] < t[2] + 6 * t[3]) return true; return false; })) continue;
  TREES.push(t);
}

// ---------- guided camera ----------
export const CAMERA = { fov: 56, distance: 12.5, low: 0.2, pitches: [10, 18, 28, 40, 54] };
const solid = (x, y, z) => {
  if (y < terrain(x, z) + 0.3) return true;
  for (const s of SURFACES) { const h = heightOn(s, x, z, 0.1); if (h !== null && y > h - 0.7 && y < h + 0.3) return true; }
  for (const b of BUILDINGS) if (!b.tree && !b.arch && inBuilding(b, x, z, 0.3) && y < (b.flat ?? b.y + b.h + (b.roof ?? 0) * 0.5)) return true;
  for (const a of ARCHES) if (inBuilding(a, x, z, 0.2) && y > a.y + 3 && y < a.y + a.h + 4) return true;
  return false;
};
/** Room behind the player. Looks over obstacles before it moves closer. Returns { pitch, d }. */
export function boom(x, y, z, hx, hz, full = CAMERA.distance, pitches = CAMERA.pitches) {
  let best = { pitch: pitches[0], d: 0 };
  for (const pitch of pitches) {
    const t = (pitch * Math.PI) / 180;
    let d = 0.8;
    while (d < full && !solid(x - hx * Math.cos(t) * (d + 0.25), y + 1.5 + Math.sin(t) * (d + 0.25), z - hz * Math.cos(t) * (d + 0.25))) d += 0.25;
    if (d > best.d + 1.5) best = { pitch, d };
    if (best.d >= full * 0.55) break;
  }
  return best;
}

// ---------- elevated camera (candidate, refines the street camera) ----------
// near: the avatar fills the frame. far: the neighbourhood. Between them: normal play, which
// opens up in squares and comes closer and steeper in lanes.
export const ELEVATED = { fov: 46, low: 0.2, near: { d: 5.5, pitch: 8 }, lane: { d: 15, pitch: 29 }, square: { d: 19, pitch: 22 }, far: { d: 40, pitch: 42 } };
/** 0 in a narrow lane, 1 in a wide square. */
export function openness(x, z, y) {
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    let d = 1;
    while (d < 14 && !BUILDINGS.some((b) => !b.tree && !b.arch && y + 2 < top(b) && inBuilding(b, x + Math.cos(a) * d, z + Math.sin(a) * d))) d += 1;
    sum += d / 12;
  }
  return Math.max(0, Math.min(1, (sum - 5) / 6));
}
/** zoom runs from 0 (near) over 0.5 (play) to 1 (far). Land can push the camera up, buildings never do. */
export function elevated(x, y, z, hx, hz, zoom = 0.5, open = openness(x, z, y)) {
  const mix = (a, b, k) => ({ d: a.d + (b.d - a.d) * k, pitch: a.pitch + (b.pitch - a.pitch) * k });
  const play = mix(ELEVATED.lane, ELEVATED.square, open);
  const v = zoom < 0.5 ? mix(ELEVATED.near, play, zoom * 2) : mix(play, ELEVATED.far, zoom * 2 - 1);
  for (; v.pitch < 62; v.pitch += 3) {
    const t = (v.pitch * Math.PI) / 180;
    let ok = true;
    for (let d = 1.5; d < v.d + 0.5 && ok; d += 0.5) ok = y + 1.2 + Math.sin(t) * d > terrain(x - hx * Math.cos(t) * d, z - hz * Math.cos(t) * d) + 0.5;
    if (ok) break;
  }
  return v;
}
/** Buildings between the camera and the player, or a little either side. The renderer fades these. */
/** Number a building or arch carries in the viewer so it can be faded. 0 is never faded. */
export const fadeId = (b) => (BUILDINGS.includes(b) ? BUILDINGS.indexOf(b) + 1 : BUILDINGS.length + ARCHES.indexOf(b) + 1);

export function hiding(x, y, z, hx, hz, v) {
  const t = (v.pitch * Math.PI) / 180, hit = new Set();
  // five rays: the player's middle and both sides, wide enough to keep the frame round the player clear
  for (const side of [0, -0.7, 0.7, -1.6, 1.6]) for (let d = side ? 2 : 0.6; d < v.d + 1; d += 0.4) {
    const px = x - hx * Math.cos(t) * d - hz * side, pz = z - hz * Math.cos(t) * d + hx * side, py = y + 1.1 + Math.sin(t) * d;
    for (const b of [...BUILDINGS, ...ARCHES]) {
      // an arch hides the player only with the mass above its opening, as drawn in viewer.html
      if (b.arch) { if (py > b.y + 3.2 && py < b.y + b.h + 2 + (b.roof ?? 0) && inBuilding(b, px, pz)) hit.add(b); continue; }
      // a tree's crown is a ball 1.4 times its width across, on top of the trunk (as drawn in viewer.html)
      if (b.tree ? Math.hypot(px - b.x, py - b.y - b.h, pz - b.z) < b.w * 1.4 : py < top(b) && inBuilding(b, px, pz)) hit.add(b);
    }
  }
  return [...hit];
}

/** The view is clear of buildings and land. */
export function clear(line) {
  for (const [x, z, y] of along(line)) {
    if (terrain(x, z) > y) return `ground at ${x.toFixed(0)},${z.toFixed(0)}`;
    for (const b of [...BUILDINGS, ...ARCHES]) {
      if (b.tree || !inBuilding(b, x, z) || y > top(b)) continue;
      if (Math.hypot(x - line.to[0], z - line.to[1]) < 6) continue;
      return b.name ?? `building at ${x.toFixed(0)},${z.toFixed(0)}`;
    }
  }
  return null;
}

/**
 * Camera heading, a unit vector [x, z]. On a street the camera stands on the street behind the
 * player, so it fits every bend. In squares the anchors decide. `going` is the way the player
 * walks, so turning back turns the camera too.
 */
export function heading(x, z, y, going) {
  const v = VISTAS.find((q) => Math.hypot(q[0] - x, q[1] - z) < 2.2);
  if (v) { const l = Math.hypot(v[2] - x, v[3] - z); return [(v[2] - x) / l, (v[3] - z) / l]; }
  const open = anchored(x, z);
  let on = null, gap = 0.8;
  for (const s of SURFACES) {
    const h = heightOn(s, x, z);
    if (h !== null && s.kind === 'plaza' && Math.abs(h - (y ?? h)) < 0.5) return open;
    if (h !== null && Math.abs(h - (y ?? h)) < gap) { gap = Math.abs(h - (y ?? h)); on = s; }
  }
  if (!on?.line) return open;
  const L = on.line;
  let i = 0;
  L.forEach((p, k) => { if (Math.hypot(p.x - x, p.z - z) < Math.hypot(L[i].x - x, L[i].z - z)) i = k; });
  const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)];
  const want = going ?? open, sign = (b.x - a.x) * want[0] + (b.z - a.z) * want[1] >= 0 ? 1 : -1;
  let left = 9, k = i, px = x, pz = z, dx = -(b.x - a.x) * sign, dz = -(b.z - a.z) * sign;
  while (left > 0 && L[k - sign]) {
    k -= sign;
    dx = L[k].x - px; dz = L[k].z - pz;
    left -= Math.hypot(dx, dz);
    px = L[k].x; pz = L[k].z;
  }
  const l = Math.hypot(dx, dz) || 1;
  if (left > 0) { px += (dx / l) * left; pz += (dz / l) * left; }
  const d = Math.hypot(x - px, z - pz) || 1;
  return [(x - px) / d, (z - pz) / d];
}
function anchored(x, z) {
  let hx = 0, hz = 0;
  for (const [ax, az, tx, tz] of CAMERA_ANCHORS) {
    const k = 1 / (((ax - x) ** 2 + (az - z) ** 2 + 6) ** 2);
    const d = Math.hypot(tx - ax, tz - az);
    hx += ((tx - ax) / d) * k; hz += ((tz - az) / d) * k;
  }
  const l = Math.hypot(hx, hz) || 1;
  return [hx / l, hz / l];
}

// ---------- walking ----------
const CELL = 0.5;
export function walkGraph() {
  const nodes = new Map();
  const W = Math.round((BOUNDS.x1 - BOUNDS.x0) / CELL);
  const H = Math.round((BOUNDS.z1 - BOUNDS.z0) / CELL);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = BOUNDS.x0 + i * CELL, z = BOUNDS.z0 + j * CELL;
    const ys = [];
    for (const s of SURFACES) {
      const y = heightOn(s, x, z, -0.2);
      if (y === null || ys.some((q) => Math.abs(q - y) < 0.3)) continue;
      if (BUILDINGS.some((b) => !b.arch && inBuilding(b, x, z, 0.25) && y < top(b) - 0.5)) continue;
      ys.push(y);
    }
    if (ys.length) nodes.set(j * W + i, ys.map((y) => ({ x, z, y, i, j })));
  }
  return { nodes, W };
}
/** Shortest walk. `blocked(node)` removes ground. Returns { metres, path } or null. */
export function walk(graph, from, to, blocked = () => false) {
  const { nodes, W } = graph;
  const near = ([x, z]) => {
    let best = null, bd = 9;
    for (const list of nodes.values()) for (const n of list) {
      const d = Math.hypot(n.x - x, n.z - z) - n.y * 0.001;
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  };
  const a = near(from), b = near(to);
  const dist = new Map([[a, 0]]), prev = new Map(), done = new Set();
  const heap = [[0, a]];
  const push = (e) => { heap.push(e); let i = heap.length - 1; while (i && heap[(i - 1) >> 1][0] > heap[i][0]) { const p = (i - 1) >> 1; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[i][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return r; };
  while (heap.length) {
    const [d, n] = pop();
    if (done.has(n)) continue;
    done.add(n);
    if (n === b) { const path = [n]; while (prev.has(path[0])) path.unshift(prev.get(path[0])); return { metres: d, path }; }
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      for (const m of nodes.get((n.j + dj) * W + n.i + di) ?? []) {
        if (Math.abs(m.y - n.y) > 0.75 || blocked(m)) continue;
        const nd = d + Math.hypot(di * CELL, dj * CELL, m.y - n.y);
        if (nd < (dist.get(m) ?? Infinity)) { dist.set(m, nd); prev.set(m, n); push([nd, m]); }
      }
    }
  }
  return null;
}
