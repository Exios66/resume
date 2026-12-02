// Polish audit for the rendered site in docs/. Prints METRIC lines; lower polish_defects is better.
// Usage: node autoresearch.audit.cjs   (AXE_PATH, SHOT_DIR, AUDIT_LIST, AUDIT_WORKERS and AUDIT_DOCS are optional env vars)
// AUDIT_LIST=<file> writes one line per scored finding (width, theme, page, kind, where); scores are unchanged.
// AUDIT_WORKERS=<n> sets how many pages are audited at once (default 9); AUDIT_DOCS=<dir> audits another
// built site instead of docs/ (for example a copy with injected defects). Neither changes what is scored.
// Every check measures something a visitor sees or a keyboard or screen-reader user meets.
// Weights favour defects that block reading or access over cosmetic ones.
const { chromium } = require('playwright');
const fs = require('fs');
const http = require('http');
const path = require('path');

const ROOT = __dirname;
const DOCS = path.resolve(process.env.AUDIT_DOCS || path.join(ROOT, 'docs'));
const AXE = fs.readFileSync(process.env.AXE_PATH || require.resolve('axe-core/axe.min.js'), 'utf8');
// axe-core is served beside the site (outside /resume/) so each browser context caches it and its
// compiled code once, instead of every page receiving and compiling half a megabyte of inline script.
const AXE_URL_PATH = '/__audit__/axe.min.js';
const WORKERS = Math.max(1, parseInt(process.env.AUDIT_WORKERS, 10) || 9);
const SHOT_DIR = process.env.SHOT_DIR || '';
const LIST = process.env.AUDIT_LIST || '';
const listed = [];
const IMPACT = { critical: 10, serious: 5, moderate: 2, minor: 1 };

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === 'site_libs' ? [] : walk(p);
    return e.name.endsWith('.html') ? [path.relative(DOCS, p).split(path.sep).join('/')] : [];
  });
}
const PAGES = walk(DOCS).sort();

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2',
  '.pdf': 'application/pdf', '.txt': 'text/plain', '.xml': 'application/xml' };
function serve() {
  const server = http.createServer((req, res) => {
    // Serve docs/ at /resume/, the path GitHub Pages publishes it under, so pages that
    // link absolutely to the site path (404.html must) load as they do in production.
    let url;
    try { url = decodeURIComponent(req.url.split('?')[0].split('#')[0]); } catch { res.writeHead(400); return res.end(); }
    if (url === AXE_URL_PATH) {
      res.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'max-age=86400' });
      return res.end(AXE);
    }
    let file = url.startsWith('/resume/') ? path.join(DOCS, url.slice('/resume/'.length)) : '';
    if (!file || (file !== DOCS && !file.startsWith(DOCS + path.sep))) { res.writeHead(404); return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) { res.writeHead(404); return res.end('not found'); }
    // docs/ does not change during an audit, so let each context's HTTP cache keep the shared
    // stylesheets, scripts, fonts and images. Pages themselves and error responses stay uncached.
    const headers = { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' };
    if (path.extname(file) !== '.html') headers['Cache-Control'] = 'max-age=86400';
    res.writeHead(200, headers);
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r(server)));
}

/**
 * Inspect the current page in the browser and return layout, typography, image,
 * heading and focus findings for its viewport. `smallSvg` contains one entry per
 * chart or diagram with visible SVG text below 11.95 rendered pixels.
 * @param {boolean} mobile Include tap-target, small-text and table checks.
 * @returns {object} Counts and finding details used by the audit scorer.
 */
