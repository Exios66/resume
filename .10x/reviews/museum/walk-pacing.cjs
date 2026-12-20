// Serve docs/ locally. Run from the repo root with BASE and optional SHOTS.
// This measures animation-frame cadence on the host GPU, not phone hardware.
const { chromium } = require(process.cwd() + "/node_modules/playwright");
const assert = require("node:assert/strict");
// STILL=1 holds no key, as a control: the same measurement must then report no turn.
const { BASE = "http://127.0.0.1:8729/", SHOTS, STILL } = process.env;

async function measure(page, name, mobile) {
  const session = await page.context().newCDPSession(page);
  const turn = page.locator('[data-walk="right"]');
  const box = await turn.boundingBox();
  const point = { x: box.x + box.width/2, y: box.y + box.height/2 };
  const touch = (type, touchPoints) => session.send("Input.dispatchTouchEvent", {type, touchPoints});
  if (STILL) {}
  else if (mobile) await touch("touchStart", [point]);
  else await page.keyboard.down("ArrowRight");
  const result = await page.evaluate(async () => {
    const c = document.querySelector(".walk-view");
    const gl = c.getContext("webgl2");
    const program = gl.getParameter(gl.CURRENT_PROGRAM);
    const eye = gl.getUniformLocation(program,"eye");
    // eye holds (x, y, sin, cos) of the heading; summing the turn between frames counts a full revolution too.
    const heading = () => { const v = gl.getUniform(program,eye); return Math.atan2(v[2],v[3]); };
    const frame = () => new Promise(requestAnimationFrame);
    let t = await frame();
    const warm = t;
    while (t-warm < 1500) t = await frame();
    const start = t, intervals = [], sizes = new Set();
    let last = heading(), swept = 0;
    while (t-start < 6000) {
      const prev = t;
      t = await frame();
      intervals.push(t-prev);
      sizes.add(c.width+"x"+c.height);
      const now = heading();
      swept += Math.abs(Math.atan2(Math.sin(now-last),Math.cos(now-last)));
      last = now;
    }
    intervals.sort((a,b)=>a-b);
    return { fps: +(1000*intervals.length/(t-start)).toFixed(1),
      p95ms: +intervals[Math.ceil(intervals.length*.95)-1].toFixed(1),
      over40ms: intervals.filter(x=>x>40).length, sizes:[...sizes],
      turned: swept>.01, sweptTurns: +(swept/(2*Math.PI)).toFixed(2) };
  });
  if (STILL) {}
  else if (mobile) await touch("touchEnd", []);
  else await page.keyboard.up("ArrowRight");
  await session.detach();
  if (STILL) assert.ok(!result.turned, "a still camera must not count as turning");
  else assert.ok(result.turned, "the camera must turn during measurement");
  console.log(page.viewportSize().width, name, JSON.stringify(result));
}

(async () => {
  const browser = await chromium.launch({args:["--use-angle=metal","--enable-gpu","--ignore-gpu-blocklist"]});
  try {
    for (const width of [375,1280]) {
      const mobile = width===375;
      for (const colorScheme of SHOTS ? ["light","dark"] : ["light"]) {
        const page = await browser.newPage({viewport:{width,height:812}, colorScheme,
          deviceScaleFactor:mobile?3:1,hasTouch:mobile,isMobile:mobile,reducedMotion:"reduce"});
        const errors = [];
        page.on("pageerror", error => errors.push(error.message));
        // The controls fade after five seconds without input; a pointer move brings them back, as a visitor's would.
        const activate = async selector => mobile ? page.tap(selector) : (await page.mouse.move(2,400+Math.random()), page.click(selector));
        await page.goto(new URL("emergence.html",BASE).href);
        for (const selector of [".login",".museum-entry",".walk"]) await activate(selector);
        for (const [room,id] of [["hall",-1],["aquarium",6],["garden",7]]) {
          if (id>=0) await activate("."+room);
          await page.waitForSelector('[data-space="'+id+'"] .walk-view');
          if (id===6) await activate(".pause-reef");
          if (SHOTS) {
            await page.waitForTimeout(450);
            await page.screenshot({path:SHOTS+"/"+width+"-"+colorScheme+"-"+room+".png",scale:"css"});
          }
          if (colorScheme==="light" && id>=0) await measure(page,room,mobile);
        }
        assert.deepEqual(errors,[]);
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
})();
