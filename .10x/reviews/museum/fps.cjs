const { chromium }=require(process.cwd()+"/node_modules/playwright");
(async()=>{
 const b=await chromium.launch();
 try{
 const page=await b.newPage({viewport:{width:1280,height:800},reducedMotion:"reduce"});
 // A frame that throws ends the walk's drawing, but not the counting below: no number is given for such a room.
 const broken=[];
 page.on('pageerror',e=>broken.push(e));
 page.on('console',m=>{if(m.type()==='warning'&&!m.text().includes('stall')) console.error(m.text())});
 await page.goto('http://127.0.0.1:8729/emergence.html');
 const click=s=>page.locator(s).click();
 await click('.login');await click('.museum-entry');
 await page.waitForFunction(()=>document.querySelector('.caption').textContent.includes('Drag to turn'));
 await click('.walk');await page.locator('.walking').waitFor();
 console.log(await page.evaluate(()=>{
 const gl=document.querySelector('.walk-view').getContext('webgl2');
 return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
 }));
 // The hall, the seven exhibits in the order their dials stand, the aquarium and the garden.
 for(const i of [-1,0,1,2,3,4,8,5,6,7]){
 if(i>=0){
 await click('.walk');
 if(i>0 && i!==6 && i!==7) await page.keyboard.press('ArrowRight');
 await click(i===6?'.aquarium':i===7?'.garden':'.enter-room');
 await page.locator('[data-space="'+i+'"]').waitFor();
 }
 if(i===6) await page.locator('.pause-reef').press('Enter'); // The controls may have faded; the keyboard still reaches them.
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
 if(broken.length) throw Error('space '+i+' failed while it was measured: '+broken[0]);
 console.log(i,JSON.stringify(r));
 if(i!==6)await page.keyboard.up('ArrowRight');
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
