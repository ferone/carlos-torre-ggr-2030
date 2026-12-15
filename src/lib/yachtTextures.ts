import * as THREE from 'three';

export type LightingMood = 'dawn' | 'drydock' | 'storm';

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

export interface SailTriangleUV {
  tack: [number, number];
  head: [number, number];
  clew: [number, number];
}

export interface MoodAtmosphere {
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  sunColor: string;
  sunIntensity: number;
  sunDir: [number, number, number];
  rimColor: string;
  rimIntensity: number;
  fillIntensity: number;
  fogColor: string;
  zenithColor: string;
  horizonColor: string;
  cloudColor: string;
  cloudDensity: number;
  exposure: number;
}

export const MOOD_ATMOSPHERES: Record<LightingMood, MoodAtmosphere> = {
  dawn: {
    hemiSky: '#A6CBF5',
    hemiGround: '#10263F',
    hemiIntensity: 1.32,
    sunColor: '#FFE0AD',
    sunIntensity: 2.85,
    sunDir: [-0.62, 0.19, -0.76],
    rimColor: '#4E8AE6',
    rimIntensity: 1.45,
    fillIntensity: 1.2,
    fogColor: '#2E435A',
    zenithColor: '#0B2342',
    horizonColor: '#E7B076',
    cloudColor: '#F7DBB2',
    cloudDensity: 0.46,
    exposure: 1.14,
  },
  drydock: {
    hemiSky: '#D5E5F7',
    hemiGround: '#1A2D42',
    hemiIntensity: 1.5,
    sunColor: '#FFF7E8',
    sunIntensity: 2.5,
    sunDir: [-0.52, 0.56, -0.64],
    rimColor: '#80B1EE',
    rimIntensity: 1.3,
    fillIntensity: 1.3,
    fogColor: '#698EB5',
    zenithColor: '#16467C',
    horizonColor: '#ACC9E6',
    cloudColor: '#F7FAFF',
    cloudDensity: 0.34,
    exposure: 1.15,
  },
  storm: {
    hemiSky: '#6C8CAE',
    hemiGround: '#081320',
    hemiIntensity: 1.1,
    sunColor: '#F6BF78',
    sunIntensity: 2.15,
    sunDir: [-0.58, 0.22, -0.78],
    rimColor: '#38BDF8',
    rimIntensity: 1.8,
    fillIntensity: 0.95,
    fogColor: '#1E3145',
    zenithColor: '#07121E',
    horizonColor: '#4B667E',
    cloudColor: '#91A4B8',
    cloudDensity: 0.78,
    exposure: 1.08,
  },
};

function normalizeV3(v: [number, number, number]): THREE.Vector3 {
  return new THREE.Vector3(v[0], v[1], v[2]).normalize();
}

/** Optional tinted offscreen copy of an HTMLImageElement for crisp monochrome hull/sail branding. */
function getTintedLogoCanvas(
  img: HTMLImageElement,
  tintHex: string | null,
  targetW: number,
  targetH: number
): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = Math.max(4, Math.round(targetW));
  off.height = Math.max(4, Math.round(targetH));
  const octx = off.getContext('2d')!;
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(img, 0, 0, off.width, off.height);
  if (tintHex) {
    octx.globalCompositeOperation = 'source-in';
    octx.fillStyle = tintHex;
    octx.fillRect(0, 0, off.width, off.height);
  }
  return off;
}

/** Measures wide letter-spaced single-line uppercase string width. */
function measureSpacedText(ctx: CanvasRenderingContext2D, text: string, trackingPx: number): number {
  if (!text) return 0;
  let w = 0;
  for (let i = 0; i < text.length; i++) {
    w += ctx.measureText(text[i]).width;
    if (i < text.length - 1) w += trackingPx;
  }
  return w;
}

/** Renders uppercase typography centered at cx with generous custom letter spacing & optional thin outline. */
function drawSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  trackingPx: number,
  strokeHalo = false
) {
  const totalW = measureSpacedText(ctx, text, trackingPx);
  let cursor = cx - totalW * 0.5;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const cw = ctx.measureText(ch).width;
    if (strokeHalo) {
      ctx.strokeText(ch, cursor, y);
    }
    ctx.fillText(ch, cursor, y);
    cursor += cw + trackingPx;
  }
}

/** Fits uppercase lines with wide tracking into maxWidth, splitting 2+ word phrases cleanly if helpful. */
function layoutSailTitleLines(
  ctx: CanvasRenderingContext2D,
  label: string,
  maxWidth: number,
  maxFontPx: number,
  minFontPx: number,
  trackingRatio = 0.22
): { lines: string[]; fontSize: number; tracking: number } {
  const words = label.trim().split(/\s+/).filter(Boolean);
  let candidateLines = [label];
  if (label.length > 10 && words.length >= 2) {
    if (words.length === 2) {
      candidateLines = [words[0], words[1]];
    } else {
      const mid = Math.ceil(words.length / 2);
      candidateLines = [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
    }
  }

  for (let sz = maxFontPx; sz >= minFontPx; sz -= 3) {
    ctx.font = `800 ${sz}px "Plus Jakarta Sans", "Inter", Arial, sans-serif`;
    const tr = sz * trackingRatio;
    const fitsAll = candidateLines.every((ln) => measureSpacedText(ctx, ln, tr) <= maxWidth);
    if (fitsAll) {
      return { lines: candidateLines, fontSize: sz, tracking: tr };
    }
  }

  ctx.font = `800 ${minFontPx}px "Plus Jakarta Sans", "Inter", Arial, sans-serif`;
  return { lines: candidateLines, fontSize: minFontPx, tracking: minFontPx * (trackingRatio * 0.75) };
}

/** Computes horizontal safe interval [minX, maxX] inside a 2D pixel triangle at row yPx. */
function sailRowSpanAtY(tri: SailTriangleUV, size: number, yPx: number): [number, number] | null {
  const pts: Array<[number, number]> = [
    [tri.tack[0] * size, (1 - tri.tack[1]) * size],
    [tri.head[0] * size, (1 - tri.head[1]) * size],
    [tri.clew[0] * size, (1 - tri.clew[1]) * size],
  ];
  const xs: number[] = [];
  for (let i = 0; i < 3; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % 3];
    if ((y1 <= yPx && y2 > yPx) || (y2 <= yPx && y1 > yPx)) {
      const t = (yPx - y1) / (y2 - y1);
      xs.push(x1 + t * (x2 - x1));
    }
  }
  if (xs.length < 2) return null;
  xs.sort((a, b) => a - b);
  return [xs[0], xs[xs.length - 1]];
}

