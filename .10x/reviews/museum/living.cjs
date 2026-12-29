const {chromium}=require(process.cwd()+"/node_modules/playwright");
const assert=require("node:assert/strict");
const out=process.env.SHOTS;
(async()=>{
  const browser=await chromium.launch({args:["--use-angle=metal","--enable-gpu","--ignore-gpu-blocklist"]});
  try {
    for(const width of [1280,375]) for(const colorScheme of ["dark","light"]) {
      const p=await browser.newPage({viewport:{width,height:800},colorScheme,reducedMotion:"reduce"});
      const errors=[];
      p.on("pageerror",e=>{errors.push(e.message);console.error(e)});
      p.on("console",m=>{if(m.text().includes("Unable")) console.error(m.text())});
      const shot=async label=>{
        await p.mouse.move(1,400);
        await p.waitForTimeout(160);
        await p.screenshot({path:out+"/"+width+"-"+colorScheme+"-"+label+".png"});
      };
      // A move of the pointer brings back controls that faded while a slow device drew.
      const click=async s=>{await p.mouse.move(2,300);await p.mouse.move(4,302);await p.locator(s).click();};
      await p.goto("http://127.0.0.1:8729/emergence.html");
      await click(".login");await click(".museum-entry");
      await p.waitForFunction(()=>document.querySelector(".caption").textContent.includes("Drag to turn"));
      await click(".plan");await shot("map");
      await p.keyboard.press("ArrowRight");await shot("flight-map");
      await p.keyboard.press("ArrowLeft");
      await p.locator(".rotunda canvas").click({position:{x:width/2+Math.min(width*.88,456)*.38*.65,y:344}});
      await p.locator('[data-space="7"]').waitFor();
      const description=()=>p.locator(".compass").getAttribute("aria-description");
      assert.match(await description(),/facing north.*lily pools/);
      await shot("garden");
      await click(".compass");await shot("paths");await click(".compass");
      await p.evaluate(()=>{
        const gl=document.querySelector(".walk-view").getContext("webgl2"), prog=gl.getParameter(gl.CURRENT_PROGRAM);
        const eye=gl.getUniformLocation(prog,"eye");
        window.camera=()=>gl.getUniform(prog,eye);
      });
      const move=async(key,condition)=>{
        await p.keyboard.down(key);
        await p.waitForFunction(condition);
        await p.keyboard.up(key);
      };
      await move("d","camera()[0]>5.65");
      await move("w","camera()[1]>1.32");
      assert.match(await description(),/east of centre/);
      await shot("palms");
      await move("a","camera()[0]<.28");
      await move("w","camera()[1]>6.8");
      await shot("grove");
      await click(".aquarium");await p.locator('[data-space="6"]').waitFor();await shot("reef");
      assert.match(await description(),/glass tunnel/);
      await click(".compass");await shot("tank-chart");await click(".compass");
      const seen=new Set();
      for(let i=0;i<6;i++) {
        await click(".species");
        await p.locator(".field-art").waitFor();
        const name=await p.locator(".placard strong").textContent();
        if(seen.has(name)) break;
        seen.add(name);
        await shot("animal-"+i);
      }
      assert.ok(seen.size >= (width===1280?6:4));
      const card=()=>p.locator(".field-art").evaluate(c=>c.toDataURL());
      const start=await card();await click(".pause-reef");
      await p.waitForFunction(s=>document.querySelector(".field-art").toDataURL()!==s,start);
      await p.waitForTimeout(900);
      await click(".pause-reef");
      const end=await card();await p.waitForTimeout(300);assert.equal(await card(),end);
      await click(".walk");
      await p.locator(".field-art").waitFor({state:"hidden"});
      assert.deepEqual(errors,[]);
      console.log(width,colorScheme,[...seen].join(", "));
      await p.close();
    }
  } finally {await browser.close();}
})();
