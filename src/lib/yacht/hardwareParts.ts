import * as THREE from 'three';
import { deckHeightAt, hullDims, hullSectionAt, sheerHalfWidthAt } from './hull';
import type { DeckLayout } from './deckParts';
import { type YachtKit, v3 } from './kit';
import { createEnsignTexture } from './textures';

export interface HardwareAssembly {
  hardwareGroup: THREE.Group;
  /** Traveller bridge position (mainsheet lower block), in yacht coordinates. */
  travellerX: number;
  travellerY: number;
  /** Fairlead positions for the headsail sheets: [yankee, staysail], starboard side (mirror z for port). */
  fairleads: THREE.Vector3[];
  animate(time: number, windAngle: number, gust: number): void;
}

function sheerPoint(kit: YachtKit, u: number, lift: number, inboard: number, side: number): THREE.Vector3 {
  const sec = hullSectionAt(kit.model, u);
  const [y, z] = sec.point(1);
  return v3(sec.x, y + lift, side * Math.max(0, z - inboard));
}

function addWinch(kit: YachtKit, parent: THREE.Object3D, pos: THREE.Vector3, size = 1) {
  const g = new THREE.Group();
  g.position.copy(pos);
  const base = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.1 * size, 0.115 * size, 0.04, 20)), kit.mats.bronze, g);
  base.position.y = 0.02;
  const drum = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.075 * size, 0.088 * size, 0.13 * size, 20)), kit.mats.bronze, g);
  drum.position.y = 0.04 + 0.065 * size;
  const top = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.06 * size, 0.07 * size, 0.035, 20)), kit.mats.stainless, g);
  top.position.y = 0.04 + 0.13 * size + 0.017;
  parent.add(g);
}

function addCleat(kit: YachtKit, parent: THREE.Object3D, pos: THREE.Vector3, yaw = 0) {
  const g = new THREE.Group();
  g.position.copy(pos);
  g.rotation.y = yaw;
  kit.box(0.08, 0.05, 0.045, kit.mats.bronze, g, 0, 0.025, 0);
  kit.box(0.24, 0.028, 0.04, kit.mats.bronze, g, 0, 0.06, 0);
  parent.add(g);
}

export function buildHardwareAssembly(kit: YachtKit, lay: DeckLayout): HardwareAssembly {
  const { model, mats } = kit;
  const L = hullDims(model).length;
  const hw = new THREE.Group();
  hw.name = 'hardware';
  const deckAt = (x: number, z: number) => deckHeightAt(model, x, z);

  // ── Winches: primaries & secondaries on the coamings, halyard winches on the cabin top ──
  const coamZ = lay.cockpitHalf + 0.05;
  [lay.cockpitFwdX - 0.25, lay.cockpitAftX + 0.45].forEach((x, i) => {
    ([1, -1] as const).forEach((s) => {
      const z = s * (coamZ + 0.13);
      addWinch(kit, hw, v3(x, deckAt(x, z) + 0.0, z), i === 0 ? 1.1 : 0.9);
    });
  });
  ([1, -1] as const).forEach((s) => {
    const x = lay.cabinAftX + 0.3;
    const z = s * 0.66;
    addWinch(kit, hw, v3(x, lay.roofAt(x, z), z), 0.7);
  });

  // Compass binnacle at the forward end of the cockpit (bridge deck)
  {
    const x = lay.cockpitFwdX + 0.02;
    const y = deckAt(x, 0);
    const pod = kit.mesh(kit.geom(new THREE.CylinderGeometry(0.07, 0.09, 0.12, 18)), mats.black, hw);
    pod.position.set(x, y + 0.06, 0);
    const dome = kit.mesh(kit.geom(new THREE.SphereGeometry(0.075, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2)), mats.glass, hw, false);
    dome.position.set(x, y + 0.12, 0);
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
  kit.rod(v3(sampsonX, deckAt(sampsonX, 0) + 0.26, -0.14), v3(sampsonX, deckAt(sampsonX, 0) + 0.26, 0.14), 0.018, mats.bronze, hw);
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

  // ── Pulpit (bow) & pushpit (canoe stern) built from the sheer itself ──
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
  legs.forEach((p) => kit.rod(v3(p.x, deckAt(p.x, p.z), p.z), v3(p.x, deckAt(p.x, p.z) + railH, p.z), 0.014, mats.stainless, hw));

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
  pushLegs.forEach((p) => kit.rod(v3(p.x, deckAt(p.x, p.z), p.z), v3(p.x, deckAt(p.x, p.z) + railH, p.z), 0.014, mats.stainless, hw));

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
  ([1, -1] as const).forEach((s) => kit.rod(v3(travellerX, deckAt(travellerX, s * tz), s * tz), v3(travellerX, travellerY, s * tz), 0.016, mats.stainless, hw));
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

  // Spanish ensign on a staff at the starboard quarter (it flies to leeward/aft)
  const ensignTex = kit.tex(createEnsignTexture());
  const ensignMat = kit.mat(new THREE.MeshStandardMaterial({ map: ensignTex, roughness: 0.8, side: THREE.DoubleSide }));
  const ensignGeom = kit.geom(new THREE.PlaneGeometry(0.48, 0.32, 12, 4));
  ensignGeom.translate(-0.24, 0, 0);
  const ensignBase = Float32Array.from(ensignGeom.attributes.position.array as Float32Array);
  const ensign = new THREE.Mesh(ensignGeom, ensignMat);
  ensign.castShadow = true;
  const staffBase = sheerPoint(kit, 0.07, 0, 0.12, 1);
  staffBase.y = deckAt(staffBase.x, staffBase.z);
  const staffTop = staffBase.clone().add(v3(-0.25, 1.05, 0.05));
  kit.rod(staffBase, staffTop, 0.012, mats.teak, hw);
  const ensignPivot = new THREE.Group();
  ensignPivot.position.copy(staffTop).add(v3(0, -0.2, 0));
  ensignPivot.add(ensign);
  hw.add(ensignPivot);

  const fairleads = [v3(-0.55, 0, 0), v3(0.45, 0, 0)].map((p) => {
    const z = sheerHalfWidthAt(model, p.x) - 0.1;
    return v3(p.x, deckAt(p.x, z) + 0.05, z);
  });
  fairleads.forEach((f) => {
    ([1, -1] as const).forEach((s) => kit.box(0.5, 0.03, 0.04, mats.bronze, hw, f.x, f.y - 0.035, s * f.z));
  });

  const pos = ensignGeom.attributes.position as THREE.BufferAttribute;
  const arr = pos.array as Float32Array;
  return {
    hardwareGroup: hw,
    travellerX,
    travellerY,
    fairleads,
    animate(time, windAngle, gust) {
      ensignPivot.rotation.y = windAngle;
      for (let i = 0; i < arr.length; i += 3) {
        const x = ensignBase[i];
        const f = -x / 0.48;
        arr[i + 2] = ensignBase[i + 2] + f * (0.05 + 0.03 * gust) * Math.sin(time * 9 + f * 7 + ensignBase[i + 1] * 3);
        arr[i + 1] = ensignBase[i + 1] - f * f * 0.03;
      }
      pos.needsUpdate = true;
      ensignGeom.computeVertexNormals();
    },
  };
}
