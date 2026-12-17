import * as THREE from 'three';
import { deckHeightAt, hullDims, hullSectionAt, sheerHalfWidthAt } from './hull';
import type { DeckLayout } from './deckParts';
import { type YachtKit, v3 } from './kit';

export interface SidePair {
  stbd: THREE.Vector3;
  port: THREE.Vector3;
}

export interface RoutingAnchors {
  yankeeTrack: SidePair;
  yankeeLead: SidePair;
  staysailTrack: SidePair;
  coamingLead: SidePair;
  primaryWinch: SidePair;
  secondaryWinch: SidePair;
  coachroofWinch: SidePair;
  organizer: SidePair;
  clutch: SidePair;
  cockpitTail: {
    stbdPrimary: THREE.Vector3;
    portPrimary: THREE.Vector3;
    stbdSecondary: THREE.Vector3;
    portSecondary: THREE.Vector3;
  };
  coamingOver: {
    stbdPrimary: THREE.Vector3;
    portPrimary: THREE.Vector3;
    stbdSecondary: THREE.Vector3;
    portSecondary: THREE.Vector3;
  };
}

export interface HardwareAssembly {
  hardwareGroup: THREE.Group;
  /** Traveller bridge position (mainsheet lower block), in yacht coordinates. */
  travellerX: number;
  travellerY: number;
  /** Exact deck-hardware anchor points for realistic multi-leg sheet & halyard routing. */
  routing: RoutingAnchors;
}

function sheerPoint(kit: YachtKit, u: number, lift: number, inboard: number, side: number): THREE.Vector3 {
  const sec = hullSectionAt(kit.model, u);
  const [y, z] = sec.point(1);
  return v3(sec.x, y + lift, side * Math.max(0, z - inboard));
}

/** Bronze self-tailing winch with 3 realistic coiled rope wraps around its drum. Returns the drum center anchor. */
function addWinch(
  kit: YachtKit,
  parent: THREE.Object3D,
  pos: THREE.Vector3,
  size = 1,
  wrapMat?: THREE.Material,
): THREE.Vector3 {
  const g = new THREE.Group();
  g.position.copy(pos);
  const { bronze, stainless, black } = kit.mats;
  const drumCenterY = 0.103 * size;
  // Turned bronze waisted drum with stainless self-tailing jaws and socket.
  const profile = [
    [0, 0],
    [0.111, 0],
    [0.115, 0.005],
    [0.115, 0.018],
    [0.107, 0.023],
    [0.1, 0.032],
    [0.103, 0.04],
    [0.098, 0.046],
    [0.084, 0.053],
    [0.078, 0.063],
    [0.076, 0.09],
    [0.076, 0.127],
    [0.081, 0.147],
    [0.091, 0.153],
    [0.09, 0.16],
    [0, 0.16],
  ].map(([x, y]) => new THREE.Vector2(x * size, y * size));
  kit.mesh(kit.geom(new THREE.LatheGeometry(profile, 32)), bronze, g);
  const lip = (r: number, h: number, y: number, material: THREE.Material, segments = 32) => {
    const disk = kit.mesh(
      kit.geom(new THREE.CylinderGeometry(r * size, r * size, h * size, segments)),
      material,
      g,
      false,
    );
    disk.position.y = size * y;
    return disk;
  };
  lip(0.094, 0.011, 0.164, stainless);
  lip(0.069, 0.019, 0.177, black);
  lip(0.092, 0.012, 0.19, stainless);
  lip(0.064, 0.009, 0.199, bronze);
  lip(0.022, 0.003, 0.204, black, 8);
  kit.box(0.094 * size, 0.009 * size, 0.025 * size, stainless, g, 0.081 * size, 0.205 * size, 0);
  kit.box(0.013 * size, 0.044 * size, 0.025 * size, stainless, g, 0.116 * size, 0.186 * size, 0);
  if (wrapMat) {
    const points = Array.from({ length: 38 }, (_, k) => {
      const t = k / 37,
        a = 6 * Math.PI * t;
      return v3(0.085 * size * Math.cos(a), (0.071 + t * 0.059) * size, 0.085 * size * Math.sin(a));
    });
    kit.tube(points, 0.0085 * size, wrapMat, g, 76, 6);
  }

  parent.add(g);
  return v3(pos.x, pos.y + drumCenterY, pos.z);
}

