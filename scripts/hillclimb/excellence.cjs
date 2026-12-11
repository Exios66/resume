// Excellence KPI: how far the built site is from a stricter bar than the polish audit and kpi.py hold it to.
// node scripts/hillclimb/excellence.cjs [--pages a.html,b.html] [--skip speed,engines]
// Prints METRIC lines; the primary metric is excellence_gaps (lower is better, target 0). Targets, baseline and
// the reasons for each bar are in .10x/metrics.md ("Excellence bar"). AUDIT_LIST=<file> appends one line per
// failing page and part (width, theme, page, kind, where), the format autoresearch.audit.cjs writes, so the
// evidence record of an experiment shows exactly which pages it moved.
//
// Each part counts pages that miss one bar, so every part runs from 0 to the number of pages and no single
// part can swamp the others. A *_items METRIC beside each part counts the underlying elements, so progress
// inside a part is visible before a page clears it; the items are reported, not summed.
//
//   contrast_pages   text below WCAG AAA contrast (7:1, or 4.5:1 for large text) in any of 375/1280 x light/dark
//   target_pages     phone (375 px) controls outside running text smaller than 44 x 44 px (WCAG 2.5.5, AAA)
//   small_text_pages phone (375 px) visible HTML text set below 14 px (monospace below 13 px, which reads as large;
//                    superscripts and subscripts are marks, not reading text)
//   measure_pages    desktop (1280 px) prose paragraphs over 160 characters outside 45-80 characters per line
//   sentence_pages   prose sentences longer than 35 words (1280 px, main column, not references or code)
//   heavy_pages      first load over 150 KB transferred on a phone, gzip as GitHub Pages serves it, cold cache
//   slow_pages       largest contentful paint over 2.5 s on a throttled phone (150 ms RTT, 1.6 Mbps, 4x CPU)
//   snippet_pages    a title over 60 characters, or a meta description outside 50-160, so search results cut it
//   engine_pages     axe WCAG A/AA or best-practice violations, or sideways scroll, in Firefox or WebKit at 375 px
const fs = require('fs');
const http = require('http');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '..', '..');
const DOCS = path.join(ROOT, 'docs');
const LIST = process.env.AUDIT_LIST || '';

const BAR = {
  aaa: 7, aaaLarge: 4.5, target: 44, text: 14, monoText: 13, measure: [45, 80], measureMin: 160, sentenceWords: 35,
  firstLoadKB: 150, lcpMs: 2500, title: 60, description: [50, 160],
};
// Slow-4G phone: Lighthouse's mobile network profile with its 4x CPU slowdown.
const PHONE_NET = { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 };
const PARTS = ['contrast_pages', 'target_pages', 'small_text_pages', 'measure_pages', 'sentence_pages',
  'heavy_pages', 'slow_pages', 'snippet_pages', 'engine_pages'];

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2',
  '.pdf': 'application/pdf', '.mp4': 'video/mp4', '.xml': 'application/xml', '.txt': 'text/plain' };
const COMPRESSIBLE = new Set(['.html', '.css', '.js', '.json', '.svg', '.xml', '.txt']);

