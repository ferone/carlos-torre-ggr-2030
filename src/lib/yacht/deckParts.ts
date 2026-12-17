import * as THREE from 'three';
import { buildDeckSideGeometry, cockpitBounds, deckHeightAt, hullDims, sheerCurvePoints } from './hull';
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

const ROOF_CAMBER = 0.07;
const FRONT_RADIUS = 0.78;
/** Starboard Z plane where the vaulted cabin roof is sliced during Cross-Section cutaway (keeps >65% of full ceiling!). */
const ROOF_CUT_Z = 0.32;

export function computeDeckLayout(model: YachtModelId): DeckLayout {
  const L = hullDims(model).length;
  const cp = cockpitBounds(model);
  const cockpitAftX = (cp.u0 - 0.5) * L;
  const cockpitFwdX = (cp.u1 - 0.5) * L;
  const cockpitHalf = cp.halfWidth;
  const soleY = deckHeightAt(model, (cockpitAftX + cockpitFwdX) / 2, cockpitHalf) - cp.soleDepth;
  const cabinAftX = cockpitFwdX + 0.18;
  // Slightly longer classic raised coachroof covering saloon, galley, nav station & head with standing headroom
  const cabinFwdX = (model === 'cape-george-36' ? 0.715 : 0.725) - 0.5;
  const cabinFwdWorldX = cabinFwdX * L;
  const cabinHalfBase = model === 'cape-george-36' ? 1.02 : 0.98;
  const cabinHalfTop = model === 'cape-george-36' ? 0.9 : 0.86;
  const xr = cabinFwdWorldX - FRONT_RADIUS;

  const cabinWidthFactor = (x: number) => {
    if (x <= xr) return 1;
    const t = Math.min(1, (x - xr) / FRONT_RADIUS);
    return Math.sqrt(Math.max(0, 1 - t * t));
  };
  // Authentic offshore standing headroom (~1.60m+ above sole inside raised cabin trunk)
  const roofCentre = (x: number) =>
    (model === 'cape-george-36' ? 1.38 : 1.37 + 0.445 * (1 - THREE.MathUtils.smoothstep(x, 0.41, 1.03))) +
    (0.04 * (x - cabinAftX)) / (cabinFwdWorldX - cabinAftX);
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
    forehatchX: cabinFwdWorldX + 0.72,
    cabinWidthFactor,
    roofAt,
    roofEdgeAt,
  };
}

/**
 * True overhead interior ceiling height at (x, z), accounting for the raised cabin trunk,
 * inward-sloping cabin trunk side walls, cockpit well, and cambered fore/side/aft deck.
 * Single source of truth shared by bulkheads (`hullParts.ts`) and interior furniture (`interiorParts.ts`).
 */
export function interiorCeilingAt(model: YachtModelId, lay: DeckLayout, x: number, z: number): number {
  const absZ = Math.abs(z);
  const deckY = deckHeightAt(model, x, z);
  // Under the cockpit well, ceiling is the cockpit sole (center) or cockpit bench underside (sides)
  if (x >= lay.cockpitAftX - 0.04 && x <= lay.cockpitFwdX + 0.04 && absZ <= lay.cockpitHalf + 0.04) {
    return absZ < lay.cockpitHalf - 0.34 ? lay.soleY - 0.02 : lay.benchTopY - 0.04;
  }
  // Inside the raised cabin trunk: full standing vaulted coachroof height, tapering cleanly down the trunk sides
  if (x >= lay.cabinAftX - 0.02 && x <= lay.cabinFwdX - 0.02) {
    const f = lay.cabinWidthFactor(x);
    const hb = lay.cabinHalfBase * f;
    const ht = lay.cabinHalfTop * f;
    if (absZ <= ht) {
      return lay.roofAt(x, z) - 0.03;
    }
    if (absZ < hb) {
      const t = (absZ - ht) / Math.max(0.02, hb - ht);
      return THREE.MathUtils.lerp(lay.roofEdgeAt(x) - 0.03, deckY - 0.03, t);
    }
  }
  return deckY - 0.03;
}

