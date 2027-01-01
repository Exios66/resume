// Real-browser verification for the hill-climb: measure, interact, assert and screenshot built pages, and write a
// record that someone else can check (commit, browser versions, SHA-256 of every screenshot and served document).
//
//   node scripts/hillclimb/verify.cjs [spec.json] [options]        (hc.sh verify|compare|serve wrap this)
//
// What to load
//   --pages a.html,b.html     pages under the site root (default index.html)
//   --docs <dir>              serve this build at /resume/ (default docs/)
//   --rev <git rev>           serve the docs/ committed at that revision instead (extracted to .hillclimb-before/)
//   --url <base>              test a running site instead, e.g. https://exios66.github.io/resume/
// Where to look
//   --widths 375,1280         viewport widths (default 375,1280), height --height (default 900)
//   --devices "iPhone 15,Pixel 8"   Playwright device profiles instead of widths (touch, DPR, user agent)
//   --themes light,dark       colour schemes (default light,dark)
//   --engines chromium,firefox,webkit   (default chromium)
//   --channel chrome|msedge   launch a branded browser installed on this computer (Chromium engine)
//   --cdp <endpoint>          attach to a running Chrome instead of launching, e.g. a phone over USB (see README)
//   --forced-colors           emulate forced colours (Windows High Contrast); --motion allows animation
// What to do and check
//   --steps steps.json        interactions before measuring: [{"action":"click|hover|focus|press|fill|scroll|wait|shot",
//                             "selector":"css","key":"Enter","text":"…","ms":200,"name":"label"}]
//   --measure "<m>"           repeatable; see MEASURES below
//   --expect "<m> <agg> <op> <value>"   repeatable; agg max|min|sum|count|all|any, op < <= > >= == != ~= (regex)
//                             e.g. "cpl:.footnotes li p max <= 80"   "errors count == 0"
//                             "style:.key.c1@background-color all == rgb(0, 0, 0)"   "requests:jetbrains count == 0"
//   --shots [--full] [--at css]   screenshot every case (after steps), optionally scrolled to an element
// Comparing and recording
//   --compare <rev>           run every case on that revision's docs/ ("before") and on --docs ("after")
//   --before-docs <dir>       the same with a directory as "before"
//   --expect-fail-before      with a comparison: fail unless some expectation fails before (proves the check bites)
//   --name <label>            record .hillclimb-evidence/verify/<label>.json, shots .hillclimb-shots/<label>-*.png
//                             (VERIFY_OUT and SHOT_OUT choose other directories)
//   --serve [--host 0.0.0.0] [--port 8765]   only serve the build (for a phone or another computer), until Ctrl-C
//   --versions                print the host, Playwright and installed engine versions (for evidence records)
//
// MEASURES (element measures apply to visible matches of the CSS selector):
//   lines:<css> cpl:<css>     text lines per element, characters per line
//   width|height|top|left:<css>   box geometry in CSS px      count:<css>   number of visible matches
//   style:<css>@<property>    computed style                   text:<css>    text content (first 120 characters)
//   requests:<substring>      URLs requested that contain it   active        the focused element after the steps
//   errors  failed  overflow  fonts   console/page errors, failed or 4xx/5xx requests, horizontal overflow px,
//                             loaded font faces (all four are collected for every case)
//   js:<expression>           any JavaScript expression evaluated in the page (array or scalar)
//
// Exit code 0 when every expectation holds in every case ("after" only in a comparison), 1 when one fails, 2 on usage.
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const pw = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const EVID = process.env.VERIFY_OUT || path.join(ROOT, '.hillclimb-evidence', 'verify');
const SHOTS = process.env.SHOT_OUT || path.join(ROOT, '.hillclimb-shots');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2',
  '.xml': 'application/xml', '.txt': 'text/plain', '.pdf': 'application/pdf', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.ico': 'image/x-icon', '.gif': 'image/gif' };
// Measures gathered outside the page (from network and console events) rather than in it.
const OUTSIDE = new Set(['errors', 'failed']);
const measuredInPage = s => !s.startsWith('requests:') && !OUTSIDE.has(s);

const sha256 = buf => crypto.createHash('sha256').update(buf).digest('hex');
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
const usage = msg => { if (msg) console.error(msg); console.error('usage: see the header of scripts/hillclimb/verify.cjs'); process.exit(2); };

