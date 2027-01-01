// Museum KPI: how far the opened Museum of Emergence is from its bars, space by space.
// node scripts/hillclimb/museum.cjs [--root <checkout>] [--spaces tide,hall] [--json out.json] [--shots folder]
// Prints METRIC lines; the primary metric is museum_gaps (lower is better, target 0). The other scores load
// emergence.html with the museum closed, so none of them sees a room. The reasons for each bar, the baselines and the
// indicators that a person judges are in .10x/metrics.md on the evidence branch ("The museum"). AUDIT_LIST=<file>
// appends one line per failing space and part, as autoresearch.audit.cjs does. --root measures another checkout's
// docs/, for a before and an after with the same bars.
//
// Each part counts spaces that miss one bar, so no part can swamp the others. A *_items METRIC beside each part counts
// what missed it, so progress inside a part shows before a space clears it; items are reported, not summed.
//
//   museum_axe_spaces       axe WCAG A/AA or best-practice violations in the open museum, 375 or 1280 px
//   museum_target_spaces    phone (375 px) controls smaller than 44 x 44 px
//   museum_text_spaces      phone text below 14 px (monospace below 13 px)
//   museum_contrast_spaces  text below AAA contrast against the picture behind it: 95% of the pixels there must pass
//   museum_dark_spaces      more than BAR.dark of a picture is black, with no detail left in it
//   museum_glare_spaces     more than BAR.glare of a picture is burnt out to white
//   museum_heavy_spaces     more than BAR.spaceKB downloaded to enter it, or BAR.openKB from logging in to standing in
//                           the hall. That is 2 and 10 seconds on the phone network excellence.cjs measures with
//   museum_dense_spaces     more than BAR.corners corners or BAR.draws draw calls in one frame
//   museum_slow_spaces      a frame costs more than BAR.frame times a fixed drawing timed beside it
//   museum_error_spaces     an exception, a console or WebGL error, or a failed request
//
// The pictures are taken on arrival and, where the museum offers it, looking up. Clock, chance and motion are held
// still, so one build gives the same counts each time. Only the frame cost is a timing.
const fs = require('fs');
const http = require('http');
const path = require('path');
const zlib = require('zlib');
const { pathToFileURL } = require('url');
const { contrast, isLarge, BAR: SITE } = require('./excellence.cjs');

const BAR = { aaa: SITE.aaa, aaaLarge: SITE.aaaLarge, target: SITE.target, text: SITE.text, monoText: SITE.monoText,
  dark: .05, glare: .01, openKB: 2000, spaceKB: 400, corners: 1e6, draws: 100, frame: 15 };
const PARTS = ['axe', 'target', 'text', 'contrast', 'dark', 'glare', 'heavy', 'dense', 'slow', 'error'];
const VIEWS = { phone: { width: 375, height: 812, dpr: 1, touch: true }, desktop: { width: 1280, height: 800, dpr: 1 } };
const NOW = new Date('2026-12-21T21:00:00Z');

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const PACKED = new Set(['.html', '.css', '.js', '.json', '.svg']);

/** Shares of a picture that are black and burnt out. data is RGBA, as a canvas gives it. */
function exposure(data) {
  let black = 0, white = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (Math.max(data[i], data[i + 1], data[i + 2]) <= 4) black++;
    if (Math.min(data[i], data[i + 1], data[i + 2]) >= 251) white++;
  }
  return { dark: black / (data.length / 4), glare: white / (data.length / 4) };
}

/** The contrast that 95% of the pixels behind some words reach. alpha: how solid their ink is. Words with nothing measured behind them have not passed. */
function behind(ink, pixels, alpha = 1) {
  const ratios = pixels.map(p => contrast(ink.map((c, k) => c * alpha + p[k] * (1 - alpha)), p)).sort((a, b) => a - b);
  return ratios.length ? ratios[Math.floor(ratios.length * .05)] : 0;
}

/** The spaces of a built museum: its rooms in their own order, the hall twice, and the entrance if it has one. */
async function spacesOf(docs) {
  const load = name => import(pathToFileURL(path.join(docs, 'assets', 'emergence', name)).href);
  const { ROOMS } = await load('guestbook-rules.js'), { entrance } = await load('bays.js');
  const rooms = ROOMS.map((name, at) => ({ name, at }));
  return [{ name: 'guided', at: null }, { name: 'hall', at: -1 }, ...rooms, ...(entrance ? [{ name: 'entrance', at: entrance }] : [])];
}

