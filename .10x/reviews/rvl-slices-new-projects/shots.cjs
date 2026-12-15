const { chromium } = require('playwright');
(async () => {
  const out = '/home/user/resume/.10x/reviews/rvl-slices-new-projects/shots/';
  const b = await chromium.launch();
  const targets = [
    ['rvl', 'projects/rvl-cdip-classifier.html', ['#at-a-glance', '#how-it-was-tested', '#results', '#on-pages-it-was-not-tuned-on']],
    ['crypto', 'projects/crypto-signal-research.html', ['#at-a-glance', '#results']],
    ['claims', 'projects/claims-desk-mcp.html', ['#at-a-glance', '#results']],
    ['index-quant', 'projects/index.html', ['#quantitative-finance', '#llm-agent-design']],
  ];
  for (const w of [375, 1280]) for (const scheme of ['light', 'dark']) {
    const ctx = await b.newContext({ viewport: { width: w, height: w < 500 ? 812 : 900 }, colorScheme: scheme, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    for (const [name, url, anchors] of targets) {
      await page.goto('http://localhost:8765/' + url, { waitUntil: 'networkidle' });
      for (const a of anchors) {
        const el = await page.$(a);
        if (!el) { console.log('MISSING', url, a); continue; }
        await el.scrollIntoViewIfNeeded();
        await page.evaluate(sel => { const e = document.querySelector(sel); window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 70); }, a);
        await page.waitForTimeout(250);
        await page.screenshot({ path: `${out}${name}-${a.slice(1)}-${w}-${scheme}.png` });
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (overflow > 0) console.log('OVERFLOW', url, w, overflow);
    }
    if (errors.length) console.log('ERRORS', w, scheme, errors);
    await ctx.close();
  }
  await b.close();
})();