// ---------- options ----------
function parseArgs(argv) {
  const o = { pages: [], widths: [], devices: [], themes: [], engines: [], measures: [], expects: [], steps: [] };
  const list = v => String(v).split(',').map(s => s.trim()).filter(Boolean);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], next = () => { if (i + 1 >= argv.length) usage(`${a} needs a value`); return argv[++i]; };
    if (!a.startsWith('--')) { Object.assign(o, loadSpec(a, o)); continue; }
    switch (a) {
      case '--pages': o.pages.push(...list(next())); break;
      case '--widths': o.widths.push(...list(next()).map(Number)); break;
      case '--devices': o.devices.push(...list(next())); break;
      case '--themes': o.themes.push(...list(next())); break;
      case '--engines': o.engines.push(...list(next())); break;
      case '--measure': o.measures.push(next()); break;
      case '--expect': o.expects.push(next()); break;
      case '--steps': o.steps = JSON.parse(fs.readFileSync(next(), 'utf8')); break;
      case '--shots': o.shots = true; break;
      case '--full': o.full = true; break;
      case '--forced-colors': o.forcedColors = true; break;
      case '--motion': o.motion = true; break;
      case '--expect-fail-before': o.expectFailBefore = true; break;
      case '--serve': o.serve = true; break;
      case '--json': o.json = true; break;
      case '--versions': o.versions = true; break;
      case '--at': case '--docs': case '--rev': case '--url': case '--channel': case '--cdp': case '--compare':
      case '--before-docs': case '--name': case '--host': case '--port': case '--height':
        o[a.slice(2).replace(/-(\w)/g, (_, c) => c.toUpperCase())] = next(); break;
      default: usage(`unknown option ${a}`);
    }
  }
  return o;
}

function loadSpec(file, o) {
  const s = JSON.parse(fs.readFileSync(file, 'utf8'));
  const merged = {};
  for (const k of ['pages', 'widths', 'devices', 'themes', 'engines', 'measures', 'expects', 'steps'])
    if (s[k]) merged[k] = [...o[k], ...s[k]];
  for (const k of ['shots', 'full', 'at', 'forcedColors', 'motion', 'docs', 'rev', 'url', 'channel', 'name', 'height'])
    if (s[k] !== undefined) merged[k] = s[k];
  return merged;
}

// ---------- expectations ----------
const EXPECT = /^(.*?)\s+(max|min|sum|count|all|any)\s+(<=|>=|==|!=|~=|<|>)\s+(.*)$/;
function parseExpect(text) {
  const m = EXPECT.exec(text.trim());
  if (!m) usage(`cannot read --expect "${text}" (form: "<measure> <max|min|sum|count|all|any> <op> <value>")`);
  return { text, measure: m[1], agg: m[2], op: m[3], value: m[4] };
}
function compare(actual, op, want) {
  const a = Number(actual), w = Number(want), numeric = actual !== '' && want !== '' && !isNaN(a) && !isNaN(w);
  switch (op) {
    case '<': return numeric && a < w; case '<=': return numeric && a <= w;
    case '>': return numeric && a > w; case '>=': return numeric && a >= w;
    case '==': return numeric ? a === w : String(actual) === want;
    case '!=': return numeric ? a !== w : String(actual) !== want;
    case '~=': return new RegExp(want).exec(String(actual)) !== null;
  }
  return false;
}
function judge(exp, values) {
  const nums = values.map(Number).filter(v => !isNaN(v));
  let actual;
  switch (exp.agg) {
    case 'count': actual = values.length; break;
    case 'sum': actual = nums.reduce((s, v) => s + v, 0); break;
    case 'max': actual = nums.length ? Math.max(...nums) : null; break;
    case 'min': actual = nums.length ? Math.min(...nums) : null; break;
    case 'all': return { actual: values.slice(0, 12), pass: values.length > 0 && values.every(v => compare(v, exp.op, exp.value)) };
    case 'any': return { actual: values.slice(0, 12), pass: values.some(v => compare(v, exp.op, exp.value)) };
  }
  return { actual, pass: actual !== null && compare(actual, exp.op, exp.value) };
}

