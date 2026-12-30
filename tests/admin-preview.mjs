import {chromium} from 'playwright';
import {createServer} from 'vite';
import assert from 'node:assert/strict';
import {mkdir,readFile,copyFile} from 'node:fs/promises';
const server=await createServer({envDir:false,envPrefix:"AMZ_TEST_",server:{host:'127.0.0.1',port:5187}});await server.listen();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const base='http://127.0.0.1:5187';
try{
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const p=await browser.newPage({viewport,reducedMotion:'reduce',acceptDownloads:true});const errors=[],requests=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/api/**',r=>{requests.push(r.request().url());return r.fulfill({status:503,json:{error:'No backend'}})});
  await p.goto(base+'/admin');await p.getByRole('heading',{name:'Mitarbeiterbereich'}).waitFor();
  const password=p.getByLabel('Passwort',{exact:true});await password.fill('Test-only');assert.equal(await password.getAttribute('type'),'password');await p.getByRole('button',{name:'Passwort anzeigen'}).click();assert.equal(await password.getAttribute('type'),'text');await p.getByRole('button',{name:'Passwort ausblenden'}).click();assert.equal(await password.getAttribute('type'),'password');assert.equal(await password.inputValue(),'Test-only');await p.getByLabel('Benutzername').fill(' ');await password.fill(' ');await p.getByRole('button',{name:'Anmelden',exact:true}).click();
  await p.getByRole('heading',{name:'Übersicht'}).waitFor();
  assert.match(await p.locator('.crm-demo-banner').innerText(),/nicht an Firebase/);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),viewport.width);
  await p.getByRole('button',{name:'Fahrzeug anlegen',exact:true}).click();
  await p.getByLabel('Marke *').selectOption('Volkswagen');await p.getByLabel('Modell *').selectOption('Golf');await p.getByLabel('Baujahr *').selectOption('2022');await p.getByLabel('Erstzulassung – Monat').selectOption({label:'März'});await p.getByLabel('Erstzulassung – Jahr').selectOption('2022');assert.equal(await p.locator('input[type=month]').count(),0);await p.getByLabel('Ausstattungslinie').selectOption('Style');await p.getByLabel('Kilometerstand *').fill('65000');await p.getByLabel('Leistung (PS) *').fill('150');await p.getByRole('button',{name:'Weiter',exact:true}).click();
  const abs=p.getByRole('button',{name:'ABS',exact:true});assert.equal(await abs.getAttribute('aria-pressed'),'false');assert.ok((await abs.boundingBox()).width<125);await abs.click();assert.equal(await abs.getAttribute('aria-pressed'),'true');await abs.click();assert.equal(await abs.getAttribute('aria-pressed'),'false');await p.getByRole('button',{name:'Vorschläge übernehmen'}).click();assert.equal(await abs.getAttribute('aria-pressed'),'true');assert.equal(await p.locator('.equipment-options input[type=checkbox]').count(),0);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),viewport.width);
  await p.getByLabel('Individuelle Fahrzeugbeschreibung').fill('Browser-Test. Vollständige Beschreibung und Fahrzeughistorie.');
  await p.getByRole('button',{name:'Weiter',exact:true}).click();await p.locator('input[type=file]').setInputFiles(['public/media/vehicle-placeholder-sedan.webp','public/media/vehicle-placeholder-suv.webp','public/media/vehicle-placeholder-compact.webp']);
  await p.getByText('3 / 24 Fotos').waitFor();
  await p.getByRole('button',{name:'Weiter',exact:true}).click();
  assert.equal(await p.getByLabel('Preisangabe').inputValue(),'on-request');
  assert.equal(await p.getByLabel('Verkaufspreis (€) *').count(),0);
  assert.equal(await p.getByLabel('Finanzierungsoption').count(),0);
  await p.getByRole('button',{name:'Fahrzeug veröffentlichen'}).click();
  await p.getByText('In dieser Demo gespeichert. Keine Veröffentlichung.').waitFor();
  assert.match(await p.locator('.crm-table tbody tr').filter({hasText:'Volkswagen Golf'}).innerText(),/Preis auf Anfrage/);
  await p.getByRole('button',{name:'Bearbeiten Volkswagen Golf'}).click();
  await p.getByRole('button',{name:'4. Preis & Finanzierung'}).click();
  assert.equal(await p.getByLabel('Preisangabe').inputValue(),'on-request');
  await p.getByLabel('Preisangabe').selectOption('fixed');
  await p.getByRole('button',{name:'Änderungen speichern'}).click();
  await p.getByText('Bitte geben Sie einen Verkaufspreis größer als 0 ein', {exact:false}).waitFor();
  await p.getByLabel('Verkaufspreis (€) *').fill('19900');await p.getByLabel('Finanzierungsoption').selectOption('both');await p.getByLabel('Sollzins-Annahme (% p. a.)').fill('4.5');await p.getByLabel('Monatsrate (€)').fill('299');await p.getByLabel('Verkaufsstatus').selectOption('available');await p.getByRole('button',{name:'Änderungen speichern'}).click();
  await p.getByText('In dieser Demo gespeichert. Keine Veröffentlichung.').waitFor();
  assert.equal(requests.filter(s=>s.includes('/api/admin')||s.includes('/api/login')).length,0);
  await p.getByRole('button',{name:'Finanzierung',exact:true}).click();assert.match(await p.locator('.crm-table').innerText(),/4.5 %/);
  await p.getByRole('button',{name:'Fahrzeuge',exact:true}).click();const dlEvent=p.waitForEvent('download');await p.getByRole('button',{name:'PDF Volkswagen Golf',exact:true}).click();const dl=await dlEvent;const file=await dl.path();assert.equal((await readFile(file)).subarray(0,4).toString(),'%PDF');await mkdir('/tmp/amz-admin-test',{recursive:true});await copyFile(file,'/tmp/amz-admin-test/expose-'+viewport.width+'.pdf');
  await p.locator('.crm-sidebar nav button').filter({hasText:'Anfragen'}).click();await p.locator('.inquiry-panel').first().waitFor();assert.equal(await p.locator('.inquiry-panel').count(),3);
  if(process.env.CAPTURE_ADMIN)await p.screenshot({path:'/tmp/amz-admin-test/admin-'+viewport.width+'.png'});
  await p.reload();await p.getByRole('heading',{name:'Mitarbeiterbereich'}).waitFor();assert.deepEqual(errors,[]);
  console.log('Passed isolated admin login, directory, equipment, photo upload, finance, PDF, leads:',viewport.width);await p.close();
 }
 // Authenticated, mocked backend: this exercises the real (not demo) editor branch.
 const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 const draft={_id:'draft-a4',make:'Audi',model:'A4 Avant',year:2021,mileage:65000,fuel:'Diesel',transmission:'Automatik',price:19900,power:150,color:'Schwarz',body:'Kombi',description:'Test vehicle',equipment:'ABS\nESP / ESC',status:'draft',demo:false,photos:[],photoPaths:[]};
 const preview={...draft,_id:'preview-bmw',make:'BMW',model:'320i',status:'available',demo:true,price:22000};
 let saved=null;
 await p.route('**/api/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname;
  if(path==='/api/session')return route.fulfill({json:{username:'test-owner',role:'owner'}});
  if(path==='/api/admin/vehicles'&&req.method()==='GET')return route.fulfill({json:[saved?{...draft,status:'available'}:draft,preview]});
  if(path==='/api/admin/inquiries')return route.fulfill({json:[]});
  if(path==='/api/admin/vehicles/draft-a4'&&req.method()==='PATCH'){saved=req.postData();return route.fulfill({json:{...draft,status:'available'}})}
  return route.fulfill({status:404,json:{error:'Not found'}});
 });
 await p.goto(base+'/admin');await p.getByRole('heading',{name:'Übersicht'}).waitFor();
 await p.getByRole('button',{name:/Katalogwert.*22\.000/}).waitFor();
 assert.match(await p.locator('.crm-metrics').innerText(),/Verfügbar\s+1\s+Davon 1 Vorschau/);
 assert.match(await p.locator('.crm-metrics').innerText(),/Echte Angebote: 0/);
 await p.getByRole('button',{name:/Verfügbar.*1 Fahrzeug/}).click();
 assert.equal(await p.locator('.crm-table tbody tr').count(),1);
 assert.match(await p.locator('.crm-table tbody').innerText(),/BMW 320i/);
 await p.getByRole('button',{name:'Fahrzeuge',exact:true}).click();
 await p.getByRole('button',{name:'Bearbeiten Audi A4 Avant'}).click();
 await p.getByRole('button',{name:'2. Ausstattung'}).click();
 assert.equal(await p.getByRole('button',{name:'ABS',exact:true}).getAttribute('aria-pressed'),'true');
 await p.getByRole('button',{name:'ABS',exact:true}).click(); // leave one selected feature, intentionally no confirmation
 await p.getByRole('button',{name:'Fahrzeug veröffentlichen'}).click();
 await p.getByText('Fahrzeug veröffentlicht. Jetzt im Fahrzeugbestand sichtbar.').waitFor();
 assert.match(saved,/"status":"available"/);assert.match(saved,/"equipment":"ESP \/ ESC"/);assert.doesNotMatch(saved,/vehicle-photos-coming-soon/);
 await p.getByRole('button',{name:'Übersicht',exact:true}).click();
 await p.getByRole('button',{name:/Katalogwert.*41\.900/}).waitFor();
 assert.match(await p.locator('.crm-metrics').innerText(),/Verfügbar\s+2/);
 assert.match(await p.locator('.crm-metrics').innerText(),/Echte Angebote: 19\.900/);
 await p.getByRole('button',{name:'Fahrzeuge',exact:true}).click();
 // Quick publication directly from an existing draft in the table.
 saved=null;await p.getByRole('button',{name:'Aktualisieren'}).click();
 await p.getByRole('button',{name:'Veröffentlichen Audi A4 Avant'}).click();
 await p.getByText('Fahrzeug veröffentlicht. Jetzt im Fahrzeugbestand sichtbar.').waitFor();
 assert.match(saved,/"status":"available"/);
 await p.close();
}finally{await browser.close();await server.close()}
