// The branch preview server (scripts/hillclimb/preview.cjs): builds served at /resume/ as on GitHub Pages.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { startPreview, ghPulls, loopback, knownHost, urlHost } = require("../../scripts/hillclimb/preview.cjs");
const net = require("node:net");

function repository(t) {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), "preview-"));
  t.after(() => fs.rmSync(repo, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", args, { cwd: repo, encoding: "utf8" }).trim();
  const write = (file, text) => {
    fs.mkdirSync(path.dirname(path.join(repo, file)), { recursive: true });
    fs.writeFileSync(path.join(repo, file), text);
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "preview@example.invalid");
  git("config", "user.name", "Preview test");
  write("docs/index.html", "<html><body><h1>main</h1></body></html>");
  write("docs/404.html", "<html><body>missing</body></html>");
  write("docs/take.mp4", "0123456789");
  write("secret.txt", "outside docs");
  git("add", "-A");
  git("commit", "-q", "-m", "Main build");
  git("switch", "-q", "-c", "staging");
  write("docs/index.html", "<html><body><h1>staging</h1></body></html>");
  git("commit", "-q", "-am", "Staging build");
  git("switch", "-q", "main");
  return { repo, git, write };
}

async function get(url, headers = {}) {
  const res = await fetch(url, { headers, redirect: "manual" });
  return { status: res.status, headers: res.headers, body: await res.text() };
}

test("each branch is served at /resume/ from its own commit, beside the dashboard", async (t) => {
  const { repo, git, write } = repository(t);
  const preview = await startPreview({ repo, requests: ["main", "staging", "."], port: 0, fetch: false });
  t.after(() => preview.close());
  const [main, staging, live] = preview.builds.map((b) => `http://127.0.0.1:${b.port}/resume/`);

  const page = await get(main);
  assert.equal(page.status, 200);
  assert.match(page.body, /<h1>main<\/h1>/);
  assert.equal(page.headers.get("cache-control"), "no-store");
  assert.match((await get(staging)).body, /<h1>staging<\/h1>/);
  const root = await get(main.replace("/resume/", "/"));
  assert.equal(root.headers.get("location"), "/resume/");
  // Redirects and refusals are never cached either, on the builds and on the dashboard.
  assert.equal(root.headers.get("cache-control"), "no-store");
  assert.equal((await fetch(main, { method: "POST" })).headers.get("cache-control"), "no-store");
  for (const reply of [await get(`http://127.0.0.1:${preview.port}/elsewhere`), await fetch(`http://127.0.0.1:${preview.port}/`, { method: "PUT" })]) {
    assert.equal(reply.headers.get("cache-control"), "no-store");
  }

  // Missing pages get Pages' 404 page with a 404 status; nothing outside docs/ is reachable.
  const missing = await get(main + "nowhere.html");
  assert.equal(missing.status, 404);
  assert.match(missing.body, /missing/);
  assert.equal((await get(main + "%2e%2e/secret.txt")).status, 404);
  assert.equal((await get(main + "..%2fsecret.txt")).status, 404);

  // Range requests are honoured, as Safari needs before it plays a video.
  const part = await get(main + "take.mp4", { Range: "bytes=2-5" });
  assert.equal(part.status, 206);
  assert.equal(part.headers.get("content-range"), "bytes 2-5/10");
  assert.equal(part.body, "2345");
  assert.equal((await get(main + "take.mp4", { Range: "bytes=-3" })).body, "789");
  assert.equal((await get(main + "take.mp4", { Range: "bytes=20-" })).status, 416);

  // HTML gets a reload hook; other files are byte for byte.
  assert.match(page.body, /preview reload/);
  assert.equal((await get(main + "take.mp4")).body, "0123456789");

  // The dashboard names every build and its commit, and lays builds side by side for comparison.
  const board = await get(`http://127.0.0.1:${preview.port}/?page=index.html&width=375`);
  for (const build of preview.builds) assert.ok(board.body.includes(build.info.short), build.label);
  assert.equal((board.body.match(/<iframe /g) || []).length, 3);
  assert.match(board.body, /style="width:375px"/);
  // The select names the width the frames are drawn at, even one that is not in its usual list.
  const odd = (await get(`http://127.0.0.1:${preview.port}/?width=400`)).body;
  assert.match(odd, /style="width:400px"/);
  assert.match(odd, /<option selected>400<\/option>/);
  assert.equal((odd.match(/ selected>/g) || []).length, 1);
  // The table scrolls inside its own region on a phone, and the page follows the reader's colour scheme.
  assert.match(board.body, /<div class="builds" role="region" aria-label="Builds" tabindex="0"><table>/);
  assert.match(board.body, /color-scheme:light dark/);
  assert.match(board.body, /@media \(prefers-color-scheme:dark\)/);

  // The working tree is served live from docs/.
  write("docs/index.html", "<html><body><h1>edited</h1></body></html>");
  assert.match((await get(live)).body, /<h1>edited<\/h1>/);
  git("checkout", "--", "docs/index.html");
});

test("refresh swaps a branch's new commit in on the same port; --exact serves committed bytes", async (t) => {
  const { repo, git, write } = repository(t);
  const preview = await startPreview({ repo, requests: ["staging"], port: 0, fetch: false, exact: true });
  t.after(() => preview.close());
  const url = `http://127.0.0.1:${preview.builds[0].port}/resume/`;
  const before = await get(url);
  assert.equal(before.body, "<html><body><h1>staging</h1></body></html>");

  git("switch", "-q", "staging");
  write("docs/index.html", "<html><body><h1>staging fixed</h1></body></html>");
  git("commit", "-q", "-am", "Fix staging");
  git("switch", "-q", "main");
  // The dashboard refuses a refresh posted from another site.
  const board = `http://127.0.0.1:${preview.port}/refresh`;
  assert.equal((await fetch(board, { method: "POST", headers: { Origin: "https://elsewhere.example" } })).status, 403);
  assert.match((await get(url)).body, /<h1>staging<\/h1>/);
  assert.equal((await fetch(board, { method: "POST", redirect: "manual" })).status, 303);
  assert.equal((await get(url)).body, "<html><body><h1>staging fixed</h1></body></html>");
  assert.equal(preview.builds[0].info.subject, "Fix staging");
});

test("a revision without docs/ is refused with a clear message", async (t) => {
  const { repo, git } = repository(t);
  git("switch", "-q", "--orphan", "bare");
  fs.writeFileSync(path.join(repo, "README"), "no site");
  git("add", "README");
  git("commit", "-q", "-m", "No site");
  await assert.rejects(startPreview({ repo, requests: ["bare"], port: 0, fetch: false }), /has no docs\/ to serve/);
  await assert.rejects(startPreview({ repo, requests: ["no-such-branch"], port: 0, fetch: false }), /cannot find no-such-branch/);
});

test("open tabs of the working tree hear about a new render", async (t) => {
  const { repo, write } = repository(t);
  const preview = await startPreview({ repo, requests: ["."], port: 0, fetch: false });
  t.after(() => preview.close());
  const controller = new AbortController();
  t.after(() => controller.abort());
  const res = await fetch(`http://127.0.0.1:${preview.builds[0].port}/__preview/events`, { signal: controller.signal });
  assert.equal(res.headers.get("content-type"), "text/event-stream");
  const reader = res.body.getReader();
  const first = new TextDecoder().decode((await reader.read()).value);
  write("docs/index.html", "<html><body><h1>rendered again</h1></body></html>");
  const next = new TextDecoder().decode((await reader.read()).value);
  assert.match(first, /^data: \d+/);
  assert.match(next, /^data: \d+/);
  assert.notEqual(next, first);
});

test("hc.sh preview --prs serves main and every open pull request that gh lists", async (t) => {
  const { repo, git } = repository(t);
  // hc.sh runs from the repository it is called in, so give the scratch repository the real scripts.
  const tools = path.join(repo, "scripts", "hillclimb");
  fs.mkdirSync(tools, { recursive: true });
  for (const file of ["hc.sh", "preview.cjs"]) {
    fs.copyFileSync(path.join(__dirname, "..", "..", "scripts", "hillclimb", file), path.join(tools, file));
  }
  git("remote", "add", "origin", "https://github.com/example/site.git");
  git("update-ref", "refs/preview/pull/7", git("rev-parse", "staging"));

  // A stand-in gh that answers the two calls --prs makes and records what it was asked.
  const bin = fs.mkdtempSync(path.join(os.tmpdir(), "preview-gh-"));
  t.after(() => fs.rmSync(bin, { recursive: true, force: true }));
  const calls = path.join(bin, "calls");
  const pull = { number: 7, title: "Staging work", head: { ref: "staging" }, base: { ref: "main" } };
  fs.writeFileSync(path.join(bin, "gh"), [
    "#!/bin/sh",
    `echo "$*" >> '${calls}'`,
    'case "$2" in',
    `  repos/example/site/pulls\\?*) echo '${JSON.stringify([pull])}' ;;`,
    `  repos/example/site/pulls/7) echo '${JSON.stringify(pull)}' ;;`,
    "  *) echo \"unexpected gh $*\" >&2; exit 1 ;;",
    "esac",
  ].join("\n"), { mode: 0o755 });

  const { spawn } = require("node:child_process");
  const child = spawn("bash", ["scripts/hillclimb/hc.sh", "preview", "--prs", "--no-fetch", "--port", "0"], {
    cwd: repo, env: { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}` },
  });
  t.after(() => child.kill());
  let out = "";
  let err = "";
  child.stderr.on("data", (d) => { err += d; });
  await new Promise((resolve, reject) => {
    child.stdout.on("data", (d) => { out += d; if (out.includes("Ctrl-C")) resolve(); });
    child.on("exit", (code) => reject(new Error(`hc.sh preview exited ${code}: ${err}`)));
  });

  const url = (label) => new RegExp(`^  ${label} \\([0-9a-f]{8}\\): (http://\\S+)$`, "m").exec(out)?.[1];
  assert.ok(url("main"), out);
  assert.ok(url("#7 Staging work"), out);
  assert.match((await get(url("main"))).body, /<h1>main<\/h1>/);
  assert.match((await get(url("#7 Staging work"))).body, /<h1>staging<\/h1>/);
  const board = (await get(/^Dashboard: (\S+)$/m.exec(out)[1])).body;
  assert.match(board, /#7 Staging work/);
  assert.match(board, /into main/);
  assert.deepEqual(fs.readFileSync(calls, "utf8").trim().split("\n"), ["api repos/example/site/pulls?state=open&per_page=100&page=1"]);
});

test("symlinks cannot reach outside docs/, and folders redirect to their trailing slash as on Pages", async (t) => {
  const { repo, git, write } = repository(t);
  fs.symlinkSync("../secret.txt", path.join(repo, "docs", "leak.txt"));
  fs.symlinkSync(path.join(repo, "secret.txt"), path.join(repo, "docs", "absolute.txt"));
  fs.symlinkSync("..", path.join(repo, "docs", "up"));
  write("docs/projects/index.html", "<html><body><h1>projects</h1></body></html>");
  git("add", "-A");
  git("commit", "-q", "-m", "Links");
  const preview = await startPreview({ repo, requests: ["main", "."], port: 0, fetch: false });
  t.after(() => preview.close());
  for (const build of preview.builds) {
    const base = `http://127.0.0.1:${build.port}/resume/`;
    for (const leak of ["leak.txt", "absolute.txt", "up/secret.txt", "up/"]) {
      const res = await get(base + leak);
      assert.doesNotMatch(res.body, /outside docs/, `${build.label} ${leak}`);
      // The working tree has the links themselves. A snapshot has what tar made of them: some tars keep a link
      // that leaves the folder, others save it as a file holding the link's text.
      if (!build.sha) assert.equal(res.status, 404, `${build.label} ${leak}`);
    }
    const bare = await get(base + "projects?view=1");
    assert.equal(bare.status, 301);
    assert.equal(bare.headers.get("location"), "/resume/projects/?view=1");
    assert.match((await get(base + "projects/")).body, /<h1>projects<\/h1>/);
  }
});

test("only the machine running the preview can refresh it, and a malformed request is refused, not fatal", async (t) => {
  for (const address of ["127.0.0.1", "127.8.0.1", "::1", "::ffff:127.0.0.1"]) assert.ok(loopback(address), address);
  for (const address of ["192.168.1.20", "10.0.0.5", "::ffff:192.168.1.20", "fe80::1", "", undefined]) assert.ok(!loopback(address), String(address));
  const { repo } = repository(t);
  const preview = await startPreview({ repo, requests: ["main"], port: 0, fetch: false });
  t.after(() => preview.close());
  const reply = await new Promise((resolve, reject) => {
    const socket = net.connect(preview.port, "127.0.0.1", () => socket.write("GET // HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n"));
    let text = "";
    socket.on("data", (d) => { text += d; });
    socket.on("end", () => resolve(text));
    socket.on("error", reject);
  });
  assert.match(reply, /^HTTP\/1\.1 (400|404)/);
  assert.equal((await get(`http://127.0.0.1:${preview.port}/`)).status, 200);
});

test("a linked 404 page cannot serve a file from outside docs/", async (t) => {
  const { repo, git } = repository(t);
  fs.rmSync(path.join(repo, "docs", "404.html"));
  fs.symlinkSync(path.join(repo, "secret.txt"), path.join(repo, "docs", "404.html"));
  git("add", "-A");
  git("commit", "-q", "-m", "Linked 404");
  const preview = await startPreview({ repo, requests: ["main", "."], port: 0, fetch: false });
  t.after(() => preview.close());
  for (const build of preview.builds) {
    const res = await get(`http://127.0.0.1:${build.port}/resume/no-such-page`);
    assert.equal(res.status, 404, build.label);
    assert.doesNotMatch(res.body, /outside docs/, build.label);
  }
});

test("a branch deleted on origin is served from the local branch, not its stale tracking ref", async (t) => {
  const { repo, git, write } = repository(t);
  const remote = fs.mkdtempSync(path.join(os.tmpdir(), "preview-origin-"));
  t.after(() => fs.rmSync(remote, { recursive: true, force: true }));
  execFileSync("git", ["clone", "-q", "--bare", repo, path.join(remote, "site.git")]);
  git("remote", "add", "origin", path.join(remote, "site.git"));
  git("fetch", "-q", "origin");
  const stale = git("rev-parse", "origin/staging");
  git("switch", "-q", "staging");
  write("docs/index.html", "<html><body><h1>staging, later</h1></body></html>");
  git("commit", "-q", "-am", "Later staging build");
  git("switch", "-q", "main");
  execFileSync("git", ["branch", "-q", "-D", "staging"], { cwd: path.join(remote, "site.git") });
  const preview = await startPreview({ repo, requests: ["staging"], port: 0 });
  t.after(() => preview.close());
  assert.notEqual(preview.builds[0].sha, stale);
  assert.equal(preview.builds[0].sha, git("rev-parse", "staging"));
});

test("the reload script lands before </body> whatever the page's characters", async (t) => {
  const { repo, write } = repository(t);
  write("docs/dotted.html", "<html><body><p>İİİİ</p></BODY ></html>");
  const preview = await startPreview({ repo, requests: ["."], port: 0, fetch: false });
  t.after(() => preview.close());
  const page = (await get(`http://127.0.0.1:${preview.builds[0].port}/resume/dotted.html`)).body;
  assert.match(page, /^<html><body><p>İİİİ<\/p><script>\/\* preview reload \*\/.*<\/script><\/BODY ><\/html>$/);
});

test("a failed fetch is an error, not the last commit that was fetched; refresh failures reach the dashboard", async (t) => {
  const { repo, git } = repository(t);
  const remote = fs.mkdtempSync(path.join(os.tmpdir(), "preview-origin-"));
  t.after(() => fs.rmSync(remote, { recursive: true, force: true }));
  execFileSync("git", ["clone", "-q", "--bare", repo, path.join(remote, "site.git")]);
  git("remote", "add", "origin", path.join(remote, "site.git"));
  git("branch", "local-only", "staging");

  // A branch origin lacks falls back to the local branch; one origin has is fetched.
  const preview = await startPreview({ repo, requests: ["staging", "local-only"], port: 0 });
  t.after(() => preview.close());
  assert.equal(preview.builds[1].sha, git("rev-parse", "local-only"));
  const board = `http://127.0.0.1:${preview.port}/`;
  assert.doesNotMatch((await get(board)).body, /role="alert"/);

  // With origin unreachable, the old origin/staging must not pass for the pushed build.
  fs.renameSync(path.join(remote, "site.git"), path.join(remote, "moved.git"));
  await assert.rejects(startPreview({ repo, requests: ["staging"], port: 0 }), /could not fetch staging from origin/);
  assert.equal((await fetch(board + "refresh", { method: "POST", redirect: "manual" })).status, 303);
  const failed = (await get(board)).body;
  assert.match(failed, /<div class="problem" role="alert">/);
  assert.match(failed, /<li>staging: could not fetch staging from origin/);
  // Without origin there is no telling whether local-only is still local only, so it is reported too.
  assert.match(failed, /<li>local-only: could not fetch local-only from origin/);
  assert.equal(preview.builds[0].sha, git("rev-parse", "staging"));

  fs.renameSync(path.join(remote, "moved.git"), path.join(remote, "site.git"));
  await fetch(board + "refresh", { method: "POST", redirect: "manual" });
  assert.doesNotMatch((await get(board)).body, /role="alert"/);
});

test("--prs reads every page of open pull requests and keeps dots in the repository name", (t) => {
  const { repo, git } = repository(t);
  git("remote", "add", "origin", "git@github.com:example/my.site.git");
  const bin = fs.mkdtempSync(path.join(os.tmpdir(), "preview-gh-"));
  t.after(() => fs.rmSync(bin, { recursive: true, force: true }));
  const pull = (n) => ({ number: n, title: `Pull ${n}`, head: { ref: `b${n}` }, base: { ref: "main" } });
  fs.writeFileSync(path.join(bin, "first.json"), JSON.stringify(Array.from({ length: 100 }, (_, i) => pull(200 - i))));
  fs.writeFileSync(path.join(bin, "second.json"), JSON.stringify([pull(3)]));
  fs.writeFileSync(path.join(bin, "gh"), [
    "#!/bin/sh",
    'case "$2" in',
    `  "repos/example/my.site/pulls?state=open&per_page=100&page=1") cat '${bin}/first.json' ;;`,
    `  "repos/example/my.site/pulls?state=open&per_page=100&page=2") cat '${bin}/second.json' ;;`,
    "  *) echo \"unexpected gh $*\" >&2; exit 1 ;;",
    "esac",
  ].join("\n"), { mode: 0o755 });
  const saved = process.env.PATH;
  process.env.PATH = `${bin}${path.delimiter}${saved}`;
  t.after(() => { process.env.PATH = saved; });
  const open = ghPulls(repo).open();
  assert.equal(open.length, 101);
  assert.deepEqual(open[0], { number: 3, title: "Pull 3", head: "b3", base: "main" });
  assert.equal(open.at(-1).number, 200);
});

test("live reload still works where a folder tree cannot be watched (Node before 20 on Linux)", async (t) => {
  const { repo, write } = repository(t);
  t.mock.method(fs, "watch", () => { throw Object.assign(new Error("no recursive watch"), { code: "ERR_FEATURE_UNAVAILABLE_ON_PLATFORM" }); });
  const logged = [];
  const preview = await startPreview({ repo, requests: ["."], port: 0, fetch: false, log: (m) => logged.push(m) });
  t.after(() => preview.close());
  assert.match(logged.join("\n"), /by polling \(ERR_FEATURE_UNAVAILABLE_ON_PLATFORM\)/);
  const controller = new AbortController();
  t.after(() => controller.abort());
  const res = await fetch(`http://127.0.0.1:${preview.builds[0].port}/__preview/events`, { signal: controller.signal });
  const reader = res.body.getReader();
  const first = new TextDecoder().decode((await reader.read()).value);
  write("docs/projects/new.html", "<html><body>new page in a subfolder</body></html>");
  const next = new TextDecoder().decode((await reader.read()).value);
  assert.notEqual(next, first);
});

test("a refresh that fails after extracting the new commit leaves the old build, label and viewers as they were", async (t) => {
  const { repo, git, write } = repository(t);
  const preview = await startPreview({ repo, requests: ["staging"], port: 0, fetch: false, exact: true });
  t.after(() => preview.close());
  const build = preview.builds[0];
  const url = `http://127.0.0.1:${build.port}/resume/`;
  const before = { sha: build.sha, root: build.root, subject: build.info.subject };
  let notified = 0;
  const notify = build.notify;
  build.notify = () => { notified++; notify(); };

  git("switch", "-q", "staging");
  write("docs/index.html", "<html><body><h1>staging fixed</h1></body></html>");
  git("commit", "-q", "-am", "Fix staging");
  git("switch", "-q", "main");

  // A git that can archive the new commit but cannot describe it: the failure comes after the snapshot exists.
  const bin = fs.mkdtempSync(path.join(os.tmpdir(), "preview-git-"));
  t.after(() => fs.rmSync(bin, { recursive: true, force: true }));
  const real = execFileSync("bash", ["-c", "command -v git"], { encoding: "utf8" }).trim();
  fs.writeFileSync(path.join(bin, "git"), `#!/bin/sh\n[ "$1" = show ] && { echo "show refused" >&2; exit 1; }\nexec "${real}" "$@"\n`, { mode: 0o755 });
  const PATH = process.env.PATH;
  process.env.PATH = `${bin}${path.delimiter}${PATH}`;
  try {
    await assert.rejects(preview.refresh(), /staging/);
  } finally {
    process.env.PATH = PATH;
  }
  assert.ok(fs.existsSync(path.join(repo, ".previews", git("rev-parse", "staging"), "docs")), "the new snapshot was extracted");
  assert.deepEqual({ sha: build.sha, root: build.root, subject: build.info.subject }, before);
  assert.equal(notified, 0);
  assert.match((await get(url)).body, /<h1>staging<\/h1>/);

  // Once git works again, the same commit is swapped in rather than skipped as already current.
  await preview.refresh();
  assert.equal(build.sha, git("rev-parse", "staging"));
  assert.equal(build.info.subject, "Fix staging");
  assert.equal(notified, 1);
  assert.match((await get(url)).body, /<h1>staging fixed<\/h1>/);
});

test("a preview that loses the race to publish a snapshot keeps the winner's copy, which may be serving", async (t) => {
  const { repo, git } = repository(t);
  const sha = git("rev-parse", "staging");
  const dir = path.join(repo, ".previews", sha);
  // Another preview of the same commit publishes between this one's check and its rename.
  const rename = fs.renameSync;
  t.after(() => { fs.renameSync = rename; });
  fs.renameSync = (from, to) => {
    if (to === dir) {
      fs.mkdirSync(path.join(dir, "docs"), { recursive: true });
      fs.writeFileSync(path.join(dir, "docs", "index.html"), "<html><body><h1>theirs</h1></body></html>");
    }
    return rename(from, to);
  };
  const preview = await startPreview({ repo, requests: ["staging"], port: 0, fetch: false, exact: true });
  t.after(() => preview.close());
  fs.renameSync = rename;
  assert.equal(preview.builds[0].root, path.join(dir, "docs"));
  assert.equal((await get(`http://127.0.0.1:${preview.builds[0].port}/resume/`)).body, "<html><body><h1>theirs</h1></body></html>");
  assert.deepEqual(fs.readdirSync(path.join(repo, ".previews")), [sha], "no partial copy is left behind");
});

test("a file that a render removes while it is being served ends that request, not the preview", async (t) => {
  const { repo } = repository(t);
  const preview = await startPreview({ repo, requests: ["."], port: 0, fetch: false });
  t.after(() => preview.close());
  const live = `http://127.0.0.1:${preview.builds[0].port}/resume/`;
  const film = fs.realpathSync(path.join(repo, "docs/take.mp4")), open = fs.createReadStream, stat = fs.statSync;
  t.after(() => { fs.createReadStream = open; fs.statSync = stat; });
  // Quarto clears docs/ between the size check and the read …
  fs.createReadStream = (file, ...rest) => open(`${file}.gone`, ...rest);
  await assert.rejects(get(live + "take.mp4"));
  await assert.rejects(get(live + "take.mp4", { range: "bytes=0-3" }));
  fs.createReadStream = open;
  // … or between finding the file and the size check.
  let calls = 0;   // finding the file asks twice
  fs.statSync = (file, ...rest) => {
    if (file === film && ++calls === 3) throw Object.assign(new Error("gone"), { code: "ENOENT" });
    return stat(file, ...rest);
  };
  assert.equal((await get(live + "take.mp4")).status, 503);
  fs.statSync = stat;
  assert.equal((await get(live + "take.mp4")).body, "0123456789");
});

// Read server-sent events until one satisfies the check; fails if none does in time.
async function eventUntil(t, url, check, ms = 5000) {
  const controller = new AbortController();
  t.after(() => controller.abort());
  const reader = (await fetch(url, { signal: controller.signal })).body.getReader();
  return {
    next: async () => {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        const timer = new Promise((resolve) => setTimeout(() => resolve(null), end - Date.now()).unref());
        const chunk = await Promise.race([reader.read(), timer]);
        if (!chunk) break;
        const text = new TextDecoder().decode(chunk.value);
        if (check(text)) return text;
      }
      return assert.fail("no matching event in time");
    },
  };
}

test("a page served before a refresh reloads when it subscribes after it", async (t) => {
  const { repo, git, write } = repository(t);
  const preview = await startPreview({ repo, requests: ["main"], port: 0, fetch: false });
  t.after(() => preview.close());
  const base = `http://127.0.0.1:${preview.builds[0].port}`;
  const page = (await get(`${base}/resume/`)).body;
  const script = /<script>\/\* preview reload \*\/(.*)<\/script>/.exec(page)[1];
  write("docs/index.html", "<html><body><h1>newer</h1></body></html>");
  git("commit", "-q", "-am", "Newer build");
  await preview.refresh();
  const events = await eventUntil(t, `${base}/__preview/events`, () => true);
  const first = /data: (\S+)/.exec(await events.next())[1];
  let reloads = 0;
  let source;
  new Function("EventSource", "location", script)(function EventSource() { source = this; }, { reload: () => { reloads += 1; } });
  source.onmessage({ data: first });
  assert.equal(reloads, 1, "the first event names another version than the page's own");
  source.onmessage({ data: first });
  assert.equal(reloads, 1, "the same version never reloads twice");
});

test("live reload follows docs/ when a render replaces the folder itself", async (t) => {
  const { repo, write } = repository(t);
  const preview = await startPreview({ repo, requests: ["."], port: 0, fetch: false });
  t.after(() => preview.close());
  let version = "";
  const events = await eventUntil(t, `http://127.0.0.1:${preview.builds[0].port}/__preview/events`, (text) => {
    const changed = text !== version;
    version = text;
    return changed;
  });
  await events.next();
  fs.rmSync(path.join(repo, "docs"), { recursive: true });
  write("docs/index.html", "<html><body>replaced</body></html>");
  await events.next();
  // Let the watcher settle on the new folder, then change a file in it.
  await new Promise((resolve) => setTimeout(resolve, 2500));
  const before = preview.builds[0].version;
  write("docs/index.html", "<html><body>changed again</body></html>");
  await new Promise((resolve) => setTimeout(resolve, 800));
  assert.notEqual(preview.builds[0].version, before);
});

test("a request under another site's name is refused by the builds and the dashboard", async (t) => {
  const { repo } = repository(t);
  const preview = await startPreview({ repo, requests: ["main"], port: 0, fetch: false });
  t.after(() => preview.close());
  // fetch() will not set Host, so speak HTTP directly.
  const status = (port, host, method = "GET", target = "/resume/") => new Promise((resolve, reject) => {
    const socket = net.connect(port, "127.0.0.1", () => socket.write(`${method} ${target} HTTP/1.1\r\nHost: ${host}\r\nConnection: close\r\n\r\n`));
    let reply = "";
    socket.on("data", (data) => { reply += data; }).on("end", () => resolve(Number(reply.split(" ")[1]))).on("error", reject);
  });
  const { port } = preview.builds[0];
  assert.equal(await status(port, "outside.example"), 421);
  assert.equal(await status(preview.port, "outside.example:4300", "POST", "/refresh"), 421);
  assert.equal(await status(port, `localhost:${port}`), 200);
  assert.equal(await status(port, `[::1]:${port}`), 200);
  assert.equal(await status(port, `192.168.1.20:${port}`), 200);
  assert.equal(knownHost(`${os.hostname()}:4300`), true);
  assert.equal(knownHost(""), false);
});

test("a branch named pr/7 and pull request 7 keep separate refs", async (t) => {
  const { repo, git, write } = repository(t);
  const origin = fs.mkdtempSync(path.join(os.tmpdir(), "preview-origin-"));
  t.after(() => fs.rmSync(origin, { recursive: true, force: true }));
  execFileSync("git", ["init", "-q", "--bare", origin]);
  git("remote", "add", "origin", origin);
  git("switch", "-q", "-c", "pr/7", "main");
  write("docs/index.html", "<html><body><h1>branch</h1></body></html>");
  git("commit", "-q", "-am", "A branch named pr/7");
  git("push", "-q", "origin", "main", "pr/7", "staging:refs/pull/7/head");
  const prs = () => ({ number: 7, title: "Staging", head: "staging", base: "main" });
  const show = async (fetchFirst) => {
    const preview = await startPreview({ repo, requests: ["pr/7", "#7"], port: 0, fetch: fetchFirst, prs });
    const pages = await Promise.all(preview.builds.map((b) => get(`http://127.0.0.1:${b.port}/resume/`)));
    await preview.close();
    return pages.map((p) => /<h1>(\w+)/.exec(p.body)[1]);
  };
  assert.deepEqual(await show(true), ["branch", "staging"]);
  assert.deepEqual(await show(false), ["branch", "staging"]);
});

test("printed links put an IPv6 address in brackets", () => {
  assert.equal(new URL(`http://${urlHost("::1")}:4300/`).port, "4300");
  assert.equal(urlHost("127.0.0.1"), "127.0.0.1");
});