// ---------- in-page measurement (serialised into the page; no closures) ----------
function measureInPage(specs) {
  const shown = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const name = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '')
    + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '')
    + ' "' + (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 32) + '"';
  const lines = el => { const cs = getComputedStyle(el);
    const lh = cs.lineHeight === 'normal' ? parseFloat(cs.fontSize) * 1.2 : parseFloat(cs.lineHeight);
    const h = el.getBoundingClientRect().height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
      - parseFloat(cs.borderTopWidth) - parseFloat(cs.borderBottomWidth);
    return Math.max(1, Math.round(h / lh)); };
  const out = {};
  for (const spec of specs) {
    const i = spec.indexOf(':'), kind = i < 0 ? spec : spec.slice(0, i), arg = i < 0 ? '' : spec.slice(i + 1);
    try {
      if (kind === 'js') { const v = (0, eval)(arg); out[spec] = { values: Array.isArray(v) ? v : [v] }; continue; }
      if (kind === 'active') { const a = document.activeElement; out[spec] = { values: [a && a !== document.body ? name(a) : 'body'] }; continue; }
      if (kind === 'overflow') { out[spec] = { values: [document.documentElement.scrollWidth - document.documentElement.clientWidth] }; continue; }
      if (kind === 'fonts') { out[spec] = { values: [...new Set([...document.fonts].filter(f => f.status === 'loaded')
        .map(f => `${f.family.replace(/"/g, '')} ${f.weight} ${f.style}`))] }; continue; }
      let sel = arg, prop = '';
      if (kind === 'style') { const at = arg.lastIndexOf('@'); sel = arg.slice(0, at); prop = arg.slice(at + 1); }
      const els = [...document.querySelectorAll(sel)].filter(shown);
      if (kind === 'count') { out[spec] = { values: [els.length] }; continue; }
      const pick = {
        lines, cpl: el => Math.round((el.textContent || '').trim().length / lines(el)),
        width: el => Math.round(el.getBoundingClientRect().width * 10) / 10,
        height: el => Math.round(el.getBoundingClientRect().height * 10) / 10,
        top: el => Math.round((el.getBoundingClientRect().top + scrollY) * 10) / 10,
        left: el => Math.round(el.getBoundingClientRect().left * 10) / 10,
        text: el => (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 120),
        style: el => getComputedStyle(el).getPropertyValue(prop),
      }[kind];
      if (!pick) { out[spec] = { error: `unknown measure kind "${kind}"`, values: [] }; continue; }
      // Every match is measured, so an expectation sees them all; only the item names are capped, to keep
      // the record readable. items_truncated says how many names were left out.
      out[spec] = { values: els.map(pick), items: els.slice(0, 400).map(name) };
      if (els.length > 400) out[spec].items_truncated = els.length - 400;
    } catch (e) { out[spec] = { error: String(e && e.message || e), values: [] }; }
  }
  return out;
}

