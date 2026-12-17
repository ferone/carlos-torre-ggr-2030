import type { YachtModelId } from './types';

/**
 * Hull dimensions in metres. The cutter uses the builder's 36' sail plan.
 * The ketch represents the 1979 Belliure example, which draws more water
 * than the original Ibold lines plan. See docs/sources.md for limitations.
 */
export const designs = {
  'cape-george-36': {
    length: 10.9728,
    maxBeam: 3.2004,
    draft: 1.524,
    lwl: 9.5758,
    sternOverhang: 0.53,
    keelAft: -4.06,
    rudder: -4.48,
    mass: 10569,
    mastX: 0.82,
    airDraft: 15.18,
    boom: 4.98,
    sprit: 1.66,
  },
  'endurance-35': {
    length: 10.75,
    maxBeam: 3.35,
    draft: 1.7,
    lwl: 8.12,
    sternOverhang: 1.17,
    keelAft: -3.5,
    rudder: -3.94,
    mass: 8400,
    mastX: 1.38,
    airDraft: 14.0,
    boom: 3.94,
    sprit: 1.09,
  },
} as const;

// Reconstructed half-breadths read from the plan views, normalised to beam.
// Rows run from the aft transom to the stem at 5% of hull length intervals.
// The waterline rows are indexed over LWL instead of hull length.
const offsets = {
  'cape-george-36': {
    sheer: [
      0.59, 0.684, 0.76, 0.828, 0.88, 0.929, 0.964, 0.985, 0.997, 1, 0.997, 0.974, 0.944, 0.897, 0.833, 0.746,
      0.642, 0.511, 0.373, 0.196, 0.012,
    ],
    water: [
      0, 0.284, 0.461, 0.609, 0.707, 0.783, 0.843, 0.893, 0.922, 0.94, 0.948, 0.934, 0.897, 0.841, 0.768,
      0.676, 0.556, 0.416, 0.268, 0.126, 0,
    ],
    height: [
      0.92, 0.876, 0.825, 0.782, 0.752, 0.728, 0.709, 0.697, 0.691, 0.692, 0.699, 0.714, 0.736, 0.768, 0.81,
      0.861, 0.922, 0.994, 1.077, 1.17, 1.278,
    ],
    bodyDepth: [
      0, 0.24, 0.39, 0.49, 0.56, 0.63, 0.684, 0.725, 0.75, 0.765, 0.77, 0.758, 0.729, 0.685, 0.63, 0.557,
      0.473, 0.371, 0.266, 0.144, 0,
    ],
    keelRun: [
      1, 1, 1, 1, 0.991, 0.98, 0.963, 0.942, 0.92, 0.89, 0.856, 0.813, 0.766, 0.709, 0.644, 0.577, 0.495,
      0.398, 0.282, 0.143, 0,
    ],
  },
  'endurance-35': {
    sheer: [
      0.578, 0.637, 0.707, 0.772, 0.838, 0.904, 0.955, 0.987, 1, 0.996, 0.981, 0.956, 0.923, 0.876, 0.812,
      0.744, 0.647, 0.526, 0.387, 0.212, 0.013,
    ],
    water: [
      0, 0.24, 0.408, 0.56, 0.693, 0.794, 0.866, 0.915, 0.939, 0.948, 0.942, 0.927, 0.902, 0.86, 0.784, 0.687,
      0.559, 0.422, 0.284, 0.148, 0,
    ],
    height: [
      1.01, 0.957, 0.916, 0.89, 0.864, 0.846, 0.837, 0.834, 0.835, 0.842, 0.857, 0.878, 0.904, 0.934, 0.967,
      1.005, 1.05, 1.102, 1.158, 1.219, 1.28,
    ],
    bodyDepth: [
      0, 0.146, 0.271, 0.38, 0.472, 0.565, 0.629, 0.675, 0.706, 0.72, 0.72, 0.706, 0.678, 0.635, 0.582, 0.514,
      0.438, 0.351, 0.246, 0.13, 0,
    ],
    keelRun: [
      1, 1, 1, 1, 1, 1, 1, 1, 1, 0.998, 0.974, 0.88, 0.782, 0.703, 0.63, 0.557, 0.473, 0.38, 0.291, 0.15, 0,
    ],
  },
};

// Monotone cubic interpolation through the stations. Avoids overshooting the
// stem, the flat run of the keel or the maximum beam.
function fair(row: number[], u: number) {
  const x = Math.min(1, Math.max(0, u)) * (row.length - 1);
  const i = Math.min(Math.floor(x), row.length - 2);
  const t = x - i;
  const a = row[i],
    b = row[i + 1],
    d = b - a;
  const slope = (delta: number) => (delta * d > 0 ? (2 * d * delta) / (d + delta) : 0);
  const left = i ? slope(a - row[i - 1]) : d;
  const right = i + 2 < row.length ? slope(row[i + 2] - b) : d;
  return a + t * (left + t * (3 * d - 2 * left - right + t * (left + right - 2 * d)));
}

export function offsetsAt(model: YachtModelId, u: number) {
  const d = designs[model],
    row = offsets[model];
  const t = (u * d.length - d.sternOverhang) / d.lwl;
  const sheer = fair(row.height, u);
  const beamFactor = fair(row.sheer, u);
  const deck = (beamFactor * d.maxBeam) / 2;
  const water = Math.min(deck * 0.995, (fair(row.water, t) * d.maxBeam) / 2);
  const depth = fair(row.bodyDepth, t) * (model === 'cape-george-36' ? 1.064 : 0.943);
  const distanceFromPost = (u - 0.5) * d.length - d.keelAft;
  const rake = Math.max(0, Math.min(1, distanceFromPost / (model === 'cape-george-36' ? 0.48 : 0.38)));
  const keel = Math.max(depth, d.draft * fair(row.keelRun, t) * rake);
  // Counter and raked bow above the design waterline.
  const overhang =
    t < 0
      ? 0.35 * Math.pow((-t * d.lwl) / d.sternOverhang, 1.5)
      : t > 1
        ? ((sheer + 0.12) * (t - 1) * d.lwl) / (d.length - d.sternOverhang - d.lwl)
        : 0;
  return { water, depth, deck, sheer, beamFactor, keel, overhang };
}
