import * as THREE from 'three';
import { computeDeckLayout, type DeckLayout } from './deckParts';
import {
  LINER_INSET,
  cockpitBounds,
  deckHeightAt,
  drivetrainLayout,
  hullDims,
  hullSectionAt,
  uAtX,
} from './hull';
import { type YachtKit, v3 } from './kit';
import { createNavChartTexture } from './textures';
import type { YachtModelId } from './types';

export const CABIN_SOLE_Y = -0.12;

/**
 * Exact outer-hull half-width |z| at station x and height y, minus LINER_INSET and `clearance`.
 * Returns 0 if y is at or below the keel/canoe body bottom at station x.
 */
function safeInnerZ(model: YachtModelId, x: number, y: number, clearance = 0.045): number {
  const sec = hullSectionAt(model, uAtX(model, x));
  if (y <= sec.keelY + 0.02) return 0;

  let prevY = sec.keelY;
  let prevZ = 0;
  for (let k = 1; k <= 96; k++) {
    const [py, pz] = sec.point(k / 96);
    if (py >= y) {
      const f = (y - prevY) / Math.max(1e-5, py - prevY);
      const zOuter = prevZ + (pz - prevZ) * f;
      return Math.max(0, zOuter - LINER_INSET - clearance);
    }
    prevY = py;
    prevZ = pz;
  }
  return Math.max(0, sec.point(1)[1] - LINER_INSET - clearance);
}

/**
 * Minimum safe |z| across the full X range [x0, x1] and Y range [y0, y1] of a rectangular volume.
 */
function safeBoxMaxZ(
  model: YachtModelId,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  clearance = 0.08
): number {
  let minZ = Infinity;
  for (let ix = 0; ix <= 4; ix++) {
    const x = x0 + ((x1 - x0) * ix) / 4;
    for (let iy = 0; iy <= 2; iy++) {
      const y = y0 + ((y1 - y0) * iy) / 2;
      minZ = Math.min(minZ, safeInnerZ(model, x, y, clearance));
    }
  }
  return Math.max(0, minZ);
}

/**
 * Maximum safe interior ceiling height at (x, z): coachroof inside the cabin trunk,
 * cockpit sole under the cockpit well, or cambered deck elsewhere, minus clearance.
 */
function safeCeilingY(model: YachtModelId, lay: DeckLayout, x: number, z: number, margin = 0.07): number {
  const deckY = deckHeightAt(model, x, z);
  if (x >= lay.cockpitAftX - 0.02 && x <= lay.cockpitFwdX + 0.02 && Math.abs(z) <= lay.cockpitHalf + 0.04) {
    return lay.soleY - margin;
  }
  if (x >= lay.cabinAftX + 0.04 && x <= lay.cabinFwdX - 0.06) {
    const f = lay.cabinWidthFactor(x);
    const trunkBase = lay.cabinHalfBase * f;
    const trunkTop = lay.cabinHalfTop * f;
    if (Math.abs(z) <= trunkTop - 0.02) {
      return lay.roofAt(x, z) - margin;
    }
    if (Math.abs(z) < trunkBase) {
      const t = (trunkBase - Math.abs(z)) / Math.max(1e-4, trunkBase - trunkTop);
      return THREE.MathUtils.lerp(deckY, lay.roofEdgeAt(x), t) - margin;
    }
  }
  return deckY - margin;
}

/**
 * True 3D lofted hull-conforming solid (cabinet, locker, settee base, cushion, backrest, shelf, or berth).
 * Follows the exact 3D compound curvature of the hull in BOTH X (fore-aft taper) and Y (vertical flare),
 * maximizing usable interior volume right up to the hull frames while mathematically guaranteeing zero pokes
 * through the hull skin or above the deck/cabin roof.
 */
function buildHullLoftedSolid(
  kit: YachtKit,
  side: 'port' | 'stbd',
  x0: number,
  x1: number,
  yBottom: number,
  yTopFn: (x: number, z: number) => number,
  zInFn: (x: number, y: number, zOut: number) => number,
  clearance = 0.055,
  nx = 14,
  ny = 7
): THREE.BufferGeometry | null {
  const sg = side === 'stbd' ? 1 : -1;
  const pos: number[] = [];

  const pushTri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  };
  const addQuad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
    if (sg === 1) {
      pushTri(a, b, c);
      pushTri(a, c, d);
    } else {
      pushTri(a, c, b);
      pushTri(a, d, c);
    }
  };

  // Build 2D grids of inboard and outboard points: grid[i][j]
  const inGrid: THREE.Vector3[][] = [];
  const outGrid: THREE.Vector3[][] = [];
  let maxDepth = 0;

  for (let i = 0; i <= nx; i++) {
    const x = x0 + ((x1 - x0) * i) / nx;
    const inCol: THREE.Vector3[] = [];
    const outCol: THREE.Vector3[] = [];
    // Compute safe outer z at bottom & estimated top to determine deck-clamped yTop
    const zEst = safeInnerZ(kit.model, x, yBottom + 0.25, clearance);
    const yTopOut = Math.max(yBottom + 0.02, yTopFn(x, sg * zEst));

    for (let j = 0; j <= ny; j++) {
      const f = j / ny;
      const yOut = THREE.MathUtils.lerp(yBottom, yTopOut, f);
      const zOut = Math.max(0.03, safeInnerZ(kit.model, x, yOut, clearance));
      const zInRaw = zInFn(x, yOut, zOut);
      const zIn = Math.max(0.0, Math.min(zInRaw, zOut - 0.015));
      const yTopIn = Math.max(yBottom + 0.02, yTopFn(x, sg * zIn));
      const yIn = THREE.MathUtils.lerp(yBottom, yTopIn, f);
      // Clamp outboard top strictly below its local ceiling if it flares wider than yTopOut
      const yOutClamped = Math.min(yOut, Math.max(yBottom + 0.015, yTopFn(x, sg * zOut)));
      const zOutFinal = Math.max(zIn + 0.015, safeInnerZ(kit.model, x, yOutClamped, clearance));
      maxDepth = Math.max(maxDepth, zOutFinal - zIn);
      inCol.push(v3(x, yIn, sg * zIn));
      outCol.push(v3(x, yOutClamped, sg * zOutFinal));
    }
    inGrid.push(inCol);
    outGrid.push(outCol);
  }

  if (maxDepth < 0.025) return null;

  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      // Inboard face (faces centerline)
      addQuad(inGrid[i][j], inGrid[i][j + 1], inGrid[i + 1][j + 1], inGrid[i + 1][j]);
      // Outboard face (hugs hull curve)
      addQuad(outGrid[i][j], outGrid[i + 1][j], outGrid[i + 1][j + 1], outGrid[i][j + 1]);
    }
    // Top face (normal +Y)
    addQuad(inGrid[i][ny], outGrid[i][ny], outGrid[i + 1][ny], inGrid[i + 1][ny]);
    // Bottom face (normal -Y)
    addQuad(inGrid[i][0], inGrid[i + 1][0], outGrid[i + 1][0], outGrid[i][0]);
  }
  // Aft end-cap (i = 0, normal -X) & Forward end-cap (i = nx, normal +X)
  for (let j = 0; j < ny; j++) {
    addQuad(inGrid[0][j], outGrid[0][j], outGrid[0][j + 1], inGrid[0][j + 1]);
    addQuad(inGrid[nx][j], inGrid[nx][j + 1], outGrid[nx][j + 1], outGrid[nx][j]);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geom.computeVertexNormals();
  return kit.geom(geom);
}