function inspect(mobile) {
  const vw = document.documentElement.clientWidth;
  const out = { pageOverflow: document.documentElement.scrollWidth > vw + 1, tap: [], tiny: [], crushed: 0,
    tableOverflow: 0, narrowCaptions: [], citations: [], tocAlignment: [], tocTargets: [], smallSvg: [], invisibleFocusable: [], headingSkips: 0, h1: 0, brokenImages: 0,
    sepStart: 0, sepEnd: 0, headingWidows: 0, where: { crushed: [], tables: [], sepStart: [], sepEnd: [], widows: [] } };
  const visible = el => { const s = getComputedStyle(el); const r = el.getBoundingClientRect();
    return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 0 && r.height > 0; };
  const sig = el => { const parts = []; while (el && el.nodeType === 1 && parts.length < 3) {
    parts.unshift(el.tagName.toLowerCase() + (el.classList.length ? '.' + [...el.classList].slice(0, 2).join('.') : ''));
    el = el.parentElement; } return parts.join('>'); };
  // Line boxes of an element's own text: element boxes (padded inline code, icons) are ignored, and
  // fragments whose vertical centres are within 6px share a line even when their fonts differ.
  const lineCount = el => {
    const mids = []; const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      if (!n.textContent.trim()) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      for (const q of rg.getClientRects()) if (q.width > 0) mids.push(q.top + q.height / 2);
    }
    mids.sort((a, b) => a - b); let lines = 0, last = -1e9;
    for (const m of mids) { if (m - last > 6) lines++; last = m; }
    return lines;
  };
  const focusables = 'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])';
  for (const el of document.querySelectorAll(focusables)) {
    const s = getComputedStyle(el); const r = el.getBoundingClientRect();
    if (s.display === 'none' || s.visibility === 'hidden' || el.closest('[hidden], [aria-hidden="true"]')) continue;
    if (el.matches('.skip-link, .visually-hidden, .sr-only, a[href="#main"]')) continue;
    if (r.width > 0 && r.height > 0 && (r.width < 8 || r.height < 8)) out.invisibleFocusable.push(sig(el));
    if (!mobile || r.width === 0) continue;
    const inline = el.tagName === 'A' && s.display === 'inline' && el.closest('p, li, td, th, figcaption, dd, dt, blockquote');
    // A link whose ::after is an absolute overlay (a stretched card link) is as big as the box it covers.
    const after = getComputedStyle(el, '::after');
    const hit = after.content !== 'none' && after.position === 'absolute' && el.offsetParent
      ? el.offsetParent.getBoundingClientRect() : r;
    if (!inline && (hit.width < 24 || hit.height < 24) && el.closest('svg') === null) out.tap.push(sig(el));
  }
  if (mobile) {
    const seen = new Set();
    for (const el of document.querySelectorAll('body *')) {
      if (el.closest('svg, .visually-hidden, .sr-only')) continue;
      const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1);
      if (!own || !visible(el)) continue;
      const fs_ = parseFloat(getComputedStyle(el).fontSize);
      const key = sig(el) + '@' + fs_;
      if (fs_ < 12 && !seen.has(key)) { seen.add(key); out.tiny.push(key); }
    }
    for (const t of document.querySelectorAll('main table')) {
      if (!visible(t)) continue;
      if (t.scrollWidth > t.clientWidth + 1 || t.getBoundingClientRect().right > vw + 1) { out.tableOverflow++; out.where.tables.push(sig(t) + ' | ' + [...(t.rows[0] || { cells: [] }).cells].map(c => c.textContent.trim()).join(' | ').slice(0, 100)); }
      for (const cell of t.querySelectorAll('td, th')) {
        const text = cell.textContent.trim(); if (!text) continue;
        // Count the text's own line boxes, not the row height that a taller neighbour sets.
        const lines = lineCount(cell);
        const words = text.split(/\s+/).length;
        const clipped = [...cell.querySelectorAll('code')].some(c => c.getBoundingClientRect().right > cell.getBoundingClientRect().right + 1);
        if (lines > words + 1 || clipped) { out.crushed++; out.where.crushed.push((clipped ? 'clipped ' : '') + lines + ' lines | ' + text.slice(0, 80)); }
      }
    }
  }
  // Standalone report contents are navigation, rather than inline prose. Measure
  // first-row alignment across columns and 44px touch areas on phone/tablet.
  for (const nav of document.querySelectorAll('nav.page-toc')) {
    if (!visible(nav)) continue;
    const columns = [];
    for (const item of nav.querySelectorAll('li')) {
      const box = item.getClientRects()[0];
      if (!box || !box.width) continue;
      let column = columns.find(c => Math.abs(c.x - box.left) < 2);
      if (!column) columns.push({ x: box.left, top: box.top });
      else column.top = Math.min(column.top, box.top);
    }
    const offset = columns.length > 1 ? Math.max(...columns.map(c => c.top)) - Math.min(...columns.map(c => c.top)) : 0;
    if (offset > 2) out.tocAlignment.push(sig(nav) + ' | column start offset ' + offset.toFixed(2) + 'px');
    if (vw <= 768) {
      const small = [...nav.querySelectorAll('a[href]')].filter(a => {
        const r = a.getBoundingClientRect();
        return visible(a) && (r.height < 43.95 || r.width < 43.95);
      });
      if (small.length) out.tocTargets.push(sig(nav) + ' | ' + small.length + ' links below 44px');
    }
  }
  // SVG text scales with the viewBox: a CSS 12px tick can be only 9.75px on a phone.
  // Score once per figure, reporting its smallest rendered label. Offscreen portions
  // of a scrollable figure still need legible text when the reader scrolls to them.
  for (const figure of document.querySelectorAll('figure.chart, figure.diagram')) {
    let smallest = null;
    for (const text of figure.querySelectorAll('svg text, svg tspan')) {
      if (!text.textContent.trim() || !visible(text)) continue;
      const matrix = text.getScreenCTM();
      if (!matrix) continue;
      const px = parseFloat(getComputedStyle(text).fontSize) * Math.hypot(matrix.c, matrix.d);
      if (px < 11.95 && (!smallest || px < smallest.px)) smallest = { px, text: text.textContent.trim() };
    }
    if (smallest) out.smallSvg.push(sig(figure) + ' | ' + smallest.px.toFixed(2) + 'px | ' + smallest.text.slice(0, 80));
  }
  // Stacked tables use block layout; their captions must keep the reading width.
  // Native table captions at desktop widths are intentionally outside this check.
  for (const table of document.querySelectorAll('main table.stack')) {
    const caption = table.querySelector('caption');
    if (!caption || !visible(caption) || getComputedStyle(table).display !== 'block') continue;
    const width = table.getBoundingClientRect().width;
    const captionWidth = caption.getBoundingClientRect().width;
    if (captionWidth < width * 0.9) out.narrowCaptions.push(sig(table) + ' | caption ' + captionWidth.toFixed(1) + 'px / table ' + width.toFixed(1) + 'px');
  }
  // Typography. Separators (• ·) that start or end a wrapped line, and headings whose last line is one word.
  const charRect = (node, i) => { const rg = document.createRange(); rg.setStart(node, i); rg.setEnd(node, i + 1);
    return rg.getClientRects()[0]; };
  // A character outside the box of an ancestor that clips its overflow is not seen.
  const clipped = (el, q) => { for (let a = el; a && a !== document.body; a = a.parentElement) {
    if (getComputedStyle(a).overflowX === 'visible') continue; const b = a.getBoundingClientRect();
    if (q.right <= b.left + 0.5 || q.left >= b.right - 0.5) return true; } return false; };
  const sameLine = (a, b) => a && b && Math.abs((a.top + a.height / 2) - (b.top + b.height / 2)) <= 6;
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const chars = [];
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    const el = n.parentElement; if (!el || el.closest('svg, script, style, pre, .visually-hidden, .sr-only') || !visible(el)) continue;
    if (/[•·]/.test(n.textContent)) chars.push(n);
  }
  for (const n of chars) {
    const block = n.parentElement.closest('p, li, h1, h2, h3, h4, dd, dt, figcaption, td, th, div, span.role, nav') || n.parentElement;
    // Every visible character of the block in order, so neighbours across inline elements are found.
    const seq = []; const bw = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    for (let m = bw.nextNode(); m; m = bw.nextNode()) for (let i = 0; i < m.textContent.length; i++)
      if (m.textContent[i].trim()) seq.push([m, i]);
    seq.forEach(([m, i], k) => {
      if (m !== n || !/[•·]/.test(m.textContent[i])) return;
      const here = charRect(m, i); if (!here || !here.width || clipped(m.parentElement, here)) return;
      const before = k > 0 ? charRect(...seq[k - 1]) : null;
      const after = k < seq.length - 1 ? charRect(...seq[k + 1]) : null;
      if (before && !sameLine(before, here)) { out.sepStart++; out.where.sepStart.push(sig(block) + ' | ' + block.textContent.trim().slice(0, 80)); }
      else if (after && !sameLine(after, here)) { out.sepEnd++; out.where.sepEnd.push(sig(block) + ' | ' + block.textContent.trim().slice(0, 80)); }
    });
  }
  for (const h of document.querySelectorAll('h1, h2, h3')) {
    if (!visible(h)) continue;
    const words = []; const hw = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    for (let m = hw.nextNode(); m; m = hw.nextNode()) {
      if (m.parentElement.closest('svg, .visually-hidden')) continue;
      const re = /\S+/g; let w; while ((w = re.exec(m.textContent))) {
        const rg = document.createRange(); rg.setStart(m, w.index); rg.setEnd(m, w.index + w[0].length);
        const q = [...rg.getClientRects()].pop(); if (q && q.width) words.push(q);
      }
    }
    if (words.length >= 3 && !sameLine(words[words.length - 1], words[words.length - 2])) { out.headingWidows++; out.where.widows.push(h.tagName.toLowerCase() + ' | ' + h.textContent.trim().slice(0, 80)); }
  }
  // NATD's 17 existing scholarly citations need numbered, navigable source notes.
  if (location.pathname.endsWith('/projects/natd/report.html')) {
    const refs = [...document.querySelectorAll('.page a[role="doc-noteref"]')];
    for (let i = refs.length; i < 17; i++) out.citations.push('Missing numbered research citation ' + (i + 1));
    for (const ref of refs) {
      const target = document.getElementById(ref.hash.slice(1));
      const back = target && [...target.querySelectorAll('a[href]')].some(a => a.hash === '#' + ref.id);
      if (!/^\d+$/.test(ref.textContent.trim()) || !target || !target.querySelector('a[href^="https://"]') || !back)
        out.citations.push('Incomplete numbered citation/source/return path: ' + ref.id);
    }
  }
  let prev = 0;
  for (const h of document.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
    const l = +h.tagName[1]; if (prev && l > prev + 1) out.headingSkips++; prev = l; }
  out.h1 = document.querySelectorAll('h1, [role="heading"][aria-level="1"]').length;
  for (const img of document.images) if (img.complete && img.naturalWidth === 0) out.brokenImages++;
  return out;
}

