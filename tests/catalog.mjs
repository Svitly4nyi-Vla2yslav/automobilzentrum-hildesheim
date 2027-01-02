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
 await page.locator('.vehicle-back').click();await page.waitForURL('**/fahrzeuge');
 assert.equal(await page.locator('.filters select').first().inputValue(),'Audi');
 assert.equal(await page.locator('.vehicle-card').count(),1);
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
 // Price on request: a listing with no photos and old financing defaults.
 const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 const unpriced={...real,_id:'test-unpriced',make:'Toyota',model:'Yaris',price:0,photos:[],financeMode:'both',leaseMonthly:299,taxLabel:'MwSt. ausweisbar'};
 await p.route('**/api/vehicles',r=>r.fulfill({json:[unpriced,real]}));
 await p.route('**/api/vehicles/test-unpriced',r=>r.fulfill({json:unpriced}));
 await p.goto(base+'/fahrzeuge');await p.locator('.vehicle-card').first().waitFor();
 const unknownCard=p.locator('.vehicle-card').filter({hasText:'Toyota Yaris'});
 assert.match(await unknownCard.innerText(),/Preis auf Anfrage/);
 await p.getByLabel('Sortieren nach').selectOption('price');
 assert.match(await p.locator('.vehicle-card').last().innerText(),/Toyota Yaris/);
 await p.getByLabel('Sortieren nach').selectOption('price-desc');
 assert.match(await p.locator('.vehicle-card').last().innerText(),/Toyota Yaris/);
 await p.getByRole('button',{name:/Filter/}).click();
 await p.getByLabel('Preis',{exact:true}).selectOption('25000');
 assert.equal(await unknownCard.count(),0);
 await p.getByLabel('Preis',{exact:true}).selectOption('on-request');
 assert.equal(await p.locator('.vehicle-card').count(),1);
 await p.getByRole('button',{name:/Fahrzeuge anzeigen/}).click();
 await unknownCard.click();await p.locator('.vehicle-summary').waitFor();
 assert.equal(await p.locator('.summary-price').innerText(),'Preis auf Anfrage');
 assert.equal(await p.locator('.vehicle-mobile-dock strong').innerText(),'Preis auf Anfrage');
 assert.equal(await p.locator('#finanzierung,#leasing,.summary-finance').count(),0);
 assert.equal(await p.locator('.summary-actions').getByRole('link',{name:'Preis anfragen'}).count(),1);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
 await p.close();
 // Most recent listing activity wins by default on both listing surfaces.
 const activityPage=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 const recent=new Date(Date.now()-24*60*60*1000).toISOString();
 const latest=new Date(Date.now()-60*1000).toISOString();
 const oldDate=new Date(Date.now()-30*24*60*60*1000).toISOString();
 const newCar={...real,_id:'new-car',make:'BMW',model:'NEU',createdAt:recent,updatedAt:recent};
 const updatedCar={...real,_id:'updated-car',make:'Toyota',model:'Yaris',createdAt:oldDate,updatedAt:latest,price:0,photos:[]};
 const olderCar={...real,_id:'old-car',createdAt:oldDate,updatedAt:oldDate};
 await activityPage.route('**/api/vehicles',r=>r.fulfill({json:[olderCar,newCar,updatedCar]}));
 await activityPage.goto(base+'/fahrzeuge');await activityPage.locator('.vehicle-card').first().waitFor();
 assert.deepEqual(await activityPage.locator('.vehicle-card h3').allTextContents(),['Toyota Yaris','BMW NEU','Audi A4 Avant']);
 assert.equal(await activityPage.locator('.vehicle-card').first().locator('[data-activity="updated"]').innerText(),'AKTUALISIERT');
 assert.equal(await activityPage.locator('.vehicle-card').nth(1).locator('[data-activity="new"]').innerText(),'NEU');
 assert.equal(await activityPage.locator('.vehicle-card').last().locator('.vehicle-activity-ribbon').count(),0);
 await activityPage.getByLabel('Sortieren nach').selectOption('price');
 assert.match(await activityPage.locator('.vehicle-card').last().innerText(),/Toyota Yaris/);
 await activityPage.goto(base);await activityPage.locator('.vehicle-carousel .vehicle-card').first().waitFor();
 assert.match(await activityPage.locator('.vehicle-carousel .vehicle-card').first().innerText(),/Toyota Yaris/);
 await activityPage.close();
 // The same photo must grow into the detail and shrink back to the same filtered card.
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const motionPage=await browser.newPage({viewport,reducedMotion:'no-preference'});
  await motionPage.addInitScript(()=>{
   if(!document.startViewTransition)return;
   window.__amzTransitions=[];
   const start=document.startViewTransition.bind(document);
   const snapshot=()=>Array.from(document.querySelectorAll('.vehicle-card .car-picture,.gallery-main,.vehicle-detail-image'))
    .map(el=>({name:getComputedStyle(el).viewTransitionName,width:el.getBoundingClientRect().width,top:el.getBoundingClientRect().top}))
    .filter(x=>x.name!=='none'&&x.name!=='');
   document.startViewTransition=callback=>{
    const record={before:snapshot(),after:[],finished:false};
    window.__amzTransitions.push(record);
    const transition=start(async()=>{await callback();record.after=snapshot()});
    transition.finished.then(()=>record.finished=true,()=>record.finished=true);
    return transition;
   };
  });
  const errors=[];motionPage.on('pageerror',e=>errors.push(e.message));
  const more=related.map(v=>({...v,make:'Audi'}));
  await motionPage.route('**/api/vehicles',r=>r.fulfill({json:[real,...more]}));
  await motionPage.route('**/api/vehicles/test-real',r=>r.fulfill({json:real}));
  await motionPage.goto(base+'/fahrzeuge');
  await motionPage.locator('.vehicle-card').first().waitFor();
  await motionPage.locator('.intro').waitFor({state:'hidden',timeout:15000});
  if(viewport.width<850)await motionPage.getByRole('button',{name:/Filter/}).click();
  await motionPage.locator('.filters select').first().selectOption('Audi');
  if(viewport.width<850)await motionPage.getByRole('button',{name:/Fahrzeuge anzeigen/}).click();
  await motionPage.getByLabel('Sortieren nach').selectOption('price');
  const chosen=motionPage.locator('.vehicle-card').filter({hasText:'Audi A4 Avant'});
  await chosen.scrollIntoViewIfNeeded();
  await chosen.evaluate(el=>window.scrollTo({top:el.getBoundingClientRect().top+scrollY-180,behavior:'instant'}));
  const oldY=await motionPage.evaluate(()=>scrollY);
  await chosen.click();
  await motionPage.waitForURL('**/fahrzeuge/test-real');await motionPage.locator('.vehicle-summary').waitFor();
  if(await motionPage.evaluate(()=>typeof document.startViewTransition==='function')){
   await motionPage.waitForFunction(()=>window.__amzTransitions?.[0]?.finished);
   const forward=await motionPage.evaluate(()=>window.__amzTransitions[0]);
   assert.equal(forward.before.length,1);assert.equal(forward.after.length,1);
   assert.equal(forward.before[0].name,forward.after[0].name);
   assert.ok(forward.after[0].width>forward.before[0].width||viewport.width<850);
  }
  assert.equal(await motionPage.evaluate(()=>scrollY),0);
  await motionPage.locator('.vehicle-back').click();await motionPage.waitForURL('**/fahrzeuge');
  await chosen.waitFor();
  if(await motionPage.evaluate(()=>typeof document.startViewTransition==='function')){
   await motionPage.waitForFunction(()=>window.__amzTransitions?.[1]?.finished);
   const reverse=await motionPage.evaluate(()=>window.__amzTransitions[1]);
   assert.equal(reverse.before[0].name,reverse.after[0].name);
  }
  assert.equal(await motionPage.locator('.filters select').first().inputValue(),'Audi');
  assert.equal(await motionPage.getByLabel('Sortieren nach').inputValue(),'price');
  assert.ok(Math.abs((await motionPage.evaluate(()=>scrollY))-oldY)<5);
  assert.deepEqual(errors,[]);
  // Back and forward browser history also use the captured transition.
  await motionPage.goForward();await motionPage.locator('.vehicle-summary').waitFor();
  await motionPage.goBack();await chosen.waitFor();
  // Direct detail URL retains a normal navigation link without an originating card.
  await motionPage.goto(base+'/fahrzeuge/test-real');await motionPage.locator('.vehicle-summary').waitFor();
  assert.equal(await motionPage.locator('.vehicle-back').getAttribute('href'),'/fahrzeuge');
  await motionPage.close();
 }
}finally{await browser.close();await server.close()}
