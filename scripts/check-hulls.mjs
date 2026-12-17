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
} finally {
  await vite.close();
}
