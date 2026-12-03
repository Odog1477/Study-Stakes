// Shared modelling helpers and light baker for the world's models. Used by the
// make-*-glb.mjs scripts: they call add() to build a scene, then bake().
//
// Every vertex stores its surface colour plus three lighting results: daylight,
// moonlight and lamplight (each with shadows and bounced light). The phone only
// blends them, so soft lighting costs almost nothing at runtime.
//   COLOR_0 rgb = sqrt(linear albedo), a = glow     _DAY/_NIGHT/_LAMP = sqrt(light / 4)
//   _DAY a = material pattern id (townLook.ts), _NIGHT a = random per part
// The camera never rotates, so faces pointing away from it are dropped.
import { mkdirSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const RAYS = Number(process.env.RAYS ?? 144);
const { PI, sin, cos, abs, min, max, sqrt, floor, hypot } = Math;

let seed = 7;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
export const rr = (a, b) => a + rnd() * (b - a);
export const pick = (a) => a[floor(rnd() * a.length)];
export const hash = (x, y) => { const s = sin(x * 127.1 + y * 311.7) * 43758.5453; return s - floor(s); };
export const noise = (x, y) => {
  const i = floor(x), j = floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
};

// --- scene assembly -------------------------------------------------------
/** Mesh that new parts join when they do not name one. */
export const current = { g: 'room' };
const parts = [];
let base = new THREE.Matrix4();
export function at(p, rotY, fn) {
  const keep = base;
  base = keep.clone().multiply(new THREE.Matrix4().makeRotationY(rotY).setPosition(...p));
  fn();
  base = keep;
}
// cf(color, x, y, z) may tint by local position. thin: normals turned to camera.
export function add(geo, color, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], g = current.g, glow = 0, occ = true, cf, thin = false, mat = 0, round } = {}) {
  let q = geo.clone();
  q.deleteAttribute('uv');
  if (!q.index) q = mergeVertices(q, 1e-5);
  const pos = q.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    c.set(color);
    cf?.(c, pos.getX(i), pos.getY(i), pos.getZ(i));
    col.set([c.r, c.g, c.b], i * 3);
  }
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...(Array.isArray(s) ? s : [s, s, s])));
  q.applyMatrix4(base.clone().multiply(m));
  if (round) { // foliage: shade as one soft volume around this point
    const n = q.attributes.normal, v = q.attributes.position, o = new THREE.Vector3(...round).applyMatrix4(base), d = new THREE.Vector3();
    for (let i = 0; i < n.count; i++) { d.fromBufferAttribute(v, i).sub(o).normalize(); n.setXYZ(i, d.x, d.y, d.z); }
  } else if (thin) {
    const n = q.attributes.normal;
    for (let i = 0; i < n.count; i++) if (n.getX(i) + n.getY(i) + n.getZ(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  }
  parts.push({ q, col, g, glow, occ, thin, mat, id: parts.length });
}

// Box with softened edges, subdivided so baked light has somewhere to live.
export function rbox(w, h, d, r = 0.015, cell = 0.16) {
  const axis = (l) => {
    const a = l / 2, e = min(r, a * 0.95), n = max(1, Math.round((l - 2 * e) / cell)), out = [-a];
    for (let i = 0; i <= n; i++) out.push(-a + e + ((l - 2 * e) * i) / n);
    out.push(a);
    return { out, e };
  };
  const X = axis(w), Y = axis(h), Z = axis(d);
  const g = new THREE.BoxGeometry(1, 1, 1, X.out.length - 1, Y.out.length - 1, Z.out.length - 1);
  const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(), e = min(X.e, Y.e, Z.e);
  for (let i = 0; i < p.count; i++) {
    const get = (A, t) => A.out[Math.round((t + 0.5) * (A.out.length - 1))];
    v.set(get(X, p.getX(i)), get(Y, p.getY(i)), get(Z, p.getZ(i)));
    c.set(max(-w / 2 + e, min(w / 2 - e, v.x)), max(-h / 2 + e, min(h / 2 - e, v.y)), max(-d / 2 + e, min(d / 2 - e, v.z)));
    v.sub(c).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
    p.setXYZ(i, c.x + v.x * e, c.y + v.y * e, c.z + v.z * e);
  }
  return g;
}
export const cyl = (a, b, h, n = 16, hs = 1) => new THREE.CylinderGeometry(a, b, h, n, hs);
export const ball = (r, n = 16) => new THREE.SphereGeometry(r, n, max(6, floor(n * 0.65)));
export const lathe = (pts, n = 20) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), n);
export const tube = (pts, r, seg = 24, n = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, n);
export const grid = (nu, nv, f) => {
  const g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(p.getX(i) + 0.5, p.getY(i) + 0.5));
  g.computeVertexNormals();
  return g;
};
export const grain = (ax = 0, k = 0.16) => (c, x, y, z) => {
  const a = [x, y, z], l = a.splice(ax, 1)[0];
  c.multiplyScalar(1 - k / 2 + k * noise(l * 3 + 9, (a[0] + a[1]) * 38 + 5));
};

