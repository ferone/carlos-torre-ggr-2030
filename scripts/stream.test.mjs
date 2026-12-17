// Validate playback across fragment boundaries, reverse seeking, bounded requests
// and the native MP4 fallback. Use ephemeral browser contexts and no credentials.
import { browser } from './chrome.mjs';
import assert from 'node:assert/strict';

const origin = (process.argv[2] ?? 'http://localhost:5173').replace(/\/$/, '');
const b = await browser();
try {
  for (const test of ['ranges', 'no MSE', 'range ignored']) {
    const p = await b.newPage({ viewport: { width: 1100, height: 840 }, reducedMotion: 'reduce' });
    const errors = [],
      ranges = [];
    p.setDefaultTimeout(45000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('request', (req) => {
      if (req.url().includes('assembly-george.mp4')) ranges.push(req.headers().range);
    });
    if (test === 'no MSE')
      await p.addInitScript(() => {
        window.MediaSource = undefined;
      });
    if (test === 'range ignored') {
      await p.route('**/video/assembly-*.mp4*', async (route) => {
        if (route.request().resourceType() === 'fetch')
          return route.fulfill({ status: 200, body: 'ignored' });
        return route.continue();
      });
    }
    await p.goto(origin + '/#boat-build', { waitUntil: 'domcontentloaded' });
    const clip = p.locator('.film-stage video');
    const ready = () =>
      p.waitForFunction(() => {
        const v = document.querySelector('.film-stage video');
        return v && v.readyState >= 2 && !v.seeking && !v.error;
      });
    await ready();
    assert.equal(await clip.getAttribute('data-delivery'), test === 'ranges' ? 'ranges' : 'native');
    const play = p.locator('.playbar button').first();
    if (test === 'ranges') {
      await p.waitForTimeout(500);
      assert.equal(ranges.length, 1, 'Pause until the first interaction');
      const [a, z] = ranges[0].slice(6).split('-').map(Number);
      assert.ok(z - a < 350000 && z > a);
      const at = Date.now();
      await p.locator('.chapters button').nth(3).click();
      await ready();
      const elapsed = Date.now() - at;
      assert.ok(Math.abs((await clip.evaluate((v) => v.currentTime)) - 17.75) < 0.1);
      console.log('Initial bytes', z - a + 1, 'chapter jump', elapsed, 'ms');
      // Jump to the end without the intervening frames, then return to the start.
      await clip.evaluate((v) => {
        v.currentTime = 34.81;
      });
      await ready();
      await clip.evaluate((v) => {
        v.currentTime = 0;
        v.playbackRate = 2;
      });
      await ready();
      await play.click();
      await p.waitForFunction(() => document.querySelector('.film-stage video')?.ended, null, {
        timeout: 100000,
      });
      assert.ok((await clip.evaluate((v) => v.currentTime)) >= 34.98);
      assert.equal(await clip.getAttribute('data-delivery'), 'ranges');
      assert.ok(
        ranges.every((range) => /^bytes=\d+-\d+$/.test(range)),
        'All requests have a bounded end',
      );
    }
    await play.click();
    await p.waitForFunction(() => {
      const v = document.querySelector('.film-stage video');
      return v.currentTime > 0.18 && v.currentTime < 5 && !v.paused;
    });
    await play.click();
    await p.locator('.chapters button').nth(1).click();
    await ready();
    assert.ok(Math.abs((await clip.evaluate((v) => v.currentTime)) - 6.75) < 0.1);
    assert.deepEqual(errors, []);
    console.log(test, 'OK.', ranges.length, 'requests');
    await p.close();
  }
} finally {
  await b.close();
}
