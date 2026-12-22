#!/usr/bin/env node
// Preview builds before they reach main: the working tree, any branch, commit or pull request, each served at
// /resume/ exactly where GitHub Pages serves it, side by side, with a dashboard to compare them.
//
//   node scripts/hillclimb/preview.cjs [build ...] [options]          (hc.sh preview wraps this)
//
// A build is one of:
//   .                    the working tree's docs/, reloaded in open tabs whenever docs/ changes (the default)
//   <branch>             a branch; fetched from origin first when origin has it, so a pushed fix is what you see
//   <commit>             any commit, tag or other git revision
//   #206 or pr:206       a pull request's head branch (needs gh); --prs adds main and every open pull request
//
// Options:
//   --prs                main plus every open pull request, labelled with its number, title and base
//   --host <address>     listen address (default 127.0.0.1); 0.0.0.0 lets a phone or tablet on this network open it
//   --port <n>           dashboard port (default 4300); builds take the ports after it, one each
//   --no-fetch           skip git fetch; numbered pull requests and --prs still ask gh
//   --exact              serve the files git archive writes for the commit, unmodified: no reload script, so the
//                        Refresh button is the only update
//
// Every build is a read-only snapshot of its commit's docs/ under .previews/<commit>/ (gitignored), so the
// branch you have checked out never changes. The dashboard's Refresh fetches again and swaps in new commits on
// the same ports; open tabs reload. Responses carry Cache-Control: no-store and honour Range requests, which
// Safari needs before it plays a video. Nothing here renders: run Quarto first for the working tree.
'use strict';
const fs = require('fs');
const http = require('http');
const net = require('net');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.cjs': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.ttf': 'font/ttf', '.otf': 'font/otf', '.mp4': 'video/mp4', '.webm': 'video/webm', '.pdf': 'application/pdf',
  '.webmanifest': 'application/manifest+json',
};
// The page carries the version it was served from, so a refresh that lands before it subscribes still reloads it.
const reloader = version => `<script>/* preview reload */(() => { let seen = ${JSON.stringify(String(version))};` +
  ' new EventSource("/__preview/events").onmessage = m => { if (m.data !== seen) { seen = m.data; location.reload(); } }; })();</script>';

// A web page that points its own domain at this machine would send that domain as Host. Only an address, localhost
// or this machine's name can be a preview; anything else is refused.
function knownHost(header = '') {
  const name = header.replace(/:\d+$/, '').replace(/^\[|\]$/g, '').toLowerCase();
  const own = os.hostname().toLowerCase();
  return net.isIP(name) > 0 || [...new Set(['localhost', own, `${own.replace(/\.local$/, '')}.local`])].includes(name);
}

function refuseHost(req, res) {
  if (knownHost(req.headers.host)) return false;
  res.writeHead(421, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Open the preview by address, as localhost or by this computer\'s name.');
  return true;
}

// An IPv6 address needs brackets in a URL.
function urlHost(host) {
  return net.isIPv6(host) ? `[${host}]` : host;
}

