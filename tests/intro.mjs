import { chromium } from 'playwright';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const server = await createServer({envDir:false,envPrefix:"AMZ_TEST_", server: { host: '127.0.0.1', port: 5182 } });
await server.listen();
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
try {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport });
    await page.route('**/api/vehicles', route => route.fulfill({ json: [] }));
    await page.goto('http://127.0.0.1:5182/');
    await page.locator('.intro').waitFor();
    await page.locator('.parking-art img').evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
    // The local yellow pulse must peak only after the logo has docked,
    // before the reveal, and be extinguished by the time the intro ends.
    const flash = page.locator('.parking-flash');
    assert.equal(await flash.locator('.parking-flash-core').count(), 2);
    const pulse = await flash.evaluate(el => {
      const animation = el.getAnimations().find(a => a.animationName === 'parking-flash');
      if (!animation) throw new Error('Final yellow pulse is missing');
      const originalTime = animation.currentTime;
      animation.pause();
      const samples = [1900, 2550, 3000].map(time => {
        animation.currentTime = time;
        return Number(getComputedStyle(el).opacity);
      });
      animation.currentTime = originalTime;
      animation.play();
      return samples;
    });
    assert.deepEqual(pulse, [0, 1, 0]);
    const video = page.locator('.hero-film');
    assert.match(await video.getAttribute('src'), viewport.width > 850 ? /automotive-loop\.webm$/ : /hero-mobile\.mp4$/);
    assert.equal(await video.evaluate(v => v.muted && v.loop && v.playsInline), true);
    await video.evaluate(video => {
      if (video.readyState >= 2) return;
      return new Promise((resolve, reject) => {
        video.addEventListener('loadeddata', resolve, { once: true });
        video.addEventListener('error', reject, { once: true });
      });
    });
    if (process.env.CAPTURE_INTRO) {
      const dir = `/tmp/amz-parking-qa/normal/${viewport.width}`;
      await mkdir(dir, { recursive: true });
      // Freeze only the intro's actual CSS animations at each choreography beat.
      for (const time of [0, 400, 900, 1400, 1900, 2300, 2550, 2600, 2850, 3100, 3350]) {
        const captured = await page.evaluate(time => {
          const intro = document.querySelector('.intro');
          if (!intro) return false;
          intro.getAnimations({ subtree: true }).forEach(a => { a.pause(); a.currentTime = time; });
          return true;
        }, time);
        if (!captured) break;
        await page.waitForTimeout(25);
        await page.screenshot({ path: `${dir}/${String(time).padStart(4,'0')}.png` });
      }
    }
    await page.locator('.intro').waitFor({ state: 'detached', timeout: 5000 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), viewport.width);
    assert.equal(await page.getByRole('button', { name: /pausieren|abspielen|Automatik starten/i }).count(),0);
    await page.waitForFunction(() => !document.querySelector('.hero-film').paused);
    console.log(`Passed intro, responsive media and playback: ${viewport.width}`);
    await page.close();

    const reduced = await browser.newPage({ viewport, reducedMotion: 'reduce' });
    await reduced.route('**/api/vehicles', route => route.fulfill({ json: [] }));
    await reduced.goto('http://127.0.0.1:5182/');
    await reduced.getByRole('heading', { name: 'Ihr nächster Wagen. Ihr gutes Gefühl.' }).waitFor();
    assert.equal(await reduced.locator('.intro').count(), 0);
    assert.equal(await reduced.locator('.hero-film').count(), 0);
    if (process.env.CAPTURE_INTRO) {
      const dir = `/tmp/amz-parking-qa/reduced/${viewport.width}`;
      await mkdir(dir, { recursive: true });
      await reduced.screenshot({ path: `${dir}/0000.png` });
    }
    await reduced.close();
    console.log(`Passed reduced motion: ${viewport.width}`);
  }
} finally {
  await browser.close();
  await server.close();
}