// Chart evidence: keep the visual and its authored source table connected.
// Run after ordinary layout inspection so focus cannot change that sample.
function inspectChartEvidence() {
  const navigation = [], linking = [];
  const visible = el => !!el && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0
    && getComputedStyle(el).visibility !== 'hidden';
  const normalized = text => text.replace(/\s+/g, ' ').trim();
  for (const figure of document.querySelectorAll('figure.chart')) {
    const caption = figure.querySelector('figcaption');
    const title = normalized(caption.textContent);
    const table = figure.nextElementSibling;
    const link = [...figure.querySelectorAll('a[href]')].find(a => table && table.id && a.hash === '#' + table.id);
    const back = table && table.nextElementSibling && [...table.nextElementSibling.querySelectorAll('a[href]')]
      .find(a => caption.id && a.hash === '#' + caption.id);
    if (!table || table.tagName !== 'TABLE' || !visible(link) || !visible(back)
      || document.querySelectorAll('[id="' + (table && table.id) + '"]').length !== 1
      || !table.hasAttribute('tabindex') || !caption.hasAttribute('tabindex')) navigation.push(title);
    const rows = table && table.tagName === 'TABLE' ? [...table.querySelectorAll('tbody tr')] : [];
    const marks = [...figure.querySelectorAll('.mark')];
    const readout = figure.querySelector('.chart-readout');
    let linked = !!rows.length && !!marks.length && visible(readout);
    for (const mark of [marks[0], marks[marks.length - 1]].filter(Boolean)) {
      mark.focus({preventScroll: true});
      const name = mark.getAttribute('data-tip-label') || '';
      // The mark's own source row (site.js links by this index), which its name must start with.
      // Looking the row up by name alone picks the wrong row when a first cell repeats, as in
      // grouped series bars where each category starts several rows.
      const candidate = rows[Number(mark.getAttribute('data-source-row')) - 1];
      const row = candidate && name.startsWith(normalized(candidate.cells[0].textContent)) ? candidate : null;
      const cells = row ? [...row.cells].map(c => normalized(c.textContent)) : [];
      linked = linked && !!row && getComputedStyle(row).outlineStyle !== 'none'
        && parseFloat(getComputedStyle(row).outlineWidth) >= 2
        && cells.every(cell => normalized(readout.textContent).includes(cell));
      mark.blur();
    }
    if (!linked) linking.push(title);
  }
  return {navigation, linking};
}