// Lampshade fabric: brightest near the bulb.
export const shade = (h) => (c, _x, y) => c.multiplyScalar(0.55 + 0.45 * sin(PI * min(1, 0.25 + (y / h) * 0.6)));

export const C = {
  oak: '#B98250', oakL: '#CF9A66', walnut: '#7A4E33', dark: '#553524', cream: '#F2E4CC', ivory: '#FAF1E2', trim: '#EADBC0',
  sage: '#8FA884', deep: '#4D6B55', leaf: '#6E9C58', leafL: '#A9C787', leafD: '#477247', clay: '#C9775A', rose: '#D99A86', gold: '#E2AE58', blue: '#7F9DB0', ink: '#3A3540', brass: '#C79A52',
};
export const BOOKS = ['#A84F3D', '#D8A95B', '#4F7560', '#EAD9BB', '#6C83A0', '#C98570', '#8B9E78', '#5A4763', '#E2C48D', '#7A4E33'];

// --- plants ----------------------------------------------------------------
export function leaf(len, wid, bend, color, o) {
  add(grid(2, 5, (u, v) => {
    const s = (u - 0.5) * 2, w = wid * sin(PI * min(1, v * 0.93 + 0.06)) ** 0.75;
    return [s * w * 0.5, bend * v * v * len + abs(s) * w * 0.16, v * len];
  }), color, { thin: true, cf: (c, x) => c.multiplyScalar(1.1 - min(0.3, abs(x) * 3)), ...o });
}
export function pot(r, h, color) {
  add(lathe([[0, 0], [r * 0.72, 0], [r * 0.78, 0.01], [r * 0.95, h * 0.8], [r * 1.06, h * 0.82], [r * 1.06, h], [r * 0.93, h], [r * 0.9, h * 0.9], [0, h * 0.9]], 18), color);
}
export function bush(r, n, len, colors = [C.leaf, C.leafL, C.leafD]) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + rr(-0.2, 0.2), up = 0.25 + 0.9 * (i / n);
    leaf(len * rr(0.8, 1.15), len * 0.5, -0.45, pick(colors), { r: [-up, a, rr(-0.2, 0.2), 'YXZ'], p: [sin(a) * r, 0.02, cos(a) * r] });
  }
}
export function vine(x, y, z, len, out) {
  let px = x, pz = z;
  const n = Math.round(len / 0.065), pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = [px + out[0] * min(1, t * 5) * 0.07 + sin(i * 0.8 + x * 9) * 0.018, y + 0.03 * (1 - t) - len * t, pz + out[1] * min(1, t * 5) * 0.07 + cos(i * 0.7) * 0.018];
    pts.push(p);
    const a = (i % 2 ? 0.9 : -0.9) + Math.atan2(out[0], out[1]) + rr(-0.3, 0.3);
    leaf(rr(0.08, 0.115) * (1.1 - 0.3 * t), 0.085, -0.5, pick([C.leaf, C.leafL, '#86AF69']), { p, r: [0.35, a, 0, 'YXZ'] });
  }
  add(tube(pts, 0.005, n * 2, 4), C.leafD);
}

