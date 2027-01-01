// Keep exact pixel counts separate from pass/fail expectations. A moving clock can change pixels too.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { PNG } = require('../../.autoresearch-tools/node_modules/pngjs');
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

function read(root, shot) {
  const bytes = fs.readFileSync(path.resolve(root, shot.file));
  if (hash(bytes) !== shot.sha256) throw new Error('Screenshot changed: ' + shot.file);
  return PNG.sync.read(bytes);
}

module.exports = function compare(before, after, root) {
  const results = [];
  const key = c => JSON.stringify([c.engine, c.browserVersion, c.page, c.view, c.theme]);
  if (before.length !== after.length) throw new Error('Unpaired browser cases');
  for (const [i, a] of before.entries()) {
    const b = after[i];
    if (key(a) !== key(b)) throw new Error('Different browser cases');
    if (a.crash || b.crash) continue;
    if (a.shots.length !== b.shots.length) throw new Error('Unpaired screenshots');
    for (const [j, shot] of a.shots.entries()) {
      const next = b.shots[j], left = read(root, shot), right = read(root, next);
      const width = Math.max(left.width, right.width), height = Math.max(left.height, right.height);
      const mask = new PNG({ width, height });
      let changed = 0;
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        const l = x < left.width && y < left.height ? left.data.readUInt32BE((y * left.width + x) * 4) : null;
        const r = x < right.width && y < right.height ? right.data.readUInt32BE((y * right.width + x) * 4) : null;
        if (l === r) continue;
        changed++;
        mask.data.writeUInt32BE(0xdb245aff, (y * width + x) * 4);
      }
      const file = next.file.replace(/\.png$/, '-diff.png');
      const bytes = PNG.sync.write(mask);
      fs.writeFileSync(path.resolve(root, file), bytes);
      results.push({ before: shot.file, after: next.file, file, sha256: hash(bytes), width, height, changed });
    }
  }
  return results;
};
