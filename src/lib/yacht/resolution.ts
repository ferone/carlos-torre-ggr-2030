/** Resolution refers to the longest canvas edge, independent of CSS and device scaling. */
export const sizes = { basic: 640, eco: 960, hd: 1280, fullhd: 1920, high: 2560, ultra: 3840 } as const;
export type RenderMode = 'auto' | keyof typeof sizes;
export const modesBySize = Object.keys(sizes) as Array<keyof typeof sizes>;

/** Share a specific fullscreen preset without overwriting the visitor's preference. */
export function requestedMode(query: string | null): RenderMode | undefined {
  switch (query) {
    case 'auto':
    case 'eco':
    case 'hd':
    case 'fullhd':
      return query;
    case 'lite':
      return 'basic';
    case 'qhd':
      return 'high';
    case '4k':
      return 'ultra';
    default:
      return undefined;
  }
}

export function renderSize(width: number, height: number, edge: number, maxSize: number) {
  const scale = Math.min(
    Math.min(edge, maxSize) / Math.max(width, height),
    Math.sqrt(11e6 / (width * height)),
  );
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** Auto adapts to sustained missed frames, ignoring startup, tab changes and resize spikes.
 * Manual modes never change in response to frame rate. A failed upshift limits further
 * attempts until the viewport or user preference changes. */
export class AutoQuality {
  private level = 3;
  private ceiling = 4;
  private settled = 0;
  private elapsed = 0;
  private count = 0;
  private missed = 0;
  private sinceUpshift = Infinity;
  private beforeReduction = 0;
  private stableLimit = 0;

  get mode() {
    return modesBySize[this.level];
  }
  reset(nativeEdge: number, lowPower: boolean, software = false) {
    this.ceiling = software ? 2 : nativeEdge > 2900 ? 5 : nativeEdge > 1600 ? 4 : 3;
    this.level = software ? 0 : lowPower ? 2 : 3;
    this.beforeReduction = 0;
    this.stableLimit = 0;
    this.sinceUpshift = Infinity;
    this.skip();
  }
  skip() {
    this.settled = 0;
    this.elapsed = 0;
    this.count = 0;
    this.missed = 0;
  }

  sample(ms: number) {
    if (ms <= 0) {
      this.skip();
      return false;
    }
    // A one-off compile, resize or background task should have limited weight.
    ms = Math.min(ms, 80);
    this.sinceUpshift += ms;
    this.settled += ms;
    if (this.settled < 450) return false;
    this.elapsed += ms;
    this.count++;
    if (ms > 24) this.missed++;
    const average = this.elapsed / this.count;
    const slow =
      this.elapsed >= 1050 &&
      average > this.stableLimit &&
      (average > 23.5 || this.missed / this.count > 0.36);
    const fast = this.elapsed >= 3000 && average < 18.5 && this.missed / this.count < 0.085;
    if (fast) {
      this.beforeReduction = 0;
      this.stableLimit = 0;
    }
    if (
      slow &&
      this.beforeReduction &&
      average <= 37 &&
      Math.abs(1 - average / this.beforeReduction) < 0.08
    ) {
      // A capped browser (for example 30 Hz) or CPU-bound page can show
      // identical pacing at two sizes. Keep the sharper one until the rate
      // changes. A real slow-down still triggers another reduction.
      this.level = Math.min(this.ceiling, this.level + 1);
      this.stableLimit = Math.min(40, average * 1.15);
      this.beforeReduction = 0;
    } else if (slow && this.level > 0) {
      const step = average > 45 ? 2 : 1;
      this.level = Math.max(0, this.level - step);
      const failedUpgrade = this.sinceUpshift < 9000;
      if (failedUpgrade) this.ceiling = this.level;
      this.beforeReduction = !failedUpgrade && step === 1 ? average : 0;
      this.sinceUpshift = Infinity;
    } else if (fast && this.level < this.ceiling) {
      this.level++;
      this.sinceUpshift = 0;
    } else {
      if (this.elapsed >= 3000) {
        this.beforeReduction = 0;
        this.skip();
      }
      return false;
    }
    this.skip();
    return true;
  }
}
