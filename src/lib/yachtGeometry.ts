import * as THREE from 'three';
import {
  createCompassCardTexture,
  createDacronBumpTexture,
  createGenoaBrandingTexture,
  createHullBrandingTexture,
  createHullInteriorTextures,
  createMoodEnvTexture,
  createNonSkidBumpTexture,
  createOceanShaderMaterial,
  createPlainDacronTexture,
  createSailBrandingTexture,
  createSkyDomeMesh,
  createTeakDeckTextures,
  createVarnishedWoodTextures,
  DEFAULT_LOGO_OPTIONS,
  MOOD_ATMOSPHERES,
  type LightingMood,
  type LogoRenderOptions,
  type SailTriangleUV,
} from './yachtTextures';

export {
  createGenoaBrandingTexture,
  createHullBrandingTexture,
  createMoodEnvTexture,
  createOceanShaderMaterial,
  createSailBrandingTexture,
  createSkyDomeMesh,
  DEFAULT_LOGO_OPTIONS,
  MOOD_ATMOSPHERES,
  type LightingMood,
  type LogoRenderOptions,
  type SailTriangleUV,
};

export type YachtModelId = 'cape-george-36' | 'endurance-35';

export interface BuiltYachtMeshes {
  hullGroup: THREE.Group;
  interiorLinerGroup: THREE.Group;
  deckGroup: THREE.Group;
  hardwareGroup: THREE.Group;
  steeringGroup: THREE.Group;
  rigGroup: THREE.Group;
  sailsGroup: THREE.Group;
  hullExteriorMat: THREE.MeshPhysicalMaterial;
  mainSailStbdMat: THREE.MeshStandardMaterial;
  mainSailPortMat: THREE.MeshStandardMaterial;
  genoaStbdMat: THREE.MeshStandardMaterial;
  genoaPortMat: THREE.MeshStandardMaterial;
  mainSailMeta: { stbdTri: SailTriangleUV; portTri: SailTriangleUV };
  genoaMeta: { stbdTri: SailTriangleUV; portTri: SailTriangleUV };
  vanePaddle: THREE.Mesh;
  sailAnimateables: Array<{
    mesh: THREE.Mesh;
    basePositions: Float32Array;
    bellyFactor: number;
  }>;
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  };
}

const HULL_STATIONS = 64;
const HULL_PROFILE_PTS = 32;

/** Shared parametric naval-architecture hull equations for clean seam & frame alignment. */
function hullSectionAt(model: YachtModelId, u: number) {
  const length = model === 'cape-george-36' ? 10.97 : 10.67;
  const maxBeam = model === 'cape-george-36' ? 3.45 : 3.35;
  const sternTaper = model === 'endurance-35' ? 0.56 : 0.62;

  const x = (u - 0.5) * length;
  const sheerY =
    0.74 +
    0.54 * Math.pow(u, 2.25) +
    0.17 * Math.pow(1 - u, 2.55) -
    0.18 * Math.sin(u * Math.PI);

  const beamFactor =
    Math.sin(Math.pow(u, sternTaper) * Math.PI) * (0.94 + 0.1 * Math.sin(u * Math.PI));
  const halfBeam = Math.max(0.028, maxBeam * 0.5 * beamFactor);

  const keelEnvelope =
    THREE.MathUtils.smoothstep(u, 0.15, 0.34) * (1 - THREE.MathUtils.smoothstep(u, 0.62, 0.9));
  const propAperture = Math.exp(-Math.pow((u - 0.165) / 0.035, 2)) * 0.28;
  const keelY = -0.5 + propAperture - 1.15 * keelEnvelope + (u > 0.85 ? (u - 0.85) * 3.85 : 0);

  const pointAt = (tHalf: number, inset = 0): [number, number] => {
    if (tHalf < 0.34) {
      const kt = tHalf / 0.34;
      const y = THREE.MathUtils.lerp(keelY, -0.28, kt);
      const z = (0.09 + 0.24 * Math.pow(kt, 1.35)) * (0.35 + 0.65 * beamFactor);
      return [y + inset * 0.2, Math.max(0.015, z - inset)];
    }
    const ht = (tHalf - 0.34) / 0.66;
    const y = THREE.MathUtils.lerp(-0.28, sheerY, Math.pow(ht, 0.92));
    const flare = 1.0 + 0.14 * Math.pow(u, 2) * ht;
    const z = halfBeam * Math.pow(Math.sin(ht * Math.PI * 0.5), 0.78) * flare;
    return [y - inset * (1 - ht) * 0.2, Math.max(0.015, z - inset)];
  };

  return { x, sheerY, halfBeam, beamFactor, keelY, length, pointAt };
}

/**
 * Builds ONE exterior hull side ('starboard' or 'port') with strictly outward-facing normals
 * and upright left-to-right UV coordinates so exterior livery never mirrors or leaks inside.
 */
export function buildHullSideGeometry(
  model: YachtModelId,
  side: 'starboard' | 'port'
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const zSign = side === 'starboard' ? 1 : -1;

  for (let i = 0; i <= HULL_STATIONS; i++) {
    const u = i / HULL_STATIONS;
    const sec = hullSectionAt(model, u);

    for (let j = 0; j < HULL_PROFILE_PTS; j++) {
      const tHalf = j / (HULL_PROFILE_PTS - 1);
      const [y, zAbs] = sec.pointAt(tHalf, 0);
      positions.push(sec.x, y, zSign * (j === 0 ? 0 : zAbs));

      const uvX = side === 'starboard' ? u : 1 - u;
      uvs.push(uvX, tHalf);
    }
  }

  for (let i = 0; i < HULL_STATIONS; i++) {
    for (let j = 0; j < HULL_PROFILE_PTS - 1; j++) {
      const a = i * HULL_PROFILE_PTS + j;
      const b = (i + 1) * HULL_PROFILE_PTS + j;
      const c = (i + 1) * HULL_PROFILE_PTS + (j + 1);
      const d = i * HULL_PROFILE_PTS + (j + 1);
      if (side === 'starboard') {
        indices.push(a, b, d);
        indices.push(b, c, d);
      } else {
        indices.push(a, d, b);
        indices.push(b, d, c);
      }
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Inner structural laminate liner inset by 3.6cm with inward-facing normals.
 * Displays woven fiberglass roving + varnished teak hull ceiling battens, NEVER exterior logos!
 */
export function buildHullInteriorLinerGeometry(model: YachtModelId): THREE.BufferGeometry {
  const cols = HULL_PROFILE_PTS * 2 - 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= HULL_STATIONS; i++) {
    const u = i / HULL_STATIONS;
    const sec = hullSectionAt(model, u);

    for (let j = 0; j < cols; j++) {
      const sideSign = j < HULL_PROFILE_PTS - 1 ? -1 : 1;
      const idx = j < HULL_PROFILE_PTS ? HULL_PROFILE_PTS - 1 - j : j - (HULL_PROFILE_PTS - 1);
      const tHalf = idx / (HULL_PROFILE_PTS - 1);
      const [y, zAbs] = sec.pointAt(tHalf, 0.036);
      positions.push(sec.x, y, sideSign * (idx === 0 ? 0 : zAbs));
      uvs.push(u, 1 - tHalf);
    }
  }

  for (let i = 0; i < HULL_STATIONS; i++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/** Builds cambered teak deck geometry aligned cleanly to the outer hull sheerline. */
export function buildDeckGeometry(model: YachtModelId): THREE.BufferGeometry {
  const widthSteps = 16;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= HULL_STATIONS; i++) {
    const u = i / HULL_STATIONS;
    const sec = hullSectionAt(model, u);
    const [, edgeZ] = sec.pointAt(1, 0);

    for (let j = 0; j <= widthSteps; j++) {
      const v = (j / widthSteps) * 2 - 1;
      const z = v * edgeZ * 0.995;
      const camber = (1 - v * v) * 0.13 * sec.beamFactor;
      positions.push(sec.x, sec.sheerY + camber, z);
      uvs.push(u * 2.2, (v + 1) * 0.5);
    }
  }

  const cols = widthSteps + 1;
  for (let i = 0; i < HULL_STATIONS; i++) {
    for (let j = 0; j < widthSteps; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

function buildToeRailGeometry(model: YachtModelId, sideSign: 1 | -1): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 28; i++) {
    const u = i / 28;
    const sec = hullSectionAt(model, u);
    const [y, zAbs] = sec.pointAt(1, 0.01);
    pts.push(new THREE.Vector3(sec.x, y + 0.055, sideSign * zAbs));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 56, 0.048, 8, false);
}

/** Builds curved rub-rail along upper topsides below sheerline with stainless striker tube. */
function buildRubRailGeometry(model: YachtModelId, sideSign: 1 | -1, r = 0.028): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 28; i++) {
    const u = i / 28;
    const sec = hullSectionAt(model, u);
    const [y, zAbs] = sec.pointAt(0.96, -0.02);
    pts.push(new THREE.Vector3(sec.x, y, sideSign * zAbs));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 56, r, 8, false);
}

/** Structural 3D hull interior rib frame tracing keel bilge sump up to sheer clamp. */
function buildInteriorRibFrameGeometry(model: YachtModelId, u: number): THREE.TubeGeometry {
  const sec = hullSectionAt(model, u);
  const pts: THREE.Vector3[] = [];
  for (let k = -10; k <= 10; k++) {
    const sideSign = k < 0 ? -1 : 1;
    const absFrac = Math.abs(k) / 10;
    const tHalf = 0.32 + absFrac * 0.67;
    const [y, zAbs] = sec.pointAt(tHalf, 0.055);
    pts.push(new THREE.Vector3(sec.x, y, k === 0 ? 0 : sideSign * zAbs));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.036, 7, false);
}

/** Longitudinal structural interior stringer running fore-and-aft inside hull bays. */
function buildInteriorStringerGeometry(
  model: YachtModelId,
  tHalf: number,
  sideSign: 1 | -1
): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 18; i++) {
    const u = 0.16 + (i / 18) * 0.72;
    const sec = hullSectionAt(model, u);
    const [y, zAbs] = sec.pointAt(tHalf, 0.055);
    pts.push(new THREE.Vector3(sec.x, y, sideSign * zAbs));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.028, 6, false);
}

