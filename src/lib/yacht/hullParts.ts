import * as THREE from 'three';
import { computeDeckLayout } from './deckParts';
import {
  LINER_INSET,
  buildHullLinerSideGeometry,
  buildHullSideGeometry,
  buildSheerRimSideGeometry,
  deckHeightAt,
  hullDims,
  hullSectionAt,
  uAtX,
  type HullSection,
} from './hull';
import { CABIN_SOLE_Y, buildFurnishedInterior } from './interiorParts';
import { type YachtKit, v3 } from './kit';

const SOLE_Y = CABIN_SOLE_Y;
const FRAME_T0 = 0.3;

/** tHalf where the inner liner reaches height y (searching upward from the bilge). */
function tHalfAtInnerY(sec: HullSection, y: number, inset: number): number {
  let prev = FRAME_T0;
  for (let k = 0; k <= 120; k++) {
    const t = FRAME_T0 + ((1 - FRAME_T0) * k) / 120;
    if (sec.insetPoint(t, inset)[0] >= y) return k === 0 ? t : (prev + t) * 0.5;
    prev = t;
  }
  return 1;
}

/**
 * Transverse ring frames for ONE side (port includes the bilge floor timber across centerline),
 * so toggling starboard cross-section cutaway clears the upper starboard ribs cleanly too.
 */
