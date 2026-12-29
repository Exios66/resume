const pw=require(process.cwd()+'/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{for(const engine of ['chromium','webkit','firefox']){
 const browser=await pw[engine].launch();
 try{
 for(const width of [375,1280])for(const colorScheme of ['light','dark']){
 const page=await browser.newPage({viewport:{width,height:800},colorScheme,reducedMotion:'reduce',hasTouch:width===375});
 const errors=[];
 page.on('console',m=>{if(m.type()==='error')console.log(m.text())});
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(8000);
 await page.goto('http://127.0.0.1:8729/emergence.html');
 await page.locator('.login').click();
 await page.locator('.museum-entry').click();
 await page.waitForFunction(()=>document.querySelector('.caption').textContent.includes('Drag to turn'));
 const shot=async name=>{if(engine==='chromium')await page.screenshot({path:'.10x/reviews/museum/'+width+'-'+colorScheme+'-'+name+'.png'})};
 await shot('tour');
 await page.locator('.walk').click();
 await page.locator('.walk-view').waitFor();
 await shot('walk');
 await page.keyboard.down('w');
 await page.locator('.observe').waitFor();
 await page.keyboard.up('w');
 await shot('near');
 await page.locator('.observe').click();
 await page.locator('.rotunda').waitFor({state:'hidden'});
 await page.locator('.museum-entry').click();
 await page.locator('.plan').click();
 await shot('map');
 await page.locator('.walk').click();
 await page.locator('.walk-view').waitFor();
 await page.keyboard.press('Escape');
 await page.locator('.museum-entry').waitFor();
 assert.deepEqual(errors,[]);
 console.log(engine,width,colorScheme,'passed');
 await page.close()
 }
 }finally{await browser.close()}
}})()
