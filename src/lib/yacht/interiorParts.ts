import * as THREE from 'three';
import { LINER_INSET, cockpitBounds, deckHeightAt, hullDims, hullSectionAt, uAtX } from './hull';
import { type YachtKit, v3 } from './kit';
import { createNavChartTexture } from './textures';
import type { YachtModelId } from './types';

export const CABIN_SOLE_Y = -0.12;

/** Returns the safe inner half-width |z| inside the hull liner at station x and height y. */
function innerHalfWidthAt(model: YachtModelId, x: number, y: number, extraInset = 0.06): number {
  const sec = hullSectionAt(model, uAtX(model, x));
  const inset = LINER_INSET + extraInset;
  let bestZ = 0.08;
  for (let k = 0; k <= 64; k++) {
    const t = 0.25 + (0.74 * k) / 64;
    const [py, pz] = sec.insetPoint(t, inset);
    if (py >= y) {
      bestZ = pz;
      break;
    }
    bestZ = pz;
  }
  return Math.max(0.06, bestZ);
}

/** Builds a horizontal hull-conforming slab/cushion between x0 and x1 at height y (thickness h). */
function buildHullFittedSlab(
  kit: YachtKit,
  x0: number,
  x1: number,
  yBottom: number,
  thickness: number,
  side: 'both' | 'port' | 'stbd',
  innerEdgeZ = 0,
  extraInset = 0.07
): THREE.BufferGeometry {
  const steps = 14;
  const shape = new THREE.Shape();
  const outer: Array<[number, number]> = [];
  for (let k = 0; k <= steps; k++) {
    const x = x0 + ((x1 - x0) * k) / steps;
    const zMax = innerHalfWidthAt(kit.model, x, yBottom + thickness * 0.5, extraInset);
    outer.push([x, Math.max(innerEdgeZ + 0.04, zMax)]);
  }

  // Shape coordinates (x, -z) before rotateX(-PI/2) -> world (x, y, z)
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
    for (let k = 0; k < outer.length; k++) shape.lineTo(outer[k][0], outer[k][1]);
    shape.lineTo(outer[outer.length - 1][0], innerEdgeZ);
    shape.closePath();
  }

  const geom = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  geom.rotateX(-Math.PI / 2);
  geom.translate(0, yBottom, 0);
  return kit.geom(geom);
}

/**
 * Builds the complete authentic offshore interior for Cape George 36 Cutter & Endurance 35 Ketch:
 * Forepeak chain locker, V-berth double bed, marine head & wet locker, saloon drop-leaf table
 * & sea-berth settees, keel-sump freshwater tanks, bulkhead cabin heater, port L-galley with
 * gimballed stove & hand-pump sink, starboard pre-1988 chart table & SSB/VHF radio station,
 * teak companionway stairs, marine diesel engine, stainless fuel tank & quarter sea-berth.
 */
