const assert = require('node:assert/strict');
const { readdirSync } = require('node:fs');
const { resolve } = require('node:path');
const { test } = require('node:test');
const { pathToFileURL } = require('node:url');
const { chromium, devices } = require('playwright');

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

test('the wasm rasterizer paints what the native 2d context paints', { timeout: 120_000 }, async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  });
  try {
    async function capture(file, useWasm) {
      const page = await browser.newPage({ reducedMotion: 'reduce' });
      if (!useWasm) {
        await page.route('**/scripts/wasm-runtime.js', (route) =>
          route.fulfill({ contentType: 'text/javascript', body: '' }));
      }
      await page.goto(pageUrl(file) + '?light=night');
      const counts = await page.evaluate(() => {
        const canvas = document.querySelector('canvas');
        const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
        const at = (x, y) => {
          const i = (y * canvas.width + x) * 4;
          return data[i + 3] > 0 && data[i] > 200 && data[i + 1] > 200 && data[i + 2] > 200;
        };
        let opaque = 0, bright = 0, moon = 0;
        for (let i = 0; i < data.length; i += 4) if (data[i + 3]) opaque++;
        for (let y = 0; y < canvas.height; y++) {
          for (let x = 0; x < canvas.width; x++) {
            if (at(x, y)) bright++;
            // The atlas night disc sits at (650, 23) with the moon drawn 20x20 around it.
            if (Math.abs(x - 650) < 14 && Math.abs(y - 23) < 14 && at(x, y)) moon++;
          }
        }
        return { opaque, bright, moon };
      });
      await page.close();
      return counts;
    }

    // The shim must install before city-light.js grabs the moon canvas, or the
    // night moon vanishes from every wasm page.
    const atlasWasm = await capture('index.html', true);
    const atlasNative = await capture('index.html', false);
    assert.ok(atlasWasm.moon > 0 && atlasNative.moon > 0,
      `the night moon must show, wasm saw ${atlasWasm.moon} pixels, native ${atlasNative.moon}`);
    assert.ok(atlasWasm.moon > atlasNative.moon * 0.7,
      `wasm moon pixels ${atlasWasm.moon} drifted from native ${atlasNative.moon}`);

    for (const [file, wasm, native] of [
      ['index.html', atlasWasm, atlasNative],
      ['mayors-office.html', await capture('mayors-office.html', true),
        await capture('mayors-office.html', false)],
    ]) {
      assert.ok(wasm.opaque > 0 && native.opaque > 0, `${file} must paint its canvas`);
      assert.ok(Math.abs(wasm.opaque - native.opaque) < native.opaque * 0.005,
        `${file}: wasm painted ${wasm.opaque} opaque pixels, native ${native.opaque}`);
      assert.ok(Math.abs(wasm.bright - native.bright) < Math.max(64, native.bright * 0.2),
        `${file}: wasm lit ${wasm.bright} bright pixels, native ${native.bright}`);
    }
  } finally {
    await browser.close();
  }
});

test('the rotate prompt follows phone orientation and remembers dismissal across scenes', { timeout: 60_000 }, async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  });
  const portrait = { width: 375, height: 667 };
  const landscape = { width: 667, height: 375 };
  const phone = { isMobile: true, hasTouch: true, viewport: portrait };
  try {
    const page = await browser.newPage(phone);
    const prompt = page.getByRole('dialog', { name: 'Rotate your phone' });
    await page.goto(pageUrl('index.html'));
    await prompt.waitFor();
    const icon = prompt.locator('.rotate-phone-icon');
    assert.equal(await icon.evaluate((element) => getComputedStyle(element).animationName), 'turn-phone');

    await page.setViewportSize(landscape);
    await prompt.waitFor({ state: 'hidden' });
    await page.goto(pageUrl('city-hall.html'));
    assert.equal(await prompt.isVisible(), false);
    assert.equal(await page.locator('.panorama-view').evaluate((view) =>
      view.offsetWidth === view.parentElement.clientWidth,
    ), true, 'the landscape panorama should fit the scene');

    await page.setViewportSize(portrait);
    await prompt.waitFor();
    await page.goto(pageUrl('index.html'));
    await prompt.waitFor();
    await prompt.getByRole('button', { name: 'Continue in portrait' }).click();
    await prompt.waitFor({ state: 'hidden' });

    const cityHall = page.locator('.pin[data-scene-link="city-hall"]');
    const cityHallUrl = await cityHall.evaluate((link) => link.href);
    await cityHall.press('Enter');
    await page.waitForURL(cityHallUrl);
    assert.equal(await prompt.isVisible(), false);

    const desktop = await browser.newPage({ viewport: portrait });
    await desktop.goto(pageUrl('index.html'));
    assert.equal(await desktop.getByRole('dialog').isVisible(), false);

    const foldable = await browser.newPage({ ...devices['Galaxy Z Fold 6'], reducedMotion: 'reduce' });
    const foldablePrompt = foldable.getByRole('dialog', { name: 'Rotate your phone' });
    foldable.setDefaultTimeout(5_000);
    for (const file of readdirSync(site).filter((file) => file.endsWith('.html'))) {
      await foldable.goto(pageUrl(file));
      await foldablePrompt.waitFor();
      const foldableIcon = foldablePrompt.locator('.rotate-phone-icon');
      assert.equal(await foldableIcon.evaluate((element) => getComputedStyle(element).animationName), 'none', file);
    }
  } finally {
    await browser.close();
  }
});
