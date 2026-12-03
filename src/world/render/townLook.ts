// Outdoor materials. Light is baked per vertex like the home room; this adds what
// the surface is made of. Patterns are drawn in metres by the shader, so they stay
// sharp at any zoom and need no texture files. Ids match `M` in make-town-glb.mjs.
import { DoubleSide, ShaderMaterial, Vector3 } from 'three';

import { RoomLook } from './roomLook';

const VERT = `
  attribute vec4 color; attribute vec4 _day; attribute vec4 _night; attribute vec4 _lamp;
  uniform float uDay; uniform float uLamp;
  varying vec3 vAlbedo; varying vec3 vLight; varying vec3 vGlow; varying vec3 vP; varying float vMat; varying float vRnd; varying float vDist;
  void main() {
    vAlbedo = color.rgb * color.rgb;
    vec3 day = _day.rgb * _day.rgb * 4.0;
    vec3 night = _night.rgb * _night.rgb * 4.0;
    vec3 lamp = _lamp.rgb * _lamp.rgb * 4.0;
    lamp /= 1.0 + 0.5 * max(lamp.r, max(lamp.g, lamp.b));
    vLight = day * vec3(1.04, 1.0, 0.93) * uDay * 0.5 + night * (1.0 - uDay) * 1.05 + lamp * uLamp * mix(3.2, 0.25, uDay);
    float glow = color.a * color.a * 2.0;
    vGlow = vAlbedo * glow * uLamp * mix(2.1, 0.16, uDay);
    vMat = _day.a * 255.0 / 12.0;
    vRnd = _night.a;
    vP = (modelMatrix * vec4(position, 1.0)).xyz;
    vec4 view = viewMatrix * vec4(vP, 1.0);
    vDist = -view.z;
    gl_Position = projectionMatrix * view;
  }`;