function git(repo, ...args) {
  return execFileSync('git', args, { cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function tryGit(repo, ...args) {
  try { return git(repo, ...args); } catch { return null; }
}

// Resolve a build request to { label, ref, pr } where ref is something git can resolve after fetching.
function describe(repo, request, prs) {
  if (request === '.') return { label: 'working tree', live: true };
  const number = /^(?:#|pr:)(\d+)$/.exec(request);
  if (number) {
    const pr = prs(Number(number[1]));
    return { label: `#${pr.number} ${pr.title}`, branch: pr.head, base: pr.base, pr: pr.number };
  }
  return { label: request, branch: request };
}

// Fetch a branch from origin when origin has it; fall back to a local ref, then to any revision.
function resolve(repo, build, fetch) {
  if (build.live) return null;
  // A pull request's head is fetched by number, which also covers branches that live on a fork.
  if (build.pr) {
    // Outside refs/remotes/origin/, where a branch named pr/N would claim the same ref.
    const local = `refs/preview/pull/${build.pr}`;
    if (fetch) git(repo, 'fetch', '--quiet', 'origin', `+refs/pull/${build.pr}/head:${local}`);
    return git(repo, 'rev-parse', '--verify', `${local}^{commit}`);
  }
  const name = build.branch;
  let gone = false;
  if (fetch && /^[\w./-]+$/.test(name) && !/^[0-9a-f]{7,40}$/.test(name)) {
    // Only a branch origin does not have falls through to local refs. Any other failure (network, auth) is an
    // error: an old origin/<branch> would otherwise pass for the pushed build.
    try {
      git(repo, 'fetch', '--quiet', 'origin', `+refs/heads/${name}:refs/remotes/origin/${name}`);
      return git(repo, 'rev-parse', '--verify', `refs/remotes/origin/${name}^{commit}`);
    } catch (error) {
      const said = String(error.stderr || error.message);
      if (!/couldn't find remote ref/i.test(said)) throw new Error(`could not fetch ${name} from origin: ${said.trim()}`);
      // Origin answered that the branch is gone, so its old tracking ref is stale and must not pass for the build.
      gone = true;
    }
  }
  const candidates = [`refs/remotes/origin/${name}`, `refs/heads/${name}`, name].slice(gone ? 1 : 0);
  for (const candidate of candidates) {
    const sha = tryGit(repo, 'rev-parse', '--verify', '--quiet', `${candidate}^{commit}`);
    if (sha) return sha;
  }
  throw new Error(`cannot find ${name}: not a branch on origin, a local branch or a revision`);
}

// Extract a commit's docs/ once; snapshots are keyed by commit, so they never go stale.
function snapshot(repo, sha) {
  const dir = path.join(repo, '.previews', sha);
  if (!fs.existsSync(path.join(dir, 'docs'))) {
    const partial = `${dir}.partial-${process.pid}`;
    fs.rmSync(partial, { recursive: true, force: true });
    fs.mkdirSync(partial, { recursive: true });
    if (!tryGit(repo, 'ls-tree', '-d', sha, 'docs')) throw new Error(`${sha.slice(0, 8)} has no docs/ to serve`);
    execFileSync('bash', ['-c', 'set -o pipefail; git archive "$1" docs | tar -x -C "$2"', 'archive', sha, partial],
      { cwd: repo, stdio: ['ignore', 'ignore', 'pipe'] });
    if (!fs.existsSync(path.join(partial, 'docs'))) throw new Error(`${sha.slice(0, 8)}: git archive wrote no docs/`);
    // Another preview of the same commit may have published first, and may be serving it: keep theirs.
    try {
      fs.renameSync(partial, dir);
    } catch (error) {
      if (!fs.existsSync(path.join(dir, 'docs'))) throw error;
    } finally {
      fs.rmSync(partial, { recursive: true, force: true });
    }
  }
  return path.join(dir, 'docs');
}

function loopback(address = '') {
  return /^(127\.\d+\.\d+\.\d+|::1|::ffff:127\.\d+\.\d+\.\d+)$/.test(address);
}

function commitInfo(repo, sha) {
  if (!sha) return { sha: '', short: 'live', subject: 'docs/ as rendered in this checkout', date: '' };
  const [subject, date] = git(repo, 'show', '-s', '--format=%s%x00%cI', sha).split('\0');
  return { sha, short: sha.slice(0, 8), subject, date };
}

// Map a request path to a file under root, or null. Pages serves docs/ at /resume/. A folder asked for without
// its trailing slash gives { redirect }, as Pages does, so the page's relative links resolve against the folder.
function locate(root, url) {
  let pathname;
  try { pathname = decodeURIComponent(new URL(url, 'http://x').pathname); } catch { return null; }
  if (!pathname.startsWith('/resume/')) return null;
  const inside = file => file === root || file.startsWith(root + path.sep);
  let file = path.resolve(root, '.' + pathname.slice('/resume'.length));
  if (!inside(file)) return null;
  try {
    // Follow symlinks before deciding: a link in a build's docs/ must not reach a file outside it.
    const real = fs.realpathSync(file);
    const top = fs.realpathSync(root);
    if (real !== top && !real.startsWith(top + path.sep)) return null;
    if (fs.statSync(real).isDirectory()) {
      if (!pathname.endsWith('/')) return { redirect: `${encodeURI(pathname)}/` };
      file = path.join(real, 'index.html');
      const page = fs.realpathSync(file);
      if (!page.startsWith(top + path.sep)) return null;
      return fs.statSync(page).isFile() ? page : null;
    }
    return fs.statSync(real).isFile() ? real : null;
  } catch { return null; }
}

// A render clears docs/ and writes it again, so a file can go at any point after it was found. That costs the
// one request, which the reload after the render repeats; it must not stop the preview.
function send(req, res, file, status, inject) {
  try {
    answer(req, res, file, status, inject);
  } catch (error) {
    if (res.headersSent) return res.destroy();
    res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '1' });
    res.end(`This file changed while it was being read (${error.code || error.message}). Reload the page.`);
  }
}

function stream(res, file, range) {
  fs.createReadStream(file, range).on('error', () => res.destroy()).pipe(res);
}

function answer(req, res, file, status, inject) {
  const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
  const headers = { 'Content-Type': type, 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes' };
  if (inject && type.startsWith('text/html')) {
    let html = fs.readFileSync(file, 'utf8');
    // Search the markup itself: lowercasing can change a string's length (İ) and shift the index.
    const at = [...html.matchAll(/<\/body\s*>/gi)].map(m => m.index).pop() ?? -1;
    html = at < 0 ? html + inject : html.slice(0, at) + inject + html.slice(at);
    const body = Buffer.from(html);
    res.writeHead(status, { ...headers, 'Content-Length': body.length });
    return res.end(req.method === 'HEAD' ? undefined : body);
  }
  const size = fs.statSync(file).size;
  const range = status === 200 && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (range && (range[1] || range[2])) {
    let start = range[1] === '' ? size - Number(range[2]) : Number(range[1]);
    let end = range[1] === '' || range[2] === '' ? size - 1 : Math.min(Number(range[2]), size - 1);
    start = Math.max(0, start);
    if (start > end || start >= size) {
      res.writeHead(416, { ...headers, 'Content-Range': `bytes */${size}` });
      return res.end();
    }
    res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 });
    if (req.method === 'HEAD') return res.end();
    return stream(res, file, { start, end });
  }
  res.writeHead(status, { ...headers, 'Content-Length': size });
  if (req.method === 'HEAD') return res.end();
  stream(res, file);
}

// One server per build, so absolute /resume/ links (the 404 page uses them) behave as on Pages.
function serveBuild(build, host, port, inject) {
  const clients = new Set();
  const server = http.createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store');   // every answer, redirects and errors included
    if (refuseHost(req, res)) return undefined;
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end(); }
    if (req.url === '/__preview/events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
      res.write(`data: ${build.version}\n\n`);
      clients.add(res);
      return req.on('close', () => clients.delete(res));
    }
    const pathname = req.url.split(/[?#]/)[0];
    if (pathname === '/' || pathname === '/resume') { res.writeHead(302, { Location: '/resume/' }); return res.end(); }
    const file = locate(build.root, req.url);
    if (file && file.redirect) {
      const query = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
      res.writeHead(301, { Location: file.redirect + query, 'Cache-Control': 'no-store' });
      return res.end();
    }
    const script = inject && reloader(build.version);
    if (file) return send(req, res, file, 200, script);
    // The 404 page goes through the same confinement as any other file: a linked 404.html cannot leave docs/.
    const missing = locate(build.root, '/resume/404.html');
    if (missing && !missing.redirect) return send(req, res, missing, 404, script);
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end('Not found');
  });
  build.notify = () => { for (const client of clients) client.write(`data: ${build.version}\n\n`); };
  build.server = server;
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => { build.port = server.address().port; resolve(build); });
  });
}

