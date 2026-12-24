// Measures the boot hand-off: how long the boot dialog stays open, long tasks and frame gaps over 40 ms
// after it opens. Usage: node handoff.cjs <width> <height> <url of emergence.html>
const { chromium } = require("playwright");
const [,, width, height, base] = process.argv;
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: +width, height: +height }, colorScheme: "dark" });
  await page.addInitScript(() => {
    window.__lt = [];
    new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: "longtask", buffered: true });
    // The boot dialog's own open and close: what is mounted as it goes must not lengthen its time.
    const proto = HTMLDialogElement.prototype, { showModal, close } = proto, boot = window.__boot = {};
    proto.showModal = function() { if (this.matches(".departure")) boot.open = performance.now(); return showModal.call(this); };
    proto.close = function(...value) { if (this.matches(".departure")) boot.closed = performance.now(); return close.apply(this, value); };
    window.__frames = [];
    const raf = window.requestAnimationFrame.bind(window);
    (function loop(t) { window.__frames.push(t); raf(loop); })(0);
  });
  await page.goto(base);
  await page.waitForSelector(".commands button");
  await page.hover(".login"); await page.waitForTimeout(800);
  await page.click(".login");
  await page.waitForSelector(".departure");
  await page.waitForSelector(".departure", { state: "detached" });
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => {
    const { open, closed } = window.__boot;
    const f = window.__frames.filter(t => t > open);
    let gaps = []; for (let i = 1; i < f.length; i++) if (f[i] - f[i-1] > 40) gaps.push([Math.round(f[i-1]-open), Math.round(f[i]-f[i-1])]);
    return { theatre: Math.round(closed - open), longtasks: window.__lt.filter(([s]) => s > open).map(([s,d]) => [s - Math.round(open), d]), gaps };
  });
  console.log(width, JSON.stringify(r));
  await browser.close();
})();
