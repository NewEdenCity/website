const assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const { createHash } = require('node:crypto');
const { resolve } = require('node:path');
const { test } = require('node:test');
const { pathToFileURL } = require('node:url');
const { chromium, devices } = require('playwright');

const site = process.env.SITE_DIR || resolve(__dirname, '..');
const pageUrl = (file) => pathToFileURL(resolve(site, file)).href;
const fullMoon = new Date('2027-01-22T17:48:00Z');
const newMoon = new Date('2027-01-07T23:26:00Z');

test('the embedded renderer matches its Blood source', () => {
  const source = readFileSync(resolve(site, 'wasm/render.blood'));
  const embedded = readFileSync(resolve(site, 'scripts/wasm-binary.js'), 'utf8');
  assert.ok(embedded.startsWith(`// render.blood sha256: ${createHash('sha256').update(source).digest('hex')}\n`));
});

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

test('paused scenes restore the same frame after changing light modes', { timeout: 60_000 }, async () => {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await page.goto(pageUrl('city-hall.html') + '?light=daylight');
    const checksum = () => page.locator('canvas').evaluate((canvas) => {
      const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      let hash = 2166136261;
      for (let i = 0; i < data.length; i += 16) hash = Math.imul(hash ^ data[i], 16777619);
      return hash >>> 0;
    });
    const original = await checksum();
    const select = page.locator('select');
    for (const mode of ['sunset', 'sundown', 'night', 'daylight']) await select.selectOption(mode);
    assert.equal(await checksum(), original);
  } finally { await browser.close(); }
});

test('atlas pins stay tappable and focused pins stay visible above notes', { timeout: 60_000 }, async () => {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
  try {
    const page = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width: 360, height: 740 }, reducedMotion: 'reduce' });
    await page.goto(pageUrl('index.html'));
    await page.getByRole('button', { name: 'Continue in portrait' }).click();
    const pin = page.locator('.pin[data-scene-link="city-hall"]');
    const diamond = await pin.evaluate((element) => {
      const box = element.getBoundingClientRect(), style = getComputedStyle(element, '::after');
      return [box.x + box.width / 2, box.y + parseFloat(style.top) + 5];
    });
    await Promise.all([page.waitForURL(/city-hall.html/), page.touchscreen.tap(...diamond)]);

    await page.goto(pageUrl('index.html'));
    await page.locator('.city-notes-toggle').click();
    await page.locator('.pin[data-scene-link="city-hall"]').focus();
  } finally { await browser.close(); }
});

test('ambience stops when its page loses focus and starts again on return', { timeout: 60_000 }, async () => {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
  try {
    const page = await browser.newPage();
    await page.goto(pageUrl('city-hall.html'));
    await page.locator('.ambience-toggle').click();
    await page.waitForFunction(() => document.querySelector('.ambience-toggle').getAttribute('aria-pressed') === 'true');
    assert.equal(await page.locator('.ambience-toggle').getAttribute('aria-pressed'), 'true');
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    assert.equal(await page.evaluate(() => document.querySelector('.ambience-toggle').getAttribute('aria-pressed')), 'true');
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('audio')].every((track) => track.paused)), true);
  } finally { await browser.close(); }
});

