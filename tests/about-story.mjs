import {chromium} from 'playwright';
import {createServer} from 'vite';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const server=await createServer({envDir:false,envPrefix:'AMZ_TEST_',server:{host:'127.0.0.1',port:5188}});
await server.listen();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
try {
 for (const viewport of [{width:1440,height:900},{width:390,height:844}]) {
  for(const reducedMotion of ['no-preference','reduce']) {
   const page=await browser.newPage({viewport,reducedMotion});
   const errors=[];page.on('pageerror',error=>errors.push(error.message));
   await page.goto('http://127.0.0.1:5188/ueber-uns');
   await page.keyboard.press('Escape');
   await page.getByRole('heading',{name:'Alles begann mit einem Auto.'}).waitFor();
   const hero=page.locator('.about-hero .hero-media img');
   assert.match(await hero.getAttribute('src'),/about-hero\.webp$/);
   await hero.evaluate(img=>img.decode());
   assert.equal(await hero.evaluate(img=>img.naturalWidth),1672);
   assert.equal(Math.round((await hero.boundingBox()).width),viewport.width);
   assert.match(await page.locator('.about-hero .hero-bottom').innerText(),/Symbolbild/);
   const images=page.locator('.amz-about figure img');
   assert.equal(await images.count(),8);assert.equal(new Set(await images.evaluateAll(nodes=>nodes.map(n=>n.src))).size,8);
   for(const img of await images.all()) {await img.scrollIntoViewIfNeeded();await img.evaluate(el=>el.decode());}
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),viewport.width);
   const title=page.locator('#future-title');await title.scrollIntoViewIfNeeded();
   if(reducedMotion==='no-preference') {await page.waitForFunction(()=>['entered','seen'].includes(document.querySelector('#future-title').dataset.revealState));await page.waitForFunction(()=>getComputedStyle(document.querySelector('#future-title')).opacity==='1');}
   else assert.equal(await title.evaluate(e=>getComputedStyle(e).animationName),'none');
   const photo=page.getByRole('button',{name:'Foto vergrößern: Visualisierung des geplanten Autozentrums'});await photo.click();
   const d=page.getByRole('dialog',{name:'Fotogalerie'});await d.waitFor({state:'visible'});
   assert.match(await d.locator('img').getAttribute('src'),/showroom-vision/);
   await page.keyboard.press('ArrowRight');assert.match(await d.locator('img').getAttribute('src'),/showroom-day/);
   await page.getByRole('button',{name:'Vorheriges Foto'}).click();assert.match(await d.locator('img').getAttribute('src'),/showroom-vision/);
   await page.keyboard.press('Escape');await d.waitFor({state:'hidden'});assert.equal(await photo.evaluate(e=>e===document.activeElement),true);
   assert.match(await page.locator('.about-future-caption').innerText(),/noch nicht verfügbar/);
   assert.deepEqual(errors,[]);
   if(process.env.AMZ_SCREENSHOTS){await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await page.waitForTimeout(1100);await mkdir(process.env.AMZ_SCREENSHOTS,{recursive:true});await page.screenshot({path:process.env.AMZ_SCREENSHOTS+'/'+viewport.width+'-'+reducedMotion+'.png',fullPage:true});}
   await page.close();
  }
 }
 console.log('About page: 8 unique photos; image loading, responsive layout, gallery keyboard controls, focus restoration, future labels, and reduced motion passed.');
} finally {await browser.close();await server.close();}
