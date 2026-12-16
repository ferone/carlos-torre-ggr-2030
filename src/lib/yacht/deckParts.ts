import * as THREE from 'three';
import { buildDeckGeometry, cockpitBounds, deckHeightAt, hullDims, sheerCurvePoints } from './hull';
import { type YachtKit, v3 } from './kit';
import type { YachtModelId } from './types';

export interface DeckLayout {
  cockpitAftX: number;
  cockpitFwdX: number;
  cockpitHalf: number;
  soleY: number;
  benchTopY: number;
  cabinAftX: number;
  cabinFwdX: number;
  cabinHalfBase: number;
  cabinHalfTop: number;
  forehatchX: number;
  /** Plan-view rounding of the cabin front (1 = full width). */
  cabinWidthFactor(x: number): number;
  /** Height of the cabin roof at (x, z). */
  roofAt(x: number, z: number): number;
  /** Height of the roof at the side edge (top of the cabin side) at x. */
  roofEdgeAt(x: number): number;
}

const ROOF_CAMBER = 0.06;
const FRONT_RADIUS = 0.75;

export function computeDeckLayout(model: YachtModelId): DeckLayout {
  const L = hullDims(model).length;
  const cp = cockpitBounds(model);
  const cockpitAftX = (cp.u0 - 0.5) * L;
  const cockpitFwdX = (cp.u1 - 0.5) * L;
  const cockpitHalf = cp.halfWidth;
  const soleY = deckHeightAt(model, (cockpitAftX + cockpitFwdX) / 2, cockpitHalf) - cp.soleDepth;
  const cabinAftX = cockpitFwdX + 0.18;
  const cabinFwdX = (model === 'cape-george-36' ? 0.705 : 0.72) - 0.5;
  const cabinFwdWorldX = cabinFwdX * L;
  const cabinHalfBase = model === 'cape-george-36' ? 0.98 : 0.94;
  const cabinHalfTop = model === 'cape-george-36' ? 0.88 : 0.84;
  const xr = cabinFwdWorldX - FRONT_RADIUS;

  const cabinWidthFactor = (x: number) => {
    if (x <= xr) return 1;
    const t = Math.min(1, (x - xr) / FRONT_RADIUS);
    return Math.sqrt(Math.max(0, 1 - t * t));
  };
  const roofCentre = (x: number) => 1.3 + (0.04 * (x - cabinAftX)) / (cabinFwdWorldX - cabinAftX);
  const roofEdgeAt = (x: number) => roofCentre(x) - ROOF_CAMBER;
  const roofAt = (x: number, z: number) => {
    const hw = Math.max(0.01, cabinHalfTop * cabinWidthFactor(x));
    const f = THREE.MathUtils.clamp(z / hw, -1, 1);
    return roofEdgeAt(x) + ROOF_CAMBER * (1 - f * f);
  };

  return {
    cockpitAftX,
    cockpitFwdX,
    cockpitHalf,
    soleY,
    benchTopY: soleY + 0.4,
    cabinAftX,
    cabinFwdX: cabinFwdWorldX,
    cabinHalfBase,
    cabinHalfTop,
    forehatchX: cabinFwdWorldX + 0.76,
    cabinWidthFactor,
    roofAt,
    roofEdgeAt,
  };
}

