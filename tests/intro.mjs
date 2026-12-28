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
    // A black-backed composite must never be swapped in at the reveal.
    const art = page.locator('.parking-art');
    assert.equal(await art.locator('img').count(), 3);
    assert.deepEqual(await art.locator('img').evaluateAll(imgs => imgs.map(img => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, 1, 1, 0, 0, 1, 1);
      return ctx.getImageData(0, 0, 1, 1).data[3];
    })), [0, 0, 0]);
    assert.equal(await art.locator('.parking-text-repair').evaluate(el => getComputedStyle(el).maskMode), 'luminance');
    // At docking the layers coincide; at exit they depart in distinct directions.
    const motion = await art.evaluate(el => {
      const layers = ['.parking-car', '.parking-line', '.parking-fixed'].map(selector => el.querySelector(selector));
      return layers.map(layer => {
        const animation = layer.getAnimations()[0], original = animation.currentTime;
        animation.pause();
        const sample = t => {
          animation.currentTime = t;
          const style = getComputedStyle(layer);
          const matrix = new DOMMatrixReadOnly(style.transform);
          return { x: matrix.m41, y: matrix.m42, opacity: Number(style.opacity) };
        };
        const dock = sample(2550), exit = sample(3050), end = sample(3380);
        animation.currentTime = original;
        animation.play();
        return { dock, exit, end };
      });
    });
    for (const layer of motion) {
      assert.equal(layer.dock.opacity, 1);
      assert.ok(Math.abs(layer.dock.x) < 1 && Math.abs(layer.dock.y) < 1);
      assert.ok(layer.exit.opacity > 0 && layer.exit.opacity < 1);
      assert.equal(layer.end.opacity, 0);
    }
    assert.ok(motion[0].exit.x > 0, 'Car exits to the right');
    assert.ok(motion[1].exit.x < 0, 'Underline exits to the left');
    assert.ok(motion[2].exit.y > 0, 'Wordmark exits downwards');
    // The local yellow pulse must peak only after the logo has docked,
    // before the reveal, and be extinguished by the time the intro ends.
    const flash = page.locator('.parking-flash');
    assert.equal(await flash.locator('.logo-light').count(), 2);
    // Glows are independent of the original bitmap — no hard polygon or
    // image crop, and at peak the lamp actually extends beyond the artwork.
    const geometry = await flash.evaluate(el => {
      const field=el.getBoundingClientRect();
      const head=el.querySelector('.logo-light-headlight');
      const line=el.querySelector('.logo-light-underline');
      return {
        overflow:getComputedStyle(el).overflow,
        right:head.getBoundingClientRect().right-field.right,
        width:line.offsetWidth/field.width,
        clip:[head,line].map(light=>getComputedStyle(light).clipPath),
        bitmap:[head,line].map(light=>getComputedStyle(light).backgroundImage),
      };
    });
    assert.equal(geometry.overflow,'visible');
    assert.ok(geometry.right>0&&geometry.width>1,JSON.stringify(geometry));
    assert.deepEqual(geometry.clip,['none','none']);
    assert.deepEqual(geometry.bitmap,['none','none']);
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
    const headerGlow = page.locator('header .header-logo-glow');
    assert.equal(await headerGlow.locator('.logo-light').count(),2);
    const rhythm=await headerGlow.evaluate(el=>{
      const image=el.parentElement.querySelector('img').getBoundingClientRect();
      const field=el.getBoundingClientRect();
      const lights=[...el.querySelectorAll('.logo-light')];
      const style=getComputedStyle(lights[0]);
      const animation=lights[0].getAnimations().find(a=>a.animationName==='logo-breathe');
      if(!animation)throw Error('Missing header glow rhythm');
      const time=animation.currentTime;
      animation.pause();
      const opacity=[0,2800,5600].map(t=>{animation.currentTime=t;return Number(getComputedStyle(lights[0]).opacity)});
      animation.currentTime=time;animation.play();
      return {opacity,iteration:style.animationIterationCount,duration:style.animationDuration, alignment:Math.abs(image.top-field.top)+Math.abs(image.height-field.height)};
    });
    assert.deepEqual(rhythm.opacity,[.24,.88,.24]);
    assert.equal(rhythm.iteration,'infinite');
    assert.equal(rhythm.duration,'5.6s');
    assert.ok(rhythm.alignment<1,JSON.stringify(rhythm));
    assert.equal(await page.locator('footer .header-logo-glow').count(),0);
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
    assert.equal(await reduced.locator('header .logo-light-headlight').evaluate(el=>getComputedStyle(el).animationName),'none');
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

