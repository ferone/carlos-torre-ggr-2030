import * as THREE from 'three';
import type { YachtModelId } from './types';
import type { WaterlineProfile } from './ocean';

export const HULL_STATIONS = 112;
export const HULL_PROFILE_PTS = 34; // keel bottom (0) .. sheerline (1)

/** Aft end of the full keel (the rudder hangs just aft of it, behind the prop aperture). */
export function keelAftX(model: YachtModelId): number {
  return model === 'cape-george-36' ? -3.55 : -3.72;
}
/** Rudder stock station: aft of the keel aperture (and aft of the mizzen mast on the Endurance 35 ketch). */
export function rudderStockX(model: YachtModelId): number {
  return model === 'cape-george-36' ? -3.96 : -4.16;
}

export interface DrivetrainLayout {
  /** Exact 3D center of the horizontal 3-blade bronze propeller hub in the keel-rudder aperture. */
  propPos: THREE.Vector3;
  /** Point where the horizontal stainless propeller shaft exits the keel deadwood stern tube. */
  sternExit: THREE.Vector3;
  /** Horizontal bronze stuffing box (packing gland) inside the aft keel sump. */
  stuffingBox: THREE.Vector3;
  /** Lower CV joint & thrust bearing transitioning the steep middle cardan shaft onto the horizontal propeller shaft. */
  lowerJoint: THREE.Vector3;
  /** Upper CV coupling at the horizontal marine gearbox output flange (inside aft mechanical bay). */
  gearOut: THREE.Vector3;
  /** Center of the 3-cylinder marine diesel engine block, aft of the companionway bulkhead next to the fuel tank. */
  engineCenter: THREE.Vector3;
  /** Horizontal engine bed inclination (0 rad). */
  engineTilt: number;
  /** Steep inclination angle (rad) of the middle cardan transmission shaft (`gearOut` -> `lowerJoint`). */
  midAngle: number;
  /** Unit vector along the middle cardan shaft pointing from `lowerJoint` toward `gearOut`. */
  midDir: THREE.Vector3;
  /** Final propeller shaft inclination angle (0 rad — strictly horizontal to the helix!). */
  shaftAngle: number;
  /** Unit vector along the horizontal propeller tail shaft (+X). */
  axisDir: THREE.Vector3;
}

/**
 * Single source of truth for the 3-section double-CV marine transmission:
 * 1) Horizontal marine diesel engine + gearbox (`engineTilt = 0`) -> Upper CV Joint (`gearOut`)
 * 2) Steeply inclined middle cardan transmission shaft (`gearOut` -> `lowerJoint`)
 * 3) Lower CV Joint + thrust bearing (`lowerJoint`) -> horizontal stuffing box -> horizontal stern tube -> HORIZONTAL helix (`propPos`).
 * Shared by `interiorParts.ts` and `rigParts.ts`.
 */
