import { surface, type BrandImage, type Ink, type Surface } from './surface';
import * as THREE from 'three';
import { DEFAULT_LOGO_OPTIONS, type LogoRenderOptions, type SailTriangleUV } from './types';
import { WATERLINE_V } from './hull';

/**
 * Generates a realistic weathered teak-plank deck texture with black caulking and subtle wood grain.
 */
export function createTeakDeckTexture(detail = true): THREE.CanvasTexture {
  const canvas = surface();
  canvas.width = detail ? 2048 : 1024;
  canvas.height = detail ? 1024 : 512;
  const ctx = canvas.getContext('2d') as Ink;
  ctx.scale(canvas.width / 512, canvas.height / 512);

  ctx.fillStyle = '#9D6E42';
  ctx.fillRect(0, 0, 512, 512);

  const planks = 32;
  const plankH = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const shade = ((i * 7) % 5) * 5 - 10;
    ctx.fillStyle = `rgb(${171 + shade}, ${128 + shade}, ${87 + Math.floor(shade * 0.6)})`;
    ctx.fillRect(0, i * plankH + 0.45, 512, plankH - 0.9);
    ctx.fillStyle = '#382A20';
    ctx.fillRect(0, i * plankH, 512, 1.1);
  }

  // Grain, caulk joints and aligned wooden plugs. The grain is seeded to
  // keep it still between render passes and between assembly film frames.
  let seed = 193;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < planks; i++) {
    const join = Math.round(((i * 197 + 38) % 480) + 16);
    ctx.fillStyle = '#49382d';
    ctx.fillRect(join, i * plankH, 1.15, plankH);
    for (const dx of [-5, 5])
      for (const dy of [4, 12]) {
        ctx.beginPath();
        ctx.arc(join + dx, i * plankH + dy, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    for (let j = 0; j < 150; j++) {
      const x = rand() * 512,
        y = (i + rand()) * plankH;
      ctx.strokeStyle = rand() < 0.49 ? 'rgba(75,35,9,.16)' : 'rgba(255,230,177,.17)';
      ctx.lineWidth = 0.25 + rand() * 0.45;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 28, y + rand() - 0.5, x + 15 + rand() * 96, y + rand() - 0.5);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1.6);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Subtle longitudinal grain for varnished cockpit furniture and companionway.
export function createTimberTexture() {
  const panel = surface();
  panel.width = 1024;
  panel.height = 256;
  const ctx = panel.getContext('2d') as Ink;
  ctx.fillStyle = '#efe6d9';
  ctx.fillRect(0, 0, 1024, 256);
  let seed = 2137;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 790; i++) {
    const y = random() * 270 - 7;
    const k = random();
    const bend = Math.sin(y * 0.08) * 3;
    ctx.lineWidth = k > 0.88 ? 1.9 : 0.2 + random();
    ctx.strokeStyle = k > 0.58 ? 'rgba(93,49,21,.14)' : 'rgba(255,244,227,.38)';
    ctx.beginPath();
    ctx.moveTo(-2, y);
    ctx.bezierCurveTo(340, y + bend, 535, y + Math.sin(y * 0.04) * 8, 1026, y);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(panel);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Tileable hand-laid laminate for the inside of the hull: cream flow-coat over chopped-strand mat.
 * The frames and stringers are real geometry now, so nothing structural is painted on.
 */
export function createHullInteriorTexture(): THREE.CanvasTexture {
  const S = 512;
  const canvas = surface();
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d') as Ink;
  ctx.fillStyle = '#D3CCBC';
  ctx.fillRect(0, 0, S, S);

  // Deterministic pseudo-random so every rebuild looks identical
  let seed = 1337;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  // Chopped-strand mat fibres
  ctx.lineWidth = 1;
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const a = rnd() * Math.PI;
    const l = 6 + rnd() * 18;
    const shade = rnd() < 0.5 ? 'rgba(120, 112, 96, 0.10)' : 'rgba(255, 252, 240, 0.12)';
    ctx.strokeStyle = shade;
    for (const ox of [0, -S, S]) {
      for (const oy of [0, -S, S]) {
        ctx.beginPath();
        ctx.moveTo(x + ox, y + oy);
        ctx.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l);
        ctx.stroke();
      }
    }
  }
  // Soft resin-rich blotches
  for (let i = 0; i < 60; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const r = 10 + rnd() * 36;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(150, 138, 112, 0.08)');
    g.addColorStop(1, 'rgba(150, 138, 112, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Spanish civil ensign (red-yellow-red, 1:2:1) with a little cloth shading. */
export function createEnsignTexture(): THREE.CanvasTexture {
  const canvas = surface();
  canvas.width = 192;
  canvas.height = 128;
  const ctx = canvas.getContext('2d') as Ink;
  ctx.fillStyle = '#AA151B';
  ctx.fillRect(0, 0, 192, 128);
  ctx.fillStyle = '#F1BF00';
  ctx.fillRect(0, 32, 192, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural Admiralty-style paper ocean navigation chart for the interior chart table. */
export function createNavChartTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 384;
  const canvas = surface();
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d') as Ink;

  // Parchment ocean chart base
  ctx.fillStyle = '#F4ECDA';
  ctx.fillRect(0, 0, W, H);

  // Subtle bathymetry tint
  ctx.fillStyle = 'rgba(130, 178, 206, 0.22)';
  ctx.fillRect(24, 24, W - 48, H - 48);

  // Double neatline border
  ctx.strokeStyle = '#2B3A4A';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, W - 36, H - 36);
  ctx.lineWidth = 1;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  // Lat/lon graticule
  ctx.strokeStyle = 'rgba(43, 58, 74, 0.25)';
  ctx.lineWidth = 1;
  for (let x = 64; x < W - 24; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 24);
    ctx.lineTo(x, H - 24);
    ctx.stroke();
  }
  for (let y = 64; y < H - 24; y += 64) {
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(W - 24, y);
    ctx.stroke();
  }

  // Stylized Cape Horn / Southern Ocean landmass silhouette
  ctx.fillStyle = '#DEC89B';
  ctx.strokeStyle = '#5D4C34';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(110, 24);
  ctx.lineTo(190, 24);
  ctx.lineTo(205, 88);
  ctx.lineTo(175, 134);
  ctx.lineTo(132, 122);
  ctx.lineTo(98, 76);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Compass rose
  const cx = 372;
  const cy = 228;
  ctx.strokeStyle = '#7E2B52';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0, Math.PI * 2);
  ctx.stroke();
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14);
    ctx.lineTo(cx + Math.cos(a) * (k % 2 === 0 ? 58 : 44), cy + Math.sin(a) * (k % 2 === 0 ? 58 : 44));
    ctx.stroke();
  }

  // Penciled GGR rhumb course track in red/pencil
  ctx.strokeStyle = '#B8332A';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 5]);
  ctx.beginPath();
  ctx.moveTo(46, 265);
  ctx.quadraticCurveTo(180, 210, 280, 175);
  ctx.quadraticCurveTo(370, 145, 468, 92);
  ctx.stroke();
  ctx.setLineDash([]);

  // Pencil position fixes
  [
    [135, 224],
    [258, 182],
    [388, 136],
  ].forEach(([px, py]) => {
    ctx.strokeStyle = '#B8332A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Helper to optionally render an image tinted crisp white or deep navy onto an offscreen canvas. */
function getTintedLogoCanvas(
  img: BrandImage,
  tintHex: string | null,
  targetW: number,
  targetH: number,
): Surface {
  const off = surface();
  off.width = Math.max(2, Math.round(targetW));
  off.height = Math.max(2, Math.round(targetH));
  const octx = off.getContext('2d') as Ink;
  octx.drawImage(img, 0, 0, off.width, off.height);
  if (tintHex) {
    octx.globalCompositeOperation = 'source-in';
    octx.fillStyle = tintHex;
    octx.fillRect(0, 0, off.width, off.height);
  }
  return off;
}

/**
 * Creates an aspect-matched EXTERIOR hull finish texture:
 * - Upper freeboard (tHalf 0.46..1.0): glossy topsides, burnished gold cove stripe,
 *   and Sponsor Logo + Wordmark positioned proudly ABOVE the waterline with 1:1 world aspect compensation.
 * - Lower underwater body (tHalf < 0.46): white boot-top + anti-fouling red.
 */
export function createHullBrandingTexture(
  brandName: string,
  hullHex: string,
  coveHex: string,
  logoImg?: BrandImage | null,
  options: LogoRenderOptions = DEFAULT_LOGO_OPTIONS,
  defaultLabel = 'YOUR BRAND',
  hullSubtitleShort = 'CARLOS TORRE · GGR 2030',
  hullSubtitleLong = 'CARLOS TORRE · GOLDEN GLOBE RACE 2030',
  detail = true,
): THREE.CanvasTexture {
  const W = 2048;
  const H = 512;
  const canvas = surface();
  const density = detail ? 2 : 1;
  canvas.width = W * density;
  canvas.height = H * density;
  const ctx = canvas.getContext('2d') as Ink;
  ctx.scale(density, density);

  // The hull UVs map a level painted waterline to v = WATERLINE_V (see hull.ts liveryV)
  const WATERLINE_Y = Math.round((1 - WATERLINE_V) * H); // 292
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
  const afGrad = ctx.createLinearGradient(0, WATERLINE_Y, 0, H);
  afGrad.addColorStop(0, '#5A171D');
  afGrad.addColorStop(0.35, '#4A1218');
  afGrad.addColorStop(1, '#2C0A0E');
  ctx.fillStyle = afGrad;
  ctx.fillRect(0, WATERLINE_Y, W, H - WATERLINE_Y);

  // 4. Burnished gold cove stripe near sheerline
  ctx.fillStyle = coveHex;
  ctx.fillRect(0, COVE_Y, W, 8);

  // 5. Bold Ocean-Racing Title Hull Livery (~40% of hull length = ~4.4m on 36ft yacht)
  const label = (brandName.trim() || defaultLabel).toUpperCase().slice(0, 22);
  if (options.layout === 'race') {
    // Conservative name strip below the gunwale. The unmarked forward
    // quarter and working jib are reserved for the organiser.
    ctx.font = 'bold 20px Arial';
    ctx.save();
    ctx.translate(W * 0.5, 0);
    ctx.scale(0.85, 1);
    ctx.fillStyle = hullHex.toLowerCase() === '#f4f1ea' ? '#111' : '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, 25, W * 0.34);
    ctx.restore();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }
  const centerX = W * 0.5;
  const bandCenterY = Math.round(COVE_Y + (WATERLINE_Y - COVE_Y) * 0.42); // ~139 px

  ctx.save();
  ctx.translate(centerX, bandCenterY);
  ctx.scale(1.0, 1.32); // Match hull girth-to-length UV aspect ratio
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 14;

  if (logoImg && logoImg.width > 0) {
    const aspect = logoImg.width / Math.max(1, logoImg.height);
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
      drawH * 2,
    );

    if (options.showNameWithLogo) {
      const totalGap = 32;
      ctx.font = '800 84px "Manrope Variable", Arial, sans-serif';
      const textW = Math.min(640, ctx.measureText(label).width);
      const fit = Math.min(1, (W * 0.34) / (drawW + totalGap + textW));
      ctx.scale(fit, fit);
      const lockupLeft = -(drawW + totalGap + textW) * 0.5;

      ctx.drawImage(logoCanvas, lockupLeft, -drawH * 0.5, drawW, drawH);

      const textX = lockupLeft + drawW + totalGap;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#F4F1EA';
      ctx.fillText(label, textX, -18, textW);

      ctx.fillStyle = coveHex;
      ctx.font = '700 28px "IBM Plex Mono", monospace';
      ctx.fillText(hullSubtitleShort, textX, 38, textW);
    } else {
      ctx.drawImage(logoCanvas, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
    }
  } else {
    ctx.fillStyle = '#F4F1EA';
    ctx.font = '800 88px "Manrope Variable", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, -18, W * 0.34);

    ctx.fillStyle = coveHex;
    ctx.font = '700 28px "IBM Plex Mono", monospace';
    ctx.fillText(hullSubtitleLong, 0, 38);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Measures wide letter-spaced single-line uppercase string width. */
function measureSpacedText(ctx: Ink, text: string, trackingPx: number): number {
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
  ctx: Ink,
  text: string,
  cx: number,
  y: number,
  trackingPx: number,
  strokeHalo = false,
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
  ctx: Ink,
  label: string,
  maxWidth: number,
  maxFontPx: number,
  minFontPx: number,
  trackingRatio = 0.22,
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
    ctx.font = `800 ${sz}px "Manrope Variable", "Inter", Arial, sans-serif`;
    const tr = sz * trackingRatio;
    const fitsAll = candidateLines.every((ln) => measureSpacedText(ctx, ln, tr) <= maxWidth);
    if (fitsAll) {
      return { lines: candidateLines, fontSize: sz, tracking: tr };
    }
  }

  ctx.font = `800 ${minFontPx}px "Manrope Variable", "Inter", Arial, sans-serif`;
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

/** High-resolution tiled woven Dacron cloth bump map. */
export function createDacronBumpTexture(): THREE.CanvasTexture {
  const S = 512;
  const c = surface();
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d') as Ink;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, S, S);

  for (let i = 0; i < S; i += 4) {
    ctx.fillStyle = i % 16 === 0 ? 'rgba(225,225,225,0.28)' : 'rgba(190,190,190,0.14)';
    ctx.fillRect(0, i, S, 1);
    ctx.fillRect(i, 0, 1, S);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

/** 1024x1024 Plain stitched ocean Dacron texture for Cutter Staysail & Mizzen. */
export function createPlainDacronTexture(): THREE.CanvasTexture {
  const S = 1024;
  const c = surface();
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d') as Ink;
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
 * Trim the unused columns either side of the triangle without altering
 * the planar coordinates. The transform restores the original 1:1 UVs on
 * each face, leaving a margin for the curved leech. A 4096-row main thus
 * needs less than half the memory of a square 4K texture.
 */
function sailPanel(uv: SailTriangleUV, pixels: number) {
  const u = [uv.tack[0], uv.head[0], uv.clew[0]];
  const start = Math.floor((Math.min(...u) - 0.028) * pixels);
  const end = Math.ceil((Math.max(...u) + 0.028) * pixels);
  const panel = surface();
  panel.width = end - start;
  panel.height = pixels;
  const ctx = panel.getContext('2d') as Ink;
  ctx.setTransform(pixels / 2048, 0, 0, pixels / 2048, -start, 0);
  function finish() {
    const tex = new THREE.CanvasTexture(panel);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.repeat.x = pixels / panel.width;
    tex.offset.x = -start / panel.width;
    return tex;
  }
  return { ctx, finish };
}

/**
 * Creates a high-resolution isotropic Dacron mainsail CanvasTexture mapped into
 * the sail's exact 1:1 planar triangle (`triUV`), so logos, wide-spaced typography,
 * corner patches, and batten pockets NEVER suffer triangular UV squeeze on either side.
 */
export function createSailBrandingTexture(
  brandName: string,
  accentHex: string,
  triUV: SailTriangleUV,
  logoImg?: BrandImage | null,
  options: LogoRenderOptions = DEFAULT_LOGO_OPTIONS,
  subtitle = 'GGR 2030 · ESP-CT',
  defaultLabel = 'YOUR BRAND',
  detail = true,
): THREE.CanvasTexture {
  const S = 2048;
  const { ctx, finish } = sailPanel(triUV, detail ? 4096 : 2048);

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

  // Radial-load corner reinforcement patches at head, tack, clew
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

  // Undistorted, Wide-Spaced Sail Branding Inside Wide Lower-Mid Triangle Belly
  const label = (brandName.trim() || defaultLabel).toUpperCase().slice(0, 24);
  const sailH = footY - topY;
  if (options.layout === 'race') {
    // One small panel on both sides. Sized from the 86% UV span using
    // the largest main luff; artwork stays inside 2.5 by 1.2 metres.
    const cy = topY + sailH * 0.53;
    const [left, right] = sailRowSpanAtY(triUV, S, cy) ?? [S * 0.45, S * 0.55];
    const cx = (left + right) / 2;
    const width = Math.min(286, (right - left) * 0.74);
    const withText = !logoImg || options.showNameWithLogo;
    if (logoImg) {
      const k = Math.min(1, options.scale);
      const ratio = logoImg.width / Math.max(1, logoImg.height);
      const h = Math.min(withText ? 82 : 134, width / ratio) * k;
      const logo = getTintedLogoCanvas(
        logoImg,
        options.sailTone === 'navy' ? '#081424' : null,
        h * ratio * 3,
        h * 3,
      );
      ctx.drawImage(logo, cx - (h * ratio) / 2, cy - h / 2 - (withText ? 24 : 0), h * ratio, h);
    }
    if (withText) {
      ctx.fillStyle = '#102739';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 ' + (logoImg ? 31 : 48) + 'px "Manrope Variable", Arial';
      ctx.fillText(label, cx, cy + (logoImg ? 46 : 0), width);
    }
    return finish();
  }
  const emblemY = topY + sailH * 0.555;
  const textZoneY = topY + sailH * 0.725;

  const spanAtText = sailRowSpanAtY(triUV, S, textZoneY) || [S * 0.28, S * 0.72];
  const safeTextW = (spanAtText[1] - spanAtText[0]) * 0.74;
  const safeTextCX = (spanAtText[0] + spanAtText[1]) * 0.5 + inwardDirX * safeTextW * 0.04;

  const spanAtEmblem = sailRowSpanAtY(triUV, S, emblemY) || spanAtText;
  const safeEmblemW = (spanAtEmblem[1] - spanAtEmblem[0]) * 0.64;
  const safeEmblemCX = (spanAtEmblem[0] + spanAtEmblem[1]) * 0.5 + inwardDirX * safeEmblemW * 0.04;

  ctx.save();
  if (logoImg && logoImg.width > 0) {
    const aspect = logoImg.width / Math.max(1, logoImg.height);
    const maxEmblemH = Math.min(235 * options.scale, safeEmblemW * 0.78);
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
      drawH * 2,
    );

    const drawY = options.showNameWithLogo
      ? emblemY - drawH * 0.52
      : (emblemY + textZoneY) * 0.5 - drawH * 0.5;
    ctx.drawImage(sailLogoCanvas, safeEmblemCX - drawW * 0.5, drawY, drawW, drawH);

    if (options.showNameWithLogo) {
      const layout = layoutSailTitleLines(ctx, label, safeTextW, 70, 36, 0.19);
      ctx.font = `800 ${layout.fontSize}px "Manrope Variable", "Inter", Arial, sans-serif`;
      ctx.fillStyle = '#071324';
      ctx.strokeStyle = 'rgba(248, 244, 236, 0.8)';
      ctx.lineWidth = 6;
      ctx.lineJoin = 'round';

      const lineStep = layout.fontSize * 1.18;
      const startY = layout.lines.length === 1 ? textZoneY - 12 : textZoneY - lineStep * 0.52;

      layout.lines.forEach((ln, idx) => {
        drawSpacedText(ctx, ln, safeTextCX, startY + idx * lineStep, layout.tracking, true);
      });

      const ruleY = startY + layout.lines.length * lineStep - 12;
      const ruleW = Math.min(safeTextW * 0.88, 360);
      ctx.fillStyle = accentHex;
      ctx.fillRect(safeTextCX - ruleW * 0.5, ruleY, ruleW, 7);

      ctx.fillStyle = '#1E293B';
      ctx.font = '700 26px "IBM Plex Mono", monospace';
      drawSpacedText(ctx, subtitle, safeTextCX, ruleY + 34, 6);
    }
  } else {
    const midY = (emblemY + textZoneY) * 0.52;
    const spanMid = sailRowSpanAtY(triUV, S, midY) || spanAtText;
    const midCX = (spanMid[0] + spanMid[1]) * 0.5;
    const midW = (spanMid[1] - spanMid[0]) * 0.78;
    const layout = layoutSailTitleLines(ctx, label, midW, 78, 40, 0.19);

    ctx.font = `800 ${layout.fontSize}px "Manrope Variable", "Inter", Arial, sans-serif`;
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
    ctx.font = '700 28px "IBM Plex Mono", monospace';
    drawSpacedText(ctx, subtitle, midCX, ruleY + 38, 6);
  }
  ctx.restore();

  return finish();
}

/**
 * Undistorted Dual-Faced Yankee Genoa Texture:
 * Features heavy Dacron panel seams, deep navy/gold sacrificial UV leech/foot trim,
 * corner patches, and a LARGE centered secondary emblem rendered distortion-free on both faces.
 */
export function createGenoaBrandingTexture(
  accentHex: string,
  triUV: SailTriangleUV,
  genoaLogoImg?: BrandImage | null,
  logoScale = 1.0,
  detail = true,
): THREE.CanvasTexture {
  const S = 2048;
  const { ctx, finish } = sailPanel(triUV, detail ? (genoaLogoImg ? 4096 : 3072) : 2048);

  const tk: [number, number] = [triUV.tack[0] * S, (1 - triUV.tack[1]) * S];
  const hd: [number, number] = [triUV.head[0] * S, (1 - triUV.head[1]) * S];
  const cw: [number, number] = [triUV.clew[0] * S, (1 - triUV.clew[1]) * S];

  const footY = Math.max(tk[1], cw[1]);
  const topY = hd[1];

  const grad = ctx.createLinearGradient(0, topY, 0, footY);
  grad.addColorStop(0, '#F5EFE2');
  grad.addColorStop(0.6, '#ECE3CF');
  grad.addColorStop(1, '#E0D5BE');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  // Horizontal crosscut genoa seam lines
  for (let y = topY + 130; y < footY; y += 155) {
    ctx.strokeStyle = 'rgba(72, 58, 42, 0.2)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(S, y);
    ctx.stroke();
  }

  // Radial corner reinforcement patches
  [hd, tk, cw].forEach(([px, py]) => {
    const rPatch = ctx.createRadialGradient(px, py, 10, px, py, 175);
    rPatch.addColorStop(0, 'rgba(182, 148, 92, 0.3)');
    rPatch.addColorStop(1, 'rgba(182, 148, 92, 0)');
    ctx.fillStyle = rPatch;
    ctx.beginPath();
    ctx.arc(px, py, 175, 0, Math.PI * 2);
    ctx.fill();
  });

  // Deep Navy & Gold Sacrificial UV strip along Genoa Leech & Foot (hallmark of ocean offshore jibs)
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

  // Large Undistorted Secondary Emblem centered in wide lower-mid Genoa belly
  if (genoaLogoImg && genoaLogoImg.width > 0) {
    const genoaH = footY - topY;
    const emblemY = topY + genoaH * 0.67;
    const span = sailRowSpanAtY(triUV, S, emblemY) || [S * 0.3, S * 0.7];
    const safeCX = (span[0] + span[1]) * 0.5;
    const safeW = (span[1] - span[0]) * 0.68;

    const aspect = genoaLogoImg.width / Math.max(1, genoaLogoImg.height);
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

  return finish();
}

/**
 * Generates a procedural twilight ocean & studio sky Cube/Equirectangular environment texture
 * so clearcoat hull topsides, bronze winches, and stainless rigging catch crisp reflections.
 */
export function createTwilightEnvTexture(renderer: THREE.WebGLRenderer): THREE.Texture {
  const c = surface();
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d') as Ink;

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
