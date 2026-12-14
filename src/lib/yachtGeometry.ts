import * as THREE from 'three';

export type YachtModelId = 'cape-george-36' | 'endurance-35';

export interface LogoRenderOptions {
  scale: number;
  hullTone: 'white' | 'original';
  sailTone: 'original' | 'navy';
  showNameWithLogo: boolean;
}

export const DEFAULT_LOGO_OPTIONS: LogoRenderOptions = {
  scale: 1.0,
  hullTone: 'original',
  sailTone: 'original',
  showNameWithLogo: true,
};

export interface BuiltYachtMeshes {
  hullGroup: THREE.Group;
  interiorLinerGroup: THREE.Group;
  deckGroup: THREE.Group;
  hardwareGroup: THREE.Group;
  steeringGroup: THREE.Group;
  rigGroup: THREE.Group;
  sailsGroup: THREE.Group;
  hullExteriorMat: THREE.MeshPhysicalMaterial;
  mainSailMat: THREE.MeshStandardMaterial;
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

const HULL_STATIONS = 56;
const HULL_PROFILE_PTS = 28; // from keel bottom (0) to sheerline (1)

/** Shared parametric naval-architecture hull equations for perfect seam alignment. */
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

  // Classic full keel with cutaway forefoot & propeller aperture indent near sternpost (u ~ 0.14..0.20)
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
 * Generates a realistic weathered teak-plank deck texture with black caulking and subtle wood grain.
 */
export function createTeakDeckTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#9D6E42';
  ctx.fillRect(0, 0, 512, 512);