function addCleat(kit: YachtKit, parent: THREE.Object3D, pos: THREE.Vector3, yaw = 0) {
  const g = new THREE.Group();
  g.position.copy(pos);
  g.rotation.y = yaw;
  kit.box(0.155, 0.012, 0.052, kit.mats.bronze, g, 0, 0.006, 0);
  for (const sign of [-1, 1]) {
    const x = 0.044 * sign;
    kit.rod(v3(x, 0.01, 0), v3(x, 0.06, 0), 0.017, kit.mats.bronze, g);
    kit.rod(v3(0.066 * sign, 0.011, 0), v3(0.066 * sign, 0.016, 0), 0.006, kit.mats.stainless, g);
  }
  kit.tube(
    [v3(-0.117, 0.076, 0), v3(-0.048, 0.06, 0), v3(0.048, 0.06, 0), v3(0.117, 0.076, 0)],
    0.015,
    kit.mats.bronze,
    g,
    12,
    8,
  );
  parent.add(g);
}

export function buildHardwareAssembly(kit: YachtKit, lay: DeckLayout): HardwareAssembly {
  const { model, mats } = kit;
  const L = hullDims(model).length;
  const hw = new THREE.Group();
  hw.name = 'hardware';
  const deckAt = (x: number, z: number) => deckHeightAt(model, x, z);

  // ── Winches: 2 Primary (Yankee/Genoa) & 2 Secondary (Staysail) bolted firmly to the side-deck flooring + 2 Coachroof Winches ──
  const coamZ = lay.cockpitHalf + 0.05;
  const primaryX = lay.cockpitFwdX - 0.25;
  const secondaryX = lay.cockpitAftX + 0.45;
  const winchZAbs = coamZ + 0.13;

  const primaryStbd = addWinch(
    kit,
    hw,
    v3(primaryX, deckAt(primaryX, winchZAbs), winchZAbs),
    1.1,
    mats.ropeRed,
  );
  const primaryPort = addWinch(
    kit,
    hw,
    v3(primaryX, deckAt(primaryX, -winchZAbs), -winchZAbs),
    1.1,
    mats.ropeRed,
  );
  const secondaryStbd = addWinch(
    kit,
    hw,
    v3(secondaryX, deckAt(secondaryX, winchZAbs), winchZAbs),
    0.9,
    mats.rope,
  );
  const secondaryPort = addWinch(
    kit,
    hw,
    v3(secondaryX, deckAt(secondaryX, -winchZAbs), -winchZAbs),
    0.9,
    mats.rope,
  );

  // Coachroof winches, rope clutches & deck organizers positioned strictly FORWARD of the dodger front window
  // and strictly OUTBOARD of the z = ±0.50 teak grab rails for collision-free halyard & mainsheet routing.
  const coachWinchX = lay.cabinAftX + 0.38;
  const coachWinchZ = 0.66;
  const coachStbd = addWinch(
    kit,
    hw,
    v3(coachWinchX, lay.roofAt(coachWinchX, coachWinchZ), coachWinchZ),
    0.7,
    mats.rope,
  );
  const coachPort = addWinch(
    kit,
    hw,
    v3(coachWinchX, lay.roofAt(coachWinchX, -coachWinchZ), -coachWinchZ),
    0.7,
    mats.rope,
  );

  const orgX = lay.cabinAftX + 1.24;
  const orgZ = 0.66;
  const clutchX = lay.cabinAftX + 0.68;
  const clutchZ = 0.66;
  const organizer: SidePair = {
    stbd: v3(orgX, lay.roofAt(orgX, orgZ) + 0.025, orgZ),
    port: v3(orgX, lay.roofAt(orgX, -orgZ) + 0.025, -orgZ),
  };
  const clutch: SidePair = {
    stbd: v3(clutchX, lay.roofAt(clutchX, clutchZ) + 0.03, clutchZ),
    port: v3(clutchX, lay.roofAt(clutchX, -clutchZ) + 0.03, -clutchZ),
  };
  ([1, -1] as const).forEach((s) => {
    const oy = lay.roofAt(orgX, s * orgZ);
    kit.box(0.18, 0.032, 0.08, mats.bronze, hw, orgX, oy + 0.016, s * orgZ);
    const cy = lay.roofAt(clutchX, s * clutchZ);
    kit.box(0.14, 0.045, 0.075, mats.black, hw, clutchX, cy + 0.022, s * clutchZ);
    kit.box(0.06, 0.022, 0.055, mats.stainless, hw, clutchX - 0.02, cy + 0.05, s * clutchZ);
  });

  // Aft coachroof-edge bronze cheek turning blocks guiding staysail sheets cleanly off the cabin top to secondary winches
  const leadX = lay.cabinAftX + 0.08;
  const leadZ = lay.cabinHalfTop - 0.06;
  const coamingLead: SidePair = {
    stbd: v3(leadX, lay.roofAt(leadX, leadZ) + 0.045, leadZ),
    port: v3(leadX, lay.roofAt(leadX, -leadZ) + 0.045, -leadZ),
  };
  ([1, -1] as const).forEach((s) => {
    const ly = lay.roofAt(leadX, s * leadZ);
    kit.box(0.09, 0.035, 0.06, mats.bronze, hw, leadX, ly + 0.02, s * leadZ);
  });

  // Side-deck bronze turning blocks aft of the cabin trunk corner guiding Yankee sheets cleanly outside the cabin wall to primary winches
  const yLeadX = lay.cabinAftX - 0.08;
  const yLeadZ = Math.min(sheerHalfWidthAt(model, yLeadX) - 0.16, lay.cabinHalfBase + 0.16);
  const yankeeLead: SidePair = {
    stbd: v3(yLeadX, deckAt(yLeadX, yLeadZ) + 0.05, yLeadZ),
    port: v3(yLeadX, deckAt(yLeadX, -yLeadZ) + 0.05, -yLeadZ),
  };
  ([1, -1] as const).forEach((s) => {
    const ly = deckAt(yLeadX, s * yLeadZ);
    kit.box(0.09, 0.035, 0.06, mats.bronze, hw, yLeadX, ly + 0.02, s * yLeadZ);
  });

  // Compass binnacle at the forward end of the cockpit (bridge deck)
  {
    const x = lay.cockpitFwdX + 0.02;
    const y = deckAt(x, 0);
    const pod = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.07, 0.09, 0.12, 18)), mats.black, hw);
    pod.position.set(x, y + 0.06, 0);
    const dome = kit.mesh(
      kit.geom(new THREE.SphereGeometry(0.075, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
      mats.glass,
      hw,
      false,
    );
    dome.position.set(x, y + 0.12, 0);
    const rim = kit.mesh(kit.geom(new THREE.TorusGeometry(0.074, 0.006, 6, 36)), mats.bronze, hw, false);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(x, y + 0.122, 0);
    const face = kit.mesh(kit.geom(new THREE.TorusGeometry(0.061, 0.002, 5, 32)), mats.stainless, hw, false);
    face.rotation.x = Math.PI / 2;
    face.position.set(x, y + 0.165, 0);
    for (let i = 0; i < 16; i++) {
      const a = (i / 8) * Math.PI;
      const r = 0.057,
        mark = kit.box(
          0.003,
          0.014,
          0.003,
          i === 0 ? mats.ropeRed : mats.rope,
          hw,
          x + r * Math.cos(a),
          y + 0.169,
          r * Math.sin(a),
        );
      mark.castShadow = false;
      mark.receiveShadow = false;
    }
  }

  // ── Mooring cleats, sampson post, windlass ──
  [0.08, 0.86].forEach((u) => {
    ([1, -1] as const).forEach((s) => {
      const p = sheerPoint(kit, u, 0, 0.16, s);
      p.y = deckAt(p.x, p.z);
      addCleat(kit, hw, p, 0);
    });
  });
  const sampsonX = L / 2 - 0.8;
  kit.box(0.14, 0.34, 0.14, mats.teak, hw, sampsonX, deckAt(sampsonX, 0) + 0.17, 0);
  kit.rod(
    v3(sampsonX, deckAt(sampsonX, 0) + 0.26, -0.14),
    v3(sampsonX, deckAt(sampsonX, 0) + 0.26, 0.14),
    0.018,
    mats.bronze,
    hw,
  );
  const windlassX = L / 2 - 1.75;
  const wy = deckAt(windlassX, 0);
  kit.box(0.26, 0.16, 0.2, mats.bronze, hw, windlassX, wy + 0.08, 0);
  const gypsy = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.075, 0.075, 0.07, 16)), mats.stainless, hw);
  gypsy.rotation.x = Math.PI / 2;
  gypsy.position.set(windlassX, wy + 0.12, 0.15);

  // Plough anchor on the stem roller
  {
    const stemTop = hullSectionAt(model, 1);
    const ax = stemTop.x + 0.18;
    const ay = stemTop.sheerY - 0.05;
    kit.box(0.42, 0.05, 0.12, mats.stainless, hw, stemTop.x - 0.02, stemTop.sheerY + 0.03, 0.16);
    kit.rod(v3(ax - 0.55, ay + 0.12, 0.16), v3(ax, ay, 0.16), 0.022, mats.stainless, hw);
    const fluke = kit.mesh(kit.geom(new THREE.ConeGeometry(0.14, 0.32, 4)), mats.stainless, hw);
    fluke.rotation.z = Math.PI / 2 + 0.6;
    fluke.position.set(ax + 0.05, ay - 0.1, 0.16);
    // chain to the windlass
    kit.rod(v3(ax - 0.55, ay + 0.12, 0.16), v3(windlassX, wy + 0.12, 0.15), 0.012, mats.lead, hw);
  }

  // ── Pulpit (bow) & pushpit (transom) built from the sheer itself ──
  const railH = 0.66;
  const pulpitPts: THREE.Vector3[] = [];
  const legs: THREE.Vector3[] = [];
  ([-1, 1] as const).forEach((s, si) => {
    const sideUs = [0.885, 0.94];
    const pts = sideUs.map((u) => sheerPoint(kit, u, 0, 0.06, s));
    pts.forEach((p) => legs.push(p));
    const tops = pts.map((p) => v3(p.x, deckAt(p.x, p.z) + railH, p.z));
    if (si === 0) pulpitPts.push(...tops);
    else pulpitPts.push(...tops.reverse());
    if (si === 0) {
      const bow = hullSectionAt(model, 0.995);
      pulpitPts.push(v3(bow.x + 0.05, bow.sheerY + railH - 0.02, 0));
    }
  });
  kit.tube(pulpitPts, 0.016, mats.stainless, hw, 64, 8);
  legs.forEach((p) =>
    kit.rod(
      v3(p.x, deckAt(p.x, p.z), p.z),
      v3(p.x, deckAt(p.x, p.z) + railH, p.z),
      0.014,
      mats.stainless,
      hw,
    ),
  );

  const pushPts: THREE.Vector3[] = [];
  const pushLegs: THREE.Vector3[] = [];
  ([-1, 1] as const).forEach((s, si) => {
    const sideUs = [0.13, 0.06];
    const pts = sideUs.map((u) => sheerPoint(kit, u, 0, 0.06, s));
    pts.forEach((p) => pushLegs.push(p));
    const tops = pts.map((p) => v3(p.x, deckAt(p.x, p.z) + railH, p.z));
    if (si === 0) pushPts.push(...tops);
    else pushPts.push(...tops.reverse());
    if (si === 0) {
      const st = hullSectionAt(model, 0.008);
      pushPts.push(v3(st.x + 0.02, st.sheerY + railH - 0.03, 0));
    }
  });
  kit.tube(pushPts, 0.016, mats.stainless, hw, 64, 8);
  pushLegs.forEach((p) =>
    kit.rod(
      v3(p.x, deckAt(p.x, p.z), p.z),
      v3(p.x, deckAt(p.x, p.z) + railH, p.z),
      0.014,
      mats.stainless,
      hw,
    ),
  );

  // Stanchions + double lifelines between pushpit and pulpit
  const stanchionUs = [0.2, 0.32, 0.44, 0.56, 0.68, 0.79];
  ([1, -1] as const).forEach((s) => {
    const upper: THREE.Vector3[] = [];
    const lower: THREE.Vector3[] = [];
    const aftLeg = sheerPoint(kit, 0.13, 0, 0.06, s);
    const fwdLeg = sheerPoint(kit, 0.885, 0, 0.06, s);
    upper.push(v3(aftLeg.x, deckAt(aftLeg.x, aftLeg.z) + railH - 0.02, aftLeg.z));
    lower.push(v3(aftLeg.x, deckAt(aftLeg.x, aftLeg.z) + 0.34, aftLeg.z));
    stanchionUs.forEach((u) => {
      const p = sheerPoint(kit, u, 0, 0.07, s);
      const y0 = deckAt(p.x, p.z);
      kit.rod(v3(p.x, y0, p.z), v3(p.x, y0 + railH - 0.02, p.z), 0.013, mats.stainless, hw);
      kit.box(0.08, 0.012, 0.06, mats.stainless, hw, p.x, y0 + 0.006, p.z);
      upper.push(v3(p.x, y0 + railH - 0.02, p.z));
      lower.push(v3(p.x, y0 + 0.34, p.z));
    });
    upper.push(v3(fwdLeg.x, deckAt(fwdLeg.x, fwdLeg.z) + railH - 0.02, fwdLeg.z));
    lower.push(v3(fwdLeg.x, deckAt(fwdLeg.x, fwdLeg.z) + 0.34, fwdLeg.z));
    kit.tube(upper, 0.006, mats.wire, hw, 80, 5);
    kit.tube(lower, 0.006, mats.wire, hw, 80, 5);
  });

  // Full closed SOLAS orange lifebuoy ring with reflective bands, bracketed onto the port pushpit rail
  {
    const p = sheerPoint(kit, 0.1, 0, 0.06, -1);
    const railY = deckAt(p.x, p.z) + railH;
    const buoyY = railY - 0.24;
    const buoyZ = p.z - 0.065;
    const buoyGroup = new THREE.Group();
    buoyGroup.position.set(p.x, buoyY, buoyZ);
    // Complete 360° closed torus lifebuoy ring
    kit.mesh(kit.geom(new THREE.TorusGeometry(0.21, 0.052, 14, 36, Math.PI * 2)), mats.orange, buoyGroup);
    // Four SOLAS white reflective collar bands around the ring
    const tapeGeom = kit.geom(new THREE.CylinderGeometry(0.0545, 0.0545, 0.045, 14));
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 4;
      const band = kit.mesh(tapeGeom, mats.gelcoat, buoyGroup);
      band.position.set(Math.cos(a) * 0.21, Math.sin(a) * 0.21, 0);
      band.rotation.z = a;
    }
    hw.add(buoyGroup);
    // Stainless hanger spine clamped to the pushpit top rail with upper & lower hooks holding the ring
    kit.rod(v3(p.x, railY, p.z), v3(p.x, buoyY - 0.21, p.z), 0.011, mats.stainless, hw);
    kit.rod(v3(p.x, buoyY + 0.19, p.z), v3(p.x, buoyY + 0.19, buoyZ + 0.01), 0.01, mats.stainless, hw);
    kit.rod(v3(p.x, buoyY - 0.2, p.z), v3(p.x, buoyY - 0.2, buoyZ + 0.01), 0.01, mats.stainless, hw);
  }

  // Liferaft canister in teak cradle chocks, strapped tightly to the cabin top
  {
    const x = lay.cabinAftX + 1.25;
    const y = lay.roofAt(x, 0);
    const raft = kit.mesh(kit.geom(new THREE.CapsuleGeometry(0.21, 0.42, 6, 18)), kit.mats.gelcoat, hw);
    raft.rotation.z = Math.PI / 2;
    raft.position.set(x, y + 0.23, 0);
    [-0.18, 0.18].forEach((dx) => {
      // Teak cradle chock resting on the cabin roof
      kit.box(0.05, 0.07, 0.34, mats.teak, hw, x + dx, y + 0.035, 0);
      // Black securing strap wrapping cleanly over the top of the liferaft canister
      const strap = kit.mesh(kit.geom(new THREE.TorusGeometry(0.216, 0.012, 8, 28, Math.PI)), mats.black, hw);
      strap.rotation.y = Math.PI / 2;
      strap.position.set(x + dx, y + 0.23, 0);
      // Side tie-down legs connecting the strap ends to the roof padeyes
      ([-1, 1] as const).forEach((sz) => {
        kit.rod(v3(x + dx, y + 0.02, sz * 0.216), v3(x + dx, y + 0.23, sz * 0.216), 0.01, mats.black, hw);
      });
    });
  }

  // ── Mainsheet traveller on a stainless bridge ──
  // Cape George 36 cutter: behind the cockpit under the long main boom.
  // Endurance 35 ketch: on the aft bridge deck just behind the cockpit and ahead of the mizzen mast
  // so the mainsheet clears both the cockpit helm wheel and the mizzen mast.
  const travellerX = model === 'cape-george-36' ? lay.cockpitAftX - 0.12 : lay.cockpitAftX - 0.06;
  const tz = Math.min(0.62, sheerHalfWidthAt(model, travellerX) - 0.12);
  const travellerY = deckAt(travellerX, 0) + (model === 'cape-george-36' ? 0.32 : 0.22);
  ([1, -1] as const).forEach((s) =>
    kit.rod(
      v3(travellerX, deckAt(travellerX, s * tz), s * tz),
      v3(travellerX, travellerY, s * tz),
      0.016,
      mats.stainless,
      hw,
    ),
  );
  kit.rod(v3(travellerX, travellerY, -tz), v3(travellerX, travellerY, tz), 0.02, mats.stainless, hw);

  // ── Nav lights: bi-colour on the pulpit, stern light on the pushpit ──
  {
    const red = kit.mesh(kit.geom(new THREE.BoxGeometry(0.05, 0.04, 0.03)), mats.navRed, hw, false);
    const green = kit.mesh(kit.geom(new THREE.BoxGeometry(0.05, 0.04, 0.03)), mats.navGreen, hw, false);
    const tip = pulpitPts[Math.floor(pulpitPts.length / 2)];
    red.position.set(tip.x - 0.12, tip.y + 0.03, -0.06);
    green.position.set(tip.x - 0.12, tip.y + 0.03, 0.06);
    const st = pushPts[Math.floor(pushPts.length / 2)];
    const white = kit.mesh(kit.geom(new THREE.BoxGeometry(0.04, 0.05, 0.05)), mats.navWhite, hw, false);
    white.position.set(st.x, st.y + 0.04, 0);
  }

  // ── Genoa (outer side-deck) & Staysail (inner coachroof-edge) bronze sheet tracks + sliding sheave cars ──
  const yankeeTrackX = -0.62;
  const yankeeTrackZ = sheerHalfWidthAt(model, yankeeTrackX) - 0.14;
  const staysailTrackX = hullDims(model).mastX + 0.06;
  const staysailTrackZ = lay.cabinHalfTop - 0.08;

  const yankeeTrack: SidePair = {
    stbd: v3(yankeeTrackX, deckAt(yankeeTrackX, yankeeTrackZ) + 0.065, yankeeTrackZ),
    port: v3(yankeeTrackX, deckAt(yankeeTrackX, -yankeeTrackZ) + 0.065, -yankeeTrackZ),
  };
  const staysailTrack: SidePair = {
    stbd: v3(staysailTrackX, lay.roofAt(staysailTrackX, staysailTrackZ) + 0.06, staysailTrackZ),
    port: v3(staysailTrackX, lay.roofAt(staysailTrackX, -staysailTrackZ) + 0.06, -staysailTrackZ),
  };

  (
    [
      [yankeeTrackX, yankeeTrackZ, 0.78, false],
      [staysailTrackX, staysailTrackZ, 0.56, true],
    ] as const
  ).forEach(([tx, tzAbs, len, onRoof]) => {
    ([1, -1] as const).forEach((s) => {
      const ySurf = onRoof ? lay.roofAt(tx, s * tzAbs) : deckAt(tx, s * tzAbs);
      // Bronze T-track bolted to side deck (Yankee) or coachroof edge (Staysail)
      kit.box(len, 0.022, 0.038, mats.bronze, hw, tx, ySurf + 0.011, s * tzAbs);
      // Sliding bronze fairlead car + upright sheave cheek block
      kit.box(0.09, 0.045, 0.055, mats.bronze, hw, tx, ySurf + 0.04, s * tzAbs);
      const sheave = kit.mesh(
        kit.geom(new THREE.CylinderGeometry(0.028, 0.028, 0.022, 12)),
        mats.black,
        hw,
        false,
      );
      sheave.rotation.x = Math.PI / 2;
      sheave.position.set(tx, ySurf + 0.06, s * tzAbs);
    });
  });

  // Tailing drop points inside the cockpit well + coaming-cap pass points so tails drape cleanly OVER the teak coaming!
  const tailZ = lay.cockpitHalf - 0.14;
  const aftTail = model === 'cape-george-36' ? secondaryX - 0.08 : lay.cockpitAftX + 0.78;
  // Flat coils on the cockpit benches, clear of the wheel and the tiller.
  for (const sign of [-1, 1]) {
    for (const [x, mat] of [
      [primaryX - 0.08, mats.ropeRed],
      [aftTail, mats.rope],
    ] as const) {
      const points = Array.from({ length: 64 }, (_, i) => {
        const t = i / 63,
          a = t * Math.PI * 9,
          r = 0.033 + t * 0.071;
        return v3(
          x + r * Math.cos(a) * 1.23,
          lay.benchTopY + 0.012 + 0.008 * t,
          sign * (tailZ - 0.035 + r * Math.sin(a)),
        );
      });
      kit.tube(points, 0.007, mat, hw, 92, 6);
    }
  }
  const cockpitTail = {
    stbdPrimary: v3(primaryX - 0.08, lay.benchTopY + 0.03, tailZ),
    portPrimary: v3(primaryX - 0.08, lay.benchTopY + 0.03, -tailZ),
    stbdSecondary: v3(aftTail, lay.benchTopY + 0.03, tailZ),
    portSecondary: v3(aftTail, lay.benchTopY + 0.03, -tailZ),
  };
  const coamingOver = {
    stbdPrimary: v3(primaryX - 0.04, deckAt(primaryX - 0.04, coamZ) + 0.295, coamZ + 0.015),
    portPrimary: v3(primaryX - 0.04, deckAt(primaryX - 0.04, -coamZ) + 0.295, -(coamZ + 0.015)),
    stbdSecondary: v3(secondaryX - 0.04, deckAt(secondaryX - 0.04, coamZ) + 0.295, coamZ + 0.015),
    portSecondary: v3(secondaryX - 0.04, deckAt(secondaryX - 0.04, -coamZ) + 0.295, -(coamZ + 0.015)),
  };

  kit.batchStatic(hw);
  return {
    hardwareGroup: hw,
    travellerX,
    travellerY,
    routing: {
      yankeeTrack,
      yankeeLead,
      staysailTrack,
      coamingLead,
      primaryWinch: { stbd: primaryStbd, port: primaryPort },
      secondaryWinch: { stbd: secondaryStbd, port: secondaryPort },
      coachroofWinch: { stbd: coachStbd, port: coachPort },
      organizer,
      clutch,
      cockpitTail,
      coamingOver,
    },
  };
}