export function buildFurnishedInterior(
  kit: YachtKit,
  parent: THREE.Object3D,
  bulkheads: { aftX: number; saloonFwdX: number; vBerthX: number; crashX: number }
): void {
  const { model, mats } = kit;
  const L = hullDims(model).length;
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
      opacity: 0.78,
      transmission: 0.2,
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
  const saloonAftX = bh1X + 1.36; // transition between galley/nav and main saloon (~ -0.22)

  // ── 1. FOREPEAK ANCHOR CHAIN LOCKER (bow ahead of crash bulkhead) ──
  {
    const chainX = bh4X + 0.38;
    const chainY = soleY + 0.35;
    for (let k = 0; k < 5; k++) {
      const coil = kit.mesh(
        kit.geom(new THREE.TorusGeometry(0.14 - k * 0.015, 0.024, 6, 16)),
        mats.lead,
        parent,
        false
      );
      coil.rotation.x = Math.PI / 2;
      coil.position.set(chainX + (k % 2) * 0.03, chainY + k * 0.036, 0);
    }
  }

  // ── 2. FORWARD CABIN — V-BERTH DOUBLE BED & FORWARD WATER TANK (bh3X .. bh4X) ──
  {
    const vStart = bh3X + 0.04;
    const vEnd = bh4X - 0.04;
    const berthBaseY = soleY + 0.34;
    // Teak berth base deck + drawers front panel
    kit.mesh(buildHullFittedSlab(kit, vStart, vEnd, berthBaseY - 0.04, 0.04, 'both', 0, 0.08), mats.plywood, parent);
    // Vertical teak drawer face under the V-berth foot
    const footW = innerHalfWidthAt(model, vStart + 0.08, soleY + 0.16, 0.1) * 1.65;
    kit.box(0.03, 0.34, footW, mats.teak, parent, vStart + 0.04, soleY + 0.17, 0);
    // Brass drawer pulls
    ([-0.22, 0.22] as const).forEach((dz) => {
      kit.box(0.02, 0.022, 0.09, mats.bronze, parent, vStart + 0.02, soleY + 0.2, dz);
    });
    // Thick marine navy V-berth mattress conforming to bow flare
    kit.mesh(buildHullFittedSlab(kit, vStart + 0.02, vEnd - 0.02, berthBaseY, 0.13, 'both', 0, 0.09), navyCushion, parent);
    // Two crisp pillows tucked near the bow end
    ([-0.22, 0.22] as const).forEach((pz) => {
      const pil = kit.mesh(kit.geom(new THREE.BoxGeometry(0.32, 0.085, 0.34)), creamPillow, parent);
      pil.position.set(vEnd - 0.34, berthBaseY + 0.165, pz);
      pil.rotation.z = -0.14;
    });
    // Forward secondary freshwater tank tucked low under V-berth sole
    const fwdTankX = (vStart + vEnd) * 0.5 - 0.12;
    kit.box(0.82, 0.22, 0.44, waterTankMat, parent, fwdTankX, soleY + 0.12, 0);
    kit.mesh(kit.geom(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 12)), mats.bronze, parent, false).position.set(
      fwdTankX + 0.15,
      soleY + 0.24,
      0
    );
  }

  // ── 3. FORWARD MARINE HEAD (PORT) & OILSKIN WET LOCKER (STARBOARD) (bh2X .. bh3X) ──
  {
    const midX = (bh2X + bh3X) * 0.5;
    // Port side: porcelain marine toilet + manual bronze pump + vanity sink
    const headZ = -0.68;
    const bowlBase = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.11, 0.14, 0.26, 16)), porcelain, parent);
    bowlBase.position.set(midX - 0.14, soleY + 0.13, headZ);
    const bowlRim = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.17, 0.13, 0.14, 16)), porcelain, parent);
    bowlRim.position.set(midX - 0.14, soleY + 0.31, headZ);
    const seat = kit.mesh(kit.geom(new THREE.TorusGeometry(0.145, 0.022, 8, 20)), mats.teak, parent);
    seat.rotation.x = Math.PI / 2;
    seat.position.set(midX - 0.14, soleY + 0.39, headZ);
    // Manual bronze Lavac/Blakes piston pump beside toilet
    const pump = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.036, 0.036, 0.3, 12)), mats.bronze, parent);
    pump.position.set(midX - 0.14, soleY + 0.22, headZ + 0.22);
    kit.rod(v3(midX - 0.14, soleY + 0.37, headZ + 0.22), v3(midX - 0.14, soleY + 0.52, headZ + 0.22), 0.01, mats.stainless, parent);
    kit.box(0.03, 0.025, 0.08, mats.teak, parent, midX - 0.14, soleY + 0.53, headZ + 0.22);
    // Compact port vanity counter + stainless washbasin
    kit.box(0.42, 0.68, 0.36, mats.plywood, parent, midX + 0.26, soleY + 0.34, headZ - 0.06);
    kit.box(0.44, 0.03, 0.38, counterMat, parent, midX + 0.26, soleY + 0.695, headZ - 0.06);
    const basin = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.12, 0.09, 0.06, 16)), mats.stainless, parent);
    basin.position.set(midX + 0.26, soleY + 0.69, headZ - 0.06);

    // Starboard side: full-height teak oilskin wet locker & sail cabinet
    const lockerW = bh3X - bh2X - 0.12;
    const lockerZ = 0.72;
    kit.box(lockerW, 1.02, 0.44, mats.plywood, parent, midX, soleY + 0.51, lockerZ);
    // Louvered teak locker door facing centerline
    kit.box(lockerW * 0.72, 0.84, 0.025, mats.teak, parent, midX, soleY + 0.54, lockerZ - 0.225);
    kit.mesh(kit.geom(new THREE.SphereGeometry(0.022, 10, 8)), mats.bronze, parent, false).position.set(
      midX - 0.18,
      soleY + 0.56,
      lockerZ - 0.25
    );
  }

  // ── 4. MAIN SALOON — SETTEE SEA-BERTHS, DROP-LEAF TABLE, HEATER & BILGE FRESHWATER TANK ──
  {
    const s0 = saloonAftX + 0.06;
    const s1 = bh2X - 0.06;
    const sMid = (s0 + s1) * 0.5;
    const seatH = 0.36;

    // Port & Starboard hull-fitted settee locker bases + navy marine cushions + backrests
    (['port', 'stbd'] as const).forEach((side) => {
      const sg = side === 'stbd' ? 1 : -1;
      const innerZ = 0.48;
      // Locker base
      kit.mesh(buildHullFittedSlab(kit, s0, s1, soleY, seatH, side, innerZ, 0.08), mats.plywood, parent);
      // Teak trim front rail
      kit.box(s1 - s0, 0.04, 0.03, mats.teak, parent, sMid, soleY + seatH - 0.01, sg * innerZ);
      // Seat cushion
      kit.mesh(buildHullFittedSlab(kit, s0 + 0.02, s1 - 0.02, soleY + seatH, 0.11, side, innerZ - 0.02, 0.09), navyCushion, parent);
      // Angled backrest bolster tucked against hull side
      const backZ = innerHalfWidthAt(model, sMid, soleY + seatH + 0.26, 0.13);
      const back = kit.box(s1 - s0 - 0.08, 0.28, 0.09, navyCushion, parent, sMid, soleY + seatH + 0.25, sg * (backZ - 0.05));
      back.rotation.x = sg * 0.18;
      // Outboard varnished teak bookshelf & sea fiddle above settee
      const shelfZ = innerHalfWidthAt(model, sMid, soleY + 0.82, 0.1);
      kit.box(s1 - s0 - 0.16, 0.025, 0.22, mats.teak, parent, sMid, soleY + 0.82, sg * (shelfZ - 0.11));
      kit.box(s1 - s0 - 0.16, 0.05, 0.018, mats.teak, parent, sMid, soleY + 0.85, sg * (shelfZ - 0.22));
    });

    // Centerline varnished teak drop-leaf saloon dining table (positioned around mast compression post)
    const tableX = Math.min(mastX - 0.18, sMid);
    const tableLen = Math.min(1.18, (s1 - s0) * 0.72);
    const tableW = 0.74;
    const tableY = soleY + 0.68;
    // Pedestal base & legs
    kit.box(tableLen * 0.65, 0.04, 0.34, mats.teak, parent, tableX, soleY + 0.02, 0);
    kit.box(0.06, 0.64, 0.26, mats.teak, parent, tableX - tableLen * 0.24, soleY + 0.34, 0);
    kit.box(0.06, 0.64, 0.26, mats.teak, parent, tableX + tableLen * 0.24, soleY + 0.34, 0);
    // Table top + drop leaves + raised teak sea fiddles + center bottle trough
    kit.box(tableLen, 0.036, tableW, mats.teak, parent, tableX, tableY, 0);
    ([-1, 1] as const).forEach((sg) => {
      kit.box(tableLen, 0.028, 0.018, mats.teak, parent, tableX, tableY + 0.024, sg * (tableW * 0.5 - 0.01));
    });
    kit.box(tableLen * 0.62, 0.03, 0.12, mats.bronze, parent, tableX, tableY + 0.022, 0);

    // Classic Newport / Refleks Southern Ocean cabin heater mounted on forward saloon bulkhead (port side)
    const heaterX = bh2X - 0.16;
    const heaterZ = -0.62;
    kit.box(0.18, 0.34, 0.22, mats.stainless, parent, heaterX, soleY + 0.68, heaterZ);
    kit.box(0.02, 0.16, 0.14, mats.bronze, parent, heaterX - 0.095, soleY + 0.68, heaterZ);
    kit.rod(v3(heaterX, soleY + 0.85, heaterZ), v3(heaterX, deckHeightAt(model, heaterX, heaterZ) - 0.05, heaterZ), 0.03, mats.stainless, parent);

    // ── KEEL-SUMP MAIN FRESHWATER TANK (300L offshore low-CG ballast tank under cabin sole!) ──
    const tankLen = 1.45;
    const tankY = soleY - 0.21;
    kit.box(tankLen, 0.28, 0.52, waterTankMat, parent, sMid, tankY, 0);
    // Stainless baffle straps + bronze inspection hatch on top of tank
    ([-0.42, 0.42] as const).forEach((dx) => {
      kit.box(0.035, 0.295, 0.54, mats.stainless, parent, sMid + dx, tankY, 0);
    });
    kit.mesh(kit.geom(new THREE.CylinderGeometry(0.065, 0.065, 0.03, 14)), mats.bronze, parent, false).position.set(
      sMid,
      tankY + 0.15,
      0
    );
    // Blue freshwater supply pipe running aft from keel tank to the port galley manual hand-pump
    kit.rod(v3(sMid - tankLen * 0.45, tankY + 0.08, -0.18), v3(bh1X + 0.65, soleY + 0.12, -0.65), 0.016, waterPipeMat, parent);
  }

  // ── 5. PORT SIDE — OFFSHORE L-GALLEY (KITCHEN) (bh1X .. saloonAftX, z < 0) ──
  {
    const gx0 = bh1X + 0.06;
    const gx1 = saloonAftX - 0.04;
    const gMid = (gx0 + gx1) * 0.5;
    const gLen = gx1 - gx0;
    const counterY = soleY + 0.74;
    const innerZ = 0.44;

    // Galley cabinetry base & cream laminate worktop
    kit.mesh(buildHullFittedSlab(kit, gx0, gx1, soleY, 0.72, 'port', innerZ, 0.08), mats.plywood, parent);
    kit.mesh(buildHullFittedSlab(kit, gx0, gx1, counterY - 0.02, 0.03, 'port', innerZ - 0.02, 0.08), counterMat, parent);
    // Raised teak sea-fiddle rail along inboard edge
    kit.box(gLen, 0.055, 0.022, mats.teak, parent, gMid, counterY + 0.03, -(innerZ - 0.01));

    // Gimballed 2-burner stainless marine stove & oven (centered in galley)
    const stoveX = gMid + 0.08;
    const stoveZ = -(innerZ + 0.24);
    kit.box(0.46, 0.44, 0.42, mats.stainless, parent, stoveX, counterY - 0.18, stoveZ);
    // Dark tempered oven glass door + brass handle facing centerline
    kit.box(0.36, 0.24, 0.02, mats.black, parent, stoveX, counterY - 0.2, stoveZ + 0.215);
    kit.rod(v3(stoveX - 0.14, counterY - 0.05, stoveZ + 0.24), v3(stoveX + 0.14, counterY - 0.05, stoveZ + 0.24), 0.01, mats.bronze, parent);
    // 2 cast-iron marine burners + stainless pot fiddles + protective crash bar
    ([-0.11, 0.11] as const).forEach((bx) => {
      const burner = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.07, 0.075, 0.022, 16)), mats.black, parent);
      burner.position.set(stoveX + bx, counterY + 0.052, stoveZ);
    });
    kit.rod(v3(stoveX - 0.25, counterY + 0.09, stoveZ + 0.24), v3(stoveX + 0.25, counterY + 0.09, stoveZ + 0.24), 0.011, mats.stainless, parent);

    // Recessed stainless galley sink (aft end of galley near centerline for drainage on either tack)
    const sinkX = gx0 + 0.28;
    const sinkZ = -(innerZ + 0.22);
    kit.box(0.34, 0.04, 0.3, mats.stainless, parent, sinkX, counterY + 0.005, sinkZ);
    kit.box(0.28, 0.03, 0.24, mats.black, parent, sinkX, counterY + 0.012, sinkZ);
    // Brass manual freshwater gooseneck hand-pump faucet (authentic pre-1988 GGR!)
    kit.rod(v3(sinkX, counterY + 0.01, sinkZ - 0.16), v3(sinkX, counterY + 0.2, sinkZ - 0.16), 0.012, mats.bronze, parent);
    kit.rod(v3(sinkX, counterY + 0.2, sinkZ - 0.16), v3(sinkX, counterY + 0.16, sinkZ - 0.05), 0.01, mats.bronze, parent);

    // Outboard teak plate & mug storage rack above galley
    const rackZ = -innerHalfWidthAt(model, gMid, counterY + 0.34, 0.1);
    kit.box(gLen * 0.8, 0.16, 0.18, mats.teak, parent, gMid, counterY + 0.32, rackZ + 0.1);
  }

  // ── 6. STARBOARD SIDE — NAVIGATION CHART TABLE & PRE-1988 RADIO STATION (bh1X .. saloonAftX, z > 0) ──
  {
    const nx0 = bh1X + 0.06;
    const nx1 = saloonAftX - 0.04;
    const nMid = (nx0 + nx1) * 0.5;
    const deskY = soleY + 0.72;
    const deskX = nx0 + 0.74;
    const deskZ = 0.76;

    // Navigator bench seat behind chart desk
    kit.box(0.38, 0.44, 0.48, mats.plywood, parent, nx0 + 0.22, soleY + 0.22, deskZ - 0.04);
    kit.box(0.38, 0.07, 0.48, navyCushion, parent, nx0 + 0.22, soleY + 0.475, deskZ - 0.04);

    // Forward-facing varnished teak chart table + chart drawer + sea fiddles
    kit.box(0.68, 0.14, 0.62, mats.teak, parent, deskX, deskY - 0.07, deskZ);
    kit.box(0.05, 0.62, 0.05, mats.teak, parent, deskX - 0.3, soleY + 0.31, deskZ - 0.27);
    kit.box(0.05, 0.62, 0.05, mats.teak, parent, deskX + 0.3, soleY + 0.31, deskZ - 0.27);
    // Unrolled Admiralty paper ocean navigation chart spread across the chart table
    const chartMesh = kit.mesh(kit.geom(new THREE.PlaneGeometry(0.56, 0.44)), chartMat, parent, false);
    chartMesh.rotation.x = -Math.PI / 2;
    chartMesh.position.set(deskX, deskY + 0.006, deskZ - 0.02);
    // Brass parallel ruler + varnished teak sextant box on chart table
    kit.box(0.24, 0.008, 0.032, mats.bronze, parent, deskX - 0.08, deskY + 0.012, deskZ - 0.14);
    kit.box(0.2, 0.1, 0.2, mats.teak, parent, deskX + 0.18, deskY + 0.05, deskZ + 0.18);
    kit.box(0.04, 0.02, 0.02, mats.bronze, parent, deskX + 0.08, deskY + 0.06, deskZ + 0.18);
    // Red night-vision gooseneck chart lamp
    kit.rod(v3(deskX + 0.28, deskY + 0.01, deskZ + 0.24), v3(deskX + 0.22, deskY + 0.26, deskZ + 0.18), 0.008, mats.bronze, parent);
    kit.mesh(kit.geom(new THREE.SphereGeometry(0.026, 10, 8)), redLampGlow, parent, false).position.set(
      deskX + 0.2,
      deskY + 0.25,
      deskZ + 0.15
    );

    // Pre-1988 Analog Radio & Instrument Console mounted outboard above chart desk
    const panelZ = Math.min(1.12, innerHalfWidthAt(model, nMid, deskY + 0.28, 0.1) - 0.08);
    kit.box(0.92, 0.36, 0.14, mats.teak, parent, deskX, deskY + 0.26, panelZ);
    // HF/SSB Long-Range Marine Radio transceiver with glowing amber dial & handset
    kit.box(0.32, 0.14, 0.16, radioChassis, parent, deskX - 0.22, deskY + 0.22, panelZ - 0.04);
    kit.box(0.14, 0.045, 0.015, dialGlow, parent, deskX - 0.25, deskY + 0.23, panelZ - 0.125);
    // VHF Marine Radio
    kit.box(0.2, 0.09, 0.14, radioChassis, parent, deskX + 0.08, deskY + 0.2, panelZ - 0.04);
    kit.box(0.09, 0.032, 0.015, dialGlow, parent, deskX + 0.07, deskY + 0.205, panelZ - 0.115);
    // 12V DC Analog Breaker Switch Panel
    kit.box(0.22, 0.16, 0.04, mats.black, parent, deskX + 0.32, deskY + 0.24, panelZ - 0.07);
    // Matched brass Ship's Clock & Aneroid Barometer
    ([-0.12, 0.12] as const).forEach((dx) => {
      const clock = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.068, 0.072, 0.035, 18)), mats.bronze, parent);
      clock.rotation.x = Math.PI / 2;
      clock.position.set(deskX + dx, deskY + 0.38, panelZ - 0.075);
      const face = kit.mesh(kit.geom(new THREE.CircleGeometry(0.054, 16)), creamPillow, parent, false);
      face.rotation.y = Math.PI;
      face.position.set(deskX + dx, deskY + 0.38, panelZ - 0.095);
    });
  }

  // ── 7. COMPANIONWAY STAIRS, MARINE DIESEL ENGINE, FUEL TANK & QUARTER BERTH ──
  {
    // Solid teak companionway stairs descending from companionway threshold down to cabin sole
    const topX = cabinAftX + 0.04;
    const topY = deckHeightAt(model, cabinAftX, 0) + 0.06;
    const botX = cabinAftX + 0.68;
    const botY = soleY + 0.02;
    const stairHalfW = 0.23;

    // Slanted teak stringers + twin bronze handrails
    ([-1, 1] as const).forEach((sg) => {
      kit.rod(v3(topX, topY, sg * stairHalfW), v3(botX, botY, sg * stairHalfW), 0.024, mats.teak, parent);
      kit.rod(v3(topX, topY + 0.28, sg * (stairHalfW + 0.02)), v3(botX - 0.06, botY + 0.42, sg * (stairHalfW + 0.02)), 0.012, mats.bronze, parent);
    });
    // 4 thick varnished teak non-skid treads with brass nosing
    for (let step = 1; step <= 4; step++) {
      const f = step / 5;
      const sx = THREE.MathUtils.lerp(topX, botX, f);
      const sy = THREE.MathUtils.lerp(topY, botY, f);
      kit.box(0.16, 0.032, stairHalfW * 2 - 0.02, mats.teak, parent, sx, sy, 0);
      kit.box(0.015, 0.034, stairHalfW * 2 - 0.02, mats.bronze, parent, sx + 0.078, sy + 0.002, 0);
    }

    // 3-Cylinder Marine Diesel Engine mounted on engine stringer beds under companionway / cockpit
    const engX = bh1X - 0.26;
    const engY = soleY - 0.08;
    // Longitudinal engine bearers
    ([-0.19, 0.19] as const).forEach((ez) => {
      kit.box(0.92, 0.14, 0.06, mats.frame, parent, engX - 0.06, engY - 0.05, ez);
    });
    // Marine green cast-iron engine block, cylinder head & silver rocker cover
    kit.box(0.56, 0.34, 0.34, engineGreen, parent, engX, engY + 0.16, 0);
    kit.box(0.5, 0.09, 0.22, mats.stainless, parent, engX, engY + 0.37, 0);
    // Cylindrical marine heat exchanger + bronze raw-water pump + flywheel housing + gearbox
    const hx = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.065, 0.065, 0.42, 14)), engineGreen, parent);
    hx.rotation.z = Math.PI / 2;
    hx.position.set(engX, engY + 0.28, 0.2);
    const gear = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.13, 0.14, 0.2, 16)), engineGreen, parent);
    gear.rotation.z = Math.PI / 2;
    gear.position.set(engX - 0.36, engY + 0.1, 0);
    const pumpB = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.048, 0.048, 0.08, 12)), mats.bronze, parent);
    pumpB.rotation.z = Math.PI / 2;
    pumpB.position.set(engX + 0.3, engY + 0.14, -0.14);

    // Stainless propeller shaft running aft from gearbox through bronze stuffing box toward stern aperture
    kit.rod(v3(engX - 0.44, engY + 0.08, 0), v3(cockpitAftX - 0.15, engY - 0.36, 0), 0.022, mats.stainless, parent);
    const gland = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.052, 0.052, 0.12, 12)), mats.bronze, parent);
    gland.rotation.z = Math.PI / 2 + 0.24;
    gland.position.set(engX - 0.72, engY - 0.02, 0);

    // Aft Stainless Diesel Fuel Tank (~220L) tucked under cockpit sole aft of engine
    const fuelX = (cockpitAftX + engX) * 0.5 - 0.14;
    kit.box(0.76, 0.32, 0.56, mats.stainless, parent, fuelX, soleY - 0.04, 0);
    kit.mesh(kit.geom(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 12)), mats.bronze, parent, false).position.set(
      fuelX + 0.18,
      soleY + 0.14,
      0.14
    );

    // Dual AGM Deep-Cycle Marine Battery Bank (port aft mechanical bay)
    ([-0.14, 0.14] as const).forEach((dx) => {
      kit.box(0.24, 0.2, 0.18, mats.black, parent, engX - 0.18 + dx, soleY + 0.06, -0.64);
      kit.box(0.03, 0.025, 0.03, mats.navRed, parent, engX - 0.18 + dx, soleY + 0.17, -0.58);
    });

    // Starboard Offshore Quarter Sea-Berth tucked under the starboard cockpit seat
    const qb0 = cockpitAftX + 0.32;
    const qb1 = bh1X - 0.06;
    if (qb1 - qb0 > 0.55) {
      kit.mesh(buildHullFittedSlab(kit, qb0, qb1, soleY + 0.2, 0.04, 'stbd', 0.42, 0.08), mats.plywood, parent);
      kit.mesh(buildHullFittedSlab(kit, qb0 + 0.02, qb1 - 0.02, soleY + 0.24, 0.1, 'stbd', 0.42, 0.09), navyCushion, parent);
    }
  }
}
