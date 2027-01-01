const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const crypto = require("node:crypto");
const { PNG } = require("../../.autoresearch-tools/node_modules/pngjs");
const compare = require("../../scripts/hillclimb/shot-diff.cjs");

test("paired shots count exact changes, including a resized edge, and reject stale evidence", t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "shot-diff-"));
  t.after(() => fs.rmSync(root,{recursive:true,force:true}));
  function sample(file, width, red) {
    const png = new PNG({width,height:1});
    png.data.fill(255);
    png.data[0] = red;
    const bytes = PNG.sync.write(png);
    fs.writeFileSync(path.join(root,file),bytes);
    return [{engine:"chromium", shots:[{file, sha256:crypto.createHash("sha256").update(bytes).digest("hex")}]}];
  }
  const a = sample("a.png",2,0), b = sample("b.png",3,1);
  assert.equal(compare(a,a,root)[0].changed,0);
  const [diff] = compare(a,b,root);
  assert.equal(diff.changed,2);
  const mask = PNG.sync.read(fs.readFileSync(path.join(root,diff.file)));
  assert.deepEqual([mask.data[3],mask.data[7],mask.data[11]],[255,0,255]);
  assert.throws(() => compare(a,[{...b[0],engine:"firefox"}],root),/Different browser/);
  sample("a.png",2,1);
  assert.throws(() => compare(a,b,root),/Screenshot changed/);
});

test("only complete pairs contribute a mask, in either direction", () => {
  const empty = {engine:"chromium", shots:[]};
  const captured = {...empty, shots:[{file:"unused.png"}]};
  const crashed = {...empty, crash:"Page closed"};
  for (const [left,right] of [[empty,captured],[captured,empty]]) {
    assert.throws(() => compare([left],[left,right]),/Unpaired browser cases/);
    assert.throws(() => compare([left],[right]),/Unpaired screenshots/);
  }
  assert.deepEqual(compare([captured],[crashed]),[]);
  assert.deepEqual(compare([crashed],[captured]),[]);
});
