import * as THREE from 'three';

const TWO_PI = Math.PI * 2;
const GRAVITY = 9.81;

/**
 * Directional wave trains. Angles are in the XZ plane (0deg = +X bow, 90deg = +Z starboard).
 * Wind and swell arrive from the starboard bow, so every train propagates toward port-aft.
 * The first OCEAN_GEOMETRY_WAVES displace the mesh (and drive the boat's buoyancy);
 * the rest only exist as per-pixel normals.
 */
interface WaveTrain {
  dirDeg: number;
  length: number;
  amp: number;
  steep: number;
  phase0: number;
}

const WAVE_TRAINS: WaveTrain[] = [
  { dirDeg: 200, length: 52, amp: 0.5, steep: 0.9, phase0: 0.0 },
  { dirDeg: 214, length: 33, amp: 0.28, steep: 1.0, phase0: 1.7 },
  { dirDeg: 232, length: 18, amp: 0.2, steep: 1.2, phase0: 4.1 },
  { dirDeg: 246, length: 11, amp: 0.12, steep: 1.3, phase0: 2.6 },
  { dirDeg: 221, length: 7.1, amp: 0.075, steep: 1.3, phase0: 5.3 },
  { dirDeg: 258, length: 4.4, amp: 0.045, steep: 1.2, phase0: 0.9 },
  { dirDeg: 236, length: 2.7, amp: 0.022, steep: 1.0, phase0: 3.3 },
  { dirDeg: 205, length: 1.65, amp: 0.012, steep: 0.9, phase0: 1.2 },
  { dirDeg: 268, length: 1.05, amp: 0.007, steep: 0.8, phase0: 4.8 },
  // Short, wind-driven waves with cross-sea energy. Normals are filtered
  // with screen-space derivatives to avoid distant shimmer.
  { dirDeg: 168, length: .84, amp: .009, steep: .76, phase0: 2.4 },
  { dirDeg: 218, length: .55, amp: .0057, steep: .75, phase0: 3.7 },
  { dirDeg: 192, length: .31, amp: .0031, steep: .7, phase0: .4 },
  { dirDeg: 251, length: .19, amp: .0018, steep: .5, phase0: 1.4 },
];

export const OCEAN_GEOMETRY_WAVES = 6;
const WAVE_COUNT = WAVE_TRAINS.length;

/** Noise lattice period used by the shaders; travel is wrapped at a multiple so foam never pops. */
const TRAVEL_WRAP = 2890;
const NOISE_TIME_WRAP = 289;

/**
 * CPU mirror of the Gerstner ocean. The shader reads the same uniforms this class fills,
 * so the yacht's buoyancy samples always match the rendered surface.
 */
export class OceanWaveField {
  readonly uniformA: THREE.Vector4[];
  readonly uniformB: THREE.Vector4[];
  totalAmplitude = 1;

  private readonly dirX: number[];
  private readonly dirZ: number[];
  private readonly k: number[];
  private readonly omega: number[];
  private readonly amp: number[] = new Array(WAVE_COUNT).fill(0);
  private readonly horiz: number[] = new Array(WAVE_COUNT).fill(0);
  private readonly phase: number[] = new Array(WAVE_COUNT).fill(0);

  constructor() {
    this.dirX = WAVE_TRAINS.map((w) => Math.cos((w.dirDeg * Math.PI) / 180));
    this.dirZ = WAVE_TRAINS.map((w) => Math.sin((w.dirDeg * Math.PI) / 180));
    this.k = WAVE_TRAINS.map((w) => TWO_PI / w.length);
    this.omega = this.k.map((k) => Math.sqrt(GRAVITY * k));
    this.uniformA = WAVE_TRAINS.map(() => new THREE.Vector4());
    this.uniformB = WAVE_TRAINS.map(() => new THREE.Vector4());
    this.update(0, 0, 1);
  }

