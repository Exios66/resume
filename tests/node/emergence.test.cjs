// Studies in Emergence: the math behind the homepage figure, and the committed still that stands in for it.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const emergence = require("../../assets/js/emergence.js");

const ROOT = path.resolve(__dirname, "..", "..");

test("each study integrates to finite samples of the documented length", () => {
  const counts = { neuron: [28001], lorenz: [9601, 9601], rossler: [13001] };
  for (const study of emergence.studies) {
    const runs = study.seeds.map((seed) => emergence.integrate(study, seed));
    assert.deepEqual(runs.map((r) => r.length), counts[study.key], study.key);
    assert.ok(runs.every((r) => r.every((s) => s.length === 5 && s.every(Number.isFinite))), study.key);
  }
});

test("the two Lorenz paths start a millionth apart, stay close early and separate later", () => {
  const study = emergence.studies.find((s) => s.key === "lorenz");
  const [a, b] = study.seeds.map((seed) => emergence.integrate(study, seed));
  const gap = (i) => Math.abs(a[i][2] - b[i][2]);
  assert.ok(gap(1000) < 1e-3, "close at t = 5");
  assert.ok(gap(a.length - 1) > 1, "apart by the end");
});

test("tilting the Rössler view moves the portrait but not the strip's trace", () => {
  const study = emergence.studies.find((s) => s.key === "rossler");
  const runs = study.seeds.map((seed) => emergence.integrate(study, seed));
  const x = runs[0].map((s) => s[2]);
  emergence.tiltPaths(runs, 0);
  const flat = runs[0][500][1];
  emergence.tiltPaths(runs, 90);
  assert.notEqual(runs[0][500][1], flat);
  assert.equal(runs[0][500][1].toFixed(9), runs[0][500][4].toFixed(9));
  assert.deepEqual(runs[0].map((s) => s[2]), x);
  assert.deepEqual(emergence.boundsOf(study, runs)[1], [-12, 26]);
});

test("every sample lands inside the 640 × 405 drawing", () => {
  for (const study of emergence.studies) {
    const runs = study.seeds.map((seed) => emergence.integrate(study, seed));
    const bounds = emergence.boundsOf(study, runs);
    for (const strip of [false, true]) {
      for (const run of runs) {
        run.forEach((s, j) => {
          const [x, y] = emergence.place(s, j, run.length, bounds, strip);
          assert.ok(x >= 11.99 && x <= 628.01 && y >= 11.99 && y <= 398.01, `${study.key} ${x},${y}`);
        });
      }
    }
  }
});

test("the committed still matches the generator", () => {
  execFileSync("node", [path.join(ROOT, "scripts/build/make-emergence-still.cjs"), "--check"], { stdio: "pipe" });
});

test("the terminal's sky and the figure share one integration per study", () => {
  emergence.studies.forEach((study, i) => {
    const shared = emergence.runs(i);
    assert.equal(emergence.runs(i), shared, study.key + " is integrated once");
    assert.deepEqual(shared, study.seeds.map((seed) => emergence.integrate(study, seed)));
  });
});

test("aquarium trim stops at the glass and each animal faces along its path", async () => {
  const { interior } = await import("../../assets/emergence/rooms.js");
  const { shoal } = await import("../../assets/emergence/reef.js");
  const mesh = interior(6);
  const trim = [];
  for (let i = 0; i < mesh.length; i += 4) {
    if (mesh[i+3] === 0 && mesh[i+2] === 12 && Math.abs(Math.abs(mesh[i])-6400) === 22) trim.push(mesh[i+1]);
  }
  assert.equal(Math.min(...trim), -7000);
  assert.equal(Math.max(...trim), 0);

  const batches = [], poses = [];
  const noop = () => {};
  const draw = shoal({
    createBuffer: noop, bindBuffer: noop, STREAM_DRAW: 1,
    bufferData(_, data, usage) { if (usage === 1) poses.push(data.slice()); },
    enableVertexAttribArray: noop, vertexAttribDivisor: noop, vertexAttribPointer: noop,
    disableVertexAttribArray: noop, vertexAttrib4f: noop,
    drawArraysInstanced(_, start, size, count) { batches.push(count); }
  });
  draw(1);
  assert.deepEqual(batches, [2, 3, 94]);
  draw(1.01);
  const [a, b] = poses;
  for (let i = 0; i < 99*6; i += 6) {
    const dx = b[i]-a[i], dy = b[i+1]-a[i+1];
    const along = dx*Math.cos(a[i+4]) + dy*Math.sin(a[i+4]);
    assert.ok(along > .99*Math.hypot(dx, dy), 'animal ' + i/6);
  }
});