  const planks = 26;
  const plankH = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const shade = ((i * 7) % 5) * 5 - 10;
    ctx.fillStyle = `rgb(${154 + shade}, ${107 + shade}, ${65 + Math.floor(shade * 0.6)})`;
    ctx.fillRect(0, i * plankH + 1.5, 512, plankH - 3);
    ctx.fillStyle = '#1D120B';
    ctx.fillRect(0, i * plankH, 512, 2);
  }

  // Subtle wood fiber grain
  ctx.fillStyle = 'rgba(35, 20, 10, 0.08)';
  for (let y = 0; y < 512; y += 4) {
    ctx.fillRect((y * 19) % 512, y, 42, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.2, 1.6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural structural hand-laid fiberglass + transverse frame interior texture.
 * Ensures the INSIDE of the hull looks like an authentic boatyard laminate—never leaking sponsor logos!
 */
export function createHullInteriorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#D4CFC3'); // upper bilge/sheer clamp cream gelcoat
  grad.addColorStop(0.55, '#B3B8BE'); // hand-laid matte fiberglass roving
  grad.addColorStop(1, '#2D343E'); // dark bilge sump
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Longitudinal hull stringers
  ctx.fillStyle = 'rgba(65, 75, 88, 0.45)';
  [115, 210, 305].forEach((y) => {
    ctx.fillRect(0, y, 1024, 9);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(0, y - 2, 1024, 2);
    ctx.fillStyle = 'rgba(65, 75, 88, 0.45)';
  });

  // Transverse structural ring frames every station
  for (let x = 24; x < 1024; x += 64) {
    ctx.fillStyle = 'rgba(40, 48, 58, 0.42)';
    ctx.fillRect(x, 0, 10, 512);
    ctx.fillStyle = 'rgba(244, 241, 234, 0.16)';
    ctx.fillRect(x + 10, 0, 3, 512);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Helper to optionally render an image tinted crisp white or deep navy onto an offscreen canvas. */
function getTintedLogoCanvas(
  img: HTMLImageElement,
  tintHex: string | null,
  targetW: number,
  targetH: number
): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = Math.max(2, Math.round(targetW));
  off.height = Math.max(2, Math.round(targetH));
  const octx = off.getContext('2d')!;
  octx.drawImage(img, 0, 0, off.width, off.height);
  if (tintHex) {
    octx.globalCompositeOperation = 'source-in';
    octx.fillStyle = tintHex;
    octx.fillRect(0, 0, off.width, off.height);
  }
  return off;
}

/**
 * Creates a 2048x512 aspect-matched EXTERIOR hull finish texture:
 * - Upper freeboard (tHalf 0.46..1.0): glossy topsides, burnished gold cove stripe,
 *   and Sponsor Logo + Wordmark positioned proudly ABOVE the waterline with 1:1 world aspect compensation.
 * - Lower underwater body (tHalf < 0.46): white boot-top + anti-fouling red.
 */
export function createHullBrandingTexture(
  brandName: string,
  hullHex: string,
  coveHex: string,
  logoImg?: HTMLImageElement | null,
  options: LogoRenderOptions = DEFAULT_LOGO_OPTIONS
): THREE.CanvasTexture {
  const W = 2048;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Waterline at tHalf = 0.43 -> y = (1 - 0.43) * 512 = 292 px (wide glossy freeboard above water)
  const WATERLINE_Y = Math.round((1 - 0.43) * H); // 292
  const COVE_Y = Math.round((1 - 0.945) * H); // 28

  // 1. Glossy topsides base
  const hullGrad = ctx.createLinearGradient(0, 0, 0, WATERLINE_Y);
  hullGrad.addColorStop(0, hullHex);
  hullGrad.addColorStop(0.78, hullHex);
  hullGrad.addColorStop(1, '#040912');
  ctx.fillStyle = hullGrad;
  ctx.fillRect(0, 0, W, WATERLINE_Y);

  // 2. Crisp white boot-top stripe right above anti-fouling
  ctx.fillStyle = '#F4F1EA';
  ctx.fillRect(0, WATERLINE_Y - 12, W, 10);

  // 3. Underwater crimson anti-fouling bottom & lead keel
  ctx.fillStyle = '#53151B';
  ctx.fillRect(0, WATERLINE_Y, W, H - WATERLINE_Y);
  ctx.fillStyle = '#2F0A0E';
  ctx.fillRect(0, H - 105, W, 105);

  // 4. Burnished gold cove stripe near sheerline
  ctx.fillStyle = coveHex;
  ctx.fillRect(0, COVE_Y, W, 8);

  // 5. Bold Ocean-Racing Title Hull Livery (~40% of hull length = ~4.4m on 36ft yacht)
  const label = (brandName.trim() || 'MINNEHAHA EUSKADI').toUpperCase().slice(0, 24);
  const centerX = W * 0.56;
  const bandCenterY = Math.round(COVE_Y + (WATERLINE_Y - COVE_Y) * 0.42); // clear above boot-top wave shimmer

  const fitHullFont = (text: string, startPx: number, maxWidth: number) => {
    let size = startPx;
    while (size > 44) {
      ctx.font = `800 ${size}px "Plus Jakarta Sans", Arial, sans-serif`;
      if (ctx.measureText(text).width <= maxWidth) return size;
      size -= 4;
    }
    return size;
  };

  ctx.save();
  ctx.translate(centerX, bandCenterY);
  ctx.scale(1.0, 1.32); // Match hull girth-to-length UV aspect ratio
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 14;

  if (logoImg && logoImg.naturalWidth > 0) {
    const aspect = logoImg.naturalWidth / Math.max(1, logoImg.naturalHeight);
    const maxH = 165 * options.scale;
    const maxW = 300 * options.scale;
    let drawW = maxH * aspect;
    let drawH = maxH;
    if (drawW > maxW) {
      drawW = maxW;
      drawH = maxW / aspect;
    }

    const logoCanvas = getTintedLogoCanvas(
      logoImg,
      options.hullTone === 'white' ? '#F4F1EA' : null,
      drawW * 2,
      drawH * 2
    );

    if (options.showNameWithLogo) {
      const totalGap = 32;
      const fontSize = fitHullFont(label, 84, 650);
      ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", Arial, sans-serif`;
      const textW = ctx.measureText(label).width;
      const lockupLeft = -(drawW + totalGap + textW) * 0.5;

      ctx.drawImage(logoCanvas, lockupLeft, -drawH * 0.5, drawW, drawH);

      const textX = lockupLeft + drawW + totalGap;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#F4F1EA';
      ctx.fillText(label, textX, -18);

      ctx.fillStyle = coveHex;
      ctx.font = '700 28px "JetBrains Mono", monospace';
      ctx.fillText('CARLOS TORRE · GGR 2030', textX, 38);
    } else {
      ctx.drawImage(logoCanvas, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
    }
  } else {
    ctx.fillStyle = '#F4F1EA';
    const fontSize = fitHullFont(label, 88, 760);
    ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, -18);

    ctx.fillStyle = coveHex;
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.fillText('CARLOS TORRE · GOLDEN GLOBE RACE 2030', 0, 38);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Creates a high-resolution 1280x1280 Dacron mainsail CanvasTexture featuring
 * woven seams, corner reinforcement patches, reefing points, batten pockets, and Sponsor Logo + Crest.
 */
export function createSailBrandingTexture(
  brandName: string,
  accentHex: string,
  logoImg?: HTMLImageElement | null,
  options: LogoRenderOptions = DEFAULT_LOGO_OPTIONS
): THREE.CanvasTexture {
  const S = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  // Heavy cream ocean Dacron gradient
  const grad = ctx.createLinearGradient(0, 0, S, S);
  grad.addColorStop(0, '#F3EDE0');
  grad.addColorStop(0.55, '#EDE4D1');
  grad.addColorStop(1, '#E2D7BF');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  // Horizontal Dacron panel stitching
  ctx.strokeStyle = 'rgba(72, 60, 44, 0.2)';
  ctx.lineWidth = 2;
  for (let y = 96; y < S; y += 108) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(S, y);
    ctx.stroke();
  }

  // Batten pockets along leech side (left side of UV space after 1-u mapping)
  ctx.fillStyle = 'rgba(212, 162, 83, 0.28)';
  [280, 510, 740, 960].forEach((by) => {
    ctx.fillRect(28, by, 210, 12);
  });

  // Two ocean reefing bands with bronze cringles
  [840, 1020].forEach((ry) => {
    ctx.strokeStyle = 'rgba(180, 130, 56, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, ry);
    ctx.lineTo(S, ry);
    ctx.stroke();
    for (let rx = 180; rx < S - 100; rx += 160) {
      ctx.fillStyle = '#B8893A';
      ctx.beginPath();
      ctx.arc(rx, ry, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Sponsor Crest / Logo inside lower-mid belly of the triangular mainsail
  const label = (brandName.trim() || 'MINNEHAHA EUSKADI').toUpperCase().slice(0, 24);
  const cx = 610;
  const cy = 760;

  const fitSailFont = (text: string, startPx: number, maxWidth: number) => {
    let size = startPx;
    while (size > 32) {
      ctx.font = `800 ${size}px "Plus Jakarta Sans", Arial, sans-serif`;
      if (ctx.measureText(text).width <= maxWidth) return size;
      size -= 4;
    }
    return size;
  };

  ctx.save();
  if (logoImg && logoImg.naturalWidth > 0) {
    const aspect = logoImg.naturalWidth / Math.max(1, logoImg.naturalHeight);
    const maxH = 195 * options.scale;
    const maxW = 360 * options.scale;
    let drawW = maxH * aspect;
    let drawH = maxH;
    if (drawW > maxW) {
      drawW = maxW;
      drawH = maxW / aspect;
    }

    const sailLogoCanvas = getTintedLogoCanvas(
      logoImg,
      options.sailTone === 'navy' ? '#081424' : null,
      drawW * 2,
      drawH * 2
    );

    const logoTop = options.showNameWithLogo ? cy - drawH - 12 : cy - drawH * 0.5;
    ctx.drawImage(sailLogoCanvas, cx - drawW * 0.5, logoTop, drawW, drawH);

    if (options.showNameWithLogo) {
      ctx.fillStyle = '#081424';
      const fontSize = fitSailFont(label, 58, 520);
      ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, cx, cy + 44);

      ctx.fillStyle = accentHex;
      ctx.fillRect(cx - 210, cy + 88, 420, 8);

      ctx.fillStyle = '#334155';
      ctx.font = '700 24px "JetBrains Mono", monospace';
      ctx.fillText('GGR 2030 · EUSKADI', cx, cy + 126);
    }
  } else {
    ctx.fillStyle = '#081424';
    const fontSize = fitSailFont(label, 66, 540);
    ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, cy - 16);

    ctx.fillStyle = accentHex;
    ctx.fillRect(cx - 220, cy + 34, 440, 9);

    ctx.fillStyle = '#334155';
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText('GGR 2030 · EUSKADI', cx, cy + 78);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Builds ONE exterior hull side ('starboard' or 'port') with strictly outward-facing normals
 * and upright left-to-right UV coordinates so exterior sponsor branding never mirrors or leaks inside!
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
    const u = i / HULL_STATIONS; // 0 = stern, 1 = bow
    const sec = hullSectionAt(model, u);

    for (let j = 0; j < HULL_PROFILE_PTS; j++) {
      const tHalf = j / (HULL_PROFILE_PTS - 1); // 0 = keel bottom, 1 = sheerline
      const [y, zAbs] = sec.pointAt(tHalf, 0);
      positions.push(sec.x, y, zSign * (j === 0 ? 0 : zAbs));

      // Starboard (+Z): stern is screen-left (u=0) -> bow screen-right (u=1)
      // Port (-Z): bow is screen-left (1-u=0) -> stern screen-right (1-u=1)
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
 * Builds the inner structural hull laminate shell inset by 3.5cm with inward-facing normals.
 * Uses the structural fiberglass rib texture so looking inside Bare Hull shows ribs, NEVER sponsor logos!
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
      // Inward winding (reversed relative to outward shell)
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
  const widthSteps = 14;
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

/** Builds a curved sheerline teak toe-rail / bulwark using TubeGeometry along the hull sheer. */
function buildToeRailGeometry(model: YachtModelId, sideSign: 1 | -1): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    const sec = hullSectionAt(model, u);
    const [y, zAbs] = sec.pointAt(1, 0.01);
    pts.push(new THREE.Vector3(sec.x, y + 0.055, sideSign * zAbs));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 48, 0.045, 8, false);
}

/**
 * Builds a single-sided sail mesh with explicit face direction ('starboard' or 'port'),
 * allowing left-to-right upright sponsor branding on BOTH sides of the mainsail.
 */
export function buildSailFaceGeometry(
  tack: THREE.Vector3,
  head: THREE.Vector3,
  clew: THREE.Vector3,
  belly = 0.55,
  face: 'starboard' | 'port' | 'double' = 'starboard'
): THREE.BufferGeometry {
  const segsU = 16;
  const segsV = 18;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const zOffset = face === 'port' ? -0.008 : face === 'starboard' ? 0.008 : 0;

  for (let iv = 0; iv <= segsV; iv++) {
    const v = iv / segsV; // 0 = foot, 1 = head
    const luffPt = new THREE.Vector3().lerpVectors(tack, head, v);
    const leechPt = new THREE.Vector3().lerpVectors(clew, head, v);

    for (let iu = 0; iu <= segsU; iu++) {
      const u = iu / segsU; // 0 = luff, 1 = leech
      const pt = new THREE.Vector3().lerpVectors(luffPt, leechPt, u);

      const draft =
        Math.sin(u * Math.PI) * Math.sin((1 - v * 0.85) * Math.PI) * belly * (1 - v * 0.48);
      pt.z += draft + zOffset;

      positions.push(pt.x, pt.y, pt.z);
      // Starboard (+Z): leech (-X) is left, luff (+X) is right -> UV.x = 1 - u
      // Port (-Z): luff (+X) is left, leech (-X) is right -> UV.x = u
      const uvX = face === 'port' ? u : 1 - u;
      uvs.push(uvX, v);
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

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates a procedural twilight ocean & studio sky Cube/Equirectangular environment texture
 * so clearcoat hull topsides, bronze winches, and stainless rigging catch crisp reflections.
 */
export function createTwilightEnvTexture(renderer: THREE.WebGLRenderer): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const skyGrad = ctx.createLinearGradient(0, 0, 0, 256);
  skyGrad.addColorStop(0.0, '#071426');
  skyGrad.addColorStop(0.32, '#1A3459');
  skyGrad.addColorStop(0.49, '#E4B269'); // horizon golden glow
  skyGrad.addColorStop(0.53, '#0B233B');
  skyGrad.addColorStop(1.0, '#030912');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, 512, 256);

  // Soft studio sun highlight disc
  const sun = ctx.createRadialGradient(340, 108, 4, 340, 108, 70);
  sun.addColorStop(0, 'rgba(255, 240, 200, 0.95)');
  sun.addColorStop(0.35, 'rgba(240, 190, 110, 0.45)');
  sun.addColorStop(1, 'rgba(240, 190, 110, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(250, 30, 180, 160);

  const equirect = new THREE.CanvasTexture(c);
  equirect.mapping = THREE.EquirectangularReflectionMapping;
  equirect.colorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromEquirectangular(equirect);
  equirect.dispose();
  pmrem.dispose();
  return envRT.texture;
}

/**
 * Assembles the complete multi-layer naval-architecture 3D yacht into clean sub-assembly groups.
 */
export function buildComplexYacht(
  model: YachtModelId,
  brandName: string,
  hullHex: string,
  coveHex: string,
  logoImg: HTMLImageElement | null,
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

  // Shared materials
  const hullTex = trackTex(createHullBrandingTexture(brandName, hullHex, coveHex, logoImg, logoOptions));
  const hullExteriorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: hullTex,
      roughness: 0.24,
      metalness: 0.08,
      clearcoat: 0.92,
      clearcoatRoughness: 0.12,
      side: THREE.FrontSide,
    })
  );

  const interiorTex = trackTex(createHullInteriorTexture());
  const interiorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: interiorTex,
      roughness: 0.85,
      metalness: 0.04,
      side: THREE.FrontSide,
    })
  );

  const teakTex = trackTex(createTeakDeckTexture());
  const deckMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: teakTex,
      roughness: 0.68,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })
  );

  const varnishTeakMat = trackMat(new THREE.MeshPhysicalMaterial({ color: '#7D4722', roughness: 0.3, clearcoat: 0.75 }));
  const cabinCreamMat = trackMat(new THREE.MeshPhysicalMaterial({ color: '#EFE8D8', roughness: 0.34, clearcoat: 0.35 }));
  const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: '#D4A253', roughness: 0.22, metalness: 0.88 }));
  const glassMat = trackMat(new THREE.MeshPhysicalMaterial({ color: '#0B1726', roughness: 0.08, metalness: 0.2, clearcoat: 1 }));
  const stainlessMat = trackMat(new THREE.MeshStandardMaterial({ color: '#D8E1EB', roughness: 0.18, metalness: 0.92 }));
  const sparMat = trackMat(new THREE.MeshStandardMaterial({ color: '#DCE3EC', roughness: 0.32, metalness: 0.7 }));
  const shroudMat = trackMat(new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.28, metalness: 0.85 }));
  const flareMat = trackMat(new THREE.MeshStandardMaterial({ color: '#E85D2A', roughness: 0.42 }));
  const canvasDodgerMat = trackMat(new THREE.MeshStandardMaterial({ color: '#C9BFA9', roughness: 0.85, side: THREE.DoubleSide }));

  // ── 1. EXTERIOR HULL GROUP (Starboard + Port outward shells ONLY) ──
  const hullGroup = new THREE.Group();
  const stbdHull = new THREE.Mesh(trackGeom(buildHullSideGeometry(model, 'starboard')), hullExteriorMat);
  stbdHull.castShadow = true;
  stbdHull.receiveShadow = true;
  const portHull = new THREE.Mesh(trackGeom(buildHullSideGeometry(model, 'port')), hullExteriorMat);
  portHull.castShadow = true;
  portHull.receiveShadow = true;
  hullGroup.add(stbdHull, portHull);

  // ── 2. INTERIOR HULL LAMINATE LINER (Ribbed fiberglass inside, ZERO logo!) ──
  const interiorLinerGroup = new THREE.Group();
  const linerMesh = new THREE.Mesh(trackGeom(buildHullInteriorLinerGeometry(model)), interiorMat);
  interiorLinerGroup.add(linerMesh);

  // ── 3. TEAK DECK, BULWARK TOE RAILS, COACHROOF, PORTS & COCKPIT ──
  const deckGroup = new THREE.Group();
  const deckMesh = new THREE.Mesh(trackGeom(buildDeckGeometry(model)), deckMat);
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  deckGroup.add(deckMesh);

  // Varnished Teak Toe-Rails along port & starboard sheer
  deckGroup.add(new THREE.Mesh(trackGeom(buildToeRailGeometry(model, 1)), varnishTeakMat));
  deckGroup.add(new THREE.Mesh(trackGeom(buildToeRailGeometry(model, -1)), varnishTeakMat));

  // Sculpted Coachroof Trunk + Sloped Spray Front + Teak Roof Brow
  const cabinMain = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(3.45, 0.56, 1.88)), cabinCreamMat);
  cabinMain.position.set(-0.22, 0.97, 0);
  cabinMain.castShadow = true;
  deckGroup.add(cabinMain);

  const cabinForwardBevel = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.94, 0.94, 0.56, 16, 1, false, -Math.PI / 2, Math.PI)), cabinCreamMat);
  cabinForwardBevel.rotation.z = Math.PI / 2;
  cabinForwardBevel.rotation.x = Math.PI / 2;
  cabinForwardBevel.position.set(1.5, 0.97, 0);
  deckGroup.add(cabinForwardBevel);

  const cabinBrow = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(3.6, 0.08, 1.98)), varnishTeakMat);
  cabinBrow.position.set(-0.2, 1.27, 0);
  deckGroup.add(cabinBrow);

  // Teak Coachroof Grab Rails (Port & Starboard)
  [-0.78, 0.78].forEach((rz) => {
    const grab = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.025, 0.025, 2.75, 8)), varnishTeakMat);
    grab.rotation.z = Math.PI / 2;
    grab.position.set(-0.22, 1.36, rz);
    deckGroup.add(grab);
  });

  // Forward Teak Skylight Hatch with Brass Guard Bars
  const skylight = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.74, 0.16, 0.74)), varnishTeakMat);
  skylight.position.set(2.3, 1.02, 0);
  deckGroup.add(skylight);

  // 6 Recessed Bronze Framed Portholes with Reflective Glass (3 per side)
  const portRingGeom = trackGeom(new THREE.CylinderGeometry(0.115, 0.115, 1.93, 20));
  portRingGeom.rotateX(Math.PI / 2);
  const portGlassGeom = trackGeom(new THREE.CylinderGeometry(0.082, 0.082, 1.95, 16));
  portGlassGeom.rotateX(Math.PI / 2);
  [-1.2, -0.3, 0.6].forEach((px) => {
    const brassFrame = new THREE.Mesh(portRingGeom, brassMat);
    brassFrame.position.set(px, 1.0, 0);
    const glassPane = new THREE.Mesh(portGlassGeom, glassMat);
    glassPane.position.set(px, 1.0, 0);
    deckGroup.add(brassFrame, glassPane);
  });

  // Companionway Sliding Hatch + Sculpted Cockpit Coamings + Sprayhood Dodger
  const hatch = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.82, 0.15, 0.86)), varnishTeakMat);
  hatch.position.set(-1.95, 1.22, 0);
  deckGroup.add(hatch);

  [-0.78, 0.78].forEach((cz) => {
    const coaming = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(1.95, 0.34, 0.11)), varnishTeakMat);
    coaming.position.set(-3.0, 0.94, cz);
    deckGroup.add(coaming);

    const bench = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(1.75, 0.14, 0.38)), deckMat);
    bench.position.set(-3.0, 0.74, cz * 0.68);
    deckGroup.add(bench);
  });

  // Curved Offshore Sprayhood / Dodger over companionway
  const dodgerGeom = trackGeom(new THREE.CylinderGeometry(0.88, 0.92, 0.9, 18, 1, true, 0, Math.PI));
  dodgerGeom.rotateZ(Math.PI / 2);
  dodgerGeom.rotateX(Math.PI / 2);
  const dodger = new THREE.Mesh(dodgerGeom, canvasDodgerMat);
  dodger.position.set(-2.05, 1.15, 0);
  deckGroup.add(dodger);

  // ── 4. DECK HARDWARE, STANCHIONS, LIFELINES, WINCHES, PULPIT & ANCHOR ──
  const hardwareGroup = new THREE.Group();

  // 4 Bronze Sheet Winches on cockpit coamings
  const winchBaseG = trackGeom(new THREE.CylinderGeometry(0.095, 0.115, 0.14, 16));
  const winchTopG = trackGeom(new THREE.CylinderGeometry(0.105, 0.09, 0.045, 16));
  [
    [-2.45, 1.15, 0.78],
    [-2.45, 1.15, -0.78],
    [-3.15, 1.15, 0.78],
    [-3.15, 1.15, -0.78],
  ].forEach(([wx, wy, wz]) => {
    const base = new THREE.Mesh(winchBaseG, brassMat);
    base.position.set(wx, wy, wz);
    const top = new THREE.Mesh(winchTopG, stainlessMat);
    top.position.set(wx, wy + 0.09, wz);
    hardwareGroup.add(base, top);
  });

  // Compass Binnacle at cockpit aft end
  const binnacle = new THREE.Mesh(trackGeom(new THREE.SphereGeometry(0.11, 14, 12)), brassMat);
  binnacle.position.set(-2.2, 1.18, 0);
  hardwareGroup.add(binnacle);

  // Tapered Stainless Stanchions + Dual Continuous Lifelines
  const stanchionG = trackGeom(new THREE.CylinderGeometry(0.018, 0.024, 0.64, 8));
  const stanchionStations = [0.18, 0.34, 0.50, 0.66, 0.80, 0.91];
  ([1, -1] as const).forEach((sSign) => {
    const upperPts: THREE.Vector3[] = [];
    const lowerPts: THREE.Vector3[] = [];
    stanchionStations.forEach((u) => {
      const sec = hullSectionAt(model, u);
      const [y, zAbs] = sec.pointAt(1, 0.06);
      const post = new THREE.Mesh(stanchionG, stainlessMat);
      post.position.set(sec.x, y + 0.32, sSign * zAbs);
      hardwareGroup.add(post);
      upperPts.push(new THREE.Vector3(sec.x, y + 0.62, sSign * zAbs));
      lowerPts.push(new THREE.Vector3(sec.x, y + 0.34, sSign * zAbs));
    });
    hardwareGroup.add(
      new THREE.Mesh(trackGeom(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(upperPts), 28, 0.011, 6, false)), stainlessMat),
      new THREE.Mesh(trackGeom(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lowerPts), 28, 0.01, 6, false)), stainlessMat)
    );
  });

  // Curved Stainless Bow Pulpit
  const pulpitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(4.3, 1.05, 0.52),
    new THREE.Vector3(4.3, 1.72, 0.52),
    new THREE.Vector3(5.35, 1.82, 0),
    new THREE.Vector3(4.3, 1.72, -0.52),
    new THREE.Vector3(4.3, 1.05, -0.52),
  ]);
  hardwareGroup.add(new THREE.Mesh(trackGeom(new THREE.TubeGeometry(pulpitCurve, 28, 0.022, 8, false)), stainlessMat));

  // Curved Stern Pushpit + Horseshoe Rescue Lifebuoy
  const pushpitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.4, 0.9, 0.62),
    new THREE.Vector3(-4.4, 1.56, 0.62),
    new THREE.Vector3(-5.0, 1.58, 0),
    new THREE.Vector3(-4.4, 1.56, -0.62),
    new THREE.Vector3(-4.4, 0.9, -0.62),
  ]);
  hardwareGroup.add(new THREE.Mesh(trackGeom(new THREE.TubeGeometry(pushpitCurve, 24, 0.022, 8, false)), stainlessMat));

  const lifebuoy = new THREE.Mesh(trackGeom(new THREE.TorusGeometry(0.24, 0.055, 10, 20, Math.PI * 1.45)), flareMat);
  lifebuoy.rotation.y = Math.PI / 2;
  lifebuoy.rotation.z = -0.35;
  lifebuoy.position.set(-4.52, 1.32, 0.65);
  hardwareGroup.add(lifebuoy);

  // Stowed CQR/Rocna Anchor on Bow Roller
  const anchorShank = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.7, 0.05, 0.05)), stainlessMat);
  anchorShank.position.set(5.65, 1.24, 0.14);
  anchorShank.rotation.z = -0.15;
  const anchorFluke = new THREE.Mesh(trackGeom(new THREE.ConeGeometry(0.18, 0.34, 4)), stainlessMat);
  anchorFluke.rotation.z = -Math.PI / 2;
  anchorFluke.position.set(5.98, 1.18, 0.14);
  hardwareGroup.add(anchorShank, anchorFluke);

  // ── 5. RUDDER, BRONZE PROPELLER, TILLER & HYDROVANE WINDVANE SELF-STEERING ──
  const steeringGroup = new THREE.Group();

  const rudderMesh = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.68, 1.5, 0.11)), hullExteriorMat);
  rudderMesh.position.set(-3.36, -0.82, 0);
  steeringGroup.add(rudderMesh);

  // 3-Blade Bronze Propeller nested in keel aperture
  const propHub = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 10)), brassMat);
  propHub.rotation.z = Math.PI / 2;
  propHub.position.set(-3.68, -0.58, 0);
  steeringGroup.add(propHub);
  for (let b = 0; b < 3; b++) {
    const blade = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.03, 0.22, 0.08)), brassMat);
    const ang = (b * Math.PI * 2) / 3;
    blade.position.set(-3.68, -0.58 + Math.cos(ang) * 0.12, Math.sin(ang) * 0.12);
    blade.rotation.x = ang;
    steeringGroup.add(blade);
  }

  // Laminated Curved Mahogany Tiller
  const tillerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.52, 1.05, 0),
    new THREE.Vector3(-3.95, 1.24, 0),
    new THREE.Vector3(-3.32, 1.18, 0),
  ]);
  steeringGroup.add(new THREE.Mesh(trackGeom(new THREE.TubeGeometry(tillerCurve, 16, 0.036, 8, false)), varnishTeakMat));

  // Stern Hydrovane Self-Steering Gear (A-frame + auxiliary rudder + orange wind vane)
  const vanePost = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.032, 0.04, 1.9, 10)), stainlessMat);
  vanePost.position.set(-5.32, 0.85, 0);
  const vaneGearbox = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.18, 0.18, 0.24)), stainlessMat);
  vaneGearbox.position.set(-5.32, 1.18, 0);
  const vaneSubRudder = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.28, 0.95, 0.05)), flareMat);
  vaneSubRudder.position.set(-5.42, -0.45, 0);
  steeringGroup.add(vanePost, vaneGearbox, vaneSubRudder);

  const vanePaddle = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.035, 0.82, 0.3)), flareMat);
  vanePaddle.position.set(-5.38, 2.02, 0);
  steeringGroup.add(vanePaddle);

  // ── 6. SPARS, BOWSPRIT, SPREADERS, STANDING RIGGING & MIZZEN (Endurance 35) ──
  const rigGroup = new THREE.Group();

  const bowsprit = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.068, 0.1, 2.45, 12)), varnishTeakMat);
  bowsprit.rotation.z = Math.PI / 2 - 0.07;
  bowsprit.position.set(5.48, 1.28, 0);
  rigGroup.add(bowsprit);

  const mainMastHeight = model === 'cape-george-36' ? 12.1 : 11.3;
  const mainMastX = model === 'cape-george-36' ? 0.55 : 0.78;
  const mainMast = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.072, 0.122, mainMastHeight, 14)), sparMat);
  mainMast.position.set(mainMastX, 1.0 + mainMastHeight * 0.5, 0);
  mainMast.castShadow = true;
  rigGroup.add(mainMast);

  // Masthead Tricolor & Windex Arrow
  const windexShaft = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.01, 0.01, 0.45, 6)), stainlessMat);
  windexShaft.position.set(mainMastX, 1.22 + mainMastHeight, 0);
  const windexArrow = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(0.32, 0.03, 0.06)), flareMat);
  windexArrow.position.set(mainMastX - 0.12, 1.44 + mainMastHeight, 0);
  rigGroup.add(windexShaft, windexArrow);

  // Double Swept Aluminum Spreaders
  [mainMastHeight * 0.42, mainMastHeight * 0.74].forEach((sy, idx) => {
    const spWidth = idx === 0 ? 1.95 : 1.38;
    const sp = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.025, 0.034, spWidth, 8)), sparMat);
    sp.rotation.x = Math.PI / 2;
    sp.position.set(mainMastX, 1.0 + sy, 0);
    rigGroup.add(sp);
  });

  // Main Boom + Boom Vang + Lazyjacks
  const mainBoomLen = model === 'cape-george-36' ? 4.45 : 3.9;
  const mainBoom = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.055, 0.068, mainBoomLen, 10)), sparMat);
  mainBoom.rotation.z = Math.PI / 2;
  mainBoom.position.set(mainMastX - mainBoomLen * 0.5, 2.22, 0);
  rigGroup.add(mainBoom);

  const addWire = (p1: THREE.Vector3, p2: THREE.Vector3, radius = 0.012) => {
    const dist = p1.distanceTo(p2);
    const wire = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(radius, radius, dist, 6)), shroudMat);
    wire.position.copy(p1).add(p2).multiplyScalar(0.5);
    wire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p2.clone().sub(p1).normalize());
    rigGroup.add(wire);
  };

  const mastTop = new THREE.Vector3(mainMastX, 1.0 + mainMastHeight, 0);
  const mastUpper = new THREE.Vector3(mainMastX, 1.0 + mainMastHeight * 0.74, 0);
  const mastLower = new THREE.Vector3(mainMastX, 1.0 + mainMastHeight * 0.42, 0);

  addWire(mastTop, new THREE.Vector3(6.62, 1.36, 0), 0.015); // Outer Forestay
  addWire(mastUpper, new THREE.Vector3(4.35, 1.24, 0), 0.014); // Inner Cutter Stay
  addWire(new THREE.Vector3(6.6, 1.32, 0), new THREE.Vector3(4.95, 0.48, 0), 0.016); // Bobstay!
  addWire(mastTop, new THREE.Vector3(-4.95, 0.96, 0), 0.014); // Backstay
  addWire(mastTop, new THREE.Vector3(mainMastX - 0.35, 1.02, 1.58), 0.013); // Cap Shroud Stbd
  addWire(mastTop, new THREE.Vector3(mainMastX - 0.35, 1.02, -1.58), 0.013); // Cap Shroud Port
  addWire(mastLower, new THREE.Vector3(mainMastX - 0.5, 1.02, 1.52), 0.012); // Lower Aft Shroud Stbd
  addWire(mastLower, new THREE.Vector3(mainMastX - 0.5, 1.02, -1.52), 0.012); // Lower Aft Shroud Port
  addWire(new THREE.Vector3(mainMastX, 1.35, 0), new THREE.Vector3(mainMastX - 1.15, 2.22, 0), 0.02); // Rigid Boom Vang
  addWire(mastUpper, new THREE.Vector3(mainMastX - mainBoomLen * 0.7, 2.25, 0.12), 0.007); // Lazyjack Stbd
  addWire(mastUpper, new THREE.Vector3(mainMastX - mainBoomLen * 0.7, 2.25, -0.12), 0.007); // Lazyjack Port

  // Endurance 35 Mizzen Mast, Spreaders, Boom & Triatic Stay
  if (model === 'endurance-35') {
    const mizHeight = 7.5;
    const mizX = -3.8;
    const mizMast = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.052, 0.078, mizHeight, 12)), sparMat);
    mizMast.position.set(mizX, 0.85 + mizHeight * 0.5, 0);
    rigGroup.add(mizMast);

    const mizSpreader = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.018, 0.024, 1.05, 8)), sparMat);
    mizSpreader.rotation.x = Math.PI / 2;
    mizSpreader.position.set(mizX, 0.85 + mizHeight * 0.58, 0);
    rigGroup.add(mizSpreader);

    const mizBoom = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.036, 0.044, 2.25, 8)), sparMat);
    mizBoom.rotation.z = Math.PI / 2;
    mizBoom.position.set(mizX - 1.12, 1.98, 0);
    rigGroup.add(mizBoom);

    const mizTop = new THREE.Vector3(mizX, 0.85 + mizHeight, 0);
    addWire(mizTop, new THREE.Vector3(mizX - 0.15, 0.86, 0.98));
    addWire(mizTop, new THREE.Vector3(mizX - 0.15, 0.86, -0.98));
    addWire(mastTop, mizTop); // Triatic stay
  }

  // ── 7. DUAL-FACED BRANDED MAINSAIL + HEADSAILS ──
  const sailsGroup = new THREE.Group();
  const sailTex = trackTex(createSailBrandingTexture(brandName, coveHex, logoImg, logoOptions));
  const mainSailMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: sailTex,
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.FrontSide,
    })
  );
  const jibMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#EDE4D2',
      roughness: 0.75,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );

  const tackPt = new THREE.Vector3(mainMastX - 0.08, 2.28, 0);
  const headPt = new THREE.Vector3(mainMastX - 0.08, 0.86 + mainMastHeight, 0);
  const clewPt = new THREE.Vector3(mainMastX - mainBoomLen, 2.24, 0.44);

  const stbdSailGeom = trackGeom(buildSailFaceGeometry(tackPt, headPt, clewPt, 0.54, 'starboard'));
  const stbdSailMesh = new THREE.Mesh(stbdSailGeom, mainSailMat);
  stbdSailMesh.castShadow = true;

  const portSailGeom = trackGeom(buildSailFaceGeometry(tackPt, headPt, clewPt, 0.54, 'port'));
  const portSailMesh = new THREE.Mesh(portSailGeom, mainSailMat);
  portSailMesh.castShadow = true;

  sailAnimateables.push(
    { mesh: stbdSailMesh, basePositions: stbdSailGeom.attributes.position.array.slice() as Float32Array, bellyFactor: 1 },
    { mesh: portSailMesh, basePositions: portSailGeom.attributes.position.array.slice() as Float32Array, bellyFactor: 1 }
  );
  sailsGroup.add(stbdSailMesh, portSailMesh);

  // Outer Yankee Jib
  const yankeeGeom = trackGeom(
    buildSailFaceGeometry(
      new THREE.Vector3(6.48, 1.44, 0),
      new THREE.Vector3(mainMastX + 0.08, 0.7 + mainMastHeight, 0),
      new THREE.Vector3(1.15, 1.72, 0.65),
      0.48,
      'double'
    )
  );
  const yankeeMesh = new THREE.Mesh(yankeeGeom, jibMat);
  yankeeMesh.castShadow = true;
  sailAnimateables.push({
    mesh: yankeeMesh,
    basePositions: yankeeGeom.attributes.position.array.slice() as Float32Array,
    bellyFactor: 0.85,
  });
  sailsGroup.add(yankeeMesh);

  // Inner Cutter Staysail
  const staysailGeom = trackGeom(
    buildSailFaceGeometry(
      new THREE.Vector3(4.25, 1.28, 0),
      new THREE.Vector3(mainMastX + 0.08, 0.9 + mainMastHeight * 0.73, 0),
      new THREE.Vector3(0.9, 1.66, 0.45),
      0.34,
      'double'
    )
  );
  const staysailMesh = new THREE.Mesh(staysailGeom, jibMat);
  sailsGroup.add(staysailMesh);

  // Endurance 35 Mizzen Sail
  if (model === 'endurance-35') {
    const mizSailGeom = trackGeom(
      buildSailFaceGeometry(
        new THREE.Vector3(-3.86, 2.04, 0),
        new THREE.Vector3(-3.86, 0.75 + 7.5, 0),
        new THREE.Vector3(-5.95, 2.0, 0.25),
        0.28,
        'double'
      )
    );
    sailsGroup.add(new THREE.Mesh(mizSailGeom, jibMat));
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
    mainSailMat,
    vanePaddle,
    sailAnimateables,
    disposables: { geometries, materials, textures },
  };
}

