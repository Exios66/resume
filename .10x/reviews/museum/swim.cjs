const {chromium}=require(process.cwd()+"/node_modules/playwright");
(async()=>{
  const browser=await chromium.launch({args:["--use-angle=metal","--enable-gpu","--ignore-gpu-blocklist"]});
  try {
    const size={width:1280,height:800};
    const ctx=await browser.newContext({viewport:size,reducedMotion:"reduce",recordVideo:{dir:process.env.SHOTS,size}});
    const p=await ctx.newPage();
    const click=s=>p.locator(s).click();
    const hold=async(key,ms)=>{
      await p.keyboard.down(key);await p.waitForTimeout(ms);await p.keyboard.up(key);
    };
    // Walk until the camera reaches a place, not for a fixed time, so a stop at a boundary fails loudly.
    const until=async(key,test,place)=>{
      await p.keyboard.down(key);
      try {
        await p.waitForFunction(test=>{
          const gl=document.querySelector(".walk-view").getContext("webgl2");
          const program=gl.getParameter(gl.CURRENT_PROGRAM);
          const [x,y]=gl.getUniform(program,gl.getUniformLocation(program,"eye"));
          return new Function("x","y","return "+test)(x,y);
        },test,{timeout:8000});
      } catch {throw new Error("the camera did not reach "+place);}
      finally {await p.keyboard.up(key);}
    };
    await p.goto("http://127.0.0.1:8729/emergence.html");
    await click(".login");await click(".museum-entry");await click(".aquarium");
    await click(".pause-reef");await p.mouse.move(2,400);
    for(let i=0;i<6;i++) {await click(".species");await p.waitForTimeout(1750);}
    await hold("w",1150);await hold("a",670);
    await p.waitForTimeout(3400);
    await click(".compass");await p.waitForTimeout(1700);await click(".compass");
    await click(".garden");await p.waitForTimeout(1100);
    await until("d","x>5.2","the east path");await until("w","Math.abs(y-1.5)<.25","the middle crossing");
    await click(".compass");await p.waitForTimeout(1400);await click(".compass");
    await hold("a",2150);await p.waitForTimeout(950);
    await ctx.close();
    console.log(await p.video().path());
  } finally {await browser.close();}
})();
