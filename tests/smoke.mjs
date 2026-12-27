import {chromium} from 'playwright';
import {createServer} from 'vite';
import assert from 'node:assert/strict';
const server=await createServer({envDir:false,envPrefix:"AMZ_TEST_",server:{host:'127.0.0.1',port:5181}});await server.listen();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try {
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const page=await browser.newPage({viewport});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  // These are UI contract mocks, never actual personal data or a live server.
  await page.route('**/api/vehicles',r=>r.fulfill({json:[]}));
  let received=false;
  await page.route('**/api/inquiries',r=>{received=r.request().postDataBuffer().includes(Buffer.from('filename="auto.png"'));return r.fulfill({status:201,json:{ok:true}})});
  await page.goto('http://127.0.0.1:5181/');
  await page.getByRole('heading',{name:'Ihr nächster Wagen. Ihr gutes Gefühl.'}).waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),viewport.width);
  await page.getByRole('button',{name:'Menü öffnen'}).click();
  await page.getByRole('navigation').getByRole('link',{name:'Fahrzeug verkaufen'}).click();
  await page.waitForURL('**/ankauf');
  await page.getByRole('heading',{name:'Ihr Fahrzeug anbieten'}).waitFor();
  await page.locator('form').getByLabel('Marke').selectOption('Audi');
  await page.getByLabel('Modell').fill('A4');
  await page.getByLabel('Erstzulassung').fill('2020');
  await page.getByLabel('Kilometerstand').fill('50000');
  await page.getByLabel('Kraftstoff').selectOption('Diesel');
  await page.getByRole('button',{name:'Weiter'}).click();
  await page.getByLabel('Fahrzeugzustand').selectOption('Gut');
  await page.getByRole('button',{name:'Weiter'}).click();
  await page.locator('input[type=file]').setInputFiles({name:'auto.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jgQ8AAAAASUVORK5CYII=','base64')});
  await page.getByText('1 / 8 Fotos').waitFor();
  await page.getByRole('button',{name:'Weiter'}).click();
  await page.getByLabel('Vor- und Nachname').fill('Test Kunde');
  await page.getByLabel('E-Mail').fill('test@example.com');
  await page.getByRole('checkbox').check();
  await page.getByRole('button',{name:'Anfrage senden'}).click();
  await page.getByRole('heading',{name:'Vielen Dank!'}).waitFor();
  assert.equal(received,true,'Photo must be transmitted in multipart request');
  assert.deepEqual(errors,[]);
  console.log('Passed: responsive navigation and four-step inquiry',viewport.width);
  await page.close();
 }
} finally {await browser.close();await server.close()}
