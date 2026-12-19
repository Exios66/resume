// Usage: node shoot.cjs <baseURL> <outdir> <label>
const { chromium } = require('playwright');
const [base, out, label] = process.argv.slice(2);
const targets = [
  { page: 'index.html', name: 'home-mailroom-ml', sel: '.card:has(h3 a[href$="projects/mailroom-ml.html"])' },
  { page: 'index.html', name: 'home-neuron-atlas', sel: '.card:has(h3 a[href$="projects/neuron-atlas.html"])' },
  { page: 'projects/index.html', name: 'projects-mailroom-ml', sel: '.card:has(h3 a[href$="mailroom-ml.html"])' },
  { page: 'projects/index.html', name: 'projects-neuron-atlas', sel: '.card:has(h3 a[href$="neuron-atlas.html"])' },
  { page: 'projects/mailroom-ml.html', name: 'case-mailroom-ml', sel: 'header, .page-title', full: true },
  { page: 'projects/neuron-atlas.html', name: 'case-neuron-atlas', sel: '.page-title', full: true },
  { page: 'projects/neuron-atlas.html', name: 'neuron-atlas-at-a-glance', sel: '.stats' },
];

async function settle(page) {
  // Stat values count up when they scroll into view: wait until every one is unchanged for 800 ms
  let prev = null;
  for (let i = 0; i < 40; i++) {
    const now = await page.evaluate(() => [...document.querySelectorAll('.stat-value')].map(n => n.textContent).join('|'));
    if (now === prev) return; prev = now; await page.waitForTimeout(800);
  }
}
(async () => {
  const browser = await chromium.launch();
  for (const width of [375, 1280]) for (const theme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 2,
      colorScheme: theme });
    await ctx.addInitScript(t => localStorage.setItem('theme', t), theme);
    const page = await ctx.newPage();
    for (const t of targets) {
      await page.goto(`${base}/${t.page}`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      const file = `${out}/${label}-${t.name}-${width}-${theme}.png`;
      if (t.full) {
        // Title block: from the page title to the end of the first viewport
        const title = page.locator('.page-title').first();
        await title.scrollIntoViewIfNeeded();
        const box = await title.boundingBox();
        await page.evaluate(y => window.scrollTo(0, Math.max(0, y - 80)), box.y + (await page.evaluate(() => scrollY)));
        await settle(page);
        await page.screenshot({ path: file });
      } else {
        const el = page.locator(t.sel).first();
        await el.scrollIntoViewIfNeeded();
        // Wait for the scroll-reveal fade to finish: every animation on the card settled
        await page.waitForTimeout(400);
        await el.evaluate(n => Promise.all(n.getAnimations({ subtree: true }).map(a => a.finished.catch(() => {}))));
        await page.waitForFunction(n => getComputedStyle(n).opacity === '1', await el.elementHandle());
        await settle(page);
        await el.screenshot({ path: file });
      }
      const tags = t.sel === '.stats' ? [await page.locator('.stats').first().innerText()].map(x => x.slice(-60)) : await page.locator(t.full ? '.tag.status' : `${t.sel} .tag.status`).allInnerTexts();
      console.log(`${file.split('/').pop()}  data-theme=${await page.evaluate(() => document.documentElement.dataset.theme)}  status-tags=${JSON.stringify(tags.slice(0, 3))}`);
    }
    await ctx.close();
  }
  await browser.close();
})();
