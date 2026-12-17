import type { OceanWaveField } from './ocean';

export interface BoatMotionState {
  heave: number;
  pitch: number; // + bow up (rotation.z)
  roll: number; // wave-induced roll (rotation.x, + rolls the port side up)
  heel: number; // steady wind heel magnitude (rad), applied to port
  yaw: number; // windvane-steered heading oscillation (rotation.y)
  yawRate: number;
  gust: number; // 0.6..1.4 multiplier
  bowImpact: number; // 0..1, bow slamming into a rising wave
}

interface Spring {
  x: number;
  v: number;
}

/**
 * Rigid-body response of the yacht to the Gerstner sea: samples the CPU wave field at bow,
 * stern and both beams, then follows those targets through damped springs (inertia).
 */
export class BoatMotion {
  readonly state: BoatMotionState = {
    heave: 0,
    pitch: 0,
    roll: 0,
    heel: 0,
    yaw: 0,
    yawRate: 0,
    gust: 1,
    bowImpact: 0,
  };

  private readonly heave: Spring = { x: 0, v: 0 };
  private readonly pitch: Spring = { x: 0, v: 0 };
  private readonly roll: Spring = { x: 0, v: 0 };
  private initialized = false;
  private prevBowRel = 0;

  constructor(
    private readonly sampleHalfLength: number,
    private readonly sampleHalfBeam: number
  ) {}

  update(dt: number, time: number, field: OceanWaveField, heelDeg: number, gustAmount: number): BoatMotionState {
    const st = this.state;

    // Windvane steering: slow heading wander + quicker corrections
    st.yaw = 0.032 * Math.sin(time * 0.29) + 0.018 * Math.sin(time * 0.83 + 2.1) + 0.008 * Math.sin(time * 1.9 + 0.7);
    st.yawRate =
      0.032 * 0.29 * Math.cos(time * 0.29) +
      0.018 * 0.83 * Math.cos(time * 0.83 + 2.1) +
      0.008 * 1.9 * Math.cos(time * 1.9 + 0.7);

    const c = Math.cos(st.yaw);
    const s = Math.sin(st.yaw);
    const sample = (lx: number, lz: number) => field.heightAt(lx * c + lz * s, -lx * s + lz * c);

    const bx = this.sampleHalfLength;
    const bz = this.sampleHalfBeam;
    const hBow = sample(bx, 0);
    const hStern = sample(-bx, 0);
    const hPort = sample(0.3, -bz);
    const hStbd = sample(0.3, bz);
    const hMid = sample(0, 0);

    const targetHeave = (hBow + hStern + hPort + hStbd + 2 * hMid) / 6;
    const targetPitch = Math.atan2(hBow - hStern, 2 * bx);
    const targetRoll = Math.atan2(hPort - hStbd, 2 * bz);

    if (!this.initialized) {
      this.heave.x = targetHeave;
      this.pitch.x = targetPitch;
      this.roll.x = targetRoll;
      this.initialized = true;
    }

    const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      stepSpring(this.heave, targetHeave, (2 * Math.PI) / 2.3, 0.55, h);
      stepSpring(this.pitch, targetPitch, (2 * Math.PI) / 2.6, 0.45, h);
      stepSpring(this.roll, targetRoll, (2 * Math.PI) / 3.4, 0.32, h);
    }

    // The displaced volume follows the local waterplane. Limit separation
    // caused by the lagging spring on steep, short waves.
    st.heave = targetHeave + .13 * Math.tanh((this.heave.x-targetHeave)*3.2);
    st.pitch = targetPitch + .052 * Math.tanh((this.pitch.x-targetPitch)*11);
    st.roll = targetRoll * .30 + this.roll.x * .70;

    const g = 0.55 * Math.sin(time * 0.21) + 0.3 * Math.sin(time * 0.57 + 1.3) + 0.15 * Math.sin(time * 1.31 + 0.4);
    st.gust = 1 + gustAmount * g;
    // Gusts add heel, but capped so the leeward topsides (and their livery) stay mostly dry
    st.heel = ((heelDeg * Math.PI) / 180) * Math.min(st.gust, 1.1);

    // Bow slam detection: bow dropping fast relative to the water right under it
    const bowY = st.heave + bx * Math.sin(st.pitch);
    const rel = bowY - hBow;
    const relV = dt > 0 ? (rel - this.prevBowRel) / dt : 0;
    this.prevBowRel = rel;
    st.bowImpact = rel < 0.45 && relV < -0.2 ? Math.min(1, (-relV - 0.2) * 1.6) : 0;

    return st;
  }
}

function stepSpring(sp: Spring, target: number, omega: number, zeta: number, h: number) {
  const acc = omega * omega * (target - sp.x) - 2 * zeta * omega * sp.v;
  sp.v += acc * h;
  sp.x += sp.v * h;
}