function buildFramesGeometry(
  kit: YachtKit,
  xs: number[],
  depth: number,
  thick: number,
  side: 'port' | 'starboard'
): THREE.BufferGeometry {
  const pos: number[] = [];
  const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
  };
  const L = hullDims(kit.model).length;
  const samples = 16;

  for (const x of xs) {
    const sec = hullSectionAt(kit.model, x / L + 0.5);
    const path: Array<[number, number, number, number]> = [];
    const sidePts = (sign: number) => {
      const pts: Array<[number, number, number, number]> = [];
      for (let k = 0; k <= samples; k++) {
        const t = FRAME_T0 + ((0.965 - FRAME_T0) * k) / samples;
        const [y0, z0] = sec.insetPoint(t, LINER_INSET);
        const [y1, z1] = sec.insetPoint(t, LINER_INSET + depth);
        pts.push([y0, sign * z0, y1 - y0, sign * (z1 - z0)]);
      }
      return pts;
    };

    if (side === 'port') {
      const port = sidePts(-1).reverse();
      const stbd0 = sidePts(1)[0];
      const pb = port[port.length - 1];
      path.push(...port);
      // Floor timber across the bilge keel sump
      for (let k = 1; k <= 4; k++) {
        const f = k / 4;
        path.push([THREE.MathUtils.lerp(pb[0], stbd0[0], f), THREE.MathUtils.lerp(pb[1], stbd0[1], f), depth, 0]);
      }
    } else {
      path.push(...sidePts(1));
    }

    const h = thick * 0.5;
    for (let k = 0; k < path.length - 1; k++) {
      const [ya, za, iya, iza] = path[k];
      const [yb, zb, iyb, izb] = path[k + 1];
      const aOut0 = v3(x - h, ya, za);
      const aIn0 = v3(x - h, ya + iya, za + iza);
      const bOut0 = v3(x - h, yb, zb);
      const bIn0 = v3(x - h, yb + iyb, zb + izb);
      const aOut1 = v3(x + h, ya, za);
      const aIn1 = v3(x + h, ya + iya, za + iza);
      const bOut1 = v3(x + h, yb, zb);
      const bIn1 = v3(x + h, yb + iyb, zb + izb);
      quad(aOut0, bOut0, bIn0, aIn0); // aft face
      quad(aOut1, aIn1, bIn1, bOut1); // forward face
      quad(aIn0, bIn0, bIn1, aIn1); // inner face
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geom.computeVertexNormals();
  return kit.geom(geom);
}

/**
 * Plywood bulkhead filling the hull section at x, from the cabin sole to the deck, with one center doorway
 * or three doors (port aft berth, center engine/companionway, starboard aft berth).
 */
function buildBulkhead(
  kit: YachtKit,
  x: number,
  doorHalf: number,
  parent: THREE.Object3D,
  sideDoors?: { innerZ: number; outerZ: number; sillY: number }
) {
  const L = hullDims(kit.model).length;
  const sec = hullSectionAt(kit.model, x / L + 0.5);
  const inset = LINER_INSET + 0.005;
  const t0 = tHalfAtInnerY(sec, SOLE_Y, inset);
  const side: THREE.Vector2[] = [];
  for (let k = 0; k <= 20; k++) {
    const t = t0 + ((0.985 - t0) * k) / 20;
    const [y, z] = sec.insetPoint(t, inset);
    side.push(new THREE.Vector2(z, y));
  }
  const shape = new THREE.Shape();
  // starboard side bottom -> top
  shape.moveTo(side[0].x, side[0].y);
  side.forEach((p) => shape.lineTo(p.x, p.y));
  // across under the cambered deck
  const topZ = side[side.length - 1].x;
  for (let k = 1; k < 12; k++) {
    const z = topZ - (2 * topZ * k) / 12;
    shape.lineTo(z, deckHeightAt(kit.model, x, z) - 0.035);
  }
  // port side top -> bottom
  for (let k = side.length - 1; k >= 0; k--) shape.lineTo(-side[k].x, side[k].y);
  shape.closePath();

  const addArchedHole = (zLeft: number, zRight: number, yBot: number, yTop: number) => {
    const half = (zRight - zLeft) * 0.5;
    const zMid = (zLeft + zRight) * 0.5;
    const archR = Math.min(half, (yTop - yBot) * 0.35);
    if (half < 0.08 || yTop - yBot < 0.2) return;
    const hole = new THREE.Path();
    hole.moveTo(zLeft, yBot);
    hole.lineTo(zRight, yBot);
    hole.lineTo(zRight, yTop - archR);
    hole.quadraticCurveTo(zRight, yTop, zMid, yTop);
    hole.quadraticCurveTo(zLeft, yTop, zLeft, yTop - archR);
    hole.closePath();
    shape.holes.push(hole);
  };

  if (doorHalf > 0) {
    const doorTop = Math.min(deckHeightAt(kit.model, x, 0) - 0.16, SOLE_Y + 1.5);
    addArchedHole(-doorHalf, doorHalf, SOLE_Y + 0.12, doorTop);
  }

  if (sideDoors) {
    const { innerZ, outerZ, sillY } = sideDoors;
    const maxAllowedZ = Math.min(outerZ, topZ - 0.14);
    const sideTop = Math.min(
      deckHeightAt(kit.model, x, maxAllowedZ) - 0.12,
      deckHeightAt(kit.model, x, innerZ) - 0.12,
      SOLE_Y + 0.84
    );
    // Starboard aft single-bed compartment door + Port aft single-bed compartment door
    addArchedHole(innerZ, maxAllowedZ, sillY, sideTop);
    addArchedHole(-maxAllowedZ, -innerZ, sillY, sideTop);

    // Varnished teak doorway trim jambs & sills on the main-cabin side so all 3 doors read crisply
    const trimX = x + 0.018;
    const addDoorTrim = (zL: number, zR: number, yBot: number, yTop: number) => {
      const h = yTop - yBot;
      const w = zR - zL;
      const zM = (zL + zR) * 0.5;
      kit.box(0.014, 0.024, w + 0.04, kit.mats.teak, parent, trimX, yBot - 0.01, zM);
      kit.box(0.014, h * 0.72, 0.022, kit.mats.teak, parent, trimX, yBot + h * 0.36, zL - 0.01);
      kit.box(0.014, h * 0.72, 0.022, kit.mats.teak, parent, trimX, yBot + h * 0.36, zR + 0.01);
    };
    if (doorHalf > 0) {
      const doorTop = Math.min(deckHeightAt(kit.model, x, 0) - 0.16, SOLE_Y + 1.5);
      addDoorTrim(-doorHalf, doorHalf, SOLE_Y + 0.12, doorTop);
    }
    addDoorTrim(innerZ, maxAllowedZ, sillY, sideTop);
    addDoorTrim(-maxAllowedZ, -innerZ, sillY, sideTop);
  }

  const geom = kit.geom(new THREE.ExtrudeGeometry(shape, { depth: 0.024, bevelEnabled: false, curveSegments: 6 }));
  geom.rotateY(-Math.PI / 2);
  geom.translate(x + 0.012, 0, 0);
  kit.mesh(geom, kit.mats.plywood, parent);
}

/** Teak-and-holly cabin sole: a flat floor clipped to the inside of the hull with a bilge-tank inspection cutout. */
function buildCabinSole(kit: YachtKit, u0: number, u1: number, parent: THREE.Object3D, tankWindow?: [number, number]) {
  const inset = LINER_INSET + 0.01;
  const edge: Array<[number, number]> = [];
  for (let k = 0; k <= 24; k++) {
    const sec = hullSectionAt(kit.model, u0 + ((u1 - u0) * k) / 24);
    const t = tHalfAtInnerY(sec, SOLE_Y, inset);
    edge.push([sec.x, Math.max(0.05, sec.insetPoint(t, inset)[1])]);
  }
  // Shape space: (x, -z); rotated flat afterwards
  const shape = new THREE.Shape();
  shape.moveTo(edge[0][0], -edge[0][1]);
  for (const [x, z] of edge) shape.lineTo(x, -z);
  for (let k = edge.length - 1; k >= 0; k--) shape.lineTo(edge[k][0], edge[k][1]);
  shape.closePath();

  if (tankWindow) {
    const [wx0, wx1] = tankWindow;
    const hole = new THREE.Path();
    hole.moveTo(wx0, -0.24);
    hole.lineTo(wx1, -0.24);
    hole.lineTo(wx1, 0.24);
    hole.lineTo(wx0, 0.24);
    hole.closePath();
    shape.holes.push(hole);
  }

  const geom = kit.geom(new THREE.ShapeGeometry(shape));
  geom.rotateX(-Math.PI / 2);
  geom.translate(0, SOLE_Y, 0);
  const uv = geom.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3.4, (uv.getY(i) + 1.75) / 3.5);
  kit.mesh(geom, kit.mats.deck, parent);
}