/** High-resolution tiled woven Dacron cloth normal/bump map. */
export function createDacronBumpTexture(): THREE.CanvasTexture {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, S, S);

  // Ripstop orthogonal Dacron grid weave
  for (let i = 0; i < S; i += 4) {
    ctx.fillStyle = i % 16 === 0 ? 'rgba(225,225,225,0.28)' : 'rgba(190,190,190,0.14)';
    ctx.fillRect(0, i, S, 1);
    ctx.fillRect(i, 0, 1, S);
  }
  for (let i = 2; i < S; i += 4) {
    ctx.fillStyle = 'rgba(55,55,55,0.14)';
    ctx.fillRect(0, i, S, 1);
    ctx.fillRect(i, 0, 1, S);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 9);
  return tex;
}

/** Crisp 1024x1024 weathered Burmese teak planking albedo, bump & roughness textures. */
export function createTeakDeckTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const S = 1024;
  const alb = document.createElement('canvas');
  const bmp = document.createElement('canvas');
  const rgh = document.createElement('canvas');
  alb.width = bmp.width = rgh.width = S;
  alb.height = bmp.height = rgh.height = S;

  const actx = alb.getContext('2d')!;
  const bctx = bmp.getContext('2d')!;
  const rctx = rgh.getContext('2d')!;

  const planks = 32;
  const pH = S / planks;

  for (let i = 0; i < planks; i++) {
    const shade = ((i * 11) % 7) * 5 - 15;
    const isKing = i === planks / 2 || i === planks / 2 - 1;
    const baseR = (isKing ? 142 : 160) + shade;
    const baseG = (isKing ? 96 : 112) + shade;
    const baseB = (isKing ? 55 : 68) + Math.floor(shade * 0.65);

    actx.fillStyle = `rgb(${baseR}, ${baseG}, ${baseB})`;
    actx.fillRect(0, i * pH + 3, S, pH - 4);

    // Bump & roughness: wood higher & slightly satin, caulk recessed & matte
    bctx.fillStyle = '#B8B8B8';
    bctx.fillRect(0, i * pH + 3, S, pH - 4);
    rctx.fillStyle = '#9C9C9C';
    rctx.fillRect(0, i * pH + 3, S, pH - 4);

    // Fine wood grain fibers + bung plugs
    for (let x = 0; x < S; x += 28) {
      const yOff = (x * 7 + i * 19) % Math.max(8, pH - 10);
      actx.fillStyle = 'rgba(42,24,10,0.09)';
      actx.fillRect(x, i * pH + 4 + yOff, 54, 1.5);
      bctx.fillStyle = 'rgba(135,135,135,0.45)';
      bctx.fillRect(x, i * pH + 4 + yOff, 54, 1.2);
    }

    // Black Sikaflex caulking seam
    actx.fillStyle = '#18100A';
    actx.fillRect(0, i * pH, S, 3.2);
    bctx.fillStyle = '#202020';
    bctx.fillRect(0, i * pH, S, 3.2);
    rctx.fillStyle = '#D8D8D8';
    rctx.fillRect(0, i * pH, S, 3.2);

    // Occasional plank butt-joint seam with wood bung pins
    const jointX = ((i * 293 + 110) % (S - 120)) + 60;
    actx.fillStyle = '#18100A';
    actx.fillRect(jointX, i * pH, 3, pH);
    bctx.fillStyle = '#202020';
    bctx.fillRect(jointX, i * pH, 3, pH);
    actx.fillStyle = 'rgba(55,32,16,0.55)';
    actx.beginPath();
    actx.arc(jointX - 10, i * pH + pH * 0.5, 2.2, 0, Math.PI * 2);
    actx.arc(jointX + 12, i * pH + pH * 0.5, 2.2, 0, Math.PI * 2);
    actx.fill();
  }

  const map = new THREE.CanvasTexture(alb);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3.4, 1.8);
  map.anisotropy = 16;

  const bumpMap = new THREE.CanvasTexture(bmp);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3.4, 1.8);

  const roughnessMap = new THREE.CanvasTexture(rgh);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3.4, 1.8);

  return { map, bumpMap, roughnessMap };
}

/** Rich varnished mahogany/teak grain texture pair for trim, tiller, wheel rim & bowsprit. */
export function createVarnishedWoodTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const S = 512;
  const alb = document.createElement('canvas');
  const bmp = document.createElement('canvas');
  alb.width = bmp.width = S;
  alb.height = bmp.height = S;
  const actx = alb.getContext('2d')!;
  const bctx = bmp.getContext('2d')!;

  const grad = actx.createLinearGradient(0, 0, S, 0);
  grad.addColorStop(0, '#723B1B');
  grad.addColorStop(0.5, '#8E4E26');
  grad.addColorStop(1, '#683416');
  actx.fillStyle = grad;
  actx.fillRect(0, 0, S, S);

  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 160; i++) {
    const y = (i / 160) * S;
    actx.strokeStyle = i % 3 === 0 ? 'rgba(35,14,4,0.22)' : 'rgba(220,145,82,0.12)';
    actx.lineWidth = 1.4 + (i % 3);
    actx.beginPath();
    actx.moveTo(0, y);
    actx.bezierCurveTo(S * 0.3, y + Math.sin(i) * 8, S * 0.7, y - Math.cos(i) * 8, S, y);
    actx.stroke();

    bctx.strokeStyle = i % 2 === 0 ? 'rgba(130,130,130,0.4)' : 'rgba(70,70,70,0.3)';
    bctx.lineWidth = 1.2;
    bctx.beginPath();
    bctx.moveTo(0, y);
    bctx.lineTo(S, y);
    bctx.stroke();
  }

  const map = new THREE.CanvasTexture(alb);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bmp);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/** Fine molded diamond non-skid grip texture for coachroof top. */
