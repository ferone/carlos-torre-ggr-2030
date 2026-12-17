// Simulate interrupted imports and a worker that silently fails to initialise.
// Use a production build because the dev server serves TypeScript modules directly.
import assert from 'node:assert/strict';
import { browser } from './chrome.mjs';

const origin = (process.argv[2] ?? 'http://localhost:4173').replace(/\/$/, '');
const b = await browser();
try {
  for (const scenario of ['interrupted import', 'stalled worker']) {
    const p = await b.newPage({ viewport: { width: 1248, height: 900 } });
    const errors = [];
    p.on('pageerror', (err) => errors.push(err.message));
    if (scenario === 'interrupted import') {
      await p.route('**/assets/ct-v1-player.js', (route) => route.abort('failed'), { times: 1 });
    } else {
      await p.addInitScript(() => {
        const WorkerClass = window.Worker;
        window.Worker = class extends WorkerClass {
          constructor(url, options) {
            super(
              options?.name === 'Yacht studio'
                ? URL.createObjectURL(new Blob([''], { type: 'text/javascript' }))
                : url,
              options,
            );
          }
        };
      });
    }
    await p.goto(origin + '/?studio=hd#yacht-studio', { waitUntil: 'domcontentloaded' });
    if (scenario === 'interrupted import') {
      const fallback = p.locator('.no-webgl');
      await fallback.locator('.studio-film').click();
      await p.locator('.film-dialog[open]').waitFor();
      await p.keyboard.press('Escape');
      await p.locator('.film-dialog').waitFor({ state: 'detached' });
      await p.locator('.studio-stage.full').waitFor();
      await fallback.locator('.action').click();
    } else {
      await p.locator('.studio-poster .studio-film').waitFor();
    }
    await p.waitForFunction(() => document.querySelector('.meter')?.textContent.includes('FPS'));
    const canvas = p.locator('.viewport canvas');
    if (scenario === 'stalled worker') {
      // Three.js stamps the main canvas with its own data-engine version.
      assert.ok(await canvas.evaluate((el) => !!el.getContext('webgl2')));
    } else assert.equal(await canvas.getAttribute('data-engine'), 'worker');
    assert.equal(
      Math.max(...(await p.locator('.render-mode span').textContent()).split(' × ').map(Number)),
      1280,
    );
    assert.deepEqual(errors, []);
    console.log(scenario, 'recovered with live camera and speed meter');
    await p.close();
  }
} finally {
  await b.close();
}
