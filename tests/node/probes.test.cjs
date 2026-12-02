// Run from the repository root: node --test tests/node/probes.test.cjs
// Fixture tests for the discovery probes in scripts/hillclimb/probes.cjs: each probe fires on a constructed defect
// and stays silent on the same markup without it. Uses the Node Playwright Chromium that setup-agent.sh installs.
const assert = require('node:assert/strict');
const { after, before, test } = require('node:test');
const { chromium } = require('playwright');
const { HELPERS, PROBES_TEXT, darkGlare } = require('../../scripts/hillclimb/probes.cjs');

let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser.close(); });

// Monospace text in a box measured in ch wraps the same way on every machine.
const BASE = '<style>body { margin: 0; font: 16px/1.5 monospace; } p, li, h3 { margin: 0 0 12px; }</style>';

async function probe(body, { width = 800, scheme = 'light' } = {}) {
  const page = await browser.newPage({ viewport: { width, height: 600 }, colorScheme: scheme });
  await page.setContent(`<!doctype html><html><head>${BASE}</head><body>${body}</body></html>`);
  await page.evaluate(HELPERS);
  return page;
}

async function text(body) {
  const page = await probe(body);
  try { return await page.evaluate(PROBES_TEXT); } finally { await page.close(); }
}

test('widow fires on a paragraph whose last line is one word', async () => {
  // 20ch holds four 4-letter words a line: nine words end on a line of their own.
  const r = await text('<main><p style="width: 20ch">aaaa bbbb cccc dddd eeee ffff gggg hhhh iiii</p></main>');
  assert.equal(r.widow.length, 1);
  assert.match(r.widow[0], /ends "iiii"/);
});

test('widow is silent on two words, one line, centred text and chip lists', async () => {
  const r = await text(`<main>
    <p style="width: 20ch">aaaa bbbb cccc dddd eeee ffff gggg hhhh iiii jjjj</p>
    <p style="width: 80ch">aaaa bbbb cccc dddd eeee ffff gggg hhhh iiii</p>
    <p style="width: 20ch; text-align: center">aaaa bbbb cccc dddd eeee ffff gggg hhhh iiii</p>
    <p style="width: 20ch"><span style="display: inline-block">aaaa</span> <span style="display: inline-block">bbbb</span>
      <span style="display: inline-block">cccc</span> <span style="display: inline-block">dddd</span>
      <span style="display: inline-block">eeee</span> <span style="display: inline-block">ffff</span></p></main>`);
  assert.deepEqual(r.widow, []);
});

test('widow joins words across inline elements', async () => {
  // "ii<em>ii</em>" is one word, so the last line still holds a single word.
  const r = await text('<main><p style="width: 20ch">aaaa bbbb cccc dddd eeee ffff gggg hhhh ii<em>ii</em></p></main>');
  assert.equal(r.widow.length, 1);
  assert.match(r.widow[0], /ends "iiii"/);
});

test('glue_break fires on punctuation or an icon that starts a line apart from its text', async () => {
  const icon = '<svg class="icon" width="16" height="16"><rect width="16" height="16"/></svg>';
  const r = await text(`<main>
    <p>See <a href="#">arXiv&#x2060;${icon}</a><br>.</p>
    <p>See <a href="#">arXiv&#x2060;<br>${icon}</a>.</p></main>`);
  assert.equal(r.glue_break.length, 2);
  assert.match(r.glue_break[0], /"\." after "svg"/);
  assert.match(r.glue_break[1], / icon after "arXiv"/);
});

test('glue_break is silent when the mark stays on its line, after a real space, or in code', async () => {
  const icon = '<svg class="icon" width="16" height="16"><rect width="16" height="16"/></svg>';
  const r = await text(`<main>
    <p>See <a href="#">arXiv&#x2060;${icon}</a>.</p>
    <p>A list ends here <br>. A new line that starts with a full stop after a space is the author's.</p>
    <p style="width: 20ch">Run (<code>aaaa bbbb cccc dddd eeee</code>) now.</p>
    <pre><code>pip install -e
.</code></pre></main>`);
  assert.deepEqual(r.glue_break, []);
});

test('heading_leading fires on a wrapped heading with body leading', async () => {
  const r = await text('<main><h3 style="width: 12ch; font-size: 20px; line-height: 1.6">Three short words wrap here</h3></main>');
  assert.equal(r.heading_leading.length, 1);
  assert.match(r.heading_leading[0], /20\/32px/);
});

test('heading_leading is silent on tight wrapped headings and loose one-line headings', async () => {
  const r = await text(`<main>
    <h3 style="width: 12ch; font-size: 20px; line-height: 1.2">Three short words wrap here</h3>
    <h3 style="font-size: 20px; line-height: 1.6">One line</h3>
    <p style="width: 12ch; line-height: 1.6">Body text may wrap with loose leading</p></main>`);
  assert.deepEqual(r.heading_leading, []);
});

async function glare(body) {
  const page = await probe(`<style>body { background: #111; color: #eee; }</style><main>${body}</main>`, { scheme: 'dark' });
  try { return await darkGlare(page); } finally { await page.close(); }
}

test('dark_glare fires on a figure that stays bright in the dark theme', async () => {
  const found = await glare('<svg width="300" height="200"><rect width="300" height="200" fill="#fff"/></svg>');
  assert.equal(found.length, 1);
  assert.match(found[0], /300x200 100% bright/);
});

test('dark_glare is silent on dark figures, mostly dark figures and small icons', async () => {
  const found = await glare(`
    <svg width="300" height="200"><rect width="300" height="200" fill="#1b1b1b"/><text x="20" y="40" fill="#fff">label</text></svg>
    <svg width="300" height="200"><rect width="300" height="80" fill="#fff"/><rect y="80" width="300" height="120" fill="#222"/></svg>
    <svg width="100" height="60"><rect width="100" height="60" fill="#fff"/></svg>`);
  assert.deepEqual(found, []);
});
