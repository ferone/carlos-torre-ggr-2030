import * as THREE from 'three';
import {
  LINER_INSET,
  buildHullLinerGeometry,
  buildHullSideGeometry,
  buildSheerRimGeometry,
  deckHeightAt,
  hullDims,
  hullSectionAt,
  type HullSection,
} from './hull';
import { type YachtKit, v3 } from './kit';

const SOLE_Y = -0.12;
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
 * Transverse ring frames as one merged, flat-shaded mesh. Each frame is a rectangular
 * section bar that sits ON the liner and stands `depth` inward, following the hull curve
 * from sheer to sheer across the bilge.
 */
function buildFramesGeometry(kit: YachtKit, xs: number[], depth: number, thick: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
  };
  const L = hullDims(kit.model).length;
  const samples = 18;

  for (const x of xs) {
    const sec = hullSectionAt(kit.model, x / L + 0.5);
    // Path of (y, z, inwardY, inwardZ) from port sheer -> bilge -> starboard sheer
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
    const port = sidePts(-1).reverse();
    const stbd = sidePts(1);
    path.push(...port);
    // floor timber across the bilge
    const pb = port[port.length - 1];
    const sb = stbd[0];
    for (let k = 1; k < 4; k++) {
      const f = k / 4;
      path.push([THREE.MathUtils.lerp(pb[0], sb[0], f), THREE.MathUtils.lerp(pb[1], sb[1], f), depth, 0]);
    }
    path.push(...stbd);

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

/** Plywood bulkhead filling the hull section at x, from the cabin sole to the deck, with a doorway. */
function buildBulkhead(kit: YachtKit, x: number, doorHalf: number, parent: THREE.Object3D) {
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

  if (doorHalf > 0) {
    const doorTop = Math.min(deckHeightAt(kit.model, x, 0) - 0.16, SOLE_Y + 1.5);
    const door = new THREE.Path();
    door.moveTo(-doorHalf, SOLE_Y + 0.12);
    door.lineTo(doorHalf, SOLE_Y + 0.12);
    door.lineTo(doorHalf, doorTop - doorHalf * 0.6);
    door.quadraticCurveTo(doorHalf, doorTop, 0, doorTop);
    door.quadraticCurveTo(-doorHalf, doorTop, -doorHalf, doorTop - doorHalf * 0.6);
    door.closePath();
    shape.holes.push(door);
  }

  const geom = kit.geom(new THREE.ExtrudeGeometry(shape, { depth: 0.024, bevelEnabled: false, curveSegments: 6 }));
  geom.rotateY(-Math.PI / 2);
  geom.translate(x + 0.012, 0, 0);
  kit.mesh(geom, kit.mats.plywood, parent);
}

/** Teak-and-holly cabin sole: a flat floor clipped to the inside of the hull. */
function buildCabinSole(kit: YachtKit, u0: number, u1: number, parent: THREE.Object3D) {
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
}

export function buildHullAssembly(kit: YachtKit): HullAssembly {
  const { mats, model } = kit;
  const L = hullDims(model).length;

  const hullGroup = new THREE.Group();
  hullGroup.name = 'hull';
  kit.mesh(kit.geom(buildHullSideGeometry(model, 'starboard')), mats.hull, hullGroup);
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

  // ── Interior structure ──
  const interiorGroup = new THREE.Group();
  interiorGroup.name = 'interior';
  kit.mesh(kit.geom(buildHullLinerGeometry(model)), mats.laminate, interiorGroup);
  const rim = kit.mesh(kit.geom(buildSheerRimGeometry(model)), mats.gelcoat, interiorGroup);
  rim.receiveShadow = false;

  const frameXs: number[] = [];
  for (let u = 0.1; u <= 0.9; u += 0.052) frameXs.push((u - 0.5) * L);
  kit.mesh(buildFramesGeometry(kit, frameXs, 0.055, 0.045), mats.frame, interiorGroup);

  // Longitudinal top-hat stringers
  [0.5, 0.66, 0.82].forEach((t) => {
    ([1, -1] as const).forEach((sign) => {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 30; k++) {
        const u = 0.07 + (0.86 * k) / 30;
        const sec = hullSectionAt(model, u);
        const [y, z] = sec.insetPoint(t, LINER_INSET + 0.02);
        pts.push(v3(sec.x, y, sign * z));
      }
      kit.tube(pts, 0.022, mats.frame, interiorGroup, 60, 6);
    });
  });

  // Bulkheads: nav/galley, main (at the mast) and vee-berth
  buildBulkhead(kit, (0.355 - 0.5) * L, 0.3, interiorGroup);
  buildBulkhead(kit, (0.55 - 0.5) * L, 0.28, interiorGroup);
  buildBulkhead(kit, (0.8 - 0.5) * L, 0.24, interiorGroup);

  buildCabinSole(kit, 0.33, 0.79, interiorGroup);

  // Compression post under the deck-stepped mast
  const mastX = model === 'cape-george-36' ? 0.55 : 0.78;
  kit.rod(v3(mastX, SOLE_Y, 0), v3(mastX, deckHeightAt(model, mastX, 0) - 0.03, 0), 0.055, mats.teak, interiorGroup);

  return { hullGroup, interiorGroup };
}
