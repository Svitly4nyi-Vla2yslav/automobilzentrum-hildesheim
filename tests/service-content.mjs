import { chromium } from 'playwright';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
const server = await createServer({envDir:false,envPrefix:'AMZ_TEST_',server:{host:'127.0.0.1',port:5187}});
await server.listen();
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
  for (const viewport of [{width:1440,height:900},{width:390,height:844}]) {
    const page=await browser.newPage({viewport,reducedMotion:'no-preference'});
    await page.goto('http://127.0.0.1:5187/ankauf');
    const question=page.getByRole('button',{name:'Ist meine Anfrage verbindlich?'});
    await question.scrollIntoViewIfNeeded();
    await question.click();
    assert.equal(await question.getAttribute('aria-expanded'),'true');
    await page.getByText('Nein, die Anfrage dient zunächst der Kontaktaufnahme.',{exact:false}).waitFor({state:'visible'});
    await question.click();
    assert.equal(await question.getAttribute('aria-expanded'),'false');
    await page.getByText('Nein, die Anfrage dient zunächst der Kontaktaufnahme.',{exact:false}).waitFor({state:'hidden'});
    await page.getByRole('button',{name:'Welche Fahrzeuge kommen für den Ankauf infrage?'}).focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.getByRole('button',{name:'Welche Fahrzeuge kommen für den Ankauf infrage?'}).getAttribute('aria-expanded'),'true');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),viewport.width);
    await page.goto('http://127.0.0.1:5187/leistungen');
    assert.match(await page.locator('.showroom-hero img').getAttribute('src'),/amz-showroom.webp/);
    await page.locator('.showroom-hero img').evaluate(img=>img.decode());
    assert.equal(await page.locator('.showroom-disclosure').innerText(),'Visualisierung des geplanten Autozentrums');
    assert.equal(await page.locator('.process-step').count(),4);
    await page.getByRole('heading',{name:'In vier Schritten zu Ihrem Fahrzeug.'}).scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>document.querySelector('#process-title')?.dataset.revealState==='entered');
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('#process-title')).opacity==='1');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),viewport.width);
    await page.close();
    const reduced=await browser.newPage({viewport,reducedMotion:'reduce'});
    await reduced.goto('http://127.0.0.1:5187/leistungen');
    assert.equal(await reduced.locator('#process-title').evaluate(el=>getComputedStyle(el).opacity),'1');
    assert.equal(await reduced.locator('#process-title').evaluate(el=>getComputedStyle(el).animationName),'none');
    await reduced.goto('http://127.0.0.1:5187/ankauf');
    await reduced.getByRole('button',{name:'Ist meine Anfrage verbindlich?'}).click();
    assert.equal(await reduced.getByRole('button',{name:'Ist meine Anfrage verbindlich?'}).getAttribute('aria-expanded'),'true');
    await reduced.close();
  }
} finally {await browser?.close();await server.close()}
