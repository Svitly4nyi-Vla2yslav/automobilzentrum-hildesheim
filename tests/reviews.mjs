import { chromium } from 'playwright';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
const server=await createServer({envDir:false,envPrefix:"AMZ_TEST_",server:{host:'127.0.0.1',port:5187}});await server.listen();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try {
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 await page.route('**/api/vehicles',r=>r.fulfill({json:[]}));
 await page.goto('http://127.0.0.1:5187/');
 await page.locator('.intro').waitFor({state:'detached',timeout:6000});
 const track=page.locator('.review-track');await track.scrollIntoViewIfNeeded();
 assert.equal(await track.locator('.review-card').count(),8);
 assert.equal(await track.evaluate(el=>getComputedStyle(el).scrollbarWidth),'none');
 const start=await track.evaluate(el=>el.scrollLeft);await page.waitForTimeout(1000);
 assert.ok(await track.evaluate(el=>el.scrollLeft)>start+8,'reviews should autoplay');
 const box=await track.boundingBox(),before=await track.evaluate(el=>el.scrollLeft);
 await page.mouse.move(box.x+box.width*.7,box.y+box.height*.5);await page.mouse.down();await page.mouse.move(box.x+box.width*.7-150,box.y+box.height*.5,{steps:10});await page.mouse.up();
 const after=await track.evaluate(el=>el.scrollLeft);assert.ok(Math.abs(after-before)>100,'mouse drag changes carousel offset');
 await page.waitForTimeout(2200);const resumed=await track.evaluate(el=>el.scrollLeft);await page.waitForTimeout(850);
 assert.ok(await track.evaluate(el=>el.scrollLeft)>resumed+6,'autoplay resumes after drag');
 await track.focus();const keyBefore=await track.evaluate(el=>el.scrollLeft);await page.keyboard.press('ArrowRight');
 assert.ok(await track.evaluate(el=>el.scrollLeft)!==keyBefore,'keyboard navigation works');
 await page.close();console.log('Passed looping reviews: autoplay, drag, resume, keyboard, hidden scrollbar.');
} finally {await browser.close();await server.close()}
