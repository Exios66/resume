// The branch preview server (scripts/hillclimb/preview.cjs): builds served at /resume/ as on GitHub Pages.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { startPreview } = require("../../scripts/hillclimb/preview.cjs");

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
  assert.equal((await get(main.replace("/resume/", "/"))).headers.get("location"), "/resume/");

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
  git("update-ref", "refs/remotes/origin/pr/7", git("rev-parse", "staging"));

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
  assert.deepEqual(fs.readFileSync(calls, "utf8").trim().split("\n"), ["api repos/example/site/pulls?state=open&per_page=100"]);
});