/** What one space's readings miss, by part. */
function misses({ name, phone, desktop, kb, cost, errors }) {
  const views = [['phone', phone], ['desktop', desktop]].filter(([, v]) => v), percent = v => `${(v * 100).toFixed(1)}%`;
  const over = part => views.flatMap(([view, { pictures }]) => Object.entries(pictures)
    .filter(([, p]) => p[part] > BAR[part]).map(([pose, p]) => `${view} ${pose} ${percent(p[part])}`));
  const faint = ({ px, weight, ratio }) => ratio < (isLarge(px, weight) ? BAR.aaaLarge : BAR.aaa) - .005;
  const limit = name === 'hall' ? BAR.openKB : BAR.spaceKB;
  return {
    axe: views.flatMap(([view, v]) => v.axe.map(a => `${view} ${a}`)),
    target: phone ? phone.controls.filter(c => c.w < BAR.target - .5 || c.h < BAR.target - .5).map(c => `${c.sig} ${Math.round(c.w)}x${Math.round(c.h)}`) : [],
    text: phone ? phone.words.filter(t => t.px < (t.mono ? BAR.monoText : BAR.text) - .05).map(t => `${t.sig} ${t.px.toFixed(1)}px`) : [],
    contrast: views.flatMap(([view, v]) => v.words.filter(faint).map(t => `${view} ${t.sig} ${t.ratio.toFixed(2)}`)),
    dark: over('dark'), glare: over('glare'),
    heavy: name !== 'guided' && kb > limit ? [`${kb} KB`] : [],
    dense: cost ? [[cost.corners, BAR.corners, 'corners'], [cost.draws, BAR.draws, 'draw calls']].filter(([n, most]) => n > most).map(([n, , what]) => `${n} ${what}`) : [],
    slow: cost && cost.frame > BAR.frame ? [`${cost.frame.toFixed(1)}x`] : [],
    error: errors,
  };
}

module.exports = { BAR, PARTS, exposure, behind, spacesOf, misses };

// Serves docs/ as GitHub Pages does, packed and kept for ten minutes, and counts every byte it sends.
function serve(docs) {
  const sent = { bytes: 0, last: 0 };
  const server = http.createServer((req, res) => {
    const file = path.join(docs, path.normalize(decodeURIComponent(new URL(req.url, 'http://localhost').pathname)));
    sent.last = Date.now();
    if (!file.startsWith(docs + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    const ext = path.extname(file), packed = PACKED.has(ext), raw = fs.readFileSync(file), body = packed ? zlib.gzipSync(raw) : raw;
    sent.bytes += body.length;
    res.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'max-age=600', ...(packed ? { 'Content-Encoding': 'gzip' } : {}) });
    res.end(body);
  });
  return new Promise(done => server.listen(0, '127.0.0.1', () => done({ server, sent, base: `http://127.0.0.1:${server.address().port}/` })));
}

// Runs before the page: holds chance still, and counts what the walk asks of the graphics card.
function prepare() {
  let seed = 7;
  Math.random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
  const cost = window.museumCost = { draws: 0, corners: 0, gl: null };
  const own = WebGL2RenderingContext.prototype;
  for (const [name, count, copies] of [['drawArrays', 2], ['drawElements', 1], ['drawArraysInstanced', 2, 3], ['drawElementsInstanced', 1, 4]]) {
    const asked = own[name];
    own[name] = function (...a) { cost.draws++; cost.corners += a[count] * (copies ? a[copies] : 1); return asked.apply(this, a); };
  }
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...a) {
    const context = get.call(this, kind, ...a);
    if (kind === 'webgl2' && this.classList.contains('walk-view')) cost.gl = context;
    return context;
  };
}

