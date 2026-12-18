const {chromium, firefox, webkit} = require('playwright');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');
const url = pathToFileURL(__dirname+'/index.html').href;
(async()=>{
  for(const engine of [chromium,firefox,webkit]){
    const browser=await engine.launch();
    try {
      for(const width of [375,1280]){
        const page=await browser.newPage({viewport:{width,height:940},colorScheme:'light'});
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.goto(url);
        await page.evaluate(()=>document.fonts.ready);
        for(const scheme of ['light','dark']){
          if(scheme==='dark') await page.click('#theme');
          assert.equal(await page.locator('#theme').getAttribute('aria-pressed'),String(scheme==='dark'));
          for(const [i,name] of ['neuron','lorenz','rossler'].entries()){
            await page.locator('nav button').nth(i).click();
            const file=__dirname+'/'+name+'-'+width+'-'+scheme;
            const verify=async()=>page.evaluate(()=>({
              valid:paths.every(path=>path.every(p=>p.every(Number.isFinite))),
              overflow:document.documentElement.scrollWidth>innerWidth,
              count:paths[0].length, image:cv.toDataURL().length
            }));
            const initial=await verify();
            assert(initial.valid&&!initial.overflow&&initial.image>20000);
            assert.equal(initial.count,[28001,9601,13001][i]);
            if(engine===chromium) await page.screenshot({path:file+'.png',fullPage:true});
            await page.press('input','Home');
            await page.press('input','ArrowRight');
            assert.equal(await page.inputValue('input'),'2');
            const sample=await page.evaluate(()=>{
              const dots=[];
              const arc=ctx.arc.bind(ctx);
              ctx.arc=(x,y,...rest)=>{dots.push([x,y]);arc(x,y,...rest)};
              draw();
              ctx.arc=arc;
              const path=paths[0], n=(path.length-1)*2/100;
              const p=path[n], strip=dots[paths.length];
              const unit=j=>(p[j]-bounds[j][0])/(bounds[j][1]-bounds[j][0]);
              return [dots[0][0]-12-616*unit(0),dots[0][1]-310+298*unit(1),
                      strip[0]-12-616*.02,strip[1]-398+53*unit(2),
                      n*study.dt*study.skip-study.duration*.02];
            });
            assert(sample.every(error=>Math.abs(error)<1e-8));
            assert((await verify()).image<initial.image);
            await page.press('input','End');
            assert.equal((await verify()).image,initial.image);
            await page.click('summary');
            assert.equal(await page.locator('mtr').count(),3);
            if(engine===chromium&&i===0&&scheme==='light')
              await page.screenshot({path:file+'-method.png',fullPage:true});
            assert(!(await verify()).overflow);
            await page.click('summary');
          }
        }
        assert.deepEqual(errors,[]);
        await page.close();
      }
      console.log(engine.name(),'12 cases passed');
    } finally {await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
