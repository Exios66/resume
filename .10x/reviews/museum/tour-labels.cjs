// Renders each chapter title of a recorded tour as a transparent PNG, in the
// museum's own type, for tour-encode.py to overlay.
// Usage: node .10x/reviews/museum/tour-labels.cjs <outdir>
const pw = require(process.cwd()+"/node_modules/playwright");
const fs = require("fs");
const out = process.argv[2];
const { chapters } = JSON.parse(fs.readFileSync(out+"/chapters.json"));
(async () => {
  const browser = await pw.chromium.launch();
  const page = await browser.newPage({deviceScaleFactor:1});
  for (const [i, {title}] of chapters.entries()) {
    await page.setContent(`<html><body style="margin:0;background:transparent">
      <div id="l" style="display:inline-block;padding:10px 20px;border-radius:10px;background:#0a1425d9;
        border:1px solid #f2d29d66;color:#fff7e6;font:500 24px/1.2 'Avenir Next','Helvetica Neue',sans-serif;
        letter-spacing:.01em">${title.replace(/&/g,"&amp;").replace(/</g,"&lt;")}</div></body></html>`);
    await page.locator("#l").screenshot({path:`${out}/label-${i}.png`, omitBackground:true});
  }
  await browser.close();
})();
