export type YachtModelId = 'cape-george-36' | 'endurance-35';

export interface LogoRenderOptions {
  layout: 'race' | 'concept';
  scale: number;
  hullTone: 'white' | 'original';
  sailTone: 'original' | 'navy';
  showNameWithLogo: boolean;
}

export interface SailTriangleUV {
  tack: [number, number];
  head: [number, number];
  clew: [number, number];
}

export interface SailBrandingMeta {
  stbdTri: SailTriangleUV;
  portTri: SailTriangleUV;
}

export const DEFAULT_LOGO_OPTIONS: LogoRenderOptions = {
  layout: 'race',
  scale: 1.0,
  hullTone: 'original',
  sailTone: 'original',
  showNameWithLogo: true,
};
