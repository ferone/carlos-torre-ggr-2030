import * as THREE from 'three';
import { computeDeckLayout, type DeckLayout, interiorCeilingAt } from './deckParts';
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
  const mastX = hullDims(model).mastX;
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

  const bh1X = bulkheads.aftX; // 3-door aft cabin bulkhead inside the full-height cabin trunk (cabinAftX + 0.34)
  const bh2X = bulkheads.saloonFwdX; // forward saloon / head bulkhead
  const bh3X = bulkheads.vBerthX; // V-berth bulkhead (beneath forward cabin trunk roof)
  const bh4X = bulkheads.crashX; // watertight bow crash bulkhead
  const saloonAftX = bh1X + 1.22; // transition between galley/nav and main saloon
  // Shared inboard galley edge so plumbing and cabinetry stay permanently aligned (wide aisle + clear port aft door)
  const galleyInnerZ = 0.84;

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

    // Port side: marine toilet mounted close to the port hull wall on a 3D hull-conforming stepped plinth
    // (keeps the central aisle 100% open while the plinth base adapts to the curving bow bilge with zero hull pokes!)
    const plinthH = 0.16;
    const plinthInnerZ = 0.38;
    const toiletX0 = x0;
    const toiletX1 = midX + 0.04;
    const toiletX = (toiletX0 + toiletX1) * 0.5;
    const plinthGeom = buildHullLoftedSolid(
      kit,
      'port',
      toiletX0,
      toiletX1,
      soleY,
      () => soleY + plinthH,
      () => plinthInnerZ,
      0.055,
      8,
      4
    );
    if (plinthGeom) kit.mesh(plinthGeom, mats.gelcoat, parent);

    // At plinth top (soleY + 0.16), the hull has flared wide enough to tuck the porcelain bowl right near the port wall!
    const toiletTopY = soleY + plinthH;
    const bowlMaxZ = safeBoxMaxZ(model, toiletX - 0.16, toiletX + 0.16, toiletTopY, toiletTopY + 0.34, 0.075);
    const headZ = -Math.max(0.46, Math.min(0.68, bowlMaxZ - 0.15));
    const bowlBase = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.088, 0.105, 0.16, 16)), porcelain, parent);
    bowlBase.position.set(toiletX, toiletTopY + 0.08, headZ);
    const bowlRim = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.14, 0.102, 0.12, 16)), porcelain, parent);
    bowlRim.position.set(toiletX, toiletTopY + 0.21, headZ);
    const seat = kit.mesh(kit.geom(new THREE.TorusGeometry(0.124, 0.019, 8, 20)), mats.teak, parent);
    seat.rotation.x = Math.PI / 2;
    seat.position.set(toiletX, toiletTopY + 0.28, headZ);
    // Manual bronze Lavac/Blakes piston pump mounted on the plinth just aft/outboard of the bowl
    const pumpX = toiletX - 0.15;
    const pumpZ = Math.max(-(bowlMaxZ - 0.06), headZ - 0.05);
    const pump = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 12)), mats.bronze, parent);
    pump.position.set(pumpX, toiletTopY + 0.12, pumpZ);
    kit.rod(v3(pumpX, toiletTopY + 0.24, pumpZ), v3(pumpX, toiletTopY + 0.36, pumpZ), 0.009, mats.stainless, parent);
    kit.box(0.03, 0.022, 0.07, mats.teak, parent, pumpX, toiletTopY + 0.37, pumpZ);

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

    // Starboard side (opposite the toilet!): waist-height hull-conforming oilskin & linen cabinet
    // with a clean flat varnished teak top strictly BELOW the side-deck sheer & oval bronze portlight windows!
    const lockerInnerZ = 0.38;
    const lockerTopY = soleY + 0.82; // +0.70m: crisp level countertop well below the cabin windows (~1.10m)
    const lockerBase = buildHullLoftedSolid(
      kit,
      'stbd',
      x0,
      x1,
      soleY,
      (x, z) => Math.min(lockerTopY - 0.026, safeCeilingY(model, lay, x, z, 0.08)),
      () => lockerInnerZ,
      0.055,
      14,
      6
    );
    if (lockerBase) kit.mesh(lockerBase, mats.plywood, parent);
    const lockerTop = buildHullLoftedSolid(
      kit,
      'stbd',
      x0,
      x1,
      lockerTopY - 0.026,
      (x, z) => Math.min(lockerTopY, safeCeilingY(model, lay, x, z, 0.07)),
      () => lockerInnerZ - 0.015,
      0.055,
      14,
      2
    );
    if (lockerTop) kit.mesh(lockerTop, mats.teak, parent);
    // Raised varnished teak sea-fiddle rail along the inboard top edge
    kit.box(x1 - x0 - 0.02, 0.042, 0.02, mats.teak, parent, midX, lockerTopY + 0.021, lockerInnerZ - 0.005);
    // Varnished teak louvered door panel & brass knob on the inboard vertical face
    const doorH = Math.max(0.45, lockerTopY - soleY - 0.14);
    kit.box((x1 - x0) * 0.72, doorH, 0.024, mats.teak, parent, midX, soleY + 0.05 + doorH * 0.5, lockerInnerZ - 0.012);
    kit.mesh(kit.geom(new THREE.SphereGeometry(0.02, 10, 8)), mats.bronze, parent, false).position.set(
      midX - 0.14,
      soleY + 0.44,
      lockerInnerZ - 0.034
    );
  }

  // ── 4. MAIN SALOON — VERTICAL-BACK SETTEES, OUTBOARD CURVED STOWAGE SHELVES WITH GEAR, TABLE & AFT WATER TANK ──
  {
    const s0 = saloonAftX + 0.04;
    const s1 = bh2X - 0.04;
    const sMid = (s0 + s1) * 0.5;
    const seatH = 0.34;
    // Benches stop at a realistic human seat depth (~0.50m, |z| = 0.48..0.98) with a vertical backing wall;
    // outboard of |z| = 0.98, curved hull-following stowage shelves hold food provisions, charts & instruments!
    const benchInnerZ = 0.48;
    const benchOuterZ = 0.98;

    const provisionCrateMat = kit.mat(new THREE.MeshStandardMaterial({ color: '#B4844C', roughness: 0.78 }));
    const tinCanMat = kit.mat(new THREE.MeshStandardMaterial({ color: '#C5CFD8', roughness: 0.3, metalness: 0.75 }));
    const bookRedMat = kit.mat(new THREE.MeshStandardMaterial({ color: '#8C242A', roughness: 0.75 }));
    const bookBlueMat = kit.mat(new THREE.MeshStandardMaterial({ color: '#1B4965', roughness: 0.75 }));

    (['port', 'stbd'] as const).forEach((side) => {
      const sg = side === 'stbd' ? 1 : -1;
      // Settee locker base stops cleanly at benchOuterZ (clamped inside hull where bow narrows)
      const baseGeom = buildHullLoftedSolid(
        kit,
        side,
        s0,
        s1,
        soleY,
        () => soleY + seatH,
        () => benchInnerZ,
        0.055,
        14,
        5
      );
      if (baseGeom) kit.mesh(baseGeom, mats.plywood, parent);
      kit.box(s1 - s0, 0.04, 0.028, mats.teak, parent, sMid, soleY + seatH - 0.01, sg * benchInnerZ);

      // Realistic 0.50m deep navy settee seat cushion stopping at vertical back wall (benchOuterZ)
      const seatDepth = benchOuterZ - benchInnerZ + 0.02;
      const seatCenterZ = benchInnerZ - 0.02 + seatDepth * 0.5;
      // Clamp cushion width safely at each end where hull narrows forward
      const seatMaxZ = safeBoxMaxZ(model, s0 + 0.02, s1 - 0.02, soleY + seatH, soleY + seatH + 0.1, 0.06);
      const actualOuterZ = Math.min(benchOuterZ, seatMaxZ);
      const actualDepth = Math.max(0.32, actualOuterZ - (benchInnerZ - 0.02));
      const actualCenterZ = benchInnerZ - 0.02 + actualDepth * 0.5;
      kit.box(s1 - s0 - 0.04, 0.1, actualDepth, navyCushion, parent, sMid, soleY + seatH + 0.05, sg * actualCenterZ);

      // Vertical varnished teak bench-back wall rising cleanly behind the cushion to support the outboard shelf!
      const backWallZ = actualOuterZ + 0.015;
      const backWallH = 0.28;
      kit.box(s1 - s0 - 0.04, backWallH, 0.024, mats.teak, parent, sMid, soleY + seatH + 0.06 + backWallH * 0.5, sg * backWallZ);
      // Upright padded navy backrest resting cleanly against the vertical bench-back wall
      kit.box(
        s1 - s0 - 0.08,
        0.24,
        0.075,
        navyCushion,
        parent,
        sMid,
        soleY + seatH + 0.1 + 0.12,
        sg * (backWallZ - 0.052)
      );

      // Outboard curved stowage shelf directly on top of the vertical bench-back wall (z = backWallZ .. hull curve!)
      const shelfY = soleY + seatH + 0.06 + backWallH; // ~0.56m, right atop the vertical bench back
      const shelfFloor = buildHullLoftedSolid(
        kit,
        side,
        s0 + 0.02,
        s1 - 0.02,
        shelfY,
        (x, z) => Math.min(shelfY + 0.026, safeCeilingY(model, lay, x, z, 0.07)),
        () => backWallZ - 0.01,
        0.055,
        16,
        2
      );
      if (shelfFloor) kit.mesh(shelfFloor, mats.teak, parent);

      // Raised teak sea-fiddle rail along the front edge of the shelf (at backWallZ) keeping provisions secure at sea
      kit.box(s1 - s0 - 0.04, 0.055, 0.02, mats.teak, parent, sMid, shelfY + 0.042, sg * (backWallZ - 0.005));

      // Vertical teak cubby dividers creating 3 stowage bays inside the curved hull shelf
      const bayXs = [s0 + (s1 - s0) * 0.34, s0 + (s1 - s0) * 0.67];
      bayXs.forEach((dx) => {
        const zHull = safeInnerZ(model, dx, shelfY + 0.08, 0.06);
        const w = zHull - backWallZ;
        const hMax = Math.min(0.14, safeCeilingY(model, lay, dx, sg * zHull, 0.07) - (shelfY + 0.025));
        if (w > 0.08 && hMax > 0.05) {
          kit.box(0.02, hMax, w, mats.teak, parent, dx, shelfY + 0.025 + hMax * 0.5, sg * (backWallZ + w * 0.5));
        }
      });

      // Realistic stowed provisions, pilot books, rolled charts & brass instruments inside the 3 curved shelf bays!
      const bayCenters = [s0 + (s1 - s0) * 0.18, sMid, s0 + (s1 - s0) * 0.83];
      bayCenters.forEach((bx, bIdx) => {
        const zHull = safeInnerZ(model, bx, shelfY + 0.08, 0.08);
        const availW = zHull - (backWallZ + 0.03);
        const ceilHere = safeCeilingY(model, lay, bx, sg * (backWallZ + availW * 0.5), 0.07);
        const availH = ceilHere - (shelfY + 0.03);
        if (availW < 0.09 || availH < 0.07) return;
        const itemZ = sg * (backWallZ + 0.03 + Math.min(0.11, availW * 0.45));
        if (bIdx === 0) {
          // Bay 1: Dry-food provision box + stainless food tins
          const h = Math.min(0.1, availH * 0.85);
          kit.box(0.18, h, Math.min(0.14, availW * 0.72), provisionCrateMat, parent, bx - 0.06, shelfY + 0.026 + h * 0.5, itemZ);
          for (let c = 0; c < 2; c++) {
            const can = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.032, 0.032, Math.min(0.08, availH * 0.75), 10)), tinCanMat, parent, false);
            can.position.set(bx + 0.09 + c * 0.07, shelfY + 0.026 + Math.min(0.04, availH * 0.37), itemZ);
          }
        } else if (bIdx === 1) {
          // Bay 2: Ocean pilot books & logbooks stacked neatly inside the fiddle
          const h = Math.min(0.11, availH * 0.88);
          kit.box(0.038, h, Math.min(0.14, availW * 0.72), bookRedMat, parent, bx - 0.06, shelfY + 0.026 + h * 0.5, itemZ);
          kit.box(0.034, h * 0.92, Math.min(0.13, availW * 0.68), bookBlueMat, parent, bx - 0.02, shelfY + 0.026 + h * 0.46, itemZ);
          kit.box(0.04, h * 0.96, Math.min(0.14, availW * 0.72), creamPillow, parent, bx + 0.025, shelfY + 0.026 + h * 0.48, itemZ);
        } else {
          // Bay 3: Brass instrument case / binoculars box & rolled chart tube
          const h = Math.min(0.085, availH * 0.8);
          kit.box(0.16, h, Math.min(0.12, availW * 0.65), mats.bronze, parent, bx - 0.05, shelfY + 0.026 + h * 0.5, itemZ);
          const tube = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.024, 0.024, 0.22, 10)), creamPillow, parent, false);
          tube.rotation.z = Math.PI / 2;
          tube.position.set(bx + 0.06, shelfY + 0.052, itemZ);
        }
      });

      // Suppress unused local warning while preserving seat geometry readability
      void seatCenterZ;
    });

    // Centerline varnished teak drop-leaf saloon dining table (positioned aft of the mast compression post)
    const tableX = Math.min(mastX - 0.52, sMid - 0.1);
    const tableLen = Math.min(1.06, (s1 - s0) * 0.64);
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

    // ── KEEL-SUMP MAIN FRESHWATER TANK (260L, located strictly AFT of the solid keel mast step!) ──
    // Leaves the mast compression post at `mastX` firmly supported on the solid keel backbone!
    const tankX0 = bh1X + 0.56;
    const tankX1 = mastX - 0.34;
    const tankMidX = (tankX0 + tankX1) * 0.5;
    const tankLen = Math.max(0.65, tankX1 - tankX0);
    const tankBotY = soleY - 0.21;
    const tankH = 0.17;
    const tankMaxZ = safeBoxMaxZ(model, tankX0, tankX1, tankBotY, tankBotY + tankH, 0.08);
    const tankW = Math.min(0.4, Math.max(0.2, tankMaxZ * 1.85));
    const tankY = tankBotY + tankH * 0.5;
    kit.box(tankLen, tankH, tankW, waterTankMat, parent, tankMidX, tankY, 0);
    ([-tankLen * 0.28, tankLen * 0.28] as const).forEach((dx) => {
      kit.box(0.03, tankH + 0.012, tankW + 0.016, mats.stainless, parent, tankMidX + dx, tankY, 0);
    });
    kit.mesh(kit.geom(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 14)), mats.bronze, parent, false).position.set(
      tankMidX,
      tankBotY + tankH + 0.012,
      0
    );

    // Realistic marine freshwater plumbing: exits from the BOTTOM of the keel-sump tank deep in the bilge,
    // runs aft well under the sole, then curves smoothly UP hugging the inside of the port hull wall
    // completely behind the galley cabinet (never crossing the aisle or cabinet front!) to the brass faucet!
    const pipeBilgeY = tankBotY + 0.025; // bottom outlet of tank (~ -0.305m, deep under cabin sole)
    const sinkPipeX = bh1X + 0.34;
    const sinkPipeZ = -(galleyInnerZ + 0.2 + 0.14); // aligns directly under the outboard galley brass hand-pump faucet
    const pTankBotOut = v3(tankX0, pipeBilgeY, -0.06);
    const pBilgeAft = v3(sinkPipeX, pipeBilgeY, -0.06);
    kit.rod(pTankBotOut, pBilgeAft, 0.013, waterPipeMat, parent);
    // Bronze bottom outlet valve & bilge elbow
    [pTankBotOut, pBilgeAft].forEach((pt) => {
      const fit = kit.mesh(kit.geom(new THREE.SphereGeometry(0.02, 10, 8)), mats.bronze, parent, false);
      fit.position.copy(pt);
    });

    // Smooth hull-hugging curve rising along the port inner hull wall behind the galley cabinet to under-counter height
    const counterUnderY = soleY + 0.56;
    const hullPipePts: THREE.Vector3[] = [pBilgeAft.clone()];
    for (let k = 1; k <= 8; k++) {
      const f = k / 8;
      const py = THREE.MathUtils.lerp(pipeBilgeY, counterUnderY, f);
      // Hug the exact inner port hull curve (clearance = 0.055m inside liner), staying strictly behind galley front
      const zCurve = -Math.max(0.08, safeInnerZ(model, sinkPipeX, py, 0.06));
      hullPipePts.push(v3(sinkPipeX, py, zCurve));
    }
    kit.tube(hullPipePts, 0.013, waterPipeMat, parent, 28, 8);
    // Final neat under-counter horizontal stub & vertical riser straight into the base of the brass hand-pump
    const pHullTop = hullPipePts[hullPipePts.length - 1];
    const pUnderFaucet = v3(sinkPipeX, counterUnderY, sinkPipeZ);
    const pFaucetBase = v3(sinkPipeX, soleY + 0.62, sinkPipeZ);
    kit.rod(pHullTop, pUnderFaucet, 0.013, waterPipeMat, parent);
    kit.rod(pUnderFaucet, pFaucetBase, 0.013, waterPipeMat, parent);
    [pHullTop, pUnderFaucet].forEach((pt) => {
      const elbow = kit.mesh(kit.geom(new THREE.SphereGeometry(0.019, 10, 8)), mats.bronze, parent, false);
      elbow.position.copy(pt);
    });
  }

  // ── 5. PORT SIDE — 3D HULL-CONFORMING OFFSHORE L-GALLEY (TUCKED CLOSE TO PORT HULL FOR WIDE AISLE & AFT CABIN DOOR) ──
  {
    const gx0 = bh1X + 0.08;
    const gx1 = saloonAftX - 0.04;
    const gMid = (gx0 + gx1) * 0.5;
    const gLen = gx1 - gx0;
    const counterH = 0.62;
    const counterY = soleY + counterH;
    // Tucked closely against the port hull wall (galleyInnerZ = 0.84) leaving a wide open aisle & clear port aft cabin doorway!
    const innerZ = galleyInnerZ;

    // True 3D lofted galley cabinetry flaring full width along the port hull curve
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

    // Gimballed 2-burner stainless marine stove & oven nestled cleanly inside the outboard galley
    const stoveX = gMid + 0.1;
    const stoveH = 0.34;
    const stoveY = counterY - stoveH * 0.5 - 0.01;
    const stoveMaxZ = safeBoxMaxZ(model, stoveX - 0.22, stoveX + 0.22, stoveY - stoveH * 0.5, counterY + 0.06, 0.08);
    const stoveDepth = Math.min(0.36, Math.max(0.18, stoveMaxZ - innerZ - 0.03));
    const stoveZ = -(innerZ + stoveDepth * 0.5 + 0.015);
    kit.box(0.44, stoveH, stoveDepth, mats.stainless, parent, stoveX, stoveY, stoveZ);
    kit.box(0.34, 0.19, 0.02, mats.black, parent, stoveX, stoveY - 0.01, stoveZ + stoveDepth * 0.5 + 0.006);
    kit.rod(
      v3(stoveX - 0.13, counterY - 0.06, stoveZ + stoveDepth * 0.5 + 0.025),
      v3(stoveX + 0.13, counterY - 0.06, stoveZ + stoveDepth * 0.5 + 0.025),
      0.01,
      mats.bronze,
      parent
    );
    ([-0.1, 0.1] as const).forEach((bx) => {
      const burner = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.062, 0.068, 0.02, 16)), mats.black, parent);
      burner.position.set(stoveX + bx, counterY + 0.038, stoveZ);
    });
    kit.rod(
      v3(stoveX - 0.24, counterY + 0.075, stoveZ + stoveDepth * 0.5 + 0.025),
      v3(stoveX + 0.24, counterY + 0.075, stoveZ + stoveDepth * 0.5 + 0.025),
      0.01,
      mats.stainless,
      parent
    );

    // Recessed stainless galley sink + brass manual gooseneck freshwater hand-pump (connected directly to hull-hugging pipe!)
    const sinkX = bh1X + 0.34;
    const sinkZ = -(innerZ + 0.2);
    kit.box(0.3, 0.036, 0.25, mats.stainless, parent, sinkX, counterY + 0.004, sinkZ);
    kit.box(0.24, 0.026, 0.19, mats.black, parent, sinkX, counterY + 0.011, sinkZ);
    kit.rod(v3(sinkX, counterY + 0.01, sinkZ - 0.14), v3(sinkX, counterY + 0.18, sinkZ - 0.14), 0.011, mats.bronze, parent);
    kit.rod(v3(sinkX, counterY + 0.18, sinkZ - 0.14), v3(sinkX, counterY + 0.14, sinkZ - 0.04), 0.009, mats.bronze, parent);

    // Curved teak plate & mug shelf hugging the port hull above the galley counter
    buildCurvedHullShelf(kit, parent, 'port', gx0 + 0.08, gx1 - 0.06, counterY + 0.14, 0.2, lay, mats.teak);
  }

  // ── 6. STARBOARD SIDE — COMPACT CHART DESK & FULL-DEPTH HULL-CONFORMING RADIO CONSOLE (WIDE STAIR VESTIBULE) ──
  {
    const nx0 = bh1X + 0.08;
    const nx1 = saloonAftX - 0.04;
    const deskY = soleY + 0.62;
    // Shorter chart/radio desk (~0.60m long) & pushed outboard to z = 0.82 for generous room on BOTH sides of the stairs
    // and completely unobstructed access to the starboard aft single-bed doorway!
    const deskX0 = Math.max(nx0 + 0.58, nx1 - 0.6);
    const deskX1 = nx1;
    const deskX = (deskX0 + deskX1) * 0.5;
    const deskInnerZ = 0.82;

    // Compact hull-conforming navigator bench tucked outboard behind the shorter chart desk (clear of starboard aft door)
    const seatX0 = nx0 + 0.16;
    const seatX1 = deskX0 - 0.08;
    if (seatX1 - seatX0 > 0.2) {
      const seatBase = buildHullLoftedSolid(
        kit,
        'stbd',
        seatX0,
        seatX1,
        soleY,
        () => soleY + 0.4,
        () => deskInnerZ + 0.04,
        0.055,
        6,
        5
      );
      if (seatBase) kit.mesh(seatBase, mats.plywood, parent);
      const seatCush = buildHullLoftedSolid(
        kit,
        'stbd',
        seatX0 + 0.01,
        seatX1 - 0.01,
        soleY + 0.4,
        () => soleY + 0.465,
        () => deskInnerZ + 0.02,
        0.06,
        6,
        2
      );
      if (seatCush) kit.mesh(seatCush, navyCushion, parent);
    }

    // Shorter hull-conforming forward-facing varnished teak chart desk & drawer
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
    const legZ = Math.min(deskInnerZ + 0.03, safeBoxMaxZ(model, deskX0, deskX1, soleY, deskY - 0.12, 0.07) - 0.025);
    kit.box(0.045, 0.54, 0.045, mats.teak, parent, deskX0 + 0.04, soleY + 0.27, legZ);
    kit.box(0.045, 0.54, 0.045, mats.teak, parent, deskX1 - 0.04, soleY + 0.27, legZ);

    // Full-depth vertical radio & instrument cabinet running ALL THE WAY OUT TO THE STARBOARD HULL WALL!
    // Sits cleanly on the outboard half of the chart desk, lofted seamlessly to the curved hull & deck/cabin ceiling.
    const panelFaceZ = Math.min(1.18, safeInnerZ(model, deskX, deskY + 0.16, 0.24));
    const panelGeom = buildHullLoftedSolid(
      kit,
      'stbd',
      deskX0,
      deskX1,
      deskY,
      (x, z) => safeCeilingY(model, lay, x, z, 0.075),
      () => panelFaceZ,
      0.055,
      10,
      5
    );
    if (panelGeom) kit.mesh(panelGeom, mats.teak, parent);

    // Unrolled Admiralty paper ocean navigation chart spread across the clear inboard chart surface
    const clearW = Math.max(0.24, panelFaceZ - deskInnerZ - 0.05);
    const chartZ = deskInnerZ + clearW * 0.5 + 0.02;
    const chartLen = Math.min(0.46, deskX1 - deskX0 - 0.08);
    const chartMesh = kit.mesh(kit.geom(new THREE.PlaneGeometry(chartLen, clearW)), chartMat, parent, false);
    chartMesh.rotation.x = -Math.PI / 2;
    chartMesh.position.set(deskX, deskY + 0.006, chartZ);
    // Brass parallel ruler + teak sextant case + red night-vision chart lamp
    kit.box(0.2, 0.008, 0.028, mats.bronze, parent, deskX - 0.06, deskY + 0.012, chartZ - clearW * 0.22);
    kit.box(0.15, 0.075, 0.14, mats.teak, parent, deskX + 0.14, deskY + 0.038, chartZ + clearW * 0.18);
    kit.rod(v3(deskX + 0.2, deskY + 0.01, panelFaceZ - 0.04), v3(deskX + 0.15, deskY + 0.19, panelFaceZ - 0.12), 0.007, mats.bronze, parent);
    kit.mesh(kit.geom(new THREE.SphereGeometry(0.022, 10, 8)), redLampGlow, parent, false).position.set(
      deskX + 0.14,
      deskY + 0.185,
      panelFaceZ - 0.14
    );

    // HF/SSB Marine Radio, VHF Radio, DC Breaker Panel & Brass Ship's Clock/Barometer flush-mounted on the vertical radio face
    const faceCeil = safeCeilingY(model, lay, deskX, panelFaceZ, 0.09);
    const faceMidY = deskY + Math.min(0.12, Math.max(0.07, (faceCeil - deskY) * 0.45));
    // HF/SSB Radio with glowing amber analog dial
    kit.box(0.22, 0.095, 0.03, radioChassis, parent, deskX - 0.14, faceMidY, panelFaceZ - 0.012);
    kit.box(0.1, 0.032, 0.012, dialGlow, parent, deskX - 0.16, faceMidY + 0.006, panelFaceZ - 0.028);
    // VHF Radio
    kit.box(0.15, 0.07, 0.028, radioChassis, parent, deskX + 0.06, faceMidY - 0.01, panelFaceZ - 0.012);
    kit.box(0.065, 0.024, 0.012, dialGlow, parent, deskX + 0.055, faceMidY - 0.005, panelFaceZ - 0.027);
    // 12V DC Breaker Switch Panel
    kit.box(0.12, 0.11, 0.02, mats.black, parent, deskX + 0.21, faceMidY, panelFaceZ - 0.008);
    // Brass Ship's Clock & Aneroid Barometer above the radios (strictly below faceCeil)
    const clockY = Math.min(faceCeil - 0.05, faceMidY + 0.1);
    if (clockY > faceMidY + 0.055) {
      ([-0.08, 0.08] as const).forEach((dx) => {
        const clock = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.042, 0.045, 0.024, 18)), mats.bronze, parent);
        clock.rotation.x = Math.PI / 2;
        clock.position.set(deskX + dx, clockY, panelFaceZ - 0.012);
        const face = kit.mesh(kit.geom(new THREE.CircleGeometry(0.033, 16)), creamPillow, parent, false);
        face.rotation.y = Math.PI;
        face.position.set(deskX + dx, clockY, panelFaceZ - 0.026);
      });
    }
  }

  // ── 7. COMPANIONWAY STAIRS, COAXIAL MARINE DIESEL ENGINE & DRIVETRAIN, FUEL TANK & QUARTER BERTH ──
  {
    // Solid teak companionway stairs descending cleanly FORWARD from exterior cockpit hatch (cabinAftX)
    // through the upper stairwell portal of the 3-door aft bulkhead (above the lower center engine-room door) to the sole!
    const topX = cabinAftX + 0.04;
    const topY = deckHeightAt(model, cabinAftX, 0) + 0.14;
    const botX = bh1X + 0.44;
    const botY = soleY + 0.02;
    const stairHalfW = 0.21;

    ([-1, 1] as const).forEach((sg) => {
      kit.rod(v3(topX, topY, sg * stairHalfW), v3(botX, botY, sg * stairHalfW), 0.022, mats.teak, parent);
      kit.rod(v3(topX, topY + 0.26, sg * (stairHalfW + 0.02)), v3(botX - 0.06, botY + 0.42, sg * (stairHalfW + 0.02)), 0.011, mats.bronze, parent);
    });
    for (let step = 1; step <= 5; step++) {
      const f = step / 6;
      const sx = THREE.MathUtils.lerp(topX, botX, f);
      const sy = THREE.MathUtils.lerp(topY, botY, f);
      kit.box(0.14, 0.03, stairHalfW * 2 - 0.02, mats.teak, parent, sx, sy, 0);
      kit.box(0.014, 0.032, stairHalfW * 2 - 0.02, mats.bronze, parent, sx + 0.068, sy + 0.002, 0);
    }

    // ── AFT MECHANICAL BAY (STRICTLY BEHIND COMPANIONWAY BULKHEAD DOOR, RIGHT NEXT TO DIESEL TANK!) ──
    // Engine sits nearly level on aft bearers; a bronze/rubber flexible CV coupling at `drive.gearOut`
    // changes angle cleanly onto the straight stainless propeller shaft -> stuffing box -> stern tube -> propeller.
    const drive = drivetrainLayout(model);
    const engGroup = new THREE.Group();
    engGroup.position.copy(drive.engineCenter);
    engGroup.rotation.z = drive.engineTilt;

    // Longitudinal engine bearers supporting the marine diesel block inside the aft mechanical compartment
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

    // Flywheel housing & reverse marine gearbox centered at local y = 0
    const gear = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.105, 0.115, 0.18, 16)), engineGreen, engGroup);
    gear.rotation.z = Math.PI / 2;
    gear.position.set(-0.31, 0, 0);
    parent.add(engGroup);

    // 1) Upper CV coupling at horizontal gearbox output (`drive.gearOut`) -> transitions down onto steep middle shaft
    const upperCvBoot = kit.mesh(kit.geom(new THREE.SphereGeometry(0.058, 14, 12)), mats.black, parent);
    upperCvBoot.position.copy(drive.gearOut);
    const upperFlangeFwd = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.055, 0.055, 0.026, 14)), mats.bronze, parent);
    upperFlangeFwd.position.copy(drive.gearOut).add(v3(0.036, 0, 0));
    upperFlangeFwd.rotation.z = Math.PI / 2;
    const upperFlangeAft = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.048, 0.048, 0.026, 14)), mats.bronze, parent);
    upperFlangeAft.position.copy(drive.gearOut).addScaledVector(drive.midDir, -0.044);
    upperFlangeAft.rotation.z = Math.PI / 2 + drive.midAngle;

    // 2) Steeply inclined middle cardan transmission shaft (`gearOut` -> `lowerJoint`)
    kit.rod(drive.gearOut, drive.lowerJoint, 0.024, mats.stainless, parent);

    // 3) Lower CV joint & bronze thrust bearing (`drive.lowerJoint`) -> transitions back to 100% HORIZONTAL tail shaft!
    const lowerCvBoot = kit.mesh(kit.geom(new THREE.SphereGeometry(0.046, 14, 12)), mats.black, parent);
    lowerCvBoot.position.copy(drive.lowerJoint);
    const lowerFlangeFwd = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.042, 0.042, 0.024, 14)), mats.bronze, parent);
    lowerFlangeFwd.position.copy(drive.lowerJoint).addScaledVector(drive.midDir, 0.038);
    lowerFlangeFwd.rotation.z = Math.PI / 2 + drive.midAngle;
    const lowerFlangeAft = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.044, 0.044, 0.028, 14)), mats.bronze, parent);
    lowerFlangeAft.position.copy(drive.lowerJoint).add(v3(-0.038, 0, 0));
    lowerFlangeAft.rotation.z = Math.PI / 2;

    // 4) Horizontal stainless tail shaft running strictly level (`y = propPos.y`) from `lowerJoint` -> `sternExit`
    kit.rod(drive.lowerJoint, drive.sternExit, 0.024, mats.stainless, parent);
    // Horizontal bronze stern-tube stuffing box (packing gland) coaxially mounted on the level tail shaft
    const gland = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.042, 0.042, 0.1, 12)), mats.bronze, parent);
    gland.position.copy(drive.stuffingBox);
    gland.rotation.z = Math.PI / 2;

    // Aft Stainless Diesel Fuel Tank (~220L) right aft of & next to the diesel engine (above the inclined prop shaft)
    const fuelX = drive.gearOut.x - 0.36;
    const fuelBotY = soleY - 0.04;
    const fuelCeil = safeCeilingY(model, lay, fuelX, 0, 0.08);
    const fuelH = Math.min(0.28, Math.max(0.16, fuelCeil - fuelBotY));
    const fuelMaxZ = safeBoxMaxZ(model, fuelX - 0.28, fuelX + 0.28, fuelBotY, fuelBotY + fuelH, 0.09);
    const fuelW = Math.min(0.46, Math.max(0.22, fuelMaxZ * 1.8));
    kit.box(0.56, fuelH, fuelW, mats.stainless, parent, fuelX, fuelBotY + fuelH * 0.5, 0);
    kit.mesh(kit.geom(new THREE.CylinderGeometry(0.036, 0.036, 0.035, 12)), mats.bronze, parent, false).position.set(
      fuelX + 0.14,
      fuelBotY + fuelH + 0.015,
      0.08
    );

    // Dual AGM Deep-Cycle Marine Battery Bank tucked neatly INSIDE the central engine bay alongside the gearbox
    // (strictly clear of the engine block/heat exchanger forward, fuel tank aft, gearbox inboard, and |z|=0.38 walls outboard)
    const batX = drive.gearOut.x + 0.08;
    const batY = soleY - 0.04;
    ([-0.245, 0.245] as const).forEach((bz) => {
      kit.box(0.2, 0.16, 0.12, mats.black, parent, batX, batY, bz);
      kit.box(0.024, 0.02, 0.024, mats.navRed, parent, batX, batY + 0.09, bz);
    });

    // ── TWO LONGITUDINAL ENGINE-ROOM SEPARATION WALLS (|z| = 0.38) + PORT & STARBOARD AFT SINGLE BED CABINS ──
    // Walls run continuously from aft cockpit to the 3-door bulkhead (`bh1X - 0.012`), rising all the way to the
    // full cabin trunk ceiling in the standing entry vestibules (`cabinAftX .. bh1X`) and under the cockpit benches aft!
    const qb0 = cockpitAftX + 0.3;
    const wallEndX = bh1X - 0.012; // seals flush against aft face of the 3-door cabin bulkhead
    const bedFwdX = cabinAftX + 0.04; // leaves a full-standing-height entry vestibule behind each tall aft cabin door!
    const wallZ = 0.38;
    const quarter = new THREE.Group();
    quarter.name = 'starboard-quarter';
    parent.add(quarter);
    if (wallEndX - qb0 > 0.5) {
      // Longitudinal plywood/insulated separation bulkheads on both sides of the central engine & fuel tank bay
      ([-1, 1] as const).forEach((sg) => {
        const wallPts: Array<[number, number, number]> = [];
        const steps = 14;
        for (let k = 0; k <= steps; k++) {
          const wx = qb0 + ((wallEndX - qb0) * k) / steps;
          // Follow exact underside of cockpit sole/bench aft of cabinAftX, and full vaulted cabin ceiling forward of cabinAftX!
          const yCeil =
            wx >= cabinAftX + 0.02
              ? interiorCeilingAt(model, lay, wx, sg * wallZ) - 0.02
              : safeCeilingY(model, lay, wx, sg * wallZ, 0.04);
          // Bottom stays safely inside bilge hull curve at |z| = wallZ + 0.03
          let yFloor = soleY - 0.08;
          while (yFloor < yCeil - 0.1 && safeInnerZ(model, wx, yFloor, 0.06) < wallZ + 0.03) {
            yFloor += 0.025;
          }
          wallPts.push([wx, yFloor, yCeil]);
        }
        const pos: number[] = [];
        const pushTri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
          pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
        };
        const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
          pushTri(a, b, c);
          pushTri(a, c, d);
        };
        const halfT = 0.014;
        const zA = sg * wallZ - halfT;
        const zB = sg * wallZ + halfT;
        for (let k = 0; k < steps; k++) {
          const [x0, yb0, yt0] = wallPts[k];
          const [x1, yb1, yt1] = wallPts[k + 1];
          quad(v3(x0, yb0, zB), v3(x1, yb1, zB), v3(x1, yt1, zB), v3(x0, yt0, zB)); // +Z face
          quad(v3(x0, yb0, zA), v3(x0, yt0, zA), v3(x1, yt1, zA), v3(x1, yb1, zA)); // -Z face
          quad(v3(x0, yt0, zA), v3(x0, yt0, zB), v3(x1, yt1, zB), v3(x1, yt1, zA)); // top edge
        }
        const wallGeom = new THREE.BufferGeometry();
        wallGeom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        wallGeom.computeVertexNormals();
        kit.mesh(kit.geom(wallGeom), mats.plywood, sg === 1 ? quarter : parent);
      });

      // Port & Starboard Aft Single-Bed Compartments (one single hull-conforming bed on EACH side of the engine room,
      // accessed upright through the full-height standing entry vestibule behind each side door!)
      (['port', 'stbd'] as const).forEach((side) => {
        const sg = side === 'stbd' ? 1 : -1;
        const compartment = sg === 1 ? quarter : parent;
        const bedInnerZ = wallZ + 0.016;
        const bedBaseY = soleY + 0.16;
        const qbBase = buildHullLoftedSolid(
          kit,
          side,
          qb0,
          bedFwdX,
          bedBaseY,
          () => bedBaseY + 0.04,
          () => bedInnerZ,
          0.055,
          10,
          2
        );
        if (qbBase) kit.mesh(qbBase, mats.plywood, compartment);
        const qbCush = buildHullLoftedSolid(
          kit,
          side,
          qb0 + 0.02,
          bedFwdX - 0.02,
          bedBaseY + 0.04,
          (x, z) => Math.min(bedBaseY + 0.13, safeCeilingY(model, lay, x, z, 0.08)),
          () => bedInnerZ,
          0.058,
          10,
          2
        );
        if (qbCush) kit.mesh(qbCush, navyCushion, compartment);

        // Crisp pillow at the forward head of each single aft bed (accessible upright through its tall aft cabin door!)
        const pilX = bedFwdX - 0.22;
        const pilOutZ = safeInnerZ(model, pilX, bedBaseY + 0.18, 0.09);
        const pilW = Math.min(0.32, Math.max(0.16, pilOutZ - bedInnerZ - 0.06));
        if (pilW > 0.15) {
          const pil = kit.mesh(kit.geom(new THREE.BoxGeometry(0.24, 0.07, pilW)), creamPillow, compartment);
          pil.position.set(pilX, bedBaseY + 0.165, sg * (bedInnerZ + 0.04 + pilW * 0.5));
        }
      });
    }
  }
}
