import { lowPowerMode } from './yacht/lowPower';
import type { BrandImage } from './yacht/surface';
import * as THREE from 'three';
import { buildDeckAssembly } from './yacht/deckParts';
import { buildHardwareAssembly } from './yacht/hardwareParts';
import { DWL_Y, computeWaterlineProfile, hullDims, hullSectionAt } from './yacht/hull';
import { buildHullAssembly } from './yacht/hullParts';
import { YachtKit } from './yacht/kit';
import type { WaterlineProfile } from './yacht/ocean';
import { buildRigAssembly, type SteeringParts, type YachtAnimateInput } from './yacht/rigParts';
import {
  createGenoaBrandingTexture,
  createHullBrandingTexture,
  createHullInteriorTexture,
  createSailBrandingTexture,
  createTeakDeckTexture,
} from './yacht/textures';
import type { LogoRenderOptions, SailBrandingMeta, YachtModelId } from './yacht/types';

export {
  DEFAULT_LOGO_OPTIONS,
  type LogoRenderOptions,
  type SailBrandingMeta,
  type SailTriangleUV,
  type YachtModelId,
} from './yacht/types';
export {
  createGenoaBrandingTexture,
  createHullBrandingTexture,
  createHullInteriorTexture,
  createSailBrandingTexture,
  createTeakDeckTexture,
  createTwilightEnvTexture,
} from './yacht/textures';
export type { SteeringParts, YachtAnimateInput } from './yacht/rigParts';

export interface YachtCopyOverrides {
  defaultLabel?: string;
  hullSubtitleShort?: string;
  hullSubtitleLong?: string;
  sailSubtitle?: string;
}

export interface BuiltYachtMeshes {
  hullGroup: THREE.Group;
  /** Liner, frames, stringers, bulkheads and sole. Must share the hull's transform. */
  interiorLinerGroup: THREE.Group;
  deckGroup: THREE.Group;
  hardwareGroup: THREE.Group;
  steeringGroup: THREE.Group;
  steeringParts: SteeringParts;
  rigGroup: THREE.Group;
  sailsGroup: THREE.Group;
  hullExteriorMat: THREE.MeshPhysicalMaterial;
  mainSailStbdMat: THREE.MeshStandardMaterial;
  mainSailPortMat: THREE.MeshStandardMaterial;
  genoaStbdMat: THREE.MeshStandardMaterial;
  genoaPortMat: THREE.MeshStandardMaterial;
  mainSailMeta: SailBrandingMeta;
  genoaMeta: SailBrandingMeta;
  /** Waterplane outline at the float line, for the ocean shader. */
  waterline: WaterlineProfile;
  /** Lowest point of the keel (yacht-local y). */
  keelBottomY: number;
  /** Raise the yacht by this much so its float line sits at the sea surface (y = 0). */
  floatOffset: number;
  /** Half-length and half-beam of the waterplane, for buoyancy sampling. */
  waterHalfLength: number;
  waterHalfBeam: number;
  /** Hides starboard outer skin & liner for a longitudinal naval cross-section cutaway of the furnished interior. */
  lowPower: ReturnType<typeof lowPowerMode>;
  setCutaway(enabled: boolean): void;
  animate(input: YachtAnimateInput): void;
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  };
}

/**
 * Assembles the complete procedural yacht into sub-assembly groups (one per build stage).
 * Every geometry, material and texture is created through the YachtKit so it is disposed
 * when the model is switched.
 */
export function buildComplexYacht(
  model: YachtModelId,
  brandName: string,
  hullHex: string,
  coveHex: string,
  logoImg: BrandImage | null,
  logoOptions: LogoRenderOptions,
  genoaLogoImg: BrandImage | null = null,
  copyOverrides?: YachtCopyOverrides,
  detail = true,
): BuiltYachtMeshes {
  const kit = new YachtKit(
    model,
    createHullBrandingTexture(
      brandName,
      hullHex,
      coveHex,
      logoImg,
      logoOptions,
      copyOverrides?.defaultLabel,
      copyOverrides?.hullSubtitleShort,
      copyOverrides?.hullSubtitleLong,
      detail,
    ),
    createHullInteriorTexture(),
    createTeakDeckTexture(detail),
  );

  const { hullGroup, interiorGroup, setCutaway: setHullCutaway } = buildHullAssembly(kit);
  const { deckGroup, layout, setCutaway: setDeckCutaway } = buildDeckAssembly(kit);
  const setCutaway = (enabled: boolean) => {
    setHullCutaway(enabled);
    setDeckCutaway(enabled);
  };
  const hw = buildHardwareAssembly(kit, layout);
  const rig = buildRigAssembly(kit, layout, hw, {
    main: (triUV) =>
      createSailBrandingTexture(
        brandName,
        coveHex,
        triUV,
        logoImg,
        logoOptions,
        copyOverrides?.sailSubtitle,
        copyOverrides?.defaultLabel,
        detail,
      ),
    genoa: (triUV) => createGenoaBrandingTexture(coveHex, triUV, genoaLogoImg, logoOptions.scale, detail),
  });

  let keelBottomY = 0;
  for (let k = 0; k <= 200; k++) keelBottomY = Math.min(keelBottomY, hullSectionAt(model, k / 200).keelY);

  const waterline = computeWaterlineProfile(model);
  const mid = hullSectionAt(model, 0.5);

  return {
    lowPower: lowPowerMode(kit, [
      hullGroup,
      deckGroup,
      hw.hardwareGroup,
      rig.steeringGroup,
      rig.rigGroup,
      rig.sailsGroup,
      interiorGroup,
    ]),
    hullGroup,
    interiorLinerGroup: interiorGroup,
    deckGroup,
    hardwareGroup: hw.hardwareGroup,
    steeringGroup: rig.steeringGroup,
    steeringParts: rig.steeringParts,
    rigGroup: rig.rigGroup,
    sailsGroup: rig.sailsGroup,
    hullExteriorMat: kit.mats.hull,
    mainSailStbdMat: rig.mainSailStbdMat,
    mainSailPortMat: rig.mainSailPortMat,
    genoaStbdMat: rig.genoaStbdMat,
    genoaPortMat: rig.genoaPortMat,
    mainSailMeta: rig.mainSailMeta,
    genoaMeta: rig.genoaMeta,
    waterline,
    keelBottomY,
    floatOffset: -DWL_Y,
    waterHalfLength: Math.min(hullDims(model).length * 0.42, (waterline.xMax - waterline.xMin) / 2),
    waterHalfBeam: mid.halfBeam * 0.85,
    setCutaway,
    animate(input) {
      rig.animate(input);
    },
    disposables: { geometries: kit.geometries, materials: kit.materials, textures: kit.textures },
  };
}