export function createNonSkidBumpTexture(): THREE.CanvasTexture {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#707070';
  ctx.fillRect(0, 0, S, S);

  ctx.strokeStyle = '#C8C8C8';
  ctx.lineWidth = 1.6;
  const step = 12;
  for (let x = -S; x < S * 2; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + S, S);
    ctx.moveTo(x + S, 0);
    ctx.lineTo(x, S);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 4);
  return tex;
}

/**
 * 2048x1024 High-Detail Interior Hull Texture:
 * - Upper topsides: varnished teak hull ceiling battens
 * - Middle flank: hand-laid woven glass roving fiberglass texture + ring frame shadows
 * - Lower bilge sump: satin grey bilge coat
 */
export function createHullInteriorTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const W = 2048;
  const H = 1024;
  const alb = document.createElement('canvas');
  const bmp = document.createElement('canvas');
  alb.width = bmp.width = W;
  alb.height = bmp.height = H;
  const actx = alb.getContext('2d')!;
  const bctx = bmp.getContext('2d')!;

  // Base hand-laid cream-grey gelcoat/roving laminate
  const bg = actx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0.0, '#6F4222'); // Upper sheer teak ceiling battens zone (y 0..270)
  bg.addColorStop(0.26, '#D6D0C4'); // Transition to hull roving fiberglass
  bg.addColorStop(0.68, '#B8BDC4'); // Woven fiberglass laminate mid-bilge
  bg.addColorStop(1.0, '#29323E'); // Bilge sump coating
  actx.fillStyle = bg;
  actx.fillRect(0, 0, W, H);

  bctx.fillStyle = '#828282';
  bctx.fillRect(0, 0, W, H);

  // Upper Teak Ceiling Battens (y 18..255)
  for (let y = 16; y < 252; y += 26) {
    const varTone = ((y * 7) % 15) - 7;
    actx.fillStyle = `rgb(${152 + varTone}, ${94 + varTone}, ${50 + Math.floor(varTone * 0.5)})`;
    actx.fillRect(0, y, W, 20);
    actx.fillStyle = 'rgba(28, 15, 7, 0.48)';
    actx.fillRect(0, y + 20, W, 6);

    bctx.fillStyle = '#C2C2C2';
    bctx.fillRect(0, y, W, 20);
    bctx.fillStyle = '#383838';
    bctx.fillRect(0, y + 20, W, 6);
  }

  // Bi-axial woven fiberglass roving crosshatch over mid & lower laminate (y 260..920)
  actx.strokeStyle = 'rgba(65, 75, 88, 0.14)';
  actx.lineWidth = 2;
  bctx.strokeStyle = 'rgba(205, 205, 205, 0.34)';
  bctx.lineWidth = 2;
  for (let x = 0; x < W; x += 18) {
    actx.beginPath();
    actx.moveTo(x, 260);
    actx.lineTo(x, 960);
    actx.stroke();
    bctx.beginPath();
    bctx.moveTo(x, 260);
    bctx.lineTo(x, 960);
    bctx.stroke();
  }
  for (let y = 264; y < 960; y += 16) {
    actx.beginPath();
    actx.moveTo(0, y);
    actx.lineTo(W, y);
    actx.stroke();
    bctx.beginPath();
    bctx.moveTo(0, y);
    bctx.lineTo(W, y);
    bctx.stroke();
  }

  // Longitudinal hull stringers & structural bonding fillets
  [360, 520, 680].forEach((sy) => {
    actx.fillStyle = 'rgba(72, 82, 94, 0.48)';
    actx.fillRect(0, sy, W, 14);
    actx.fillStyle = 'rgba(255,255,255,0.28)';
    actx.fillRect(0, sy - 3, W, 3);
    bctx.fillStyle = '#DCDCDC';
    bctx.fillRect(0, sy, W, 14);
  });

  // Subtle station frame shadows aligning with 3D ribs
  for (let fx = 128; fx < W; fx += 192) {
    actx.fillStyle = 'rgba(35, 42, 52, 0.25)';
    actx.fillRect(fx, 10, 16, H - 20);
  }

  const map = new THREE.CanvasTexture(alb);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;

  const bumpMap = new THREE.CanvasTexture(bmp);
  bumpMap.anisotropy = 8;

  return { map, bumpMap };
}

