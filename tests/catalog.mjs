import {chromium} from 'playwright';
import {createServer} from 'vite';
import assert from 'node:assert/strict';
const server=await createServer({server:{host:'127.0.0.1',port:5186}});await server.listen();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try {
 const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 await page.route('**/api/**',r=>r.fulfill({status:503,json:{error:'No backend (preview test)'}}));
 await page.goto('http://127.0.0.1:5186/fahrzeuge');
 await page.locator('.vehicle-card').first().waitFor();
 assert.equal(await page.locator('.vehicle-card').count(),6);
 assert.equal(await page.locator('.vehicle-card .demo-label').count(),6);
 assert.equal(await page.locator('.vehicle-image-label').count(),6);
 assert.equal(await page.locator('header').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
 await page.evaluate(()=>window.scrollTo(0,700));
 await page.waitForTimeout(300);
 assert.equal(await page.locator('header').evaluate(el=>getComputedStyle(el).backgroundImage),'none');
 await page.locator('.vehicle-card').first().scrollIntoViewIfNeeded();
 await page.locator('.vehicle-card img').first().evaluate(async el=>await el.decode());
 assert.equal(await page.locator('.vehicle-card img').first().evaluate(el=>el.naturalWidth>0),true);
 await page.locator('.filters select').first().selectOption('Audi');
 assert.equal(await page.locator('.vehicle-card').count(),1);
 await page.locator('.vehicle-card').first().click();
 await page.waitForURL('**/fahrzeuge/demo-audi-a4');
 await page.locator('.demo-label').first().waitFor();
 assert.equal(await page.getByRole('link',{name:'Fahrzeug anfragen'}).count(),0);
 console.log('Passed: transparent header, labelled fallback images, six demo cards, filters and detail');
}finally{await browser.close();await server.close()}
