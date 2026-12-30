import {chromium} from 'playwright';
import {createServer} from 'vite';
import assert from 'node:assert/strict';
const server=await createServer({envDir:false,envPrefix:'AMZ_TEST_',server:{host:'127.0.0.1',port:5189}});
await server.listen();
let browser;
try {
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const page=await browser.newPage({viewport,reducedMotion:'reduce'});
  await page.goto('http://127.0.0.1:5189/ueber-uns');
  const bar=page.locator('.cookie-bar');
  assert.equal(await bar.count(),0);
  await bar.waitFor({state:'visible',timeout:6500});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),viewport.width);
  if(viewport.width>1000)assert.ok((await bar.boundingBox()).height<=60);
  await bar.getByRole('button',{name:'Nur notwendige'}).click();
  assert.equal(await bar.count(),0);
  await page.reload();
  await page.waitForTimeout(4300);
  assert.equal(await bar.count(),0);
  await page.getByRole('button',{name:'Cookie-Einstellungen',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'Cookie-Einstellungen'});
  await dialog.waitFor();
  assert.match(await dialog.innerText(),/Nur notwendige/);
  await dialog.getByRole('button',{name:'Alle akzeptieren'}).click();
  await dialog.waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('amz-cookie-choice')).choice),'all');
  await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
  await page.waitForFunction(()=>new DOMMatrix(getComputedStyle(document.querySelector('.site-scroll-progress')).transform).a>.99);
  assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).scrollbarWidth),'none');
  assert.ok(await page.locator('.about-future-lead').evaluate(e=>e.getBoundingClientRect().width<=801));
  assert.notEqual(await page.locator('.about-future-lead img').evaluate(e=>getComputedStyle(e).maskImage),'none');
  await page.getByRole('link',{name:'Datenschutz',exact:true}).click();
  await page.getByRole('heading',{name:'Datenschutzerklärung'}).waitFor();
  await page.getByRole('button',{name:'Cookie-Einstellungen öffnen'}).click();
  await dialog.getByRole('button',{name:'Nur notwendige'}).click();
  await page.close();
 }
 console.log('Cookie timing, persistence, settings, progress, About image mask and legal navigation passed.');
} finally {await browser?.close();await server.close();}
