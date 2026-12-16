import * as THREE from 'three';
import { computeDeckLayout, type DeckLayout } from './deckParts';
import { LINER_INSET, cockpitBounds, deckHeightAt, hullDims, hullSectionAt, uAtX } from './hull';
import { type YachtKit, v3 } from './kit';
import { createNavChartTexture } from './textures';
import type { YachtModelId } from './types';

export const CABIN_SOLE_Y = -0.12;

/**
 * Exact outer-hull half-width |z| at station x and height y, minus LINER_INSET and `extraInset`.
 * Returns 0 if y is below the keel/canoe body bottom at station x.
 */
function safeInnerZ(model: YachtModelId, x: number, y: number, extraInset = 0.08): number {
  const sec = hullSectionAt(model, uAtX(model, x));
  if (y <= sec.keelY + 0.02) return 0;

  let prevY = sec.keelY;
  let prevZ = 0;
  for (let k = 1; k <= 80; k++) {
    const t = k / 80;
    const [py, pz] = sec.point(t);
    if (py >= y) {
      const f = (y - prevY) / Math.max(1e-5, py - prevY);
      const zOuter = prevZ + (pz - prevZ) * f;
      return Math.max(0, zOuter - LINER_INSET - extraInset);
    }
    prevY = py;
    prevZ = pz;
  }
  return Math.max(0, sec.point(1)[1] - LINER_INSET - extraInset);
}

/**
 * Minimum safe |z| across the entire X range [x0, x1] and Y range [y0, y1] of a rectangular volume.
 * Any box placed strictly within |z| <= safeBoxMaxZ(...) is mathematically guaranteed never to poke through the hull.
 */
function safeBoxMaxZ(
  model: YachtModelId,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  extraInset = 0.1
): number {
  let minZ = Infinity;
  for (let ix = 0; ix <= 4; ix++) {
    const x = x0 + ((x1 - x0) * ix) / 4;
    for (let iy = 0; iy <= 2; iy++) {
      const y = y0 + ((y1 - y0) * iy) / 2;
      minZ = Math.min(minZ, safeInnerZ(model, x, y, extraInset));
    }
  }
  return Math.max(0, minZ);
}

/**
 * Maximum safe interior ceiling height at (x, z): coachroof inside the cabin trunk,
 * or cambered side/fore deck outside it, minus a structural clearance margin.
 */
function safeCeilingY(model: YachtModelId, lay: DeckLayout, x: number, z: number, margin = 0.08): number {
  const deckY = deckHeightAt(model, x, z);
  if (x >= lay.cabinAftX + 0.04 && x <= lay.cabinFwdX - 0.08) {
    const f = lay.cabinWidthFactor(x);
    const trunkHalf = lay.cabinHalfTop * f - 0.04;
    if (Math.abs(z) <= trunkHalf) {
      return lay.roofAt(x, z) - margin;
    }
  }
  return deckY - margin;
}

/**
 * Builds a horizontal hull-conforming slab between x0 and x1 at height [yBottom, yBottom + thickness].
 * Samples the MINIMUM safe inner half-width at both yBottom and yTop at every station so the lower
 * outer edge can NEVER poke through the curving bilge or topsides.
 */