export function drivetrainLayout(model: YachtModelId): DrivetrainLayout {
  const L = hullDims(model).length;
  const cp = cockpitBounds(model);
  const cabinAftX = (cp.u1 - 0.5) * L + 0.18;
  const kAftX = keelAftX(model);
  const stockX = rudderStockX(model);
  const yBot = keelBottomAt(model, kAftX + 0.38) + 0.1;
  const topAt0 = keelBottomAt(model, stockX) + 0.05;
  const propX = (kAftX + stockX) * 0.5 + 0.02;
  const propY = THREE.MathUtils.lerp(topAt0, yBot, 0.28);
  const propPos = new THREE.Vector3(propX, propY, 0);

  // 1) Horizontal marine diesel engine strictly inside the under-cockpit mechanical bay
  const engineCenter = new THREE.Vector3(cabinAftX - 0.56, -0.31, 0);
  const engineTilt = 0; // horizontal engine & gearbox output
  const gearOut = new THREE.Vector3(engineCenter.x - 0.42, engineCenter.y, 0);

  // 2) Lower CV joint inside the deep keel sump at exact horizontal propeller height (`propY`),
  // so the middle cardan shaft carries the steep vertical drop while the tail shaft & helix stay 100% horizontal!
  const lowerJointX = Math.min(gearOut.x - 0.36, kAftX + 0.52);
  const lowerJoint = new THREE.Vector3(lowerJointX, propY, 0);

  const midVec = gearOut.clone().sub(lowerJoint);
  const midDir = midVec.clone().normalize();
  const midAngle = Math.atan2(midDir.y, midDir.x);

  // 3) Strictly horizontal propeller tail shaft (shaftAngle = 0, axisDir = +X)
  const sternExit = new THREE.Vector3(kAftX + 0.14, propY, 0);
  const stuffingBox = new THREE.Vector3((lowerJointX + sternExit.x) * 0.5, propY, 0);
  const axisDir = new THREE.Vector3(1, 0, 0);
  const shaftAngle = 0;

  return {
    propPos,
    sternExit,
    stuffingBox,
    lowerJoint,
    gearOut,
    engineCenter,
    engineTilt,
    midAngle,
    midDir,
    shaftAngle,
    axisDir,
  };
}
/** Float waterline in yacht-local coordinates. The yacht group is raised so this sits on the sea. */
export const DWL_Y = -0.17;
/** Painted boot-top line, a few centimetres above the float line. */
export const PAINT_WL_Y = -0.1;
/** Texture v of the painted waterline in the hull livery. */
export const WATERLINE_V = 0.43;

const GARBOARD_Y = -0.28;
const LOWER_FRACTION = 0.34;
const DECK_CAMBER = 0.13;

export function cockpitBounds(model: YachtModelId) {
  // Endurance 35 ketch shifts its cockpit slightly forward so the mizzen steps cleanly aft of the cockpit
  // and forward of the rudder post (true ketch geometry).
  return model === 'cape-george-36'
    ? { u0: 0.16, u1: 0.315, halfWidth: 0.66, soleDepth: 0.46 }
    : { u0: 0.19, u1: 0.335, halfWidth: 0.64, soleDepth: 0.46 };
}

interface HullDims {
  length: number;
  maxBeam: number;
  sternTaper: number;
  keelDepth: number;
}

export function hullDims(model: YachtModelId): HullDims {
  return model === 'cape-george-36'
    ? { length: 10.97, maxBeam: 3.45, sternTaper: 0.62, keelDepth: 1.3 }
    : { length: 10.67, maxBeam: 3.35, sternTaper: 0.54, keelDepth: 1.15 };
}

export interface HullSection {
  u: number;
  x: number;
  sheerY: number;
  halfBeam: number;
  beamFactor: number;
  keelY: number;
  /** (y, |z|) of the outer skin at tHalf (0 = keel bottom, 1 = sheer). */
  point(tHalf: number): [number, number];
  /** Same point offset `inset` metres inward, normal to the section curve. */
  insetPoint(tHalf: number, inset: number): [number, number];
}

const smooth = THREE.MathUtils.smoothstep;