// MapReduce's two backup experiments answer different questions. Both plots
// must retain their design limitations and the source-pinned measurements:
// the five-run interleaved rerun at 8f0ddb9 (bench/README.md on main 6d93f33),
// which superseded the three-run, fixed-order results of 11 November.
function inspectMapReduceEvidence() {
  const failures = [];
  const duration = document.getElementById('mr-backup-duration');
  const uncertainty = document.getElementById('mr-backup-uncertainty');
  const text = el => el ? el.textContent.replace(/\s+/g, ' ') : '';
  const number = value => Number((value || '').replace(/−/g, '-').replace(/[^0-9.+-]/g, ''));
  const marks = duration ? [...duration.querySelectorAll('.chart .mark')] : [];
  const durationText = text(duration);
  if (marks.length !== 2 || !marks.some(m => Math.abs(number(m.dataset.tipValue) - 17.90) < 1e-6)
    || !marks.some(m => Math.abs(number(m.dataset.tipValue) - 11.36) < 1e-6)
    || duration.querySelectorAll('.bar').length !== 2
    || !/0\.2\s*CPU/i.test(durationText) || !/five runs/i.test(durationText) || !/took turns/i.test(durationText)
    || !/one shared VM/i.test(durationText)) failures.push('slow-worker duration with experiment limits');
  const range = uncertainty && uncertainty.querySelector('.interval-range');
  const point = uncertainty && uncertainty.querySelector('.mark .dot');
  const zero = uncertainty && uncertainty.querySelector('line.ref');
  let geometry = false;
  if (range && point && zero) {
    const low = +range.getAttribute('x1'), high = +range.getAttribute('x2');
    const mean = +point.getAttribute('cx'), origin = +zero.getAttribute('x1');
    geometry = low < mean && mean < origin && origin < high
      && Math.abs((mean - low) / (high - low) - 0.22 / 0.44) < .02
      && Math.abs((origin - low) / (high - low) - 0.36 / 0.44) < .02;
  }
  const cells = uncertainty ? [...uncertainty.querySelectorAll('table tbody tr:first-child td')].slice(1, 5).map(c => number(c.textContent)) : [];
  const expected = [-.14, -.36, .08, 10];
  const uncertaintyText = text(uncertainty);
  if (!geometry || cells.length !== 4 || cells.some((n, i) => !Number.isFinite(n) || Math.abs(n - expected[i]) > 1e-6)
    || !/95%/.test(uncertaintyText) || !/interleaved/i.test(uncertaintyText)
    || !/does not prove zero cost/i.test(uncertaintyText)) failures.push('paired effect interval across no change, with limits');
  return failures;
}

