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
  await p.getByLabel('Benutzername').fill(' ');await p.getByLabel('Passwort').fill(' ');await p.getByRole('button',{name:'Anmelden',exact:true}).click();
  await p.getByRole('heading',{name:'Übersicht'}).waitFor();
  assert.match(await p.locator('.crm-demo-banner').innerText(),/nicht an Firebase/);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),viewport.width);
  await p.getByRole('button',{name:'Fahrzeug anlegen',exact:true}).click();
  await p.getByLabel('Marke *').selectOption('Volkswagen');await p.getByLabel('Modell *').selectOption('Golf');await p.getByLabel('Baujahr *').selectOption('2022');await p.getByLabel('Ausstattungslinie').selectOption('Style');await p.getByLabel('Kilometerstand *').fill('65000');await p.getByLabel('Leistung (PS) *').fill('150');await p.getByRole('button',{name:'Weiter',exact:true}).click();
  await p.getByRole('button',{name:'Vorschläge übernehmen'}).click();await p.locator('.selected-equipment button').first().waitFor();await p.getByLabel('Ausstattung am konkreten Fahrzeug geprüft.').check();
  await p.getByLabel('Individuelle Fahrzeugbeschreibung').fill('Browser-Test. Vollständige Beschreibung und Fahrzeughistorie.');
  await p.getByRole('button',{name:'Weiter',exact:true}).click();await p.locator('input[type=file]').setInputFiles(['public/media/vehicle-placeholder-sedan.webp','public/media/vehicle-placeholder-suv.webp','public/media/vehicle-placeholder-compact.webp']);
  await p.getByText('3 / 8 Fotos').waitFor();
  await p.getByRole('button',{name:'Weiter',exact:true}).click();await p.getByLabel('Verkaufspreis (€) *').fill('19900');await p.getByLabel('Finanzierungsoption').selectOption('both');await p.getByLabel('Sollzins-Annahme (% p. a.)').fill('4.5');await p.getByLabel('Monatsrate (€)').fill('299');await p.getByLabel('Verkaufsstatus').selectOption('available');await p.getByRole('button',{name:'Fahrzeug speichern'}).click();
  await p.getByText('In dieser Demo gespeichert. Keine Veröffentlichung.').waitFor();
  assert.equal(requests.filter(s=>s.includes('/api/admin')||s.includes('/api/login')).length,0);
  await p.getByRole('button',{name:'Finanzierung',exact:true}).click();assert.match(await p.locator('.crm-table').innerText(),/4.5 %/);
  await p.getByRole('button',{name:'Fahrzeuge',exact:true}).click();const dlEvent=p.waitForEvent('download');await p.getByRole('button',{name:'PDF Volkswagen Golf',exact:true}).click();const dl=await dlEvent;const file=await dl.path();assert.equal((await readFile(file)).subarray(0,4).toString(),'%PDF');await mkdir('/tmp/amz-admin-test',{recursive:true});await copyFile(file,'/tmp/amz-admin-test/expose-'+viewport.width+'.pdf');
  await p.locator('.crm-sidebar nav button').filter({hasText:'Anfragen'}).click();await p.locator('.inquiry-panel').first().waitFor();assert.equal(await p.locator('.inquiry-panel').count(),3);
  if(process.env.CAPTURE_ADMIN)await p.screenshot({path:'/tmp/amz-admin-test/admin-'+viewport.width+'.png'});
  await p.reload();await p.getByRole('heading',{name:'Mitarbeiterbereich'}).waitFor();assert.deepEqual(errors,[]);
  console.log('Passed isolated admin login, directory, equipment, photo upload, finance, PDF, leads:',viewport.width);await p.close();
 }
}finally{await browser.close();await server.close()}
