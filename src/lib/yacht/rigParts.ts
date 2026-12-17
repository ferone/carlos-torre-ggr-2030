import * as THREE from 'three';
import {
  deckHeightAt,
  drivetrainLayout,
  hullDims,
  hullSectionAt,
  keelAftX,
  keelBottomAt,
  rudderStockX,
  sheerHalfWidthAt,
} from './hull';
import type { DeckLayout } from './deckParts';
import type { HardwareAssembly } from './hardwareParts';
import { type YachtKit, placeRod, v3 } from './kit';
import { AnimatedSail, computeSailPlanarFrame } from './sails';
import { createDacronBumpTexture, createEnsignTexture, createPlainDacronTexture } from './textures';
import type { SailBrandingMeta, SailTriangleUV } from './types';

export interface YachtAnimateInput {
  time: number;
  /** Mainsail sheet angle off the centreline (rad). */
  trim: number;
  jibTrim: number;
  twist: number;
  flutter: number;
  luff: number;
  power: number;
  /** 0..1 sail hoist/unfurl. */
  hoist: number;
  /** 0..1 change from full canvas to the heavy-weather sail plan. */
  reef: number;
  /** -1 = sails to port. */
  lee: number;
  /** Rudder angle (rad, rotation about the stock). */
  rudder: number;
  /** Direction the apparent wind blows toward, as a rotation.y for objects streaming along -X. */
  apparentWind: number;
  gust: number;
  /** Cumulative distance sailed through the water (m), drives freewheeling propeller autorotation. */
  travel: number;
  /** Sheets are hidden while the blueprint is exploded. */
  showSheets: boolean;
}

export interface SteeringParts {
  underwater: THREE.Group;
  tiller: THREE.Group;
  vane: THREE.Group;
}

export interface RigAssembly {
  rigGroup: THREE.Group;
  sailsGroup: THREE.Group;
  steeringGroup: THREE.Group;
  steeringParts: SteeringParts;
  mainSailStbdMat: THREE.MeshStandardMaterial;
  mainSailPortMat: THREE.MeshStandardMaterial;
  genoaStbdMat: THREE.MeshStandardMaterial;
  genoaPortMat: THREE.MeshStandardMaterial;
  mainSailMeta: SailBrandingMeta;
  genoaMeta: SailBrandingMeta;
  animate(input: YachtAnimateInput): void;
}

