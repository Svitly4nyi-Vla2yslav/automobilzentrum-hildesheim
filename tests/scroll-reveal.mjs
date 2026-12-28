import { chromium } from 'playwright';
import { createServer } from 'vite';
import assert from 'node:assert/strict';

const server = await createServer({ envDir: false, envPrefix: 'AMZ_TEST_', server: { host: '127.0.0.1', port: 5186 } });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, headless: true, args: ['--no-sandbox'] });
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport, reducedMotion: 'no-preference' });
    await page.goto('http://127.0.0.1:5186/');
    const photo = page.locator('.purchase-image');
    await photo.waitFor({ state: 'attached' });
    await page.waitForFunction(() => document.querySelector('.purchase-image')?.dataset.revealState === 'pending');
    assert.equal(await photo.evaluate(el => getComputedStyle(el).opacity), '0');
    await photo.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('.purchase-image')?.dataset.revealState === 'entered');
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.purchase-image')).opacity === '1');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), viewport.width);
    await page.evaluate(() => window.scrollTo(0, 0));
    await photo.scrollIntoViewIfNeeded();
    assert.equal(await photo.getAttribute('data-reveal-state'), 'entered');
    await page.close();

    const reduced = await browser.newPage({ viewport, reducedMotion: 'reduce' });
    await reduced.goto('http://127.0.0.1:5186/');
    const target = reduced.locator('.purchase-image');
    await target.waitFor({ state: 'attached' });
    assert.equal(await target.evaluate(el => getComputedStyle(el).opacity), '1');
    assert.equal(await target.evaluate(el => getComputedStyle(el).animationName), 'none');
    await reduced.goto('http://127.0.0.1:5186/admin');
    assert.equal(await reduced.locator('[data-reveal]').count(), 0);
    await reduced.close();
  }
} finally {
  await browser?.close();
  await server.close();
}