function escape(text) {
  return String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

// The width list always holds the width the frames are drawn at, so the select shows what is on screen.
function widths(width) {
  return [...new Set([320, 375, 768, 1024, 1280, 1440, width])].sort((a, b) => a - b);
}

function dashboard(builds, hostname, query, problems = []) {
  const page = (query.get('page') || '').replace(/^\/+/, '');
  const width = Math.round(Math.min(1920, Math.max(280, Number(query.get('width')) || 375)));
  const at = b => `http://${hostname}:${b.port}/resume/`;
  const rows = builds.map(b => `<tr><th scope="row"><a href="${escape(at(b) + page)}">${escape(b.label)}</a></th>` +
    `<td>${escape(b.base ? `into ${b.base} (at start)` : b.branch || '')}</td><td><code>${escape(b.info.short)}</code></td>` +
    `<td>${escape(b.info.subject)}</td><td>${escape(b.info.date.slice(0, 16).replace('T', ' '))}</td></tr>`).join('');
  const frames = page || query.has('width') ? builds.map(b => `<figure><figcaption>${escape(b.label)} ` +
    `<code>${escape(b.info.short)}</code></figcaption><iframe title="${escape(b.label)}" src="${escape(at(b) + page)}" ` +
    `style="width:${width}px" loading="lazy"></iframe></figure>`).join('') : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Preview builds</title><style>
:root{color-scheme:light dark;--bg:#f3f6f5;--paper:#fff;--ink:#10252a;--muted:#425154;--rule:#dce5e4;--accent:#0b575f}
@media (prefers-color-scheme:dark){:root{--bg:#0d262b;--paper:#071a1e;--ink:#e6edef;--muted:#b7c7c8;--rule:#1d3a40;--accent:#7cd1d9}}
body{font:15px/1.5 system-ui,sans-serif;margin:24px;color:var(--ink);background:var(--bg)}
@media (max-width:480px){body{margin:16px}}
.builds{overflow-x:auto;background:var(--paper);border:1px solid var(--rule)}
table{border-collapse:collapse;width:100%;min-width:40rem}th,td{text-align:left;padding:6px 10px;border-bottom:1px solid var(--rule);vertical-align:top;overflow-wrap:break-word}
thead th,td code,td:last-child{white-space:nowrap}thead th{color:var(--muted);font-weight:600}tbody tr:last-child>*{border-bottom:0}
th a{display:inline-flex;align-items:center;min-height:44px}
form{display:flex;flex-wrap:wrap;gap:10px;align-items:end;margin:20px 0}label{display:grid;gap:4px}
input,select,button{font:inherit;padding:8px 10px;min-height:44px;color:inherit;background:var(--paper);border:1px solid var(--muted);border-radius:4px}button{cursor:pointer}a{color:var(--accent)}code{font-size:13px}
.compare{display:flex;gap:16px;overflow-x:auto;align-items:start}figure{margin:0}figcaption{margin-bottom:6px}
.problem{margin:20px 0 0;padding:4px 14px;border:2px solid #b3261e;background:var(--paper)}@media (prefers-color-scheme:dark){.problem{border-color:#f2b8b5}}
iframe{height:80vh;border:1px solid var(--rule);background:#fff}:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
</style></head><body><h1>Preview builds</h1>
<p>Each build is served at <code>/resume/</code> on its own port, as GitHub Pages serves main. Refresh fetches the branches again.</p>
<div class="builds" role="region" aria-label="Builds" tabindex="0"><table><thead><tr><th scope="col">Build</th><th scope="col">Branch</th><th scope="col">Commit</th><th scope="col">Last commit</th><th scope="col">Committed</th></tr></thead><tbody>${rows}</tbody></table></div>
${problems.length ? `<div class="problem" role="alert"><p>The last refresh failed, so these builds still show their earlier commit:</p><ul>${problems.map(p => `<li>${escape(p)}</li>`).join('')}</ul></div>` : ''}
<form method="post" action="/refresh"><button>Refresh</button></form>
<form method="get" action="/"><label>Page <input name="page" value="${escape(page)}" placeholder="emergence.html"></label>
<label>Width <select name="width">${widths(width).map(w => `<option${w === width ? ' selected' : ''}>${w}</option>`).join('')}</select></label>
<button>Compare side by side</button></form><div class="compare">${frames}</div></body></html>`;
}

// The newest modification time and the file count under a folder: a render changes one or the other.
function newest(dir) {
  let latest = 0;
  let count = 0;
  const walk = folder => {
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
      const full = path.join(folder, entry.name);
      if (entry.isDirectory()) walk(full);
      else { count += 1; latest = Math.max(latest, fs.statSync(full).mtimeMs); }
    }
  };
  try { walk(dir); } catch { /* a render can remove files mid-walk; the next poll sees the result */ }
  return `${latest}:${count}`;
}

async function startPreview({ repo, requests = ['.'], host = '127.0.0.1', port = 4300, fetch = true, exact = false,
  prs = () => { throw new Error('pull requests need gh'); }, log = () => {} }) {
  const builds = [];
  for (const request of requests) {
    const build = describe(repo, request, prs);
    build.sha = resolve(repo, build, fetch);
    build.root = build.sha ? snapshot(repo, build.sha) : path.join(repo, 'docs');
    build.info = commitInfo(repo, build.sha);
    build.version = build.sha || String(Date.now());
    builds.push(build);
  }
  const inject = !exact;
  for (const [i, build] of builds.entries()) await serveBuild(build, host, port ? port + 1 + i : 0, inject);

  const watchers = [];
  for (const build of builds.filter(b => !b.sha)) {
    let timer;
    const changed = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { build.version = String(Date.now()); build.notify(); }, 250);
    };
    try {
      let watcher = fs.watch(build.root, { recursive: true }, changed);
      // A new folder can reuse the old one's inode number, so its creation time counts too.
      const identity = stat => `${stat.ino}:${stat.birthtimeMs}`;
      let folder = identity(fs.statSync(build.root));
      // A watcher stays with the folder it opened. If a render replaces docs/ itself, watch the new one.
      const check = setInterval(() => {
        const now = fs.statSync(build.root, { throwIfNoEntry: false });
        if (!now || identity(now) === folder) return;
        try {
          const next = fs.watch(build.root, { recursive: true }, changed);
          watcher.close();
          watcher = next;
          folder = identity(now);
          changed();
        } catch { /* gone again; the next check tries once more */ }
      }, 1000);
      watchers.push({ close: () => { clearInterval(check); watcher.close(); } });
    } catch (error) {
      // Node before 20 cannot watch a folder tree on Linux; compare the tree's newest change once a second instead.
      log(`watching ${build.root} by polling (${error.code || error.message})`);
      let last = newest(build.root);
      const poll = setInterval(() => { const now = newest(build.root); if (now !== last) { last = now; changed(); } }, 1000);
      watchers.push({ close: () => clearInterval(poll) });
    }
  }

  // Each build refreshes on its own, so one failure leaves the others current; failures are kept for the dashboard.
  const problems = [];
  async function refresh() {
    problems.length = 0;
    for (const build of builds.filter(b => b.sha)) {
      try {
        const sha = resolve(repo, build, fetch);
        if (sha === build.sha) continue;
        // Prepare everything first, so a failure leaves the served build, its label and its viewers as they were.
        const root = snapshot(repo, sha), info = commitInfo(repo, sha);
        build.root = root;
        build.sha = build.version = sha;
        build.info = info;
        build.notify();
        log(`${build.label} is now ${sha.slice(0, 8)}`);
      } catch (error) {
        problems.push(`${build.label}: ${error.message.split('\n')[0]}`);
        log(`refresh failed for ${build.label}: ${error.message}`);
      }
    }
    if (problems.length) throw new Error(problems.join('; '));
  }

  const board = http.createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (refuseHost(req, res)) return undefined;
    let url;
    try { url = new URL(req.url, 'http://x'); } catch { res.writeHead(400); return res.end(); }
    if (req.method === 'POST' && url.pathname === '/refresh') {
      // A form on this dashboard posts here; refuse a page from another origin that tries to.
      const origin = req.headers.origin;
      if (origin && origin !== `http://${req.headers.host}`) { res.writeHead(403); return res.end(); }
      // Phones on the network may watch the builds, but only the machine running the preview moves them.
      if (!loopback(req.socket.remoteAddress)) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Refresh is available on the machine running the preview.');
      }
      try { await refresh(); } catch { /* listed on the dashboard the redirect opens */ }
      res.writeHead(303, { Location: '/' });
      return res.end();
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD, POST' }); return res.end(); }
    if (url.pathname !== '/') { res.writeHead(404); return res.end(); }
    const hostname = (req.headers.host || 'localhost').replace(/:\d+$/, '');
    const body = Buffer.from(dashboard(builds, hostname, url.searchParams, problems));
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Length': body.length });
    res.end(req.method === 'HEAD' ? undefined : body);
  });
  await new Promise((resolve, reject) => { board.once('error', reject); board.listen(port, host, resolve); });

  return {
    builds, refresh,
    port: board.address().port,
    close: () => Promise.all([board, ...builds.map(b => b.server)].map(s => new Promise(r => {
      if (s.closeAllConnections) s.closeAllConnections();
      s.close(r);
    }))).then(() => watchers.forEach(w => w.close())),
  };
}

// gh api gives a pull request's head and base; the repository comes from origin's URL.
function ghPulls(repo) {
  const remote = git(repo, 'remote', 'get-url', 'origin');
  const slug = (/(?:github\.com[:/]|\/git\/)([^/]+\/[^/]+?)(?:\.git)?\/?$/.exec(remote) || [])[1];
  if (!slug) throw new Error(`cannot tell the GitHub repository from origin (${remote})`);
  const api = route => JSON.parse(execFileSync('gh', ['api', route], { cwd: repo, encoding: 'utf8' }));
  const shape = p => ({ number: p.number, title: p.title, head: p.head.ref, base: p.base.ref });
  return {
    one: number => shape(api(`repos/${slug}/pulls/${number}`)),
    open: () => {
      const all = [];
      for (let page = 1; ; page++) {
        const batch = api(`repos/${slug}/pulls?state=open&per_page=100&page=${page}`);
        all.push(...batch);
        if (batch.length < 100) break;
      }
      return all.map(shape).sort((a, b) => a.number - b.number);
    },
  };
}

async function main(argv) {
  const repo = git(process.cwd(), 'rev-parse', '--show-toplevel');
  const options = { repo, requests: [], log: message => console.log(message) };
  let all = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--prs') all = true;
    else if (arg === '--host') options.host = argv[++i];
    else if (arg === '--port') options.port = Number(argv[++i]);
    else if (arg === '--no-fetch') options.fetch = false;
    else if (arg === '--exact') options.exact = true;
    else if (arg === '-h' || arg === '--help') {
      console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 22).map(l => l.replace(/^\/\/ ?/, '')).join('\n'));
      return;
    } else if (arg.startsWith('--')) throw new Error(`unknown option ${arg} (see --help)`);
    else options.requests.push(arg);
  }
  let pulls;
  const github = () => (pulls = pulls || ghPulls(repo));
  options.prs = number => github().one(number);
  if (all) {
    const open = github().open();
    options.requests.push('main', ...open.map(p => `#${p.number}`));
    const byNumber = new Map(open.map(p => [p.number, p]));
    options.prs = number => byNumber.get(number) || github().one(number);
  }
  if (!options.requests.length) options.requests.push('.');
  const preview = await startPreview(options);
  const host = options.host || '127.0.0.1';
  const shown = host === '0.0.0.0' || host === '::' ? 'localhost' : urlHost(host);
  console.log(`Dashboard: http://${shown}:${preview.port}/`);
  for (const b of preview.builds) console.log(`  ${b.label} (${b.info.short}): http://${shown}:${b.port}/resume/`);
  if (shown === 'localhost' && host !== '127.0.0.1') {
    for (const list of Object.values(os.networkInterfaces())) for (const i of list || []) {
      if (i.family === 'IPv4' && !i.internal) console.log(`  on this network: http://${i.address}:${preview.port}/`);
    }
    console.log('Anyone on this network can open these builds while the preview runs.');
  }
  if (preview.builds.some(b => !b.sha)) console.log('The working tree reloads in open tabs after each render.');
  console.log('Ctrl-C stops the preview.');
}

if (require.main === module) {
  main(process.argv.slice(2)).catch(error => { console.error(`preview: ${error.message}`); process.exit(1); });
}

module.exports = { startPreview, locate, ghPulls, loopback, knownHost, urlHost };