/** Traces the light for everything added so far and writes assets/world/models/<name>.glb. */
export function bake({ name, groups, pivots = {}, lights, sunDir, moon = [0.42, 0.62, 1.1], nightSky = [0.1, 0.135, 0.25], view = [1, 1, 1], margin = 0, sunColor = [6.2, 4.5, 2.7], generator }) {
let nv = 0, nt = 0;
for (const p of parts) { p.v0 = nv; nv += p.q.attributes.position.count; nt += p.q.index.count / 3; }
const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), A = new Float32Array(nv * 3), I = new Uint32Array(nt * 3), solid = new Uint8Array(nt);
{
  let t = 0;
  for (const p of parts) {
    P.set(p.q.attributes.position.array, p.v0 * 3);
    N.set(p.q.attributes.normal.array, p.v0 * 3);
    A.set(p.col, p.v0 * 3);
    const ix = p.q.index.array;
    for (let i = 0; i < ix.length; i += 3, t++) {
      for (let k = 0; k < 3; k++) I[t * 3 + k] = ix[i + k] + p.v0;
      solid[t] = p.occ ? 1 : 0;
    }
  }
}
const order = []; for (let t = 0; t < nt; t++) if (solid[t]) order.push(t);
const cen = (t, k) => P[I[t * 3] * 3 + k] + P[I[t * 3 + 1] * 3 + k] + P[I[t * 3 + 2] * 3 + k];
const nodes = [];
(function build(a, b) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], id = nodes.length;
  for (let i = a; i < b; i++) for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) { const v = P[I[order[i] * 3 + c] * 3 + k]; lo[k] = min(lo[k], v); hi[k] = max(hi[k], v); }
  const n = { lo, hi, a, b, r: 0 };
  nodes.push(n);
  if (b - a > 6) {
    const s = hi.map((h, k) => h - lo[k]), k = s.indexOf(max(...s)), m = (a + b) >> 1;
    const sub = order.slice(a, b).sort((x, y) => cen(x, k) - cen(y, k));
    for (let i = a; i < b; i++) order[i] = sub[i - a];
    build(a, m); n.r = nodes.length; build(m, b);
  }
  return id;
})(0, order.length);
const nb = new Float32Array(nodes.length * 6), nr = new Int32Array(nodes.length), na = new Int32Array(nodes.length), ne = new Int32Array(nodes.length);
nodes.forEach((n, i) => { nb.set([...n.lo, ...n.hi], i * 6); nr[i] = n.r; na[i] = n.a; ne[i] = n.b; });
const ord = Uint32Array.from(order), stack = new Int32Array(64);
// Returns the hit triangle or -1. `any` stops at the first hit.
function trace(ox, oy, oz, dx, dy, dz, far, any) {
  const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
  let sp = 0, hit = -1; stack[sp++] = 0;
  while (sp) {
    const n = stack[--sp], b = n * 6;
    let a0 = (nb[b] - ox) * ix, a1 = (nb[b + 3] - ox) * ix; if (a0 > a1) { const t = a0; a0 = a1; a1 = t; }
    let b0 = (nb[b + 1] - oy) * iy, b1 = (nb[b + 4] - oy) * iy; if (b0 > b1) { const t = b0; b0 = b1; b1 = t; }
    let c0 = (nb[b + 2] - oz) * iz, c1 = (nb[b + 5] - oz) * iz; if (c0 > c1) { const t = c0; c0 = c1; c1 = t; }
    const t0 = max(a0, b0, c0, 0), t1 = min(a1, b1, c1, far);
    if (t0 > t1) continue;
    if (nr[n]) { stack[sp++] = nr[n]; stack[sp++] = n + 1; continue; }
    for (let i = na[n]; i < ne[n]; i++) {
      const t = ord[i], p = I[t * 3] * 3, q = I[t * 3 + 1] * 3, r = I[t * 3 + 2] * 3;
      const e1x = P[q] - P[p], e1y = P[q + 1] - P[p + 1], e1z = P[q + 2] - P[p + 2], e2x = P[r] - P[p], e2y = P[r + 1] - P[p + 1], e2z = P[r + 2] - P[p + 2];
      const hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x, det = e1x * hx + e1y * hy + e1z * hz;
      if (abs(det) < 1e-12) continue;
      const f = 1 / det, sx = ox - P[p], sy = oy - P[p + 1], sz = oz - P[p + 2], u = f * (sx * hx + sy * hy + sz * hz);
      if (u < 0 || u > 1) continue;
      const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = f * (dx * qx + dy * qy + dz * qz);
      if (v < 0 || u + v > 1) continue;
      const d = f * (e2x * qx + e2y * qy + e2z * qz);
      if (d > 0.001 && d < far) { if (any) return t; far = d; hit = t; }
    }
  }
  return hit;
}