/** Parametric naval-architecture hull: canoe body + full keel with cutaway forefoot. */
export function hullSectionAt(model: YachtModelId, uRaw: number): HullSection {
  const d = hullDims(model);
  const u = THREE.MathUtils.clamp(uRaw, 0, 1);
  const x = (u - 0.5) * d.length;
  const sheerY = 0.74 + 0.54 * Math.pow(u, 2.25) + 0.17 * Math.pow(1 - u, 2.55) - 0.18 * Math.sin(u * Math.PI);
  const beamFactor = Math.sin(Math.pow(u, d.sternTaper) * Math.PI) * (0.94 + 0.1 * Math.sin(u * Math.PI));
  const halfBeam = Math.max(0.028, d.maxBeam * 0.5 * beamFactor);

  // Canoe body rocker: canoe stern sweeps up aft, forefoot sweeps up to the stem
  let canoeY = -0.5;
  if (u < 0.12) canoeY += 0.66 * Math.pow(1 - u / 0.12, 1.6);
  if (u > 0.82) canoeY += 0.58 * Math.pow((u - 0.82) / 0.18, 1.8);

  const uKeelAft = keelAftX(model) / d.length + 0.5;
  const keelEnv = smooth(u, uKeelAft, uKeelAft + 0.03) * (1 - smooth(u, 0.6, 0.88));
  const drag = 1 + 0.06 * (1 - smooth(u, uKeelAft, 0.62));
  const keelY = canoeY - d.keelDepth * keelEnv * drag;

  const yG = Math.max(GARBOARD_Y, keelY);
  const lowerDepth = yG - keelY;
  const zRoot = Math.min(
    0.33 * (0.35 + 0.65 * beamFactor) * (0.25 + 0.75 * smooth(lowerDepth, 0, 0.22)),
    halfBeam * 0.95
  );
  const keelHalf = Math.min(0.05 + 0.05 * keelEnv, zRoot * 0.9);
  const lowerExp = 1.35 + 1.8 * keelEnv;

  const point = (tHalfRaw: number): [number, number] => {
    const tHalf = THREE.MathUtils.clamp(tHalfRaw, 0, 1);
    if (tHalf < LOWER_FRACTION) {
      const kt = tHalf / LOWER_FRACTION;
      return [THREE.MathUtils.lerp(keelY, yG, kt), keelHalf + (zRoot - keelHalf) * Math.pow(kt, lowerExp)];
    }
    const ht = (tHalf - LOWER_FRACTION) / (1 - LOWER_FRACTION);
    const y = THREE.MathUtils.lerp(yG, sheerY, Math.pow(ht, 0.92));
    const zTop = halfBeam * (1 + 0.14 * u * u * ht);
    const z = zRoot + (zTop - zRoot) * Math.pow(Math.sin(ht * Math.PI * 0.5), 0.78);
    return [y, z];
  };

  const insetPoint = (tHalf: number, inset: number): [number, number] => {
    const e = 0.006;
    const [y0, z0] = point(tHalf - e);
    const [y1, z1] = point(tHalf + e);
    const [y, z] = point(tHalf);
    let ty = y1 - y0;
    let tz = z1 - z0;
    const len = Math.hypot(ty, tz) || 1;
    ty /= len;
    tz /= len;
    // Outward normal is (-tz, ty); move against it
    return [y + inset * tz, Math.max(0.004, z - inset * ty)];
  };

  return { u, x, sheerY, halfBeam, beamFactor, keelY, point, insetPoint };
}

export function uAtX(model: YachtModelId, x: number): number {
  return THREE.MathUtils.clamp(x / hullDims(model).length + 0.5, 0, 1);
}

/** Half-width of the deck edge (sheer) at station x. */
export function sheerHalfWidthAt(model: YachtModelId, x: number): number {
  return hullSectionAt(model, uAtX(model, x)).point(1)[1];
}

/** Cambered deck surface height at (x, z). */
export function deckHeightAt(model: YachtModelId, x: number, z: number): number {
  const sec = hullSectionAt(model, uAtX(model, x));
  const edge = Math.max(0.03, sec.point(1)[1]);
  const v = THREE.MathUtils.clamp(z / edge, -1, 1);
  return sec.sheerY + (1 - v * v) * DECK_CAMBER * sec.beamFactor;
}

/** Height of the hull bottom (keel / canoe body) at station x. */
export function keelBottomAt(model: YachtModelId, x: number): number {
  return hullSectionAt(model, uAtX(model, x)).keelY;
}

/** Livery v-coordinate for a hull point: the painted waterline is a level line at PAINT_WL_Y. */
function liveryV(y: number, keelY: number, sheerY: number): number {
  if (y >= PAINT_WL_Y) {
    return WATERLINE_V + (1 - WATERLINE_V) * THREE.MathUtils.clamp((y - PAINT_WL_Y) / (sheerY - PAINT_WL_Y), 0, 1);
  }
  return WATERLINE_V * THREE.MathUtils.clamp((y - keelY) / Math.max(1e-4, PAINT_WL_Y - keelY), 0, 1);
}

