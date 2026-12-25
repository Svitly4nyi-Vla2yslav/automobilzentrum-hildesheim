import { chromium } from 'playwright';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const server = await createServer({server:{host:'127.0.0.1',port:5184}});
await server.listen();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined, headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try {
 for(const viewport of [{width:1440,height:900},{width:1024,height:768},{width:390,height:844},{width:320,height:680}]){
  const page=await browser.newPage({viewport,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  let sent=false;
  await page.route('**/api/vehicles',r=>r.fulfill({json:[]}));
  await page.route('**/api/inquiries',async r=>{assert.match(r.request().postData(),/Test/);assert.match(r.request().postData(),/kontakt/);sent=true;await r.fulfill({status:201,json:{ok:true}})});
  await page.goto('http://127.0.0.1:5184/');
  await page.getByRole('heading',{name:'Ihr nächster Wagen. Ihr gutes Gefühl.'}).waitFor();
  await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),viewport.width);
  assert.equal(await page.locator('.brand-group').first().locator('.brand-item').count(),18);
  assert.equal(await page.locator('.desktop-nav').isVisible(),viewport.width>1180);
  assert.equal(await page.locator('.header-social a[aria-label="WhatsApp"]').getAttribute('href'),'https://wa.me/491702260866');
  assert.match(await page.locator('.google-rating').innerText(),/42 Google-Bewertungen/);
  assert.equal(await page.locator('.review-card').count(),4);
  if(process.env.CAPTURE_HOME){
    const dir='/tmp/amz-parking-home';await mkdir(dir,{recursive:true});
    await page.screenshot({path:dir+'/top-'+viewport.width+'.png'});
    await page.locator('footer').scrollIntoViewIfNeeded();
    await page.screenshot({path:dir+'/home-'+viewport.width+'.png',fullPage:true});
  }
  const form=page.locator('.home-contact-form form');
  const fieldStyle=await form.getByLabel('Vorname').evaluate(el=>{const s=getComputedStyle(el);return [s.borderTopWidth,s.borderBottomWidth,s.backgroundColor]});
  assert.deepEqual(fieldStyle,['0px','1px','rgba(0, 0, 0, 0)']);
  assert.equal(await page.getByRole('button',{name:/pausieren|abspielen|Automatik starten/i}).count(),0);
  await form.getByLabel('Vorname').fill('Test');
  await form.getByLabel('Nachname').fill('Kunde');
  await form.getByLabel('E-Mail').fill('test@example.com');
  await form.getByLabel('Nachricht').fill('Test Anfrage');
  await form.getByRole('checkbox').check();
  await form.getByRole('button',{name:'Nachricht senden'}).click();
  await page.locator('.contact-success').waitFor();
  assert.equal(sent,true);
  await page.getByRole('button',{name:'Menü öffnen'}).click();
  await page.locator('#navigation').getByRole('link',{name:'Kontakt'}).click();
  await page.waitForURL('**/kontakt');
  await page.locator('.contact-details').waitFor();
  assert.deepEqual(errors,[]);
  console.log('Passed header, reviews, brand strip, home inquiry and contact route:',viewport.width);
  await page.close();
 }
} finally { await browser.close(); await server.close(); }