// Runs in the page: the words and controls a visitor can see in the open museum.
function legible() {
  const museum = document.querySelector('#museum');
  const sig = el => el.tagName.toLowerCase() + (el.classList.length ? '.' + [...el.classList].slice(0, 2).join('.') : el.ariaLabel ? `[${el.ariaLabel}]` : '');
  const opacity = el => { let o = 1; for (let e = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o; };
  const seen = el => { const s = getComputedStyle(el), r = el.getBoundingClientRect();
    return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 1 && r.height > 1 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight && opacity(el) > .05 && !el.closest('[hidden], [aria-hidden="true"]'); };
  const words = [], controls = [];
  const walker = document.createTreeWalker(museum, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (!n.textContent.trim() || el.closest('svg, option, :disabled') || !seen(el)) continue;
    const s = getComputedStyle(el), range = document.createRange();
    range.selectNodeContents(n);
    const boxes = [...range.getClientRects()].filter(r => r.width > 1 && r.height > 1).map(r => [r.left, r.top, r.width, r.height]);
    const colour = s.color.match(/[\d.]+/g).map(Number);
    words.push({ sig: sig(el), px: parseFloat(s.fontSize), weight: +s.fontWeight, mono: /mono|courier|consolas|menlo/i.test(s.fontFamily), ink: colour.slice(0, 3), alpha: (colour[3] ?? 1) * opacity(el), boxes });
  }
  for (const el of museum.querySelectorAll('a[href], button, input, select, textarea, summary')) {
    if (!seen(el) || el.closest(':disabled')) continue;
    const r = el.getBoundingClientRect();
    controls.push({ sig: sig(el), w: r.width, h: r.height });
  }
  return { words, controls };
}

// Runs in a page of its own: the pixels of a screenshot, whole or in the boxes asked for.
async function pixels([png, boxes, dpr]) {
  const picture = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob());
  const canvas = new OffscreenCanvas(picture.width, picture.height), pen = canvas.getContext('2d', { willReadFrequently: true });
  pen.drawImage(picture, 0, 0);
  const { data } = pen.getImageData(0, 0, picture.width, picture.height);
  if (!boxes) { let text = ''; for (let i = 0; i < data.length; i += 32768) text += String.fromCharCode(...data.subarray(i, i + 32768)); return btoa(text); }
  return boxes.map(list => list.flatMap(([x, y, w, h]) => {
    const out = [];
    for (let v = Math.max(0, Math.floor(y * dpr)); v < Math.min(picture.height, (y + h) * dpr); v += 2) for (let u = Math.max(0, Math.floor(x * dpr)); u < Math.min(picture.width, (x + w) * dpr); u += 2) {
      const i = (v * picture.width + u) * 4;
      out.push([data[i], data[i + 1], data[i + 2]]);
    }
    return out;
  }));
}

// Runs in the page: what one still frame asks of the card, and how long it takes beside a fixed drawing.
async function frameCost(rounds) {
  const cost = window.museumCost, { gl } = cost, dot = new Uint8Array(4), rest = ms => new Promise(done => setTimeout(done, ms));
  const quality = document.querySelector('.rotunda .quality');
  const finish = context => context.readPixels(0, 0, 1, 1, context.RGBA, context.UNSIGNED_BYTE, dot);
  const paint = () => { quality.dispatchEvent(new Event('change')); finish(gl); };
  const yard = window.museumYard ||= (() => {
    const g = new OffscreenCanvas(512, 512).getContext('webgl2'), program = g.createProgram();
    for (const [kind, text] of [[g.VERTEX_SHADER, 'void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0.,1.);}'],
      [g.FRAGMENT_SHADER, 'precision highp float;out vec4 c;void main(){vec2 p=gl_FragCoord.xy*.013;float s=0.;for(int i=0;i<20;i++){p=vec2(sin(p.y*1.3+s),cos(p.x*1.7-s));s+=p.x*p.y;}c=vec4(s);}']]) {
      const shader = g.createShader(kind); g.shaderSource(shader, '#version 300 es\n' + text); g.compileShader(shader); g.attachShader(program, shader);
    }
    g.linkProgram(program); g.useProgram(program);
    return () => { g.drawArrays(g.TRIANGLES, 0, 3); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, dot); };
  })();
  const time = work => { const from = performance.now(); work(); return performance.now() - from; };
  paint(); yard(); await rest(50);
  cost.draws = cost.corners = 0;
  paint();
  const { draws, corners } = cost, ratios = [];
  let ms = Infinity;
  for (let k = 0; k < rounds; k++) { const a = time(yard), frame = time(paint), b = time(yard); ratios.push(frame / ((a + b) / 2)); ms = Math.min(ms, frame); await rest(20); }
  ratios.sort((a, b) => a - b);
  const error = gl.getError();
  return { draws, corners, frame: ratios[rounds >> 1], ms: Math.round(ms), error };
}

// Runs in the page: tips the view up or back, where the museum offers to. Its controls fade while nobody touches them.
function look() {
  const gaze = document.querySelector('.rotunda .gaze'), offered = !gaze.hidden && getComputedStyle(gaze).display !== 'none';
  if (offered) gaze.click();
  return offered;
}

