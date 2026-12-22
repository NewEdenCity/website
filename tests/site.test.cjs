const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { test } = require('node:test');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const site = process.env.SITE_DIR || resolve(__dirname, '..');
const pageUrl = (file) => pathToFileURL(resolve(site, file)).href;

test('the atlas and its street scenes open directly from disk', { timeout: 60_000 }, async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (error) => errors.push(`${page.url()}: ${error.message}`));
    page.on('requestfailed', (request) => errors.push(`${request.url()}: ${request.failure().errorText}`));
    page.setDefaultTimeout(5_000);
    const atlas = pageUrl('index.html') + '?light=night';
    await page.goto(pageUrl('atlas.html') + '?light=night');
    await page.waitForURL(atlas);
    await page.locator('select').waitFor();
    assert.equal(await page.locator('#motion').textContent(), 'Play');

    const pins = await page.locator('.pin').evaluateAll((links) =>
      links.map((link) => ({ id: link.dataset.sceneLink, href: link.href })),
    );
    assert.ok(pins.some(({ id }) => id === 'city-hall'), 'City Hall must be on the atlas');
    assert.equal(new Set(pins.map(({ id }) => id)).size, pins.length, 'district pins must be unique');

    async function checkStreet(id) {
      assert.equal(await page.locator('body').getAttribute('data-district'), id);
      assert.equal(await page.locator('select').inputValue(), 'night');
      assert.equal(await page.locator('#motion').textContent(), 'Play');
      assert.ok(await page.locator('canvas').getAttribute('aria-label'));
      assert.ok(await page.locator('canvas').evaluate((canvas) =>
        canvas.getContext('2d').getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data[3] > 0,
      ), `${id} must paint its canvas`);
    }

    for (const { id, href } of pins) {
      await page.locator(`.pin[data-scene-link="${id}"]`).press('Enter');
      await page.waitForURL(href);
      await checkStreet(id);

      if (id === 'city-hall') {
        await page.getByRole('link', { name: 'Enter the mayor’s office' }).press('Enter');
        await page.waitForURL(pageUrl('mayors-office.html') + '?light=night');
        await checkStreet('mayors-office');
        await page.getByRole('link', { name: '← City Hall' }).press('Enter');
        await page.waitForURL(href);
      }

      await page.getByRole('link', { name: '← City Atlas' }).press('Enter');
      await page.waitForURL(atlas);
    }

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