  /** time in seconds, travel = metres sailed (water streams aft past the boat), seaState scales amplitude. */
  update(time: number, travel: number, seaState: number): void {
    const s = Math.max(0, seaState);
    const steepScale = Math.min(1, 1.3 / Math.max(s, 0.01));
    let total = 0;
    for (let i = 0; i < WAVE_COUNT; i++) {
      const w = WAVE_TRAINS[i];
      const geometric = i < OCEAN_GEOMETRY_WAVES;
      const a = w.amp * (geometric ? s : 0.7 + 0.3 * s);
      const h = w.steep * steepScale * a;
      let ph = w.phase0 + this.k[i] * this.dirX[i] * travel - this.omega[i] * time;
      ph -= TWO_PI * Math.floor(ph / TWO_PI);
      this.amp[i] = a;
      this.horiz[i] = h;
      this.phase[i] = ph;
      if (geometric) total += a;
      this.uniformA[i].set(this.dirX[i], this.dirZ[i], this.k[i], a);
      this.uniformB[i].set(h, ph, w.length, 0);
    }
    this.totalAmplitude = Math.max(total, 0.05);
  }

  /** Surface height at world (x, z), inverting the horizontal Gerstner displacement by fixed-point iteration. */
  heightAt(x: number, z: number): number {
    let px = x;
    let pz = z;
    for (let iter = 0; iter < 3; iter++) {
      let dx = 0;
      let dz = 0;
      for (let i = 0; i < OCEAN_GEOMETRY_WAVES; i++) {
        const th = this.k[i] * (this.dirX[i] * px + this.dirZ[i] * pz) + this.phase[i];
        const c = Math.cos(th) * this.horiz[i];
        dx += this.dirX[i] * c;
        dz += this.dirZ[i] * c;
      }
      px = x - dx;
      pz = z - dz;
    }
    let y = 0;
    for (let i = 0; i < OCEAN_GEOMETRY_WAVES; i++) {
      const th = this.k[i] * (this.dirX[i] * px + this.dirZ[i] * pz) + this.phase[i];
      y += this.amp[i] * Math.sin(th);
    }
    return y;
  }
}

export function wrapTravel(travel: number): number {
  return travel - TRAVEL_WRAP * Math.floor(travel / TRAVEL_WRAP);
}

export function wrapNoiseTime(time: number): number {
  const t = time * 0.6;
  return t - NOISE_TIME_WRAP * Math.floor(t / NOISE_TIME_WRAP);
}

// ─────────────────────────────────────────────────────────────────────────────
// Sea moods (linked to the Dawn / Drydock / Storm lighting switcher)
// ─────────────────────────────────────────────────────────────────────────────

export type SeaMoodId = 'dawn' | 'daylight' | 'sunset' | 'drydock' | 'storm';

export interface SeaMood {
  seaState: number;
  heelDeg: number;
  speed: number; // m/s through the water
  gust: number;
  flutter: number;
  whitecap: number;
  fogDensity: number;
  cloud: number;
  hullWave: number;
  skyZenith: THREE.Color;
  skyHorizon: THREE.Color;
  deep: THREE.Color;
  scatter: THREE.Color;
  foam: THREE.Color;
  sun: THREE.Color;
  cloudColor: THREE.Color;
}

const moodPreset = (
  values: Omit<SeaMood, 'skyZenith' | 'skyHorizon' | 'deep' | 'scatter' | 'foam' | 'sun' | 'cloudColor'>,
  colors: Record<'skyZenith' | 'skyHorizon' | 'deep' | 'scatter' | 'foam' | 'sun' | 'cloudColor', string>
): SeaMood => ({
  ...values,
  skyZenith: new THREE.Color(colors.skyZenith),
  skyHorizon: new THREE.Color(colors.skyHorizon),
  deep: new THREE.Color(colors.deep),
  scatter: new THREE.Color(colors.scatter),
  foam: new THREE.Color(colors.foam),
  sun: new THREE.Color(colors.sun),
  cloudColor: new THREE.Color(colors.cloudColor),
});