export interface HullAssembly {
  hullGroup: THREE.Group;
  interiorGroup: THREE.Group;
  /** Toggles the starboard shell/liner cutaway so the furnished interior cross-section is fully exposed. */
  setCutaway(enabled: boolean): void;
}

export function buildHullAssembly(kit: YachtKit): HullAssembly {
  const { mats, model } = kit;
  const L = hullDims(model).length;
  const starboardCutawayParts: THREE.Object3D[] = [];

  const hullGroup = new THREE.Group();
  hullGroup.name = 'hull';
  const hullStbd = kit.mesh(kit.geom(buildHullSideGeometry(model, 'starboard')), mats.hull, hullGroup);
  starboardCutawayParts.push(hullStbd);
  kit.mesh(kit.geom(buildHullSideGeometry(model, 'port')), mats.hull, hullGroup);

  // Bronze stem band from the forefoot up the stem
  const stemPts: THREE.Vector3[] = [];
  for (let k = 0; k <= 10; k++) {
    const u = 0.9 + 0.1 * (k / 10);
    const sec = hullSectionAt(model, u);
    stemPts.push(v3(sec.x + 0.004, sec.keelY - 0.004, 0));
  }
  const bow = hullSectionAt(model, 1);
  for (let k = 1; k <= 8; k++) {
    const y = THREE.MathUtils.lerp(bow.keelY, bow.sheerY, k / 8);
    stemPts.push(v3(bow.x + 0.012, y, 0));
  }
  kit.tube(stemPts, 0.022, mats.bronze, hullGroup, 60, 6);

  // ── Interior structure & furnished accommodation ──
  const interiorGroup = new THREE.Group();
  interiorGroup.name = 'interior';
  const linerStbd = kit.mesh(kit.geom(buildHullLinerSideGeometry(model, 'starboard')), mats.laminate, interiorGroup);
  starboardCutawayParts.push(linerStbd);
  kit.mesh(kit.geom(buildHullLinerSideGeometry(model, 'port')), mats.laminate, interiorGroup);

  const rimStbd = kit.mesh(kit.geom(buildSheerRimSideGeometry(model, 'starboard')), mats.gelcoat, interiorGroup);
  rimStbd.receiveShadow = false;
  starboardCutawayParts.push(rimStbd);
  const rimPort = kit.mesh(kit.geom(buildSheerRimSideGeometry(model, 'port')), mats.gelcoat, interiorGroup);
  rimPort.receiveShadow = false;

  const frameXs: number[] = [];
  for (let u = 0.1; u <= 0.9; u += 0.052) frameXs.push((u - 0.5) * L);
  kit.mesh(buildFramesGeometry(kit, frameXs, 0.055, 0.045, 'port'), mats.frame, interiorGroup);
  const framesStbd = kit.mesh(buildFramesGeometry(kit, frameXs, 0.055, 0.045, 'starboard'), mats.frame, interiorGroup);
  starboardCutawayParts.push(framesStbd);

  // Longitudinal top-hat stringers (starboard ones hide cleanly during cross-section cutaway)
  [0.5, 0.66, 0.82].forEach((t) => {
    ([1, -1] as const).forEach((sign) => {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 30; k++) {
        const u = 0.07 + (0.86 * k) / 30;
        const sec = hullSectionAt(model, u);
        const [y, z] = sec.insetPoint(t, LINER_INSET + 0.02);
        pts.push(v3(sec.x, y, sign * z));
      }
      const str = kit.tube(pts, 0.022, mats.frame, interiorGroup, 60, 6);
      if (sign === 1) starboardCutawayParts.push(str);
    });
  });

  // Structural bulkheads aligned directly with exterior cabin layout (companionway wall = lay.cabinAftX!)
  const lay = computeDeckLayout(model);
  const aftX = lay.cabinAftX;
  const saloonFwdX = (0.635 - 0.5) * L;
  const vBerthX = (0.745 - 0.5) * L;
  const crashX = (0.905 - 0.5) * L;

  // Aft bulkhead has 3 doors: Port single berth cabin, Center engine/companionway bay, Starboard single berth cabin
  buildBulkhead(kit, aftX, 0.26, interiorGroup, { innerZ: 0.44, outerZ: 0.82, sillY: SOLE_Y + 0.16 });
  buildBulkhead(kit, saloonFwdX, 0.28, interiorGroup);
  buildBulkhead(kit, vBerthX, 0.24, interiorGroup);
  buildBulkhead(kit, crashX, 0, interiorGroup); // solid watertight bow crash bulkhead

  // Continuous teak-and-holly cabin sole from companionway bulkhead to V-berth bulkhead (no open aisle hole)
  const mastX = model === 'cape-george-36' ? 0.55 : 0.9;
  const tankWinX0 = aftX + 0.72;
  const tankWinX1 = mastX - 0.34;
  buildCabinSole(kit, uAtX(model, aftX), uAtX(model, vBerthX), interiorGroup);

  // Flush framed teak bilge inspection hatch cover sitting cleanly over the keel-sump freshwater tank
  if (tankWinX1 - tankWinX0 > 0.35) {
    const hatchLen = tankWinX1 - tankWinX0;
    const hatchMidX = (tankWinX0 + tankWinX1) * 0.5;
    const hatchW = 0.44;
    // Dark caulked perimeter trim + flush teak cover plate slightly above SOLE_Y (zero Z-fighting)
    kit.box(hatchLen + 0.03, 0.008, hatchW + 0.03, mats.black, interiorGroup, hatchMidX, SOLE_Y + 0.004, 0);
    kit.box(hatchLen, 0.011, hatchW, mats.teak, interiorGroup, hatchMidX, SOLE_Y + 0.007, 0);
    // Recessed bronze lifting ring pull on the bilge hatch
    const ring = kit.mesh(kit.geom(new THREE.TorusGeometry(0.024, 0.0045, 8, 18)), mats.bronze, interiorGroup, false);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(hatchMidX + hatchLen * 0.34, SOLE_Y + 0.015, 0);
  }

  // Heavy structural mast-step timber strictly BELOW the cabin sole (no coplanar Z-fighting!)
  // plus stainless compression flange sitting cleanly ON TOP of the teak-and-holly sole
  kit.box(0.46, 0.32, 0.32, mats.teak, interiorGroup, mastX, SOLE_Y - 0.01 - 0.16, 0);
  kit.box(0.28, 0.024, 0.24, mats.stainless, interiorGroup, mastX, SOLE_Y + 0.014, 0);
  // Compression post rising continuously from stainless mast-step flange up to coachroof beneath mast step
  kit.rod(v3(mastX, SOLE_Y + 0.024, 0), v3(mastX, lay.roofAt(mastX, 0) - 0.04, 0), 0.055, mats.teak, interiorGroup);

  // Full furnished 3D hull-conforming interior: V-berth, head, wet locker, saloon table & curved settees/shelves,
  // bilge water tanks, port L-galley, starboard chart & SSB radio station, stairs, coaxial diesel & fuel tank
  buildFurnishedInterior(kit, interiorGroup, { aftX, saloonFwdX, vBerthX, crashX });

  return {
    hullGroup,
    interiorGroup,
    setCutaway(enabled: boolean) {
      starboardCutawayParts.forEach((obj) => {
        obj.visible = !enabled;
      });
    },
  };
}