/**
 * Builds a symmetric centerline-to-hull-to-hull 3D lofted solid (for bow V-berth base & mattress)
 * following the exact bow hull flare on both port and starboard simultaneously.
 */
function buildHullLoftedVBerth(
  kit: YachtKit,
  x0: number,
  x1: number,
  yBottom: number,
  thickness: number,
  clearance = 0.055
): THREE.BufferGeometry {
  const nx = 14;
  const ny = 4;
  const pos: number[] = [];
  const pushTri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  };
  const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
    pushTri(a, b, c);
    pushTri(a, c, d);
  };

  const stbd: THREE.Vector3[][] = [];
  const port: THREE.Vector3[][] = [];
  for (let i = 0; i <= nx; i++) {
    const x = x0 + ((x1 - x0) * i) / nx;
    const sc: THREE.Vector3[] = [];
    const pc: THREE.Vector3[] = [];
    for (let j = 0; j <= ny; j++) {
      const y = yBottom + (thickness * j) / ny;
      const z = Math.max(0.04, safeInnerZ(kit.model, x, y, clearance));
      sc.push(v3(x, y, z));
      pc.push(v3(x, y, -z));
    }
    stbd.push(sc);
    port.push(pc);
  }

  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      quad(stbd[i][j], stbd[i + 1][j], stbd[i + 1][j + 1], stbd[i][j + 1]); // starboard hull-hugging side
      quad(port[i][j], port[i][j + 1], port[i + 1][j + 1], port[i + 1][j]); // port hull-hugging side
    }
    quad(port[i][ny], stbd[i][ny], stbd[i + 1][ny], port[i + 1][ny]); // top
    quad(port[i][0], port[i + 1][0], stbd[i + 1][0], stbd[i][0]); // bottom
  }
  for (let j = 0; j < ny; j++) {
    quad(port[0][j], stbd[0][j], stbd[0][j + 1], port[0][j + 1]); // aft cap
    quad(port[nx][j], port[nx][j + 1], stbd[nx][j + 1], stbd[nx][j]); // bow cap
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geom.computeVertexNormals();
  return kit.geom(geom);
}

/**
 * Builds a curved hull-conforming shelf with an integral raised varnished teak sea-fiddle lip
 * following the exact curvature of the hull topsides along X.
 */
function buildCurvedHullShelf(
  kit: YachtKit,
  parent: THREE.Object3D,
  side: 'port' | 'stbd',
  x0: number,
  x1: number,
  shelfY: number,
  depth: number,
  lay: DeckLayout,
  mat: THREE.Material
): void {
  const sg = side === 'stbd' ? 1 : -1;
  const shelf = buildHullLoftedSolid(
    kit,
    side,
    x0,
    x1,
    shelfY,
    (x, z) => Math.min(shelfY + 0.026, safeCeilingY(kit.model, lay, x, z, 0.07)),
    (_x, _y, zOut) => Math.max(0.28, zOut - depth),
    0.055,
    16,
    2
  );
  if (shelf) kit.mesh(shelf, mat, parent);

  // Continuous curved teak sea-fiddle rail tracing the inboard front edge of the shelf
  const fiddle = buildHullLoftedSolid(
    kit,
    side,
    x0,
    x1,
    shelfY + 0.022,
    (x, z) => Math.min(shelfY + 0.072, safeCeilingY(kit.model, lay, x, z, 0.055)),
    (_x, _y, zOut) => Math.max(0.28, zOut - depth),
    0.055 + Math.max(0, depth - 0.024),
    16,
    2
  );
  if (fiddle) kit.mesh(fiddle, mat, parent);

  // Curved vertical teak book-dividers sitting cleanly on the shelf
  const divCount = 2;
  for (let k = 1; k <= divCount; k++) {
    const dx = x0 + ((x1 - x0) * k) / (divCount + 1);
    const zOut = safeInnerZ(kit.model, dx, shelfY + 0.06, 0.06);
    const zIn = Math.max(0.28, zOut - depth + 0.01);
    const w = zOut - zIn;
    const hMax = Math.min(0.11, safeCeilingY(kit.model, lay, dx, sg * zOut, 0.07) - (shelfY + 0.025));
    if (w > 0.06 && hMax > 0.04) {
      kit.box(0.02, hMax, w, mat, parent, dx, shelfY + 0.025 + hMax * 0.5, sg * (zIn + w * 0.5));
    }
  }
}