// Light channels: 0-2 day, 3-5 night, 6-8 lamps.
const direct = new Float32Array(nv * 9), EPS = 0.012;
const sun = new THREE.Vector3(...sunDir).normalize();
const sunRays = []; for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 0.03 * sqrt((i + 0.5) / 12); sunRays.push(new THREE.Vector3(sun.x + r * cos(a), sun.y + r * sin(a), sun.z).normalize()); }
const ico = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0.58, 0.58, 0.58], [-0.58, 0.58, -0.58], [0.58, -0.58, -0.58], [-0.58, -0.58, 0.58]];
console.log(`${parts.length} parts, ${nv} vertices, ${nt} triangles; baking`);
console.time('bake');
for (let i = 0; i < nv; i++) {
  const k = i * 3, nx = N[k], ny = N[k + 1], nz = N[k + 2], x = P[k] + nx * EPS, y = P[k + 1] + ny * EPS, z = P[k + 2] + nz * EPS, o = i * 9;
  const sd = nx * sun.x + ny * sun.y + nz * sun.z;
  if (sd > 0) {
    let s = 0;
    for (const d of sunRays) if (trace(x, y, z, d.x, d.y, d.z, 30, true) < 0) s++;
    s = (s / sunRays.length) * sd;
    for (let c = 0; c < 3; c++) direct[o + c] += s * sunColor[c];
    for (let c = 0; c < 3; c++) direct[o + 3 + c] += s * moon[c];
  }
  for (const l of lights) {
    if (l.reach && hypot(l.p[0] - x, l.p[1] - y, l.p[2] - z) > l.reach) continue;
    let sum = 0;
    for (const j of ico) {
      let dx = l.p[0] + j[0] * l.radius - x, dy = l.p[1] + j[1] * l.radius - y, dz = l.p[2] + j[2] * l.radius - z;
      const d = hypot(dx, dy, dz); dx /= d; dy /= d; dz /= d;
      const c = nx * dx + ny * dy + nz * dz;
      if (c > 0 && trace(x, y, z, dx, dy, dz, d, true) < 0) sum += c / (d * d + 0.12);
    }
    sum *= l.power / ico.length;
    for (let c = 0; c < 3; c++) direct[o + 6 + c] += sum * l.color[c];
  }
}
// Two bounces of indirect light, plus the sky through the open sides.
const hemi = [];
for (let i = 0; i < RAYS; i++) { const u = (i + 0.5) / RAYS, a = i * 2.399963, r = sqrt(u); hemi.push([r * cos(a), r * sin(a), sqrt(1 - u)]); }
let total = direct;
for (let pass = 0; pass < 2; pass++) {
  const tri = new Float32Array(nt * 9), next = new Float32Array(direct);
  for (let t = 0; t < nt; t++) for (let c = 0; c < 3; c++) { const v = I[t * 3 + c]; for (let k = 0; k < 9; k++) tri[t * 9 + k] += (total[v * 9 + k] * A[v * 3 + (k % 3)]) / 3; }
  for (let i = 0; i < nv; i++) {
    const k = i * 3, nx = N[k], ny = N[k + 1], nz = N[k + 2], x = P[k] + nx * EPS, y = P[k + 1] + ny * EPS, z = P[k + 2] + nz * EPS, o = i * 9;
    let tx = abs(ny) < 0.9 ? -nz : 0, ty = abs(ny) < 0.9 ? 0 : nz, tz = abs(ny) < 0.9 ? nx : -ny;
    const tl = hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
    const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
    for (const h of hemi) {
      const dx = tx * h[0] + bx * h[1] + nx * h[2], dy = ty * h[0] + by * h[1] + ny * h[2], dz = tz * h[0] + bz * h[1] + nz * h[2];
      const t = trace(x, y, z, dx, dy, dz, 12, false);
      if (t >= 0) for (let c = 0; c < 9; c++) next[o + c] += tri[t * 9 + c] / RAYS;
      else {
        const s = (0.35 + 0.65 * max(0, dy)) / RAYS;
        next[o] += s * 1.02; next[o + 1] += s * 0.98; next[o + 2] += s * 0.92;
        for (let c = 0; c < 3; c++) next[o + 3 + c] += s * nightSky[c];
      }
    }
  }
  total = next;
}
console.timeEnd('bake');

