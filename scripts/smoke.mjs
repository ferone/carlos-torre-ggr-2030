import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { PDFDocument } from 'pdf-lib';
import { browser } from './chrome.mjs';
import { AxeBuilder } from '@axe-core/playwright';

const hosts = process.argv.slice(2);
if (!hosts.length) hosts.push('http://localhost:5173', 'http://localhost:5174');
const dir = '.local-work/smoke';
mkdirSync(dir, { recursive: true });
const b = await browser();
const failures = [];
try {
  for (const origin of hosts) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 940 }, reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    // A public CDN can take longer than the local server on a cold request.
    p.setDefaultTimeout(origin.startsWith('https:') ? 30000 : 15000);
    p.on('pageerror', (err) => failures.push(origin + ' ' + err.message));
    p.on('response', (r) => {
      if (r.status() >= 400) failures.push(r.status() + ' ' + r.url());
    });
    p.on('console', (msg) => {
      if (msg.type() === 'error') failures.push(origin + ' ' + msg.text().slice(0, 200));
    });
    const capture = async (name) => p.screenshot({ path: dir + '/' + id + '-' + name + '.jpg', quality: 90 });
    const goto = async (selector) =>
      p
        .locator(selector)
        .first()
        .evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    const input = async (selector, value) =>
      p.locator(selector).evaluate((el, val) => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, val);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }, String(value));
    console.log('Checking ' + origin);
    await p.goto(origin);
    await p.waitForSelector('.hero');
    await p.evaluate(() => document.fonts.ready);
    const basque = (await p.locator('.campaign.basque').count()) === 1;
    const id = basque ? 'euskadi' : 'international';
    if (basque) {
      assert.equal(await p.locator('html').getAttribute('lang'), 'es');
      for (const lang of ['en', 'eu', 'es']) {
        await p.locator('button[lang=' + lang + ']').click();
        assert.equal(await p.locator('html').getAttribute('lang'), lang);
        assert.equal(
          await p.locator('a.dossier-link').getAttribute('href'),
          '/dossiers/euskadi-' + lang + '.pdf',
        );
      }
    }
    await p.locator('.hero .ghost').click();
    await p.locator('.donations button').first().click();
    await p.locator('.gift-type button').last().click();
    await input('.miles-field input', 3);
    await capture('gift');
    const config = await (await p.request.get(origin + '/api/campaign')).json();
    if (config.payments === 'off') {
      await p.locator('.support-modal button[type=submit]').click();
      assert.match(await p.locator('.draft').inputValue(), /3 NM/);
      await p.locator('.draft-box button.text-link').click();
    }
    await p.keyboard.press('Escape');
    await p.locator('.hero .primary').click();
    await p.waitForTimeout(600);
    const top = await p.locator('#partners').evaluate((el) => el.getBoundingClientRect().top);
    console.log('Partner anchor top', top);
    if (Math.abs(top - 72) > 15) failures.push(id + ' partners anchor ' + top);
    await p.locator('.ask .action.navy').click();
    const modal = p.locator('.support-modal');
    assert.equal(await modal.locator('select').inputValue(), basque ? 'institution' : 'title');
    await modal.locator('[name=name]').fill('Local Test');
    await modal.locator('[name=org]').fill('Campaign QA');
    await modal.locator('[name=email]').fill('test@example.invalid');
    await modal.locator('[name=meeting]').fill('Thursdays');
    await capture('meeting');
    if (!config.mailReady) {
      await modal.locator('button[type=submit]').click();
      assert.match(await modal.locator('.draft').inputValue(), /Campaign QA/);
      assert.match(await modal.locator('.draft').inputValue(), /Thursdays/);
    }
    await p.keyboard.press('Escape');
    const brief = await p.pdf({
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      path: dir + '/' + id + '-brief.pdf',
    });
    assert.equal((await PDFDocument.load(brief)).getPageCount(), 2);
    console.log('Support flow and native print OK');
    await goto('#boat-build');
    await p.waitForFunction(() => document.querySelector('.film-stage video')?.readyState >= 2);
    await p.locator('.chapters button').nth(3).click();
    await p.waitForFunction(
      () => Math.abs(document.querySelector('.film-stage video').currentTime - 17.75) < 0.15,
    );
    await p.locator('.playbar button').first().click();
    await p.waitForFunction(() => document.querySelector('.film-stage video').currentTime > 18);
    await p.locator('.playbar button').first().click();
    await p.locator('#boat-build .model-tabs button').last().click();
    await p.waitForFunction(() => {
      const v = document.querySelector('.film-stage video');
      return v?.dataset.file?.includes('endurance') && v.readyState >= 2;
    });
    await p.locator('.film-caption a').click();
    await p.waitForSelector('.view-toolbar');
    await p.waitForTimeout(500);
    const canvas = p.locator('#yacht-studio canvas');
    assert.equal(await canvas.getAttribute('aria-label'), 'Endurance 35 3D');
    await canvas.focus();
    await p.keyboard.press('ArrowRight');
    await p.locator('.view-toolbar select').last().selectOption('storm');
    await p.waitForTimeout(350);
    await capture('storm');
    await p.locator('.view-toolbar select').first().selectOption('interior');
    await p.locator('.room-panel select').selectOption({ index: 1 });
    await p.waitForTimeout(500);
    await capture('cabin');
    await p.locator('.view-buttons button').last().click();
    assert.equal(await p.locator('.studio-stage.full').count(), 1);
    await p.keyboard.press('Escape');
    await p.locator('.studio .split-heading button').first().click();
    await p.waitForSelector('.view-toolbar');
    await p.locator('.view-toolbar select').last().selectOption('daylight');
    await p.locator('.viewer-row button').first().click();
    await p.waitForFunction(() => {
      const n = +document.querySelector('.viewer-row input').value;
      return n > 0 && n < 0.2;
    });
    await p.locator('.viewer-row button').first().click();
    await input('.viewer-row input', 0.6);
    await p.waitForTimeout(500);
    await capture('assembly');
    await p.locator('.viewer-row button').nth(1).click();
    await p.waitForTimeout(350);
    await capture('explode');
    await p.locator('.samples button').first().click();
    await p.locator('.customizer input[type=text]').fill('Partner Preview');
    await p.locator('.swatches button').nth(2).click();
    await p.waitForTimeout(550);
    await capture('mark');
    const download = p.waitForEvent('download', { timeout: 30000 });
    await p.locator('.studio-exports button').last().click();
    const file = await download;
    await file.saveAs(dir + '/' + id + '-personalized.pdf');
    assert.equal(
      (
        await PDFDocument.load(await (await import('node:fs/promises')).readFile(await file.path()))
      ).getPageCount(),
      16,
    );
    console.log('Clip, 3D and personalized dossier OK');
    await goto('#route');
    await p.locator('.leg-options button').nth(4).click();
    await p.locator('#route .action').click();
    await p.waitForFunction(() => document.querySelector('#route video')?.readyState >= 2);
    await p.locator('.leg-options button').nth(5).click();
    await p.waitForFunction(() => Math.abs(document.querySelector('#route video').currentTime - 21) < 0.5);
    await p.locator('#route .action').click();
    await goto('#dossier');
    await p.locator('.book img').evaluate((img) => img.decode());
    await capture('dossier');
    await p.locator('.book').evaluate((el) => el.focus());
    const audit = await new AxeBuilder({ page: p })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    for (const v of audit.violations)
      failures.push([id, v.id, v.nodes.map((n) => n.target.join(' ')).slice(0, 15)]);
    console.log('Route, book and accessibility audit complete');
    await ctx.close();
  }
} finally {
  await b.close();
}
if (failures.length) {
  console.error(JSON.stringify(failures));
  process.exitCode = 1;
}
