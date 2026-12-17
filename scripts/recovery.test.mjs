// Simulate interrupted imports and a worker that silently fails to initialise.
// Use a production build because the dev server serves TypeScript modules directly.
import assert from 'node:assert/strict';
import { browser } from './chrome.mjs';

const origin = (process.argv[2] ?? 'http://localhost:4173').replace(/\/$/, '');
const b = await browser();
try {
  // A stale or incomplete service response should only disable the integration.
  // Opening the page underneath the viewer must preserve the running WebGL canvas.
  const direct = await b.newPage({ viewport: { width: 1248, height: 900 } });
  const unrelated = [],
    faults = [];
  direct.on('pageerror', (err) => faults.push(err.message));
  direct.on('request', (req) => {
    const path = new URL(req.url()).pathname;
    if (/\.(mp4|webp|pdf|jpe?g)$/.test(path) && !path.endsWith('-loading.webp')) unrelated.push(path);
  });
  await direct.route('**/api/campaign', (route) => route.fulfill({ json: {} }));
  // A missed speculative preload still has the regular import as its second chance.
  await direct.route('**/assets/ct-v1-player.js', (route) => route.abort('failed'), { times: 1 });
  await direct.goto(origin + '/?studio=lite&boat=endurance#yacht-studio', { waitUntil: 'domcontentloaded' });
  await direct.waitForFunction(() => document.querySelector('.meter')?.textContent.includes('FPS'));
  const original = await direct.locator('.viewport canvas').elementHandle();
  assert.equal(await original.getAttribute('aria-label'), 'Endurance 35 3D');
  await direct.locator('.view-toolbar select').first().selectOption('cockpit');
  assert.deepEqual(unrelated, []);
  await direct.keyboard.press('Escape');
  await direct.locator('#partners').waitFor({ state: 'attached' });
  await direct.waitForFunction(
    () => Math.abs(document.querySelector('#yacht-studio').getBoundingClientRect().top - 72) < 12,
  );
  await direct.locator('.studio-exports button:enabled').first().waitFor();
  assert.ok(await original.evaluate((el) => el === document.querySelector('.viewport canvas')));
  assert.equal(await direct.locator('.view-toolbar select').first().inputValue(), 'cockpit');
  assert.equal(await direct.locator('.raised').count(), 0);
  assert.deepEqual(faults, []);
  await direct.close();
  console.log('Isolated 3D startup, incomplete campaign record and exit OK');

  for (const scenario of ['interrupted import', 'stalled worker']) {
    const p = await b.newPage({ viewport: { width: 1248, height: 900 } });
    const errors = [];
    p.on('pageerror', (err) => errors.push(err.message));
    if (scenario === 'interrupted import') {
      // Fail both the preload and normal import until the manual retry changes the URL.
      await p.route('**/assets/ct-v1-player.js', (route) => route.abort('failed'));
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
