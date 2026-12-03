// Materials for the home room. The room's lighting is ray-traced ahead of time
// (tools/assets/make-home-glb.mjs) and stored per vertex; these shaders blend
// daylight, moonlight and lamplight. One RoomLook owns every material, so the
// whole room changes time of day by easing a couple of numbers.
import { AdditiveBlending, Color, DoubleSide, ShaderMaterial, Vector3 } from 'three';

const OUTPUT = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`;

const BAKED_VERT = `
  attribute vec4 color;
  attribute vec4 _day;
  attribute vec4 _night;
  attribute vec4 _lamp;
  uniform float uDay;
  uniform float uLamp;
  uniform vec3 uTint;
  uniform float uSun;
  varying vec3 vColor;
  void main() {
    vec3 albedo = color.rgb * color.rgb * uTint;
    vec3 day = _day.rgb * _day.rgb * 4.0;
    vec3 night = _night.rgb * _night.rgb * 4.0;
    vec3 lamp = _lamp.rgb * _lamp.rgb * 4.0;
    lamp /= 1.0 + 0.55 * max(lamp.r, max(lamp.g, lamp.b)); // keep surfaces beside a lamp from washing out
    vec3 light = day * uDay * uSun + night * (1.0 - uDay) * 1.5 + lamp * uLamp * mix(2.6, 0.5, uDay);
    float glow = color.a * color.a * 2.0;
    vColor = albedo * light + albedo * glow * uLamp * mix(1.9, 1.0, uDay);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const UV_VERT = `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const HASH = 'float hash(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 4375.85); }';

/** Wall paint for each room the user can own. Presentation only. */
const WALL_TINT: Record<string, string> = { library: '#8FAA88', night: '#7388AD', cabin: '#C69A6C', arcade: '#9A80B0' };

const uniforms = () => ({ uDay: { value: 0 }, uLamp: { value: 1 }, uTime: { value: 0 }, uSun: { value: 1.05 } });
type Shared = ReturnType<typeof uniforms>;

function baked(u: Shared, tint: string) {
  return new ShaderMaterial({
    uniforms: { uDay: u.uDay, uLamp: u.uLamp, uSun: u.uSun, uTint: { value: new Color(tint) } },
    vertexShader: BAKED_VERT,
    fragmentShader: `varying vec3 vColor; void main() { gl_FragColor = vec4(vColor, 1.0); ${OUTPUT} }`,
    side: DoubleSide,
  });
}

export class RoomLook {
  private readonly u = uniforms();
  private day = 0;
  private lamp = 1;

  /** `sky` replaces the indoor backdrop with an outdoor one. */
  constructor(sky?: string) {
    if (!sky) return;
    this.backdrop.fragmentShader = sky;
    this.u.uSun.value = 0.66; // open ground catches far more sun than a room
  }

  readonly room = baked(this.u, '#FFFFFF');
  readonly walls = baked(this.u, WALL_TINT.library);

  /** View through the window: sky, moon, hills and drifting rain. */
  readonly view = new ShaderMaterial({
    uniforms: { uDay: this.u.uDay, uTime: this.u.uTime },
    vertexShader: UV_VERT,
    fragmentShader: `
      uniform float uDay; uniform float uTime; varying vec2 vUv;
      ${HASH}
      void main() {
        vec3 night = mix(vec3(0.05, 0.085, 0.2), vec3(0.012, 0.025, 0.085), vUv.y);
        vec3 day = mix(vec3(1.0, 0.72, 0.42), vec3(0.4, 0.66, 0.85), smoothstep(0.1, 0.9, vUv.y));
        float m = distance(vUv * vec2(1.0, 1.15), vec2(0.3, 0.86));
        night += vec3(1.0, 0.93, 0.74) * (smoothstep(0.066, 0.058, m) * 1.3 + 0.16 * exp(-m * 9.0));
        float star = step(0.965, hash(floor(vUv * 26.0))) * smoothstep(0.2, 0.05, length(fract(vUv * 26.0) - 0.5));
        night += star * 0.7;
        float back = step(vUv.y, 0.34 + 0.06 * sin(vUv.x * 7.0) + 0.02 * sin(vUv.x * 19.0));
        float front = step(vUv.y, 0.2 + 0.05 * sin(vUv.x * 5.0 + 2.0));
        night = mix(night, vec3(0.018, 0.04, 0.07), back);
        night = mix(night, vec3(0.008, 0.02, 0.03), front);
        day = mix(day, vec3(0.4, 0.55, 0.42), back);
        day = mix(day, vec3(0.2, 0.36, 0.22), front);
        vec2 r = vec2(vUv.x * 70.0 + vUv.y * 5.0, vUv.y * 2.2 + uTime * 1.5);
        float lane = hash(vec2(floor(r.x), 1.0));
        float drop = step(0.6, lane) * smoothstep(0.8, 1.0, fract(r.y + lane * 7.0)) * smoothstep(0.5, 0.2, abs(fract(r.x) - 0.5));
        gl_FragColor = vec4(mix(night + drop * vec3(0.1, 0.14, 0.2), day, uDay), 1.0);
        ${OUTPUT}
      }`,
  });

  /** Soft light around lamps and bulbs. */
  readonly halo = new ShaderMaterial({
    uniforms: { uDay: this.u.uDay, uLamp: this.u.uLamp },
    vertexShader: `
      attribute vec3 color; varying vec2 vUv; varying vec3 vColor;
      void main() { vUv = uv; vColor = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uDay; uniform float uLamp; varying vec2 vUv; varying vec3 vColor;
      void main() {
        float a = pow(max(0.0, 1.0 - length(vUv - 0.5) * 2.0), 2.6);
        gl_FragColor = vec4(vColor * a * uLamp * mix(0.34, 0.08, uDay), 1.0);
      }`,
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
  });

  /** Full-screen backdrop drawn behind everything. */
  readonly backdrop = new ShaderMaterial({
    uniforms: { uDay: this.u.uDay, uLamp: this.u.uLamp, uTime: this.u.uTime },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }',
    fragmentShader: `
      uniform float uDay; uniform float uLamp; varying vec2 vUv;
      ${HASH}
      void main() {
        float d = length((vUv - 0.5) * vec2(1.0, 1.35));
        vec3 night = mix(vec3(0.205, 0.205, 0.36), vec3(0.1, 0.11, 0.2), smoothstep(0.0, 0.72, d));
        night += vec3(0.16, 0.085, 0.03) * uLamp * exp(-9.0 * length((vUv - vec2(0.5, 0.43)) * vec2(0.8, 2.0)));
        vec3 day = mix(vec3(0.62, 0.66, 0.83), vec3(0.36, 0.4, 0.6), smoothstep(0.0, 0.75, d));
        gl_FragColor = vec4(mix(night, day, uDay) + (hash(gl_FragCoord.xy) - 0.5) / 160.0, 1.0);
      }`,
    depthWrite: false,
    toneMapped: false,
  });

  /** Slow dust in the lamplight. */
  readonly motes = new ShaderMaterial({
    uniforms: { uTime: this.u.uTime, uLamp: this.u.uLamp },
    vertexShader: `
      uniform float uTime; varying float vA;
      void main() {
        float k = position.x * 7.0 + position.z * 3.0;
        vec3 p = position + vec3(sin(uTime * 0.21 + k), sin(uTime * 0.17 + k * 1.7), cos(uTime * 0.19 + k)) * 0.16;
        vA = 0.5 + 0.5 * sin(uTime * 0.6 + k * 5.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = 3.0 + 2.0 * fract(k);
      }`,
    fragmentShader: `
      uniform float uLamp; varying float vA;
      void main() {
        float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
        gl_FragColor = vec4(vec3(1.0, 0.8, 0.5) * a * vA * 0.45 * (0.35 + 0.65 * uLamp), 1.0);
      }`,
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });

  set(night: boolean, lamps: boolean, roomId = 'library') {
    this.day = night ? 0 : 1;
    this.lamp = lamps ? 1 : 0;
    (this.walls.uniforms.uTint.value as Color).set(WALL_TINT[roomId] ?? WALL_TINT.library);
  }

  /** Ease towards the requested time of day. Returns the current blend and whether it is still moving. */
  tick(dt: number, ambient: boolean) {
    const { uDay, uLamp, uTime } = this.u;
    uDay.value += (this.day - uDay.value) * (1 - Math.exp(-dt * 4));
    uLamp.value += (this.lamp - uLamp.value) * (1 - Math.exp(-dt * 8));
    if (ambient) uTime.value = (uTime.value + dt) % 600;
    const moving = Math.abs(this.day - uDay.value) > 0.003 || Math.abs(this.lamp - uLamp.value) > 0.003;
    return { day: uDay.value, lamp: uLamp.value, moving };
  }
}

/** Blue-hour sky with stars and drifting mist, for outdoor places. */
export const SKY = `
  uniform float uDay; uniform float uLamp; uniform float uTime; varying vec2 vUv;
  ${HASH}
  void main() {
    float y = vUv.y;
    vec3 night = mix(vec3(0.38, 0.34, 0.54), vec3(0.2, 0.22, 0.4), smoothstep(0.0, 0.45, y));
    night = mix(night, vec3(0.1, 0.12, 0.25), smoothstep(0.4, 1.0, y));
    vec2 g = vUv * vec2(34.0, 70.0);
    float star = step(0.975, hash(floor(g))) * smoothstep(0.16, 0.0, length(fract(g) - 0.5));
    night += star * smoothstep(0.35, 0.8, y) * (0.55 + 0.3 * sin(uTime + hash(floor(g) + 3.0) * 40.0));
    vec3 day = mix(vec3(0.98, 0.86, 0.79), vec3(0.72, 0.82, 0.93), smoothstep(0.0, 0.55, y));
    day = mix(day, vec3(0.5, 0.67, 0.88), smoothstep(0.5, 1.0, y));
    float mist = 0.5 + 0.5 * sin(vUv.x * 5.0 + uTime * 0.05 + 2.0 * sin(y * 9.0 - uTime * 0.04));
    vec3 c = mix(night, day, uDay) + mist * smoothstep(0.5, 0.05, y) * mix(0.045, 0.06, uDay);
    gl_FragColor = vec4(c + (hash(gl_FragCoord.xy) - 0.5) / 160.0, 1.0);
  }`;

/** Screen-aligned axes for the fixed isometric camera. */
export const SCREEN_RIGHT = new Vector3(1, 0, -1).normalize();
export const SCREEN_UP = new Vector3(-1, 2, -1).normalize();