test('the wasm rasterizer paints what the native 2d context paints', { timeout: 120_000 }, async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  });
  try {
    async function capture(file, useWasm, time = fullMoon) {
      const page = await browser.newPage({ reducedMotion: 'reduce' });
      await page.clock.setFixedTime(time);
      if (!useWasm) {
        await page.route('**/scripts/wasm-runtime.js', (route) =>
          route.fulfill({ contentType: 'text/javascript', body: '' }));
      }
      await page.goto(pageUrl(file) + '?light=night');
      const counts = await page.evaluate(() => {
        const canvas = document.querySelector('canvas');
        const context = canvas.getContext('2d');
        const renderer = context instanceof CanvasRenderingContext2D ? 'native' :
          window.NewEdenWasm && context.surface ? 'wasm' : 'unknown';
        const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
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
        return { opaque, bright, moon, renderer };
      });
      await page.close();
      assert.equal(counts.renderer, useWasm ? 'wasm' : 'native', `${file}: unexpected canvas renderer`);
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

    assert.equal((await capture('index.html', true, newMoon)).moon, 0);

    for (const file of readdirSync(site).filter((name) => name.endsWith('.html') && name !== 'atlas.html')) {
      const wasm = file === 'index.html' ? atlasWasm : await capture(file, true);
      const native = file === 'index.html' ? atlasNative : await capture(file, false);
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

test('the atlas preserves gradients, paths, train lettering and frame boundaries', async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await page.goto(pageUrl('index.html') + '?light=daylight');
    const result = await page.evaluate(async () => {
      const g = makeCanvas(32, 32).getContext('2d');
      const gradient = g.createLinearGradient(0, 0, 0, 9);
      ['#ff0000', '#00ff00', '#0000ff', '#ffffff'].forEach((color, i) =>
        gradient.addColorStop(i / 3, color));
      g.fillStyle = gradient;
      g.fillRect(0, 0, 1, 9);
      const colors = [1, 4, 7].map((y) => [...g.getImageData(0, y, 1, 1).data]);

      line(g, [[2, 2], [28, 2], [28, 28]], 2, '#ffffff');
      const open = g.getImageData(12, 12, 1, 1).data[3];
      g.closePath();
      g.stroke();
      const closed = g.getImageData(12, 12, 1, 1).data[3];
      g.clearRect(0, 0, 32, 32);
      drawTrain(g, 16, 16, 0, 1, 1);
      const ink = g.getImageData(12, 12, 8, 5).data;
      const letters = Array.from({ length: 40 }, (_, i) =>
        ink[4 * i] === 41 && ink[4 * i + 1] === 72 && ink[4 * i + 2] === 84 ? '#' : '.').join('');

      let copies = 0;
      const present = ctx.surface.present;
      ctx.surface.present = () => { copies++; present(); };
      draw(0); // Both ferries pass under bridges.
      await Promise.resolve();
      ctx.surface.present = present;
      return { colors, open, closed, letters, copies, clips: ctx.surface.clipCount };
    });
    const expected = [[128, 128, 0, 255], [0, 128, 128, 255], [128, 128, 255, 255]];
    result.colors.forEach((color, i) =>
      assert.ok(color.every((n, j) => Math.abs(n - expected[i][j]) <= 1), `gradient interval ${i}`));
    assert.equal(result.open, 0);
    assert.equal(result.closed, 255);
    assert.equal(result.letters, ['#.#.###.', '###.#...', '###.##..', '#.#.#...', '#.#.###.'].join(''));
    assert.equal(result.copies, 1);
    assert.equal(result.clips, 0);
  } finally {
    await browser.close();
  }
});

test('the South Bank daytime train clears the left edge before resetting', async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await page.goto(pageUrl('south-bank.html') + '?light=daylight');
    const tail = await page.evaluate(async () => {
      let nextFrame;
      window.requestAnimationFrame = (callback) => { nextFrame = callback; };
      document.querySelector('#motion').click();
      const g = document.querySelector('canvas').getContext('2d');
      const samples = [];
      for (let ms = 0; ms <= 17500; ms += 100) {
        nextFrame(ms);
        await Promise.resolve();
        if (ms !== 15500 && ms !== 17000 && ms !== 17500) continue;
        const pixels = g.getImageData(0, 219, 100, 60).data;
        let right = -1;
        for (let i = 0; i < pixels.length; i += 4) {
          if (pixels[i] === 255 && pixels[i + 1] === 242 && pixels[i + 2] === 199)
            right = Math.max(right, (i / 4) % 100);
        }
        samples.push(right);
      }
      return samples;
    });
    assert.ok(tail[0] > tail[1] && tail[1] >= 0 && tail[2] === -1, `train tail at ${tail}`);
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
    await page.waitForFunction(() => {
      const view = document.querySelector('section');
      const overflow = view.scrollWidth - view.clientWidth;
      return overflow > 0 && Math.abs(view.scrollLeft - overflow / 2) <= 1;
    });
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
    await desktop.evaluate(() => {
      document.documentElement.dataset.travel = 'arriving';
      document.querySelector('section').getAnimations()[0].pause();
    });
    await desktop.emulateMedia({ reducedMotion: 'reduce' });
    await desktop.waitForFunction(() => getComputedStyle(document.querySelector('.pin')).opacity === '1');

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