function buildSteering(kit: YachtKit, lay: DeckLayout) {
  const { model, mats } = kit;
  const isCG = model === 'cape-george-36';
  const L = hullDims(model).length;
  const kAftX = keelAftX(model);
  const stockX = rudderStockX(model);
  const steeringGroup = new THREE.Group();
  steeringGroup.name = 'steering';
  const antifoul = kit.mat(new THREE.MeshStandardMaterial({ color: '#4A1218', roughness: 0.75 }));

  // ── Underwater: full-depth keel-hung rudder on its sternpost, bronze heel shoe, 3-blade prop in aperture ──
  const underwater = new THREE.Group();
  const rudderPivot = new THREE.Group();
  rudderPivot.position.set(stockX, 0, 0);
  const chordTop = Math.min(0.68, stockX + L / 2 - 0.09);
  const chordBot = 0.56;
  // Sample keel depth where the full keel has reached full draft (forward of the sternpost taper)
  const yBot = keelBottomAt(model, kAftX + 0.51) + 0.065;
  const topAt = (dx: number) => keelBottomAt(model, stockX + dx) + 0.05;
  const s = new THREE.Shape();
  s.moveTo(0, topAt(0));
  for (let k = 1; k <= 6; k++) {
    const dx = (-chordTop * k) / 6;
    s.lineTo(dx, topAt(dx));
  }
  s.lineTo(-chordBot - 0.04, yBot + 0.25);
  s.quadraticCurveTo(-chordBot - 0.02, yBot, -chordBot + 0.2, yBot);
  s.lineTo(0, yBot);
  s.closePath();
  const rudderGeom = kit.geom(
    new THREE.ExtrudeGeometry(s, {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.02,
      bevelSegments: 3,
      curveSegments: 8,
    }),
  );
  rudderGeom.translate(0, 0, -0.025);
  kit.mesh(rudderGeom, antifoul, rudderPivot);
  // Rudder stock / post + 3 bronze pintles
  kit.rod(v3(0, yBot - 0.04, 0), v3(0, topAt(0) + 0.08, 0), 0.036, mats.bronze, rudderPivot);
  [0.2, 0.52, 0.84].forEach((f) => {
    const y = THREE.MathUtils.lerp(topAt(0), yBot, f);
    const p = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 10)), mats.bronze, rudderPivot);
    p.position.set(0.012, y, 0);
  });
  underwater.add(rudderPivot);
  // Heavy bronze heel shoe bridging from keel foot aft under the rudder heel
  kit.rod(
    v3(kAftX + 0.32, yBot - 0.05, 0),
    v3(stockX - 0.08, yBot - 0.05, 0),
    0.034,
    mats.bronze,
    underwater,
  );

  // The aft deadwood follows the trailing edge above and below the
  // propeller aperture. The pintles bear against this fixed sternpost.
  const aperture = drivetrainLayout(model).propPos;
  const postShape = new THREE.Shape();
  const postTop = topAt(0);
  postShape.moveTo(stockX + 0.043, postTop);
  postShape.lineTo(stockX + 0.043, aperture.y + 0.325);
  postShape.lineTo(kAftX + 0.055, aperture.y + 0.325);
  postShape.lineTo(kAftX + 0.055, aperture.y - 0.325);
  postShape.lineTo(stockX + 0.043, aperture.y - 0.325);
  postShape.lineTo(stockX + 0.043, yBot - 0.03);
  postShape.lineTo(kAftX + 0.5, yBot - 0.03);
  postShape.lineTo(kAftX + 0.5, keelBottomAt(model, stockX) + 0.06);
  postShape.closePath();
  const post = kit.geom(
    new THREE.ExtrudeGeometry(postShape, {
      depth: 0.085,
      bevelSegments: 2,
      bevelSize: 0.012,
      bevelThickness: 0.012,
    }),
  );
  post.translate(0, 0, -0.0425);
  kit.mesh(post, antifoul, underwater);
  // Horizontal 3-blade bronze propeller tucked cleanly inside the keel-rudder aperture, coaxial with the level tail shaft!
  const drive = drivetrainLayout(model);
  const propAxisGroup = new THREE.Group();
  propAxisGroup.position.copy(drive.propPos);
  propAxisGroup.rotation.z = drive.shaftAngle; // 0 rad — strictly horizontal helix!
  const prop = new THREE.Group();
  const hub = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.048, 0.064, 0.16, 12)), mats.bronze, prop);
  hub.rotation.z = Math.PI / 2;
  // Streamlined bronze propeller spinner nut on aft end of hub
  const nut = kit.mesh(kit.geom(new THREE.ConeGeometry(0.048, 0.07, 12)), mats.bronze, prop);
  nut.rotation.z = Math.PI / 2;
  nut.position.x = -0.115;
  const bladeGeom = kit.geom(new THREE.SphereGeometry(1, 12, 8));
  for (let b = 0; b < 3; b++) {
    const a = (b * Math.PI * 2) / 3;
    const blade = kit.mesh(bladeGeom, mats.bronze, prop);
    blade.scale.set(0.02, 0.16, 0.075);
    blade.position.set(0, Math.cos(a) * 0.15, Math.sin(a) * 0.15);
    blade.rotation.x = a;
    blade.rotation.y = 0.5;
  }
  propAxisGroup.add(prop);
  underwater.add(propAxisGroup);
  // Horizontal external stern-tube shaft running strictly level from keel deadwood exit straight into the propeller hub
  kit.rod(drive.sternExit, drive.propPos, 0.024, mats.stainless, underwater);
  // Horizontal bronze stern-tube bearing boss where the level tail shaft exits the keel sternpost
  const boss = kit.mesh(
    kit.geom(new THREE.CylinderGeometry(0.045, 0.052, 0.09, 12)),
    mats.bronze,
    underwater,
  );
  boss.position.copy(drive.sternExit);
  boss.rotation.z = Math.PI / 2;
  steeringGroup.add(underwater);

  // ── Helm: Curved teak tiller on Cape George 36 Cutter; spoked wheel pedestal on Endurance 35 Ketch ──
  const tiller = new THREE.Group();
  let wheelSpokes: THREE.Group | null = null;
  if (isCG) {
    const headY = deckHeightAt(model, stockX, 0);
    tiller.position.set(stockX, headY + 0.1, 0);
    const head = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.065, 0.075, 0.22, 16)), mats.bronze, tiller);
    head.position.y = -0.05;
    kit.tube(
      [v3(0, 0.03, 0), v3(0.45, 0.12, 0), v3(0.95, 0.2, 0), v3(1.35, 0.2, 0)],
      0.032,
      mats.teak,
      tiller,
      24,
      8,
    );
  } else {
    // Classic Endurance 35 Ketch cockpit binnacle pedestal + grounded stainless guard + spoked teak & bronze helm wheel
    const pedX = lay.cockpitAftX + 0.44;
    const pedY = lay.soleY;
    tiller.position.set(pedX, pedY, 0);
    const colH = 0.8;
    // Pedestal base flange bolted to cockpit sole + tapered column + bronze compass binnacle
    kit.mesh(
      kit.geom(new THREE.CylinderGeometry(0.125, 0.135, 0.03, 18)),
      mats.stainless,
      tiller,
    ).position.y = 0.015;
    const col = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.072, 0.095, colH, 16)), mats.gelcoat, tiller);
    col.position.y = colH * 0.5;
    const binnacleCollar = kit.mesh(
      kit.geom(new THREE.CylinderGeometry(0.088, 0.082, 0.06, 16)),
      mats.bronze,
      tiller,
    );
    binnacleCollar.position.y = colH + 0.02;
    const binnacle = kit.mesh(
      kit.geom(new THREE.SphereGeometry(0.085, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
      mats.bronze,
      tiller,
    );
    binnacle.position.y = colH + 0.045;

    // Grounded stainless steel binnacle guard (continuous U-arch bolted down to cockpit sole + brace to pedestal)
    const gx = 0.09;
    const gz = 0.155;
    const gTopStraight = colH + 0.05;
    const guardPts: THREE.Vector3[] = [v3(gx, 0.01, -gz), v3(gx, 0.42, -gz), v3(gx, gTopStraight, -gz)];
    for (let k = 1; k < 12; k++) {
      const a = Math.PI - (Math.PI * k) / 12; // pi -> 0 (port to starboard over compass)
      guardPts.push(v3(gx, gTopStraight + Math.sin(a) * gz, Math.cos(a) * gz));
    }
    guardPts.push(v3(gx, gTopStraight, gz), v3(gx, 0.42, gz), v3(gx, 0.01, gz));
    kit.tube(guardPts, 0.014, mats.stainless, tiller, 48, 8);
    // Sole mounting flanges + horizontal pedestal brace clamps
    ([-1, 1] as const).forEach((sg) => {
      const fl = kit.mesh(
        kit.geom(new THREE.CylinderGeometry(0.032, 0.036, 0.02, 12)),
        mats.stainless,
        tiller,
      );
      fl.position.set(gx, 0.01, sg * gz);
      kit.rod(v3(0, colH - 0.08, sg * 0.065), v3(gx, colH - 0.08, sg * gz), 0.011, mats.stainless, tiller);
    });

    // Spoked helm wheel facing aft toward helmsman (clears shortened side benches completely)
    wheelSpokes = new THREE.Group();
    wheelSpokes.position.set(-0.11, colH - 0.1, 0);
    const wheelR = 0.32;
    const rimG = kit.geom(new THREE.TorusGeometry(wheelR, 0.019, 10, 32));
    rimG.rotateY(Math.PI / 2);
    kit.mesh(rimG, mats.teak, wheelSpokes);
    const hubW = kit.mesh(
      kit.geom(new THREE.CylinderGeometry(0.045, 0.045, 0.09, 14)),
      mats.bronze,
      wheelSpokes,
    );
    hubW.rotation.z = Math.PI / 2;
    for (let sp = 0; sp < 6; sp++) {
      const ang = (sp * Math.PI) / 3;
      const spoke = kit.mesh(
        kit.geom(new THREE.CylinderGeometry(0.01, 0.013, wheelR + 0.06, 8)),
        mats.teak,
        wheelSpokes,
      );
      spoke.position.set(0, Math.cos(ang) * (wheelR * 0.5 + 0.02), Math.sin(ang) * (wheelR * 0.5 + 0.02));
      spoke.rotation.x = ang;
    }
    tiller.add(wheelSpokes);
  }
  steeringGroup.add(tiller);

  // ── Hydrovane self-steering, hung 0.32 m off the transom ──
  const vane = new THREE.Group();
  const vx = -L / 2 - 0.32;
  vane.position.set(vx, 0, 0);
  kit.rod(v3(0, -0.4, 0), v3(0, 1.6, 0), 0.03, mats.stainless, vane);
  kit.box(0.16, 0.2, 0.16, mats.stainless, vane, 0, 1.05, 0);
  const auxRudder = new THREE.Shape();
  auxRudder.moveTo(0, 0);
  auxRudder.lineTo(-0.34, 0);
  auxRudder.lineTo(-0.3, -0.9);
  auxRudder.lineTo(0, -0.9);
  auxRudder.closePath();
  const auxGeom = kit.geom(
    new THREE.ExtrudeGeometry(auxRudder, {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 1,
    }),
  );
  auxGeom.translate(0, -0.38, -0.015);
  const aux = kit.mesh(auxGeom, mats.black, vane);
  const vanePivot = new THREE.Group();
  vanePivot.position.set(0, 1.62, 0);
  const paddleShape = new THREE.Shape();
  paddleShape.moveTo(0, 0);
  paddleShape.lineTo(-0.34, 0.05);
  paddleShape.lineTo(-0.34, 0.78);
  paddleShape.lineTo(-0.05, 0.86);
  paddleShape.closePath();
  const paddleGeom = kit.geom(new THREE.ExtrudeGeometry(paddleShape, { depth: 0.012, bevelEnabled: false }));
  paddleGeom.translate(0.02, 0, -0.006);
  kit.mesh(paddleGeom, mats.orange, vanePivot);
  vane.add(vanePivot);
  // brackets to the stern
  [0.32, 0.8].forEach((y) => {
    const sec = hullSectionAt(model, 0.012);
    ([1, -1] as const).forEach((sg) =>
      kit.rod(v3(sec.x - vx, y, sg * 0.05), v3(0, y, 0), 0.016, mats.stainless, vane),
    );
  });
  steeringGroup.add(vane);

  return {
    steeringGroup,
    parts: { underwater, tiller, vane } as SteeringParts,
    rudderPivot,
    prop,
    wheelSpokes,
    vanePivot,
    aux,
  };
}

