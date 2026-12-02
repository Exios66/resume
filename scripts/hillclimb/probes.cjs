// Discovery probes: measure weak points the fixed audit does not score, so the loop can find new work.
// node scripts/hillclimb/probes.cjs [--pages a.html,b.html] [--out file.json] [--append autoresearch.probes.jsonl]
//
// Probes are evidence for choosing experiments (scripts/hillclimb/priorities.py), never a keep metric:
// a probe only becomes a scored metric through a new segment (see .10x/metrics.md, "Adaptive priorities").
// Each probe returns a count (lower is better) and up to five examples. Pages are served at /resume/.
//
//   focus_unseen     focusable controls whose keyboard focus changes nothing visible (outline, ring, colour)
//   tap_near_miss    phone (375 px) controls outside running text that pass 24 px but miss the 44 px guideline
//   layout_shift     pages whose cumulative layout shift at 375 px exceeds 0.05 after load and fonts
//   motion_reduced   animations still running under prefers-reduced-motion: reduce
//   centered_prose   centred text blocks of more than three lines (hard to read) at 375 and 1280 px
//   measure          paragraphs in main (over 160 characters) longer than 90 or shorter than 30 characters per line at 1280 px
//   row_misalign     cards in one grid row whose titles share neither a top nor a bottom edge, or whose descriptions start at different heights (1280 px)
//   cover_empty      card cover drawings that fill under 55% of their panel's width (1280 px)
//   svg_contrast     SVG text below 4.5:1 against the colour behind it (light and dark, 1280 px)
//   type_sprawl      distinct font sizes used for visible text, site-wide (a type scale has about eight)
//   colour_sprawl    distinct text colours, site-wide per theme
//   widow            body paragraphs and list items (6+ words, 2+ lines, not centred) whose last line holds a single
//                    word (375 and 1280 px light)
//   glue_break       a link's inline icon (svg.icon) or closing punctuation (. , ; : ! ? ) ] ” ’) written with no space
//                    before it that starts a new line, apart from the text it belongs to (375 and 1280 px light)
//   heading_leading  headings (h1-h4) in main that wrap to two or more lines with a line pitch above 1.4 times their
//                    font size: loose, body-text leading on display type (375 and 1280 px light)
//   dark_glare       figures in main (img, top-level svg, video, canvas; 120 x 80 px or larger) of which more than half
//                    the rendered pixels are bright (relative luminance over 0.5) in the dark theme (1280 px dark)
//
// Each probe's area for the ranking is in priorities.py (AREAS). Fixture tests: node --test tests/node/probes.test.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const http = require('http');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const DOCS = path.join(ROOT, 'docs');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2',
  '.pdf': 'application/pdf', '.mp4': 'video/mp4' };

const opt = {};
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i++) opt[args[i].replace(/^--/, '')] = args[++i];