// Exercise discovery against real indexed results, preserving the unfiltered set.
// Labels must describe the destination; filters must retain every matching route.
async function inspectSearch(page) {
  await page.locator('#site-search-input').fill('calibration');
  await page.waitForFunction(() => /pages? match/.test(document.querySelector('#search-status').textContent));
  const results = await page.evaluate(() => [...document.querySelectorAll('#search-results li')].map(li => {
    const a = li.querySelector('a.result-title');
    const url = new URL(a.href).pathname;
    const type = /\/report\.html$/.test(url) ? 'report' : /\/appendix\.html$/.test(url) ? 'appendix'
      : /\/projects\/(?!index\.html$)[^/]+\.html$/.test(url) ? 'case-study' : 'other';
    const label = li.querySelector('.result-type');
    const expected = {report: 'Technical report', appendix: 'Appendix', 'case-study': 'Case study'}[type];
    return { url, type, labelled: !!label && !!label.getBoundingClientRect().height
      && (expected ? label.textContent.trim() === expected : !!label.textContent.trim()) };
  }));
  const labels = results.filter(r => !r.labelled).map(r => r.url + ' | missing or incorrect destination type');
  const filters = [];
  const control = page.locator('#search-type');
  if (await control.count() !== 1) filters.push('No page-type filter for mixed search results');
  else {
    for (const type of ['report', 'appendix', 'case-study', 'all']) {
      if (!await control.locator('option[value="' + type + '"]').count()) { filters.push('Missing option ' + type); continue; }
      await control.selectOption(type);
      const actual = await page.locator('#search-results a.result-title').evaluateAll(as => as.map(a => new URL(a.href).pathname).sort());
      const expected = results.filter(r => type === 'all' || r.type === type).map(r => r.url).sort();
      if (JSON.stringify(actual) !== JSON.stringify(expected)) filters.push(type + ' loses or includes incorrect routes');
      if (await page.locator('#site-search-input').inputValue() !== 'calibration') filters.push(type + ' loses query');
    }
  }
  return { labels, filters };
}

