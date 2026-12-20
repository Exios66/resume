// Observe the actual monitor transform, including the last frame before handover.
const {chromium} = require(process.cwd()+"/node_modules/playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
(async () => {
  const browser=await chromium.launch();
  try {
    for (const width of [1280,375]) {
      const page=await browser.newPage({viewport:{width,height:800},reducedMotion:"no-preference"});
      await page.addInitScript(() => {
        const proto=CanvasRenderingContext2D.prototype, draw=proto.drawImage;
        window.warp={entry:[],exit:[],shots:[]};
        proto.drawImage=function(image,...args) {
          if (image.src?.includes("workstation-") && this.canvas.closest(".departure")) {
            const leaving=this.canvas.closest("dialog").ariaLabel.startsWith("Shutting");
            const list=leaving?warp.exit:warp.entry;
            list.push(this.getTransform().a);
            if (leaving && (warp.shots.length===0 || performance.now()-warp.last>440)) {
              warp.last=performance.now();
              queueMicrotask(()=>warp.shots.push(this.canvas.toDataURL("image/jpeg",.91)));
            }
          }
          return draw.call(this,image,...args);
        };
      });
      await page.goto("http://127.0.0.1:8729/emergence.html");
      await page.locator(".login").click();
      const logout=page.getByRole("button",{name:"Log out"});
      await logout.waitFor();
      const rotated=process.env.ROTATE ? (width===375 ? 1280 : 375) : width;
      if (rotated!==width) await page.setViewportSize({width:rotated,height:800});
      await logout.click();
      await page.locator(".login").waitFor();
      const {entry,exit,shots}=await page.evaluate(()=>warp);
      assert.ok(entry.length>5 && exit.length>5);
      assert.ok(entry.at(-1)>entry[0]*1.5);
      if (width===rotated) assert.ok(Math.abs(exit[0]-entry.at(-1))<.001);
      else {
        const [sx,sy]=width===375 ? [1.16,1.29] : [1.34,1.32];
        assert.ok(Math.abs(exit[0]-Math.max(rotated/(sx*218),800/(sy*148)))<.001);
      }
      assert.ok(Math.abs(exit.at(-1)-(width===rotated?entry[0]:Math.max(rotated/(width===375?405:1000),800/(width===375?900:563))))<.001);
      assert.ok(exit.every((x,i)=>!i || x<=exit[i-1]+.00001));
      console.log(width,entry.length,exit.length,exit[0],exit.at(-1));
      // Frames are written only when SHOTS names a folder; the assertions above run either way.
      if (process.env.SHOTS) shots.forEach((url,i)=>fs.writeFileSync(path.join(process.env.SHOTS,width+"-exit-"+String(i).padStart(2,"0")+".jpg"),Buffer.from(url.split(",")[1],"base64")));
      await page.close();
    }
  } finally {await browser.close();}
})();