const sleep = ms => new Promise(done => setTimeout(done, ms));
/** Waits until nothing has been asked of the server for a while. */
async function quiet(sent, still = 700, most = 20000) {
  for (const from = Date.now(); Date.now() - from < most && Date.now() - sent.last < still;) await sleep(100);
}

// A visitor: opens the museum through its own controls and goes from space to space.
class Visit {
  constructor(page, view, sent, tools) { Object.assign(this, { page, view, sent, ...tools, errors: [], told: 0 }); }

  async open(base) {
    const { page } = this;
    page.on('pageerror', e => this.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') this.errors.push(m.text()); });
    page.on('response', r => { if (r.status() >= 400) this.errors.push(`${r.status()} ${new URL(r.url()).pathname}`); });
    await page.clock.setFixedTime(NOW);
    await page.addInitScript(prepare);
    await page.goto(base + 'emergence.html');
    await page.evaluate(() => document.fonts.ready);
    await quiet(this.sent);
    // Logging in begins to fetch the museum, so what opening it costs is counted from here.
    this.before = this.sent.bytes;
    await page.locator('.login').click();
    await page.locator('.museum-entry').click();
    await page.waitForFunction(() => document.querySelector('#museum').open && document.querySelector('.caption').textContent.length > 5);
    await quiet(this.sent, 1500);
    if (await page.evaluate(() => document.querySelector('#museum').classList.contains('outside'))) {
      await page.locator('.enter-room').click();
      await page.waitForFunction(() => !document.querySelector('#museum').classList.contains('outside'), null, { timeout: 90000 });
    }
  }

  async go({ name, at }) {
    const { page } = this;
    if (name === 'hall') await page.evaluate(() => { const walk = document.querySelector('.rotunda .walk'); if (walk.getAttribute('aria-pressed') !== 'true') walk.click(); });
    else if (at !== null) await page.evaluate(room => document.querySelector('.rotunda').dispatchEvent(new CustomEvent('through', { detail: room })), at);
    if (at !== null) await page.waitForFunction(room => document.querySelector('.rotunda').dataset.space === String(room), at, { timeout: 90000 });
    await quiet(this.sent, 500);
    await sleep(300);
  }

  async picture(pose) {
    const { page, view, desk, shots, label } = this;
    const style = await page.addStyleTag({ content: '#museum > :not(canvas), .walk-view ~ :not(canvas) { opacity: 0 !important; } #museum::before, #museum::after { display: none !important; }' });
    const png = await page.screenshot({ scale: 'css' });
    await style.evaluate(el => el.remove());
    if (shots) fs.writeFileSync(path.join(shots, `${label}-${view.width}-${pose}.png`), png);
    return exposure(Buffer.from(await desk.evaluate(pixels, [png.toString('base64')]), 'base64'));
  }

  async words() {
    const { page, desk, view } = this;
    await page.mouse.move(view.width / 2, 200 + Math.random());
    await sleep(400);
    const found = await page.evaluate(legible);
    const style = await page.addStyleTag({ content: '#museum * { -webkit-text-fill-color: transparent !important; }' });
    const png = await page.screenshot();
    await style.evaluate(el => el.remove());
    const backs = await desk.evaluate(pixels, [png.toString('base64'), found.words.map(w => w.boxes), view.dpr]);
    return { ...found, words: found.words.map(({ ink, alpha, boxes, ...word }, k) => ({ ...word, ratio: behind(ink, backs[k], alpha) })) };
  }

  async axe() {
    await this.page.evaluate(this.source);
    return this.page.evaluate(async () => (await axe.run('#museum', { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }, resultTypes: ['violations'] }))
      .violations.flatMap(v => v.nodes.map(n => `axe ${v.id} ${n.target.join(' ')}`)));
  }

  /** Everything measured in one space, standing where a visitor arrives. */
  async read(space) {
    this.label = space.name;
    // The hall answers for everything fetched since logging in, whichever spaces are asked for: nothing but its guided view comes before it.
    const bytes = space.name === 'guided' || space.name === 'hall' ? this.before : this.sent.bytes;
    await this.go(space);
    const reading = { kb: Math.round((this.sent.bytes - bytes) / 1024), ...await this.words(), axe: await this.axe(), pictures: { arriving: await this.picture('arriving') } };
    if (space.at !== null && this.view.touch) reading.cost = await this.page.evaluate(frameCost, 3);
    if (await this.page.evaluate(look)) {
      await sleep(900);
      reading.pictures.up = await this.picture('up');
      await this.page.evaluate(look);
      await sleep(300);
    }
    if (reading.cost?.error) this.errors.push(`WebGL error ${reading.cost.error}`);
    // What went wrong while the museum opened is told with the first space read after it.
    const errors = this.errors.slice(this.told);
    this.told = this.errors.length;
    return { ...reading, errors };
  }
}

