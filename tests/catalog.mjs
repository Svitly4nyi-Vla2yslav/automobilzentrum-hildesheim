import {chromium} from 'playwright';
import {createServer} from 'vite';
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
const server=await createServer({envDir:false,envPrefix:"AMZ_TEST_",server:{host:'127.0.0.1',port:5186}});await server.listen();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const base='http://127.0.0.1:5186';
const real={_id:'test-real',make:'Audi',model:'A4 Avant',year:2021,registration:'2021-08',mileage:70000,fuel:'Diesel',transmission:'Automatik',price:24000,power:150,body:'Kombi',color:'Grau',trim:'Business',description:'Verifizierte Testdaten für die Browserprüfung.',equipment:'Sitzheizung\nParkhilfe\nBluetooth',doors:5,seats:5,owners:1,status:'available',demo:false,photos:Array.from({length:6},(_,i)=>'/media/vehicle-placeholder-'+['sedan','suv','compact'][i%3]+'.webp')};
const related=Array.from({length:8},(_,i)=>({...real,_id:'related-'+i,model:'Test '+i,make:'BMW',createdAt:'2026-01-'+String(i+1).padStart(2,'0')}));
try {
 const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 await page.route('**/api/**',r=>r.fulfill({status:503,json:{error:'No backend (preview test)'}}));
 await page.goto(base+'/fahrzeuge');
 await page.locator('.vehicle-card').first().waitFor();
 assert.equal(await page.locator('.vehicle-card').count(),6);
 assert.equal(await page.locator('.stock-preview-notice').count(),1);
 assert.equal(await page.locator('.vehicle-card .demo-label').count(),0);
 assert.equal(await page.locator('.vehicle-card img[data-vehicle-placeholder="true"]').count(),6);
 assert.match(await page.locator('.vehicle-card img[data-vehicle-placeholder="true"]').first().getAttribute('src'),/vehicle-photos-coming-soon\.webp$/);
 assert.equal(await page.locator('header').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
 await page.evaluate(()=>window.scrollTo({top:700,behavior:'instant'}));await page.locator('header.solid').waitFor();
 assert.match(await page.locator('header').evaluate(el=>getComputedStyle(el).backdropFilter),/blur\(14px\)/);
 await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await page.locator('header:not(.solid)').waitFor();
 assert.equal(await page.locator('.catalog-filters').evaluate(el=>getComputedStyle(el).position),'sticky');
 assert.deepEqual(await page.locator('.filters select').first().evaluate(el=>[getComputedStyle(el).borderTopWidth,getComputedStyle(el).borderBottomWidth,getComputedStyle(el).backgroundColor]),['0px','1px','rgba(0, 0, 0, 0)']);
 await page.locator('.filters select').first().selectOption('Audi');
 assert.equal(await page.locator('.vehicle-card').count(),1);
 await page.locator('.vehicle-card').first().click();
 await page.waitForURL('**/fahrzeuge/demo-audi-a4');
 await page.locator('.vehicle-summary').waitFor();
 assert.equal(await page.locator('.stock-preview-notice').count(),1);
 assert.equal(await page.getByText('Probefahrt / Fahrzeug anfragen').count(),0);
 assert.equal(await page.locator('.vehicle-detail-image img[data-vehicle-placeholder="true"]').count(),1);
 assert.equal(await page.locator('.gallery-all').count(),0);
 await page.close();
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const p=await browser.newPage({viewport,reducedMotion:'reduce',acceptDownloads:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));
  let sent=false;
  await p.route('**/api/vehicles',r=>r.fulfill({json:[real,...related]}));
  await p.route('**/api/vehicles/test-real',r=>r.fulfill({json:real}));
  await p.route('**/api/inquiries',r=>{assert.match(r.request().postData(),/test-real/);sent=true;return r.fulfill({json:{ok:true},status:201})});
  await p.goto(base+'/fahrzeuge');await p.locator('.vehicle-card').first().waitFor();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),viewport.width);
  if(viewport.width<850){await p.getByRole('button',{name:/Filter/}).click();assert.ok(await p.locator('.filters select').first().isVisible());await p.locator('.filters select').first().selectOption('Audi');await p.getByRole('button',{name:/Fahrzeuge anzeigen|Fahrzeug[e]? anzeigen/}).click()}else{await p.locator('.filters select').first().selectOption('Audi')}
  assert.equal(await p.locator('.vehicle-card').count(),1);
  assert.equal(await p.locator('.vehicle-card img[data-vehicle-placeholder="true"]').count(),0);
  await p.locator('.vehicle-card').first().click();await p.locator('.vehicle-summary').waitFor();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),viewport.width);
  assert.equal(await p.locator('.vehicle-summary').evaluate(el=>getComputedStyle(el).position),viewport.width>850?'sticky':'static');
  assert.equal(await p.locator('.equipment-list li').count(),3);
  assert.equal(await p.locator('.related-stock .vehicle-card').count(),3);
  await p.locator('.gallery-all').click();await p.locator('dialog[open]').waitFor();await p.getByRole('button',{name:'Nächstes Foto'}).click();await p.locator('dialog p').filter({hasText:'2 / 6'}).waitFor();await p.keyboard.press('Escape');
  await p.locator('.finance-periods button').filter({hasText:'48'}).click();
  assert.match(await p.locator('.finance-result strong').innerText(),/400,00/);
  const event=p.waitForEvent('download');await p.locator('.summary-pdf').click();const dl=await event;const path=await dl.path();assert.equal((await readFile(path)).subarray(0,4).toString(),'%PDF');
  const form=p.locator('.vehicle-inquiry-form');await form.getByLabel('Vorname').fill('Test');await form.getByLabel('Nachname').fill('Kunde');await form.getByLabel('E-Mail').fill('test@example.com');await form.getByLabel('Nachricht').fill('Testanfrage');await form.getByRole('checkbox').check();await form.getByRole('button',{name:'Anfrage senden'}).click();await p.locator('.vehicle-inquiry .contact-success').waitFor();assert.equal(sent,true);
  assert.deepEqual(errors,[]);
  if(process.env.CAPTURE_CATALOG){await mkdir('/tmp/amz-catalog',{recursive:true});await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await p.screenshot({path:'/tmp/amz-catalog/detail-'+viewport.width+'.png'});}
  console.log('Passed catalog, gallery, finance, PDF, inquiry, related cars:',viewport.width);await p.close();
 }
}finally{await browser.close();await server.close()}