// --- write GLB ----------------------------------------------------------------
const chunks = [], views = [], accessors = [], meshes = [], nodesOut = [];
let off = 0;
const push = (arr, target, acc) => {
  const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - (b.length % 4)) % 4;
  views.push({ buffer: 0, byteOffset: off, byteLength: b.length, target });
  chunks.push(b, Buffer.alloc(pad)); off += b.length + pad;
  accessors.push({ bufferView: views.length - 1, ...acc });
  return accessors.length - 1;
};
const enc = (v, m) => Math.round(255 * sqrt(min(1, max(0, v / m))));
let kept = 0;
for (const g of groups) {
  const remap = new Map(), idx = [], src = [], pv = pivots[g] ?? [0, 0, 0];
  for (const p of parts.filter((q) => q.g === g)) {
    const ix = p.q.index.array;
    for (let i = 0; i < ix.length; i += 3) {
      const t = [ix[i] + p.v0, ix[i + 1] + p.v0, ix[i + 2] + p.v0];
      const a = new THREE.Vector3().fromArray(P, t[0] * 3), n = new THREE.Vector3().fromArray(P, t[1] * 3).sub(a).cross(new THREE.Vector3().fromArray(P, t[2] * 3).sub(a));
      if (n.lengthSq() < 1e-16) continue;
      const facing = n.x * view[0] + n.y * view[1] + n.z * view[2];
      // A perspective camera sees a little past the silhouette, so keep a margin.
      if (!p.thin && (margin ? facing / n.length() < -margin : facing <= 0)) continue;
      if (p.thin && facing < 0) t.reverse();
      for (const v of t) { if (!remap.has(v)) { remap.set(v, src.length); src.push([v, p]); } idx.push(remap.get(v)); }
    }
  }
  kept += idx.length / 3;
  const n = src.length, pos = new Float32Array(n * 3), col = new Uint8Array(n * 4), L = [0, 1, 2].map(() => new Uint8Array(n * 4));
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  src.forEach(([v, part], i) => {
    for (let k = 0; k < 3; k++) {
      const q = Math.fround(P[v * 3 + k] - pv[k]); pos[i * 3 + k] = q; lo[k] = min(lo[k], q); hi[k] = max(hi[k], q);
      col[i * 4 + k] = enc(A[v * 3 + k], 1);
      for (let c = 0; c < 3; c++) L[c][i * 4 + k] = enc(total[v * 9 + c * 3 + k], 4);
    }
    col[i * 4 + 3] = enc(part.glow, 2);
    L[0][i * 4 + 3] = part.mat * 12;
    L[1][i * 4 + 3] = (part.id * 97) % 256;
  });
  const u8 = { componentType: 5121, normalized: true, count: n, type: 'VEC4' };
  const attributes = {
    POSITION: push(pos, 34962, { componentType: 5126, count: n, type: 'VEC3', min: lo, max: hi }),
    COLOR_0: push(col, 34962, u8), _DAY: push(L[0], 34962, u8), _NIGHT: push(L[1], 34962, u8), _LAMP: push(L[2], 34962, u8),
  };
  if (n > 65535) console.warn(`${g}: ${n} vertices needs 32-bit indices; split the mesh`);
  const big = n > 65535;
  const indices = push(big ? Uint32Array.from(idx) : Uint16Array.from(idx), 34963, { componentType: big ? 5125 : 5123, count: idx.length, type: 'SCALAR' });
  meshes.push({ name: g, primitives: [{ attributes, indices }] });
  nodesOut.push({ name: g, mesh: meshes.length - 1, translation: pv });
}
const bin = Buffer.concat(chunks);
let json = Buffer.from(JSON.stringify({ asset: { version: '2.0', generator }, scene: 0, scenes: [{ nodes: nodesOut.map((_, i) => i) }], nodes: nodesOut, meshes, accessors, bufferViews: views, buffers: [{ byteLength: bin.length }] }));
json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const u32 = (...a) => Buffer.from(Uint32Array.from(a).buffer);
const out = Buffer.concat([u32(0x46546c67, 2, 28 + json.length + bin.length), u32(json.length, 0x4e4f534a), json, u32(bin.length, 0x004e4942), bin]);
mkdirSync('assets/world/models', { recursive: true });
writeFileSync(`assets/world/models/${name}.glb`, out);
console.log(`${name}.glb: ${kept} triangles kept, ${(out.length / 1e6).toFixed(2)} MB`);
}