/** One visit at one size: what it reads in each space, by name. */
async function tour(browser, docs, spaces, view, tools) {
  const { server, sent, base } = await serve(docs);
  const context = await browser.newContext({ viewport: view, deviceScaleFactor: view.dpr, hasTouch: !!view.touch, isMobile: !!view.touch, reducedMotion: 'reduce', colorScheme: 'dark', bypassCSP: true });
  const desk = await context.newPage(), visit = new Visit(await context.newPage(), view, sent, { desk, ...tools }), found = {};
  await visit.open(base);
  for (const space of spaces) found[space.name] = await visit.read(space);
  await context.close();
  server.close();
  return found;
}

// The phone goes first and alone: it visits every space in order, and its downloads and frame times are the ones
// counted. Two desktop visits then share the spaces.
async function measure(docs, spaces, tools) {
  const browser = await require('playwright').chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const half = Math.ceil(spaces.length / 2), phone = await tour(browser, docs, spaces, VIEWS.phone, tools);
  const desktop = Object.assign({}, ...await Promise.all([spaces.slice(0, half), spaces.slice(half)].filter(list => list.length)
    .map(list => tour(browser, docs, list, VIEWS.desktop, tools))));
  await browser.close();
  return spaces.map(({ name }) => ({ name, phone: phone[name], desktop: desktop[name], kb: phone[name].kb, cost: phone[name].cost, errors: [...phone[name].errors, ...desktop[name].errors] }));
}

/** The METRIC lines for some readings, and a line for each space that misses a bar. */
function report(readings) {
  const found = readings.map(r => [r.name, misses(r)]), failing = part => found.filter(([, m]) => m[part].length);
  const metrics = [['museum_gaps', PARTS.reduce((sum, part) => sum + failing(part).length, 0)],
    ...PARTS.map(part => [`museum_${part}_spaces`, failing(part).length]),
    ...PARTS.map(part => [`museum_${part}_items`, found.reduce((sum, [, m]) => sum + m[part].length, 0)])];
  return { metrics, lines: PARTS.flatMap(part => failing(part).map(([name, m]) => ({ part, name, count: m[part].length, example: m[part][0] }))) };
}
Object.assign(module.exports, { report, Visit });

async function main() {
  const { values } = require('util').parseArgs({ options: { root: { type: 'string' }, spaces: { type: 'string' }, json: { type: 'string' }, shots: { type: 'string' } } });
  const root = path.resolve(values.root || path.join(__dirname, '..', '..')), docs = path.join(root, 'docs'), started = Date.now();
  const source = fs.readFileSync(process.env.AXE_PATH || path.resolve(__dirname, '../../.autoresearch-tools/node_modules/axe-core/axe.min.js'), 'utf8');
  const wanted = values.spaces?.split(','), all = await spacesOf(docs), spaces = wanted ? all.filter(s => wanted.includes(s.name)) : all;
  if (!spaces.length || wanted?.some(name => !all.some(s => s.name === name))) throw new Error(`The spaces are ${all.map(s => s.name).join(', ')}`);
  if (values.shots) fs.mkdirSync(values.shots, { recursive: true });
  const readings = await measure(docs, spaces, { shots: values.shots, source });
  if (values.json) fs.writeFileSync(values.json, JSON.stringify(readings, null, 1));
  const { metrics, lines } = report(readings);
  for (const [name, value] of metrics) console.log(`METRIC ${name}=${value}`);
  console.log(`METRIC museum_s=${Math.round((Date.now() - started) / 1000)}`);
  for (const { part, name, count, example } of lines) console.error(`INFO museum_${part}_spaces ${name}: ${example}${count > 1 ? ` and ${count - 1} more` : ''}`);
  if (process.env.AUDIT_LIST) fs.appendFileSync(process.env.AUDIT_LIST, lines.map(l => `-\t-\temergence.html#${l.name}\tmuseum:${l.part}\t${l.example.replace(/\s+/g, ' ').slice(0, 120)}\n`).join(''));
}

if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
