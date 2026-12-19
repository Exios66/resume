// Captures the aquarium inhabitants, the species guide and the observing fade.
// Usage: serve docs/ on 127.0.0.1:8729, then node .10x/reviews/museum/aquarium-life.cjs [outdir]
const pw = require(process.cwd()+"/node_modules/playwright");
const out = process.argv[2] || "/tmp/aq";
const engines = (process.env.ENGINES || "chromium").split(",");
(async () => {
  for (const name of engines) {
    const browser = await pw[name].launch();
    try {
      for (const [w,h] of [[1280,800],[375,812]]) {
        const page = await browser.newPage({viewport:{width:w,height:h}, colorScheme:"dark"});
        const errors = [];
        page.on("pageerror", e => errors.push(e.message));
        page.on("console", m => { if (m.type()==="error") errors.push(m.text()); });
        await page.goto("http://127.0.0.1:8729/emergence.html");
        await page.locator(".login").click();
        await page.locator(".museum-entry").click();
        await page.waitForFunction(() => document.querySelector(".caption").textContent.startsWith("Drag"));
        await page.locator(".aquarium").click();
        await page.locator('[data-space="6"]').waitFor();
        await page.evaluate(() => {
          const c = document.querySelector(".walk-view"), gl = c.getContext("webgl2");
          const p = gl.getParameter(gl.CURRENT_PROGRAM);
          window.uniform = n => gl.getUniform(p, gl.getUniformLocation(p, n));
          window.glError = () => gl.getError();
        });
        // Play for a while so the animals are spread along their paths.
        if (await page.locator(".pause-reef").textContent() === "Play") await page.locator(".pause-reef").click();
        await page.waitForFunction(() => uniform("clockTime") > 2.5, null, {timeout:60000});
        const shot = s => page.screenshot({path:`${out}/${name}-${w}-${s}.png`});
        await shot("playing");
        // The controls may already have faded (pointer-events: none); a move over the view brings them back.
        await page.locator(".walk-view").hover({force:true});
        await page.locator(".species").click();
        await page.waitForTimeout(400);
        await shot("guide");
        const guide = await page.locator(".rotunda strong").textContent();
        await page.mouse.move(5,5);
        await page.waitForTimeout(6800);
        const faded = await page.locator(".rotunda").evaluate(d => d.classList.contains("observing"));
        await shot("observing");
        const err = await page.evaluate(() => glError());
        console.log(name, w, {guide, faded, glError: err, errors});
        await page.close();
      }
    } finally { await browser.close(); }
  }
})();