/**
 * Builds the complete authentic offshore interior for Cape George 36 Cutter & Endurance 35 Ketch:
 * - True 3D hull-conforming lofted cabinetry (maximizes volume right up to hull frames with zero pokes)
 * - Curved hull-following shelves & backrests above saloon settees
 * - Curved hull-conforming starboard wet locker & port marine head vanity
 * - Coaxial marine diesel engine -> gearbox -> stuffing box -> stern tube -> underwater propeller drivetrain
 */
export function buildFurnishedInterior(
  kit: YachtKit,
  parent: THREE.Object3D,
  bulkheads: { aftX: number; saloonFwdX: number; vBerthX: number; crashX: number }
): void {
  const { model, mats } = kit;
  const L = hullDims(model).length;
  const lay = computeDeckLayout(model);
  const cp = cockpitBounds(model);
  const cockpitAftX = (cp.u0 - 0.5) * L;
  const cabinAftX = lay.cabinAftX;
  const mastX = model === 'cape-george-36' ? 0.55 : 0.9;
  const soleY = CABIN_SOLE_Y;

  // Dedicated warm interior PBR materials (tracked by YachtKit for leak-free disposal)
  const navyCushion = kit.mat(new THREE.MeshStandardMaterial({ color: '#172E4E', roughness: 0.86, metalness: 0.02 }));
  const creamPillow = kit.mat(new THREE.MeshStandardMaterial({ color: '#EFE8D8', roughness: 0.88 }));
  const counterMat = kit.mat(new THREE.MeshStandardMaterial({ color: '#E8DFCC', roughness: 0.45, metalness: 0.04 }));
  const porcelain = kit.mat(new THREE.MeshPhysicalMaterial({ color: '#F7F5F0', roughness: 0.16, clearcoat: 0.9 }));
  const waterTankMat = kit.mat(
    new THREE.MeshPhysicalMaterial({
      color: '#1E88C7',
      roughness: 0.25,
      metalness: 0.05,
      transparent: true,
      opacity: 0.82,
      transmission: 0.15,
    })
  );
  const waterPipeMat = kit.mat(new THREE.MeshStandardMaterial({ color: '#2B9CD8', roughness: 0.4 }));
  const engineGreen = kit.mat(new THREE.MeshStandardMaterial({ color: '#1F5C42', roughness: 0.42, metalness: 0.35 }));
  const radioChassis = kit.mat(new THREE.MeshStandardMaterial({ color: '#1E242B', roughness: 0.5, metalness: 0.3 }));
  const dialGlow = kit.mat(new THREE.MeshStandardMaterial({ color: '#2A1A08', emissive: '#F59E0B', emissiveIntensity: 1.3 }));
  const redLampGlow = kit.mat(new THREE.MeshStandardMaterial({ color: '#450A0A', emissive: '#EF4444', emissiveIntensity: 2.0 }));
  const chartTex = kit.tex(createNavChartTexture());
  const chartMat = kit.mat(new THREE.MeshStandardMaterial({ map: chartTex, roughness: 0.85 }));

  const bh1X = bulkheads.aftX; // aligned directly with exterior cabin trunk aft wall (lay.cabinAftX)
  const bh2X = bulkheads.saloonFwdX; // forward saloon / head bulkhead
  const bh3X = bulkheads.vBerthX; // V-berth bulkhead
  const bh4X = bulkheads.crashX; // watertight bow crash bulkhead
  const saloonAftX = bh1X + 1.38; // transition between galley/nav and main saloon

  // ── 1. FOREPEAK ANCHOR CHAIN LOCKER (bow ahead of crash bulkhead) ──
  {
    const chainX = bh4X + 0.34;
    const chainY = soleY + 0.44;
    const maxR = Math.max(0.06, safeInnerZ(model, chainX + 0.14, chainY, 0.1) - 0.025);
    for (let k = 0; k < 5; k++) {
      const r = Math.min(maxR, 0.12 - k * 0.012);
      if (r < 0.03) break;
      const coil = kit.mesh(kit.geom(new THREE.TorusGeometry(r, 0.02, 6, 16)), mats.lead, parent, false);
      coil.rotation.x = Math.PI / 2;
      coil.position.set(chainX, chainY + k * 0.032, 0);
    }
  }

  // ── 2. FORWARD CABIN — 3D HULL-CONFORMING V-BERTH DOUBLE BED & RESERVE TANK (bh3X .. bh4X) ──
  {
    const vStart = bh3X + 0.04;
    const vEnd = bh4X - 0.04;
    const berthBaseY = soleY + 0.36;
    // Full 3D bow-flaring teak berth deck & marine navy mattress maximizing 100% of bow beam!
    kit.mesh(buildHullLoftedVBerth(kit, vStart, vEnd, berthBaseY - 0.05, 0.05, 0.06), mats.plywood, parent);
    kit.mesh(buildHullLoftedVBerth(kit, vStart + 0.02, vEnd - 0.02, berthBaseY, 0.12, 0.065), navyCushion, parent);

    // Teak drawer front under V-berth foot
    const footMaxZ = safeBoxMaxZ(model, vStart + 0.02, vStart + 0.07, soleY, berthBaseY, 0.07);
    const footW = Math.max(0.28, footMaxZ * 1.9);
    kit.box(0.03, 0.34, footW, mats.teak, parent, vStart + 0.03, soleY + 0.17, 0);
    ([-0.18, 0.18] as const).forEach((dz) => {
      if (Math.abs(dz) + 0.06 < footW * 0.5) {
        kit.box(0.02, 0.022, 0.08, mats.bronze, parent, vStart + 0.012, soleY + 0.2, dz);
      }
    });

    // Two crisp pillows tucked near bow flare
    const pilX = vEnd - 0.52;
    const pilSafeZ = safeBoxMaxZ(model, pilX - 0.16, pilX + 0.16, berthBaseY + 0.12, berthBaseY + 0.22, 0.08);
    const pilHalfW = Math.min(0.15, pilSafeZ * 0.44);
    if (pilHalfW > 0.06) {
      ([-pilHalfW - 0.02, pilHalfW + 0.02] as const).forEach((pz) => {
        const pil = kit.mesh(kit.geom(new THREE.BoxGeometry(0.28, 0.08, pilHalfW * 1.85)), creamPillow, parent);
        pil.position.set(pilX, berthBaseY + 0.155, pz);
        pil.rotation.z = -0.12;
      });
    }

    // Curved teak overhead shelf along both bow sides of the V-berth
    (['port', 'stbd'] as const).forEach((side) => {
      buildCurvedHullShelf(kit, parent, side, vStart + 0.12, vEnd - 0.35, berthBaseY + 0.3, 0.16, lay, mats.teak);
    });

    // Forward reserve freshwater tank tucked low under V-berth
    const fwdTankX = vStart + 0.45;
    const fwdTankMaxZ = safeBoxMaxZ(model, fwdTankX - 0.34, fwdTankX + 0.34, soleY + 0.02, soleY + 0.24, 0.09);
    const fwdTankW = Math.min(0.42, fwdTankMaxZ * 1.85);
    if (fwdTankW > 0.14) {
      kit.box(0.68, 0.2, fwdTankW, waterTankMat, parent, fwdTankX, soleY + 0.12, 0);
      kit.mesh(kit.geom(new THREE.CylinderGeometry(0.04, 0.04, 0.035, 12)), mats.bronze, parent, false).position.set(
        fwdTankX + 0.12,
        soleY + 0.23,
        0
      );
    }
  }

  // ── 3. FORWARD MARINE HEAD (PORT) & 3D HULL-CONFORMING WET LOCKER (STARBOARD) (bh2X .. bh3X) ──
  {
    const x0 = bh2X + 0.04;
    const x1 = bh3X - 0.04;
    const midX = (x0 + x1) * 0.5;

    // Port side: porcelain marine toilet + manual bronze pump + hull-flaring vanity counter
    const toiletMaxZ = safeBoxMaxZ(model, midX - 0.34, midX + 0.02, soleY, soleY + 0.42, 0.08);
    const headZ = -Math.min(0.56, Math.max(0.22, toiletMaxZ - 0.14));
    const bowlBase = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.095, 0.115, 0.24, 16)), porcelain, parent);
    bowlBase.position.set(midX - 0.16, soleY + 0.12, headZ);
    const bowlRim = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.145, 0.11, 0.13, 16)), porcelain, parent);
    bowlRim.position.set(midX - 0.16, soleY + 0.29, headZ);
    const seat = kit.mesh(kit.geom(new THREE.TorusGeometry(0.128, 0.02, 8, 20)), mats.teak, parent);
    seat.rotation.x = Math.PI / 2;
    seat.position.set(midX - 0.16, soleY + 0.365, headZ);
    // Manual bronze Lavac/Blakes piston pump inboard of toilet
    const pumpZ = headZ + 0.19;
    const pump = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.034, 0.034, 0.28, 12)), mats.bronze, parent);
    pump.position.set(midX - 0.16, soleY + 0.2, pumpZ);
    kit.rod(v3(midX - 0.16, soleY + 0.34, pumpZ), v3(midX - 0.16, soleY + 0.48, pumpZ), 0.009, mats.stainless, parent);
    kit.box(0.03, 0.022, 0.075, mats.teak, parent, midX - 0.16, soleY + 0.49, pumpZ);

    // Port hull-conforming 3D lofted vanity cabinet & cream countertop with stainless washbasin
    const vanX0 = midX + 0.04;
    const vanX1 = x1;
    const vanTopY = soleY + 0.62;
    const vanInnerZ = 0.34;
    const vanBase = buildHullLoftedSolid(
      kit,
      'port',
      vanX0,
      vanX1,
      soleY,
      (x, z) => Math.min(vanTopY - 0.02, safeCeilingY(model, lay, x, z, 0.07)),
      () => vanInnerZ,
      0.055,
      8,
      6
    );
    if (vanBase) kit.mesh(vanBase, mats.plywood, parent);
    const vanTop = buildHullLoftedSolid(
      kit,
      'port',
      vanX0,
      vanX1,
      vanTopY - 0.02,
      (x, z) => Math.min(vanTopY + 0.015, safeCeilingY(model, lay, x, z, 0.06)),
      () => vanInnerZ - 0.015,
      0.055,
      8,
      2
    );
    if (vanTop) kit.mesh(vanTop, counterMat, parent);
    const basinX = (vanX0 + vanX1) * 0.5;
    const basinZ = -(vanInnerZ + Math.min(0.22, (safeInnerZ(model, basinX, vanTopY, 0.08) - vanInnerZ) * 0.5));
    const basin = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.11, 0.085, 0.05, 16)), mats.stainless, parent);
    basin.position.set(basinX, vanTopY + 0.004, basinZ);

    // Starboard side (opposite the toilet!): FULL 3D HULL-CONFORMING OILSKIN WET LOCKER!
    // Flares seamlessly outward with the hull curvature AND follows the curved deck/cabin trunk overhead!
    const lockerInnerZ = 0.36;
    const lockerGeom = buildHullLoftedSolid(
      kit,
      'stbd',
      x0,
      x1,
      soleY,
      (x, z) =>
        Math.min(
          safeCeilingY(model, lay, x, z, 0.1),
          safeCeilingY(model, lay, Math.min(x1, x + 0.09), z, 0.1)
        ),
      () => lockerInnerZ,
      0.055,
      14,
      8
    );
    if (lockerGeom) kit.mesh(lockerGeom, mats.plywood, parent);
    // Varnished teak louvered door panel & brass handle on the inboard vertical face
    const doorCeil = safeCeilingY(model, lay, x1 - 0.1, lockerInnerZ, 0.1);
    const doorH = Math.max(0.45, Math.min(0.88, doorCeil - soleY - 0.08));
    kit.box((x1 - x0) * 0.72, doorH, 0.024, mats.teak, parent, midX, soleY + 0.04 + doorH * 0.5, lockerInnerZ - 0.012);
    kit.mesh(kit.geom(new THREE.SphereGeometry(0.022, 10, 8)), mats.bronze, parent, false).position.set(
      midX - 0.16,
      soleY + 0.48,
      lockerInnerZ - 0.036
    );
  }

  // ── 4. MAIN SALOON — 3D HULL-CONFORMING SETTEES, CURVED SHELVES, DROP-LEAF TABLE & WATER TANK ──
  {
    const s0 = saloonAftX + 0.04;
    const s1 = bh2X - 0.04;
    const sMid = (s0 + s1) * 0.5;
    const seatH = 0.34;

    (['port', 'stbd'] as const).forEach((side) => {
      const sg = side === 'stbd' ? 1 : -1;
      const innerZ = 0.48;
      // 3D hull-flaring settee locker base (hugs bilge at soleY, flares full beam at seat height!)
      const baseGeom = buildHullLoftedSolid(
        kit,
        side,
        s0,
        s1,
        soleY,
        () => soleY + seatH,
        () => innerZ,
        0.055,
        16,
        6
      );
      if (baseGeom) kit.mesh(baseGeom, mats.plywood, parent);
      kit.box(s1 - s0, 0.04, 0.028, mats.teak, parent, sMid, soleY + seatH - 0.01, sg * innerZ);

      // 3D hull-conforming navy seat cushion maximizing 100% of saloon beam!
      const cushGeom = buildHullLoftedSolid(
        kit,
        side,
        s0 + 0.02,
        s1 - 0.02,
        soleY + seatH,
        () => soleY + seatH + 0.1,
        () => innerZ - 0.02,
        0.058,
        16,
        3
      );
      if (cushGeom) kit.mesh(cushGeom, navyCushion, parent);

      // 3D hull-conforming curved backrest cushion following BOTH fore-aft curve AND vertical hull flare!
      const backGeom = buildHullLoftedSolid(
        kit,
        side,
        s0 + 0.04,
        s1 - 0.04,
        soleY + seatH + 0.1,
        (x, z) => Math.min(soleY + seatH + 0.34, safeCeilingY(model, lay, x, z, 0.12)),
        (_x, _y, zOut) => Math.max(innerZ + 0.18, zOut - 0.095),
        0.058,
        16,
        4
      );
      if (backGeom) kit.mesh(backGeom, navyCushion, parent);

      // Curved hull-conforming varnished teak bookshelf + curved sea-fiddle lip directly above the bench!
      const shelfY = soleY + seatH + 0.37; // ~0.59m, gracefully following the sheer curve right below the side deck
      buildCurvedHullShelf(kit, parent, side, s0 + 0.04, s1 - 0.04, shelfY, 0.22, lay, mats.teak);
    });

    // Centerline varnished teak drop-leaf saloon dining table (aligned beside mast compression post)
    const tableX = Math.min(mastX - 0.18, sMid);
    const tableLen = Math.min(1.18, (s1 - s0) * 0.72);
    const tableW = 0.72;
    const tableY = soleY + 0.66;
    kit.box(tableLen * 0.65, 0.04, 0.32, mats.teak, parent, tableX, soleY + 0.02, 0);
    kit.box(0.06, 0.62, 0.24, mats.teak, parent, tableX - tableLen * 0.24, soleY + 0.33, 0);
    kit.box(0.06, 0.62, 0.24, mats.teak, parent, tableX + tableLen * 0.24, soleY + 0.33, 0);
    kit.box(tableLen, 0.036, tableW, mats.teak, parent, tableX, tableY, 0);
    ([-1, 1] as const).forEach((sg) => {
      kit.box(tableLen, 0.028, 0.018, mats.teak, parent, tableX, tableY + 0.024, sg * (tableW * 0.5 - 0.01));
    });
    kit.box(tableLen * 0.62, 0.03, 0.12, mats.bronze, parent, tableX, tableY + 0.022, 0);

    // Classic Newport / Refleks Southern Ocean cabin heater mounted on forward saloon bulkhead (port side)
    const heaterX = bh2X - 0.16;
    const heaterZ = -0.56;
    const flueTopY = safeCeilingY(model, lay, heaterX, heaterZ, 0.04);
    kit.box(0.16, 0.32, 0.2, mats.stainless, parent, heaterX, soleY + 0.64, heaterZ);
    kit.box(0.02, 0.15, 0.13, mats.bronze, parent, heaterX - 0.085, soleY + 0.64, heaterZ);
    kit.rod(v3(heaterX, soleY + 0.8, heaterZ), v3(heaterX, flueTopY, heaterZ), 0.028, mats.stainless, parent);

    // ── KEEL-SUMP MAIN FRESHWATER TANK (300L low-CG ballast tank, tucked cleanly in bilge sump!) ──
    const tankLen = 1.32;
    const tankBotY = soleY - 0.21;
    const tankH = 0.18;
    const tankMaxZ = safeBoxMaxZ(model, sMid - tankLen * 0.5, sMid + tankLen * 0.5, tankBotY, tankBotY + tankH, 0.08);
    const tankW = Math.min(0.4, Math.max(0.2, tankMaxZ * 1.88));
    const tankY = tankBotY + tankH * 0.5;
    kit.box(tankLen, tankH, tankW, waterTankMat, parent, sMid, tankY, 0);
    ([-0.38, 0.38] as const).forEach((dx) => {
      kit.box(0.03, tankH + 0.012, tankW + 0.016, mats.stainless, parent, sMid + dx, tankY, 0);
    });
    kit.mesh(kit.geom(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 14)), mats.bronze, parent, false).position.set(
      sMid,
      tankBotY + tankH + 0.012,
      0
    );
    kit.rod(v3(sMid - tankLen * 0.45, tankY + 0.04, -0.1), v3(bh1X + 0.58, soleY + 0.12, -0.58), 0.015, waterPipeMat, parent);
  }

  // ── 5. PORT SIDE — 3D HULL-CONFORMING OFFSHORE L-GALLEY (KITCHEN) (bh1X .. saloonAftX, z < 0) ──
  {
    const gx0 = bh1X + 0.04;
    const gx1 = saloonAftX - 0.04;
    const gMid = (gx0 + gx1) * 0.5;
    const gLen = gx1 - gx0;
    const counterH = 0.62;
    const counterY = soleY + counterH;
    const innerZ = 0.42;

    // True 3D lofted galley cabinetry flaring full width along the port hull curve!
    const gBase = buildHullLoftedSolid(
      kit,
      'port',
      gx0,
      gx1,
      soleY,
      (x, z) => Math.min(counterY - 0.02, safeCeilingY(model, lay, x, z, 0.08)),
      () => innerZ,
      0.055,
      14,
      6
    );
    if (gBase) kit.mesh(gBase, mats.plywood, parent);
    const gTop = buildHullLoftedSolid(
      kit,
      'port',
      gx0,
      gx1,
      counterY - 0.02,
      (x, z) => Math.min(counterY + 0.015, safeCeilingY(model, lay, x, z, 0.07)),
      () => innerZ - 0.02,
      0.055,
      14,
      2
    );
    if (gTop) kit.mesh(gTop, counterMat, parent);
    // Raised teak sea-fiddle along inboard galley edge
    kit.box(gLen, 0.05, 0.022, mats.teak, parent, gMid, counterY + 0.025, -(innerZ - 0.01));

    // Gimballed 2-burner stainless marine stove & oven nestled inside the widened galley
    const stoveX = gMid + 0.1;
    const stoveMaxZ = safeBoxMaxZ(model, stoveX - 0.22, stoveX + 0.22, soleY + 0.18, counterY + 0.06, 0.08);
    const stoveDepth = Math.min(0.42, Math.max(0.26, stoveMaxZ - innerZ - 0.04));
    const stoveZ = -(innerZ + stoveDepth * 0.5 + 0.02);
    kit.box(0.44, 0.4, stoveDepth, mats.stainless, parent, stoveX, counterY - 0.18, stoveZ);
    kit.box(0.34, 0.22, 0.02, mats.black, parent, stoveX, counterY - 0.2, stoveZ + stoveDepth * 0.5 + 0.006);
    kit.rod(
      v3(stoveX - 0.13, counterY - 0.06, stoveZ + stoveDepth * 0.5 + 0.025),
      v3(stoveX + 0.13, counterY - 0.06, stoveZ + stoveDepth * 0.5 + 0.025),
      0.01,
      mats.bronze,
      parent
    );
    ([-0.1, 0.1] as const).forEach((bx) => {
      const burner = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.064, 0.07, 0.02, 16)), mats.black, parent);
      burner.position.set(stoveX + bx, counterY + 0.038, stoveZ);
    });
    kit.rod(
      v3(stoveX - 0.24, counterY + 0.075, stoveZ + stoveDepth * 0.5 + 0.025),
      v3(stoveX + 0.24, counterY + 0.075, stoveZ + stoveDepth * 0.5 + 0.025),
      0.01,
      mats.stainless,
      parent
    );

    // Recessed stainless galley sink + brass manual gooseneck freshwater hand-pump
    const sinkX = gx0 + 0.28;
    const sinkZ = -(innerZ + 0.22);
    kit.box(0.32, 0.036, 0.28, mats.stainless, parent, sinkX, counterY + 0.004, sinkZ);
    kit.box(0.26, 0.026, 0.22, mats.black, parent, sinkX, counterY + 0.011, sinkZ);
    kit.rod(v3(sinkX, counterY + 0.01, sinkZ - 0.15), v3(sinkX, counterY + 0.18, sinkZ - 0.15), 0.011, mats.bronze, parent);
    kit.rod(v3(sinkX, counterY + 0.18, sinkZ - 0.15), v3(sinkX, counterY + 0.14, sinkZ - 0.04), 0.009, mats.bronze, parent);

    // Curved teak plate & mug shelf hugging the port hull above the galley counter
    buildCurvedHullShelf(kit, parent, 'port', gx0 + 0.08, gx1 - 0.06, counterY + 0.14, 0.2, lay, mats.teak);
  }

  // ── 6. STARBOARD SIDE — HULL-CONFORMING CHART TABLE & PRE-1988 RADIO STATION (bh1X .. saloonAftX, z > 0) ──
  {
    const nx0 = bh1X + 0.04;
    const nx1 = saloonAftX - 0.04;
    const deskY = soleY + 0.62;
    const deskX0 = nx0 + 0.44;
    const deskX1 = nx1;
    const deskX = (deskX0 + deskX1) * 0.5;
    const deskInnerZ = 0.4;

    // Hull-conforming navigator bench seat tucked cleanly behind chart desk
    const seatBase = buildHullLoftedSolid(
      kit,
      'stbd',
      nx0 + 0.02,
      nx0 + 0.38,
      soleY,
      () => soleY + 0.4,
      () => deskInnerZ + 0.02,
      0.055,
      6,
      5
    );
    if (seatBase) kit.mesh(seatBase, mats.plywood, parent);
    const seatCush = buildHullLoftedSolid(
      kit,
      'stbd',
      nx0 + 0.03,
      nx0 + 0.37,
      soleY + 0.4,
      () => soleY + 0.47,
      () => deskInnerZ,
      0.06,
      6,
      2
    );
    if (seatCush) kit.mesh(seatCush, navyCushion, parent);

    // Hull-conforming forward-facing varnished teak chart table top & drawer maximizing starboard beam!
    const deskTop = buildHullLoftedSolid(
      kit,
      'stbd',
      deskX0,
      deskX1,
      deskY - 0.12,
      (x, z) => Math.min(deskY, safeCeilingY(model, lay, x, z, 0.08)),
      () => deskInnerZ,
      0.055,
      10,
      3
    );
    if (deskTop) kit.mesh(deskTop, mats.teak, parent);
    kit.box(0.045, 0.54, 0.045, mats.teak, parent, deskX0 + 0.04, soleY + 0.27, deskInnerZ + 0.04);
    kit.box(0.045, 0.54, 0.045, mats.teak, parent, deskX1 - 0.04, soleY + 0.27, deskInnerZ + 0.04);

    // Unrolled Admiralty paper ocean navigation chart spread across chart table
    const deskOutAtMid = safeInnerZ(model, deskX, deskY, 0.08);
    const chartZ = deskInnerZ + Math.min(0.32, (deskOutAtMid - deskInnerZ) * 0.48);
    const chartW = Math.min(0.46, Math.max(0.28, (deskOutAtMid - deskInnerZ) * 0.72));
    const chartMesh = kit.mesh(kit.geom(new THREE.PlaneGeometry(0.54, chartW)), chartMat, parent, false);
    chartMesh.rotation.x = -Math.PI / 2;
    chartMesh.position.set(deskX, deskY + 0.006, chartZ);
    // Brass parallel ruler + varnished teak sextant box + red night-vision chart lamp
    kit.box(0.22, 0.008, 0.03, mats.bronze, parent, deskX - 0.08, deskY + 0.012, chartZ - 0.1);
    kit.box(0.18, 0.09, 0.18, mats.teak, parent, deskX + 0.16, deskY + 0.045, chartZ + chartW * 0.24);
    kit.box(0.035, 0.018, 0.018, mats.bronze, parent, deskX + 0.07, deskY + 0.055, chartZ + chartW * 0.24);
    kit.rod(v3(deskX + 0.24, deskY + 0.01, chartZ + chartW * 0.34), v3(deskX + 0.18, deskY + 0.22, chartZ + chartW * 0.26), 0.008, mats.bronze, parent);
    kit.mesh(kit.geom(new THREE.SphereGeometry(0.024, 10, 8)), redLampGlow, parent, false).position.set(
      deskX + 0.16,
      deskY + 0.21,
      chartZ + chartW * 0.22
    );

    // Pre-1988 Analog Radio & Instrument Console tucked neatly inside cabin trunk beam under starboard coachroof
    const panelZ = Math.min(0.76, lay.cabinHalfTop - 0.12);
    const panelTopMax = safeCeilingY(model, lay, deskX, panelZ, 0.12);
    const panelH = Math.min(0.32, Math.max(0.2, panelTopMax - (deskY + 0.06)));
    const panelY = deskY + 0.06 + panelH * 0.5;
    kit.box(0.76, panelH, 0.12, mats.teak, parent, deskX, panelY, panelZ);
    kit.box(0.28, 0.12, 0.14, radioChassis, parent, deskX - 0.18, panelY - 0.03, panelZ - 0.035);
    kit.box(0.12, 0.04, 0.015, dialGlow, parent, deskX - 0.2, panelY - 0.02, panelZ - 0.11);
    kit.box(0.18, 0.08, 0.12, radioChassis, parent, deskX + 0.08, panelY - 0.04, panelZ - 0.035);
    kit.box(0.08, 0.028, 0.015, dialGlow, parent, deskX + 0.07, panelY - 0.035, panelZ - 0.1);
    kit.box(0.18, 0.14, 0.035, mats.black, parent, deskX + 0.26, panelY - 0.02, panelZ - 0.065);
    ([-0.1, 0.1] as const).forEach((dx) => {
      const clock = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.056, 0.06, 0.03, 18)), mats.bronze, parent);
      clock.rotation.x = Math.PI / 2;
      clock.position.set(deskX + dx, panelY + panelH * 0.26, panelZ - 0.065);
      const face = kit.mesh(kit.geom(new THREE.CircleGeometry(0.044, 16)), creamPillow, parent, false);
      face.rotation.y = Math.PI;
      face.position.set(deskX + dx, panelY + panelH * 0.26, panelZ - 0.082);
    });
  }

  // ── 7. COMPANIONWAY STAIRS, COAXIAL MARINE DIESEL ENGINE & DRIVETRAIN, FUEL TANK & QUARTER BERTH ──
  {
    // Solid teak companionway stairs descending cleanly FORWARD from cabinAftX bulkhead down to cabin sole
    const topX = cabinAftX + 0.04;
    const topY = deckHeightAt(model, cabinAftX, 0) + 0.02;
    const botX = cabinAftX + 0.66;
    const botY = soleY + 0.02;
    const stairHalfW = 0.22;

    ([-1, 1] as const).forEach((sg) => {
      kit.rod(v3(topX, topY, sg * stairHalfW), v3(botX, botY, sg * stairHalfW), 0.022, mats.teak, parent);
      kit.rod(v3(topX, topY + 0.22, sg * (stairHalfW + 0.02)), v3(botX - 0.06, botY + 0.38, sg * (stairHalfW + 0.02)), 0.011, mats.bronze, parent);
    });
    for (let step = 1; step <= 4; step++) {
      const f = step / 5;
      const sx = THREE.MathUtils.lerp(topX, botX, f);
      const sy = THREE.MathUtils.lerp(topY, botY, f);
      kit.box(0.15, 0.03, stairHalfW * 2 - 0.02, mats.teak, parent, sx, sy, 0);
      kit.box(0.014, 0.032, stairHalfW * 2 - 0.02, mats.bronze, parent, sx + 0.074, sy + 0.002, 0);
    }

    // ── COAXIAL 3-CYLINDER MARINE DIESEL ENGINE + GEARBOX + STUFFING BOX + PROPELLER SHAFT ──
    // Built directly on `drivetrainLayout(model)` so engine, gearbox, stuffing box, stern tube & underwater
    // bronze propeller share ONE exact continuous 3D coaxial shaft axis!
    const drive = drivetrainLayout(model);
    const engGroup = new THREE.Group();
    engGroup.position.copy(drive.engineCenter);
    engGroup.rotation.z = drive.shaftAngle;

    // Longitudinal engine bearers supporting the tilted diesel block inside the aft bilge
    ([-0.155, 0.155] as const).forEach((ez) => {
      kit.box(0.76, 0.09, 0.045, mats.frame, engGroup, -0.06, -0.1, ez);
    });
    // Cast-iron marine green 3-cylinder block, silver rocker cover, heat exchanger & bronze raw-water pump
    kit.box(0.5, 0.28, 0.26, engineGreen, engGroup, 0.02, 0.07, 0);
    kit.box(0.44, 0.075, 0.18, mats.stainless, engGroup, 0.02, 0.24, 0);
    const hx = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.052, 0.052, 0.36, 14)), engineGreen, engGroup);
    hx.rotation.z = Math.PI / 2;
    hx.position.set(0.02, 0.16, 0.155);
    const pumpB = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.04, 0.04, 0.07, 12)), mats.bronze, engGroup);
    pumpB.rotation.z = Math.PI / 2;
    pumpB.position.set(0.28, 0.05, -0.1);

    // Coaxial flywheel housing, marine reverse gearbox & flexible shaft coupling centered at local y = 0!
    const gear = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.105, 0.115, 0.18, 16)), engineGreen, engGroup);
    gear.rotation.z = Math.PI / 2;
    gear.position.set(-0.31, 0, 0);
    const coupling = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.055, 0.055, 0.07, 14)), mats.bronze, engGroup);
    coupling.rotation.z = Math.PI / 2;
    coupling.position.set(-0.42, 0, 0);
    parent.add(engGroup);

    // Continuous stainless steel propeller shaft running straight from gearbox coupling through bronze stuffing box
    // all the way to the keel stern-tube exit (meeting `rigParts.ts` external shaft coaxially to 0.000m!)
    kit.rod(drive.gearOut, drive.sternExit, 0.024, mats.stainless, parent);
    // Bronze stern-tube stuffing box (packing gland) coaxially mounted on the shaft
    const gland = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.048, 0.048, 0.12, 12)), mats.bronze, parent);
    gland.position.copy(drive.stuffingBox);
    gland.rotation.z = Math.PI / 2 + drive.shaftAngle;

    // Aft Stainless Diesel Fuel Tank (~220L) tucked cleanly above the prop shaft & strictly below cockpit sole
    const fuelX = cockpitAftX + 0.56;
    const fuelBotY = soleY - 0.08;
    const fuelCeil = safeCeilingY(model, lay, fuelX, 0, 0.08);
    const fuelH = Math.min(0.26, Math.max(0.16, fuelCeil - fuelBotY));
    const fuelMaxZ = safeBoxMaxZ(model, fuelX - 0.3, fuelX + 0.3, fuelBotY, fuelBotY + fuelH, 0.09);
    const fuelW = Math.min(0.46, Math.max(0.22, fuelMaxZ * 1.8));
    kit.box(0.6, fuelH, fuelW, mats.stainless, parent, fuelX, fuelBotY + fuelH * 0.5, 0);
    kit.mesh(kit.geom(new THREE.CylinderGeometry(0.036, 0.036, 0.035, 12)), mats.bronze, parent, false).position.set(
      fuelX + 0.14,
      fuelBotY + fuelH + 0.015,
      0.08
    );

    // Dual AGM Deep-Cycle Marine Battery Bank (port aft mechanical bay, strictly inside hull & below cockpit)
    const batX = drive.engineCenter.x - 0.35;
    const batMaxZ = safeBoxMaxZ(model, batX - 0.24, batX + 0.24, soleY, soleY + 0.22, 0.09);
    const batZ = -Math.min(0.56, Math.max(0.32, batMaxZ - 0.11));
    ([-0.13, 0.13] as const).forEach((dx) => {
      kit.box(0.22, 0.18, 0.16, mats.black, parent, batX + dx, soleY + 0.09, batZ);
      kit.box(0.028, 0.022, 0.028, mats.navRed, parent, batX + dx, soleY + 0.19, batZ + 0.05);
    });

    // Starboard Offshore Quarter Sea-Berth: 3D hull-conforming berth tucked under starboard side deck/cockpit seat
    const qb0 = cockpitAftX + 0.36;
    const qb1 = bh1X - 0.08;
    if (qb1 - qb0 > 0.5) {
      const qbBase = buildHullLoftedSolid(
        kit,
        'stbd',
        qb0,
        qb1,
        soleY + 0.16,
        () => soleY + 0.2,
        () => 0.44,
        0.055,
        10,
        2
      );
      if (qbBase) kit.mesh(qbBase, mats.plywood, parent);
      const qbCush = buildHullLoftedSolid(
        kit,
        'stbd',
        qb0 + 0.02,
        qb1 - 0.02,
        soleY + 0.2,
        (x, z) => Math.min(soleY + 0.29, safeCeilingY(model, lay, x, z, 0.08)),
        () => 0.44,
        0.058,
        10,
        2
      );
      if (qbCush) kit.mesh(qbCush, navyCushion, parent);
    }
  }
}
