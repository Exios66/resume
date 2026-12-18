// Run from the repository root after a render. Compare to the main before the rewrite.
const {chromium, firefox, webkit} = require('playwright');
const {execFileSync} = require('node:child_process');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');
const parent = '7532b6063a5e84b19a6bc9fe38c5f72a41756318';
const pages = {'projects/index.html':19,'index.html':4,'research.html':3};
const examples = ['telematics-risk-model','loss-ledger','crypto-signal-research'];
(async()=>{
  for(const engine of [chromium,firefox,webkit]){
    const browser=await engine.launch();
    try {
      for(const width of [375,1280]) for(const colorScheme of ['light','dark']){
        const page=await browser.newPage({viewport:{width,height:900},colorScheme,reducedMotion:'reduce'});
        for(const [file,count] of Object.entries(pages)){
          const old=execFileSync('git',['show',parent+':docs/'+file],{encoding:'utf8'});
          await page.goto(pathToFileURL('docs/'+file).href);
          await page.evaluate(()=>document.fonts.ready);
          const cards=await page.evaluate(html=>{
            function read(doc){
              return [...doc.querySelectorAll('section.card')].map(card=>{
                const a=card.querySelector('h3 a');
                const copy=[...card.querySelectorAll('p:not(:has(.tag,.kicker))')]
                  .map(p=>p.textContent.trim()).join(' ');
                return {id:card.id,href:a.getAttribute('href'),words:copy.split(/\s+/).length,copy};
              });
            }
            return [read(new DOMParser().parseFromString(html,'text/html')),read(document)];
          },old);
          const [before,after]=cards;
          assert.equal(after.length,count);
          assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
          after.forEach((card,i)=>{
            assert.equal(card.id,before[i].id);
            assert.equal(card.href,before[i].href);
            assert.notEqual(card.copy,before[i].copy);
            if(card.href.includes('telematics-risk')) assert.match(card.copy,/simulation.*100,000.*354/);
            if(card.id==='loss-ledger') assert.match(card.copy,/332.*one insurer group and one line of business.*95%.*76%/);
            if(count===3&&card.id==='psychometric-digital-twin')
              assert.match(card.copy,/DeepSeek.*second prompt.*across levels of profile detail.*5.02/);
            // CodeRabbit on 2544b9e: a neuron edit applies to the next generation, and routing is a design goal.
            if(card.href.includes('neuron-atlas')) assert.match(card.copy,/switch it off\. Generate the same story again/);
            if(count===3&&card.href.includes('digital-mailroom.')) assert.match(card.copy,/designed to save the most expensive model calls/);
            assert.doesNotMatch(card.copy,/mid-story|reserves the most expensive/);
            if(card.id==='crypto-signal-research') assert.match(card.copy,/60.*40 days.*56.*none/);
          });
          if(engine===chromium){
            if(width===375&&colorScheme==='light'){
              const total=a=>a.reduce((sum,c)=>sum+c.words,0);
              console.log(file,total(before),'→',total(after));
              if(count===19) examples.forEach(id=>console.log(id,...cards.map(a=>a.find(c=>c.id===id).words)));
            }
            const prefix=__dirname+'/'+width+'-'+colorScheme+'-';
            if(count===19){
              for(const id of examples) await page.locator('#'+id).screenshot({path:prefix+id+'.png'});
            }else{
              const boxes=await page.locator('section.card').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().toJSON()));
              const y=Math.floor(boxes[0].top);
              await page.screenshot({path:prefix+(count===4?'home':'research')+'.png',
                fullPage:true,clip:{x:0,y,width,height:Math.ceil(Math.max(...boxes.map(b=>b.bottom)))-y}});
            }
          }
          for(const id of count===19?examples:[after[0].id]){
            const link=page.locator('#'+id+' h3 a');
            const dest=await link.evaluate(a=>a.href);
            await link.press('Enter');
            await page.waitForURL(dest);
            assert.equal(await page.locator('h1').count(),1);
            await page.goBack();
          }
        }
        await page.close();
      }
      console.log(engine.name(),'12 page cases passed');
    } finally {await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