/** WCAG relative luminance of an sRGB triple (0-255). */
function luminance([r, g, b]) {
  const f = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

/** WCAG contrast ratio of two opaque sRGB triples. */
function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** True when text of this size and weight needs only the large-text ratio. */
function isLarge(px, weight) { return px >= 24 || (weight >= 700 && px >= 18.66); }

/**
 * Rendered lines from the vertical centres of a paragraph's line boxes. Boxes on one line (the text and any
 * padded code chip or superscript) sit within half a line height of each other. Rounding centres into fixed
 * 6 px buckets split such boxes across a bucket edge and counted lines a reader cannot see.
 */
function lineCount(centres, lineHeight) {
  const ys = centres.slice().sort((a, b) => a - b);
  let lines = 0, start = -Infinity;
  for (const y of ys) if (y - start > lineHeight / 2) { lines++; start = y; }
  return lines;
}

/** Characters per line outside the bar; lines counts the paragraph's rendered lines. */
function offMeasure(chars, lines) {
  if (lines < 2 || chars < BAR.measureMin) return false;
  const cpl = chars / lines;
  return cpl < BAR.measure[0] || cpl > BAR.measure[1];
}

/** Sentences of more than BAR.sentenceWords words in a block of prose. */
function longSentences(prose) {
  const text = prose.replace(/\s+/g, ' ').trim();
  if (!text) return [];
  // A sentence ends at . ! or ? followed by a space and a capital, digit or opening quote;
  // abbreviations such as "e.g." and "et al." are not followed by a capital in this site's prose.
  return text.split(/(?<=[.!?])\s+(?=["“(A-Z0-9])/)
    .filter(s => s.split(' ').filter(Boolean).length > BAR.sentenceWords);
}

/** Title and description problems for a page's HTML source. */
function snippetIssues(html) {
  const unescape = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  const title = unescape(((html.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '').trim());
  const description = unescape((html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '');
  const out = [];
  if ([...title].length > BAR.title) out.push(`title ${[...title].length} chars`);
  const d = [...description].length;
  if (d < BAR.description[0] || d > BAR.description[1]) out.push(`description ${d} chars`);
  return out;
}

module.exports = { BAR, PARTS, luminance, contrast, isLarge, lineCount, offMeasure, longSentences, snippetIssues };

function allPages() {
  const out = [];
  (function walk(dir) {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      if (fs.statSync(full).isDirectory()) { if (name !== 'site_libs') walk(full); }
      else if (name.endsWith('.html')) out.push(path.relative(DOCS, full).split(path.sep).join('/'));
    }
  })(DOCS);
  return out.sort();
}

// Serves docs/ at /resume/ like GitHub Pages, gzip included, so transfer sizes match production.
function serve() {
  const server = http.createServer((req, res) => {
    let url = '';
    try { url = decodeURIComponent(req.url.split('?')[0].split('#')[0]); } catch { /* 404 below */ }
    let file = url.startsWith('/resume/') ? path.join(DOCS, url.slice('/resume/'.length)) : '';
    if (file && file !== DOCS && !file.startsWith(DOCS + path.sep)) file = '';
    if (file && fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!file || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    const ext = path.extname(file);
    const body = fs.readFileSync(file);
    const gz = COMPRESSIBLE.has(ext);
    res.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream', ...(gz ? { 'Content-Encoding': 'gzip' } : {}) });
    res.end(gz ? zlib.gzipSync(body, { level: 9 }) : body);
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r(server)));
}

// Runs in the page: contrast, targets, small text, measure and sentence findings for this view.
function inspect({ bar, mobile, desktop }) {
  const parse = c => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null;
    const v = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; };
  const lum = ([r, g, b]) => { const f = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const over = (top, bottom) => { const a = top[3]; return [0, 1, 2].map(i => top[i] * a + bottom[i] * (1 - a)).concat(1); };
  const backdrop = el => {
    const layers = [];
    for (let e = el; e; e = e.parentElement) {
      const c = parse(getComputedStyle(e).backgroundColor);
      if (c && c[3] > 0) { layers.push(c); if (c[3] >= 1) break; }
    }
    let base = [255, 255, 255, 1];
    for (let i = layers.length - 1; i >= 0; i--) base = over(layers[i], base);
    return base;
  };
  const opacity = el => { let o = 1; for (let e = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o; };
  const visible = el => { const s = getComputedStyle(el); const r = el.getBoundingClientRect();
    return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 1 && r.height > 1
      && r.bottom + scrollY > 0 && r.right + scrollX > 0; };
  const sig = el => el.tagName.toLowerCase() + (el.classList.length ? '.' + [...el.classList].slice(0, 2).join('.') : '');
  const hidden = el => el.closest('[aria-hidden="true"], [hidden], .visually-hidden, .sr-only, template');
  const out = { contrast: [], target: [], text: [], measure: [], sentences: [] };

  const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.trim()) continue;
    const el = n.parentElement;
    if (!el || seen.has(el) || el.closest('svg') || hidden(el) || !visible(el)) continue;
    seen.add(el);
    const s = getComputedStyle(el);
    if (el.closest(':disabled')) continue;
    const fg = parse(s.color); if (!fg) continue;
    const bg = backdrop(el);
    const ink = over([fg[0], fg[1], fg[2], fg[3] * opacity(el)], bg);
    const a = lum(ink), b = lum(bg);
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const px = parseFloat(s.fontSize), weight = +s.fontWeight;
    const need = px >= 24 || (weight >= 700 && px >= 18.66) ? bar.aaaLarge : bar.aaa;
    if (ratio < need - 0.005) out.contrast.push(`${sig(el)} ${ratio.toFixed(2)}`);
    const mono = /mono|courier|consolas|menlo/i.test(s.fontFamily);
    if (mobile && !el.closest('sup, sub') && px < (mono ? bar.monoText : bar.text) - 0.05) out.text.push(`${sig(el)} ${px.toFixed(1)}px`);
  }

  if (mobile) {
    const controls = 'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])';
    for (const el of document.querySelectorAll(controls)) {
      if (hidden(el) || !visible(el) || el.closest(':disabled')) continue;
      // WCAG 2.5.5 exempts a link inside a sentence: its size is set by the line of text.
      const inline = getComputedStyle(el).display === 'inline' && el.closest('p, li, td, dd, dt, figcaption, blockquote');
      // A chart mark's equivalent is its source-table row (44 px tall on phones), which 2.5.5 also accepts.
      if (inline || el.closest('svg')) continue;
      // A link whose ::after is an absolute overlay (a stretched card link) is as big as the box it covers.
      const after = getComputedStyle(el, '::after');
      const r = after.content !== 'none' && after.position === 'absolute' && el.offsetParent
        ? el.offsetParent.getBoundingClientRect() : el.getBoundingClientRect();
      if (r.width < bar.target - 0.5 || r.height < bar.target - 0.5) out.target.push(`${sig(el)} ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
  }

  if (desktop) {
    const prose = [...document.querySelectorAll('main p, main li')].filter(el => visible(el) && !hidden(el)
      && !el.closest('table, nav, figure, .card, .stats, .chart, .footnotes, #refs, .references, .csl-bib-body, pre, .project-nav'));
    for (const el of prose) {
      const text = el.textContent.replace(/\s+/g, ' ').trim();
      if (text.length >= bar.measureMin) {
        const range = document.createRange(); range.selectNodeContents(el);
        // Same rule as lineCount() above (this function runs in the page, so it carries its own copy).
        const style = getComputedStyle(el);
        const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.2;
        const ys = [...range.getClientRects()].filter(q => q.width > 1).map(q => q.top + q.height / 2).sort((a, b) => a - b);
        let lines = 0, start = -Infinity;
        for (const y of ys) if (y - start > lineHeight / 2) { lines++; start = y; }
        const cpl = text.length / Math.max(1, lines);
        if (lines > 1 && (cpl < bar.measure[0] || cpl > bar.measure[1])) out.measure.push(`${sig(el)} ${Math.round(cpl)} cpl`);
      }
      if (el.querySelector('p, li')) continue; // a list item's own paragraphs are counted once
      const clone = el.cloneNode(true);
      for (const c of clone.querySelectorAll('code, pre, .katex, sup, .footnote-ref')) c.remove();
      const t = clone.textContent.replace(/\s+/g, ' ').trim();
      for (const s of t.split(/(?<=[.!?])\s+(?=["“(A-Z0-9])/)) {
        const words = s.split(' ').filter(Boolean).length;
        if (words > bar.sentenceWords) out.sentences.push(`${words} words: ${s.slice(0, 60)}`);
      }
    }
  }
  return out;
}

async function main() {
  const { chromium, firefox, webkit } = require('playwright');
  const opt = {};
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) opt[args[i].replace(/^--/, '')] = args[++i];
  const pages = opt.pages ? opt.pages.split(',') : allPages();
  const skip = new Set((opt.skip || '').split(',').filter(Boolean));
  const AXE = fs.readFileSync(process.env.AXE_PATH || path.join(ROOT, '.autoresearch-tools/node_modules/axe-core/axe.min.js'), 'utf8');

  const fail = Object.fromEntries(PARTS.map(p => [p, new Map()]));   // part -> page -> [view, example]
  const items = Object.fromEntries(PARTS.map(p => [p, 0]));
  const note = (part, page, view, list) => {
    if (!list.length) return;
    items[part] += list.length;
    if (!fail[part].has(page)) fail[part].set(page, [view, list[0]]);
  };

  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/resume/`;
  const started = Date.now();
  const browser = await chromium.launch();

  // Views: contrast everywhere; phone targets and text at 375 light; measure and sentences at 1280 light.
  for (const [width, theme] of [[375, 'light'], [375, 'dark'], [1280, 'light'], [1280, 'dark']]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme, reducedMotion: 'reduce' });
    const page = await context.newPage();
    for (const rel of pages) {
      await page.goto(base + rel, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      const r = await page.evaluate(inspect, { bar: BAR, mobile: width === 375 && theme === 'light', desktop: width === 1280 && theme === 'light' });
      const view = `${width}\t${theme}`;
      note('contrast_pages', rel, view, r.contrast);
      note('target_pages', rel, view, r.target);
      note('small_text_pages', rel, view, r.text);
      note('measure_pages', rel, view, r.measure);
      note('sentence_pages', rel, view, r.sentences);
    }
    await context.close();
  }

  // First load on a throttled phone, one page at a time so CPU throttling is not shared.
  const speed = [];
  if (!skip.has('speed')) {
    for (const rel of pages) {
      const context = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
      await cdp.send('Network.emulateNetworkConditions', PHONE_NET);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      let bytes = 0;
      cdp.on('Network.loadingFinished', e => { bytes += e.encodedDataLength; });
      await page.addInitScript(() => { window.__lcp = 0;
        new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lcp = e.startTime; })
          .observe({ type: 'largest-contentful-paint', buffered: true }); });
      await page.goto(base + rel, { waitUntil: 'load' });
      await page.waitForTimeout(800);
      const lcp = Math.round(await page.evaluate(() => window.__lcp));
      const kb = Math.round(bytes / 1024);
      speed.push([rel, kb, lcp]);
      note('heavy_pages', rel, '375\tlight', kb > BAR.firstLoadKB ? [`${kb} KB first load`] : []);
      note('slow_pages', rel, '375\tlight', lcp > BAR.lcpMs ? [`LCP ${lcp} ms`] : []);
      await context.close();
    }
  }
  await browser.close();

  for (const rel of pages) note('snippet_pages', rel, '-\t-', snippetIssues(fs.readFileSync(path.join(DOCS, rel), 'utf8')));

  if (!skip.has('engines')) {
    for (const [name, engine] of [['firefox', firefox], ['webkit', webkit]]) {
      const b = await engine.launch();
      const context = await b.newContext({ viewport: { width: 375, height: 900 }, reducedMotion: 'reduce' });
      const page = await context.newPage();
      for (const rel of pages) {
        await page.goto(base + rel, { waitUntil: 'load' });
        await page.addScriptTag({ content: AXE });
        const found = await page.evaluate(async () => {
          const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }, resultTypes: ['violations'] });
          const list = r.violations.flatMap(v => v.nodes.map(n => `axe ${v.id} ${n.target.join(' ')}`));
          if (document.documentElement.scrollWidth > innerWidth + 1) list.push('sideways scroll');
          return list;
        });
        note('engine_pages', rel, `375\t${name}`, found);
      }
      await b.close();
    }
  }
  server.close();

  const total = PARTS.reduce((sum, p) => sum + fail[p].size, 0);
  console.log(`METRIC excellence_gaps=${total}`);
  for (const p of PARTS) console.log(`METRIC ${p}=${fail[p].size}`);
  for (const p of PARTS) console.log(`METRIC ${p.replace(/_pages$/, '')}_items=${items[p]}`);
  if (speed.length) {
    const kb = speed.map(s => s[1]).sort((a, b) => a - b), lcp = speed.map(s => s[2]).sort((a, b) => a - b);
    const mid = a => a[Math.floor(a.length / 2)];
    console.log(`METRIC first_load_kb_median=${mid(kb)}`);
    console.log(`METRIC first_load_kb_max=${kb[kb.length - 1]}`);
    console.log(`METRIC lcp_ms_median=${mid(lcp)}`);
    console.log(`METRIC lcp_ms_max=${lcp[lcp.length - 1]}`);
  }
  console.log(`METRIC excellence_s=${Math.round((Date.now() - started) / 1000)}`);
  const lines = [];
  for (const p of PARTS) for (const [rel, [view, example]] of fail[p]) {
    lines.push(`${view}\t${rel}\texcellence:${p}\t${String(example).replace(/\s+/g, ' ').slice(0, 120)}`);
    console.error(`INFO ${p} ${rel}: ${example}`);
  }
  if (LIST) fs.appendFileSync(LIST, lines.map(l => l + '\n').join(''));
}

if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