export interface SailTextureBuilders {
  main: (triUV: SailTriangleUV) => THREE.Texture;
  genoa: (triUV: SailTriangleUV) => THREE.Texture;
}

export function buildRigAssembly(
  kit: YachtKit,
  lay: DeckLayout,
  hw: HardwareAssembly,
  sailTextures: SailTextureBuilders,
): RigAssembly {
  const { model, mats } = kit;
  const L = hullDims(model).length;
  const isCG = model === 'cape-george-36';
  const deckAt = (x: number, z: number) => deckHeightAt(model, x, z);
  const steer = buildSteering(kit, lay);

  const rigGroup = new THREE.Group();
  rigGroup.name = 'rig';

  // ── Main mast, deck-stepped on the coachroof ──
  const design = hullDims(model);
  const mastX = design.mastX;
  const baseY = lay.roofAt(mastX, 0);
  const topY = design.airDraft - 0.17;
  const mastH = topY - baseY;
  const mast = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.058, 0.088, mastH, 18)), mats.spar, rigGroup);
  mast.scale.set(1.3, 1, 1);
  mast.position.set(mastX, baseY + mastH / 2, 0);
  kit.box(0.3, 0.08, 0.24, mats.bronze, rigGroup, mastX, baseY + 0.04, 0);
  kit.box(0.14, 0.12, 0.1, mats.spar, rigGroup, mastX, topY + 0.04, 0);

  // Double spreaders, swept slightly aft
  const levels = [0.4, 0.7].map((f) => baseY + mastH * f);
  const spans = [1.0, 0.72];
  const tips: THREE.Vector3[][] = levels.map((y, i) =>
    ([1, -1] as const).map((sg) => v3(mastX - 0.12, y, sg * spans[i])),
  );
  levels.forEach((y, i) =>
    ([0, 1] as const).forEach((k) =>
      kit.rod(v3(mastX, y, 0), tips[i][k], 0.03 - i * 0.004, mats.spar, rigGroup),
    ),
  );

  // Chainplates + turnbuckles, then shrouds routed over the spreader tips
  const chain = (x: number, sg: number) => {
    const z = sg * (sheerHalfWidthAt(model, x) - 0.05);
    const p = v3(x, deckAt(x, z) + 0.02, z);
    const sec = hullSectionAt(model, x / L + 0.5);
    kit.box(0.05, 0.34, 0.014, mats.stainless, rigGroup, x, sec.sheerY - 0.1, sg * (sec.point(1)[1] + 0.008));
    return p;
  };
  const shroud = (pts: THREE.Vector3[], r: number) => {
    for (let k = 0; k < pts.length - 2; k++) kit.rod(pts[k], pts[k + 1], r, mats.wire, rigGroup);
    // turnbuckle on the last leg
    const a = pts[pts.length - 2];
    const b = pts[pts.length - 1];
    const tb = b.clone().addScaledVector(a.clone().sub(b).normalize(), 0.24);
    kit.rod(a, tb, r, mats.wire, rigGroup);
    kit.rod(tb, b, r * 1.9, mats.bronze, rigGroup);
  };
  ([1, -1] as const).forEach((sg, si) => {
    const cap = chain(mastX - 0.12, sg);
    shroud([v3(mastX, topY - 0.15, 0), tips[1][si], tips[0][si], cap], 0.0085);
    const fwd = chain(mastX + 0.42, sg);
    const aft = chain(mastX - 0.62, sg);
    shroud([v3(mastX, levels[0], 0), fwd], 0.008);
    shroud([v3(mastX, levels[0], 0), aft], 0.008);
  });

  // Bowsprit, bobstay, whisker stays, headstays
  const bow = hullSectionAt(model, 1);
  const spritOutboard = design.sprit;
  const spritRoot = v3(bow.x - 0.76, deckAt(bow.x - 0.76, 0) + 0.12, 0);
  const spritTip = v3(bow.x + spritOutboard, bow.sheerY + 0.16, 0);
  kit.rod(spritRoot, spritTip, isCG ? 0.072 : 0.064, mats.teak, rigGroup);
  // Bronze gammon iron at stemhead + tip band
  kit.box(0.14, 0.16, 0.18, mats.bronze, rigGroup, bow.x - 0.02, bow.sheerY + 0.12, 0);
  kit.box(0.12, 0.1, 0.14, mats.bronze, rigGroup, spritTip.x, spritTip.y, 0);
  kit.rod(spritTip, v3(bow.x - (isCG ? 0.62 : 1.25), 0.15, 0), 0.012, mats.wire, rigGroup);
  ([1, -1] as const).forEach((sg) => {
    const sec = hullSectionAt(model, 0.95);
    kit.rod(
      spritTip,
      v3(sec.x, sec.sheerY - 0.05, sg * (sec.point(1)[1] + 0.01)),
      0.008,
      mats.wire,
      rigGroup,
    );
  });
  const forestayTop = v3(mastX + 0.06, topY - 0.25, 0);
  kit.rod(forestayTop, spritTip, 0.009, mats.wire, rigGroup);
  const cutterTop = v3(mastX + 0.06, baseY + mastH * 0.72, 0);
  const cutterFoot = v3(L / 2 - 1.25, deckAt(L / 2 - 1.25, 0) + 0.06, 0);
  kit.rod(cutterTop, cutterFoot, 0.0085, mats.wire, rigGroup);

  // Mizzen (Endurance 35 Ketch: stepped aft of cockpit & FORWARD of rudder stock) or backstay (Cape George 36 Cutter)
  const stern = hullSectionAt(model, 0.004);
  let mizzen: { x: number; base: number; top: number; boomY: number; boomLen: number } | null = null;
  let ensignAnchor: THREE.Vector3;
  if (!isCG) {
    // Ketch mizzen steps aft of the cockpit, forward of the rudder stock.
    const mx = lay.cockpitAftX - 0.15;
    const mBase = deckAt(mx, 0);
    const mH = 7.3;
    // Mizzen boom ends inboard of the transom.
    const mBoomLen = Math.max(1.52, mx - stern.x - 0.14);
    mizzen = { x: mx, base: mBase, top: mBase + mH, boomY: mBase + 1.38, boomLen: mBoomLen };
    const mm = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.042, 0.064, mH, 14)), mats.spar, rigGroup);
    mm.scale.set(1.25, 1, 1);
    mm.position.set(mx, mBase + mH / 2, 0);
    kit.box(0.22, 0.06, 0.18, mats.bronze, rigGroup, mx, mBase + 0.03, 0);
    const mTips = ([1, -1] as const).map((sg) => v3(mx - 0.06, mBase + mH * 0.55, sg * 0.58));
    mTips.forEach((t) => kit.rod(v3(mx, t.y, 0), t, 0.02, mats.spar, rigGroup));
    ([1, -1] as const).forEach((sg, si) => {
      const z = sg * (sheerHalfWidthAt(model, mx - 0.06) - 0.05);
      shroud([v3(mx, mBase + mH - 0.1, 0), mTips[si], v3(mx - 0.06, deckAt(mx - 0.06, z) + 0.02, z)], 0.007);
      const zFwd = sg * (sheerHalfWidthAt(model, mx + 0.35) - 0.06);
      shroud([v3(mx, mBase + mH * 0.55, 0), v3(mx + 0.35, deckAt(mx + 0.35, zFwd) + 0.02, zFwd)], 0.0065);
      kit.rod(
        v3(mx, mBase + mH - 0.05, 0),
        v3(stern.x + 0.12, stern.sheerY + 0.04, sg * 0.16),
        0.007,
        mats.wire,
        rigGroup,
      );
    });
    // Triatic stay linking main masthead to mizzen masthead
    kit.rod(v3(mastX - 0.05, topY - 0.1, 0), v3(mx + 0.04, mBase + mH - 0.05, 0), 0.007, mats.wire, rigGroup);
    // Tie Spanish ensign directly onto the starboard mizzen backstay wire (no stern flagstaff)
    const mBackBot = v3(stern.x + 0.12, stern.sheerY + 0.04, 0.16);
    const mBackTop = v3(mx, mBase + mH - 0.05, 0);
    ensignAnchor = mBackBot.clone().lerp(mBackTop, 0.34);
  } else {
    const backTop = v3(mastX - 0.06, topY - 0.05, 0);
    const backBot = v3(stern.x + 0.06, stern.sheerY + 0.05, 0);
    kit.rod(backTop, backBot, 0.009, mats.wire, rigGroup);
    // Tie Spanish ensign directly onto the main backstay wire (classic offshore ocean setup, no stick)
    ensignAnchor = backBot.clone().lerp(backTop, 0.22);
  }

  // Animated Spanish ensign seized directly onto the backstay wire
  const ensignTex = kit.tex(createEnsignTexture());
  const ensignMat = kit.mat(
    new THREE.MeshStandardMaterial({ map: ensignTex, roughness: 0.8, side: THREE.DoubleSide }),
  );
  const ensignGeom = kit.geom(new THREE.PlaneGeometry(0.46, 0.3, 12, 4));
  ensignGeom.translate(-0.23, 0, 0);
  const ensignBase = Float32Array.from(ensignGeom.attributes.position.array as Float32Array);
  const ensignMesh = new THREE.Mesh(ensignGeom, ensignMat);
  ensignMesh.castShadow = true;
  const ensignPivot = new THREE.Group();
  ensignPivot.position.copy(ensignAnchor);
  ensignPivot.add(ensignMesh);
  // Two stainless halyard shackles/seizings clamping the hoist onto the backstay wire
  ([-0.13, 0.13] as const).forEach((dy) => {
    const seizing = kit.mesh(
      kit.geom(new THREE.CylinderGeometry(0.015, 0.015, 0.024, 10)),
      mats.stainless,
      ensignPivot,
      false,
    );
    seizing.position.set(0, dy, 0);
  });
  rigGroup.add(ensignPivot);

  // Mast-base bronze turning blocks for halyards & boom-led mainsheet
  const mastBasePort = v3(mastX - 0.08, baseY + 0.055, -0.14);
  const mastBaseStbd = v3(mastX - 0.08, baseY + 0.055, 0.14);
  ([mastBasePort, mastBaseStbd] as const).forEach((p) => {
    kit.box(0.08, 0.05, 0.05, mats.bronze, rigGroup, p.x, p.y, p.z);
  });

  // Masthead: windex + tricolour
  const windex = new THREE.Group();
  windex.position.set(mastX, topY + 0.1, 0);
  kit.rod(v3(0, 0, 0), v3(0, 0.32, 0), 0.006, mats.stainless, windex);
  const arrow = kit.box(0.42, 0.012, 0.012, mats.black, windex, 0.06, 0.32, 0);
  arrow.castShadow = false;
  kit.box(0.08, 0.06, 0.004, mats.orange, windex, -0.12, 0.34, 0);
  rigGroup.add(windex);
  kit.box(0.06, 0.07, 0.06, mats.navWhite, rigGroup, mastX + 0.05, topY + 0.13, 0);

  kit.batchStatic(rigGroup, [ensignPivot, windex]);
  // ── Main boom on a gooseneck pivot (swings with the sheet) ──
  const boomLen = design.boom;
  const boomY = baseY + (isCG ? 0.75 : 0.89);
  const boomPivot = new THREE.Group();
  boomPivot.position.set(mastX - 0.12, boomY, 0);
  const boomGeom = kit.geom(new THREE.CylinderGeometry(0.05, 0.065, boomLen, 14));
  boomGeom.rotateZ(Math.PI / 2);
  const boom = kit.mesh(boomGeom, mats.spar, boomPivot);
  boom.scale.set(1, 1.35, 1);
  boom.position.x = -boomLen / 2;
  kit.rod(v3(0.05, baseY + 0.12 - boomY, 0), v3(-1.15, -0.03, 0), 0.022, mats.stainless, boomPivot);
  kit.box(0.12, 0.08, 0.08, mats.stainless, boomPivot, -boomLen + 0.06, -0.08, 0);
  rigGroup.add(boomPivot);
  const toppingLift = new THREE.Mesh(kit.geom(new THREE.CylinderGeometry(1, 1, 1, 5)), mats.wire);
  rigGroup.add(toppingLift);

  let mizzenPivot: THREE.Group | null = null;
  if (mizzen) {
    mizzenPivot = new THREE.Group();
    mizzenPivot.position.set(mizzen.x - 0.07, mizzen.boomY, 0);
    const mg = kit.geom(new THREE.CylinderGeometry(0.038, 0.048, mizzen.boomLen, 12));
    mg.rotateZ(Math.PI / 2);
    const mb = kit.mesh(mg, mats.spar, mizzenPivot);
    mb.position.x = -mizzen.boomLen / 2;
    rigGroup.add(mizzenPivot);
  }

  // ── Sails (Isotropic 1:1 Planar UVs on both Mainsail and Yankee Genoa) ──
  const sailsGroup = new THREE.Group();
  sailsGroup.name = 'sails';
  const dacronBump = kit.tex(createDacronBumpTexture());
  const plainDacronTex = kit.tex(createPlainDacronTexture());

  const mainX = mastX - 0.12;
  const mainTack = v3(mainX, boomY + 0.07, 0);
  const mainHead = v3(mainX, topY - 0.35, 0);
  const mainClew = v3(mainX - boomLen + 0.14, boomY + 0.1, 0);

  const yankeeTack = spritTip.clone().lerp(forestayTop, 0.06);
  const yankeeHead = spritTip.clone().lerp(forestayTop, 0.95);
  const yankeeClew = v3(mastX + 0.66, isCG ? 3.8 : 2.9, 0);

  const mainSailMeta: SailBrandingMeta = {
    stbdTri: computeSailPlanarFrame(mainTack, mainHead, mainClew, 'starboard').triUV,
    portTri: computeSailPlanarFrame(mainTack, mainHead, mainClew, 'port').triUV,
  };
  const genoaMeta: SailBrandingMeta = {
    stbdTri: computeSailPlanarFrame(yankeeTack, yankeeHead, yankeeClew, 'starboard').triUV,
    portTri: computeSailPlanarFrame(yankeeTack, yankeeHead, yankeeClew, 'port').triUV,
  };

  const makeSailMat = (map: THREE.Texture) =>
    kit.mat(
      new THREE.MeshStandardMaterial({
        map: kit.tex(map),
        bumpMap: dacronBump,
        bumpScale: 0.014,
        roughness: 0.74,
        metalness: 0.02,
        side: THREE.FrontSide,
      }),
    );

  const mainSailStbdMat = makeSailMat(sailTextures.main(mainSailMeta.stbdTri));
  const mainSailPortMat = makeSailMat(sailTextures.main(mainSailMeta.portTri));
  const genoaStbdMat = makeSailMat(sailTextures.genoa(genoaMeta.stbdTri));
  const genoaPortMat = makeSailMat(sailTextures.genoa(genoaMeta.portTri));

  const clothMat = kit.mat(
    new THREE.MeshStandardMaterial({
      map: plainDacronTex,
      bumpMap: dacronBump,
      bumpScale: 0.012,
      roughness: 0.78,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );

  const sails: Array<{ sail: AnimatedSail; jib: boolean }> = [];
  const addSail = (sail: AnimatedSail, jib: boolean) => {
    sail.meshes.forEach((m) => sailsGroup.add(m));
    sail.geometries.forEach((g) => kit.geom(g));
    sails.push({ sail, jib });
    return sail;
  };
  const main = addSail(
    new AnimatedSail({
      kind: 'boom',
      tack: mainTack,
      head: mainHead,
      clew: mainClew,
      camber: 0.1,
      roach: 0.08,
      faces: 'branded',
      material: { starboard: mainSailStbdMat, port: mainSailPortMat },
    }),
    false,
  );
  const yankee = addSail(
    new AnimatedSail({
      kind: 'stay',
      tack: yankeeTack,
      head: yankeeHead,
      clew: yankeeClew,
      camber: 0.11,
      faces: 'branded',
      material: { starboard: genoaStbdMat, port: genoaPortMat },
    }),
    true,
  );
  const staysail = addSail(
    new AnimatedSail({
      kind: 'stay',
      tack: cutterFoot.clone().lerp(cutterTop, 0.05),
      head: cutterFoot.clone().lerp(cutterTop, 0.93),
      clew: v3(mastX + 0.45, lay.roofAt(mastX + 0.45, 0) + 0.32, 0),
      camber: 0.1,
      faces: 'double',
      material: clothMat,
    }),
    true,
  );
  let mizzenSail: AnimatedSail | null = null;
  if (mizzen) {
    mizzenSail = addSail(
      new AnimatedSail({
        kind: 'boom',
        tack: v3(mizzen.x - 0.07, mizzen.boomY + 0.06, 0),
        head: v3(mizzen.x - 0.07, mizzen.top - 0.25, 0),
        clew: v3(mizzen.x - 0.07 - mizzen.boomLen + 0.1, mizzen.boomY + 0.08, 0),
        camber: 0.09,
        roach: 0.05,
        faces: 'double',
        material: clothMat,
      }),
      false,
    );
  }

  // ── Running rigging (dynamic): realistic multi-leg sheets to all 4 cockpit winches + coachroof halyard/mainsheet winches ──
  const lineGeom = kit.geom(new THREE.CylinderGeometry(1, 1, 1, 5));
  const runningLines: THREE.Object3D[] = [];
  // The numerous sheet segments have just two rope materials. The individual
  // transforms stay dynamic while WebGL draws all segments of a colour at once.
  const ropes = new Map<THREE.Material, THREE.Object3D[]>();
  const mkChain = (count: number, m: THREE.Material) => {
    const group = Array.from({ length: count }, () => new THREE.Object3D());
    ropes.set(m, [...(ropes.get(m) ?? []), ...group]);
    return group;
  };

  // Bronze mainsheet blocks (4:1 purchase): upper double block at boom end + lower sliding traveller car block
  const boomBlock = kit.box(0.08, 0.09, 0.06, mats.bronze, sailsGroup);
  const travCarBlock = kit.box(0.09, 0.075, 0.07, mats.bronze, sailsGroup);
  runningLines.push(boomBlock, travCarBlock);

  const mainsheetFalls = mkChain(4, mats.rope); // 4-part tackle between boom block & traveller car
  const mainsheetTail = mkChain(5, mats.rope); // Boom end -> gooseneck -> mast base stbd -> organizer -> clutch -> stbd coachroof winch
  const mainHalyard = mkChain(4, mats.rope); // Mast head -> mast base port -> organizer -> clutch -> port coachroof winch

  // Yankee / Genoa working (lee) + lazy (windward) sheets -> BOTH Primary (forward) deck-mounted winches -> over coaming into cockpit
  const yankeeWorkLegs = mkChain(5, mats.ropeRed);
  const yankeeLazyLegs = mkChain(8, mats.ropeRed);

  // Cutter Staysail working (lee) + lazy (windward) sheets -> BOTH Secondary (aft) deck-mounted winches -> over coaming into cockpit
  const staysailWorkLegs = mkChain(5, mats.rope);
  const staysailLazyLegs = mkChain(6, mats.rope);

  // Endurance 35 Ketch: 2:1 mizzen sheet tackle + forward lead under mizzen boom to mizzen mast-base cleat
  const mizzenSheetLegs = mizzen ? mkChain(3, mats.rope) : null;

  const instances = [...ropes].map(([material, segments]) => {
    const batch = new THREE.InstancedMesh(lineGeom, material, segments.length);
    batch.frustumCulled = false;
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    sailsGroup.add(batch);
    runningLines.push(batch);
    return { batch, segments };
  });
  const placePolyline = (segments: THREE.Object3D[], pts: THREE.Vector3[], radius: number) => {
    for (let i = 0; i < segments.length; i++) {
      placeRod(segments[i], pts[i], pts[i + 1], radius);
    }
  };

  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();
  const tmpGoose = new THREE.Vector3();
  const tmpTrav = new THREE.Vector3();
  const tmpLazyBow1 = new THREE.Vector3();
  const tmpLazyBow2 = new THREE.Vector3();
  const tmpLazySide = new THREE.Vector3();
  const tmpStayLazy = new THREE.Vector3();
  const tmpFallTop = new THREE.Vector3();
  const tmpFallBot = new THREE.Vector3();
  const tmpMizA = new THREE.Vector3();
  const tmpMizB = new THREE.Vector3();
  const tmpMizCleat = new THREE.Vector3();
  const boomEndLocal = v3(-boomLen + 0.08, -0.06, 0);
  const boomGooseLocal = v3(-0.06, -0.08, 0);
  const ensignPos = ensignGeom.attributes.position as THREE.BufferAttribute;
  const ensignArr = ensignPos.array as Float32Array;
  const rt = hw.routing;

  return {
    rigGroup,
    sailsGroup,
    steeringGroup: steer.steeringGroup,
    steeringParts: steer.parts,
    mainSailStbdMat,
    mainSailPortMat,
    genoaStbdMat,
    genoaPortMat,
    mainSailMeta,
    genoaMeta,
    animate(f) {
      const lee = f.lee < 0 ? -1 : 1;
      boomPivot.rotation.y = lee * f.trim;
      boomPivot.updateMatrix();
      main.update({
        reef: 0.26 * f.reef,
        time: f.time,
        trim: f.trim,
        twist: f.twist,
        lee,
        flutter: f.flutter,
        luff: f.luff,
        power: f.power,
        hoist: THREE.MathUtils.smoothstep(f.hoist, 0, 0.82),
      });
      yankee.update({
        time: f.time + 0.37,
        trim: f.jibTrim,
        twist: f.twist * 1.3,
        lee,
        flutter: f.flutter * 1.2,
        luff: f.luff,
        power: f.power,
        hoist: THREE.MathUtils.smoothstep(f.hoist, 0.18, 1) * (1 - 0.988 * f.reef),
      });
      // Staysail trims slightly tighter inboard of the outer yankee genoa for a clean aerodynamic slot
      staysail.update({
        time: f.time + 0.71,
        trim: f.jibTrim * 0.82,
        twist: f.twist,
        lee,
        flutter: f.flutter * 0.8,
        luff: f.luff * 0.7,
        power: f.power,
        hoist: f.hoist,
      });
      if (mizzenSail && mizzenPivot && mizzen) {
        const mt = f.trim * 1.05;
        mizzenPivot.rotation.y = lee * mt;
        mizzenSail.update({
          reef: 0.21 * f.reef,
          time: f.time + 1.1,
          trim: mt,
          twist: f.twist,
          lee,
          flutter: f.flutter * 0.8,
          luff: f.luff,
          power: f.power,
          hoist: f.hoist,
        });
      }

      // topping lift: masthead -> boom end
      tmpA.copy(boomEndLocal).applyMatrix4(boomPivot.matrix);
      placeRod(toppingLift, tmpA, tmpB.set(mastX - 0.05, topY - 0.05, 0), 0.004);

      const sheetsOn = f.showSheets && f.hoist > 0.6;
      runningLines.forEach((obj) => {
        obj.visible = sheetsOn;
      });

      if (sheetsOn) {
        const leeKey: 'port' | 'stbd' = lee < 0 ? 'port' : 'stbd';
        const windKey: 'port' | 'stbd' = lee < 0 ? 'stbd' : 'port';

        // 1. 4:1 Mainsheet tackle between boom-end double block and sliding traveller car
        tmpTrav.set(hw.travellerX, hw.travellerY + 0.04, THREE.MathUtils.clamp(tmpA.z * 0.75, -0.55, 0.55));
        boomBlock.position.copy(tmpA);
        boomBlock.position.y -= 0.05;
        travCarBlock.position.copy(tmpTrav);
        const fallOffsets = [-0.024, -0.008, 0.008, 0.024];
        fallOffsets.forEach((off, idx) => {
          tmpFallTop.set(
            boomBlock.position.x + off * 0.5,
            boomBlock.position.y - 0.035,
            boomBlock.position.z + off,
          );
          tmpFallBot.set(tmpTrav.x + off * 0.5, tmpTrav.y + 0.035, tmpTrav.z + off);
          placeRod(mainsheetFalls[idx], tmpFallTop, tmpFallBot, 0.0065);
        });

        // Mainsheet hauling line routed forward under boom -> gooseneck -> mast base stbd -> organizer -> clutch -> stbd coachroof winch
        tmpGoose.copy(boomGooseLocal).applyMatrix4(boomPivot.matrix);
        placePolyline(
          mainsheetTail,
          [
            boomBlock.position,
            tmpGoose,
            mastBaseStbd,
            rt.organizer.stbd,
            rt.clutch.stbd,
            rt.coachroofWinch.stbd,
          ],
          0.0075,
        );

        // 2. Main halyard routed down mast -> mast base port -> organizer -> clutch -> port coachroof winch
        tmpB.set(mastX - 0.08, main.headPoint.y, -0.07);
        placePolyline(
          mainHalyard,
          [tmpB, mastBasePort, rt.organizer.port, rt.clutch.port, rt.coachroofWinch.port],
          0.007,
        );

        // 3. Yankee / Genoa sheets (red braid) -> Primary (forward) deck-mounted winches -> over coaming lip -> cockpit tail
        placePolyline(
          yankeeWorkLegs,
          [
            yankee.clewPoint,
            rt.yankeeTrack[leeKey],
            rt.yankeeLead[leeKey],
            rt.primaryWinch[leeKey],
            leeKey === 'port' ? rt.coamingOver.portPrimary : rt.coamingOver.stbdPrimary,
            leeKey === 'port' ? rt.cockpitTail.portPrimary : rt.cockpitTail.stbdPrimary,
          ],
          0.0085,
        );
        // Lazy (windward) Yankee sheet sweeps strictly FORWARD around the front of the staysail inner forestay,
        // then cleanly aft along the windward side deck OUTSIDE shrouds & cabin trunk to the windward primary winch!
        const sideTurnX = lay.cabinFwdX - 0.95;
        const sideTurnZ = -lee * (sheerHalfWidthAt(model, sideTurnX) - 0.14);
        tmpLazyBow1.set(cutterFoot.x + 0.42, 1.68, lee * 0.24);
        tmpLazyBow2.set(cutterFoot.x + 0.46, 1.56, -lee * 0.34);
        tmpLazySide.set(sideTurnX, deckAt(sideTurnX, sideTurnZ) + 0.26, sideTurnZ);
        placePolyline(
          yankeeLazyLegs,
          [
            yankee.clewPoint,
            tmpLazyBow1,
            tmpLazyBow2,
            tmpLazySide,
            rt.yankeeTrack[windKey],
            rt.yankeeLead[windKey],
            rt.primaryWinch[windKey],
            windKey === 'port' ? rt.coamingOver.portPrimary : rt.coamingOver.stbdPrimary,
            windKey === 'port' ? rt.cockpitTail.portPrimary : rt.cockpitTail.stbdPrimary,
          ],
          0.0072,
        );

        // 4. Cutter Staysail sheets (cream braid) -> coachroof inner tracks -> aft coachroof cheek blocks -> Secondary deck winches -> over coaming
        placePolyline(
          staysailWorkLegs,
          [
            staysail.clewPoint,
            rt.staysailTrack[leeKey],
            rt.coamingLead[leeKey],
            rt.secondaryWinch[leeKey],
            leeKey === 'port' ? rt.coamingOver.portSecondary : rt.coamingOver.stbdSecondary,
            leeKey === 'port' ? rt.cockpitTail.portSecondary : rt.cockpitTail.stbdSecondary,
          ],
          0.008,
        );
        // Lazy (windward) staysail sheet passes cleanly in the clear slot BEHIND the staysail leech,
        // IN FRONT OF the main mast, and strictly ABOVE the cabin trunk roof to the windward coachroof track!
        tmpStayLazy.set(mastX + 0.24, lay.roofAt(mastX + 0.24, 0) + 0.26, -lee * 0.22);
        placePolyline(
          staysailLazyLegs,
          [
            staysail.clewPoint,
            tmpStayLazy,
            rt.staysailTrack[windKey],
            rt.coamingLead[windKey],
            rt.secondaryWinch[windKey],
            windKey === 'port' ? rt.coamingOver.portSecondary : rt.coamingOver.stbdSecondary,
            windKey === 'port' ? rt.cockpitTail.portSecondary : rt.cockpitTail.stbdSecondary,
          ],
          0.0068,
        );

        // 5. Endurance 35 Ketch 2:1 Mizzen sheet tackle + forward hauling lead to mizzen mast-base cleat (never crosses cockpit coaming!)
        if (mizzenSheetLegs && mizzenSail && mizzen) {
          tmpMizA.set(stern.x + 0.25, stern.sheerY + 0.08, -0.025);
          tmpMizB.set(stern.x + 0.25, stern.sheerY + 0.08, 0.025);
          tmpMizCleat.set(mizzen.x + 0.08, mizzen.base + 0.24, 0.14);
          placeRod(mizzenSheetLegs[0], mizzenSail.clewPoint, tmpMizA, 0.0065);
          placeRod(mizzenSheetLegs[1], mizzenSail.clewPoint, tmpMizB, 0.0065);
          placeRod(mizzenSheetLegs[2], tmpMizB, tmpMizCleat, 0.006);
        }
        for (const { batch, segments } of instances) {
          for (let i = 0; i < segments.length; i++) {
            segments[i].updateMatrix();
            batch.setMatrixAt(i, segments[i].matrix);
          }
          batch.instanceMatrix.needsUpdate = true;
        }
      }

      // Animated Spanish ensign streaming from the backstay wire
      ensignPivot.rotation.y = f.apparentWind;
      for (let i = 0; i < ensignArr.length; i += 3) {
        const x = ensignBase[i];
        const frac = -x / 0.46;
        ensignArr[i + 2] =
          ensignBase[i + 2] +
          frac * (0.045 + 0.03 * f.gust) * Math.sin(f.time * 9 + frac * 7 + ensignBase[i + 1] * 3);
        ensignArr[i + 1] = ensignBase[i + 1] - frac * frac * 0.028;
      }
      ensignPos.needsUpdate = true;
      ensignGeom.computeVertexNormals();

      // Windex points into the apparent wind; vane paddle feathers in it
      windex.rotation.y = f.apparentWind;
      steer.vanePivot.rotation.y = f.apparentWind + 0.05 * Math.sin(f.time * 1.3);
      // Freewheeling propeller autorotates smoothly with water flow past the hull (gearbox in neutral under sail)
      steer.prop.rotation.x = f.travel * 5.2;
      steer.rudderPivot.rotation.y = f.rudder;
      if (steer.wheelSpokes) {
        steer.wheelSpokes.rotation.x = f.rudder * 3.2;
      } else {
        steer.parts.tiller.rotation.y = f.rudder;
      }
      steer.aux.rotation.y = -f.rudder * 0.8;
    },
  };
}