function lints() {
  const found = [];
  const read = p => fs.existsSync(path.join(DOCS, p)) ? fs.readFileSync(path.join(DOCS, p), 'utf8') : '';
  if (!fs.existsSync(path.join(DOCS, '404.html'))) found.push(['no custom 404 page', 10]);
  const resume = read('resume.html');
  const contact = (resume.match(/<div class="contact"[\s\S]*?<\/div>/) || [''])[0];
  if (/>\s*Portfolio\s*</.test(contact)) found.push(['résumé contact link text hides its URL', 3]);
  if (!/href="https:\/\/github\.com\/Exios66\/?"/.test(contact)) found.push(['résumé contact lacks GitHub profile', 3]);
  if (/>mailroom-ml(\u2060|<)/.test(resume)) found.push(['résumé spells Mailroom-ML in lower case', 1]);
  if (/Open to Relocation/.test(resume)) found.push(['inconsistent "Open to Relocation" capitalisation', 1]);
  const index = read('search-index.json');
  if (/ — Jack J\. Burleson"/.test(index)) found.push(['search results repeat the site name', 3]);
  return found;
}

// One audit tab. Events count only for the visit that is being scored: a request belongs to the
// visit during which it was issued, so a load the previous page left running cannot be blamed on
// the next one. Between visits the tab rests on about:blank with nothing being scored.
async function openTab(ctx) {
  const page = await ctx.newPage();
  const tab = { page, visit: null };
  const owner = new WeakMap();
  const of = r => owner.has(r) ? owner.get(r) : tab.visit;
  page.on('request', r => owner.set(r, tab.visit));
  page.on('pageerror', e => { if (tab.visit) tab.visit.errs.add('pageerror ' + e.message); });
  page.on('console', m => { if (tab.visit && m.type() === 'error') tab.visit.errs.add('console ' + m.text()); });
  page.on('requestfailed', r => { const v = of(r); if (v && v === tab.visit) v.errs.add('failed ' + r.url()); });
  page.on('response', r => { const v = of(r); if (v && v === tab.visit && r.status() >= 400 && !v.p.startsWith('404')) v.errs.add(r.status() + ' ' + r.url()); });
  return tab;
}

// Audit page p for combination c in a tab. Scores and findings are returned as an ordered list of
// operations, which the caller replays in page order so that output never depends on scheduling.
async function auditPage(tab, base, c, p) {
  const ops = [];
  const add = (bucket, key, pts) => ops.push(['add', bucket, key, pts]);
  const note = (c, p, kind, items) => ops.push(['note', c, p, kind, items]);
  const { page } = tab;
  const errs = new Set();
  tab.visit = { p, errs };
  await page.goto(base + p, { waitUntil: 'load' });
  await page.waitForTimeout(150);
  if (p === 'search.html' && !c.layoutOnly) {
    const discovery = await inspectSearch(page);
    add('structure', 'search results missing destination types', discovery.labels.length);
    add('structure', 'search type filtering', discovery.filters.length);
    note(c, p, 'search destination type', discovery.labels);
    note(c, p, 'search type filtering', discovery.filters);
  }
  if (!c.layoutOnly) {
    await page.addScriptTag({ url: new URL(AXE_URL_PATH, base).href });
    const violations = await page.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag',
      values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } })).violations
      .map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length })));
    for (const v of violations) { const pts = v.n * (IMPACT[v.impact] || 1); add('axe', 'axe:' + v.id, pts); note(c, p, 'axe', [v.id + ' x' + v.n]);
      ops.push(['axeId', v.id, v.n]); }
  }
  const r = await page.evaluate(inspect, !!c.mobile);
  if (r.pageOverflow) { add('layout', 'page overflow', 20); note(c, p, 'page overflow', ['']); }
  if (c.mobile) {
    add('layout', 'crushed table cells', 2 * r.crushed);
    add('layout', 'tables wider than screen', r.tableOverflow);
    note(c, p, 'crushed cell', r.where.crushed); note(c, p, 'wide table', r.where.tables);
    if (!c.layoutOnly) { add('layout', 'tap targets < 24px', r.tap.length); add('layout', 'text < 12px', r.tiny.length);
      note(c, p, 'small tap target', r.tap); note(c, p, 'text < 12px', r.tiny); }
  }
  if (!c.layoutOnly) {
    add('layout', 'stacked table caption below reading width', r.narrowCaptions.length);
    note(c, p, 'narrow table caption', r.narrowCaptions);
    add('structure', 'numbered research citation navigation', r.citations.length);
    note(c, p, 'research citation navigation', r.citations);
    add('layout', 'report contents column alignment', r.tocAlignment.length);
    add('layout', 'report contents touch targets < 44px', r.tocTargets.length);
    note(c, p, 'contents column offset', r.tocAlignment);
    note(c, p, 'contents touch targets', r.tocTargets);
  }
  if (!c.layoutOnly) { add('layout', 'SVG figures with text < 12px', r.smallSvg.length);
    note(c, p, 'small SVG text', r.smallSvg);
    add('layout', 'invisible focusable controls', 5 * r.invisibleFocusable.length);
    note(c, p, 'invisible focusable', r.invisibleFocusable); }
  if (c.w === 1280 && c.theme === 'light') {
    add('structure', 'heading level skips', 2 * r.headingSkips);
    if (r.h1 !== 1) { add('structure', 'pages without exactly one h1', 2); note(c, p, 'h1 count', [String(r.h1)]); }
    if (r.headingSkips) note(c, p, 'heading skip', [String(r.headingSkips)]);
  }
  if (c.theme === 'light' && !c.layoutOnly) {
    add('type', 'separator starts a line', 2 * r.sepStart);
    add('type', 'separator ends a line', r.sepEnd);
    add('type', 'heading ends with a one-word line', r.headingWidows);
    note(c, p, 'separator starts line', r.where.sepStart); note(c, p, 'separator ends line', r.where.sepEnd);
    note(c, p, 'heading widow', r.where.widows);
  }
  if (!c.layoutOnly && p === 'projects/mapreduce-reloaded.html') {
    const gaps = await page.evaluate(inspectMapReduceEvidence);
    add('structure', 'MapReduce evidence coverage', gaps.length);
    note(c, p, 'MapReduce evidence coverage', gaps);
  }
  if (!c.layoutOnly) {
    const evidence = await page.evaluate(inspectChartEvidence);
    add('structure', 'chart source and return navigation', evidence.navigation.length);
    add('structure', 'chart focus linked to full source row', evidence.linking.length);
    note(c, p, 'chart evidence navigation', evidence.navigation);
    note(c, p, 'chart linked reading', evidence.linking);
  }
  // Paper has no use for screen navigation. Inspect CSS print media once per
  // built page, while ensuring that its primary reading title survives.
  if (c.w === 1280 && c.theme === 'light') {
    await page.emulateMedia({ media: 'print' });
    const printed = await page.evaluate(() => {
      const visible = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden'; };
      const selectors = ['.site-header', '.site-footer', '.project-nav', '.page-toc',
        '.project-pager', '.site-search', '.search-suggest', '#search-status', '#search-results'];
      return { controls: selectors.flatMap(sel => [...document.querySelectorAll(sel)].filter(visible).map(() => sel)),
        titleHidden: ![...document.querySelectorAll('main h1, main [role="heading"][aria-level="1"]')].some(visible) };
    });
    add('layout', 'screen navigation visible in print', printed.controls.length);
    note(c, p, 'print navigation', printed.controls);
    if (printed.titleHidden) { add('structure', 'primary title hidden in print', 1); note(c, p, 'print title', ['main h1 hidden']); }
    await page.emulateMedia({ media: 'screen' });
  }
  add('errors', 'broken images', 10 * r.brokenImages);
  add('errors', 'console or network errors', 10 * errs.size);
  if (r.brokenImages) note(c, p, 'broken image', [String(r.brokenImages)]); note(c, p, 'error', [...errs]);
  if (SHOT_DIR && !c.layoutOnly && c.theme === 'light') {
    fs.mkdirSync(SHOT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(SHOT_DIR, `${p.replace(/\//g, '__').replace('.html', '')}_${c.w}.png`), fullPage: true });
  }
  // Stop scoring, then return the tab to the state of a new one: no media emulation and no document.
  tab.visit = null;
  if (c.w === 1280 && c.theme === 'light') await page.emulateMedia({ media: null });
  await page.goto('about:blank');
  return ops;
}