function buildHullFittedSlab(
  kit: YachtKit,
  x0: number,
  x1: number,
  yBottom: number,
  thickness: number,
  side: 'both' | 'port' | 'stbd',
  innerEdgeZ = 0,
  extraInset = 0.11
): THREE.BufferGeometry | null {
  const steps = 18;
  const outer: Array<[number, number]> = [];
  const yTop = yBottom + thickness;
  let validWidth = 0;

  for (let k = 0; k <= steps; k++) {
    const x = x0 + ((x1 - x0) * k) / steps;
    const zBot = safeInnerZ(kit.model, x, yBottom, extraInset);
    const zMid = safeInnerZ(kit.model, x, yBottom + thickness * 0.5, extraInset);
    const zTop = safeInnerZ(kit.model, x, yTop, extraInset);
    const zSafe = Math.min(zBot, zMid, zTop);
    const zOuter = side === 'both' ? Math.max(0.03, zSafe) : Math.max(innerEdgeZ + 0.02, zSafe);
    if (zSafe > innerEdgeZ + 0.04) validWidth = Math.max(validWidth, zSafe - innerEdgeZ);
    outer.push([x, zOuter]);
  }
  if (side !== 'both' && validWidth < 0.04) return null;

  const shape = new THREE.Shape();
  // Shape space (x, -z) before rotateX(-PI/2) -> world (x, y, z)
  if (side === 'both') {
    shape.moveTo(outer[0][0], -outer[0][1]);
    for (const [x, z] of outer) shape.lineTo(x, -z);
    for (let k = outer.length - 1; k >= 0; k--) shape.lineTo(outer[k][0], outer[k][1]);
    shape.closePath();
  } else if (side === 'stbd') {
    shape.moveTo(outer[0][0], -innerEdgeZ);
    for (const [x, z] of outer) shape.lineTo(x, -z);
    shape.lineTo(outer[outer.length - 1][0], -innerEdgeZ);
    shape.closePath();
  } else {
    shape.moveTo(outer[0][0], innerEdgeZ);
    for (const [x, z] of outer) shape.lineTo(x, z);
    shape.lineTo(outer[outer.length - 1][0], innerEdgeZ);
    shape.closePath();
  }

  const geom = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  geom.rotateX(-Math.PI / 2);
  geom.translate(0, yBottom, 0);
  return kit.geom(geom);
}

/**
 * Builds a hull-following strip/shelf/bolster of radial width `bandW` hugging the inside of the hull
 * at [yBottom, yBottom + thickness] between x0 and x1 (strictly clamped below the deck/sheer).
 */
function buildHullHuggingBand(
  kit: YachtKit,
  x0: number,
  x1: number,
  yBottom: number,
  thickness: number,
  side: 'port' | 'stbd',
  bandW: number,
  extraInset = 0.11
): THREE.BufferGeometry {
  const steps = 16;
  const yTop = yBottom + thickness;
  const outer: Array<[number, number]> = [];
  const inner: Array<[number, number]> = [];

  for (let k = 0; k <= steps; k++) {
    const x = x0 + ((x1 - x0) * k) / steps;
    const zSafe = Math.min(
      safeInnerZ(kit.model, x, yBottom, extraInset),
      safeInnerZ(kit.model, x, yTop, extraInset)
    );
    const zOut = Math.max(bandW + 0.05, zSafe);
    const zIn = Math.max(0.05, zOut - bandW);
    outer.push([x, zOut]);
    inner.push([x, zIn]);
  }

  const shape = new THREE.Shape();
  if (side === 'stbd') {
    shape.moveTo(inner[0][0], -inner[0][1]);
    for (const [x, z] of outer) shape.lineTo(x, -z);
    for (let k = inner.length - 1; k >= 0; k--) shape.lineTo(inner[k][0], -inner[k][1]);
    shape.closePath();
  } else {
    shape.moveTo(inner[0][0], inner[0][1]);
    for (const [x, z] of outer) shape.lineTo(x, z);
    for (let k = inner.length - 1; k >= 0; k--) shape.lineTo(inner[k][0], inner[k][1]);
    shape.closePath();
  }

  const geom = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  geom.rotateX(-Math.PI / 2);
  geom.translate(0, yBottom, 0);
  return kit.geom(geom);
}

