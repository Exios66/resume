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
