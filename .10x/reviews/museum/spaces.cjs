const pw = require(process.cwd() + '/node_modules/playwright');
const assert = require("node:assert/strict");
(async () => {
 for(const engine of (process.env.ENGINES || 'chromium,webkit,firefox').split(',')){
  const browser = await pw[engine].launch();
  try {
   for(const width of (process.env.WIDTHS || '1280,375').split(',').map(Number)){
    for(const colorScheme of (process.env.THEMES || "light,dark").split(',')){
    const page = await browser.newPage({viewport:{width,height:800},colorScheme,reducedMotion:"reduce"});
    const errors=[];
    page.on("pageerror", e=>{console.log(e);errors.push(e.message)});
    page.on("console", m=>{if(["error","warning"].includes(m.type()))console.log(m.text())});
    page.setDefaultTimeout(18000);
    await page.goto('http://127.0.0.1:8729/emergence.html');
    const click = s=>page.locator(s).click();
    const key = s=>page.locator(s).press('Enter');  // the aquarium's controls fade; the keyboard still reaches them
    const shot = async name => {
      await page.evaluate(()=>document.fonts.ready);
      await page.waitForTimeout(180);
      if(engine==='chromium') await page.screenshot({path:(process.env.SHOTS||'.10x/reviews/museum')+'/'+width+'-'+colorScheme+'-'+name+'.png'});
      const overflow=await page.evaluate(()=>[...document.querySelectorAll('.rotunda button,.rotunda a,.placard')].filter(e=>{
        const r=e.getBoundingClientRect();
        return r.width && (r.left<0 || r.right>innerWidth || r.bottom>innerHeight || r.top<0);
      }).map(e=>e.textContent));
      assert.deepEqual(overflow,[]);
    };
    await click('.login');
    await click('.museum-entry');
    await page.waitForFunction(()=>document.querySelector('.caption').textContent.includes('Drag to turn'));
    await shot('tour');
    await click('.walk');
    await page.locator('.walking').waitFor();
    await shot('walk');
    await click('.walk');
    await click('.plan'); await shot('map'); await click('.plan');
    // The seven exhibits in the order their dials stand; the mail room is space 8.
    for(const i of [0,1,2,3,4,8,5]){
      await click('.enter-room');
      await page.locator('[data-space="'+i+'"]').waitFor();
      await shot('room-'+i);
      await click('.walk');
      await page.keyboard.press('ArrowRight');
    }
    await click('.approach');
    await page.waitForFunction(()=>document.querySelector('.caption').textContent.startsWith('Two'));
    await shot('near');
    await click('.aquarium');
    await page.locator('[data-space="6"]').waitFor();
    await shot('aquarium');
    await key('.pause-reef');
    await page.waitForTimeout(640);
    await key('.pause-reef');
    await key('.garden');
    await page.locator('[data-space="7"]').waitFor();
    await shot('garden');
    await page.keyboard.press("Escape");
    await page.locator('.museum-entry').waitFor();
    assert.deepEqual(errors,[]);
    console.log(engine,width,colorScheme,'passed');
    await page.close();
    }
   }
  } finally {await browser.close()}
 }
})();