function pages() {
  if (opt.pages) return opt.pages.split(',');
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

function serve() {
  return http.createServer((req, res) => {
    let url = '';
    try { url = decodeURIComponent(req.url.split('?')[0].split('#')[0]); } catch { /* 404 below */ }
    let file = url.startsWith('/resume/') ? path.join(DOCS, url.slice('/resume/'.length)) : '';
    if (file && file !== DOCS && !file.startsWith(DOCS + path.sep)) file = '';
    if (file && fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!file || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
}

// Runs in the page. Shared helpers for every in-page probe.
const HELPERS = `
  window.__probe = {
    // Lines of text an element shows: distinct tops of its text boxes (images and figures add none).
    // A box starts a new line when its vertical middle is below the bottom of the line so far.
    lines(el) { const boxes = []; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) { if (!w.currentNode.data.trim()) continue; const r = document.createRange(); r.selectNodeContents(w.currentNode);
        for (const b of r.getClientRects()) if (b.width > 1) boxes.push(b); }
      boxes.sort((a, b) => a.top - b.top); let n = 0, bottom = -Infinity;
      for (const b of boxes) { if ((b.top + b.bottom) / 2 > bottom) { n++; bottom = b.bottom; } else bottom = Math.max(bottom, b.bottom); }
      return n; },
    shown(el) { const s = getComputedStyle(el); const r = el.getBoundingClientRect();
      return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 0 && r.height > 0; },
    name(el) { const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.') : '';
      return el.tagName.toLowerCase() + cls + ' "' + (el.textContent || el.getAttribute('aria-label') || '').trim().replace(/\\s+/g, ' ').slice(0, 32) + '"'; },
    rgb(c) { const m = c.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number);
      return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; },
    lum({ r, g, b }) { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); },
    ratio(a, b) { const x = this.lum(a), y = this.lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); },
    // The opaque colour behind an element: the first ancestor with a non-transparent background.
    behind(el) { for (let p = el; p; p = p.parentElement) {
        const c = this.rgb(getComputedStyle(p).backgroundColor); if (c && c.a > 0.5) return c; }
      return this.rgb(getComputedStyle(document.documentElement).backgroundColor) || { r: 255, g: 255, b: 255, a: 1 }; },
  };`;

const PROBES_WIDE = `(() => {
  const P = window.__probe; const out = {};
  // centered_prose
  out.centered_prose = [...document.querySelectorAll('main p, main li, .hero p, .lead')].filter(el => P.shown(el)
      && getComputedStyle(el).textAlign === 'center').filter(el => {
      return P.lines(el) > 3; })
    .map(el => P.name(el));
  // measure (chars per line) for paragraphs in main
  out.measure = [...document.querySelectorAll('main p')].filter(el => P.shown(el) && el.textContent.trim().length > 160).filter(el => {
      const lines = Math.max(1, P.lines(el));
      const cpl = el.textContent.trim().length / lines; return lines > 1 && (cpl > 90 || cpl < 30); })
    .map(el => P.name(el));
  // row_misalign: card titles in one row of a grid
  const misses = [];
  for (const grid of document.querySelectorAll('.cards, .grid, .explore, .listing, [class*="cards"]')) {
    const cards = [...grid.children].filter(P.shown); const rows = new Map();
    for (const c of cards) { const top = Math.round(c.getBoundingClientRect().top); (rows.get(top) || rows.set(top, []).get(top)).push(c); }
    for (const row of rows.values()) {
      if (row.length < 2) continue;
      const titles = row.map(c => c.querySelector('h2, h3, h4, .card-title')).filter(Boolean);
      // The description is the card's longest paragraph (kickers are short).
      const bodies = row.map(c => [...c.querySelectorAll('p')].filter(P.shown).sort((a, b) => b.textContent.length - a.textContent.length)[0]).filter(Boolean);
      const spread = (arr, edge = 'top') => { const t = arr.map(x => x.getBoundingClientRect()[edge]); return Math.max(...t) - Math.min(...t); };
      // Titles may share a top edge or, where cards line up their kickers, a bottom edge (where title meets kicker).
      if (titles.length === row.length && spread(titles) > 2 && spread(titles, 'bottom') > 2) misses.push('titles ' + titles.map(t => P.name(t)).join(' | '));
      if (bodies.length === row.length && spread(bodies) > 2) misses.push('descriptions ' + bodies.map(t => P.name(t)).join(' | '));
    }
  }
  out.row_misalign = misses;
  // cover_empty: card cover svg drawn content width versus panel width
  out.cover_empty = [...document.querySelectorAll('.card-cover')].filter(P.shown).filter(panel => {
      const svg = panel.querySelector('svg'); if (!svg) return false;
      const a = svg.getBoundingClientRect(); const b = panel.getBoundingClientRect();
      return (a.width * a.height) / (b.width * b.height) < 0.55; }).map(p => P.name(p.closest('.card') || p).replace(/"[^"]*"$/, '"' + ((p.closest('.card') || p).id || '') + '"'));
  // svg_contrast
  out.svg_contrast = [...document.querySelectorAll('svg text')].filter(P.shown).filter(t => {
      const fill = P.rgb(getComputedStyle(t).fill); if (!fill || fill.a < 0.5) return false;
      const op = parseFloat(getComputedStyle(t).opacity || 1) * parseFloat(getComputedStyle(t).fillOpacity || 1);
      const r = t.getBoundingClientRect(); const under = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2)
        .find(e => e !== t && e.closest('svg') === t.closest('svg') && /^(rect|path|circle|polygon|ellipse)$/.test(e.tagName));
      const shape = under && P.rgb(getComputedStyle(under).fill);
      const bg = shape && shape.a > 0.5 && getComputedStyle(under).fillOpacity > 0.5 ? shape : P.behind(t.closest('svg').parentElement); const mix = c => Math.round(c * op);
      const fg = op < 1 ? { r: mix(fill.r) + Math.round(bg.r * (1 - op)), g: mix(fill.g) + Math.round(bg.g * (1 - op)), b: mix(fill.b) + Math.round(bg.b * (1 - op)) } : fill;
      return P.ratio(fg, bg) < 4.5; }).map(t => P.name(t));
  // type and colour sprawl (raw sets; aggregated site-wide by the runner)
  const sizes = new Set(); const colours = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) { const n = walker.currentNode; const el = n.parentElement;
    if (!el || !n.data.trim() || el.closest('svg, script, style, noscript, .visually-hidden, .sr-only') || !P.shown(el)) continue;
    const s = getComputedStyle(el); sizes.add(Math.round(parseFloat(s.fontSize) * 2) / 2); colours.add(s.color); }
  out.__sizes = [...sizes]; out.__colours = [...colours];
  return out;
})()`;

// Line-breaking and leading probes: the same at both themes, so they run in light only (1280 and 375 px).
const PROBES_TEXT = `(() => {
  const P = window.__probe; const out = {};
  const main = document.querySelector('main') || document.body;
  const BREAK = /[\\s\\u200b]/; const TRIM = /[\\s\\u2060\\u200b]/; // a word joiner (U+2060) glues; it is not a space
  const blockOf = n => { let e = n.nodeType === 1 ? n : n.parentElement; while (e && getComputedStyle(e).display.startsWith('inline')) e = e.parentElement; return e; };
  const chip = (n, el) => { for (let e = n.parentElement; e && e !== el; e = e.parentElement) if (/^inline-(block|flex|grid)$/.test(getComputedStyle(e).display)) return true; return false; };
  // widow: words are runs of text between spaces, joined across inline elements ("arXiv" + icon + "." is one word).
  // A word inside an inline-block (a chip or tag) is skipped: chips wrap whole, by design.
  const words = el => { const res = []; let open = false; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { const n = w.currentNode;
      if (n.parentElement.closest('.sr-only, .visually-hidden') || chip(n, el)) { open = false; continue; }
      if (BREAK.test(n.data[0] || ' ')) open = false;
      const re = /[^\\s\\u200b]+/g; let m;
      while ((m = re.exec(n.data))) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
        const rects = [...r.getClientRects()].filter(b => b.width > 0);
        if (open && m.index === 0 && res.length) { res[res.length - 1].text += m[0]; res[res.length - 1].rects.push(...rects); }
        else res.push({ text: m[0], rects }); open = true; }
      if (n.data && BREAK.test(n.data[n.data.length - 1])) open = false; }
    return res.filter(x => x.rects.length); };
  out.widow = [...main.querySelectorAll('p, li')].filter(el => P.shown(el) && getComputedStyle(el).textAlign !== 'center'
      && !el.closest('pre, table, svg, nav, .sr-only, .visually-hidden') && !(el.matches('li') && el.querySelector('p, ul, ol, div')))
    .map(el => { const ws = words(el); if (ws.length < 6) return null;
      const lastBox = ws[ws.length - 1].rects[ws[ws.length - 1].rects.length - 1]; const mid = (lastBox.top + lastBox.bottom) / 2;
      if (mid < ws[0].rects[0].bottom) return null; // one line
      // The lone word must start on the last line: a word split by a glue break is glue_break's finding, not a widow.
      const onLast = ws.filter(x => x.rects.some(b => b.top <= mid && b.bottom >= mid));
      if (onLast.length === 1 && onLast[0].rects[0].bottom < mid) return null;
      return onLast.length === 1 ? P.name(el) + ' ends "' + onLast[0].text.replace(/\u2060/g, '').slice(-24) + '"' : null; })
    .filter(Boolean);
  // glue_break: leaves in reading order are non-blank text nodes and inline svg/img; a closing mark or icon that follows
  // a leaf with no space between them must stay on that leaf's line.
  const leaves = []; const tw = document.createTreeWalker(main, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: n => {
    if (n.nodeType === 1) { if (n.matches('pre, script, style, .sr-only, .visually-hidden, svg:not(.icon) *')) return NodeFilter.FILTER_REJECT;
      return n.matches('svg, img') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP; }
    return n.data.replace(/[\\s\\u2060\\u200b]/g, '') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP; } });
  while (tw.nextNode()) leaves.push(tw.currentNode);
  const edge = (n, end) => { if (n.nodeType === 1) { const r = n.getBoundingClientRect(); return r.width ? r : null; }
    const d = n.data; let i = end ? d.length : 0;
    if (end) while (i > 0 && TRIM.test(d[i - 1])) i--; else while (i < d.length && TRIM.test(d[i])) i++;
    const r = document.createRange(); r.setStart(n, end ? Math.max(0, i - 1) : i); r.setEnd(n, end ? i : Math.min(d.length, i + 1));
    const rs = [...r.getClientRects()].filter(b => b.width > 0); return rs.length ? rs[end ? rs.length - 1 : 0] : null; };
  out.glue_break = [];
  for (let i = 1; i < leaves.length; i++) { const cur = leaves[i], prev = leaves[i - 1];
    const icon = cur.nodeType === 1 && cur.matches('svg.icon'); const mark = cur.nodeType === 3 && !cur.parentElement.closest('code, kbd, samp') && /^[.,;:!?)\\]\\u201d\\u2019]/.test(cur.data);
    if (!icon && !mark) continue;
    if (prev.nodeType === 3 && BREAK.test(prev.data[prev.data.length - 1])) continue; // a real space: the break is the author's
    if (blockOf(cur) !== blockOf(prev) || !P.shown(blockOf(cur))) continue;
    const a = edge(prev, true), b = edge(cur, false); if (!a || !b) continue;
    if (b.top >= a.bottom - 2) out.glue_break.push(P.name(blockOf(cur)) + (icon ? ' icon' : ' "' + cur.data[0] + '"') + ' after "'
      + (prev.nodeType === 3 ? prev.data.replace(/[\\s\\u2060]+$/, '').slice(-16) : prev.tagName.toLowerCase()) + '"'); }
  // heading_leading: line pitch from the computed line-height ("normal" is about 1.2 and never loose).
  out.heading_leading = [...main.querySelectorAll('h1, h2, h3, h4')].filter(h => P.shown(h)).filter(h => {
      const s = getComputedStyle(h); const lh = parseFloat(s.lineHeight); return lh && lh / parseFloat(s.fontSize) > 1.4 && P.lines(h) >= 2; })
    .map(h => { const s = getComputedStyle(h); return P.name(h) + ' ' + parseFloat(s.fontSize) + '/' + parseFloat(s.lineHeight) + 'px'; });
  return out;
})()`;

// dark_glare: screenshot each figure as drawn (plates, padding and all) and count bright pixels in the page.
async function darkGlare(page) {
  const handles = await page.$$('main img, main svg, main video, main canvas');
  const out = [];
  for (const h of handles) {
    const info = await h.evaluate(el => { if (el.parentElement && el.parentElement.closest('svg')) return null;
      const r = el.getBoundingClientRect(); if (!window.__probe.shown(el) || r.width < 120 || r.height < 80) return null;
      return window.__probe.name(el).replace(/ "[^"]*"$/, '') + ' ' + ((el.currentSrc || el.getAttribute('src') || '').split('/').pop() || '') + ' '
        + Math.round(r.width) + 'x' + Math.round(r.height); });
    if (!info) continue;
    await h.evaluate(async el => { el.scrollIntoView({ block: 'center' }); if (el.decode) await el.decode().catch(() => {}); });
    let png; try { png = await h.screenshot({ animations: 'disabled', timeout: 5000 }); } catch { continue; }
    const share = await page.evaluate(async b64 => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data; let bright = 0;
      for (let i = 0; i < d.length; i += 4) if (window.__probe.lum({ r: d[i], g: d[i + 1], b: d[i + 2] }) > 0.5) bright++;
      return bright / (d.length / 4); }, png.toString('base64'));
    if (share > 0.5) out.push(`${info} ${Math.round(share * 100)}% bright`);
  }
  return out;
}

const PROBES_PHONE = `(() => {
  const P = window.__probe; const out = {};
  out.centered_prose = [...document.querySelectorAll('main p, main li, .hero p, .lead')].filter(el => P.shown(el)
      && getComputedStyle(el).textAlign === 'center').filter(el => {
      return P.lines(el) > 3; })
    .map(el => P.name(el));
  // tap_near_miss: controls outside running text between 24 and 44 px on the short side
  // A link inside running text (its block holds other words) is exempt, as in WCAG 2.5.8.
  const inText = el => { if (el.tagName !== 'A' || getComputedStyle(el).display !== 'inline') return false;
    let b = el.parentElement; while (b && getComputedStyle(b).display.startsWith('inline')) b = b.parentElement;
    return !!b && b.textContent.trim().length > el.textContent.trim().length + 2; };
  // A card title link whose ::after covers the card: the card is the target.
  const stretched = el => { const a = getComputedStyle(el, '::after');
    if (a.position !== 'absolute' || a.content === 'none') return false;
    const host = el.closest('.card, li, section'); const r = host && host.getBoundingClientRect();
    return !!r && Math.min(r.width, r.height) >= 44; };
  out.tap_near_miss = [...document.querySelectorAll('a[href], button, select, input:not([type=hidden]), summary, [role=button], [tabindex="0"]')]
    .filter(el => P.shown(el) && !el.closest('.skip-link') && el.getBoundingClientRect().bottom > 0 && el.getBoundingClientRect().right > 0 && !el.closest('td, .footnote, .footnotes, figcaption, .caption, svg, .sr-only, .visually-hidden')
      && !inText(el) && !stretched(el))
    .filter(el => { const r = el.getBoundingClientRect(); const s = Math.min(r.width, r.height); return s >= 24 && s < 44; })
    .map(el => { const r = el.getBoundingClientRect(); return P.name(el) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); });
  return out;
})()`;

async function focusUnseen(p) {
  return p.evaluate(() => {
    const P = window.__probe;
    // Focus can show on the control, its ::before/::after, a child shape (chart marks) or an ancestor (cards).
    const one = (el, pseudo) => { const s = getComputedStyle(el, pseudo || null);
      return [s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow, s.backgroundColor, s.borderColor, s.color,
        s.textDecorationLine, s.stroke, s.strokeWidth, s.fill, s.transform, s.opacity].join('|'); };
    const look = el => { const parts = [one(el), one(el, '::before'), one(el, '::after')];
      [...el.querySelectorAll('*')].slice(0, 30).forEach(d => parts.push(one(d)));
      for (let a = el.parentElement, i = 0; a && i < 3; a = a.parentElement, i++) parts.push(one(a));
      return parts.join('#'); };
    const els = [...document.querySelectorAll('a[href], button, select, input:not([type=hidden]), summary, [tabindex="0"]')].filter(P.shown).slice(0, 400);
    const miss = [];
    // Transitions would report the unfocused value; measure the end state.
    const still = document.head.appendChild(document.createElement('style'));
    still.textContent = '*, *::before, *::after { transition: none !important; animation: none !important; }';
    for (const el of els) {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      const before = look(el);
      try { el.focus({ focusVisible: true, preventScroll: true }); } catch { el.focus(); }
      if (document.activeElement !== el) continue;
      if (look(el) === before) miss.push(P.name(el));
    }
    still.remove();
    return miss;
  });
}

async function main() {
  const server = serve();
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/resume/`;
  const browser = await chromium.launch();
  const list = pages();
  const found = {}; const add = (k, page, items) => { (found[k] ||= []).push(...items.map(i => page + ': ' + i)); };
  const sizes = new Set(); const colours = { light: new Set(), dark: new Set() };
  const shifts = []; const errors = [];
  try {
    // Reduced motion everywhere: measure the final drawn state, not a chart part-way through its draw-in.
    for (const [width, scheme, motion] of [[1280, 'light', 'reduce'], [1280, 'dark', 'reduce'], [375, 'light', 'reduce']]) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: scheme, reducedMotion: motion });
      await ctx.addInitScript(HELPERS);
      await ctx.addInitScript(() => {
        window.__cls = 0;
        try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; })
          .observe({ type: 'layout-shift', buffered: true }); } catch { /* not supported */ }
      });
      const page = await ctx.newPage();
      for (const rel of list) {
        try {
          const resp = await page.goto(base + rel, { waitUntil: 'networkidle' });
          if (!resp || !resp.ok()) { errors.push(`${rel} HTTP ${resp ? resp.status() : 'none'}`); continue; }
          await page.evaluate(() => document.fonts.ready);
          await page.waitForTimeout(150);
          if (scheme === 'light') {
            const t = await page.evaluate(PROBES_TEXT);
            for (const k of ['widow', 'glue_break', 'heading_leading']) add(k, `${rel} ${width}`, t[k]);
          }
          if (width === 1280) {
            const r = await page.evaluate(PROBES_WIDE);
            for (const k of ['centered_prose', 'measure', 'row_misalign', 'cover_empty', 'svg_contrast']) add(k, `${rel} ${width} ${scheme}`, r[k]);
            r.__colours.forEach(c => colours[scheme].add(c));
            if (scheme === 'light') { r.__sizes.forEach(s => sizes.add(s)); add('focus_unseen', rel, await focusUnseen(page)); }
            else add('dark_glare', `${rel} ${width}`, await darkGlare(page));
          } else {
            const r = await page.evaluate(PROBES_PHONE);
            add('centered_prose', `${rel} 375`, r.centered_prose); add('tap_near_miss', rel, r.tap_near_miss);
            const cls = await page.evaluate(() => window.__cls);
            if (cls > 0.05) shifts.push(`${rel}: CLS ${cls.toFixed(3)}`);
            await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
            await page.waitForTimeout(100);
            const running = await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running'
              && (a.effect && a.effect.getTiming().duration > 10)).map(a => (a.animationName || a.transitionProperty || 'animation')
              + ' on ' + window.__probe.name(a.effect.target || document.body)));
            add('motion_reduced', rel, running);
          }
        } catch (e) { errors.push(`${rel} ${width} ${scheme}: ${e.message.split('\n')[0]}`); }
      }
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  found.layout_shift = shifts;
  // Distinct values above a typical scale count as sprawl: about eight sizes and ten text colours.
  found.type_sprawl = [...sizes].sort((a, b) => a - b).slice(8).map(s => `${s}px`);
  found.colour_sprawl = [...colours.light].slice(10).map(c => 'light ' + c).concat([...colours.dark].slice(10).map(c => 'dark ' + c));
  const probes = {};
  for (const k of ['focus_unseen', 'tap_near_miss', 'layout_shift', 'motion_reduced', 'centered_prose', 'measure',
    'row_misalign', 'cover_empty', 'svg_contrast', 'type_sprawl', 'colour_sprawl', 'widow', 'glue_break', 'heading_leading',
    'dark_glare']) {
    // Count every occurrence: two identical Copy buttons on one page are two controls to fix.
    const items = found[k] || [];
    probes[k] = { count: items.length, examples: [...new Set(items)].slice(0, 5) };
  }
  let commit = ''; try { commit = require('child_process').execSync('git rev-parse --short=7 HEAD', { cwd: ROOT }).toString().trim(); } catch { /* not a repo */ }
  // version 2: occurrences, not distinct descriptions, are counted; controls inside paragraphs are no longer skipped.
  // version 3: adds widow, glue_break, heading_leading and dark_glare (earlier probes unchanged).
  // full and inventory let the ranker compare only whole-site runs over the same pages.
  const inventory = require('crypto').createHash('sha1').update([...list].sort().join('\n')).digest('hex').slice(0, 12);
  const record = { type: 'probe', version: 3, commit, timestamp: Math.floor(Date.now() / 1000), pages: list.length,
    full: !opt.pages, inventory, probes, errors };
  for (const [k, v] of Object.entries(probes)) console.log(`PROBE ${k}=${v.count}${v.examples.length ? '  e.g. ' + v.examples[0] : ''}`);
  if (errors.length) console.log('ERRORS', errors.length, errors.slice(0, 3).join('; '));
  if (opt.out) fs.writeFileSync(opt.out, JSON.stringify(record, null, 2));
  if (opt.append) fs.appendFileSync(opt.append, JSON.stringify(record) + '\n');
  process.exitCode = errors.length ? 1 : 0;
}

// Required by the fixture tests (tests/node/probes.test.cjs) for the in-page probe code; run directly, it probes docs/.
module.exports = { HELPERS, PROBES_TEXT, darkGlare };
if (require.main === module) main();
