const {chromium, firefox, webkit} = require('playwright');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');
const url = pathToFileURL(__dirname+'/index.html').href;
// Screenshots go to the gitignored evidence folder; publish them with scripts/evidence/publish.py.
const out = require('node:path').join(__dirname, '..', '..', 'evidence', 'emergence-spec');
require('node:fs').mkdirSync(out, {recursive: true});
(async()=>{
  for(const engine of [chromium,firefox,webkit]){
    const browser=await engine.launch();
    try {
      for(const width of [375,1280]){
        const page=await browser.newPage({viewport:{width,height:780},colorScheme:'light'});
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.goto(url);
        await page.evaluate(()=>document.fonts.ready);
        const scroll=async bottom=>{
          await page.evaluate(bottom=>window.scrollTo(0,bottom?document.body.scrollHeight:0),bottom);
          await page.waitForFunction(bottom=>bottom?window.scrollY>0:window.scrollY===0,bottom);
          await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
        };
        const time=page.locator('input').first();
        assert.equal(await page.textContent('h1'),'The Eternal Return');
        assert.equal(await time.inputValue(),'25');
        await scroll(true);
        assert.equal(await time.inputValue(),'100');
        await scroll(false);
        assert.equal(await time.inputValue(),'25');
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.waitForFunction(()=>document.querySelector('#follow').disabled);
        await scroll(true);
        assert.equal(await time.inputValue(),'100');
        await scroll(false);
        assert.equal(await time.inputValue(),'100');
        await page.emulateMedia({reducedMotion:'no-preference'});
        await page.waitForFunction(()=>!document.querySelector('#follow').disabled);
        await time.press('End');
        await scroll(false);
        assert.equal(await time.inputValue(),'100');
        await page.click('#follow');
        await scroll(false);
        assert.equal(await time.inputValue(),'25');
        await time.press('End');
        for(const scheme of ['light','dark']){
          if(scheme==='dark') await page.click('#theme');
          assert.equal(await page.locator('#theme').getAttribute('aria-pressed'),String(scheme==='dark'));
          for(const [i,name] of ['neuron','lorenz','rossler'].entries()){
            await page.locator('nav button').nth(i).click();
            const file=out+'/'+name+'-'+width+'-'+scheme;
            const verify=async()=>page.evaluate(()=>({
              valid:paths.every(path=>path.every(p=>p.every(Number.isFinite))),
              overflow:document.documentElement.scrollWidth>innerWidth,
              count:paths[0].length, image:cv.toDataURL()
            }));
            const initial=await verify();
            assert(initial.valid&&!initial.overflow&&initial.image.length>20000);
            assert.equal(initial.count,[28001,9601,13001][i]);
            if(engine===chromium) await page.screenshot({path:file+'.png',fullPage:true});
            await time.press('Home');
            await time.press('ArrowRight');
            assert.equal(await time.inputValue(),'2');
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
            assert((await verify()).image!==initial.image);
            assert.match(await page.locator('canvas').getAttribute('aria-label'),/portrait .*trace/);
            await scroll(false);
            assert.equal(await time.inputValue(),'2');
            await time.press('End');
            assert((await verify()).image===initial.image);
            if(i===2){
              const tilt=page.locator('#tilt input');
              const trace=()=>page.evaluate(()=>cv.getContext('2d').getImageData(0,1020,1920,195).data.reduce((n,v)=>n+v,0));
              const original=await trace();
              await tilt.press('Home');
              assert((await verify()).image!==initial.image);
              assert.equal(await trace(),original);
              if(engine===chromium) await page.screenshot({path:file+'-overhead.png',fullPage:true});
              await tilt.fill('54');
              assert((await verify()).image===initial.image);
            }
            if(i===1&&engine===chromium){
              await time.fill('52');
              await page.screenshot({path:file+'-mid.png',fullPage:true});
              await time.press('End');
            }
            assert(!await page.locator('math').isVisible());
            await page.click('summary');
            assert(await page.locator('details').evaluate(d=>d.open));
            assert(await page.locator('math').isVisible());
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
