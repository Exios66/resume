// Run from the repository root against docs/ served under /resume/.
const { chromium, firefox, webkit } = require("playwright");
const assert = require("node:assert/strict");

async function check(engine) {
  const browser = await engine.launch();
  try {
    for (const width of [375, 1280, 320]) {
      for (const theme of ["light", "dark"]) {
        const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: theme });
        const errors = [];
        page.on("pageerror", error => errors.push(error.message));
        await page.goto("http://127.0.0.1:8769/resume/emergence.html");
        await page.waitForSelector(".commands button");
        await page.evaluate(() => document.fonts.ready);
        async function shot(name) {
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          if (engine === chromium && width !== 320) {
            await page.screenshot({ path: __dirname + "/" + name + "-" + width + "-" + theme + ".png" });
          }
        }
        await page.waitForTimeout(800);
        await shot("terminal");
        assert.equal(await page.locator(".emergence").count(), 0);
        await page.click(".login");
        await page.waitForSelector(".departure");
        await page.waitForTimeout(1460);
        await shot("boot");
        await page.waitForTimeout(1280);
        await shot("transfer");
        assert.equal(await page.locator(".emergence").count(), 0);
        await page.waitForTimeout(1050);
        await shot("portal");
        await page.waitForSelector(".departure", {state:"detached"});
        await page.waitForTimeout(720);
        await shot("trace");
        await page.waitForTimeout(3200);
        await shot("lorenz");
        await page.click('[data-run="help"]');
        await page.locator('[data-run="neuron"]').focus();
        await page.locator(".console").evaluate(el => el.scrollIntoView({block:"center", behavior:"instant"}));
        await page.waitForSelector("#tip-neuron");
        await shot("commands");
        await page.click('[aria-label="Next system"]');
        await page.click(".field-controls a");
        await page.waitForSelector('.emergence-title:has-text("A fold in time")');
        assert.deepEqual(errors, []);
        await page.close();
        console.log(engine.name(), width, theme);
      }
    }
  } finally {
    await browser.close();
  }
}

// The boot-down: log out with motion and land on the prompt, in place, with no page errors.
async function bootDown(engine) {
  const browser = await engine.launch();
  try {
    for (const width of [375, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 850 }, reducedMotion: "no-preference" });
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.goto("http://127.0.0.1:8769/resume/emergence.html");
      await page.evaluate(() => { window.stayed = true; });
      await page.click(".login");
      await page.click(".departure button");
      await page.waitForSelector(".field-controls:not([hidden])");
      await page.click(".scope-exit");
      await page.waitForSelector(".departure");
      await page.waitForSelector(".departure", { state: "detached", timeout: 12000 });
      assert.match(await page.textContent(".scope output"), /Connection to unlimited closed/);
      assert.equal(await page.evaluate(() => window.stayed), true);
      assert.equal(await page.evaluate(() => document.activeElement.matches(".login")), true);
      assert.deepEqual(errors, []);
      await page.close();
      console.log(engine.name(), width, "boot-down");
    }
  } finally {
    await browser.close();
  }
}

(async () => {
  // node check.cjs [chromium | webkit | firefox]; every engine when none is named.
  const wanted = [chromium, webkit, firefox].filter(engine => !process.argv[2] || process.argv[2] === engine.name());
  if (!wanted.length) throw Error("Unknown browser " + process.argv[2] + ": use chromium, webkit or firefox");
  for (const engine of wanted) {
    await check(engine);
    await bootDown(engine);
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