/** Real extruded structural watertight bulkhead matching hull cross-section. */
function buildBulkheadGeometry(model: YachtModelId, u: number, hasDoorway = false): THREE.ExtrudeGeometry {
  const sec = hullSectionAt(model, u);
  const shape = new THREE.Shape();
  const poly: Array<[number, number]> = [];
  for (let k = 10; k >= 0; k--) {
    const [y, zAbs] = sec.pointAt(0.35 + (k / 10) * 0.64, 0.045);
    poly.push([-zAbs, y]);
  }
  for (let k = 1; k <= 10; k++) {
    const [y, zAbs] = sec.pointAt(0.35 + (k / 10) * 0.64, 0.045);
    poly.push([zAbs, y]);
  }
  shape.moveTo(poly[0][0], poly[0][1]);
  for (let i = 1; i < poly.length; i++) {
    shape.lineTo(poly[i][0], poly[i][1]);
  }
  shape.closePath();

  if (hasDoorway) {
    const door = new THREE.Path();
    door.moveTo(-0.34, -0.1);
    door.lineTo(0.34, -0.1);
    door.lineTo(0.34, sec.sheerY - 0.12);
    door.lineTo(-0.34, sec.sheerY - 0.12);
    door.closePath();
    shape.holes.push(door);
  }

  const extrude = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false });
  extrude.rotateY(Math.PI / 2);
  extrude.translate(sec.x - 0.025, 0, 0);
  return extrude;
}

/**
 * Computes an isotropic 1:1 world-scale planar projection frame for any triangular sail face,
 * eliminating triangular UV pinch/skew completely on both starboard and port sides!
 */
export function computeSailPlanarFrame(
  tack: THREE.Vector3,
  head: THREE.Vector3,
  clew: THREE.Vector3,
  face: 'starboard' | 'port'
) {
  const alongXZ = new THREE.Vector3(tack.x - clew.x, 0, tack.z - clew.z);
  if (alongXZ.lengthSq() < 1e-6) alongXZ.set(1, 0, 0);
  alongXZ.normalize();

  const horizAxis = face === 'port' ? alongXZ.clone().negate() : alongXZ;
  const upAxis = new THREE.Vector3(0, 1, 0);

  const proj2D = (p: THREE.Vector3): [number, number] => [p.dot(horizAxis), p.dot(upAxis)];
  const pT = proj2D(tack);
  const pH = proj2D(head);
  const pC = proj2D(clew);

  const minX = Math.min(pT[0], pH[0], pC[0]);
  const maxX = Math.max(pT[0], pH[0], pC[0]);
  const minY = Math.min(pT[1], pH[1], pC[1]);
  const maxY = Math.max(pT[1], pH[1], pC[1]);

  const span = Math.max(maxX - minX, maxY - minY, 0.5) / 0.88;
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;

  const toUV = (p: THREE.Vector3): [number, number] => [
    0.5 + (p.dot(horizAxis) - cx) / span,
    0.5 + (p.dot(upAxis) - cy) / span,
  ];

  const triUV: SailTriangleUV = {
    tack: toUV(tack),
    head: toUV(head),
    clew: toUV(clew),
  };

  return { toUV, triUV };
}

/**
 * Builds a single- or double-sided cambered sail mesh using isotropic 1:1 planar UV projection
 * so logos, wide-spaced typography, and flags never skew along the triangular head taper.
 */
export function buildSailFaceGeometry(
  tack: THREE.Vector3,
  head: THREE.Vector3,
  clew: THREE.Vector3,
  belly = 0.55,
  face: 'starboard' | 'port' | 'double' = 'starboard'
): { geometry: THREE.BufferGeometry; triUV: SailTriangleUV } {
  const segsU = 18;
  const segsV = 22;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const zOffset = face === 'port' ? -0.009 : face === 'starboard' ? 0.009 : 0;

  const planar = computeSailPlanarFrame(tack, head, clew, face === 'port' ? 'port' : 'starboard');

  for (let iv = 0; iv <= segsV; iv++) {
    const v = iv / segsV;
    const luffPt = new THREE.Vector3().lerpVectors(tack, head, v);
    const leechPt = new THREE.Vector3().lerpVectors(clew, head, v);

    for (let iu = 0; iu <= segsU; iu++) {
      const u = iu / segsU;
      const pt = new THREE.Vector3().lerpVectors(luffPt, leechPt, u);

      const draft =
        Math.sin(u * Math.PI) * Math.sin((1 - v * 0.85) * Math.PI) * belly * (1 - v * 0.48);
      pt.z += draft + zOffset;

      positions.push(pt.x, pt.y, pt.z);
      const [pu, pv] = planar.toUV(pt);
      uvs.push(pu, pv);
    }
  }

  const cols = segsU + 1;
  for (let iv = 0; iv < segsV; iv++) {
    for (let iu = 0; iu < segsU; iu++) {
      const a = iv * cols + iu;
      const b = iv * cols + (iu + 1);
      const c = (iv + 1) * cols + iu;
      const d = (iv + 1) * cols + (iu + 1);
      if (face === 'starboard') {
        indices.push(a, c, b);
        indices.push(b, c, d);
      } else {
        indices.push(a, b, c);
        indices.push(b, d, c);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return { geometry, triUV: planar.triUV };
}

/** Helper to assemble the classic 8-spoke Teak & Bronze offshore helm wheel. */
function buildShipsWheelGroup(
  trackGeom: <T extends THREE.BufferGeometry>(g: T) => T,
  woodMat: THREE.Material,
  brassMat: THREE.Material,
  stainlessMat: THREE.Material
): THREE.Group {
  const wg = new THREE.Group();
  const rim = new THREE.Mesh(trackGeom(new THREE.TorusGeometry(0.42, 0.026, 12, 32)), woodMat);
  rim.rotation.y = Math.PI / 2;
  wg.add(rim);

  const innerRing = new THREE.Mesh(trackGeom(new THREE.TorusGeometry(0.28, 0.012, 8, 24)), brassMat);
  innerRing.rotation.y = Math.PI / 2;
  wg.add(innerRing);

  const hub = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.068, 0.068, 0.09, 16)), brassMat);
  hub.rotation.z = Math.PI / 2;
  wg.add(hub);

  const nut = new THREE.Mesh(trackGeom(new THREE.SphereGeometry(0.038, 12, 10)), stainlessMat);
  nut.position.set(-0.04, 0, 0);
  wg.add(nut);

  for (let s = 0; s < 8; s++) {
    const ang = (s * Math.PI * 2) / 8;
    const spokeG = new THREE.CylinderGeometry(0.011, 0.015, 0.44, 8);
    const spoke = new THREE.Mesh(trackGeom(spokeG), woodMat);
    spoke.rotation.x = ang;
    spoke.position.set(0, Math.cos(ang) * 0.22, Math.sin(ang) * 0.22);

    const handle = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.014, 0.018, 0.1, 8)), s === 0 ? brassMat : woodMat);
    handle.rotation.x = ang;
    handle.position.set(0, Math.cos(ang) * 0.48, Math.sin(ang) * 0.48);
    wg.add(spoke, handle);
  }
  return wg;
}