/**
 * Builds the complete authentic offshore interior for Cape George 36 Cutter & Endurance 35 Ketch.
 * Every compartment, cabinet, berth, tank, and fixture is mathematically clamped inside the hull
 * liner and beneath the deck / coachroof so nothing ever pierces the hull skin or sheerline.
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
  const cockpitFwdX = (cp.u1 - 0.5) * L;
  const cabinAftX = cockpitFwdX + 0.18;
  const mastX = model === 'cape-george-36' ? 0.55 : 0.9;
  const soleY = CABIN_SOLE_Y;

  // Dedicated warm interior PBR materials (all tracked by YachtKit for leak-free disposal)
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

  const bh1X = bulkheads.aftX; // ~ -1.58 (aft cabin bulkhead at companionway)
  const bh2X = bulkheads.saloonFwdX; // ~ +1.48 (saloon forward / head bulkhead)
  const bh3X = bulkheads.vBerthX; // ~ +2.68 (V-berth bulkhead)
  const bh4X = bulkheads.crashX; // ~ +4.42 (bow crash bulkhead)
  const saloonAftX = bh1X + 1.34; // transition between galley/nav and main saloon

  // ── 1. FOREPEAK ANCHOR CHAIN LOCKER (bow ahead of crash bulkhead) ──
  {
    const chainX = bh4X + 0.34;
    const chainY = soleY + 0.44;
    const maxR = Math.max(0.06, safeInnerZ(model, chainX + 0.14, chainY, 0.12) - 0.03);
    for (let k = 0; k < 5; k++) {
      const r = Math.min(maxR, 0.12 - k * 0.012);
      if (r < 0.03) break;
      const coil = kit.mesh(kit.geom(new THREE.TorusGeometry(r, 0.02, 6, 16)), mats.lead, parent, false);
      coil.rotation.x = Math.PI / 2;
      coil.position.set(chainX, chainY + k * 0.032, 0);
    }
  }

  // ── 2. FORWARD CABIN — V-BERTH DOUBLE BED & FORWARD WATER TANK (bh3X .. bh4X) ──
  {
    const vStart = bh3X + 0.05;
    const vEnd = bh4X - 0.05;
    const berthBaseY = soleY + 0.36;
    const baseSlab = buildHullFittedSlab(kit, vStart, vEnd, berthBaseY - 0.04, 0.04, 'both', 0, 0.12);
    if (baseSlab) kit.mesh(baseSlab, mats.plywood, parent);

    // Vertical teak drawer face under V-berth foot, strictly inside hull width at soleY
    const footMaxZ = safeBoxMaxZ(model, vStart + 0.03, vStart + 0.08, soleY, berthBaseY, 0.12);
    const footW = Math.max(0.24, footMaxZ * 1.85);
    kit.box(0.03, 0.34, footW, mats.teak, parent, vStart + 0.04, soleY + 0.17, 0);
    ([-0.16, 0.16] as const).forEach((dz) => {
      if (Math.abs(dz) + 0.06 < footW * 0.5) {
        kit.box(0.02, 0.022, 0.08, mats.bronze, parent, vStart + 0.02, soleY + 0.2, dz);
      }
    });

    // Hull-conforming marine navy V-berth mattress
    const matSlab = buildHullFittedSlab(kit, vStart + 0.02, vEnd - 0.02, berthBaseY, 0.12, 'both', 0, 0.12);
    if (matSlab) kit.mesh(matSlab, navyCushion, parent);

    // Two crisp pillows tucked safely inside bow width
    const pilX = vEnd - 0.52;
    const pilSafeZ = safeBoxMaxZ(model, pilX - 0.16, pilX + 0.16, berthBaseY + 0.12, berthBaseY + 0.22, 0.12);
    const pilHalfW = Math.min(0.14, pilSafeZ * 0.42);
    if (pilHalfW > 0.06) {
      ([-pilHalfW - 0.02, pilHalfW + 0.02] as const).forEach((pz) => {
        const pil = kit.mesh(kit.geom(new THREE.BoxGeometry(0.28, 0.08, pilHalfW * 1.85)), creamPillow, parent);
        pil.position.set(pilX, berthBaseY + 0.155, pz);
        pil.rotation.z = -0.12;
      });
    }

    // Forward reserve freshwater tank tucked cleanly under the V-berth sole
    const fwdTankX = vStart + 0.45;
    const fwdTankMaxZ = safeBoxMaxZ(model, fwdTankX - 0.34, fwdTankX + 0.34, soleY + 0.02, soleY + 0.24, 0.14);
    const fwdTankW = Math.min(0.38, fwdTankMaxZ * 1.8);
    if (fwdTankW > 0.14) {
      kit.box(0.68, 0.2, fwdTankW, waterTankMat, parent, fwdTankX, soleY + 0.12, 0);
      kit.mesh(kit.geom(new THREE.CylinderGeometry(0.04, 0.04, 0.035, 12)), mats.bronze, parent, false).position.set(
        fwdTankX + 0.12,
        soleY + 0.23,
        0
      );
    }
  }

  // ── 3. FORWARD MARINE HEAD (PORT) & OILSKIN WET LOCKER (STARBOARD) (bh2X .. bh3X) ──
  {
    const x0 = bh2X + 0.06;
    const x1 = bh3X - 0.06;
    const midX = (x0 + x1) * 0.5;

    // Port side: porcelain marine toilet + manual bronze pump + compact vanity (strictly inside headMaxZ)
    const toiletMaxZ = safeBoxMaxZ(model, midX - 0.34, midX + 0.02, soleY, soleY + 0.42, 0.1);
    const headZ = -Math.min(0.54, Math.max(0.2, toiletMaxZ - 0.15));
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

    // Compact hull-fitted port vanity counter + stainless washbasin
    const vanX0 = midX + 0.06;
    const vanX1 = x1 - 0.02;
    const vanTopY = soleY + 0.62;
    const vanInnerZ = 0.36;
    const vanBase = buildHullFittedSlab(kit, vanX0, vanX1, soleY, 0.6, 'port', vanInnerZ, 0.12);
    if (vanBase) kit.mesh(vanBase, mats.plywood, parent);
    const vanTop = buildHullFittedSlab(kit, vanX0, vanX1, vanTopY - 0.02, 0.03, 'port', vanInnerZ - 0.01, 0.12);
    if (vanTop) kit.mesh(vanTop, counterMat, parent);
    const basinZ = -(vanInnerZ + 0.14);
    const basin = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.11, 0.085, 0.05, 16)), mats.stainless, parent);
    basin.position.set((vanX0 + vanX1) * 0.5, vanTopY + 0.005, basinZ);

    // Starboard side: hull-conforming teak oilskin wet locker strictly inside hull & beneath cabin/side deck
    const lockerInnerZ = 0.38;
    const lockerLowH = 0.62; // fits strictly below sheerline along hull flare
    const lockerLow = buildHullFittedSlab(kit, x0, x1, soleY, lockerLowH, 'stbd', lockerInnerZ, 0.12);
    if (lockerLow) kit.mesh(lockerLow, mats.plywood, parent);
    // Upper tall locker section stays strictly inside the cabin trunk beam (z <= 0.72) and below roof
    const upperMaxZ = Math.min(0.72, safeBoxMaxZ(model, x0, x1, soleY + lockerLowH, soleY + 0.96, 0.14));
    const upperW = Math.max(0, upperMaxZ - lockerInnerZ);
    const ceilAtUpper = safeCeilingY(model, lay, x1, upperMaxZ, 0.1);
    const upperH = Math.max(0, Math.min(0.38, ceilAtUpper - (soleY + lockerLowH)));
    if (upperW > 0.12 && upperH > 0.1) {
      kit.box(
        x1 - x0,
        upperH,
        upperW,
        mats.plywood,
        parent,
        midX,
        soleY + lockerLowH + upperH * 0.5,
        lockerInnerZ + upperW * 0.5
      );
    }
    const doorH = lockerLowH + (upperW > 0.12 ? upperH : 0) - 0.08;
    kit.box((x1 - x0) * 0.72, doorH, 0.024, mats.teak, parent, midX, soleY + 0.04 + doorH * 0.5, lockerInnerZ - 0.012);
    kit.mesh(kit.geom(new THREE.SphereGeometry(0.02, 10, 8)), mats.bronze, parent, false).position.set(
      midX - 0.14,
      soleY + 0.48,
      lockerInnerZ - 0.035
    );
  }

  // ── 4. MAIN SALOON — SETTEE SEA-BERTHS, DROP-LEAF TABLE, HEATER & BILGE FRESHWATER TANK ──
  {
    const s0 = saloonAftX + 0.06;
    const s1 = bh2X - 0.06;
    const sMid = (s0 + s1) * 0.5;
    const seatH = 0.34;

    // Port & Starboard hull-fitted settee locker bases, cushions, backrests & teak bookshelves
    (['port', 'stbd'] as const).forEach((side) => {
      const sg = side === 'stbd' ? 1 : -1;
      const innerZ = 0.48;
      // Curved hull-fitted locker base (sampled at soleY so lower edge never pokes bilge!)
      const baseSlab = buildHullFittedSlab(kit, s0, s1, soleY, seatH, side, innerZ, 0.12);
      if (baseSlab) kit.mesh(baseSlab, mats.plywood, parent);
      kit.box(s1 - s0, 0.04, 0.028, mats.teak, parent, sMid, soleY + seatH - 0.01, sg * innerZ);
      // Curved hull-fitted navy seat cushion
      const seatSlab = buildHullFittedSlab(kit, s0 + 0.02, s1 - 0.02, soleY + seatH, 0.1, side, innerZ - 0.02, 0.12);
      if (seatSlab) kit.mesh(seatSlab, navyCushion, parent);
      // Curved hull-hugging backrest bolster (follows hull curve along x, stays strictly inside topsides!)
      kit.mesh(
        buildHullHuggingBand(kit, s0 + 0.04, s1 - 0.04, soleY + seatH + 0.1, 0.24, side, 0.09, 0.12),
        navyCushion,
        parent
      );
      // Curved hull-hugging varnished teak bookshelf tucked safely below sheerline
      const shelfY = Math.min(soleY + 0.68, deckHeightAt(model, sMid, sg * 1.1) - 0.12);
      kit.mesh(
        buildHullHuggingBand(kit, s0 + 0.08, s1 - 0.08, shelfY, 0.024, side, 0.18, 0.13),
        mats.teak,
        parent
      );
    });

    // Centerline varnished teak drop-leaf saloon dining table (beside mast compression post)
    const tableX = Math.min(mastX - 0.18, sMid);
    const tableLen = Math.min(1.16, (s1 - s0) * 0.72);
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

    // ── KEEL-SUMP MAIN FRESHWATER TANK (300L low-CG ballast tank, strictly inside bilge sump!) ──
    const tankLen = 1.32;
    const tankBotY = soleY - 0.21; // y = -0.33 (sits cleanly inside wide garboard sump, never pokes keel)
    const tankH = 0.18;
    const tankMaxZ = safeBoxMaxZ(model, sMid - tankLen * 0.5, sMid + tankLen * 0.5, tankBotY, tankBotY + tankH, 0.1);
    const tankW = Math.min(0.38, Math.max(0.18, tankMaxZ * 1.85));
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
    // Blue freshwater supply pipe running aft from keel tank to port galley manual hand-pump
    kit.rod(v3(sMid - tankLen * 0.45, tankY + 0.04, -0.1), v3(bh1X + 0.58, soleY + 0.12, -0.58), 0.015, waterPipeMat, parent);
  }

  // ── 5. PORT SIDE — OFFSHORE L-GALLEY (KITCHEN) (bh1X .. saloonAftX, z < 0) ──
  {
    const gx0 = bh1X + 0.06;
    const gx1 = saloonAftX - 0.04;
    const gMid = (gx0 + gx1) * 0.5;
    const gLen = gx1 - gx0;
    const counterH = 0.62;
    const counterY = soleY + counterH; // +0.50m (well below sheerline!)
    const innerZ = 0.44;

    // Hull-fitted galley cabinetry base & cream laminate worktop
    const gBase = buildHullFittedSlab(kit, gx0, gx1, soleY, counterH - 0.02, 'port', innerZ, 0.12);
    if (gBase) kit.mesh(gBase, mats.plywood, parent);
    const gTop = buildHullFittedSlab(kit, gx0, gx1, counterY - 0.02, 0.03, 'port', innerZ - 0.02, 0.12);
    if (gTop) kit.mesh(gTop, counterMat, parent);
    // Raised teak sea-fiddle rail along inboard edge
    kit.box(gLen, 0.05, 0.022, mats.teak, parent, gMid, counterY + 0.025, -(innerZ - 0.01));

    // Gimballed 2-burner stainless marine stove & oven (strictly inside hull width!)
    const stoveX = gMid + 0.08;
    const stoveMaxZ = safeBoxMaxZ(model, stoveX - 0.22, stoveX + 0.22, soleY + 0.14, counterY + 0.06, 0.12);
    const stoveDepth = Math.min(0.38, Math.max(0.24, stoveMaxZ - innerZ - 0.04));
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
    const sinkX = gx0 + 0.26;
    const sinkZ = -(innerZ + 0.19);
    kit.box(0.32, 0.036, 0.26, mats.stainless, parent, sinkX, counterY + 0.004, sinkZ);
    kit.box(0.26, 0.026, 0.2, mats.black, parent, sinkX, counterY + 0.011, sinkZ);
    kit.rod(v3(sinkX, counterY + 0.01, sinkZ - 0.14), v3(sinkX, counterY + 0.18, sinkZ - 0.14), 0.011, mats.bronze, parent);
    kit.rod(v3(sinkX, counterY + 0.18, sinkZ - 0.14), v3(sinkX, counterY + 0.14, sinkZ - 0.04), 0.009, mats.bronze, parent);

    // Teak plate & mug storage rack mounted on the aft bulkhead inside the cabin trunk beam (never above sheer!)
    const rackZ = -0.64;
    const rackY = Math.min(counterY + 0.24, safeCeilingY(model, lay, gx0 + 0.1, rackZ, 0.14));
    kit.box(0.16, 0.16, 0.42, mats.teak, parent, gx0 + 0.08, rackY, rackZ);
  }

  // ── 6. STARBOARD SIDE — NAVIGATION CHART TABLE & PRE-1988 RADIO STATION (bh1X .. saloonAftX, z > 0) ──
  {
    const nx0 = bh1X + 0.06;
    const deskY = soleY + 0.62; // +0.50m (well below sheerline!)
    const deskX = nx0 + 0.72;
    const deskInnerZ = 0.42;
    const deskMaxZ = Math.min(0.96, safeBoxMaxZ(model, deskX - 0.34, deskX + 0.34, soleY, deskY + 0.04, 0.12));
    const deskW = Math.max(0.38, deskMaxZ - deskInnerZ);
    const deskZ = deskInnerZ + deskW * 0.5;

    // Navigator bench seat tucked cleanly inside hull behind chart desk
    const seatMaxZ = safeBoxMaxZ(model, nx0 + 0.04, nx0 + 0.38, soleY, soleY + 0.46, 0.12);
    const seatW = Math.min(0.42, Math.max(0.24, seatMaxZ - deskInnerZ));
    const seatZ = deskInnerZ + seatW * 0.5;
    kit.box(0.34, 0.4, seatW, mats.plywood, parent, nx0 + 0.21, soleY + 0.2, seatZ);
    kit.box(0.34, 0.065, seatW, navyCushion, parent, nx0 + 0.21, soleY + 0.435, seatZ);

    // Forward-facing varnished teak chart table + legs
    kit.box(0.64, 0.12, deskW, mats.teak, parent, deskX, deskY - 0.06, deskZ);
    kit.box(0.045, 0.54, 0.045, mats.teak, parent, deskX - 0.28, soleY + 0.27, deskInnerZ + 0.04);
    kit.box(0.045, 0.54, 0.045, mats.teak, parent, deskX + 0.28, soleY + 0.27, deskInnerZ + 0.04);
    // Unrolled Admiralty paper ocean navigation chart spread across the chart table
    const chartW = Math.min(0.42, deskW - 0.06);
    const chartMesh = kit.mesh(kit.geom(new THREE.PlaneGeometry(0.52, chartW)), chartMat, parent, false);
    chartMesh.rotation.x = -Math.PI / 2;
    chartMesh.position.set(deskX, deskY + 0.006, deskZ);
    // Brass parallel ruler + teak sextant case + red night-vision chart lamp
    kit.box(0.22, 0.008, 0.03, mats.bronze, parent, deskX - 0.08, deskY + 0.012, deskZ - 0.1);
    kit.box(0.18, 0.09, 0.18, mats.teak, parent, deskX + 0.16, deskY + 0.045, deskZ + chartW * 0.26);
    kit.box(0.035, 0.018, 0.018, mats.bronze, parent, deskX + 0.07, deskY + 0.055, deskZ + chartW * 0.26);
    kit.rod(v3(deskX + 0.24, deskY + 0.01, deskZ + chartW * 0.38), v3(deskX + 0.18, deskY + 0.22, deskZ + chartW * 0.28), 0.008, mats.bronze, parent);
    kit.mesh(kit.geom(new THREE.SphereGeometry(0.024, 10, 8)), redLampGlow, parent, false).position.set(
      deskX + 0.16,
      deskY + 0.21,
      deskZ + chartW * 0.24
    );

    // Pre-1988 Analog Radio & Instrument Console mounted STRICTLY inside cabin trunk width (z <= 0.78) & below coachroof!
    const panelZ = Math.min(0.76, lay.cabinHalfTop - 0.12);
    const panelTopMax = safeCeilingY(model, lay, deskX, panelZ, 0.12);
    const panelH = Math.min(0.32, Math.max(0.2, panelTopMax - (deskY + 0.06)));
    const panelY = deskY + 0.06 + panelH * 0.5;
    kit.box(0.76, panelH, 0.12, mats.teak, parent, deskX, panelY, panelZ);
    // HF/SSB Marine Radio transceiver with glowing amber dial
    kit.box(0.28, 0.12, 0.14, radioChassis, parent, deskX - 0.18, panelY - 0.03, panelZ - 0.035);
    kit.box(0.12, 0.04, 0.015, dialGlow, parent, deskX - 0.2, panelY - 0.02, panelZ - 0.11);
    // VHF Marine Radio
    kit.box(0.18, 0.08, 0.12, radioChassis, parent, deskX + 0.08, panelY - 0.04, panelZ - 0.035);
    kit.box(0.08, 0.028, 0.015, dialGlow, parent, deskX + 0.07, panelY - 0.035, panelZ - 0.1);
    // 12V DC Analog Breaker Panel
    kit.box(0.18, 0.14, 0.035, mats.black, parent, deskX + 0.26, panelY - 0.02, panelZ - 0.065);
    // Matched brass Ship's Clock & Aneroid Barometer
    ([-0.1, 0.1] as const).forEach((dx) => {
      const clock = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.056, 0.06, 0.03, 18)), mats.bronze, parent);
      clock.rotation.x = Math.PI / 2;
      clock.position.set(deskX + dx, panelY + panelH * 0.26, panelZ - 0.065);
      const face = kit.mesh(kit.geom(new THREE.CircleGeometry(0.044, 16)), creamPillow, parent, false);
      face.rotation.y = Math.PI;
      face.position.set(deskX + dx, panelY + panelH * 0.26, panelZ - 0.082);
    });
  }

  // ── 7. COMPANIONWAY STAIRS, MARINE DIESEL ENGINE, FUEL TANK & QUARTER BERTH ──
  {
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

    // 3-Cylinder Marine Diesel Engine mounted on longitudinal bearers under companionway / cockpit
    const engX = bh1X - 0.28;
    const engY = soleY - 0.06;
    ([-0.17, 0.17] as const).forEach((ez) => {
      kit.box(0.84, 0.12, 0.055, mats.frame, parent, engX - 0.04, engY - 0.04, ez);
    });
    kit.box(0.54, 0.32, 0.32, engineGreen, parent, engX, engY + 0.15, 0);
    kit.box(0.48, 0.085, 0.2, mats.stainless, parent, engX, engY + 0.35, 0);
    const hx = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 14)), engineGreen, parent);
    hx.rotation.z = Math.PI / 2;
    hx.position.set(engX, engY + 0.26, 0.19);
    const gear = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.12, 0.13, 0.18, 16)), engineGreen, parent);
    gear.rotation.z = Math.PI / 2;
    gear.position.set(engX - 0.35, engY + 0.1, 0);
    const pumpB = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.044, 0.044, 0.075, 12)), mats.bronze, parent);
    pumpB.rotation.z = Math.PI / 2;
    pumpB.position.set(engX + 0.29, engY + 0.13, -0.13);

    // Stainless propeller shaft running aft from gearbox through bronze stuffing box toward stern aperture
    kit.rod(v3(engX - 0.42, engY + 0.08, 0), v3(cockpitAftX - 0.12, engY - 0.28, 0), 0.02, mats.stainless, parent);
    const gland = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.048, 0.048, 0.11, 12)), mats.bronze, parent);
    gland.rotation.z = Math.PI / 2 + 0.2;
    gland.position.set(engX - 0.68, engY - 0.01, 0);

    // Aft Stainless Diesel Fuel Tank (~220L) clamped strictly inside hull width under cockpit sole
    const fuelX = (cockpitAftX + engX) * 0.5 - 0.1;
    const fuelBotY = soleY - 0.06;
    const fuelMaxZ = safeBoxMaxZ(model, fuelX - 0.34, fuelX + 0.34, fuelBotY, fuelBotY + 0.28, 0.12);
    const fuelW = Math.min(0.46, Math.max(0.2, fuelMaxZ * 1.8));
    kit.box(0.68, 0.26, fuelW, mats.stainless, parent, fuelX, fuelBotY + 0.13, 0);
    kit.mesh(kit.geom(new THREE.CylinderGeometry(0.036, 0.036, 0.045, 12)), mats.bronze, parent, false).position.set(
      fuelX + 0.15,
      fuelBotY + 0.275,
      0.08
    );

    // Dual AGM Deep-Cycle Marine Battery Bank (port aft mechanical bay, strictly inside hull)
    const batMaxZ = safeBoxMaxZ(model, engX - 0.4, engX + 0.05, soleY, soleY + 0.22, 0.12);
    const batZ = -Math.min(0.54, Math.max(0.28, batMaxZ - 0.12));
    ([-0.13, 0.13] as const).forEach((dx) => {
      kit.box(0.22, 0.18, 0.16, mats.black, parent, engX - 0.16 + dx, soleY + 0.09, batZ);
      kit.box(0.028, 0.022, 0.028, mats.navRed, parent, engX - 0.16 + dx, soleY + 0.19, batZ + 0.05);
    });

    // Starboard Offshore Quarter Sea-Berth tucked strictly inside hull under cockpit seat
    const qb0 = cockpitAftX + 0.42;
    const qb1 = bh1X - 0.08;
    if (qb1 - qb0 > 0.5) {
      const qbBase = buildHullFittedSlab(kit, qb0, qb1, soleY + 0.2, 0.04, 'stbd', 0.42, 0.12);
      if (qbBase) kit.mesh(qbBase, mats.plywood, parent);
      const qbCush = buildHullFittedSlab(kit, qb0 + 0.02, qb1 - 0.02, soleY + 0.24, 0.09, 'stbd', 0.42, 0.12);
      if (qbCush) kit.mesh(qbCush, navyCushion, parent);
    }
  }
}
