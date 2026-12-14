import * as THREE from 'three';

export type YachtModelId = 'cape-george-36' | 'endurance-35';

/**
 * Generates a realistic brushed teak-deck plank CanvasTexture with dark marine caulking seams.
 */
export function createTeakDeckTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#9E6E42';
  ctx.fillRect(0, 0, 512, 512);

  const planks = 24;
  const plankH = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const shade = (i % 3) * 7 - 7;
    ctx.fillStyle = `rgb(${156 + shade}, ${109 + shade}, ${66 + Math.floor(shade / 2)})`;
    ctx.fillRect(0, i * plankH + 1.5, 512, plankH - 3);
    ctx.fillStyle = '#22150D';
    ctx.fillRect(0, i * plankH, 512, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a high-resolution hull topside texture painted in the sponsor's chosen color,
 * gold cove stripe, and bold sponsor yacht name along the topsides.
 */
export function createHullBrandingTexture(
  brandName: string,
  hullHex: string,
  coveHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Base glossy hull finish
  ctx.fillStyle = hullHex;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle boot-top anti-fouling lower band
  ctx.fillStyle = '#1E0E12';
  ctx.fillRect(0, 415, 1024, 97);
  ctx.fillStyle = '#F4F1EA';
  ctx.fillRect(0, 405, 1024, 8);

  // Gold / contrasting cove stripe near sheerline
  ctx.fillStyle = coveHex;
  ctx.fillRect(0, 88, 1024, 10);

  // Sponsor Title Naming across midships (appears cleanly on both starboard & port topsides)
  const label = (brandName.trim() || 'YOUR BRAND').toUpperCase().slice(0, 22);
  ctx.save();
  ctx.fillStyle = '#F4F1EA';
  ctx.font = '700 46px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 8;
  ctx.fillText(label, 530, 232);

  ctx.fillStyle = coveHex;
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('CARLOS TORRE · GOLDEN GLOBE RACE 2030', 530, 276);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Creates a heavy cream Dacron mainsail CanvasTexture bearing the sponsor crest & race emblem.
 */
export function createSailBrandingTexture(
  brandName: string,
  accentHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Cream heavy-weather Dacron base
  ctx.fillStyle = '#EDE6D4';
  ctx.fillRect(0, 0, 1024, 1024);

  // Dacron panel seam lines
  ctx.strokeStyle = 'rgba(80, 68, 50, 0.18)';
  ctx.lineWidth = 2;
  for (let y = 80; y < 1024; y += 92) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // Reef points band
  ctx.strokeStyle = 'rgba(212, 162, 83, 0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 740);
  ctx.lineTo(1024, 740);
  ctx.stroke();

  // Sponsor Title on Mainsail positioned cleanly in the lower-mid aerodynamic belly
  const label = (brandName.trim() || 'YOUR BRAND').toUpperCase().slice(0, 18);
  ctx.save();
  ctx.translate(460, 640);
  ctx.fillStyle = '#081424';
  ctx.font = '800 54px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, -18);

  // Decorative brass/accent bar beneath brand name
  ctx.fillStyle = accentHex;
  ctx.fillRect(-190, 24, 380, 7);

  ctx.fillStyle = '#3B4859';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText('GGR 2030 · ESP-CT', 0, 60);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Lofts a full-keel ocean cruiser hull BufferGeometry oriented along +X (bow) to -X (stern),
 * with smooth wineglass/canoe stern heritage and deep integral keel profile.
 */
export function buildLoftedHullGeometry(model: YachtModelId): THREE.BufferGeometry {
  const stations = 34;
  const profilePts = 19; // half-section from keel bottom (0) up to sheerline (1)

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const length = model === 'cape-george-36' ? 10.97 : 10.67;
  const maxBeam = model === 'cape-george-36' ? 3.45 : 3.35;

  // Build port and starboard symmetrically
  const rings = stations + 1;
  const cols = profilePts * 2 - 1; // mirror from port sheer -> keel -> starboard sheer

  for (let i = 0; i <= stations; i++) {
    const u = i / stations; // 0 = stern, 1 = bow
    const x = (u - 0.5) * length;

    // Sheerline curve (classic ocean cruiser sheer: higher bow, graceful dip amidships, subtle stern rise)
    const sheerY = 0.72 + 0.52 * Math.pow(u, 2.2) + 0.16 * Math.pow(1 - u, 2.5) - 0.18 * Math.sin(u * Math.PI);

    // Beam envelope: wineglass/canoe stern on Endurance 35, fuller classic counter on Cape George 36
    const sternTaper = model === 'endurance-35' ? 0.55 : 0.62;
    const beamFactor = Math.sin(Math.pow(u, sternTaper) * Math.PI) * (0.94 + 0.1 * Math.sin(u * Math.PI));
    const halfBeam = Math.max(0.03, (maxBeam * 0.5) * beamFactor);

    // Full keel depth envelope: deep aft of forefoot, smooth cutaway at bow
    const keelCutaway = THREE.MathUtils.smoothstep(u, 0.14, 0.35) * (1 - THREE.MathUtils.smoothstep(u, 0.62, 0.9));
    const keelY = -0.52 - 1.12 * keelCutaway + (u > 0.85 ? (u - 0.85) * 3.8 : 0);

    const getHalfPoint = (tHalf: number): [number, number] => {
      // tHalf in [0..1] from keel bottom to sheer
      if (tHalf < 0.28) {
        // Full-keel fin section
        const kt = tHalf / 0.28;
        const y = THREE.MathUtils.lerp(keelY, -0.35, kt);
        const z = (0.09 + 0.22 * Math.pow(kt, 1.4)) * (0.35 + 0.65 * beamFactor);
        return [y, z];
      }
      // Garboard wineglass curve up to bilge and flared topsides
      const ht = (tHalf - 0.28) / 0.72;
      const y = THREE.MathUtils.lerp(-0.35, sheerY, Math.pow(ht, 0.92));
      const flare = 1.0 + 0.14 * Math.pow(u, 2) * ht;
      const z = halfBeam * Math.pow(Math.sin(ht * Math.PI * 0.5), 0.78) * flare;
      return [y, z];
    };

    for (let j = 0; j < cols; j++) {
      const side = j < profilePts - 1 ? -1 : 1;
      const idx = j < profilePts ? profilePts - 1 - j : j - (profilePts - 1);
      const tHalf = idx / (profilePts - 1);
      const [y, zAbs] = getHalfPoint(tHalf);
      const z = side * (idx === 0 ? 0 : zAbs);

      positions.push(x, y, z);
      // UV maps along X (stern=0 to bow=1) and vertically from keel bottom (0) to sheerline (1)
      uvs.push(u, tHalf);
    }
  }

  for (let i = 0; i < rings - 1; i++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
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
 * Builds the fitted cambered deck cap sitting cleanly inside the hull sheerline.
 */
export function buildDeckGeometry(model: YachtModelId): THREE.BufferGeometry {
  const stations = 34;
  const widthSteps = 12;
  const length = model === 'cape-george-36' ? 10.97 : 10.67;
  const maxBeam = model === 'cape-george-36' ? 3.45 : 3.35;
  const sternTaper = model === 'endurance-35' ? 0.55 : 0.62;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= stations; i++) {
    const u = i / stations;
    const x = (u - 0.5) * length;
    const sheerY = 0.72 + 0.52 * Math.pow(u, 2.2) + 0.16 * Math.pow(1 - u, 2.5) - 0.18 * Math.sin(u * Math.PI);
    const beamFactor = Math.sin(Math.pow(u, sternTaper) * Math.PI) * (0.94 + 0.1 * Math.sin(u * Math.PI));
    const halfBeam = Math.max(0.03, (maxBeam * 0.5) * beamFactor) * (1.0 + 0.14 * Math.pow(u, 2));

    for (let j = 0; j <= widthSteps; j++) {
      const v = (j / widthSteps) * 2 - 1; // -1..1
      const z = v * halfBeam * 0.99;
      const camber = (1 - v * v) * 0.12 * beamFactor;
      positions.push(x, sheerY + camber, z);
      uvs.push(u * 2, (v + 1) * 0.5);
    }
  }

  const cols = widthSteps + 1;
  for (let i = 0; i < stations; i++) {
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

/**
 * Builds a triangular sail mesh (foot, luff, leech) with realistic aerodynamic draft camber.
 */
export function buildSailGeometry(
  tack: THREE.Vector3,
  head: THREE.Vector3,
  clew: THREE.Vector3,
  belly = 0.55
): THREE.BufferGeometry {
  const segsU = 14;
  const segsV = 16;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segsV; iv++) {
    const v = iv / segsV; // 0 = foot, 1 = head
    const luffPt = new THREE.Vector3().lerpVectors(tack, head, v);
    const leechPt = new THREE.Vector3().lerpVectors(clew, head, v);

    for (let iu = 0; iu <= segsU; iu++) {
      const u = iu / segsU; // 0 = luff, 1 = leech
      const pt = new THREE.Vector3().lerpVectors(luffPt, leechPt, u);

      // Aerodynamic airfoil camber pushed slightly toward port/starboard wind side (+Z)
      const draft = Math.sin(u * Math.PI) * Math.sin((1 - v * 0.85) * Math.PI) * belly * (1 - v * 0.5);
      pt.z += draft;

      positions.push(pt.x, pt.y, pt.z);
      // Invert U so starboard view (+Z looking toward -Z) reads left-to-right; V=0 at boom, V=1 at masthead
      uvs.push(1 - u, v);
    }
  }

  const cols = segsU + 1;
  for (let iv = 0; iv < segsV; iv++) {
    for (let iu = 0; iu < segsU; iu++) {
      const a = iv * cols + iu;
      const b = iv * cols + (iu + 1);
      const c = (iv + 1) * cols + iu;
      const d = (iv + 1) * cols + (iu + 1);
      indices.push(a, b, c);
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