/** ONE exterior hull side with outward normals and upright, non-mirrored livery UVs. */
export function buildHullSideGeometry(model: YachtModelId, side: 'starboard' | 'port'): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const zSign = side === 'starboard' ? 1 : -1;

  for (let i = 0; i <= HULL_STATIONS; i++) {
    const u = i / HULL_STATIONS;
    const sec = hullSectionAt(model, u);
    for (let j = 0; j < HULL_PROFILE_PTS; j++) {
      const tHalf = j / (HULL_PROFILE_PTS - 1);
      const [y, zAbs] = sec.point(tHalf);
      positions.push(sec.x, y, zSign * (j === 0 ? 0 : zAbs));
      uvs.push(side === 'starboard' ? u : 1 - u, liveryV(y, sec.keelY, sec.sheerY));
    }
  }

  for (let i = 0; i < HULL_STATIONS; i++) {
    for (let j = 0; j < HULL_PROFILE_PTS - 1; j++) {
      const a = i * HULL_PROFILE_PTS + j;
      const b = (i + 1) * HULL_PROFILE_PTS + j;
      const c = (i + 1) * HULL_PROFILE_PTS + (j + 1);
      const d = i * HULL_PROFILE_PTS + (j + 1);
      if (side === 'starboard') indices.push(a, b, d, b, c, d);
      else indices.push(a, d, b, b, d, c);
    }
  }

  // Watertight end-caps closing the sternpost (i = 0) and stempost (i = HULL_STATIONS) to centerline z = 0
  const addEndCap = (stationIdx: number, uVal: number, faceAft: boolean) => {
    const sec = hullSectionAt(model, uVal);
    const uvU = side === 'starboard' ? uVal : 1 - uVal;
    const baseOuter = stationIdx * HULL_PROFILE_PTS;
    const baseCenter = positions.length / 3;
    for (let j = 0; j < HULL_PROFILE_PTS; j++) {
      const tHalf = j / (HULL_PROFILE_PTS - 1);
      const [y] = sec.point(tHalf);
      positions.push(sec.x, y, 0);
      uvs.push(uvU, liveryV(y, sec.keelY, sec.sheerY));
    }
    // Outward normal: aft (-X) at stern, forward (+X) at bow
    const flipWinding = (side === 'starboard') !== faceAft;
    for (let j = 0; j < HULL_PROFILE_PTS - 1; j++) {
      const o0 = baseOuter + j;
      const o1 = baseOuter + j + 1;
      const c0 = baseCenter + j;
      const c1 = baseCenter + j + 1;
      if (flipWinding) indices.push(o0, c0, o1, o1, c0, c1);
      else indices.push(o0, o1, c0, o1, c1, c0);
    }
  };
  addEndCap(0, 0, true);
  addEndCap(HULL_STATIONS, 1, false);

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

export const LINER_INSET = 0.032;
const LINER_T0 = 0.3;

/**
 * ONE side of the inner laminate skin, offset inward along the section normal so it can never
 * poke through the outer skin. Splitting starboard/port enables a clean starboard cross-section cutaway.
 */
