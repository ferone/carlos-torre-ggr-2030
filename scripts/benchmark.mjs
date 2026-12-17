// Count completed 3D render submissions, excluding unrelated page animations.
// Main-thread scenes clear their WebGL drawing buffer on every frame. In
// worker mode the player acknowledges each rendered frame to the page.
// These rates describe the renderer. The display compositor can drop frames.
import { browser } from './chrome.mjs';
const args = process.argv.slice(2);
const sw = args.includes('--software');
const cpu4 = args.includes('--cpu4');
const modes = args.filter((arg) => !arg.startsWith('--'));
if (!modes.length) modes.push('auto');
const viewport = sw ? { width: 1440, height: 900 } : { width: 1800, height: 1100 };
const b = await browser(sw ? ['--use-angle=swiftshader'] : []);
try {
  for (const mode of modes) {
    const original = mode === 'original';
    if (!['original', 'auto', 'basic', 'eco', 'hd', 'fullhd', 'high', 'ultra'].includes(mode))
      throw new Error('Unrecognised benchmark mode ' + mode);
    const base = original
      ? (process.env.ORIGINAL_URL ?? 'https://cte.ikutu.app/')
      : (process.env.STUDIO_URL ?? 'http://localhost:5173/');
    const p = await b.newPage({ viewport, deviceScaleFactor: sw ? 1 : 2, reducedMotion: 'no-preference' });
    p.setDefaultTimeout(50000);
    const cdp = await p.context().newCDPSession(p);
    p.on('pageerror', (err) => console.error(err.message));
    await p.addInitScript((mode) => {
      if (mode !== 'original') localStorage.setItem('carlos-torre-3d-quality', mode);
      const samples = (window.studioSamples = []);
      const WorkerClass = window.Worker;
      window.Worker = class extends WorkerClass {
        constructor(...args) {
          super(...args);
          if (args[1]?.name === 'Yacht studio')
            this.addEventListener('message', ({ data }) => {
              if (data.kind === 'frame') samples.push(performance.now());
            });
        }
      };
      const target = WebGL2RenderingContext.prototype;
      const clear = target.clear;
      let active = false;
      target.clear = function (...args) {
        if (!active && this.canvas.closest?.('#yacht-studio')) {
          active = true;
          queueMicrotask(() => {
            active = false;
            samples.push(performance.now());
          });
        }
        return clear.apply(this, args);
      };
    }, mode);
    await p.goto(base + '#yacht-studio', { waitUntil: 'domcontentloaded' });
    const cv = p.locator('#yacht-studio canvas').first();
    await cv.waitFor();
    await cv.scrollIntoViewIfNeeded();
    await p.waitForFunction(() => window.studioSamples.length >= 8);
    await p
      .locator(original ? '[aria-label="Toggle fullscreen 3D studio"]' : '.view-buttons button:last-child')
      .first()
      .click();
    await p.waitForTimeout(sw ? 4300 : 2700);
    if (cpu4) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const { x, y, width, height } = await cv.boundingBox();
    const cx = x + 0.5 * width,
      cy = y + 0.5 * height;
    await p.mouse.move(cx, cy);
    await p.mouse.down();
    await cv.evaluate(
      (canvas, [cx, cy]) => {
        const start = performance.now();
        function orbit() {
          const t = (performance.now() - start) / 1000;
          canvas.dispatchEvent(
            new PointerEvent('pointermove', {
              pointerId: 1,
              buttons: 1,
              clientX: cx + cx * 0.4 * Math.sin(t * 1.8),
              clientY: cy + cy * 0.18 * Math.sin(t * 2.7),
            }),
          );
          if (t < 10) requestAnimationFrame(orbit);
        }
        orbit();
      },
      [cx, cy],
    );
    await p.waitForTimeout(1000);
    const result = await cv.evaluate(async (canvas) => {
      const start = performance.now();
      await new Promise((done) => setTimeout(done, 6500));
      const frames = window.studioSamples.filter((t) => t >= start);
      if (frames.length < 2) throw new Error('No 3D updates');
      const times = frames
        .slice(1)
        .map((t, i) => t - frames[i])
        .sort((a, b) => a - b);
      return {
        canvas: canvas.width + '×' + canvas.height,
        engine: canvas.dataset.engine === 'worker' ? 'worker' : 'page',
        frames: frames.length,
        fps: +((times.length * 1000) / (frames.at(-1) - frames[0])).toFixed(1),
        medianMs: +times[Math.floor(times.length * 0.5)].toFixed(1),
        p95Ms: +times[Math.floor(times.length * 0.95)].toFixed(1),
      };
    });
    console.log(
      sw ? 'software' : 'default',
      cpu4 ? '4× page throttling' : 'unthrottled',
      mode,
      JSON.stringify(result),
    );
    await p.mouse.up();
    await p.close();
  }
} finally {
  await b.close();
}