export const SEA_MOODS: Record<SeaMoodId, SeaMood> = {
  dawn: moodPreset(
    { seaState: 1.0, heelDeg: 6, speed: 3.1, gust: 0.22, flutter: 1.0, whitecap: 0.69, fogDensity: 0.0021, cloud: 0.35, hullWave: 0.16 },
    {
      skyZenith: '#355683',
      skyHorizon: '#f2b686',
      deep: '#021522',
      scatter: '#116071',
      foam: '#e8edf1',
      sun: '#ffcf8f',
      cloudColor: '#e5c4ad',
    }
  ),
  daylight: moodPreset(
    { seaState: .82, heelDeg: 7, speed: 3.32, gust: .24, flutter: .88, whitecap: .67, fogDensity: .00125, cloud: .48, hullWave: .19 },
    {
      skyZenith: '#185799', skyHorizon: '#c4e3ed', deep: '#002541',
      scatter: '#087986', foam: '#f5ffff', sun: '#fffae7', cloudColor: '#f3f5ef'
    }
  ),
  sunset: moodPreset(
    { seaState: .92, heelDeg: 7.5, speed: 3.3, gust: .24, flutter: .9, whitecap: .68, fogDensity: .0029, cloud: .57, hullWave: .19 },
    {
      skyZenith: '#2d4873', skyHorizon: '#fb9162', deep: '#051c34',
      scatter: '#12475a', foam: '#fff2de', sun: '#ffba6b', cloudColor: '#886376'
    }
  ),
  drydock: moodPreset(
    { seaState: 0.6, heelDeg: 4.5, speed: 2.5, gust: 0.15, flutter: 0.7, whitecap: 0.52, fogDensity: 0.0016, cloud: 0.25, hullWave: 0.12 },
    {
      skyZenith: '#3f6f9e',
      skyHorizon: '#b7c8d8',
      deep: '#04263a',
      scatter: '#126778',
      foam: '#f4f7f9',
      sun: '#fff3dc',
      cloudColor: '#dfe6ee',
    }
  ),
  storm: moodPreset(
    { seaState: 1.95, heelDeg: 9.5, speed: 3.8, gust: 0.4, flutter: 1.8, whitecap: 0.86, fogDensity: 0.0042, cloud: 0.85, hullWave: 0.2 },
    {
      skyZenith: '#121a24',
      skyHorizon: '#4c5966',
      deep: '#03111a',
      scatter: '#10393f',
      foam: '#d7dee3',
      sun: '#b9c6d2',
      cloudColor: '#2a323c',
    }
  ),
};

export function cloneSeaMood(m: SeaMood): SeaMood {
  return {
    ...m,
    skyZenith: m.skyZenith.clone(),
    skyHorizon: m.skyHorizon.clone(),
    deep: m.deep.clone(),
    scatter: m.scatter.clone(),
    foam: m.foam.clone(),
    sun: m.sun.clone(),
    cloudColor: m.cloudColor.clone(),
  };
}

const MOOD_SCALARS = ['seaState', 'heelDeg', 'speed', 'gust', 'flutter', 'whitecap', 'fogDensity', 'cloud', 'hullWave'] as const;
const MOOD_COLORS = ['skyZenith', 'skyHorizon', 'deep', 'scatter', 'foam', 'sun', 'cloudColor'] as const;