/**
 * Custom GLSL Gerstner Ocean Shader with dynamic bow wave & trailing V-wake foam.
 */
export function createOceanShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.65, 0.42, 0.55).normalize() },
    },
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vCrest;

      void main() {
        vec3 pos = position;
        float w1 = sin(pos.x * 0.34 + uTime * 1.45) * 0.24;
        float w2 = cos(pos.z * 0.42 + uTime * 1.15) * 0.16;
        float w3 = sin((pos.x * 0.65 - pos.z * 0.55) + uTime * 2.1) * 0.08;
        pos.y += w1 + w2 + w3;

        float dx = 0.34 * 0.24 * cos(pos.x * 0.34 + uTime * 1.45) + 0.65 * 0.08 * cos((pos.x * 0.65 - pos.z * 0.55) + uTime * 2.1);
        float dz = -0.42 * 0.16 * sin(pos.z * 0.42 + uTime * 1.15) - 0.55 * 0.08 * cos((pos.x * 0.65 - pos.z * 0.55) + uTime * 2.1);
        vNormal = normalize(vec3(-dx, 1.0, -dz));
        vCrest = clamp((w1 + w2 + w3 + 0.32) / 0.82, 0.0, 1.0);

        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uSunDir;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vCrest;

      void main() {
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 N = normalize(vNormal);
        float fresnel = pow(max(1.0 - max(dot(N, V), 0.0), 0.0001), 3.6);

        vec3 troughCol = vec3(0.015, 0.065, 0.145);
        vec3 crestCol = vec3(0.045, 0.195, 0.295);
        vec3 skyRef = vec3(0.28, 0.42, 0.62);

        vec3 baseCol = mix(troughCol, crestCol, vCrest);
        vec3 col = mix(baseCol, skyRef, fresnel * 0.55);

        // Warm golden sun specular glints
        vec3 H = normalize(uSunDir + V);
        float spec = pow(max(dot(N, H), 0.0001), 96.0);
        col += vec3(0.95, 0.78, 0.45) * spec * 0.65;

        // Subtle bow-wave & V-wake whitewater foam around yacht (+5.5 bow to -18 astern)
        float distBow = length((vWorldPos.xz - vec2(4.6, 0.0)) * vec2(0.8, 1.6));
        float bowFoam = smoothstep(2.1, 0.5, distBow) * (0.45 + 0.35 * sin(vWorldPos.x * 3.5 - uTime * 4.5));

        float sternX = max(0.0, 4.2 - vWorldPos.x);
        float wakeSpread = 0.7 + sternX * 0.24;
        float wakeEdge = abs(abs(vWorldPos.z) - wakeSpread * 0.72);
        float vWake = smoothstep(0.65, 0.05, wakeEdge) * smoothstep(22.0, 2.0, sternX) * step(vWorldPos.x, 4.4);

        float foam = clamp(bowFoam * 0.55 + vWake * 0.42 + smoothstep(0.84, 1.0, vCrest) * 0.14, 0.0, 0.85);
        col = mix(col, vec3(0.86, 0.91, 0.96), foam);

        // Soft circular horizon fade into abyssal midnight backdrop
        float radial = length(vWorldPos.xz);
        float edgeFade = 1.0 - smoothstep(26.0, 44.0, radial);
        gl_FragColor = vec4(col, uOpacity * edgeFade);
      }
    `,
  });
}