export function buildHullLinerSideGeometry(model: YachtModelId, side: 'starboard' | 'port'): THREE.BufferGeometry {
  const rows = HULL_PROFILE_PTS - Math.floor(LINER_T0 * (HULL_PROFILE_PTS - 1));
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const zSign = side === 'starboard' ? 1 : -1;

  for (let i = 0; i <= HULL_STATIONS; i++) {
    const u = i / HULL_STATIONS;
    const sec = hullSectionAt(model, u);
    for (let r = 0; r < rows; r++) {
      const tHalf = LINER_T0 + (1 - LINER_T0) * (r / (rows - 1));
      const [y, z] = sec.insetPoint(tHalf, LINER_INSET);
      positions.push(sec.x, y, zSign * (r === 0 ? 0.004 : z));
      uvs.push(u * 6, y * 1.5);
    }
  }

  for (let i = 0; i < HULL_STATIONS; i++) {
    for (let r = 0; r < rows - 1; r++) {
      const a = i * rows + r;
      const b = (i + 1) * rows + r;
      const c = (i + 1) * rows + (r + 1);
      const d = i * rows + (r + 1);
      // Inward-facing normals (opposite of outer hull skin)
      if (side === 'starboard') indices.push(a, d, b, b, d, c);
      else indices.push(a, b, d, b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/** Thin capping strip joining outer skin and liner along the sheer on ONE side. */
export function buildSheerRimSideGeometry(model: YachtModelId, side: 'starboard' | 'port'): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const zSign = side === 'starboard' ? 1 : -1;
  for (let i = 0; i <= HULL_STATIONS; i++) {
    const sec = hullSectionAt(model, i / HULL_STATIONS);
    const [yo, zo] = sec.point(1);
    const [yi, zi] = sec.insetPoint(1, LINER_INSET);
    positions.push(sec.x, yo, zSign * zo, sec.x, yi, zSign * zi);
  }
  for (let i = 0; i < HULL_STATIONS; i++) {
    const a = i * 2;
    const b = a + 2;
    if (side === 'starboard') indices.push(a, b, a + 1, b, b + 1, a + 1);
    else indices.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Waterplane outline at the float line, sampled for the ocean shader (foam hugging the hull,
 * bow wave). Half-breadths are found by scanning each section for the DWL crossing.
 */
export function computeWaterlineProfile(model: YachtModelId, waterY = DWL_Y): WaterlineProfile {
  const halfBreadthAtU = (u: number): number => {
    const sec = hullSectionAt(model, u);
    if (sec.keelY >= waterY) return 0;
    let prevY = sec.keelY;
    let prevZ = 0;
    for (let k = 1; k <= 160; k++) {
      const [y, z] = sec.point(k / 160);
      if (y >= waterY) {
        const t = (waterY - prevY) / Math.max(1e-5, y - prevY);
        return prevZ + (z - prevZ) * t;
      }
      prevY = y;
      prevZ = z;
    }
    return prevZ;
  };

  let uMin = 0;
  let uMax = 1;
  for (let k = 0; k <= 400; k++) {
    if (hullSectionAt(model, k / 400).keelY < waterY) {
      uMin = k / 400;
      break;
    }
  }
  for (let k = 400; k >= 0; k--) {
    if (hullSectionAt(model, k / 400).keelY < waterY) {
      uMax = k / 400;
      break;
    }
  }
  const L = hullDims(model).length;
  const halfBreadths: number[] = [];
  for (let k = 0; k < 24; k++) {
    const u = uMin + ((uMax - uMin) * k) / 23;
    halfBreadths.push(halfBreadthAtU(u));
  }
  return { xMin: (uMin - 0.5) * L, xMax: (uMax - 0.5) * L, halfBreadths };
}

// ─────────────────────────────────────────────────────────────────────────────
// Deck surfaces
// ─────────────────────────────────────────────────────────────────────────────

function stationsBetween(u0: number, u1: number, step = 1 / HULL_STATIONS): number[] {
  const n = Math.max(1, Math.ceil((u1 - u0) / step));
  const out: number[] = [];
  for (let i = 0; i <= n; i++) out.push(u0 + ((u1 - u0) * i) / n);
  return out;
}

/**
 * A deck patch between stations u0..u1.
 * When `sideFilter` is set, only builds the starboard (`1`) or port (`-1`) half (`z` from 0 or `inner` to sheer).
 */
function buildDeckPatch(
  model: YachtModelId,
  u0: number,
  u1: number,
  positions: number[],
  uvs: number[],
  indices: number[],
  inner?: number,
  side: 1 | -1 = 1
) {
  const across = inner === undefined ? 16 : 6;
  const base = positions.length / 3;
  const stations = stationsBetween(u0, u1);
  for (const u of stations) {
    const sec = hullSectionAt(model, u);
    const edge = sec.point(1)[1] * 1.002;
    for (let j = 0; j <= across; j++) {
      const f = j / across;
      const z = inner === undefined ? (f * 2 - 1) * edge : side * (inner + (edge - inner) * f);
      const y = deckHeightAt(model, sec.x, z);
      positions.push(sec.x, y, z);
      uvs.push(sec.x / 3.4, (z + 1.75) / 3.5);
    }
  }
  const cols = across + 1;
  for (let i = 0; i < stations.length - 1; i++) {
    for (let j = 0; j < across; j++) {
      const a = base + i * cols + j;
      const b = base + (i + 1) * cols + j;
      const c = b + 1;
      const d = a + 1;
      // Normals up: z increases with j for full patches and starboard strips; reversed for port strips
      if (inner === undefined || side === 1) indices.push(a, d, b, b, d, c);
      else indices.push(a, b, d, b, c, d);
    }
  }
}

/**
 * ONE side ('starboard' or 'port') of the teak deck, split cleanly down z = 0 for full-ceiling
 * cross-section cutaways, with REAL cutouts for both the cockpit well AND the cabin trunk so
 * standing headroom rises uninterrupted from the cabin sole straight up to the vaulted coachroof ceiling.
 */
export function buildDeckSideGeometry(
  model: YachtModelId,
  sideName: 'starboard' | 'port',
  cabinCutout?: { aftX: number; fwdX: number; halfBaseAt: (x: number) => number }
): THREE.BufferGeometry {
  const cp = cockpitBounds(model);
  const s: 1 | -1 = sideName === 'starboard' ? 1 : -1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Aft deck behind cockpit
  buildDeckPatch(model, 0.0, cp.u0, positions, uvs, indices, 0, s);
  // Cockpit side deck
  buildDeckPatch(model, cp.u0, cp.u1, positions, uvs, indices, cp.halfWidth, s);

  if (!cabinCutout) {
    buildDeckPatch(model, cp.u1, 1.0, positions, uvs, indices, 0, s);
  } else {
    const uCabAft = uAtX(model, cabinCutout.aftX);
    const uCabFwd = uAtX(model, cabinCutout.fwdX);
    // Bridge deck between cockpit forward edge and cabin trunk aft wall
    if (uCabAft > cp.u1 + 1e-4) {
      buildDeckPatch(model, cp.u1, uCabAft, positions, uvs, indices, 0, s);
    }
    // Side deck alongside the cabin trunk (real cutout from centerline out to cabin trunk base!)
    const across = 6;
    const base = positions.length / 3;
    const stations = stationsBetween(Math.max(cp.u1, uCabAft), uCabFwd);
    for (const u of stations) {
      const sec = hullSectionAt(model, u);
      const edge = sec.point(1)[1] * 1.002;
      const inner = Math.min(edge - 0.02, Math.max(0, cabinCutout.halfBaseAt(sec.x) - 0.01));
      for (let j = 0; j <= across; j++) {
        const f = j / across;
        const z = s * (inner + (edge - inner) * f);
        const y = deckHeightAt(model, sec.x, z);
        positions.push(sec.x, y, z);
        uvs.push(sec.x / 3.4, (z + 1.75) / 3.5);
      }
    }
    const cols = across + 1;
    for (let i = 0; i < stations.length - 1; i++) {
      for (let j = 0; j < across; j++) {
        const a = base + i * cols + j;
        const b = base + (i + 1) * cols + j;
        const c = b + 1;
        const d = a + 1;
        if (s === 1) indices.push(a, d, b, b, d, c);
        else indices.push(a, b, d, b, c, d);
      }
    }
    // Foredeck ahead of the cabin trunk
    buildDeckPatch(model, uCabFwd, 1.0, positions, uvs, indices, 0, s);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/** Teak deck with a real cockpit opening (fore deck, aft deck and two side decks). */
export function buildDeckGeometry(model: YachtModelId): THREE.BufferGeometry {
  const cp = cockpitBounds(model);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  buildDeckPatch(model, 0.0, cp.u0, positions, uvs, indices);
  buildDeckPatch(model, cp.u1, 1.0, positions, uvs, indices);
  buildDeckPatch(model, cp.u0, cp.u1, positions, uvs, indices, cp.halfWidth, 1);
  buildDeckPatch(model, cp.u0, cp.u1, positions, uvs, indices, cp.halfWidth, -1);
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/** Points along the sheer (deck edge) on one side, slightly inboard. */
export function sheerCurvePoints(model: YachtModelId, side: 1 | -1, lift = 0, inboard = 0, count = 40): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= count; i++) {
    const u = i / count;
    const sec = hullSectionAt(model, u);
    const [y, z] = sec.point(1);
    pts.push(new THREE.Vector3(sec.x, y + lift, side * Math.max(0, z - inboard)));
  }
  return pts;
}