// ---------- serving a build ----------
function serveDir(dir, host = '127.0.0.1', port = 0) {
  const root = path.resolve(dir);
  const server = http.createServer((req, res) => {
    let url = '';
    try { url = decodeURIComponent(req.url.split('?')[0].split('#')[0]); } catch { /* answer 404 */ }
    let file = url.startsWith('/resume/') ? path.join(root, url.slice('/resume/'.length)) : '';
    if (file && file !== root && !file.startsWith(root + path.sep)) file = '';
    if (file && fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!file || !fs.existsSync(file)) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      const nf = path.join(root, '404.html');
      return fs.existsSync(nf) ? fs.createReadStream(nf).pipe(res) : res.end();
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(+port, host, () => resolve(server)));
}

function docsAtRev(rev) {
  const sha = git('rev-parse', '--verify', `${rev}^{commit}`);
  const dir = path.join(ROOT, '.hillclimb-before', sha);
  if (!fs.existsSync(path.join(dir, 'docs', 'index.html'))) {
    fs.mkdirSync(dir, { recursive: true });
    execFileSync('bash', ['-c', `git archive ${sha} docs | tar -x -C "${dir}"`], { cwd: ROOT });
  }
  return { dir: path.join(dir, 'docs'), sha };
}

// ---------- running ----------
async function openBrowser(engine, o) {
  if (o.cdp) {
    if (engine !== 'chromium') usage('--cdp attaches to Chrome only; use --engines chromium');
    const browser = await pw.chromium.connectOverCDP(o.cdp);
    return { browser, attached: true, label: 'chromium-cdp' };
  }
  if (engine === 'chromium' && !o.channel && process.env.VERIFY_CHROMIUM) {
    const browser = await pw.chromium.launch({ executablePath: process.env.VERIFY_CHROMIUM });
    return { browser, attached: false, label: 'chromium-custom' };
  }
  const launch = o.channel && engine === 'chromium' ? { channel: o.channel } : {};
  return { browser: await pw[engine].launch(launch), attached: false, label: o.channel && engine === 'chromium' ? o.channel : engine };
}

function views(o, engine) {
  if (o.cdp) return [{ label: 'device', options: {} }];
  if (o.devices.length) return o.devices.map(d => {
    const desc = pw.devices[d]; if (!desc) usage(`unknown device "${d}" (see require('playwright').devices)`);
    const options = { ...desc }; delete options.defaultBrowserType;
    if (engine === 'firefox') delete options.isMobile; // Firefox has no mobile viewport mode
    return { label: d.replace(/\W+/g, '-'), options };
  });
  return o.widths.map(w => ({ label: String(w), options: { viewport: { width: w, height: +(o.height || 900) } } }));
}

async function scrollTo(page, selector) {
  // Instant, so the site's smooth scrolling (on with --motion) cannot let the second call cancel the first.
  await page.locator(selector).first().evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await page.evaluate(() => window.scrollBy({ top: -90, behavior: 'instant' })); // clear the sticky header
}

async function runSteps(page, steps, shot) {
  for (const s of steps) {
    const loc = s.selector ? page.locator(s.selector).first() : null;
    switch (s.action) {
      case 'click': await loc.click(); break;
      case 'hover': await loc.hover(); break;
      case 'focus': await loc.focus(); break;
      case 'fill': await loc.fill(s.text || ''); break;
      case 'press': await (loc ? loc.press(s.key) : page.keyboard.press(s.key)); break;
      case 'scroll': await scrollTo(page, s.selector); break;
      case 'wait': await page.waitForTimeout(s.ms || 250); break;
      case 'shot': await shot(s.name || 'step'); break;
      default: throw new Error(`unknown step action "${s.action}"`);
    }
  }
}

async function runCase(page, c, o, specs, expects, docHashes) {
  const errors = [], failed = [], requested = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  page.on('pageerror', e => errors.push('pageerror: ' + String(e.message).slice(0, 300)));
  page.on('requestfailed', r => failed.push(`${r.url()} (${r.failure() && r.failure().errorText})`));
  page.on('request', r => requested.push(r.url()));
  page.on('response', async r => {
    if (r.status() >= 400) failed.push(`${r.url()} (${r.status()})`);
    if (['document', 'stylesheet', 'script'].includes(r.request().resourceType())) {
      try { docHashes[r.url().replace(/^https?:\/\/[^/]+/, '')] = sha256(await r.body()); } catch { /* body gone after navigation */ }
    }
  });
  const shots = [];
  const shot = async label => {
    fs.mkdirSync(SHOTS, { recursive: true });
    // A per-case sequence keeps two shots with the same label (or none) from overwriting each other.
    const seq = String(shots.length + 1).padStart(2, '0');
    const file = path.join(SHOTS, `${o.name}-${c.source}-${c.engine}-${c.page.replace(/\.html$/, '').replace(/\W+/g, '_')}-${c.view}-${c.theme}-${seq}${label ? '-' + label : ''}.png`);
    await page.screenshot({ path: file, fullPage: !!o.full });
    shots.push({ file: path.relative(ROOT, file), sha256: sha256(fs.readFileSync(file)) });
  };
  if (c.attached) await page.emulateMedia({ colorScheme: c.theme, forcedColors: o.forcedColors ? 'active' : 'none',
    reducedMotion: o.motion ? 'no-preference' : 'reduce' });
  const response = await page.goto(c.url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  await page.evaluate(() => document.fonts.ready);
  await runSteps(page, o.steps, shot);
  if (o.at) await scrollTo(page, o.at);
  await page.waitForTimeout(150);
  const inPage = specs.filter(measuredInPage);
  const m = await page.evaluate(measureInPage, inPage);
  for (const s of specs) if (s.startsWith('requests:')) m[s] = { values: requested.filter(u => u.includes(s.slice(9))) };
  m.errors = { values: errors }; m.failed = { values: failed };
  if (o.shots) await shot('');
  const results = expects.map(e => ({ expect: e.text, ...(m[e.measure] && m[e.measure].error
    ? { actual: m[e.measure].error, pass: false } : judge(e, (m[e.measure] || { values: [] }).values)) }));
  const ua = await page.evaluate(() => navigator.userAgent);
  const viewport = await page.evaluate(() => ({ width: innerWidth, height: innerHeight, dpr: devicePixelRatio }));
  return { ...c, status: response ? response.status() : null, userAgent: ua, viewport, measures: m, expectations: results, shots };
}

async function runSource(source, o, specs, expects) {
  const cases = [], docHashes = {};
  let server = null, base = source.url;
  if (!base) { server = await serveDir(source.dir); base = `http://127.0.0.1:${server.address().port}/resume/`; }
  if (!base.endsWith('/')) base += '/';
  try {
    for (const engine of o.engines) {
      const { browser, attached, label } = await openBrowser(engine, o);
      const version = browser.version();
      try {
        for (const v of views(o, engine)) for (const theme of o.themes) {
          const ctx = attached ? browser.contexts()[0] || await browser.newContext()
            : await browser.newContext({ ...v.options, colorScheme: theme, forcedColors: o.forcedColors ? 'active' : 'none',
              reducedMotion: o.motion ? 'no-preference' : 'reduce' });
          try {
            for (const p of o.pages) {
              const page = await ctx.newPage();
              await keepOutOfAnalytics(page);
              const c = { source: source.label, engine: label, browserVersion: version, view: v.label, theme, page: p,
                url: base + p, attached, forcedColors: !!o.forcedColors };
              try { cases.push(await runCase(page, c, o, specs, expects, docHashes)); }
              catch (e) { cases.push({ ...c, crash: String(e.message || e).split('\n')[0], expectations: expects.map(x => ({ expect: x.text, pass: false, actual: 'crash' })) }); }
              finally { await page.close().catch(() => {}); }
            }
          } finally { if (!attached) await ctx.close(); }
        }
      } finally { if (!attached) await browser.close(); }
    }
  } finally { if (server) server.close(); }
  return { cases, docHashes };
}

// A verification visit to the live site must not count as a visitor. Sending Global
// Privacy Control makes site.js skip Clarity; any request that still reaches Clarity
// is dropped.
async function keepOutOfAnalytics(page) {
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'globalPrivacyControl',
    { get: () => true, configurable: true }));
  await page.route(/^https:\/\/([a-z0-9-]+\.)*clarity\.ms\//, (route) => route.abort());
}

(async () => {
  const o = parseArgs(process.argv.slice(2));
  if (o.versions) {
    const v = { node: process.versions.node, playwright: require('playwright/package.json').version,
      platform: `${os.platform()} ${os.release()} ${os.arch()}` };
    for (const e of ['chromium', 'firefox', 'webkit']) {
      try { const b = await pw[e].launch(); v[e] = b.version(); await b.close(); } catch { v[e] = 'unavailable'; }
    }
    for (const ch of ['chrome', 'msedge']) {
      try { const b = await pw.chromium.launch({ channel: ch }); v[ch] = b.version(); await b.close(); } catch { /* not installed */ }
    }
    console.log(Object.entries(v).map(([k, x]) => `${k} ${x}`).join('; '));
    return;
  }
  if (o.serve) {
    const src = o.rev ? docsAtRev(o.rev).dir : path.resolve(ROOT, o.docs || 'docs');
    const server = await serveDir(src, o.host || '127.0.0.1', o.port || 8765);
    const { address, port } = server.address();
    console.log(`serving ${path.relative(ROOT, src) || src} at http://${address}:${port}/resume/ (Ctrl-C stops)`);
    if (address === '0.0.0.0') for (const list of Object.values(os.networkInterfaces())) for (const i of list || [])
      if (i.family === 'IPv4' && !i.internal) console.log(`  on this network: http://${i.address}:${port}/resume/`);
    return;
  }
  if (!o.pages.length) o.pages = ['index.html'];
  if (!o.widths.length) o.widths = [375, 1280];
  if (!o.themes.length) o.themes = ['light', 'dark'];
  if (!o.engines.length) o.engines = ['chromium'];
  o.name = o.name || `verify-${new Date().toISOString().replace(/[:.]/g, '-')}`;
  if (!/^[\w.-]+$/.exec(o.name)) usage('--name may hold letters, digits, ".", "-" and "_" only');
  const expects = o.expects.map(parseExpect);
  const specs = [...new Set([...o.measures, ...expects.map(e => e.measure), 'overflow', 'fonts'])].filter(s => !OUTSIDE.has(s));

  const sources = [];
  if (o.compare || o.beforeDocs) {
    if (o.url || o.cdp) usage('--compare needs local builds; it cannot be combined with --url or --cdp');
    const before = o.compare ? docsAtRev(o.compare) : { dir: path.resolve(o.beforeDocs), sha: null };
    sources.push({ label: 'before', dir: before.dir, rev: before.sha, kind: o.compare ? 'rev' : 'dir' });
  }
  if (o.url) sources.push({ label: 'live', url: o.url, kind: 'url' });
  else if (o.rev && !o.compare) { const r = docsAtRev(o.rev); sources.push({ label: 'rev', dir: r.dir, rev: r.sha, kind: 'rev' }); }
  else sources.push({ label: 'after', dir: path.resolve(ROOT, o.docs || 'docs'), kind: 'dir' });

  const record = {
    tool: 'scripts/hillclimb/verify.cjs', version: 1, name: o.name, created: new Date().toISOString(),
    commit: git('rev-parse', 'HEAD'), dirty: git('status', '--porcelain', '--untracked-files=no') !== '',
    host: { platform: os.platform(), release: os.release(), arch: os.arch(), node: process.versions.node,
      playwright: require('playwright/package.json').version },
    command: process.argv.slice(2), options: { pages: o.pages, widths: o.devices.length ? [] : o.widths, devices: o.devices,
      themes: o.themes, engines: o.engines, channel: o.channel || null, cdp: !!o.cdp, forcedColors: !!o.forcedColors,
      reducedMotion: !o.motion, steps: o.steps }, sources: [], cases: [],
  };
  for (const s of sources) {
    const { cases, docHashes } = await runSource(s, o, specs, expects);
    record.sources.push({ label: s.label, kind: s.kind, path: s.dir ? path.relative(ROOT, s.dir) : null, url: s.url || null,
      rev: s.rev || null, documents: docHashes });
    record.cases.push(...cases);
  }

  const casesOf = label => record.cases.filter(c => c.source === label);
  const fails = cs => cs.reduce((n, c) => n + c.expectations.filter(e => !e.pass).length + (c.crash ? 1 : 0), 0);
  const after = casesOf(sources[sources.length - 1].label);
  record.summary = { cases: after.length, expectations: after.reduce((n, c) => n + c.expectations.length, 0), failed: fails(after) };
  if (sources.length > 1) {
    // A crash before the change proves nothing about it, so only evaluated expectations count as failing before.
    const before = casesOf('before');
    if (process.env.VERIFY_DIFF === '1') {
      try {
        const compare = require('./shot-diff.cjs');
        record.differences = compare(before, after, ROOT);
        if (!record.differences.length) record.summary.failed_reason = 'No paired screenshots. Use --shots.';
      } catch (error) {
        // Preserve the measurements and captures even when a PNG cannot be compared.
        record.summary.diff_error = String(error.message || error);
        record.summary.failed_reason = 'Screenshot comparison failed: ' + record.summary.diff_error;
      }
    }
    record.summary.before_failed = fails(before.filter(c => !c.crash));
    record.summary.before_crashed = before.filter(c => c.crash).length;
    if (o.expectFailBefore && record.summary.before_crashed)
      record.summary.failed_reason = `${record.summary.before_crashed} case(s) crashed before the change: fix the check so it runs on both builds`;
    else if (o.expectFailBefore && record.summary.before_failed === 0)
      record.summary.failed_reason = 'no expectation failed before: the check does not tell the change apart';
  }
  record.summary.ok = record.summary.failed === 0 && !record.summary.failed_reason;

  fs.mkdirSync(EVID, { recursive: true });
  const out = path.join(EVID, `${o.name}.json`);
  fs.writeFileSync(out, JSON.stringify(record, null, 1));
  if (o.json) console.log(JSON.stringify(record));
  for (const c of record.cases) {
    const bad = c.expectations.filter(e => !e.pass);
    console.log(`${c.crash ? 'CRASH' : bad.length ? 'FAIL ' : 'pass '} ${c.source} ${c.engine} ${c.browserVersion} ${c.view} ${c.theme} ${c.page}`
      + (c.crash ? `: ${c.crash}` : '') + bad.map(e => `\n      ${e.expect}  (actual ${JSON.stringify(e.actual)})`).join(''));
  }
  if (sources.length > 1) console.log(`before: ${record.summary.before_failed} failing expectation(s); after: ${record.summary.failed}`);
  console.log(`${record.summary.ok ? 'VERIFY OK' : 'VERIFY FAILED'}: ${record.summary.cases} case(s), ${record.summary.expectations} expectation(s), `
    + `${record.summary.failed} failed${record.summary.failed_reason ? ' (' + record.summary.failed_reason + ')' : ''}`);
  console.log(`record: ${path.relative(ROOT, out)} sha256 ${sha256(fs.readFileSync(out))}`);
  process.exit(record.summary.ok ? 0 : 1);
})().catch(e => { console.error(e.stack || String(e)); process.exit(2); });