/** 512x512 HD Compass Rose Card texture for cockpit binnacle. */
export function createCompassCardTexture(): THREE.CanvasTexture {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d')!;
  const cx = S / 2;
  const cy = S / 2;

  ctx.fillStyle = '#F7F3E8';
  ctx.beginPath();
  ctx.arc(cx, cy, 248, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#0B1D36';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 224, 0, Math.PI * 2);
  ctx.stroke();

  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const isMajor = deg % 30 === 0;
    const isMid = deg % 15 === 0;
    const rOuter = 220;
    const rInner = isMajor ? 182 : isMid ? 196 : 206;
    ctx.strokeStyle = deg === 0 ? '#C8102E' : '#0B1D36';
    ctx.lineWidth = isMajor ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.sin(rad) * rInner, cy - Math.cos(rad) * rInner);
    ctx.lineTo(cx + Math.sin(rad) * rOuter, cy - Math.cos(rad) * rOuter);
    ctx.stroke();
  }

  // Central star & lubber marks
  ctx.fillStyle = '#C8102E';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 135);
  ctx.lineTo(cx + 22, cy);
  ctx.lineTo(cx - 22, cy);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0B1D36';
  ctx.beginPath();
  ctx.moveTo(cx, cy + 135);
  ctx.lineTo(cx + 22, cy);
  ctx.lineTo(cx - 22, cy);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#D4A253';
  ctx.beginPath();
  ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 2048x512 HD Gloss Awlgrip Exterior Hull Finish + Double Cove Stripe + Sharp Spaced Livery. */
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

  const WATERLINE_Y = Math.round((1 - 0.43) * H); // 292 px
  const COVE_Y = Math.round((1 - 0.945) * H); // 28 px

  const hullGrad = ctx.createLinearGradient(0, 0, 0, WATERLINE_Y);
  hullGrad.addColorStop(0, hullHex);
  hullGrad.addColorStop(0.74, hullHex);
  hullGrad.addColorStop(1, '#040912');
  ctx.fillStyle = hullGrad;
  ctx.fillRect(0, 0, W, WATERLINE_Y);

  // Subtle vertical plank/fairing specular sheen variation
  ctx.fillStyle = 'rgba(255,255,255,0.018)';
  for (let x = 0; x < W; x += 64) {
    ctx.fillRect(x, 0, 32, WATERLINE_Y);
  }

  // Crisp double white/gold boot-top
  ctx.fillStyle = '#F4F1EA';
  ctx.fillRect(0, WATERLINE_Y - 14, W, 11);
  ctx.fillStyle = coveHex;
  ctx.fillRect(0, WATERLINE_Y - 22, W, 4);

  // Copper anti-fouling underwater body & deep lead keel shoe
  ctx.fillStyle = '#56151B';
  ctx.fillRect(0, WATERLINE_Y, W, H - WATERLINE_Y);
  ctx.fillStyle = '#310B0F';
  ctx.fillRect(0, H - 105, W, 105);

  // Classic double gold cove stripe near sheerline
  ctx.fillStyle = coveHex;
  ctx.fillRect(0, COVE_Y, W, 7);
  ctx.fillRect(0, COVE_Y + 11, W, 2.5);

  // Bold Spaced Title Hull Livery positioned high & crisp on topsides
  const label = (brandName.trim() || 'MINNEHAHA EUSKADI').toUpperCase().slice(0, 24);
  const centerX = W * 0.54;
  const bandCenterY = Math.round(COVE_Y + (WATERLINE_Y - COVE_Y) * 0.44);

  ctx.save();
  ctx.translate(centerX, bandCenterY);
  ctx.scale(1.0, 1.32); // Compensate hull girth-to-length UV aspect ratio
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 10;

  let textCenterX = 0;
  let drawW = 0;
  let drawH = 0;
  let logoCanvas: HTMLCanvasElement | null = null;

  if (logoImg && logoImg.naturalWidth > 0) {
    const aspect = logoImg.naturalWidth / Math.max(1, logoImg.naturalHeight);
    const maxH = 162 * options.scale;
    const maxW = 280 * options.scale;
    drawW = maxH * aspect;
    drawH = maxH;
    if (drawW > maxW) {
      drawW = maxW;
      drawH = maxW / aspect;
    }
    logoCanvas = getTintedLogoCanvas(
      logoImg,
      options.hullTone === 'white' ? '#F4F1EA' : null,
      drawW * 2,
      drawH * 2
    );
  }

  let fontSize = logoCanvas && options.showNameWithLogo ? 76 : 84;
  let tracking = 7;
  while (fontSize > 42) {
    ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", Arial, sans-serif`;
    const maxW = logoCanvas ? 660 : 800;
    if (measureSpacedText(ctx, label, tracking) <= maxW) break;
    fontSize -= 4;
    tracking = Math.max(3, tracking - 0.5);
  }

  if (logoCanvas && options.showNameWithLogo) {
    const gap = 38;
    const textW = measureSpacedText(ctx, label, tracking);
    const leftEdge = -(drawW + gap + textW) * 0.5;
    ctx.drawImage(logoCanvas, leftEdge, -drawH * 0.5, drawW, drawH);

    textCenterX = leftEdge + drawW + gap + textW * 0.5;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = 'rgba(4, 11, 20, 0.85)';
    ctx.lineWidth = 4;
    drawSpacedText(ctx, label, textCenterX, -18, tracking, true);

    ctx.fillStyle = '#F0C97E';
    ctx.font = '700 27px "JetBrains Mono", monospace';
    drawSpacedText(ctx, 'CARLOS TORRE · GGR 2030', textCenterX, 36, 4);
  } else if (logoCanvas) {
    ctx.drawImage(logoCanvas, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = 'rgba(4, 11, 20, 0.85)';
    ctx.lineWidth = 4;
    drawSpacedText(ctx, label, 0, -18, tracking, true);
    ctx.fillStyle = '#F0C97E';
    ctx.font = '700 27px "JetBrains Mono", monospace';
    drawSpacedText(ctx, 'CARLOS TORRE · GOLDEN GLOBE RACE 2030', 0, 36, 4);
  }

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

/**
 * 2048x2048 Undistorted Isotropic Planar Mainsail Texture:
 * Uses exact projected triangle vertices (triUV) so logo, wide-spaced text, seams,
 * corner patches, and batten pockets NEVER suffer triangular UV squeeze on either side!
 */
export function createSailBrandingTexture(
  brandName: string,
  accentHex: string,
  triUV: SailTriangleUV,
  logoImg?: HTMLImageElement | null,
  options: LogoRenderOptions = DEFAULT_LOGO_OPTIONS
): THREE.CanvasTexture {
  const S = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  const tk: [number, number] = [triUV.tack[0] * S, (1 - triUV.tack[1]) * S];
  const hd: [number, number] = [triUV.head[0] * S, (1 - triUV.head[1]) * S];
  const cw: [number, number] = [triUV.clew[0] * S, (1 - triUV.clew[1]) * S];

  // Warm ocean Dacron sail base fill
  const grad = ctx.createLinearGradient(0, hd[1], 0, tk[1]);
  grad.addColorStop(0, '#F6F1E5');
  grad.addColorStop(0.55, '#EFE7D6');
  grad.addColorStop(1, '#E5DAC4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  // Horizontal crosscut panel seams + subtle zigzag stitch marks
  const footY = Math.max(tk[1], cw[1]);
  const topY = hd[1];
  for (let y = topY + 120; y < footY; y += 165) {
    ctx.strokeStyle = 'rgba(72, 58, 42, 0.22)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(S, y);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(90, 74, 54, 0.15)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let sx = 40; sx < S - 40; sx += 26) {
      ctx.moveTo(sx, y - 4);
      ctx.lineTo(sx + 13, y + 4);
      ctx.lineTo(sx + 26, y - 4);
    }
    ctx.stroke();
  }

  // Radial radial-load corner reinforcement patches at head, tack, clew
  [hd, tk, cw].forEach(([px, py]) => {
    const rPatch = ctx.createRadialGradient(px, py, 10, px, py, 185);
    rPatch.addColorStop(0, 'rgba(182, 148, 92, 0.34)');
    rPatch.addColorStop(1, 'rgba(182, 148, 92, 0)');
    ctx.fillStyle = rPatch;
    ctx.beginPath();
    ctx.arc(px, py, 185, 0, Math.PI * 2);
    ctx.fill();
  });

  // Batten pockets running inward along the true Leech edge (cw <-> hd)
  const leechVecX = cw[0] - hd[0];
  const leechVecY = cw[1] - hd[1];
  const inwardDirX = Math.sign(tk[0] - (hd[0] + cw[0]) * 0.5) || 1;
  [0.24, 0.44, 0.64, 0.82].forEach((tLeech) => {
    const bx = hd[0] + leechVecX * tLeech;
    const by = hd[1] + leechVecY * tLeech;
    ctx.save();
    ctx.translate(bx, by);
    ctx.fillStyle = 'rgba(212, 162, 83, 0.28)';
    ctx.fillRect(inwardDirX > 0 ? -12 : -220, -9, 232, 18);
    ctx.strokeStyle = 'rgba(130, 98, 48, 0.4)';
    ctx.lineWidth = 2;
    ctx.strokeRect(inwardDirX > 0 ? -12 : -220, -9, 232, 18);
    ctx.restore();
  });

  // Two storm reefing bands near the foot with bronze cringles
  [0.77, 0.89].forEach((vBand) => {
    const ry = topY + (footY - topY) * vBand;
    const span = sailRowSpanAtY(triUV, S, ry);
    if (!span) return;
    ctx.strokeStyle = 'rgba(180, 130, 56, 0.42)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(span[0], ry);
    ctx.lineTo(span[1], ry);
    ctx.stroke();

    for (let rx = span[0] + 70; rx < span[1] - 60; rx += 140) {
      ctx.fillStyle = '#B8893A';
      ctx.beginPath();
      ctx.arc(rx, ry, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3D2B14';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  });

  // Undistorted, Wide-Spaced LARGE Sail Branding Inside Wide Lower-Mid Triangle Belly
  const label = (brandName.trim() || 'MINNEHAHA EUSKADI').toUpperCase().slice(0, 24);
  const sailH = footY - topY;
  const emblemY = topY + sailH * 0.555;
  const textZoneY = topY + sailH * 0.725;

  const spanAtText = sailRowSpanAtY(triUV, S, textZoneY) || [S * 0.28, S * 0.72];
  const safeTextW = (spanAtText[1] - spanAtText[0]) * 0.72;
  const safeTextCX = (spanAtText[0] + spanAtText[1]) * 0.5 + inwardDirX * safeTextW * 0.05;

  const spanAtEmblem = sailRowSpanAtY(triUV, S, emblemY) || spanAtText;
  const safeEmblemW = (spanAtEmblem[1] - spanAtEmblem[0]) * 0.62;
  const safeEmblemCX = (spanAtEmblem[0] + spanAtEmblem[1]) * 0.5 + inwardDirX * safeEmblemW * 0.04;

  ctx.save();
  if (logoImg && logoImg.naturalWidth > 0) {
    const aspect = logoImg.naturalWidth / Math.max(1, logoImg.naturalHeight);
    const maxEmblemH = Math.min(235 * options.scale, safeEmblemW * 0.76);
    const maxEmblemW = Math.min(340 * options.scale, safeEmblemW);
    let drawW = maxEmblemH * aspect;
    let drawH = maxEmblemH;
    if (drawW > maxEmblemW) {
      drawW = maxEmblemW;
      drawH = maxEmblemW / aspect;
    }

    const sailLogoCanvas = getTintedLogoCanvas(
      logoImg,
      options.sailTone === 'navy' ? '#081424' : null,
      drawW * 2,
      drawH * 2
    );

    const drawY = options.showNameWithLogo
      ? emblemY - drawH * 0.52
      : (emblemY + textZoneY) * 0.5 - drawH * 0.5;
    ctx.drawImage(sailLogoCanvas, safeEmblemCX - drawW * 0.5, drawY, drawW, drawH);

    if (options.showNameWithLogo) {
      const layout = layoutSailTitleLines(ctx, label, safeTextW, 70, 36, 0.19);
      ctx.font = `800 ${layout.fontSize}px "Plus Jakarta Sans", "Inter", Arial, sans-serif`;
      ctx.fillStyle = '#071324';
      ctx.strokeStyle = 'rgba(248, 244, 236, 0.8)';
      ctx.lineWidth = 6;
      ctx.lineJoin = 'round';

      const lineStep = layout.fontSize * 1.18;
      const startY =
        layout.lines.length === 1 ? textZoneY - 12 : textZoneY - lineStep * 0.52;

      layout.lines.forEach((ln, idx) => {
        drawSpacedText(ctx, ln, safeTextCX, startY + idx * lineStep, layout.tracking, true);
      });

      const ruleY = startY + layout.lines.length * lineStep - 12;
      const ruleW = Math.min(safeTextW * 0.88, 360);
      ctx.fillStyle = accentHex;
      ctx.fillRect(safeTextCX - ruleW * 0.5, ruleY, ruleW, 7);

      ctx.fillStyle = '#1E293B';
      ctx.font = '700 26px "JetBrains Mono", monospace';
      drawSpacedText(ctx, 'GGR 2030 · EUSKADI', safeTextCX, ruleY + 34, 6);
    }
  } else {
    const midY = (emblemY + textZoneY) * 0.52;
    const spanMid = sailRowSpanAtY(triUV, S, midY) || spanAtText;
    const midCX = (spanMid[0] + spanMid[1]) * 0.5;
    const midW = (spanMid[1] - spanMid[0]) * 0.78;
    const layout = layoutSailTitleLines(ctx, label, midW, 78, 40, 0.19);

    ctx.font = `800 ${layout.fontSize}px "Plus Jakarta Sans", "Inter", Arial, sans-serif`;
    ctx.fillStyle = '#071324';
    ctx.strokeStyle = 'rgba(248, 244, 236, 0.8)';
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';

    const lineStep = layout.fontSize * 1.18;
    const startY = layout.lines.length === 1 ? midY : midY - lineStep * 0.45;
    layout.lines.forEach((ln, idx) => {
      drawSpacedText(ctx, ln, midCX, startY + idx * lineStep, layout.tracking, true);
    });

    const ruleY = startY + layout.lines.length * lineStep - 8;
    const ruleW = Math.min(midW * 0.85, 360);
    ctx.fillStyle = accentHex;
    ctx.fillRect(midCX - ruleW * 0.5, ruleY, ruleW, 8);

    ctx.fillStyle = '#1E293B';
    ctx.font = '700 28px "JetBrains Mono", monospace';
    drawSpacedText(ctx, 'GGR 2030 · EUSKADI', midCX, ruleY + 38, 6);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

/**
 * 2048x2048 Undistorted Dual-Faced Yankee Genoa Texture:
 * Features heavy Dacron panel seams, deep navy/gold sacrificial UV leech/foot trim,
 * corner patches, and a LARGE centered secondary emblem (default: Basque Ikurriña!).
 */
export function createGenoaBrandingTexture(
  accentHex: string,
  triUV: SailTriangleUV,
  genoaLogoImg?: HTMLImageElement | null,
  logoScale = 1.0
): THREE.CanvasTexture {
  const S = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  const tk: [number, number] = [triUV.tack[0] * S, (1 - triUV.tack[1]) * S];
  const hd: [number, number] = [triUV.head[0] * S, (1 - triUV.head[1]) * S];
  const cw: [number, number] = [triUV.clew[0] * S, (1 - triUV.clew[1]) * S];

  const grad = ctx.createLinearGradient(0, hd[1], 0, Math.max(tk[1], cw[1]));
  grad.addColorStop(0, '#F5EFE2');
  grad.addColorStop(0.6, '#ECE3CF');
  grad.addColorStop(1, '#E0D5BE');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  // Diagonal mitered genoa seam lines
  const footY = Math.max(tk[1], cw[1]);
  const topY = hd[1];
  for (let y = topY + 130; y < footY; y += 155) {
    ctx.strokeStyle = 'rgba(72, 58, 42, 0.2)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(S, y);
    ctx.stroke();
  }

  // Deep Navy & Gold Sacrificial UV strip along Genoa Leech & Foot (hallmark of ocean offshore jibs!)
  ctx.save();
  ctx.strokeStyle = '#0D2340';
  ctx.lineWidth = 34;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hd[0], hd[1]);
  ctx.lineTo(cw[0], cw[1]);
  ctx.lineTo(tk[0], tk[1]);
  ctx.stroke();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(hd[0], hd[1]);
  ctx.lineTo(cw[0], cw[1]);
  ctx.lineTo(tk[0], tk[1]);
  ctx.stroke();
  ctx.restore();

  // Large Undistorted Secondary Emblem (e.g. Basque Country Ikurriña) centered in wide lower-mid Genoa belly
  if (genoaLogoImg && genoaLogoImg.naturalWidth > 0) {
    const genoaH = footY - topY;
    const emblemY = topY + genoaH * 0.67;
    const span = sailRowSpanAtY(triUV, S, emblemY) || [S * 0.3, S * 0.7];
    const safeCX = (span[0] + span[1]) * 0.5;
    const safeW = (span[1] - span[0]) * 0.68;

    const aspect = genoaLogoImg.naturalWidth / Math.max(1, genoaLogoImg.naturalHeight);
    const maxDim = Math.min(390 * logoScale, safeW);
    let drawW = maxDim * aspect;
    let drawH = maxDim;
    if (drawW > safeW) {
      drawW = safeW;
      drawH = safeW / aspect;
    }

    ctx.save();
    ctx.shadowColor = 'rgba(8, 20, 36, 0.25)';
    ctx.shadowBlur = 18;
    ctx.drawImage(genoaLogoImg, safeCX - drawW * 0.5, emblemY - drawH * 0.5, drawW, drawH);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

/** 1024x1024 Plain stitched ocean Dacron texture for Cutter Staysail & Mizzen. */
export function createPlainDacronTexture(): THREE.CanvasTexture {
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, S, S);
  grad.addColorStop(0, '#F4EFE3');
  grad.addColorStop(1, '#E4D9C4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  ctx.strokeStyle = 'rgba(72, 58, 42, 0.2)';
  ctx.lineWidth = 2;
  for (let y = 84; y < S; y += 96) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(S, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Generates PMREM Equirectangular Reflection Map synced to the active Sky Mood (Dawn, Drydock, Storm)
 * so glossy hull clearcoat, bronze fittings, stainless stanchions & compass glass reflect real sky + sun.
 */
export function createMoodEnvTexture(
  renderer: THREE.WebGLRenderer,
  mood: LightingMood
): THREE.Texture {
  const atm = MOOD_ATMOSPHERES[mood];
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, atm.zenithColor);
  grad.addColorStop(0.36, atm.fogColor);
  grad.addColorStop(0.5, atm.horizonColor);
  grad.addColorStop(0.55, '#092239');
  grad.addColorStop(1.0, '#030A14');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Reflect sun glow at azimuth corresponding to mood's sunDir
  const sunU = (Math.atan2(atm.sunDir[2], atm.sunDir[0]) / (Math.PI * 2) + 1) % 1;
  const sunX = sunU * 512;
  const sunY = (0.5 - atm.sunDir[1] * 0.45) * 256;
  const sun = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 90);
  sun.addColorStop(0, atm.sunColor);
  sun.addColorStop(0.35, 'rgba(255, 224, 165, 0.35)');
  sun.addColorStop(1, 'rgba(255, 224, 165, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(sunX - 95, sunY - 95, 190, 190);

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
 * Creates a full 360-degree atmospheric Rayleigh/Mie Sky Dome Mesh with glowing sun disc,
 * horizon haze, and animated multi-octave procedural ocean clouds.
 * Strictly guards all pow() bases to avoid NaN on real GPUs.
 */
export function createSkyDomeMesh(): { mesh: THREE.Mesh; material: THREE.ShaderMaterial } {
  const atm = MOOD_ATMOSPHERES.dawn;
  const geom = new THREE.SphereGeometry(420, 48, 32);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uSunDir: { value: normalizeV3(atm.sunDir) },
      uZenithColor: { value: new THREE.Color(atm.zenithColor) },
      uHorizonColor: { value: new THREE.Color(atm.horizonColor) },
      uSunColor: { value: new THREE.Color(atm.sunColor) },
      uCloudColor: { value: new THREE.Color(atm.cloudColor) },
      uCloudDensity: { value: atm.cloudDensity },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = position;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uSunDir;
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform vec3 uCloudColor;
      uniform float uCloudDensity;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbmCloud(vec2 p) {
        float v = 0.0;
        float amp = 0.5;
        for (int i = 0; i < 4; i++) {
          v += amp * noise2D(p);
          p = p * 2.07 + vec2(13.1, 7.7);
          amp *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);
        float horizonCurve = pow(max(1.0 - h, 0.0001), 2.8);
        vec3 skyCol = mix(uZenithColor, uHorizonColor, horizonCurve);

        // Mie forward solar glow & bright crisp solar disc
        float sunDot = clamp(dot(dir, normalize(uSunDir)), 0.0, 1.0);
        float sunHalo = pow(max(sunDot, 0.0001), 9.0) * 0.55 + pow(max(sunDot, 0.0001), 42.0) * 0.45;
        float sunDisc = smoothstep(0.9986, 0.9994, sunDot);
        skyCol += uSunColor * (sunHalo * 0.65 + sunDisc * 1.45);

        // Volumetric projected horizontal cloud plane above horizon
        float skyMask = smoothstep(0.015, 0.22, dir.y);
        if (skyMask > 0.001) {
          vec2 cloudUv = dir.xz / max(dir.y + 0.14, 0.14) * 0.72 + vec2(uTime * 0.008, uTime * 0.004);
          float n = fbmCloud(cloudUv);
          float cloudAlpha = smoothstep(0.66 - uCloudDensity * 0.34, 0.92 - uCloudDensity * 0.22, n) * skyMask;
          float sunEdgeLight = pow(max(sunDot, 0.0001), 4.0) * 0.75 + 0.25;
          vec3 cloudLit = mix(uZenithColor * 1.25 + vec3(0.08), uCloudColor, sunEdgeLight);
          skyCol = mix(skyCol, cloudLit, cloudAlpha * (0.58 + uCloudDensity * 0.24));
        }

        // Seamless horizon haze band locking exact horizon color into ocean far-edge
        float lowBlend = 1.0 - smoothstep(-0.02, 0.055, dir.y);
        skyCol = mix(skyCol, uHorizonColor, lowBlend * 0.85);

        gl_FragColor = vec4(skyCol, uOpacity);
      }
    `,
  });

  const mesh = new THREE.Mesh(geom, material);
  mesh.renderOrder = -10;
  return { mesh, material };
}

/**
 * Infinite-Horizon 6-Wave Gerstner Ocean Shader with animated capillary normal perturbation,
 * true Fresnel sky reflection, sparkling sun-path reflections, subsurface wave crest scatter,
 * and dynamic bow/V-wake whitewater foam.
 */
export function createOceanShaderMaterial(): THREE.ShaderMaterial {
  const atm = MOOD_ATMOSPHERES.dawn;
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uSunDir: { value: normalizeV3(atm.sunDir) },
      uZenithColor: { value: new THREE.Color(atm.zenithColor) },
      uHorizonColor: { value: new THREE.Color(atm.horizonColor) },
      uSunColor: { value: new THREE.Color(atm.sunColor) },
    },
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vCrest;

      void gerstnerWave(
        vec2 posXZ, vec2 dir, float steep, float wl, float speedScale,
        inout vec3 disp, inout vec3 tangentSum, inout vec3 binormalSum
      ) {
        float k = 6.2831853 / wl;
        float c = sqrt(9.81 / k) * speedScale;
        vec2 d = normalize(dir);
        float f = k * (dot(d, posXZ) - c * uTime);
        float a = steep / k;
        float cosF = cos(f);
        float sinF = sin(f);

        disp.x += d.x * (a * cosF);
        disp.y += a * sinF;
        disp.z += d.y * (a * cosF);

        float wa = k * a;
        tangentSum += vec3(-d.x * d.x * (steep * sinF), d.x * (steep * cosF), -d.x * d.y * (steep * sinF));
        binormalSum += vec3(-d.x * d.y * (steep * sinF), d.y * (steep * cosF), -d.y * d.y * (steep * sinF));
      }

      void main() {
        vec3 pos = position;
        float radial = length(pos.xz);
        float nearAtten = smoothstep(340.0, 55.0, radial);

        vec3 disp = vec3(0.0);
        vec3 tang = vec3(1.0, 0.0, 0.0);
        vec3 bino = vec3(0.0, 0.0, 1.0);

        gerstnerWave(pos.xz, vec2(0.92, 0.38), 0.14 * nearAtten, 24.0, 0.55, disp, tang, bino);
        gerstnerWave(pos.xz, vec2(0.75, -0.66), 0.11 * nearAtten, 14.5, 0.65, disp, tang, bino);
        gerstnerWave(pos.xz, vec2(0.32, 0.94), 0.08 * nearAtten, 8.2, 0.72, disp, tang, bino);
        gerstnerWave(pos.xz, vec2(-0.55, 0.83), 0.05 * nearAtten, 4.9, 0.8, disp, tang, bino);

        pos += disp;
        vNormal = normalize(cross(bino, tang));
        vCrest = clamp((disp.y + 0.38) / 0.88, 0.0, 1.0);

        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uSunDir;
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vCrest;

      float oceanHash(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }

      float oceanNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = oceanHash(i);
        float b = oceanHash(i + vec2(1.0, 0.0));
        float c = oceanHash(i + vec2(0.0, 1.0));
        float d = oceanHash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbmFoam(vec2 p) {
        float v = 0.0;
        float amp = 0.52;
        for (int i = 0; i < 3; i++) {
          v += amp * oceanNoise(p);
          p = mat2(1.6, -1.2, 1.2, 1.6) * p + vec2(5.2, 1.3);
          amp *= 0.48;
        }
        return v;
      }

      void main() {
        vec3 V = normalize(cameraPosition - vWorldPos);
        float radial = length(vWorldPos.xz);

        // Multi-scale animated capillary ripple detail faded smoothly past 90m so no aliasing shimmer
        float detailFade = 1.0 - smoothstep(22.0, 130.0, radial);
        float rx = sin(vWorldPos.x * 2.1 + uTime * 2.4) * 0.09
                 + cos((vWorldPos.x * 1.6 - vWorldPos.z * 1.9) + uTime * 3.1) * 0.06
                 + sin(vWorldPos.x * 5.2 + vWorldPos.z * 3.7 - uTime * 4.2) * 0.035;
        float rz = cos(vWorldPos.z * 2.3 - uTime * 2.1) * 0.09
                 + sin((vWorldPos.x * 1.8 + vWorldPos.z * 2.4) - uTime * 2.9) * 0.06
                 + cos(vWorldPos.z * 5.6 - vWorldPos.x * 3.3 + uTime * 3.8) * 0.035;

        vec3 N = normalize(vNormal + vec3(rx, 0.0, rz) * detailFade);

        // Schlick Fresnel sky reflection
        float NoV = max(dot(N, V), 0.0);
        float fresnel = 0.03 + 0.97 * pow(max(1.0 - NoV, 0.0001), 4.8);

        vec3 R = reflect(-V, N);
        float rElev = clamp(R.y, 0.0, 1.0);
        vec3 skyRef = mix(uHorizonColor, uZenithColor, pow(max(rElev, 0.0001), 0.65));

        // Deep Atlantic trough -> luminous emerald-teal crest watercolor + subsurface scatter
        vec3 deepTrough = vec3(0.012, 0.055, 0.115);
        vec3 midWater = vec3(0.025, 0.135, 0.215);
        vec3 sssCrest = vec3(0.04, 0.34, 0.38);

        vec3 S = normalize(uSunDir);
        float sssFactor = pow(max(dot(V, -S + N * 0.42), 0.0001), 3.0) * vCrest;
        vec3 waterCol = mix(deepTrough, midWater, vCrest);
        waterCol += sssCrest * sssFactor * 0.72;

        vec3 col = mix(waterCol, skyRef, fresnel * 0.82);

        // Sparkling golden sun-path reflections (razor glitter + broad solar shimmer)
        vec3 H = normalize(S + V);
        float NoH = max(dot(N, H), 0.0);
        float tightGlint = pow(max(NoH, 0.0001), 240.0) * 1.95;
        float broadSheen = pow(max(NoH, 0.0001), 24.0) * 0.32;
        col += uSunColor * (tightGlint + broadSheen) * (0.45 + 0.55 * detailFade);

        // Organic multi-octave ocean foam breakup (zero grid artifacts)
        float foamNoise = fbmFoam(vWorldPos.xz * 1.15 - vec2(uTime * 0.65, uTime * 0.22));
        float foamBreakup = smoothstep(0.32, 0.78, foamNoise);

        float distBow = length((vWorldPos.xz - vec2(4.65, 0.0)) * vec2(1.05, 2.2));
        float bowFoam = smoothstep(1.35, 0.22, distBow) * (0.28 + 0.72 * foamBreakup);

        float sternX = max(0.0, 4.1 - vWorldPos.x);
        float wakeSpread = 0.68 + sternX * 0.21;
        float wakeEdge = abs(abs(vWorldPos.z) - wakeSpread * 0.68);
        float vWake = smoothstep(0.42, 0.02, wakeEdge) * smoothstep(20.0, 1.6, sternX) * step(vWorldPos.x, 4.2) * foamBreakup;

        float sideDist = abs(vWorldPos.z) - (1.42 * smoothstep(-4.8, 0.5, vWorldPos.x) * smoothstep(5.1, 1.0, vWorldPos.x));
        float collar = smoothstep(0.28, 0.0, abs(sideDist)) * step(-4.8, vWorldPos.x) * step(vWorldPos.x, 4.8) * (0.2 + 0.65 * foamBreakup);

        float crestCap = smoothstep(0.84, 0.99, vCrest) * smoothstep(0.48, 0.85, foamNoise) * 0.36;
        float foam = clamp(bowFoam * 0.62 + vWake * 0.52 + collar * 0.55 + crestCap, 0.0, 0.85);
        vec3 foamTint = mix(vec3(0.88, 0.93, 0.98), uSunColor * 0.24 + vec3(0.84), 0.32);
        col = mix(col, foamTint, foam);

        // Lock far-edge smoothly into exact sky dome horizon color!
        float horizonFade = smoothstep(95.0, 355.0, radial);
        col = mix(col, uHorizonColor, horizonFade);

        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  });
}