/** Indexed loft between rows of points (rows run along x, each row is one cross-section). */
function loft(rows: THREE.Vector3[][], uvScale = 1, flip = false): THREE.BufferGeometry {
  const cols = rows[0].length;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  rows.forEach((row) =>
    row.forEach((p) => {
      pos.push(p.x, p.y, p.z);
      uv.push(p.x * uvScale, (p.z + p.y) * uvScale);
    }),
  );
  for (let i = 0; i < rows.length - 1; i++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j;
      const b = a + cols;
      if (flip) idx.push(a, b, a + 1, b, b + 1, a + 1);
      else idx.push(a, a + 1, b, b, a + 1, b + 1);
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
function boardAlongX(
  kit: YachtKit,
  x0: number,
  x1: number,
  z: number,
  height: number,
  thick: number,
  baseFn: (x: number) => number,
) {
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

function wallStrip(
  kit: YachtKit,
  pts: Array<[number, number]>,
  fixed: 'x' | 'z',
  at: number,
  bottom: number,
  flip: boolean,
) {
  const rows: THREE.Vector3[][] = pts.map(([s, top]) =>
    fixed === 'z' ? [v3(s, top, at), v3(s, bottom, at)] : [v3(at, top, s), v3(at, bottom, s)],
  );
  return kit.geom(loft(rows, 1, flip));
}

export interface DeckAssembly {
  deckGroup: THREE.Group;
  layout: DeckLayout;
  /** Slices off the starboard deck, cabin trunk side, and starboard roof edge while keeping the full vaulted interior ceiling & port windows intact! */
  setCutaway(enabled: boolean): void;
}

export function buildDeckAssembly(kit: YachtKit): DeckAssembly {
  const { model, mats } = kit;
  const lay = computeDeckLayout(model);
  const deckGroup = new THREE.Group();
  deckGroup.name = 'deck';
  const deckAt = (x: number, z: number) => deckHeightAt(model, x, z);

  const starboardCutawayParts: THREE.Object3D[] = [];
  const tagStbd = <T extends THREE.Object3D>(obj: T): T => {
    starboardCutawayParts.push(obj);
    return obj;
  };

  // Authentic Herreshoff warm cream interior ceiling headliner & bright cabin dome light materials
  const headlinerMat = kit.mat(
    new THREE.MeshStandardMaterial({
      color: '#F4EFE4',
      roughness: 0.78,
      metalness: 0.02,
    }),
  );
  const domeLightMat = kit.mat(
    new THREE.MeshStandardMaterial({
      color: '#FFFBEB',
      emissive: '#FDE68A',
      emissiveIntensity: 1.5,
      roughness: 0.25,
    }),
  );
  const interiorWindowMat = kit.mat(
    new THREE.MeshStandardMaterial({
      color: '#B8E0F7',
      emissive: '#7DD3FC',
      emissiveIntensity: 0.75,
      roughness: 0.15,
      metalness: 0.1,
    }),
  );

  // ── Split Port & Starboard Teak Deck with REAL cockpit & cabin-trunk cutouts ──
  const cabinCutout = {
    aftX: lay.cabinAftX,
    fwdX: lay.cabinFwdX,
    halfBaseAt: (x: number) => lay.cabinHalfBase * lay.cabinWidthFactor(x),
  };
  kit.mesh(kit.geom(buildDeckSideGeometry(model, 'port', cabinCutout)), mats.deck, deckGroup);
  tagStbd(kit.mesh(kit.geom(buildDeckSideGeometry(model, 'starboard', cabinCutout)), mats.deck, deckGroup));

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
          ? [
              v3(b.x, b.y, b.z + 0.014),
              v3(t.x, t.y, t.z + 0.014),
              v3(t.x, t.y, t.z - 0.014),
              v3(b.x, b.y, b.z - 0.014),
            ]
          : [
              v3(b.x, b.y, b.z - 0.014),
              v3(t.x, t.y, t.z - 0.014),
              v3(t.x, t.y, t.z + 0.014),
              v3(b.x, b.y, b.z + 0.014),
            ];
      });
      const bw = kit.mesh(kit.geom(loft(rows, 2)), mats.gelcoat, deckGroup);
      const cap = kit.tube(
        sheerCurvePoints(model, s, bulwarkH + 0.016, 0.022, 56),
        0.032,
        mats.teak,
        deckGroup,
        112,
        6,
      );
      if (s === 1) (tagStbd(bw), tagStbd(cap));
    });
  } else {
    ([1, -1] as const).forEach((s) => {
      const rail = kit.tube(
        sheerCurvePoints(model, s, 0.045, 0.025, 56),
        0.038,
        mats.teak,
        deckGroup,
        112,
        6,
      );
      if (s === 1) tagStbd(rail);
    });
  }

  // ── Cockpit well (port half kept in Cross-Section so cockpit bench overhead above port aft cabin reads clearly!) ──
  const cx0 = lay.cockpitAftX;
  const cx1 = lay.cockpitFwdX;
  const ch = lay.cockpitHalf;
  const along = (n: number, a: number, b: number) =>
    Array.from({ length: n + 1 }, (_, k) => a + ((b - a) * k) / n);
  tagStbd(
    kit.mesh(
      wallStrip(
        kit,
        along(12, cx0, cx1).map((x) => [x, deckAt(x, ch)]),
        'z',
        ch,
        lay.soleY,
        true,
      ),
      mats.gelcoat,
      deckGroup,
    ),
  );
  kit.mesh(
    wallStrip(
      kit,
      along(12, cx0, cx1).map((x) => [x, deckAt(x, -ch)]),
      'z',
      -ch,
      lay.soleY,
      false,
    ),
    mats.gelcoat,
    deckGroup,
  );
  // Split end walls at z = 0
  kit.mesh(
    wallStrip(
      kit,
      along(6, -ch, 0).map((z) => [z, deckAt(cx0, z)]),
      'x',
      cx0,
      lay.soleY,
      true,
    ),
    mats.gelcoat,
    deckGroup,
  );
  tagStbd(
    kit.mesh(
      wallStrip(
        kit,
        along(6, 0, ch).map((z) => [z, deckAt(cx0, z)]),
        'x',
        cx0,
        lay.soleY,
        true,
      ),
      mats.gelcoat,
      deckGroup,
    ),
  );
  kit.mesh(
    wallStrip(
      kit,
      along(6, -ch, 0).map((z) => [z, deckAt(cx1, z)]),
      'x',
      cx1,
      lay.soleY,
      false,
    ),
    mats.gelcoat,
    deckGroup,
  );
  tagStbd(
    kit.mesh(
      wallStrip(
        kit,
        along(6, 0, ch).map((z) => [z, deckAt(cx1, z)]),
        'x',
        cx1,
        lay.soleY,
        false,
      ),
      mats.gelcoat,
      deckGroup,
    ),
  );
  // Split cockpit sole & grating at z = 0
  const solePort = kit.box(
    cx1 - cx0,
    0.03,
    ch,
    mats.gelcoat,
    deckGroup,
    (cx0 + cx1) / 2,
    lay.soleY - 0.015,
    -ch * 0.5,
  );
  solePort.receiveShadow = true;
  const soleStbd = tagStbd(
    kit.box(cx1 - cx0, 0.03, ch, mats.gelcoat, deckGroup, (cx0 + cx1) / 2, lay.soleY - 0.015, ch * 0.5),
  );
  soleStbd.receiveShadow = true;
  kit.box(cx1 - cx0 - 0.5, 0.025, 0.25, mats.teak, deckGroup, (cx0 + cx1) / 2, lay.soleY + 0.012, -0.125);
  tagStbd(
    kit.box(cx1 - cx0 - 0.5, 0.025, 0.25, mats.teak, deckGroup, (cx0 + cx1) / 2, lay.soleY + 0.012, 0.125),
  );

  // Benches (gelcoat body + teak seat). Shortened aft on Endurance 35 so the spoked helm wheel clears cleanly.
  const benchAftX = model === 'cape-george-36' ? cx0 + 0.02 : cx0 + 0.62;
  const benchFwdX = cx1 - 0.02;
  const benchLen = Math.max(0.4, benchFwdX - benchAftX);
  const benchMidX = (benchAftX + benchFwdX) * 0.5;
  const bw = model === 'cape-george-36' ? 0.42 : 0.36;
  ([1, -1] as const).forEach((s) => {
    const bz = s * (ch - bw / 2);
    const body = kit.box(
      benchLen,
      lay.benchTopY - lay.soleY - 0.035,
      bw,
      mats.gelcoat,
      deckGroup,
      benchMidX,
      (lay.benchTopY + lay.soleY - 0.035) / 2,
      bz,
    );
    const top = new THREE.Group();
    deckGroup.add(top);
    kit.box(benchLen, 0.018, bw + 0.02, mats.black, top, benchMidX, lay.benchTopY - 0.026, bz);
    const pitch = (bw + 0.02) / 6;
    for (let i = 0; i < 6; i++) {
      const z = bz + (i - 2.5) * pitch;
      kit.box(benchLen, 0.022, pitch - 0.004, mats.teak, top, benchMidX, lay.benchTopY - 0.011, z);
    }
    for (const x of [benchAftX + 0.07, benchFwdX - 0.07])
      kit.box(0.048, 0.005, 0.071, mats.stainless, top, x, lay.benchTopY + 0.001, bz + s * bw * 0.4);
    if (s === 1) (tagStbd(body), tagStbd(top));
  });
  // Coamings: from the aft deck forward to the cabin side
  ([1, -1] as const).forEach((s) => {
    const z = s * (ch + 0.05);
    const coam = kit.mesh(
      boardAlongX(kit, cx0 + 0.1, lay.cabinAftX - 0.01, z, 0.24, 0.035, (x) => deckAt(x, z) - 0.02),
      mats.teak,
      deckGroup,
    );
    if (s === 1) tagStbd(coam);
  });

  // ── Cabin trunk: split into Port + Full Vaulted Interior Ceiling (kept in Cross-Section!) vs Starboard Cutaway ──
  const N = model === 'endurance-35' ? 76 : 42;
  const sideRows: { stbd: THREE.Vector3[][]; port: THREE.Vector3[][]; portInner: THREE.Vector3[][] } = {
    stbd: [],
    port: [],
    portInner: [],
  };
  const roofKeptRows: THREE.Vector3[][] = [];
  const roofStbdRows: THREE.Vector3[][] = [];
  const ceilingKeptRows: THREE.Vector3[][] = [];
  const ceilingStbdRows: THREE.Vector3[][] = [];

  for (let k = 0; k <= N; k++) {
    const x = lay.cabinAftX + ((lay.cabinFwdX - lay.cabinAftX) * k) / N;
    const f = lay.cabinWidthFactor(x);
    const hb = Math.max(0.004, lay.cabinHalfBase * f);
    const ht = Math.max(0.003, lay.cabinHalfTop * f);
    const yt = lay.roofEdgeAt(x);
    const yDeckPort = deckAt(x, -hb) - 0.03;

    sideRows.stbd.push([v3(x, yt, ht), v3(x, deckAt(x, hb) - 0.03, hb)]);
    sideRows.port.push([v3(x, yDeckPort, -hb), v3(x, yt, -ht)]);
    // Inner white Herreshoff cabin side wall (offset 0.024m inward, facing +Z into the cabin)
    sideRows.portInner.push([v3(x, yt - 0.022, -(ht - 0.024)), v3(x, yDeckPort + 0.02, -(hb - 0.024))]);

    const cutZ = Math.min(ht, ROOF_CUT_Z);
    // Kept vaulted roof & Herreshoff interior deckhead ceiling (-ht .. +cutZ)
    const rowKept: THREE.Vector3[] = [];
    const ceilKept: THREE.Vector3[] = [];
    for (let j = 0; j <= 10; j++) {
      const z = -ht + ((cutZ - -ht) * j) / 10;
      const ry = lay.roofAt(x, z);
      rowKept.push(v3(x, ry, z));
      ceilKept.push(v3(x, ry - 0.024, z));
    }
    roofKeptRows.push(rowKept);
    ceilingKeptRows.push(ceilKept);

    // Starboard cutaway roof & ceiling strip (+cutZ .. +ht)
    const rowStbd: THREE.Vector3[] = [];
    const ceilStbd: THREE.Vector3[] = [];
    for (let j = 0; j <= 5; j++) {
      const z = cutZ + ((ht - cutZ) * j) / 5;
      const ry = lay.roofAt(x, z);
      rowStbd.push(v3(x, ry, z));
      ceilStbd.push(v3(x, ry - 0.024, z));
    }
    roofStbdRows.push(rowStbd);
    ceilingStbdRows.push(ceilStbd);
  }

  // Exterior cabin walls & split non-skid coachroof
  tagStbd(kit.mesh(kit.geom(loft(sideRows.stbd)), mats.gelcoat, deckGroup));
  kit.mesh(kit.geom(loft(sideRows.port)), mats.gelcoat, deckGroup);
  kit.mesh(kit.geom(loft(roofKeptRows, 1.5)), mats.nonSkid, deckGroup);
  tagStbd(kit.mesh(kit.geom(loft(roofStbdRows, 1.5)), mats.nonSkid, deckGroup));

  // Authentic Herreshoff interior ceiling headliner & inner port trunk wall (downward/inward normals!)
  kit.mesh(kit.geom(loft(sideRows.portInner, 1, false)), headlinerMat, deckGroup);
  kit.mesh(kit.geom(loft(ceilingKeptRows, 1, true)), headlinerMat, deckGroup);
  tagStbd(kit.mesh(kit.geom(loft(ceilingStbdRows, 1, true)), headlinerMat, deckGroup));

  // Curved Varnished Teak Interior Deckhead Beams following the exact vaulted roof camber!
  const beamCount = 8;
  for (let b = 0; b < beamCount; b++) {
    const bx = lay.cabinAftX + 0.14 + ((lay.cabinFwdX - 0.45 - (lay.cabinAftX + 0.14)) * b) / (beamCount - 1);
    const f = lay.cabinWidthFactor(bx);
    const ht = Math.max(0.08, lay.cabinHalfTop * f - 0.02);
    const cutZ = Math.min(ht, ROOF_CUT_Z);
    const keptPts: THREE.Vector3[] = [];
    for (let j = 0; j <= 10; j++) {
      const z = -ht + ((cutZ - -ht) * j) / 10;
      keptPts.push(v3(bx, lay.roofAt(bx, z) - 0.038, z));
    }
    kit.tube(keptPts, 0.019, mats.teak, deckGroup, 16, 6);
    if (ht - cutZ > 0.08) {
      const stbdPts: THREE.Vector3[] = [];
      for (let j = 0; j <= 5; j++) {
        const z = cutZ + ((ht - cutZ) * j) / 5;
        stbdPts.push(v3(bx, lay.roofAt(bx, z) - 0.038, z));
      }
      tagStbd(kit.tube(stbdPts, 0.019, mats.teak, deckGroup, 8, 6));
    }
  }

  // 3 Warm Overhead Brass Cabin Dome Lights mounted along the centerline interior ceiling
  const domeXs = [
    lay.cabinAftX + 0.72, // galley / nav vestibule ceiling
    (lay.cabinAftX + lay.cabinFwdX) * 0.5, // main saloon ceiling
    lay.cabinFwdX - 0.68, // forward head / hallway ceiling
  ];
  domeXs.forEach((dx) => {
    const cy = lay.roofAt(dx, 0) - 0.032;
    const bezel = kit.mesh(
      kit.geom(new THREE.CylinderGeometry(0.068, 0.074, 0.022, 18)),
      mats.bronze,
      deckGroup,
      false,
    );
    bezel.position.set(dx, cy, 0);
    const lens = kit.mesh(
      kit.geom(new THREE.SphereGeometry(0.056, 14, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5)),
      domeLightMat,
      deckGroup,
      false,
    );
    lens.position.set(dx, cy - 0.008, 0);
  });

  // Aft exterior bulkhead of the cabin trunk (with companionway notch), split at ROOF_CUT_Z so port/center stays intact in Cross-Section
  {
    const x = lay.cabinAftX;
    const ht = lay.cabinHalfTop;
    const hb = lay.cabinHalfBase;
    const cw = 0.3;
    const notchY = deckAt(x, 0) + 0.12;

    // Kept port + companionway surround (-hb .. +cw)
    const sPort = new THREE.Shape();
    sPort.moveTo(-hb, deckAt(x, -hb) - 0.03);
    sPort.lineTo(-ht, lay.roofEdgeAt(x));
    for (let j = 1; j <= 5; j++) {
      const z = -ht + ((ht - cw) * j) / 5;
      sPort.lineTo(z, lay.roofAt(x, z));
    }
    sPort.lineTo(-cw, notchY);
    sPort.lineTo(cw, notchY);
    sPort.lineTo(cw, deckAt(x, cw) - 0.03);
    sPort.closePath();
    const gPort = kit.geom(new THREE.ShapeGeometry(sPort));
    gPort.rotateY(-Math.PI / 2);
    gPort.translate(x, 0, 0);
    kit.mesh(gPort, mats.gelcoat, deckGroup);
    // Inner face of port aft trunk wall facing +X into the aft cabin vestibules
    const gPortIn = kit.geom(new THREE.ShapeGeometry(sPort));
    gPortIn.rotateY(Math.PI / 2);
    gPortIn.scale(1, 1, -1);
    gPortIn.translate(x + 0.018, 0, 0);
    kit.mesh(gPortIn, headlinerMat, deckGroup);

    // Starboard side of exterior cabin aft wall (+cw .. +hb) -> hidden during Cross-Section
    const sStbd = new THREE.Shape();
    sStbd.moveTo(cw, deckAt(x, cw) - 0.03);
    sStbd.lineTo(cw, lay.roofAt(x, cw));
    for (let j = 1; j <= 5; j++) {
      const z = cw + ((ht - cw) * j) / 5;
      sStbd.lineTo(z, lay.roofAt(x, z));
    }
    sStbd.lineTo(hb, deckAt(x, hb) - 0.03);
    sStbd.closePath();
    const gStbd = kit.geom(new THREE.ShapeGeometry(sStbd));
    gStbd.rotateY(-Math.PI / 2);
    gStbd.translate(x, 0, 0);
    tagStbd(kit.mesh(gStbd, mats.gelcoat, deckGroup));

    // Dropboards in the companionway (hidden in Cross-Section so stairs & hatch opening are unobstructed)
    tagStbd(
      kit.box(
        0.03,
        lay.roofAt(x, 0) - notchY - 0.06,
        cw * 2 - 0.02,
        mats.teak,
        deckGroup,
        x + 0.03,
        (lay.roofAt(x, 0) + notchY - 0.06) / 2,
        0,
      ),
    );
    const casing = new THREE.Group();
    deckGroup.add(casing);
    tagStbd(casing);
    const high = lay.roofAt(x, 0) - notchY - 0.06;
    for (const sign of [-1, 1])
      kit.box(
        0.048,
        high + 0.022,
        0.028,
        mats.teak,
        casing,
        x - 0.008,
        notchY + high * 0.5,
        sign * (cw - 0.009),
      );
    for (const f of [0.33, 0.66])
      kit.box(0.008, 0.003, cw * 2 - 0.034, mats.black, casing, x + 0.014, notchY + f * high, 0);
    for (let k = 0; k < 4; k++)
      kit.box(0.02, 0.012, cw * 0.85, mats.teak, casing, x + 0.007, notchY + high * (0.72 + k * 0.061), 0);
    kit.box(0.013, 0.072, 0.054, mats.stainless, casing, x + 0.005, notchY + high * 0.615, cw * 0.7);
    kit.box(0.013, 0.028, 0.021, mats.bronze, casing, x - 0.007, notchY + high * 0.615, cw * 0.7);
    // Sliding hatch with its garage (kept on top of roof!)
    const hy = lay.roofAt(x + 0.4, 0);
    kit.box(0.82, 0.07, cw * 2 + 0.12, mats.teak, deckGroup, x + 0.36, hy + 0.035, 0);
    ([1, -1] as const).forEach((sg) => {
      const rail = kit.box(0.9, 0.06, 0.04, mats.teak, deckGroup, x + 0.4, hy + 0.02, sg * (cw + 0.08));
      if (sg === 1) tagStbd(rail);
    });
  }

  // Teak eyebrow along the top of the cabin sides
  ([1, -1] as const).forEach((sg) => {
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 30; k++) {
      const x = lay.cabinAftX + ((lay.cabinFwdX - 0.08 - lay.cabinAftX) * k) / 30;
      pts.push(v3(x, lay.roofEdgeAt(x) - 0.006, sg * (lay.cabinHalfTop * lay.cabinWidthFactor(x) + 0.012)));
    }
    const brow = kit.tube(pts, 0.018, mats.teak, deckGroup, 60, 6);
    if (sg === 1) tagStbd(brow);
  });

  // Seal the aft rail against the transom, with a centre gap for the backstay.
  for (const sign of [-1, 1] as const) {
    const zEnd = sign * (sheerCurvePoints(model, sign, 0, 0.022)[0].z * sign);
    const aft = -hullDims(model).length / 2;
    const points = Array.from({ length: 9 }, (_, i) => {
      const z = THREE.MathUtils.lerp(sign * 0.08, zEnd, i / 8);
      return v3(aft + 0.018, deckAt(aft, z) + (model === 'cape-george-36' ? 0.14 : 0.035), z);
    });
    const rim = kit.tube(points, 0.031, mats.teak, deckGroup, 32, 8);
    if (sign === 1) tagStbd(rim);
  }

  // The Belliure example has a raised deck saloon with a three-pane
  // windscreen. The cutter has smaller opening lights along the coachroof.
  const ketch = model === 'endurance-35';
  const xr = lay.cabinFwdX - FRONT_RADIUS;
  const portXs = ketch
    ? [lay.cabinAftX + 0.367, lay.cabinAftX + 1.01, lay.cabinAftX + 1.65]
    : [0, 1, 2, 3].map((i) => lay.cabinAftX + 0.5 + ((xr - 0.14 - lay.cabinAftX - 0.5) * i) / 3);
  function portPane(w: number, h: number, r: number) {
    const x = w / 2,
      y = h / 2,
      path = new THREE.Shape();
    path.moveTo(-x + r, -y);
    path.lineTo(x - r, -y);
    path.quadraticCurveTo(x, -y, x, -y + r);
    path.lineTo(x, y - r);
    path.quadraticCurveTo(x, y, x - r, y);
    path.lineTo(-x + r, y);
    path.quadraticCurveTo(-x, y, -x, y - r);
    path.lineTo(-x, -y + r);
    path.quadraticCurveTo(-x, -y, -x + r, -y);
    path.closePath();
    return kit.geom(new THREE.ShapeGeometry(path, 6));
  }
  const pw = ketch ? 0.565 : 0.348,
    ph = ketch ? 0.344 : 0.193;
  const trim = portPane(pw, ph, ketch ? 0.065 : 0.075);
  const seal = portPane(pw - 0.035, ph - 0.035, 0.051);
  const glass = portPane(pw - 0.052, ph - 0.052, 0.046);
  const screw = kit.geom(new THREE.CircleGeometry(0.0048, 8));
  for (const sg of [1, -1] as const) {
    for (const x of portXs) {
      const hb = lay.cabinHalfBase,
        ht = lay.cabinHalfTop;
      const base = deckAt(x, sg * hb) - 0.03,
        edge = lay.roofEdgeAt(x);
      const n = v3(0, hb - ht, sg * (edge - base)).normalize();
      const f = ketch ? 0.57 : 0.546;
      const middle = v3(x, THREE.MathUtils.lerp(base, edge, f), sg * THREE.MathUtils.lerp(hb, ht, f));
      const port = new THREE.Group();
      port.position.copy(middle).addScaledVector(n, 0.014);
      port.lookAt(port.position.clone().add(n));
      kit.mesh(trim, ketch ? mats.stainless : mats.bronze, port, false);
      kit.mesh(seal, mats.black, port, false).position.z = 0.002;
      kit.mesh(glass, mats.glass, port, false).position.z = 0.004;
      for (const row of [-1, 1])
        for (const col of [-1, 0, 1])
          kit
            .mesh(screw, mats.wire, port, false)
            .position.set(col * pw * 0.283, row * (ph / 2 - 0.009), 0.0015);
      deckGroup.add(port);
      if (sg === 1) tagStbd(port);
      else {
        const inner = new THREE.Group();
        inner.position.copy(middle).addScaledVector(n, -0.038);
        inner.lookAt(inner.position.clone().sub(n));
        kit.mesh(trim, mats.bronze, inner, false);
        kit.mesh(glass, interiorWindowMat, inner, false).position.z = 0.003;
        deckGroup.add(inner);
      }
    }
  }
  if (ketch) {
    // Project every row onto the roof camber. A flat rectangle would cut
    // through the sloping front face at its edges.
    for (const sign of [-1, 0, 1] as const) {
      const z = sign * 0.538;
      const pane = new THREE.Group();
      for (const [w, h, offset, material] of [
        [0.489, 0.416, 0.012, mats.stainless],
        [0.456, 0.387, 0.017, mats.black],
        [0.433, 0.365, 0.02, mats.glass],
      ] as const) {
        const radius = 0.058;
        const rows: THREE.Vector3[][] = [];
        for (let i = 0; i <= 22; i++) {
          const dx = h * (i / 22 - 0.5);
          const x = 0.72 + dx;
          const inset = Math.max(0, Math.abs(dx) - h * 0.5 + radius);
          const zs = w * 0.5 - radius + Math.sqrt(Math.max(0, radius * radius - inset * inset));
          rows.push([-1, 0, 1].map((t) => v3(x, lay.roofAt(x, z + t * zs) + offset, z + t * zs)));
        }
        kit.mesh(kit.geom(loft(rows)), material, pane, false);
      }
      deckGroup.add(pane);
      if (sign === 1) tagStbd(pane);
    }
  }

  // Teak grab rails with standoffs (inboard at z = ±0.50 so halyards & mainsheet leads clear them cleanly)
  ([1, -1] as const).forEach((sg) => {
    const z = sg * 0.5;
    const xa = lay.cabinAftX + 0.55;
    const xb = ketch ? 0.335 : xr - 0.1;
    const rail: THREE.Vector3[] = [];
    for (let k = 0; k <= 8; k++) {
      const x = xa + ((xb - xa) * k) / 8;
      rail.push(v3(x, lay.roofAt(x, z) + 0.075, z));
    }
    const rMesh = kit.tube(rail, 0.016, mats.teak, deckGroup, 24, 6);
    if (sg === 1) tagStbd(rMesh);
    for (let k = 0; k <= 4; k++) {
      const x = xa + 0.05 + ((xb - xa - 0.1) * k) / 4;
      const post = kit.box(0.05, 0.075, 0.028, mats.teak, deckGroup, x, lay.roofAt(x, z) + 0.035, z);
      if (sg === 1) tagStbd(post);
    }
  });

  // Bronze dorade cowls on teak boxes
  ([1, -1] as const).forEach((sg) => {
    const x = ketch ? 1.31 : xr - 0.35;
    const z = sg * 0.42;
    const y = lay.roofAt(x, z);
    const box = kit.box(0.34, 0.1, 0.22, mats.teak, deckGroup, x, y + 0.05, z);
    const stem = kit.mesh(
      kit.geom(new THREE.CylinderGeometry(0.045, 0.05, 0.16, 14)),
      mats.bronze,
      deckGroup,
    );
    stem.position.set(x - 0.07, y + 0.18, z);
    const cowl = kit.mesh(
      kit.geom(new THREE.TorusGeometry(0.08, 0.05, 10, 14, Math.PI / 2)),
      mats.bronze,
      deckGroup,
    );
    cowl.position.set(x + 0.01, y + 0.26, z);
    cowl.rotation.y = Math.PI;
    if (sg === 1) (tagStbd(box), tagStbd(stem), tagStbd(cowl));
  });

  // Forehatch: teak frame + smoked acrylic lid (split so starboard half opens cleanly in Cross-Section)
  {
    const x = lay.forehatchX;
    const y = deckAt(x, 0);
    kit.box(0.66, 0.1, 0.33, mats.teak, deckGroup, x, y + 0.03, -0.165);
    kit.box(0.6, 0.02, 0.3, mats.glass, deckGroup, x, y + 0.09, -0.15);
    tagStbd(kit.box(0.66, 0.1, 0.33, mats.teak, deckGroup, x, y + 0.03, 0.165));
    tagStbd(kit.box(0.6, 0.02, 0.3, mats.glass, deckGroup, x, y + 0.09, 0.15));
  }

  // ── Sprayhood / dodger cleanly over the companionway (aft of coachroof clutches & winches!) ──
  {
    const dodgerGroup = new THREE.Group();
    const r = lay.cabinHalfTop * 0.88;
    const len = ketch ? 1.18 : 0.74;
    const xc = lay.cabinAftX + 0.22 - len * 0.5;
    const yBase = lay.roofEdgeAt(lay.cabinAftX) + 0.02;
    const arch = kit.geom(new THREE.CylinderGeometry(r, r, len, 28, 1, true, Math.PI, Math.PI));
    arch.rotateZ(-Math.PI / 2);
    const hood = ketch
      ? kit.mat(new THREE.MeshStandardMaterial({ color: '#E2DAC6', side: THREE.DoubleSide, roughness: 0.87 }))
      : mats.canvas;
    const dodger = kit.mesh(arch, hood, dodgerGroup);
    dodger.scale.set(1, 0.62, 1);
    dodger.position.set(xc, yBase, 0);
    // Forward window panel (half-ellipse)
    const win = new THREE.Shape();
    win.absellipse(0, 0, r * 0.82, r * 0.62 * 0.78, 0, Math.PI, false, 0);
    win.closePath();
    const wg = kit.geom(new THREE.ShapeGeometry(win, 16));
    wg.rotateY(Math.PI / 2);
    const winMesh = kit.mesh(wg, mats.glass, dodgerGroup, false);
    winMesh.position.set(xc + len / 2 + 0.002, yBase + 0.01, 0);
    // Stainless frame bows
    [-len / 2, 0, len / 2].forEach((dx) => {
      const bowG = kit.geom(new THREE.TorusGeometry(r + 0.01, 0.012, 6, 32, Math.PI));
      bowG.rotateY(Math.PI / 2);
      const bow = kit.mesh(bowG, mats.stainless, dodgerGroup);
      bow.scale.set(1, 0.62, 1);
      bow.position.set(xc + dx, yBase, 0);
    });
    // Stainless return legs land on the side decks. The clear side curtains
    // are tensioned between them, leaving the aft end open to the helm.
    const vinyl = kit.mat(
      new THREE.MeshPhysicalMaterial({
        color: ketch ? '#bdd8db' : '#86b4bd',
        transparent: true,
        opacity: 0.27,
        side: THREE.DoubleSide,
        depthWrite: false,
        roughness: 0.17,
        clearcoat: 1,
      }),
    );
    for (const sign of [-1, 1]) {
      const rail = v3(xc - len * 0.5, yBase, sign * r);
      const foot = v3(
        xc - len * 0.5 - 0.16,
        deckAt(xc - len * 0.5 - 0.16, sign * (r + 0.09)),
        sign * (r + 0.09),
      );
      const front = v3(lay.cabinAftX - 0.014, yBase - 0.01, sign * r);
      const base = v3(
        lay.cabinAftX - 0.014,
        deckAt(lay.cabinAftX - 0.014, sign * (r + 0.09)),
        sign * (r + 0.09),
      );
      kit.rod(foot, rail, 0.013, mats.stainless, dodgerGroup);
      kit.rod(foot, front, 0.011, mats.stainless, dodgerGroup);
      kit.rod(base, front, 0.016, hood, dodgerGroup);
      kit.rod(foot, base, 0.019, hood, dodgerGroup);
      kit.rod(rail, front, 0.014, hood, dodgerGroup);
      kit.rod(foot, foot.clone().add(v3(0, 0.026, 0)), 0.033, mats.stainless, dodgerGroup);
      kit.mesh(
        kit.geom(
          loft([
            [foot, rail],
            [base, front],
          ]),
        ),
        vinyl,
        dodgerGroup,
        false,
      );
    }
    deckGroup.add(dodgerGroup);
    tagStbd(dodgerGroup);
  }

  const cutSide = new THREE.Group();
  cutSide.name = 'removable-deck';
  for (const obj of starboardCutawayParts) cutSide.add(obj);
  deckGroup.add(cutSide);
  kit.batchStatic(deckGroup, [cutSide]);
  kit.batchStatic(cutSide);
  return {
    deckGroup,
    layout: lay,
    setCutaway(enabled: boolean) {
      cutSide.visible = !enabled;
    },
  };
}
