const { chromium } = require('playwright');
const [base, out, label] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  for (const width of [375, 1280]) for (const theme of ['light', 'dark']) {
    const ctx = await b.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 2, colorScheme: theme });
    await ctx.addInitScript(t => localStorage.setItem('theme', t), theme);
    const p = await ctx.newPage();
    await p.goto(`${base}/index.html`, { waitUntil: 'networkidle' });
    const grid = p.locator('.cards').first();
    for (const c of await grid.locator('.card').all()) { await c.scrollIntoViewIfNeeded(); await p.waitForTimeout(500); }
    await p.waitForFunction(() => [...document.querySelectorAll('.cards .card')].every(n => getComputedStyle(n).opacity === '1'));
    await grid.screenshot({ path: `${out}/${label}-home-featured-grid-${width}-${theme}.png` });
    const h = await grid.locator('.card').evaluateAll(ns => ns.map(n => Math.round(n.getBoundingClientRect().height)));
    console.log(label, width, theme, 'card heights', h.join(','));
    await ctx.close();
  }
  await b.close();
})();