(async () => {
  const t0 = Date.now();
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/resume/`;
  const browser = await chromium.launch();
  const combos = [{ w: 375, theme: 'light', mobile: true }, { w: 375, theme: 'dark', mobile: true },
    { w: 414, theme: 'light', mobile: true }, { w: 414, theme: 'dark', mobile: true },
    { w: 768, theme: 'light', mobile: true }, { w: 768, theme: 'dark', mobile: true },
    { w: 1280, theme: 'light' }, { w: 1280, theme: 'dark' }, { w: 320, theme: 'light', mobile: true, layoutOnly: true }];
  const totals = { axe: 0, layout: 0, errors: 0, structure: 0, type: 0, axeIds: {}, details: {} };
  const add = (bucket, key, pts) => { totals[bucket] += pts; totals.details[key] = (totals.details[key] || 0) + pts; };
  const note = (c, p, kind, items) => { if (LIST) for (const i of items) listed.push([c.w, c.theme, p, kind, i].join('\t')); };
  // Each combination keeps its own browser context (viewport, colour scheme, reduced motion), so no
  // theme or viewport state crosses between them. A pool of WORKERS tabs takes (combination, page)
  // jobs in order; a worker reuses its tab while it stays in one context and opens a new tab when
  // it moves to the next.
  const contexts = await Promise.all(combos.map(c =>
    browser.newContext({ viewport: { width: c.w, height: 900 }, colorScheme: c.theme, reducedMotion: 'reduce' })));
  const jobs = combos.flatMap((c, ci) => PAGES.map((p, pi) => ({ ci, pi })));
  const results = combos.map(() => []);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(WORKERS, jobs.length) }, async () => {
    let tab = null, tabContext = -1;
    while (next < jobs.length) {
      const { ci, pi } = jobs[next++];
      if (tabContext !== ci) {
        if (tab) await tab.page.close();
        tab = await openTab(contexts[ci]); tabContext = ci;
      }
      results[ci][pi] = await auditPage(tab, base, combos[ci], PAGES[pi]);
    }
    if (tab) await tab.page.close();
  }));
  await Promise.all(contexts.map(ctx => ctx.close()));
  // Replay in combination and page order: totals, detail keys and the findings list come out the
  // same whatever order the workers finished in.
  for (const pages of results) for (const ops of pages) for (const op of ops) {
    if (op[0] === 'add') add(op[1], op[2], op[3]);
    else if (op[0] === 'note') note(op[1], op[2], op[3], op[4]);
    else totals.axeIds[op[1]] = (totals.axeIds[op[1]] || 0) + op[2];
  }
  await browser.close();
  server.close();
  const lintFound = lints();
  const lintPts = lintFound.reduce((s, [, w]) => s + w, 0);
  for (const [k, w] of lintFound) { totals.details['lint: ' + k] = w; if (LIST) listed.push(['-', '-', '-', 'lint', k].join('\t')); }
  if (LIST) fs.writeFileSync(LIST, listed.sort().join('\n') + (listed.length ? '\n' : ''));
  const total = totals.axe + totals.layout + totals.errors + totals.structure + totals.type + lintPts;
  console.error(JSON.stringify({ details: totals.details, axeIds: totals.axeIds }, null, 1));
  const css = fs.statSync(path.join(DOCS, 'styles.css')).size;
  console.log(`METRIC polish_defects=${total}`);
  console.log(`METRIC axe_points=${totals.axe}`);
  console.log(`METRIC layout_points=${totals.layout}`);
  console.log(`METRIC error_points=${totals.errors}`);
  console.log(`METRIC structure_points=${totals.structure}`);
  console.log(`METRIC lint_points=${lintPts}`);
  console.log(`METRIC type_points=${totals.type}`);
  console.log(`METRIC pages=${PAGES.length}`);
  console.log(`METRIC css_kb=${(css / 1024).toFixed(1)}`);
  console.log(`METRIC audit_s=${((Date.now() - t0) / 1000).toFixed(1)}`);
})().catch(e => { console.error(e); process.exit(1); });
