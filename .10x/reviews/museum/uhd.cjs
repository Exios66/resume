const { chromium } = require(process.cwd() + "/node_modules/playwright");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: {width:3840,height:2160}, reducedMotion:"reduce", colorScheme:"dark"
    });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("http://127.0.0.1:8729/emergence.html");
    const click = selector => page.locator(selector).click();
    await click(".login");
    await click(".museum-entry");
    await page.waitForFunction(() => document.querySelector(".caption").textContent.includes("Drag to turn"));
    await page.locator(".quality").selectOption("uhd");
    for (const view of ["walk","aquarium","garden"]) {
      await click("." + view);
      await page.locator(view==="walk" ? ".walking" : '[data-space="'+(view==="garden"?7:6)+'"]').waitFor();
      const dimensions = await page.locator(".walk-view").evaluate(c => {
        const gl = c.getContext("webgl2");
        return [gl.drawingBufferWidth,gl.drawingBufferHeight,gl.getError()];
      });
      assert.deepEqual(dimensions, [3840,2160,0]);
      await page.mouse.move(0,1000);
      await page.screenshot({path:".10x/reviews/museum/uhd-"+view+".png"});
      console.log(view,dimensions);
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})();