const FRAG = `
  uniform float uDay; uniform float uTime; uniform float uFocus; uniform vec3 uWho;
  varying vec3 vAlbedo; varying vec3 vLight; varying vec3 vGlow; varying vec3 vP; varying float vMat; varying float vRnd; varying float vDist;

  float h1(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
  float vn(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y);
  }
  // x: 0 in the joint, 1 on the block. y: random per block. z: height within it.
  vec3 blocks(vec2 q, vec2 size, float joint, float px) {
    vec2 b = q / size; float row = floor(b.y); b.x += 0.5 * mod(row, 2.0) + 0.13 * h1(vec2(row, 3.0));
    vec2 f = fract(b), e = min(f, 1.0 - f) * size;
    return vec3(smoothstep(joint * 0.35, joint * 0.65 + px, min(e.x, e.y)), h1(floor(b) + 17.0), f.y);
  }
  // Rounded stones, for setts: the corners are soft and the tops catch light.
  vec3 stones(vec2 q, vec2 size, float px) {
    vec2 b = q / size; float row = floor(b.y); b.x += 0.5 * mod(row, 2.0);
    vec2 id = floor(b), f = fract(b) - 0.5; f += (vec2(h1(id + 5.0), h1(id + 9.0)) - 0.5) * 0.12;
    float d = length(max(abs(f) * size - size * 0.5 + 0.052, 0.0)) / 0.05;
    return vec3(1.0 - smoothstep(0.62 - px * 8.0, 0.95 + px * 8.0, d), h1(id + 31.0), f.y + 0.5);
  }

  void main() {
    #ifdef SEE_THROUGH
      // Thin out whatever stands between the camera and the player.
      vec3 toCam = cameraPosition - uWho, off = vP - uWho;
      float reach = length(toCam), along = dot(off, toCam) / reach;
      float wide = length(off - toCam / reach * along) / max(0.2, 1.0 - along / reach);
      float room = 0.9 * smoothstep(3.0, 9.0, along);
      float gone = smoothstep(1.5 + room, 0.8 + room, wide) * step(0.9, along) * step(0.5, off.y);
      vec2 cell = mod(floor(gl_FragCoord.xy), 4.0);
      float order = mod(cell.x * 5.0 + cell.y * 10.0 + mod(cell.x * cell.y, 2.0) * 3.0, 16.0) / 16.0;
      if (gone * 0.9 > order) discard;
    #endif
    vec3 n = normalize(cross(dFdx(vP), dFdy(vP)));
    vec3 a = abs(n);
    bool flat_ = a.y > 0.82;
    vec2 q = flat_ ? vP.xz : vec2(a.x > a.z + 0.06 ? vP.z : vP.x, vP.y / max(0.3, sqrt(1.0 - n.y * n.y)));
    float px = max(length(dFdx(q)), length(dFdy(q)));
    vec3 c = vAlbedo;
    float gloss = 0.0;
    int m = int(vMat + 0.5);
    float near = 1.0 - smoothstep(0.03, 0.11, px); // small detail fades before it can shimmer
    float big = 1.0 - smoothstep(0.08, 0.3, px);

    if (m == 1) {
      vec3 b = blocks(q, vec2(0.235, 0.078), 0.013, px);
      vec3 brick = c * (0.72 + 0.56 * b.y) * mix(vec3(1.06, 0.97, 0.93), vec3(0.95, 1.0, 1.05), b.y) * (0.94 + 0.12 * b.z);
      c = mix(c, mix(c * 0.55 + vec3(0.14, 0.12, 0.1), brick, b.x), near);
      c *= 0.9 + 0.2 * vn(q * 1.7 + 8.0);
    } else if (m == 2 || m == 10) {
      vec2 s = q;
      float r = length(vP.xz);
      if (m == 10 && flat_) { float ring = floor(r / 0.17) + 0.5; s = vec2(atan(vP.z, vP.x) * floor(ring * 0.17 * 6.2832 / 0.21 + 1.0) * 0.21 / 6.2832, r); }
      vec3 b = stones(s, vec2(0.21, 0.17), px);
      vec3 stone = c * (0.76 + 0.46 * b.y) * mix(vec3(1.05, 0.99, 0.93), vec3(0.94, 0.98, 1.08), b.y);
      if (m == 10) { float band = step(0.5, fract(r / 2.9 + 0.1)) * 0.0 + smoothstep(0.05, 0.0, abs(fract(r / 2.21) - 0.5) - 0.04); stone = mix(stone, stone * vec3(1.18, 0.82, 0.7), band * 0.75); }
      c = mix(c * 0.86, mix(c * 0.34, stone * (0.9 + 0.2 * b.x), b.x), near);
      gloss = b.x * near * (0.35 + 0.5 * vn(vP.xz * 0.8));
    } else if (m == 3) {
      vec3 b = blocks(q, vec2(0.62, 0.31), 0.02, px);
      c = mix(c, mix(c * 0.62, c * (0.86 + 0.26 * b.y) * (0.95 + 0.09 * b.z), b.x), big);
      c *= 0.88 + 0.16 * vn(q * 3.0) + 0.1 * vn(q * 21.0) * near;
    } else if (m == 4) {
      vec2 t = q / vec2(0.27, 0.2); float row = floor(t.y); t.x += 0.5 * mod(row, 2.0) + 0.1 * h1(vec2(row, 1.0));
      vec2 f = fract(t); float id = h1(floor(t) + 3.0);
      float lip = smoothstep(0.0, 0.2, f.y), side = smoothstep(0.0, 0.05, min(f.x, 1.0 - f.x));
      c = mix(c, c * (0.74 + 0.44 * id) * mix(0.42, 1.0, lip) * mix(0.72, 1.0, side) * (1.12 - 0.2 * f.y), big);
      c = mix(c, c * vec3(0.86, 1.02, 0.8), 0.5 * smoothstep(0.62, 0.85, vn(vP.xz * 0.9 + 4.0))); // moss
    } else if (m == 5) {
      float v = flat_ ? (vRnd > 0.5 ? q.x : q.y) : q.x;
      float w = v / 0.125, f = fract(w), id = h1(vec2(floor(w), vRnd * 20.0));
      c *= mix(1.0, (0.86 + 0.24 * id) * mix(0.5, 1.0, smoothstep(0.0, 0.09, min(f, 1.0 - f))), near);
      c *= 0.9 + 0.2 * vn(vec2(q.x * 46.0, q.y * 3.0 + id * 9.0)) * near;
    } else if (m == 6) {
      c *= 0.87 + 0.17 * vn(q * 1.3 + vRnd * 9.0) + 0.1 * vn(q * 8.0) + 0.06 * h1(floor(q * 60.0)) * near;
      c *= 1.0 - 0.16 * smoothstep(0.66, 0.9, vn(vec2(q.x * 2.4, q.y * 0.5) + vRnd * 30.0)); // rain streaks
    } else if (m == 7) {
      float g = vn(vP.xz * 1.1), f = vn(vP.xz * 9.0), s = vn(vP.xz * vec2(34.0, 30.0));
      c *= mix(vec3(0.78, 0.86, 0.8), vec3(1.2, 1.12, 0.86), g) * (0.78 + 0.3 * f + 0.22 * s * near);
    } else if (m == 8) {
      vec2 w = vP.xz; float t = uTime * 0.35;
      float r1 = vn(w * vec2(0.9, 0.9) + t), r2 = vn(w * 2.6 - t * 1.3 + r1 * 2.0), r3 = vn(w * 7.0 + vec2(t * 2.0, -t) + r2);
      float wave = r1 * 0.4 + r2 * 0.4 + r3 * 0.2;
      c = mix(c * 0.55, c * 1.25, wave);
      float bank = exp(-max(0.0, max(vP.x, vP.z) - 16.5) * 0.3);
      c += mix(vec3(0.95, 0.5, 0.19), vec3(0.1, 0.13, 0.14), uDay) * smoothstep(0.56, 0.74, wave) * bank * 0.9;
      c += mix(vec3(0.16, 0.19, 0.32), vec3(0.1, 0.2, 0.24), uDay) * (0.35 + 0.8 * smoothstep(0.4, 0.9, r2));
    } else if (m == 9) {
      vec3 b = blocks(q + 0.05 * vn(q * 2.0), vec2(0.72, 0.5), 0.028, px);
      c = mix(c, mix(c * 0.5, c * (0.82 + 0.32 * b.y) * mix(vec3(1.04, 1.0, 0.95), vec3(0.97, 0.99, 1.05), b.y), b.x), big);
      c *= 0.92 + 0.14 * vn(q * 6.0);
      gloss = b.x * 0.3 * vn(vP.xz * 0.7 + 5.0);
    } else if (m == 11) {
      c *= 0.6 + 0.75 * h1(floor(q / 0.07));
    } else {
      c *= 0.96 + 0.08 * vn(q * 5.0 + vRnd * 40.0);
    }

    if (m == 12) c = mix(c, vec3(0.15, 0.2, 0.25) * (0.7 + 0.9 * vn(q * 0.9 + vRnd * 9.0)), uDay * 0.82); // daylight hides the room
    vec3 col = c * vLight + vGlow;
    // Damp stone catches a little of the sky and the lamps.
    col += gloss * (vLight * 0.1 + mix(vec3(0.012, 0.016, 0.034), vec3(0.03), uDay));
    if (m == 12) { // a room behind the glass: shelves and furniture in silhouette, brighter by the lamp
      vec2 w = vec2(a.x > a.z + 0.06 ? vP.z : vP.x, vP.y);
      float things = step(0.52, h1(floor(w / vec2(0.17, 0.3)) + floor(vRnd * 40.0))) * step(0.35, h1(floor(w / vec2(1.4, 0.3))));
      col *= (0.62 + 0.7 * vn(w * 1.5 + vRnd * 60.0)) * (1.0 - 0.34 * things);
    }

    // Haze: distance softens, and settles in the low ground.
    float far = max(0.0, vDist - uFocus - mix(4.0, 14.0, uDay));
    float haze = 1.0 - exp(-far * 0.021 * mix(1.0, 0.6, uDay) * mix(1.25, 0.8, smoothstep(0.0, 16.0, vP.y)));
    vec3 hazeC = mix(mix(vec3(0.17, 0.165, 0.27), vec3(0.105, 0.125, 0.235), smoothstep(0.0, 22.0, vP.y)), vec3(0.56, 0.64, 0.7), uDay);
    col = mix(col, hazeC, haze * 0.92);

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const SKY = `
  uniform float uDay; uniform float uLamp; uniform float uTime; varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 4375.85); }
  void main() {
    float y = vUv.y;
    vec3 night = mix(vec3(0.49, 0.44, 0.55), vec3(0.23, 0.27, 0.42), smoothstep(0.55, 0.95, y));
    night = mix(night, vec3(0.15, 0.19, 0.32), smoothstep(0.85, 1.05, y));
    vec2 g = vUv * vec2(34.0, 70.0);
    night += step(0.975, hash(floor(g))) * smoothstep(0.16, 0.0, length(fract(g) - 0.5)) * smoothstep(0.75, 1.0, y) * 0.6;
    vec3 day = mix(vec3(0.93, 0.87, 0.8), vec3(0.62, 0.75, 0.86), smoothstep(0.55, 1.0, y));
    gl_FragColor = vec4(mix(night, day, uDay) + (hash(gl_FragCoord.xy) - 0.5) / 160.0, 1.0);
  }`;

export class TownLook extends RoomLook {
  /** Distance from the camera to the player, so haze does not swallow wide shots. */
  private readonly focus = { value: 30 };

  private readonly who = { value: new Vector3(0, -99, 0) };

  private readonly base = {
    uniforms: { uDay: this.u.uDay, uLamp: this.u.uLamp, uTime: this.u.uTime, uFocus: this.focus, uWho: this.who },
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: DoubleSide,
  } as const;

  readonly town = new ShaderMaterial(this.base);
  /** For what can stand in front of the player. `discard` stops phones skipping hidden pixels, so use it sparingly. */
  readonly seeThrough = new ShaderMaterial({ ...this.base, defines: { SEE_THROUGH: 1 } });

  setPlayer(x: number, y: number, z: number) {
    this.who.value.set(x, y + 0.8, z);
  }

  setFocus(distance: number) {
    this.focus.value = distance;
  }

  constructor() {
    super();
    this.backdrop.fragmentShader = SKY;
  }
}
