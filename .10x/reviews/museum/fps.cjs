const { chromium }=require(process.cwd()+"/node_modules/playwright");
(async()=>{
 const b=await chromium.launch();
 try{
 const page=await b.newPage({viewport:{width:1280,height:800},reducedMotion:"reduce"});
 // A frame that fails stops the walk while the browser's own frames go on, so its rate would mean nothing.
 const failed=[];
 page.on('pageerror',e=>failed.push(e.message));
 page.on('console',m=>{if(m.type()==='warning'&&!m.text().includes('stall')) failed.push(m.text())});
 await page.goto('http://127.0.0.1:8729/emergence.html');
 const click=s=>page.locator(s).click();
 await click('.login');await click('.museum-entry');
 await page.waitForFunction(()=>document.querySelector('.caption').textContent.startsWith('Drag'));
 await click('.walk');await page.locator('.walking').waitFor();
 console.log(await page.evaluate(()=>{
 const gl=document.querySelector('.walk-view').getContext('webgl2');
 return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
 }));
 // The hall on foot, the seven exhibits in the order they are met, then the aquarium and the garden.
 for(const stop of ['hall',0,1,2,3,4,5,6,'aquarium','garden']){
 // The aquarium and the garden fade the controls while nobody touches anything, so wake them first.
 await page.mouse.move(5,5);await page.mouse.move(6,6);
 if(stop!=='hall'){
 await click('.walk');
 if(stop>0) await page.keyboard.press('ArrowRight');
 await click(typeof stop==='string'?'.'+stop:'.enter-room');
 await page.locator('.walking').waitFor();
 }
 const name=stop==='hall'?'The hall':await page.locator('.rotunda strong').textContent();
 if(stop==='aquarium') await click('.pause-reef');
 else await page.keyboard.down('ArrowRight');
 const r=await page.evaluate(async()=>{
 const c=document.querySelector('.walk-view');
 const frame=()=>new Promise(r=>requestAnimationFrame(r));
 let t=await frame(); const warm=t;while(t-warm<450)t=await frame();
 const start=t,ts=[];
 while(t-start<2100){const p=t;t=await frame();ts.push(t-p)}
 ts.sort((a,b)=>a-b);
 return {fps:+(ts.length*1000/(t-start)).toFixed(1),p95:+ts[Math.floor(.95*ts.length)].toFixed(1),pixels:[c.width,c.height]};
 });
 if(failed.length || !await page.locator('.rotunda.walking').count()) throw Error(name+' stopped drawing: '+(failed.join('; ')||'the walk closed'));
 console.log(name,JSON.stringify(r));
 if(stop!=='aquarium')await page.keyboard.up('ArrowRight');
 }
 }finally{await b.close()}
})()
