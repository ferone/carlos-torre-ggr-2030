import assert from 'node:assert/strict';
import { createServer } from 'vite';
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  configFile: false,
  optimizeDeps: { noDiscovery: true, include: [] },
});
try {
  const { hullDims, hullSectionAt, DWL_Y, computeWaterlineProfile, drivetrainLayout } =
    await vite.ssrLoadModule('/src/lib/yacht/hull.ts');
  for (const id of ['cape-george-36', 'endurance-35']) {
    const design = hullDims(id);
    let volume = 0,
      beam = 0,
      draft = 0;
    for (let i = 0; i < 1000; i++) {
      const section = hullSectionAt(id, (i + 0.5) / 1000);
      let last = section.point(0);
      for (let j = 1; j <= 100; j++) {
        const point = section.point(j / 100);
        const [y, z] = point;
        assert.ok(y + 1e-8 >= last[0] && z >= 0 && Number.isFinite(z), 'unfair section at ' + i);
        const depth = Math.max(0, Math.min(y, DWL_Y) - last[0]);
        volume += ((last[1] + z) * depth * design.length) / 1000;
        beam = Math.max(beam, 2 * z);
        last = point;
      }
      draft = Math.max(draft, DWL_Y - section.keelY);
    }
    const wl = computeWaterlineProfile(id),
      lwl = wl.xMax - wl.xMin;
    const displacement = volume * 1025;
    console.log(id, { beam, draft, lwl, displacement, prop: drivetrainLayout(id).propPos });
    assert.ok(Math.abs(beam - design.maxBeam) < 0.01);
    assert.ok(Math.abs(draft - design.draft) < 0.01);
    assert.ok(Math.abs(lwl - design.lwl) < 0.06);
    assert.ok(Math.abs(displacement / design.mass - 1) < 0.05, 'check displacement');
  }
  const { AutoQuality, renderSize, requestedMode } = await vite.ssrLoadModule('/src/lib/yacht/resolution.ts');
  assert.equal(requestedMode('4k'), 'ultra');
  assert.equal(requestedMode('lite'), 'basic');
  assert.equal(requestedMode('unknown'), undefined);
  assert.deepEqual(renderSize(640, 360, 3840, 4096), { width: 3840, height: 2160 });
  assert.deepEqual(renderSize(360, 640, 3840, 2048), { width: 1152, height: 2048 });
  const square = renderSize(700, 700, 3840, 4096);
  assert.ok(square.width === square.height && square.width < 3320);
  const auto = new AutoQuality();
  const simulate = (n, ms) => {
    for (let i = 0; i < n; i++) auto.sample(ms);
    return auto.mode;
  };
  auto.reset(3400, false);
  assert.equal(auto.mode, 'fullhd');
  assert.equal(simulate(1, 270), 'fullhd', 'Ignore a single startup stall');
  assert.equal(simulate(475, 16.67), 'ultra', 'Upshift after sustained good frame times');
  assert.equal(simulate(45, 33.3), 'high', 'Recover quickly if a requested level is expensive');
  assert.equal(simulate(740, 16.67), 'high', 'Do not keep retrying a failed upshift');
  assert.equal(simulate(75, 55), 'basic');
  auto.reset(900, true);
  assert.equal(auto.mode, 'hd');
  assert.equal(simulate(800, 16.67), 'fullhd');
  auto.reset(1800, false);
  assert.equal(simulate(160, 33.33), 'fullhd', 'Do not lose detail on a capped 30 Hz display');
  assert.equal(simulate(250, 33.33), 'fullhd', 'No oscillation at a stable cap');
  assert.equal(simulate(150, 50), 'basic', 'Still detect further slowdown');
  auto.reset(1350, true, true);
  assert.equal(simulate(180, 34), 'basic', 'Software rendering starts in Lite');
  for (let i = 0; i < 420 && auto.mode === 'basic'; i++) auto.sample(16.67);
  assert.equal(auto.mode, 'eco', 'Fast software renderers can use Eco');
  assert.equal(simulate(150, 30), 'basic', 'Reject a costly software upgrade');
  assert.equal(simulate(620, 16.67), 'basic', 'Avoid retrying a failed software promotion');
  auto.reset(2200, false);
  assert.equal(simulate(54, 29), 'hd', 'Step down after sustained delays');
  assert.equal(simulate(150, 20), 'hd', 'Keep a real gain from reducing resolution');
  assert.equal(simulate(1, 1900), 'hd', 'A single stall should not drive adaptation');
  console.log('Auto quality stability, preset links and render limits OK');
} finally {
  await vite.close();
}
