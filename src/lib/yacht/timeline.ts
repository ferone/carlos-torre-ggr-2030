export type Orbit = {
  theta: number;
  phi: number;
  radius: number;
  targetX: number;
  targetY: number;
  targetZ: number;
};

export const RUN_TIME = 35;
export const CHAPTERS = [0, 5, 11, 16, 21, 28] as const;
export const BUILD_STOPS = [0.15, 0.3, 0.45, 0.59, 0.79, 1];

// Arc, elevation, focus and dolly are driven by film time independently of
// the render rate. A Hermite spline keeps angular velocity continuous.
const shots = [
  //   s     yaw      phi     radius    focus x    y     z
  [0, -0.06, 1.48, 13.1, 0, -0.1, 0],
  [3.7, 0.45, 1.22, 11.6, 0, 0.0, 0],
  [6.8, 0.64, 0.67, 10.1, 0.1, 0.12, 0],
  [9, 0.14, 1.28, 7.6, -1.08, 0.32, 0],
  [11, -0.36, 0.94, 8.5, -0.6, 0.48, 0],
  [13.5, -0.77, 0.65, 11.2, -0.1, 0.77, 0],
  [16, -0.98, 0.95, 10.0, -0.2, 0.92, 0],
  [18.5, -0.79, 1.19, 7.3, -1.68, 0.84, 0],
  [21, -0.44, 1.39, 11.3, -0.2, 1.1, 0],
  [24, -0.15, 1.61, 18.9, 0.2, 5.2, 0],
  [27, 0.22, 1.65, 24.7, 0.6, 6.8, 0],
  [30, 0.64, 1.72, 23.8, 0.7, 6.4, 0],
  [32.6, 0.93, 1.68, 13.7, 1.55, 3.2, 0],
  [35, 0.57, 1.63, 12.8, 0.95, 2.0, 0],
];
export function filmShot(t: number): Orbit {
  const end = shots.length - 1;
  let i = 0;
  while (i < end - 1 && t > shots[i + 1][0]) i++;
  const [a, b, c, d] = [shots[Math.max(0, i - 1)], shots[i], shots[i + 1], shots[Math.min(end, i + 2)]];
  const duration = c[0] - b[0],
    k = Math.max(0, Math.min(1, (t - b[0]) / duration));
  function at(j: number) {
    const start = ((c[j] - a[j]) / (c[0] - a[0])) * duration;
    const finish = ((d[j] - b[j]) / (d[0] - b[0])) * duration;
    return b[j] + (c[j] - b[j]) * k * k * (3 - 2 * k) + k * (1 - k) * ((1 - k) * start - k * finish);
  }
  return { theta: at(1), phi: at(2), radius: at(3), targetX: at(4), targetY: at(5), targetZ: at(6) };
}
