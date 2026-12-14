// Run with node --test tests/firstVisit.browser.mjs and Playwright installed.
// PROMPTLY_PLAYWRIGHT_ROOT can point to a shared Playwright installation.
// PROMPTLY_TEST_URL can point to an existing local dev server.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { MODULES } from '../src/data/modules.ts';

const require = createRequire(process.env.PROMPTLY_PLAYWRIGHT_ROOT || import.meta.url);
const { chromium } = require('playwright');
let browser;
let server;
let base;

before(async () => {
  if (process.env.PROMPTLY_TEST_URL) {
    base = new URL('/', process.env.PROMPTLY_TEST_URL).href;
  } else {
    server = await createServer({
      configLoader: 'runner',
      server: { host: '127.0.0.1', port: 5194 },
      cacheDir: join(tmpdir(), 'promptly-first-visit-vite'),
    });
    await server.listen();
    base = server.resolvedUrls.local[0];
  }
  browser = await chromium.launch({
    headless: true,
    chromiumSandbox: true,
    executablePath: process.env.PROMPTLY_CHROME,
  });
}, { timeout: 30_000 });

after(async () => {
  await browser?.close();
  await server?.close();
});

async function withFreshPage(run, width = 390) {
  const context = await browser.newContext({ viewport: { width, height: 844 } });
  try {
    await context.route('**/*', (route) => route.request().url().startsWith(base) ? route.continue() : route.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(12_000);
    await run(page);
  } finally {
    await context.close();
  }
}

function address(page) {
  return page.url().slice(base.length - 1);
}

test('fresh guest opens Ethics directly and can skip optional setup without losing the URL', { timeout: 45_000 }, async () => {
  await withFreshPage(async (page) => {
    const destination = '/modules/ethics?step=video#main-content';
    await page.goto(base + destination.slice(1));
    await page.getByRole('heading', { name: 'Ethical AI Usage', exact: true }).first().waitFor();
    assert.equal(address(page), destination);
    assert.equal(await page.getByRole('heading', { name: 'Make Promptly yours' }).count(), 0);

    const personalized = '/teacher?class=sample&tab=insights#main-content';
    await page.goto(base + personalized.slice(1));
    const skip = page.getByRole('button', { name: 'Continue as guest' });
    await skip.waitFor();
    const next = new URL(page.url()).searchParams.get('next');
    assert.equal(next, personalized);
    await skip.click();
    await page.waitForURL(base + personalized.slice(1));
    assert.equal(address(page), personalized);
    assert.equal(await page.evaluate(() => localStorage.getItem('promptly-learner-v1:user:guest')), null);
  });
});

for (const width of [390, 1440]) {
  test(`the ${width}px homepage shows the original hero and remembers the news pause control`, { timeout: 45_000 }, async () => {
    await withFreshPage(async (page) => {
      const pageErrors = [];
      page.on('pageerror', (error) => pageErrors.push(error.message));
      await page.goto(base);
      const hero = page.locator('[data-tour-target="hero"]');
      await hero.getByRole('heading', { name: /Understand AI.*Use it wisely.*Think critically/i }).waitFor();
      const news = page.getByRole('region', { name: 'AI in the news' });
      const photos = page.getByRole('heading', { name: /Short lessons.*Real practice/i });
      await photos.waitFor();
      await news.waitFor();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.ok((await news.boundingBox()).y < (await photos.boundingBox()).y);
      assert.ok((await photos.boundingBox()).y < (await page.locator('#modules').boundingBox()).y);

      const pause = page.getByRole('button', { name: 'Pause scrolling' });
      await pause.click();
      const play = page.getByRole('button', { name: 'Play scrolling' });
      await play.waitFor();
      await page.reload();
      await play.click();
      await pause.waitFor();
      assert.deepEqual(pageErrors, []);
    }, width);
  });
}

test('all seven module rows launch directly and the graph can be toggled', { timeout: 45_000 }, async () => {
  await withFreshPage(async (page) => {
    await page.goto(base + 'modules');
    const list = page.getByRole('list', { name: 'Course modules' });
    const links = list.getByRole('link', { name: /^Start / });
    await links.first().waitFor();
    assert.deepEqual(await links.evaluateAll(els => els.map(el => el.getAttribute('href'))),
      MODULES.map(({ id }) => `/modules/${id}`));
    assert.deepEqual(await list.locator('li > span').allTextContents(), ['1', '2', '3', '4', '5', '6', '7']);
    await page.getByRole('button', { name: 'Show network map' }).click();
    await page.getByText(/Lines show suggested pathways/).waitFor();
    await page.getByRole('button', { name: 'Show course list' }).click();
    await list.getByRole('link', { name: 'Start Ethical AI Usage' }).click();
    await page.waitForURL(base + 'modules/ethics');
    assert.equal(address(page), '/modules/ethics');
  });
});