/**
 * Assembles the museum-grade, macro-inspectable 3D ocean cutter / ketch with PBR bump maps,
 * real structural hull interior frames & teak floorboards, fine hardware & undistorted dual-sail branding.
 */
export function buildComplexYacht(
  model: YachtModelId,
  brandName: string,
  hullHex: string,
  coveHex: string,
  logoImg: HTMLImageElement | null,
  genoaLogoImg: HTMLImageElement | null,
  logoOptions: LogoRenderOptions
): BuiltYachtMeshes {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const sailAnimateables: BuiltYachtMeshes['sailAnimateables'] = [];

  const trackGeom = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // ── Shared High-Definition PBR Texture Maps ──
  const dacronBump = trackTex(createDacronBumpTexture());
  const teakSet = createTeakDeckTextures();
  trackTex(teakSet.map);
  trackTex(teakSet.bumpMap);
  trackTex(teakSet.roughnessMap);

  const woodSet = createVarnishedWoodTextures();
  trackTex(woodSet.map);
  trackTex(woodSet.bumpMap);

  const nonSkidBump = trackTex(createNonSkidBumpTexture());
  const interiorSet = createHullInteriorTextures();
  trackTex(interiorSet.map);
  trackTex(interiorSet.bumpMap);

  const compassTex = trackTex(createCompassCardTexture());
  const plainDacronTex = trackTex(createPlainDacronTexture());

  const hullTex = trackTex(createHullBrandingTexture(brandName, hullHex, coveHex, logoImg, logoOptions));
  const hullExteriorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: hullTex,
      roughness: 0.2,
      metalness: 0.08,
      clearcoat: 0.96,
      clearcoatRoughness: 0.1,
      side: THREE.FrontSide,
    })
  );

  const interiorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: interiorSet.map,
      bumpMap: interiorSet.bumpMap,
      bumpScale: 0.018,
      roughness: 0.78,
      metalness: 0.04,
      side: THREE.FrontSide,
    })
  );
  const frameRibMat = trackMat(new THREE.MeshStandardMaterial({ color: '#DCD7CB', roughness: 0.72 }));
  const bulkheadMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: woodSet.map,
      bumpMap: woodSet.bumpMap,
      bumpScale: 0.012,
      roughness: 0.45,
      side: THREE.DoubleSide,
    })
  );

  const deckMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: teakSet.map,
      bumpMap: teakSet.bumpMap,
      bumpScale: 0.016,
      roughnessMap: teakSet.roughnessMap,
      roughness: 0.85,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );

  const varnishTeakMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: woodSet.map,
      bumpMap: woodSet.bumpMap,
      bumpScale: 0.01,
      roughness: 0.26,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    })
  );

  const cabinCreamMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#F1EBDD',
      bumpMap: nonSkidBump,
      bumpScale: 0.008,
      roughness: 0.38,
      clearcoat: 0.35,
    })
  );

  const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: '#D4A253', roughness: 0.2, metalness: 0.9 }));
  const stainlessMat = trackMat(new THREE.MeshStandardMaterial({ color: '#E1E8F0', roughness: 0.15, metalness: 0.94 }));
  const sparMat = trackMat(new THREE.MeshStandardMaterial({ color: '#DDE4EE', roughness: 0.3, metalness: 0.74 }));
  const shroudMat = trackMat(new THREE.MeshStandardMaterial({ color: '#9EB0C5', roughness: 0.25, metalness: 0.88 }));
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: '#071422', roughness: 0.04, metalness: 0.22, clearcoat: 1 })
  );
  const flareMat = trackMat(new THREE.MeshStandardMaterial({ color: '#E85D2A', roughness: 0.4 }));
  const marineEngineMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1F4E5F', roughness: 0.48, metalness: 0.52 }));
  const ropeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#D6CCBA', roughness: 0.88 }));
  const darkRopeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1E3A5F', roughness: 0.82 }));
  const canvasDodgerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#D5CBB6',
      bumpMap: dacronBump,
      bumpScale: 0.01,
      roughness: 0.88,
      side: THREE.DoubleSide,
    })
  );
  const compassDialMat = trackMat(new THREE.MeshStandardMaterial({ map: compassTex, roughness: 0.3 }));
  const redCowlMat = trackMat(new THREE.MeshStandardMaterial({ color: '#A91D2D', roughness: 0.45, side: THREE.DoubleSide }));
  const zincMat = trackMat(new THREE.MeshStandardMaterial({ color: '#8E99A4', roughness: 0.55, metalness: 0.75 }));
  const greenNavMat = trackMat(new THREE.MeshStandardMaterial({ color: '#10B981', emissive: '#065F46' }));
  const redNavMat = trackMat(new THREE.MeshStandardMaterial({ color: '#EF4444', emissive: '#7F1D1D' }));

  // ── 1. EXTERIOR HULL GROUP (Outward Shells + Bolted Chainplates + Thru-Hulls + Bow Roller) ──
  const hullGroup = new THREE.Group();
  const stbdHull = new THREE.Mesh(trackGeom(buildHullSideGeometry(model, 'starboard')), hullExteriorMat);
  stbdHull.castShadow = true;
  stbdHull.receiveShadow = true;
  const portHull = new THREE.Mesh(trackGeom(buildHullSideGeometry(model, 'port')), hullExteriorMat);
  portHull.castShadow = true;
  portHull.receiveShadow = true;
  hullGroup.add(stbdHull, portHull);

  // External Stainless Chainplates (3 pairs midships with bolted straps) & Bronze Thru-Hulls
  const chainPlateG = trackGeom(new THREE.BoxGeometry(0.09, 0.56, 0.025));
  const boltHeadG = trackGeom(new THREE.CylinderGeometry(0.012, 0.012, 0.036, 8));
  boltHeadG.rotateX(Math.PI / 2);
  const mainMastX = model === 'cape-george-36' ? 0.55 : 0.78;

  [0.50, 0.54, 0.58].forEach((cu) => {
    const sec = hullSectionAt(model, cu);
    const [y, zAbs] = sec.pointAt(0.91, -0.008);
    ([1, -1] as const).forEach((sSign) => {
      const plate = new THREE.Mesh(chainPlateG, stainlessMat);
      plate.position.set(sec.x, y - 0.14, sSign * zAbs);
      hullGroup.add(plate);
      [-0.08, -0.22].forEach((by) => {
        const bolt = new THREE.Mesh(boltHeadG, stainlessMat);
        bolt.position.set(sec.x, y + by, sSign * (zAbs + 0.008));
        hullGroup.add(bolt);
      });
    });
  });

  // Bronze underwater thru-hulls & sacrificial keel zinc anode
  [0.26, 0.42, 0.68].forEach((tu) => {
    const sec = hullSectionAt(model, tu);
    const [y, zAbs] = sec.pointAt(0.45, -0.005);
    ([1, -1] as const).forEach((sSign) => {
      const fitting = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.026, 0.026, 0.04, 10)), brassMat);
      fitting.rotation.x = Math.PI / 2;
      fitting.position.set(sec.x, y, sSign * zAbs);
      hullGroup.add(fitting);
    });
  });
  const zincAnode = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.26, 0.07, 0.24)), zincMat);
  zincAnode.position.set(-1.6, -1.25, 0);
  hullGroup.add(zincAnode);

  // Twin-cheek Stainless Stemhead Fitting + Dual Bow Anchor Rollers
  const stemFit = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.56, 0.14, 0.18)), stainlessMat);
  stemFit.position.set(5.48, 1.24, 0);
  const bowRoller = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.065, 0.065, 0.14, 14)), brassMat);
  bowRoller.rotation.x = Math.PI / 2;
  bowRoller.position.set(5.76, 1.24, 0.05);
  hullGroup.add(stemFit, bowRoller);

  // ── 2. STRUCTURAL INTERIOR HULL ARCHITECTURE (3D Ring Frames, Stringers, Bulkheads, Teak Sole!) ──
  const interiorLinerGroup = new THREE.Group();
  const linerMesh = new THREE.Mesh(trackGeom(buildHullInteriorLinerGeometry(model)), interiorMat);
  linerMesh.receiveShadow = true;
  interiorLinerGroup.add(linerMesh);

  // 8 True Curved 3D Ring Ribs inside hull bays
  [0.20, 0.29, 0.38, 0.47, 0.56, 0.65, 0.74, 0.83].forEach((ru) => {
    interiorLinerGroup.add(new THREE.Mesh(trackGeom(buildInteriorRibFrameGeometry(model, ru)), frameRibMat));
  });

  // 4 Longitudinal Structural Stringers (2 per side)
  [0.54, 0.72].forEach((th) => {
    interiorLinerGroup.add(new THREE.Mesh(trackGeom(buildInteriorStringerGeometry(model, th, 1)), frameRibMat));
    interiorLinerGroup.add(new THREE.Mesh(trackGeom(buildInteriorStringerGeometry(model, th, -1)), frameRibMat));
  });

  // Forward Watertight Collision Bulkhead & Aft Companionway Bulkhead
  interiorLinerGroup.add(
    new THREE.Mesh(trackGeom(buildBulkheadGeometry(model, 0.80, false)), bulkheadMat),
    new THREE.Mesh(trackGeom(buildBulkheadGeometry(model, 0.29, true)), bulkheadMat)
  );

  // Varnished Teak Slatted Cabin Sole Floorboards + Inspection Hatches along bilge
  const floorboardLen = 4.65;
  const soleBase = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(floorboardLen, 0.05, 1.15)), deckMat);
  soleBase.position.set(0.35, -0.14, 0);
  interiorLinerGroup.add(soleBase);
  [-0.6, 0.5, 1.6].forEach((hx) => {
    const bilgeRing = new THREE.Mesh(trackGeom(new THREE.TorusGeometry(0.03, 0.007, 6, 12)), brassMat);
    bilgeRing.rotation.x = Math.PI / 2;
    bilgeRing.position.set(hx, -0.11, 0);
    interiorLinerGroup.add(bilgeRing);
  });

  // Auxiliary Diesel Engine Block & Bronze Sea Strainer aft under cockpit sole (GGR pre-1988 layout)
  const engineBlock = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.68, 0.42, 0.44)), marineEngineMat);
  engineBlock.position.set(-2.45, 0.08, 0);
  const valveCover = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.56, 0.07, 0.28)), sparMat);
  valveCover.position.set(-2.45, 0.32, 0);
  const exhaustPipe = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.04, 0.04, 0.52, 8)), brassMat);
  exhaustPipe.rotation.z = Math.PI / 2;
  exhaustPipe.position.set(-2.95, 0.14, 0.18);
  interiorLinerGroup.add(engineBlock, valveCover, exhaustPipe);

  // ── 3. TEAK DECK, RUB-RAILS, COACHROOF, BOLTED PORTHOLES & DORADE VENTS ──
  const deckGroup = new THREE.Group();
  const deckMesh = new THREE.Mesh(trackGeom(buildDeckGeometry(model)), deckMat);
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  deckGroup.add(deckMesh);

  deckGroup.add(
    new THREE.Mesh(trackGeom(buildToeRailGeometry(model, 1)), varnishTeakMat),
    new THREE.Mesh(trackGeom(buildToeRailGeometry(model, -1)), varnishTeakMat),
    new THREE.Mesh(trackGeom(buildRubRailGeometry(model, 1, 0.026)), varnishTeakMat),
    new THREE.Mesh(trackGeom(buildRubRailGeometry(model, -1, 0.026)), varnishTeakMat),
    new THREE.Mesh(trackGeom(buildRubRailGeometry(model, 1, 0.01)), stainlessMat),
    new THREE.Mesh(trackGeom(buildRubRailGeometry(model, -1, 0.01)), stainlessMat)
  );

  // Sculpted Coachroof Trunk + Curved Bow Front + Molded Non-Skid Brow
  const cabinMain = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(3.48, 0.56, 1.92)), cabinCreamMat);
  cabinMain.position.set(-0.22, 0.97, 0);
  cabinMain.castShadow = true;
  deckGroup.add(cabinMain);

  const cabinForwardBevel = new THREE.Mesh(
    trackGeom(new THREE.CylinderGeometry(0.96, 0.96, 0.56, 20, 1, false, -Math.PI / 2, Math.PI)),
    cabinCreamMat
  );
  cabinForwardBevel.rotation.z = Math.PI / 2;
  cabinForwardBevel.rotation.x = Math.PI / 2;
  cabinForwardBevel.position.set(1.52, 0.97, 0);
  deckGroup.add(cabinForwardBevel);

  const cabinBrow = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(3.64, 0.08, 2.02)), varnishTeakMat);
  cabinBrow.position.set(-0.2, 1.27, 0);
  deckGroup.add(cabinBrow);

  // Looped Teak Coachroof Handrails with Standoff Risers
  [-0.82, 0.82].forEach((rz) => {
    const grab = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.024, 0.024, 2.85, 10)), varnishTeakMat);
    grab.rotation.z = Math.PI / 2;
    grab.position.set(-0.22, 1.38, rz);
    deckGroup.add(grab);
    [-1.4, -0.6, 0.2, 1.0].forEach((gx) => {
      const riser = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.018, 0.02, 0.08, 8)), varnishTeakMat);
      riser.position.set(gx, 1.33, rz);
      deckGroup.add(riser);
    });
  });

  // Forward Teak Skylight Hatch + Brass Protective Grill Bars
  const skylight = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.76, 0.16, 0.76)), varnishTeakMat);
  skylight.position.set(2.35, 1.02, 0);
  const skyGlass = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.58, 0.04, 0.58)), glassMat);
  skyGlass.position.set(2.35, 1.1, 0);
  deckGroup.add(skylight, skyGlass);
  [-0.14, 0, 0.14].forEach((bz) => {
    const guardBar = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.009, 0.009, 0.64, 8)), brassMat);
    guardBar.rotation.z = Math.PI / 2;
    guardBar.position.set(2.35, 1.13, bz);
    deckGroup.add(guardBar);
  });

  // 6 High-Detail Bolted Bronze Portholes (3 per side: Outer Flange, 8 Bolt Rivets, Glass & Rain Eyebrow!)
  const portFlangeG = trackGeom(new THREE.CylinderGeometry(0.13, 0.13, 1.98, 24));
  portFlangeG.rotateX(Math.PI / 2);
  const portGlassG = trackGeom(new THREE.CylinderGeometry(0.088, 0.088, 2.0, 20));
  portGlassG.rotateX(Math.PI / 2);
  const rivetG = trackGeom(new THREE.SphereGeometry(0.011, 8, 6));
  const eyebrowG = trackGeom(new THREE.TorusGeometry(0.145, 0.014, 8, 16, Math.PI));

  [-1.22, -0.30, 0.62].forEach((px) => {
    deckGroup.add(new THREE.Mesh(portFlangeG, brassMat).translateX(px).translateY(1.01));
    deckGroup.add(new THREE.Mesh(portGlassG, glassMat).translateX(px).translateY(1.01));
    ([1, -1] as const).forEach((sSign) => {
      for (let b = 0; b < 8; b++) {
        const ang = (b * Math.PI * 2) / 8;
        const rBolt = new THREE.Mesh(rivetG, stainlessMat);
        rBolt.position.set(px + Math.cos(ang) * 0.108, 1.01 + Math.sin(ang) * 0.108, sSign * 0.99);
        deckGroup.add(rBolt);
      }
      const hood = new THREE.Mesh(eyebrowG, brassMat);
      hood.position.set(px, 1.02, sSign * 0.99);
      deckGroup.add(hood);
    });
  });

  // Companionway Sliding Hatch + Louvered Teak Washboards + Cockpit Coamings & Contoured Grating
  const hatch = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.84, 0.16, 0.88)), varnishTeakMat);
  hatch.position.set(-1.95, 1.24, 0);
  const washboard = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.06, 0.42, 0.72)), varnishTeakMat);
  washboard.position.set(-1.94, 0.98, 0);
  deckGroup.add(hatch, washboard);

  // Cockpit floor slatted teak grating
  const cockpitFloor = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(1.9, 0.06, 0.78)), deckMat);
  cockpitFloor.position.set(-3.0, 0.56, 0);
  deckGroup.add(cockpitFloor);

  [-0.78, 0.78].forEach((cz) => {
    const coaming = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(2.05, 0.36, 0.12)), varnishTeakMat);
    coaming.position.set(-3.0, 0.95, cz);
    const bench = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(1.85, 0.14, 0.4)), deckMat);
    bench.position.set(-3.0, 0.74, cz * 0.68);
    const fiddle = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(1.85, 0.04, 0.03)), varnishTeakMat);
    fiddle.position.set(-3.0, 0.82, cz * 0.42);
    deckGroup.add(coaming, bench, fiddle);
  });

  // Offshore Canvas Dodger + Tubular Stainless Frame
  const dodgerGeom = trackGeom(new THREE.CylinderGeometry(0.88, 0.92, 0.92, 20, 1, true, 0, Math.PI));
  dodgerGeom.rotateZ(Math.PI / 2);
  dodgerGeom.rotateX(Math.PI / 2);
  const dodger = new THREE.Mesh(dodgerGeom, canvasDodgerMat);
  dodger.position.set(-2.05, 1.15, 0);
  deckGroup.add(dodger);

  const dodgerHoop = trackGeom(new THREE.TorusGeometry(0.91, 0.015, 8, 24, Math.PI));
  const dodgerFrame = new THREE.Mesh(dodgerHoop, stainlessMat);
  dodgerFrame.rotation.y = Math.PI / 2;
  dodgerFrame.position.set(-2.51, 1.15, 0);
  deckGroup.add(dodgerFrame);

  // ── 4. HIGH-DETAIL HARDWARE (WINCHES, DORADE VENTS, LIFERAFT, WINDLASS, CLEATS, LIFELINES) ──
  const hardwareGroup = new THREE.Group();

  // 4 Sculpted Multi-Tier Fluted Self-Tailing Bronze Winches + Chrome Locking Winch Handle
  const winchSkirtG = trackGeom(new THREE.CylinderGeometry(0.088, 0.125, 0.06, 18));
  const winchDrumG = trackGeom(new THREE.CylinderGeometry(0.082, 0.082, 0.11, 12));
  const winchCrownG = trackGeom(new THREE.CylinderGeometry(0.112, 0.086, 0.045, 18));
  const winchCapG = trackGeom(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 14));

  [
    [-2.42, 1.16, 0.78],
    [-2.42, 1.16, -0.78],
    [-3.18, 1.16, 0.78],
    [-3.18, 1.16, -0.78],
  ].forEach(([wx, wy, wz], idx) => {
    const skirt = new THREE.Mesh(winchSkirtG, brassMat);
    skirt.position.set(wx, wy, wz);
    const drum = new THREE.Mesh(winchDrumG, brassMat);
    drum.position.set(wx, wy + 0.08, wz);
    const crown = new THREE.Mesh(winchCrownG, stainlessMat);
    crown.position.set(wx, wy + 0.14, wz);
    const cap = new THREE.Mesh(winchCapG, stainlessMat);
    cap.position.set(wx, wy + 0.17, wz);
    hardwareGroup.add(skirt, drum, crown, cap);

    if (idx === 0) {
      // Chrome Ratchet Winch Handle docked on starboard primary winch
      const handleArm = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.24, 0.02, 0.032)), stainlessMat);
      handleArm.position.set(wx - 0.11, wy + 0.19, wz);
      const handleGrip = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.018, 0.018, 0.1, 10)), flareMat);
      handleGrip.position.set(wx - 0.22, wy + 0.24, wz);
      hardwareGroup.add(handleArm, handleGrip);
    }
  });

  // 2 Classic Offshore Dorade Vent Boxes + Red-Throat White Cowls + Stainless Guards
  [-0.58, 0.58].forEach((dz) => {
    const box = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.36, 0.14, 0.24)), varnishTeakMat);
    box.position.set(1.15, 1.38, dz);
    const neck = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.055, 0.065, 0.14, 14)), cabinCreamMat);
    neck.position.set(1.15, 1.5, dz);
    const cowlBell = new THREE.Mesh(trackGeom(new THREE.SphereGeometry(0.095, 14, 12, 0, Math.PI)), cabinCreamMat);
    cowlBell.position.set(1.12, 1.58, dz);
    const throat = new THREE.Mesh(trackGeom(new THREE.CircleGeometry(0.082, 14)), redCowlMat);
    throat.rotation.y = -Math.PI / 2;
    throat.position.set(1.06, 1.58, dz);
    const hoop = new THREE.Mesh(trackGeom(new THREE.TorusGeometry(0.18, 0.012, 8, 16, Math.PI)), stainlessMat);
    hoop.position.set(1.15, 1.45, dz);
    hardwareGroup.add(box, neck, cowlBell, throat, hoop);
  });

  // Offshore Canister Liferaft strapped inside Stainless Cradle forward of mast
  const raftCan = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.22, 0.22, 0.68, 16)), cabinCreamMat);
  raftCan.rotation.z = Math.PI / 2;
  raftCan.position.set(1.22, 1.52, 0);
  const raftStrap1 = new THREE.Mesh(trackGeom(new THREE.TorusGeometry(0.226, 0.01, 6, 16)), stainlessMat);
  raftStrap1.rotation.y = Math.PI / 2;
  raftStrap1.position.set(1.04, 1.52, 0);
  const raftStrap2 = new THREE.Mesh(trackGeom(new THREE.TorusGeometry(0.226, 0.01, 6, 16)), stainlessMat);
  raftStrap2.rotation.y = Math.PI / 2;
  raftStrap2.position.set(1.40, 1.52, 0);
  hardwareGroup.add(raftCan, raftStrap1, raftStrap2);

  // Coiled Halyard & Sheet Line Rings clipped inside cockpit bulkhead
  [0.52, -0.52].forEach((rz, idx) => {
    const coil = new THREE.Mesh(
      trackGeom(new THREE.TorusGeometry(0.13, 0.026, 8, 18)),
      idx === 0 ? ropeMat : darkRopeMat
    );
    coil.rotation.y = Math.PI / 2;
    coil.position.set(-2.06, 0.96, rz);
    hardwareGroup.add(coil);
  });

  // 6 Cast Bronze Herreshoff Horn Cleats + Aluminum T-Track Genoa Tracks + Cars
  const cleatBaseG = trackGeom(new THREE.BoxGeometry(0.22, 0.032, 0.045));
  [
    [-4.35, 1.0, 0.56],
    [-4.35, 1.0, -0.56],
    [0.15, 0.79, 1.56],
    [0.15, 0.79, -1.56],
    [3.85, 1.05, 0.62],
    [3.85, 1.05, -0.62],
  ].forEach(([cx, cy, cz]) => {
    const cleat = new THREE.Mesh(cleatBaseG, brassMat);
    cleat.position.set(cx, cy, cz);
    hardwareGroup.add(cleat);
  });

  [-1.32, 1.32].forEach((tz) => {
    const trackRail = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(2.5, 0.025, 0.04)), stainlessMat);
    trackRail.position.set(-1.35, 0.80, tz);
    const genoaCar = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.14, 0.06, 0.07)), brassMat);
    genoaCar.position.set(-1.1, 0.83, tz);
    hardwareGroup.add(trackRail, genoaCar);
  });

  // Foredeck Manual Bronze Anchor Windlass + Chain + Hawsepipe + Rocna Bower Anchor
  const windlassBase = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.14, 0.16, 0.24, 14)), brassMat);
  windlassBase.position.set(4.15, 1.28, -0.18);
  const gypsyDrum = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 14)), stainlessMat);
  gypsyDrum.rotation.x = Math.PI / 2;
  gypsyDrum.position.set(4.15, 1.44, -0.18);
  hardwareGroup.add(windlassBase, gypsyDrum);

  const anchorShank = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.75, 0.05, 0.055)), stainlessMat);
  anchorShank.position.set(5.68, 1.27, 0.05);
  anchorShank.rotation.z = -0.15;
  const anchorFluke = new THREE.Mesh(trackGeom(new THREE.ConeGeometry(0.2, 0.38, 4)), stainlessMat);
  anchorFluke.rotation.z = -Math.PI / 2;
  anchorFluke.position.set(6.02, 1.2, 0.05);
  const anchorRollBar = new THREE.Mesh(trackGeom(new THREE.TorusGeometry(0.16, 0.015, 6, 14, Math.PI)), stainlessMat);
  anchorRollBar.position.set(5.98, 1.2, 0.05);
  hardwareGroup.add(anchorShank, anchorFluke, anchorRollBar);

  // Chain links from gypsy down hawsepipe and out to stemhead
  for (let cIdx = 0; cIdx < 11; cIdx++) {
    const cx = 4.28 + cIdx * 0.125;
    const link = new THREE.Mesh(trackGeom(new THREE.TorusGeometry(0.032, 0.008, 6, 10)), stainlessMat);
    link.rotation.x = cIdx % 2 === 0 ? 0 : Math.PI / 2;
    link.position.set(cx, 1.28 - cIdx * 0.004, 0.02);
    hardwareGroup.add(link);
  }

  // Tapered Stainless Stanchions + Dual Continuous Lifelines + Bow Pulpit + Stern Pushpit + Lifebuoy
  const stanchionG = trackGeom(new THREE.CylinderGeometry(0.018, 0.024, 0.66, 8));
  const stanchionBaseG = trackGeom(new THREE.CylinderGeometry(0.042, 0.048, 0.03, 10));
  const stanchionStations = [0.18, 0.34, 0.50, 0.66, 0.80, 0.91];
  ([1, -1] as const).forEach((sSign) => {
    const upperPts: THREE.Vector3[] = [];
    const lowerPts: THREE.Vector3[] = [];
    stanchionStations.forEach((u) => {
      const sec = hullSectionAt(model, u);
      const [y, zAbs] = sec.pointAt(1, 0.06);
      const post = new THREE.Mesh(stanchionG, stainlessMat);
      post.position.set(sec.x, y + 0.33, sSign * zAbs);
      const pad = new THREE.Mesh(stanchionBaseG, stainlessMat);
      pad.position.set(sec.x, y + 0.02, sSign * zAbs);
      hardwareGroup.add(post, pad);
      upperPts.push(new THREE.Vector3(sec.x, y + 0.64, sSign * zAbs));
      lowerPts.push(new THREE.Vector3(sec.x, y + 0.34, sSign * zAbs));
    });
    hardwareGroup.add(
      new THREE.Mesh(trackGeom(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(upperPts), 28, 0.011, 6, false)), stainlessMat),
      new THREE.Mesh(trackGeom(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lowerPts), 28, 0.01, 6, false)), stainlessMat)
    );
  });

  const pulpitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(4.3, 1.05, 0.52),
    new THREE.Vector3(4.3, 1.74, 0.52),
    new THREE.Vector3(5.38, 1.84, 0),
    new THREE.Vector3(4.3, 1.74, -0.52),
    new THREE.Vector3(4.3, 1.05, -0.52),
  ]);
  hardwareGroup.add(new THREE.Mesh(trackGeom(new THREE.TubeGeometry(pulpitCurve, 28, 0.022, 8, false)), stainlessMat));

  const pushpitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.4, 0.9, 0.62),
    new THREE.Vector3(-4.4, 1.58, 0.62),
    new THREE.Vector3(-5.02, 1.6, 0),
    new THREE.Vector3(-4.4, 1.58, -0.62),
    new THREE.Vector3(-4.4, 0.9, -0.62),
  ]);
  hardwareGroup.add(new THREE.Mesh(trackGeom(new THREE.TubeGeometry(pushpitCurve, 24, 0.022, 8, false)), stainlessMat));

  const lifebuoy = new THREE.Mesh(trackGeom(new THREE.TorusGeometry(0.24, 0.056, 10, 20, Math.PI * 1.45)), flareMat);
  lifebuoy.rotation.y = Math.PI / 2;
  lifebuoy.rotation.z = -0.35;
  lifebuoy.position.set(-4.52, 1.32, 0.66);
  hardwareGroup.add(lifebuoy);

  // Wooden Boom Gallows Frame at Cockpit Aft Coaming
  [-0.74, 0.74].forEach((gz) => {
    const post = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.032, 0.036, 0.96, 8)), varnishTeakMat);
    post.position.set(-3.75, 1.34, gz);
    hardwareGroup.add(post);
  });
  const gallowsBeam = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.11, 0.09, 1.62)), varnishTeakMat);
  gallowsBeam.position.set(-3.75, 1.84, 0);
  hardwareGroup.add(gallowsBeam);

  // ── 5. RUDDER, BRONZE PROP, HELM WHEEL + COMPASS BINNACLE, TILLER & HYDROVANE 1968 ──
  const steeringGroup = new THREE.Group();

  const rudderMesh = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.68, 1.5, 0.11)), hullExteriorMat);
  rudderMesh.position.set(-3.36, -0.82, 0);
  steeringGroup.add(rudderMesh);

  const propHub = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 10)), brassMat);
  propHub.rotation.z = Math.PI / 2;
  propHub.position.set(-3.68, -0.58, 0);
  steeringGroup.add(propHub);
  for (let b = 0; b < 3; b++) {
    const blade = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.03, 0.22, 0.085)), brassMat);
    const ang = (b * Math.PI * 2) / 3;
    blade.position.set(-3.68, -0.58 + Math.cos(ang) * 0.12, Math.sin(ang) * 0.12);
    blade.rotation.x = ang;
    steeringGroup.add(blade);
  }

  // Sculpted Helmsman Pedestal, Domed Hooded Brass Compass Binnacle (with Compass Rose Dial!) & 8-Spoke Wheel
  const pedestalCol = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.09, 0.115, 0.68, 16)), cabinCreamMat);
  pedestalCol.position.set(-3.45, 0.90, 0);
  const binnacleCollar = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 18)), brassMat);
  binnacleCollar.position.set(-3.45, 1.26, 0);
  const compassDial = new THREE.Mesh(trackGeom(new THREE.CircleGeometry(0.105, 24)), compassDialMat);
  compassDial.rotation.x = -Math.PI / 2;
  compassDial.position.set(-3.45, 1.305, 0);
  const binnacleHood = new THREE.Mesh(
    trackGeom(new THREE.SphereGeometry(0.122, 16, 12, 0, Math.PI * 1.4, 0, Math.PI / 2)),
    brassMat
  );
  binnacleHood.rotation.y = Math.PI * 0.8;
  binnacleHood.position.set(-3.45, 1.29, 0);
  const guardHoop = new THREE.Mesh(trackGeom(new THREE.TorusGeometry(0.19, 0.014, 8, 22, Math.PI)), stainlessMat);
  guardHoop.rotation.y = Math.PI / 2;
  guardHoop.position.set(-3.45, 1.22, 0);

  const wheelGroup = buildShipsWheelGroup(trackGeom, varnishTeakMat, brassMat, stainlessMat);
  wheelGroup.position.set(-3.56, 1.15, 0);
  steeringGroup.add(pedestalCol, binnacleCollar, compassDial, binnacleHood, guardHoop, wheelGroup);

  // Backup Laminated Mahogany Emergency Tiller + Hydrovane Windvane Self-Steering
  const tillerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.52, 1.05, 0),
    new THREE.Vector3(-4.10, 1.24, 0),
    new THREE.Vector3(-3.82, 1.20, 0),
  ]);
  steeringGroup.add(new THREE.Mesh(trackGeom(new THREE.TubeGeometry(tillerCurve, 16, 0.032, 8, false)), varnishTeakMat));

  const vanePost = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.034, 0.042, 1.92, 12)), stainlessMat);
  vanePost.position.set(-5.32, 0.85, 0);
  const vaneGearbox = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.19, 0.19, 0.25)), brassMat);
  vaneGearbox.position.set(-5.32, 1.18, 0);
  const vaneSubRudder = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.28, 0.96, 0.05)), flareMat);
  vaneSubRudder.position.set(-5.42, -0.45, 0);
  const vaneBracketTop = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.45, 0.04, 0.06)), stainlessMat);
  vaneBracketTop.position.set(-5.12, 1.26, 0);
  steeringGroup.add(vanePost, vaneGearbox, vaneSubRudder, vaneBracketTop);

  const vanePaddle = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.038, 0.84, 0.32)), flareMat);
  vanePaddle.position.set(-5.38, 2.02, 0);
  steeringGroup.add(vanePaddle);

  // ── 6. SPARS, MAST GRANNY BARS, TURNBUCKLES, TRAVELER, RADAR REFLECTOR & LIGHT ──
  const rigGroup = new THREE.Group();

  const bowsprit = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.068, 0.105, 2.48, 14)), varnishTeakMat);
  bowsprit.rotation.z = Math.PI / 2 - 0.07;
  bowsprit.position.set(5.48, 1.28, 0);
  const gammonIron = new THREE.Mesh(trackGeom(new THREE.TorusGeometry(0.098, 0.016, 8, 16)), brassMat);
  gammonIron.rotation.y = Math.PI / 2;
  gammonIron.position.set(4.95, 1.25, 0);
  rigGroup.add(bowsprit, gammonIron);

  const mainMastHeight = model === 'cape-george-36' ? 12.1 : 11.3;
  const mainMast = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.072, 0.125, mainMastHeight, 16)), sparMat);
  mainMast.position.set(mainMastX, 1.0 + mainMastHeight * 0.5, 0);
  mainMast.castShadow = true;
  rigGroup.add(mainMast);

  // Mast Pulpits ("Granny Bars") flanking mast + 2 Mast Halyard Winches
  [-0.36, 0.36].forEach((mz) => {
    const grannyCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(mainMastX - 0.34, 1.28, mz),
      new THREE.Vector3(mainMastX - 0.34, 2.18, mz),
      new THREE.Vector3(mainMastX + 0.34, 2.18, mz),
      new THREE.Vector3(mainMastX + 0.34, 1.28, mz),
    ]);
    rigGroup.add(new THREE.Mesh(trackGeom(new THREE.TubeGeometry(grannyCurve, 20, 0.018, 8, false)), stainlessMat));
    const halyardWinch = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.065, 0.08, 0.12, 12)), brassMat);
    halyardWinch.rotation.x = Math.PI / 2;
    halyardWinch.position.set(mainMastX - 0.05, 2.45, mz * 0.42);
    rigGroup.add(halyardWinch);
  });

  // Masthead Tricolor Nav Light (Green Starboard / Red Port) + VHF Whip + Windex
  const triBody = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 12)), stainlessMat);
  triBody.position.set(mainMastX, 1.08 + mainMastHeight, 0);
  const triGreen = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.04, 0.06, 0.04)), greenNavMat);
  triGreen.position.set(mainMastX + 0.03, 1.08 + mainMastHeight, 0.035);
  const triRed = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.04, 0.06, 0.04)), redNavMat);
  triRed.position.set(mainMastX + 0.03, 1.08 + mainMastHeight, -0.035);
  const vhfWhip = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.005, 0.008, 0.88, 6)), stainlessMat);
  vhfWhip.position.set(mainMastX + 0.06, 1.52 + mainMastHeight, -0.04);
  const windexShaft = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.009, 0.009, 0.45, 6)), stainlessMat);
  windexShaft.position.set(mainMastX - 0.04, 1.32 + mainMastHeight, 0);
  const windexArrow = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.32, 0.03, 0.06)), flareMat);
  windexArrow.position.set(mainMastX - 0.16, 1.54 + mainMastHeight, 0);
  rigGroup.add(triBody, triGreen, triRed, vhfWhip, windexShaft, windexArrow);

  // Double Swept Aluminum Spreaders + Spreader Tip Caps
  [mainMastHeight * 0.42, mainMastHeight * 0.74].forEach((sy, idx) => {
    const spWidth = idx === 0 ? 1.98 : 1.42;
    const sp = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.026, 0.036, spWidth, 10)), sparMat);
    sp.rotation.x = Math.PI / 2;
    sp.position.set(mainMastX, 1.0 + sy, 0);
    rigGroup.add(sp);
  });

  // Main Boom, Gooseneck Casting & Mainsheet Traveler + 4-Part Tackle
  const mainBoomLen = model === 'cape-george-36' ? 4.45 : 3.9;
  const mainBoom = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.056, 0.07, mainBoomLen, 12)), sparMat);
  mainBoom.rotation.z = Math.PI / 2;
  mainBoom.position.set(mainMastX - mainBoomLen * 0.5, 2.22, 0);
  const gooseneck = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.16, 0.16, 0.16)), brassMat);
  gooseneck.position.set(mainMastX - 0.04, 2.22, 0);
  rigGroup.add(mainBoom, gooseneck);

  // Traveler beam + blocks at aft bridge
  const travBeam = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.08, 0.04, 1.35)), stainlessMat);
  travBeam.position.set(-2.35, 1.02, 0);
  const travCar = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.12, 0.08, 0.12)), brassMat);
  travCar.position.set(-2.35, 1.06, 0);
  rigGroup.add(travBeam, travCar);

  const addWire = (p1: THREE.Vector3, p2: THREE.Vector3, radius = 0.012, addTurnbuckle = false) => {
    const dist = p1.distanceTo(p2);
    const dir = p2.clone().sub(p1).normalize();
    const wire = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(radius, radius, dist, 6)), shroudMat);
    wire.position.copy(p1).add(p2).multiplyScalar(0.5);
    wire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    rigGroup.add(wire);

    if (addTurnbuckle) {
      const tbPos = p2.clone().addScaledVector(dir, -0.32);
      const tb = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(radius * 2.1, radius * 2.1, 0.34, 8)), brassMat);
      tb.position.copy(tbPos);
      tb.quaternion.copy(wire.quaternion);
      rigGroup.add(tb);
    }
  };

  const mastTop = new THREE.Vector3(mainMastX, 1.0 + mainMastHeight, 0);
  const mastUpper = new THREE.Vector3(mainMastX, 1.0 + mainMastHeight * 0.74, 0);
  const mastLower = new THREE.Vector3(mainMastX, 1.0 + mainMastHeight * 0.42, 0);

  addWire(mastTop, new THREE.Vector3(6.62, 1.36, 0), 0.015, true);
  addWire(mastUpper, new THREE.Vector3(4.35, 1.24, 0), 0.014, true);
  addWire(new THREE.Vector3(6.6, 1.32, 0), new THREE.Vector3(4.95, 0.48, 0), 0.016, false);
  addWire(mastTop, new THREE.Vector3(-4.95, 0.96, 0), 0.014, true);
  addWire(mastTop, new THREE.Vector3(mainMastX - 0.35, 1.02, 1.58), 0.013, true);
  addWire(mastTop, new THREE.Vector3(mainMastX - 0.35, 1.02, -1.58), 0.013, true);
  addWire(mastLower, new THREE.Vector3(mainMastX - 0.5, 1.02, 1.52), 0.012, true);
  addWire(mastLower, new THREE.Vector3(mainMastX - 0.5, 1.02, -1.52), 0.012, true);
  addWire(new THREE.Vector3(mainMastX, 1.35, 0), new THREE.Vector3(mainMastX - 1.15, 2.22, 0), 0.02, false);
  addWire(new THREE.Vector3(mainMastX - mainBoomLen * 0.66, 2.20, 0), new THREE.Vector3(-2.35, 1.06, 0), 0.011, false);
  addWire(mastUpper, new THREE.Vector3(mainMastX - mainBoomLen * 0.7, 2.25, 0.12), 0.007, false);
  addWire(mastUpper, new THREE.Vector3(mainMastX - mainBoomLen * 0.7, 2.25, -0.12), 0.007, false);

  // Aluminum Octahedral Offshore Radar Reflector mounted high on Starboard Shroud
  const radarReflector = new THREE.Mesh(trackGeom(new THREE.OctahedronGeometry(0.18, 0)), stainlessMat);
  radarReflector.position.set(mainMastX - 0.18, 1.0 + mainMastHeight * 0.62, 0.92);
  rigGroup.add(radarReflector);

  if (model === 'endurance-35') {
    const mizHeight = 7.5;
    const mizX = -3.8;
    const mizMast = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.052, 0.078, mizHeight, 12)), sparMat);
    mizMast.position.set(mizX, 0.85 + mizHeight * 0.5, 0);
    const mizSpreader = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.018, 0.024, 1.05, 8)), sparMat);
    mizSpreader.rotation.x = Math.PI / 2;
    mizSpreader.position.set(mizX, 0.85 + mizHeight * 0.58, 0);
    const mizBoom = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.036, 0.044, 2.25, 8)), sparMat);
    mizBoom.rotation.z = Math.PI / 2;
    mizBoom.position.set(mizX - 1.12, 1.98, 0);
    rigGroup.add(mizMast, mizSpreader, mizBoom);

    const mizTop = new THREE.Vector3(mizX, 0.85 + mizHeight, 0);
    addWire(mizTop, new THREE.Vector3(mizX - 0.15, 0.86, 0.98), 0.011, true);
    addWire(mizTop, new THREE.Vector3(mizX - 0.15, 0.86, -0.98), 0.011, true);
    addWire(mastTop, mizTop, 0.011, false);
  }

  // ── 7. DUAL-FACED PLANAR MAINSAIL + DUAL-FACED BASQUE GENOA + STAYSAIL ──
  const sailsGroup = new THREE.Group();
  const tackPt = new THREE.Vector3(mainMastX - 0.08, 2.28, 0);
  const headPt = new THREE.Vector3(mainMastX - 0.08, 0.86 + mainMastHeight, 0);
  const clewPt = new THREE.Vector3(mainMastX - mainBoomLen, 2.24, 0.44);

  const stbdSailBuilt = buildSailFaceGeometry(tackPt, headPt, clewPt, 0.54, 'starboard');
  const portSailBuilt = buildSailFaceGeometry(tackPt, headPt, clewPt, 0.54, 'port');
  trackGeom(stbdSailBuilt.geometry);
  trackGeom(portSailBuilt.geometry);

  const mainSailStbdTex = trackTex(
    createSailBrandingTexture(brandName, coveHex, stbdSailBuilt.triUV, logoImg, logoOptions)
  );
  const mainSailPortTex = trackTex(
    createSailBrandingTexture(brandName, coveHex, portSailBuilt.triUV, logoImg, logoOptions)
  );

  const mainSailStbdMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: mainSailStbdTex,
      bumpMap: dacronBump,
      bumpScale: 0.014,
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.FrontSide,
    })
  );
  const mainSailPortMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: mainSailPortTex,
      bumpMap: dacronBump,
      bumpScale: 0.014,
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.FrontSide,
    })
  );

  const stbdSailMesh = new THREE.Mesh(stbdSailBuilt.geometry, mainSailStbdMat);
  stbdSailMesh.castShadow = true;
  const portSailMesh = new THREE.Mesh(portSailBuilt.geometry, mainSailPortMat);
  portSailMesh.castShadow = true;

  sailAnimateables.push(
    { mesh: stbdSailMesh, basePositions: stbdSailBuilt.geometry.attributes.position.array.slice() as Float32Array, bellyFactor: 1 },
    { mesh: portSailMesh, basePositions: portSailBuilt.geometry.attributes.position.array.slice() as Float32Array, bellyFactor: 1 }
  );
  sailsGroup.add(stbdSailMesh, portSailMesh);

  // Dual-Faced Outer Yankee Genoa with Big Basque Country / Custom Emblem
  const gTack = new THREE.Vector3(6.48, 1.44, 0);
  const gHead = new THREE.Vector3(mainMastX + 0.08, 0.7 + mainMastHeight, 0);
  const gClew = new THREE.Vector3(1.15, 1.72, 0.65);

  const stbdGenoaBuilt = buildSailFaceGeometry(gTack, gHead, gClew, 0.48, 'starboard');
  const portGenoaBuilt = buildSailFaceGeometry(gTack, gHead, gClew, 0.48, 'port');
  trackGeom(stbdGenoaBuilt.geometry);
  trackGeom(portGenoaBuilt.geometry);

  const genoaStbdTex = trackTex(
    createGenoaBrandingTexture(coveHex, stbdGenoaBuilt.triUV, genoaLogoImg, logoOptions.scale)
  );
  const genoaPortTex = trackTex(
    createGenoaBrandingTexture(coveHex, portGenoaBuilt.triUV, genoaLogoImg, logoOptions.scale)
  );

  const genoaStbdMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: genoaStbdTex,
      bumpMap: dacronBump,
      bumpScale: 0.014,
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.FrontSide,
    })
  );
  const genoaPortMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: genoaPortTex,
      bumpMap: dacronBump,
      bumpScale: 0.014,
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.FrontSide,
    })
  );

  const stbdGenoaMesh = new THREE.Mesh(stbdGenoaBuilt.geometry, genoaStbdMat);
  stbdGenoaMesh.castShadow = true;
  const portGenoaMesh = new THREE.Mesh(portGenoaBuilt.geometry, genoaPortMat);
  portGenoaMesh.castShadow = true;

  sailAnimateables.push(
    { mesh: stbdGenoaMesh, basePositions: stbdGenoaBuilt.geometry.attributes.position.array.slice() as Float32Array, bellyFactor: 0.85 },
    { mesh: portGenoaMesh, basePositions: portGenoaBuilt.geometry.attributes.position.array.slice() as Float32Array, bellyFactor: 0.85 }
  );
  sailsGroup.add(stbdGenoaMesh, portGenoaMesh);

  // Inner Cutter Staysail + Endurance Mizzen
  const plainSailMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: plainDacronTex,
      bumpMap: dacronBump,
      bumpScale: 0.012,
      roughness: 0.74,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );

  const staysailBuilt = buildSailFaceGeometry(
    new THREE.Vector3(4.25, 1.28, 0),
    new THREE.Vector3(mainMastX + 0.08, 0.9 + mainMastHeight * 0.73, 0),
    new THREE.Vector3(0.9, 1.66, 0.45),
    0.34,
    'double'
  );
  trackGeom(staysailBuilt.geometry);
  sailsGroup.add(new THREE.Mesh(staysailBuilt.geometry, plainSailMat));

  if (model === 'endurance-35') {
    const mizSailBuilt = buildSailFaceGeometry(
      new THREE.Vector3(-3.86, 2.04, 0),
      new THREE.Vector3(-3.86, 0.75 + 7.5, 0),
      new THREE.Vector3(-5.95, 2.0, 0.25),
      0.28,
      'double'
    );
    trackGeom(mizSailBuilt.geometry);
    sailsGroup.add(new THREE.Mesh(mizSailBuilt.geometry, plainSailMat));
  }

  return {
    hullGroup,
    interiorLinerGroup,
    deckGroup,
    hardwareGroup,
    steeringGroup,
    rigGroup,
    sailsGroup,
    hullExteriorMat,
    mainSailStbdMat,
    mainSailPortMat,
    genoaStbdMat,
    genoaPortMat,
    mainSailMeta: { stbdTri: stbdSailBuilt.triUV, portTri: portSailBuilt.triUV },
    genoaMeta: { stbdTri: stbdGenoaBuilt.triUV, portTri: portGenoaBuilt.triUV },
    vanePaddle,
    sailAnimateables,
    disposables: { geometries, materials, textures },
  };
}