/** Indexed loft between rows of points (rows run along x, each row is one cross-section). */
function loft(rows: THREE.Vector3[][], uvScale = 1): THREE.BufferGeometry {
  const cols = rows[0].length;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  rows.forEach((row) =>
    row.forEach((p) => {
      pos.push(p.x, p.y, p.z);
      uv.push(p.x * uvScale, (p.z + p.y) * uvScale);
    })
  );
  for (let i = 0; i < rows.length - 1; i++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j;
      const b = a + cols;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Thin vertical board following the deck along x at constant z (coamings). */
function boardAlongX(kit: YachtKit, x0: number, x1: number, z: number, height: number, thick: number, baseFn: (x: number) => number) {
  const rows: THREE.Vector3[][] = [];
  const n = 16;
  const h = thick / 2;
  for (let k = 0; k <= n; k++) {
    const x = x0 + ((x1 - x0) * k) / n;
    const yb = baseFn(x);
    const yt = yb + height;
    rows.push([v3(x, yb, z - h), v3(x, yt, z - h), v3(x, yt + 0.012, z), v3(x, yt, z + h), v3(x, yb, z + h)]);
  }
  return kit.geom(loft(rows, 2));
}

function wallStrip(kit: YachtKit, pts: Array<[number, number]>, fixed: 'x' | 'z', at: number, bottom: number, flip: boolean) {
  const rows: THREE.Vector3[][] = pts.map(([s, top]) =>
    fixed === 'z' ? [v3(s, top, at), v3(s, bottom, at)] : [v3(at, top, s), v3(at, bottom, s)]
  );
  const g = loft(rows);
  if (flip) {
    const index = g.getIndex()!;
    const arr = index.array as Uint16Array | Uint32Array;
    for (let i = 0; i < arr.length; i += 3) {
      const t = arr[i + 1];
      arr[i + 1] = arr[i + 2];
      arr[i + 2] = t;
    }
    g.computeVertexNormals();
  }
  return kit.geom(g);
}

export function buildDeckAssembly(kit: YachtKit): { deckGroup: THREE.Group; layout: DeckLayout } {
  const { model, mats } = kit;
  const lay = computeDeckLayout(model);
  const deckGroup = new THREE.Group();
  deckGroup.name = 'deck';
  const deckAt = (x: number, z: number) => deckHeightAt(model, x, z);

  kit.mesh(kit.geom(buildDeckGeometry(model)), mats.deck, deckGroup);

  // Cape George 36: iconic raised solid bulwarks with varnished teak cap rail;
  // Endurance 35: classic flush varnished teak toerails along both sheers.
  if (model === 'cape-george-36') {
    const bulwarkH = 0.13;
    ([1, -1] as const).forEach((s) => {
      const basePts = sheerCurvePoints(model, s, -0.01, 0.018, 56);
      const topPts = sheerCurvePoints(model, s, bulwarkH, 0.022, 56);
      const rows = basePts.map((b, idx) => {
        const t = topPts[idx];
        return s === 1
          ? [v3(b.x, b.y, b.z + 0.014), v3(t.x, t.y, t.z + 0.014), v3(t.x, t.y, t.z - 0.014), v3(b.x, b.y, b.z - 0.014)]
          : [v3(b.x, b.y, b.z - 0.014), v3(t.x, t.y, t.z - 0.014), v3(t.x, t.y, t.z + 0.014), v3(b.x, b.y, b.z + 0.014)];
      });
      kit.mesh(kit.geom(loft(rows, 2)), mats.gelcoat, deckGroup);
      kit.tube(sheerCurvePoints(model, s, bulwarkH + 0.016, 0.022, 56), 0.032, mats.teak, deckGroup, 112, 6);
    });
  } else {
    ([1, -1] as const).forEach((s) => kit.tube(sheerCurvePoints(model, s, 0.045, 0.025, 56), 0.038, mats.teak, deckGroup, 112, 6));
  }

  // ── Cockpit well ──
  const cx0 = lay.cockpitAftX;
  const cx1 = lay.cockpitFwdX;
  const ch = lay.cockpitHalf;
  const along = (n: number, a: number, b: number) => Array.from({ length: n + 1 }, (_, k) => a + ((b - a) * k) / n);
  // side walls (normals face into the well)
  kit.mesh(wallStrip(kit, along(12, cx0, cx1).map((x) => [x, deckAt(x, ch)]), 'z', ch, lay.soleY, true), mats.gelcoat, deckGroup);
  kit.mesh(wallStrip(kit, along(12, cx0, cx1).map((x) => [x, deckAt(x, -ch)]), 'z', -ch, lay.soleY, false), mats.gelcoat, deckGroup);
  // end walls
  kit.mesh(wallStrip(kit, along(10, -ch, ch).map((z) => [z, deckAt(cx0, z)]), 'x', cx0, lay.soleY, true), mats.gelcoat, deckGroup);
  kit.mesh(wallStrip(kit, along(10, -ch, ch).map((z) => [z, deckAt(cx1, z)]), 'x', cx1, lay.soleY, false), mats.gelcoat, deckGroup);
  // sole with teak grating
  const sole = kit.box(cx1 - cx0, 0.03, ch * 2, mats.gelcoat, deckGroup, (cx0 + cx1) / 2, lay.soleY - 0.015, 0);
  sole.receiveShadow = true;
  kit.box(cx1 - cx0 - 0.5, 0.025, 0.5, mats.teak, deckGroup, (cx0 + cx1) / 2, lay.soleY + 0.012, 0);
  // Benches (gelcoat body + teak seat).
  // On the Endurance 35 Ketch, benches stop forward of the aft wheel well so the spoked helm wheel clears them cleanly.
  const benchAftX = model === 'cape-george-36' ? cx0 + 0.02 : cx0 + 0.62;
  const benchFwdX = cx1 - 0.02;
  const benchLen = Math.max(0.4, benchFwdX - benchAftX);
  const benchMidX = (benchAftX + benchFwdX) * 0.5;
  const bw = model === 'cape-george-36' ? 0.42 : 0.36;
  ([1, -1] as const).forEach((s) => {
    const bz = s * (ch - bw / 2);
    kit.box(benchLen, lay.benchTopY - lay.soleY - 0.035, bw, mats.gelcoat, deckGroup, benchMidX, (lay.benchTopY + lay.soleY - 0.035) / 2, bz);
    kit.box(benchLen, 0.035, bw + 0.02, mats.teak, deckGroup, benchMidX, lay.benchTopY - 0.0175, bz);
  });
  // coamings: from the aft deck forward to the cabin side
  ([1, -1] as const).forEach((s) => {
    const z = s * (ch + 0.05);
    kit.mesh(boardAlongX(kit, cx0 + 0.1, lay.cabinAftX - 0.01, z, 0.24, 0.035, (x) => deckAt(x, z) - 0.02), mats.teak, deckGroup);
  });

  // ── Cabin trunk ──
  const N = 36;
  const roofCols = 12;
  const sideRows: { stbd: THREE.Vector3[][]; port: THREE.Vector3[][] } = { stbd: [], port: [] };
  const roofRows: THREE.Vector3[][] = [];
  for (let k = 0; k <= N; k++) {
    const x = lay.cabinAftX + ((lay.cabinFwdX - lay.cabinAftX) * k) / N;
    const f = lay.cabinWidthFactor(x);
    const hb = Math.max(0.004, lay.cabinHalfBase * f);
    const ht = Math.max(0.003, lay.cabinHalfTop * f);
    const yt = lay.roofEdgeAt(x);
    sideRows.stbd.push([v3(x, yt, ht), v3(x, deckAt(x, hb) - 0.03, hb)]);
    sideRows.port.push([v3(x, deckAt(x, -hb) - 0.03, -hb), v3(x, yt, -ht)]);
    const row: THREE.Vector3[] = [];
    for (let j = 0; j <= roofCols; j++) {
      const z = -ht + (2 * ht * j) / roofCols;
      row.push(v3(x, lay.roofAt(x, z), z));
    }
    roofRows.push(row);
  }
  kit.mesh(kit.geom(loft(sideRows.stbd)), mats.gelcoat, deckGroup);
  kit.mesh(kit.geom(loft(sideRows.port)), mats.gelcoat, deckGroup);
  kit.mesh(kit.geom(loft(roofRows, 1.5)), mats.nonSkid, deckGroup);

  // Aft bulkhead of the trunk with the companionway notch, facing the cockpit
  {
    const x = lay.cabinAftX;
    const ht = lay.cabinHalfTop;
    const hb = lay.cabinHalfBase;
    const cw = 0.3;
    const notchY = deckAt(x, 0) + 0.12;
    const s = new THREE.Shape();
    s.moveTo(-hb, deckAt(x, -hb) - 0.03);
    s.lineTo(-ht, lay.roofEdgeAt(x));
    for (let j = 1; j <= 5; j++) {
      const z = -ht + ((ht - cw) * j) / 5;
      s.lineTo(z, lay.roofAt(x, z));
    }
    s.lineTo(-cw, notchY);
    s.lineTo(cw, notchY);
    s.lineTo(cw, lay.roofAt(x, cw));
    for (let j = 1; j <= 5; j++) {
      const z = cw + ((ht - cw) * j) / 5;
      s.lineTo(z, lay.roofAt(x, z));
    }
    s.lineTo(hb, deckAt(x, hb) - 0.03);
    s.closePath();
    const g = kit.geom(new THREE.ShapeGeometry(s));
    g.rotateY(-Math.PI / 2);
    g.translate(x, 0, 0);
    kit.mesh(g, mats.gelcoat, deckGroup);
    // Dropboards in the companionway
    kit.box(0.03, lay.roofAt(x, 0) - notchY - 0.06, cw * 2 - 0.02, mats.teak, deckGroup, x + 0.03, (lay.roofAt(x, 0) + notchY - 0.06) / 2, 0);
    // Sliding hatch with its garage
    const hy = lay.roofAt(x + 0.4, 0);
    kit.box(0.82, 0.07, cw * 2 + 0.12, mats.teak, deckGroup, x + 0.36, hy + 0.035, 0);
    ([1, -1] as const).forEach((sg) => kit.box(0.9, 0.06, 0.04, mats.teak, deckGroup, x + 0.4, hy + 0.02, sg * (cw + 0.08)));
  }

  // Teak eyebrow along the top of the cabin sides
  ([1, -1] as const).forEach((sg) => {
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 30; k++) {
      const x = lay.cabinAftX + ((lay.cabinFwdX - 0.08 - lay.cabinAftX) * k) / 30;
      pts.push(v3(x, lay.roofEdgeAt(x) - 0.006, sg * (lay.cabinHalfTop * lay.cabinWidthFactor(x) + 0.012)));
    }
    kit.tube(pts, 0.018, mats.teak, deckGroup, 60, 6);
  });

  // Oval bronze portlights, oriented to the inward-leaning cabin sides
  const ringGeom = kit.geom(new THREE.TorusGeometry(0.085, 0.017, 8, 28));
  const glassGeom = kit.geom(new THREE.CircleGeometry(0.08, 24));
  const xr = lay.cabinFwdX - FRONT_RADIUS;
  const portXs = [0, 1, 2, 3].map((i) => lay.cabinAftX + 0.55 + ((xr - 0.15 - lay.cabinAftX - 0.55) * i) / 3);
  ([1, -1] as const).forEach((sg) => {
    portXs.forEach((x) => {
      const yb = deckAt(x, sg * lay.cabinHalfBase) - 0.03;
      const yt = lay.roofEdgeAt(x);
      const ym = (yb + yt) / 2 + 0.02;
      const zm = sg * ((lay.cabinHalfBase + lay.cabinHalfTop) / 2 + 0.006);
      const normal = v3(0, lay.cabinHalfBase - lay.cabinHalfTop, sg * (yt - yb)).normalize();
      const port = new THREE.Group();
      port.position.set(x, ym, zm);
      port.lookAt(port.position.clone().add(normal));
      const ring = kit.mesh(ringGeom, mats.bronze, port);
      ring.scale.set(1.55, 1, 1);
      const glass = kit.mesh(glassGeom, mats.glass, port, false);
      glass.scale.set(1.55, 1, 1);
      glass.position.z = -0.002;
      deckGroup.add(port);
    });
  });

  // Teak grab rails with standoffs
  ([1, -1] as const).forEach((sg) => {
    const z = sg * 0.56;
    const xa = lay.cabinAftX + 0.4;
    const xb = xr - 0.1;
    const rail: THREE.Vector3[] = [];
    for (let k = 0; k <= 8; k++) {
      const x = xa + ((xb - xa) * k) / 8;
      rail.push(v3(x, lay.roofAt(x, z) + 0.075, z));
    }
    kit.tube(rail, 0.016, mats.teak, deckGroup, 24, 6);
    for (let k = 0; k <= 4; k++) {
      const x = xa + 0.05 + ((xb - xa - 0.1) * k) / 4;
      kit.box(0.05, 0.075, 0.028, mats.teak, deckGroup, x, lay.roofAt(x, z) + 0.035, z);
    }
  });

  // Bronze dorade cowls on teak boxes
  ([1, -1] as const).forEach((sg) => {
    const x = xr - 0.35;
    const z = sg * 0.42;
    const y = lay.roofAt(x, z);
    kit.box(0.34, 0.1, 0.22, mats.teak, deckGroup, x, y + 0.05, z);
    const stem = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.045, 0.05, 0.16, 14)), mats.bronze, deckGroup);
    stem.position.set(x - 0.07, y + 0.18, z);
    const cowl = kit.mesh(kit.geom(new THREE.TorusGeometry(0.08, 0.05, 10, 14, Math.PI / 2)), mats.bronze, deckGroup);
    cowl.position.set(x + 0.01, y + 0.26, z);
    cowl.rotation.y = Math.PI;
  });

  // Forehatch: teak frame + smoked acrylic lid
  {
    const x = lay.forehatchX;
    const y = deckAt(x, 0);
    kit.box(0.66, 0.1, 0.66, mats.teak, deckGroup, x, y + 0.03, 0);
    kit.box(0.6, 0.02, 0.6, mats.glass, deckGroup, x, y + 0.09, 0);
  }

  // ── Sprayhood / dodger over the companionway ──
  {
    const r = lay.cabinHalfTop * 0.95;
    const len = 1.0;
    const xc = lay.cabinAftX + 0.05;
    const yBase = lay.roofEdgeAt(lay.cabinAftX) + 0.02;
    const arch = kit.geom(new THREE.CylinderGeometry(r, r, len, 28, 1, true, Math.PI, Math.PI));
    arch.rotateZ(-Math.PI / 2);
    const dodger = kit.mesh(arch, mats.canvas, deckGroup);
    dodger.scale.set(1, 0.68, 1);
    dodger.position.set(xc, yBase, 0);
    // Forward window panel (half-ellipse)
    const win = new THREE.Shape();
    win.absellipse(0, 0, r * 0.82, r * 0.68 * 0.78, 0, Math.PI, false, 0);
    win.closePath();
    const wg = kit.geom(new THREE.ShapeGeometry(win, 16));
    wg.rotateY(Math.PI / 2);
    const winMesh = kit.mesh(wg, mats.glass, deckGroup, false);
    winMesh.position.set(xc + len / 2 + 0.002, yBase + 0.01, 0);
    // Stainless frame bows
    [-len / 2, 0, len / 2].forEach((dx) => {
      const bowG = kit.geom(new THREE.TorusGeometry(r + 0.01, 0.012, 6, 32, Math.PI));
      bowG.rotateY(Math.PI / 2);
      const bow = kit.mesh(bowG, mats.stainless, deckGroup);
      bow.scale.set(1, 0.68, 1);
      bow.position.set(xc + dx, yBase, 0);
    });
  }

  return { deckGroup, layout: lay };
}