/** Eases `current` toward `target` in place (t = blend factor 0..1). */
export function lerpSeaMood(current: SeaMood, target: SeaMood, t: number): void {
  for (const key of MOOD_SCALARS) current[key] += (target[key] - current[key]) * t;
  for (const key of MOOD_COLORS) current[key].lerp(target[key], t);
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared GLSL
// ─────────────────────────────────────────────────────────────────────────────

const SKY_GLSL = /* glsl */ `
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uSkyZenith;
uniform vec3 uSkyHorizon;

// Haze near the horizon, Rayleigh angular response and a forward Mie lobe.
vec3 skyGradient(vec3 d) {
  float mu=clamp(dot(d,uSunDir),-1.0,1.0);
  float optical=exp(-max(d.y,0.0)*5.5);
  float rayleigh=0.75*(1.0+mu*mu);
  float g=.84;
  float mie=(1.0-g*g)/pow(max(1.0+g*g-2.0*g*mu,.001),1.5);
  vec3 air=mix(uSkyZenith*(.80+.20*rayleigh),uSkyHorizon,optical);
  return air+uSunColor*(.017*mie+.11*max(mu,0.0)*optical);
}
`;

const NOISE_GLSL = /* glsl */ `
float hash12(vec2 p) {
  p = mod(p, 289.0);
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm3(vec2 p) {
  float v = 0.5 * vnoise(p);
  v += 0.25 * vnoise(p * 2.0 + 17.0);
  v += 0.125 * vnoise(p * 4.0 + 41.0);
  return v / 0.875;
}
`;

const HULL_GLSL = /* glsl */ `
uniform float uWL[24];
uniform vec2 uWLRange;
uniform float uBoatYaw;

vec2 boatLocal(vec2 p) {
  float c = cos(uBoatYaw);
  float s = sin(uBoatYaw);
  return vec2(p.x * c - p.y * s, p.x * s + p.y * c);
}

float hullHalf(float lx) {
  float t = (lx - uWLRange.x) / max(uWLRange.y - uWLRange.x, 0.001);
  if (t <= 0.0 || t >= 1.0) return 0.0;
  float f = t * 23.0;
  int i = int(floor(f));
  int j = min(i + 1, 23);
  return mix(uWL[i], uWL[j], f - float(i));
}
`;

const OCEAN_VERTEX = /* glsl */ `
#define NWAVES ${WAVE_COUNT}
#define VWAVES ${OCEAN_GEOMETRY_WAVES}
uniform vec4 uWaveA[NWAVES];
uniform vec4 uWaveB[NWAVES];
uniform float uHullWave;
uniform float uKelvinLength;
varying vec3 vWorld;
varying vec2 vGrid;
varying float vHeight;

${HULL_GLSL}

void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec2 g = wp.xz;
  float r = length(g);
  vec3 disp = vec3(0.0);
  for (int i = 0; i < VWAVES; i++) {
    vec4 a = uWaveA[i];
    vec4 b = uWaveB[i];
    float att = 1.0 - smoothstep(4.0 * b.z, 7.0 * b.z, r);
    float th = a.z * dot(a.xy, g) + b.y;
    float c = cos(th) * att;
    disp.x += b.x * a.x * c;
    disp.z += b.x * a.y * c;
    disp.y += a.w * sin(th) * att;
  }

  // Hull-generated transverse wave train: bow crest climbing the stem, trough amidships.
  vec2 lp = boatLocal(g);
  float sideDist = max(abs(lp.y) - hullHalf(lp.x), 0.0);
  float dBow = uWLRange.y - lp.x;
  float lateral = exp(-sideDist * 0.7);
  float along = smoothstep(-1.2, 0.2, dBow) * exp(-max(dBow, 0.0) / 13.0);
  disp.y += uHullWave * lateral * along * cos(6.2831853 * max(dBow, 0.0) / uKelvinLength);

  vec3 p = wp.xyz + disp;
  vWorld = p;
  vGrid = g;
  vHeight = disp.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;

const OCEAN_FRAGMENT = /* glsl */ `
#define NWAVES ${WAVE_COUNT}
uniform vec4 uWaveA[NWAVES];
uniform vec4 uWaveB[NWAVES];
uniform float uOpacity;
uniform float uNoiseTime;
uniform float uTravel;
uniform float uWhitecap;
uniform float uWakeStrength;
uniform float uFogDensity;
uniform float uHeightNorm;
uniform vec3 uDeepColor;
uniform vec3 uScatterColor;
uniform vec3 uFoamColor;
varying vec3 vWorld;
varying vec2 vGrid;
varying float vHeight;

${SKY_GLSL}
${NOISE_GLSL}
${HULL_GLSL}

void main() {
  vec2 g = vGrid;
  vec3 n = vec3(0.0, 1.0, 0.0);
  float jxx = 1.0;
  float jzz = 1.0;
  float jxz = 0.0;
  for (int i = 0; i < NWAVES; i++) {
    vec4 a = uWaveA[i];
    vec4 b = uWaveB[i];
    float th = a.z * dot(a.xy, g) + b.y;
    float fade = 1.0 - smoothstep(0.8, 2.6, fwidth(th));
    float s = sin(th);
    float c = cos(th);
    float wa = a.z * a.w * c * fade;
    n.x -= a.x * wa;
    n.z -= a.y * wa;
    float kh = a.z * b.x * s * fade;
    n.y -= kh;
    jxx -= kh * a.x * a.x;
    jzz -= kh * a.y * a.y;
    jxz -= kh * a.x * a.y;
  }

  vec3 toCam = cameraPosition - vWorld;
  float dist = length(toCam);
  vec3 V = toCam / max(dist, 0.0001);

  // Capillary ripples streaming past the hull
  vec2 wq = g + vec2(uTravel, 0.0);
  float rippleFade = 1.0 - smoothstep(8.0, 60.0, dist);
  if (rippleFade > 0.0) {
    float e = 0.12;
    vec2 q = wq * 1.9 + vec2(uNoiseTime, uNoiseTime * 0.6);
    float h0 = vnoise(q);
    float hx = vnoise(q + vec2(e, 0.0));
    float hz = vnoise(q + vec2(0.0, e));
    vec2 q2 = wq * 4.3 - vec2(uNoiseTime * 1.3, 0.0) + 17.0;
    float g0 = vnoise(q2);
    float gx = vnoise(q2 + vec2(e, 0.0));
    float gz = vnoise(q2 + vec2(0.0, e));
    float amp = 0.155 * rippleFade;
    n.x -= ((hx - h0) + 0.5 * (gx - g0)) / e * amp;
    n.z -= ((hz - h0) + 0.5 * (gz - g0)) / e * amp;
  }

  // A streak of choppy short waves in the wake, carried aft.
  vec2 stern = boatLocal(vWorld.xz);
  float aft = max(0.0, uWLRange.x - stern.x);
  float wash = smoothstep(0.0,1.2,aft)*(1.0-smoothstep(.15,.55+.13*aft,abs(stern.y)))*exp(-aft*.048);
  n.xz += wash * uWakeStrength * vec2(.15*sin(10.0*wq.x+5.0*wq.y), .13*cos(8.0*wq.x-15.0*wq.y));
  vec3 N = normalize(n);
  float NdV = clamp(dot(N, V), 0.0, 1.0);
  float fr = 1.0 - NdV;
  float fr2 = fr * fr;
  float F = 0.02 + 0.98 * fr2 * fr2 * fr;

  vec3 R = reflect(-V, N);
  R.y = abs(R.y);
  vec3 sky = skyGradient(normalize(R));
  // Broken reflection of the low cloud deck.
  vec2 cloudUv=R.xz/(R.y+.095)*2.1 + vec2(uNoiseTime*.019,uNoiseTime*.008);
  float reflection=smoothstep(.43,.78,vnoise(cloudUv))*.36;
  sky=mix(sky,mix(uSkyHorizon,uSunColor,.25),reflection);

  // Water body: deep tone + scattering through thin, sunlit crests
  float crest = clamp(vHeight * uHeightNorm + 0.5, 0.0, 1.0);
  float backLit = max(dot(-V, uSunDir), 0.0);
  float bl2 = backLit * backLit;
  float facing = clamp(dot(N, normalize(vec3(V.x, 0.0, V.z) + vec3(0.0, 0.35, 0.0))), 0.0, 1.0);
  vec3 body = uDeepColor + uScatterColor * (0.25 + 0.55 * crest * crest + 0.35 * facing * crest + bl2 * bl2 * crest * 0.9);
  float trough=smoothstep(.15,.75,crest);
  body*=.65+.35*trough;
  body += uSkyZenith * 0.05;
  body += uScatterColor*pow(max(0.0, dot(V, -uSunDir)),4.0)*trough*.65;
  // Indirect occlusion under the overhanging hull.
  vec2 shadow=boatLocal(vWorld.xz + uSunDir.xz*.52);
  float under=1.0-smoothstep(0.0,.95,abs(shadow.y)-hullHalf(shadow.x));
  body*=1.0-.65*under*smoothstep(uWLRange.x-1.0,uWLRange.x,shadow.x)*(1.0-smoothstep(uWLRange.y,uWLRange.y+1.0,shadow.x));
  vec3 col = mix(body, sky, F*.85);

  // Sun glitter + broad sheen
  vec3 H = normalize(uSunDir + V);
  float nh = max(dot(N, H), 0.0001);
  vec3 sunSpec = uSunColor * (pow(nh, 1350.0) * 8.5 + pow(nh, 165.0) * 0.38 + pow(nh, 32.0) * 0.035);

  // Foam: whitecaps (Jacobian folding) + hull contact, Kelvin arms and turbulent wake
  float J = jxx * jzz - jxz * jxz;
  float capEnv = 1.0 - smoothstep(uWhitecap - 0.24, uWhitecap, J);
  capEnv *= smoothstep(.34,.8,crest);

  vec2 lp = boatLocal(vWorld.xz);
  float hb = hullHalf(lp.x);
  float bowX = uWLRange.y;
  float sternX = uWLRange.x;
  float sideDist = abs(lp.y) - hb;
  // Never draw water inside the hull's waterplane (keeps the cockpit and bilge dry)
  // (generous margin: the boat heels, pitches and heaves against this upright outline)
  if (sideDist < -0.35 && lp.x > sternX + 0.8 && lp.x < bowX - 0.8) discard;
  float alongHull = smoothstep(sternX - 0.65,sternX,lp.x) * (1.0-smoothstep(bowX-.3,bowX+.49,lp.x));
  float bowness = smoothstep(sternX, bowX, lp.x);
  float contact = alongHull * (1.0 - smoothstep(-0.2, 0.4 + 0.69 * bowness, sideDist)) * (0.35 + 0.65 * bowness);
  float stemDist = length(vec2(lp.x - bowX, lp.y));
  float stemFoam = exp(-stemDist * stemDist * 1.4);

  float dBow = max(bowX - lp.x, 0.0);
  float armZ = dBow * 0.354 + .14 * sin(dBow * 2.2 + uNoiseTime * .9);
  float armW = 0.35 + dBow * 0.05;
  float armD = (abs(lp.y) - armZ) / armW;
  float arm = exp(-armD * armD) * exp(-dBow / 24.0) * smoothstep(2.0, 6.0, dBow) * (0.6 + 0.4 * sin(dBow * 1.3 + abs(lp.y) * 2.0));

  float dStern = sternX - lp.x;
  float wakeW = 0.55 + max(dStern, 0.0) * 0.075;
  float wake = wash*.32 + smoothstep(-0.8, 0.4, dStern) * (1.0 - smoothstep(wakeW * 0.3, wakeW, abs(lp.y))) * exp(-max(dStern, 0.0) / 17.0);

  float env = (contact + stemFoam * 0.8 + wake * 1.1 + arm * 0.6) * uWakeStrength + capEnv * 0.9;
  env = clamp(env, 0.0, 1.4);
  // Thin torn foam on windward faces, attenuated in the distance.
  env += .58 * smoothstep(.54,.91,crest) * (1.-smoothstep(.69,.94,J))
       * (.3+.7*fbm3(wq*.91+uNoiseTime*.18)) * (1.-smoothstep(42.,168.,dist));
  float foam = 0.0;
  if (env > 0.003) {
    // Foam is a noise pattern revealed by the envelope: patchy lace, never a solid sheet
    vec2 fq = wq * 1.6 + vec2(uNoiseTime * 0.7);
    float blobs = fbm3(fq);
    float streaks = fbm3(vec2(wq.x * 0.9, wq.y * 3.2) + vec2(uNoiseTime * 0.4, 7.0));
    float lace = vnoise(wq * 7.0 + vec2(uNoiseTime * 1.5));
    float cell=abs(fbm3(wq*3.2+uNoiseTime*.74)-.52);
    float pattern = 0.37 * blobs + 0.28 * streaks + 0.19 * lace + .16 * smoothstep(.08,.27,cell);
    float e1 = clamp(env, 0.0, 1.2);
    float t0 = 0.75 - 0.39 * e1;
    foam = smoothstep(t0, t0 + 0.12, pattern) * clamp(e1 * 1.5, 0.0, 1.0);
    foam = max(foam, 0.35 * smoothstep(0.75, 1.15, e1) * smoothstep(0.3, 0.7, pattern));
    foam = clamp(foam*(.84+.24*lace), 0.0, 0.91);
  }

  col += sunSpec * (1.0 - foam);
  float lambert = max(dot(N, uSunDir), 0.0);
  // Aerated, milky water under the foam (wake and bow wave read as one continuous trail)
  float sheen = clamp((wake * 1.0 + contact * 0.5 + arm * 0.4) * uWakeStrength, 0.0, 1.0);
  col = mix(col, mix(uScatterColor * 1.6, uFoamColor * 0.7, 0.35), sheen * 0.32);
  col = mix(col, uFoamColor * (0.72 + 0.28 * lambert), foam);

  // Atmospheric haze toward the horizon
  float fogF = 1.0 - exp(-dist * uFogDensity);
  col = mix(col, uSkyHorizon * 0.92, fogF);

  float alpha = uOpacity * mix(0.965, 1.0, max(max(F, fogF), foam));
  gl_FragColor = vec4(col, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const SKY_VERTEX = /* glsl */ `
varying vec3 vDir;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vDir = wp.xyz - cameraPosition;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const SKY_FRAGMENT = /* glsl */ `
uniform float uOpacity;
uniform float uCloud;
uniform float uTime;
uniform vec3 uCloudColor;
varying vec3 vDir;

${SKY_GLSL}
${NOISE_GLSL}

// Drifting cumulus and high cirrus layers. A second sample towards the
// light source gives a silver edge where the cloud thins.
float weather(vec2 p){
  mat2 rot=mat2(.8,-.6,.6,.8);
  float f=.43*vnoise(p); p=rot*p*2.08+13.;
  f+=.26*vnoise(p); p=rot*p*2.07+8.;
  f+=.145*vnoise(p); p=rot*p*2.0+31.;
  f+=.075*vnoise(p); p=rot*p*2.15+1.;
  f+=.055*vnoise(p);p=rot*p*2.15+11.;return f+.035*vnoise(p);
}
void main() {
  vec3 d=normalize(vDir);
  vec3 col=skyGradient(d);
  float mu=clamp(dot(d,uSunDir),0.,1.);
  float halo=pow(mu,55.);
  float sunDisc= smoothstep(.99979,.99990,mu);
  if(d.y>0.0) {
    vec2 p=d.xz/(d.y+.095)*2.1+uTime*vec2(.0114,.0048);
    float cirrus=fbm3(p*vec2(.47,2.4)+uTime*.003);
    col=mix(col,uCloudColor,.21*smoothstep(.4,.8,cirrus));
    float low=weather(p+vec2(cirrus,fbm3(p*.7))*.84);
    float cover=smoothstep(.64-uCloud*.41,.84-uCloud*.36,low)*smoothstep(0.,.11,d.y);
    float edge=max(0.0,low-fbm3(p+uSunDir.xz*.13));
    vec3 shaded=mix(uSkyZenith*.5+uSkyHorizon*.12,uCloudColor,clamp(1.2-low*.93+edge*1.35,0.,1.));
    shaded+=uSunColor*(.09+halo)*(.19+edge*2.5);
    float transmission=1.-.94*cover;
    col=mix(col,shaded,cover);
    col+=uSunColor*(sunDisc*11.+pow(mu,970.)*.84+halo*.31)*transmission;
  } else {
    col=mix(uSkyHorizon*.92,uSkyHorizon*.66,clamp(-d.y*4.,0.,1.));
  }
  gl_FragColor = vec4(col, uOpacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// ─────────────────────────────────────────────────────────────────────────────
// Ocean surface + sky dome
// ─────────────────────────────────────────────────────────────────────────────

export interface WaterlineProfile {
  xMin: number;
  xMax: number;
  halfBreadths: number[]; // 24 samples evenly spaced from xMin to xMax
}

/** Polar grid: ~16 cm spacing around the yacht, growing geometrically out to the horizon. */
function buildOceanGeometry(maxRadius = 1500, segments = 256): THREE.BufferGeometry {
  const radii: number[] = [];
  let r = 0.16;
  while (r < maxRadius) {
    radii.push(r);
    r += Math.max(0.16, r * 0.034);
  }
  radii.push(maxRadius);

  const positions: number[] = [0, 0, 0];
  for (const radius of radii) {
    for (let s = 0; s < segments; s++) {
      const a = (s / segments) * TWO_PI;
      positions.push(Math.cos(a) * radius, 0, Math.sin(a) * radius);
    }
  }

  const indices: number[] = [];
  for (let s = 0; s < segments; s++) {
    const s1 = (s + 1) % segments;
    indices.push(0, 1 + s1, 1 + s);
  }
  for (let ring = 0; ring < radii.length - 1; ring++) {
    const inner = 1 + ring * segments;
    const outer = inner + segments;
    for (let s = 0; s < segments; s++) {
      const s1 = (s + 1) % segments;
      const a = inner + s;
      const b = inner + s1;
      const c = outer + s;
      const d = outer + s1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setIndex(indices);
  return geom;
}

export interface OceanFrame {
  time: number;
  travel: number;
  opacity: number;
  boatYaw: number;
  wakeStrength: number;
  mood: SeaMood;
  sunDir: THREE.Vector3;
}

export interface OceanSurface {
  mesh: THREE.Mesh;
  update(field: OceanWaveField, frame: OceanFrame): void;
  dispose(): void;
}

export function createOceanSurface(field: OceanWaveField, waterline: WaterlineProfile): OceanSurface {
  const geometry = buildOceanGeometry();
  const wl = new Float32Array(24);
  waterline.halfBreadths.forEach((v, i) => {
    if (i < 24) wl[i] = v;
  });

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: {
      uWaveA: { value: field.uniformA },
      uWaveB: { value: field.uniformB },
      uWL: { value: wl },
      uWLRange: { value: new THREE.Vector2(waterline.xMin, waterline.xMax) },
      uBoatYaw: { value: 0 },
      uHullWave: { value: 0.15 },
      uKelvinLength: { value: 6.2 },
      uOpacity: { value: 0 },
      uNoiseTime: { value: 0 },
      uTravel: { value: 0 },
      uWhitecap: { value: 0.6 },
      uWakeStrength: { value: 1 },
      uFogDensity: { value: 0.002 },
      uHeightNorm: { value: 0.5 },
      uDeepColor: { value: new THREE.Color() },
      uScatterColor: { value: new THREE.Color() },
      uFoamColor: { value: new THREE.Color() },
      uSunDir: { value: new THREE.Vector3(0.5, 0.6, 0.4).normalize() },
      uSunColor: { value: new THREE.Color() },
      uSkyZenith: { value: new THREE.Color() },
      uSkyHorizon: { value: new THREE.Color() },
    },
    vertexShader: OCEAN_VERTEX,
    fragmentShader: OCEAN_FRAGMENT,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;

  return {
    mesh,
    update(f, frame) {
      const u = material.uniforms;
      const m = frame.mood;
      u.uOpacity.value = frame.opacity;
      u.uNoiseTime.value = wrapNoiseTime(frame.time);
      u.uTravel.value = wrapTravel(frame.travel);
      u.uBoatYaw.value = frame.boatYaw;
      u.uWakeStrength.value = frame.wakeStrength;
      u.uWhitecap.value = m.whitecap;
      u.uFogDensity.value = m.fogDensity;
      u.uHullWave.value = m.hullWave * Math.min(1.3, frame.wakeStrength);
      const speed = Math.max(1.2, m.speed);
      u.uKelvinLength.value = (TWO_PI * speed * speed) / GRAVITY;
      u.uHeightNorm.value = 0.5 / f.totalAmplitude;
      (u.uDeepColor.value as THREE.Color).copy(m.deep);
      (u.uScatterColor.value as THREE.Color).copy(m.scatter);
      (u.uFoamColor.value as THREE.Color).copy(m.foam);
      (u.uSunColor.value as THREE.Color).copy(m.sun);
      (u.uSkyZenith.value as THREE.Color).copy(m.skyZenith);
      (u.uSkyHorizon.value as THREE.Color).copy(m.skyHorizon);
      (u.uSunDir.value as THREE.Vector3).copy(frame.sunDir);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

export interface SkyDome {
  mesh: THREE.Mesh;
  update(frame: { time: number; opacity: number; mood: SeaMood; sunDir: THREE.Vector3; cameraPosition: THREE.Vector3 }): void;
  dispose(): void;
}

export function createSkyDome(radius = 1800): SkyDome {
  const geometry = new THREE.SphereGeometry(radius, 48, 24);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uOpacity: { value: 0 },
      uCloud: { value: 0.3 },
      uTime: { value: 0 },
      uCloudColor: { value: new THREE.Color() },
      uSunDir: { value: new THREE.Vector3(0.5, 0.6, 0.4).normalize() },
      uSunColor: { value: new THREE.Color() },
      uSkyZenith: { value: new THREE.Color() },
      uSkyHorizon: { value: new THREE.Color() },
    },
    vertexShader: SKY_VERTEX,
    fragmentShader: SKY_FRAGMENT,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;

  return {
    mesh,
    update({ time, opacity, mood, sunDir, cameraPosition }) {
      const u = material.uniforms;
      u.uOpacity.value = opacity;
      u.uCloud.value = mood.cloud;
      u.uTime.value = time % 10000;
      (u.uCloudColor.value as THREE.Color).copy(mood.cloudColor);
      (u.uSunColor.value as THREE.Color).copy(mood.sun);
      (u.uSkyZenith.value as THREE.Color).copy(mood.skyZenith);
      (u.uSkyHorizon.value as THREE.Color).copy(mood.skyHorizon);
      (u.uSunDir.value as THREE.Vector3).copy(sunDir);
      mesh.position.copy(cameraPosition);
      mesh.visible = opacity > 0.005;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
