// Every word in the film can be read.
// The seven groups of film tests are listed in owlcot-film.cjs.
const assert = require('node:assert/strict');
const { test, before } = require('node:test');
const { film, text, record, outlines, words, frame } = require('./owlcot-film.cjs');

let scene;
before(async () => { ({ scene } = await film); });

test('every word is set in smooth outlines, evenly, inside its screen or plaque, and large enough for a phone', () => {
  for (const width of [184, 192, 224, 280]) {
    for (const [ms, part, name, count] of [[900, 'terminal', 'title', 11], [1300, 'terminal', 'title', 11], [1900, 'terminal', 'title', 11], [0, 'plaque', 'alumni', 6], [1700, 'plaque', 'alumni', 6],
      [10800, 'chat', 'chat', 4], [12000, 'chat', 'chat', 4], [13200, 'chat', 'chat', 4]]) {
      const shot = record(ms, true, width), letters = words(shot)[name], room = frame(shot, part);
      assert.equal(letters.length, count, `${name} at ${width} dots, ${ms} ms`);
      const top = Math.min(...letters.map((letter) => letter.top)), bottom = Math.max(...letters.map((letter) => letter.bottom)), height = bottom - top;
      assert.ok(letters[0].left > room.left + 2 && letters.at(-1).right < room.right - 2 && top > room.top + 2 && bottom < room.bottom - 2, `${name} fits at ${width} dots, ${ms} ms`);
      letters.slice(1).forEach((letter, i) => {
        const gap = letter.left - letters[i].right;
        assert.ok(gap > .02*height && gap < .55*height, `${name}: ${(gap/height).toFixed(2)} between letters ${i} and ${i + 1}`);
      });
      // The wall is 333 pixels across on a small phone.
      if (width === 184) assert.ok(height*333/184 > 6.5, `${name} is ${(height*333/184).toFixed(1)} pixels high on a phone`);
    }
  }
});

test('whatever passes in front of the fine print hides it', () => {
  for (const ms of [1000, 5900, 9000, 12650, 14300, 23000]) {
    const { calls, prints } = record(ms);
    const blue = calls.flatMap(([name, value], i) => (/^(fill|stroke)Style$/.test(name) && /^rgba\(\d+,\d+,[1-9]/.test(String(value)) ? [[i, value]] : []));
    assert.equal(blue.length, prints.length, 'one mark for each part');
    assert.ok(blue.every(([, value]) => value === 'rgba(0,0,255,1)'));
    // Hermes comes after them all, and paints without blue.
    const body = calls.findIndex(([name, x, y]) => name === 'moveTo' && x === -13 && y === -28.6);
    assert.ok(body > blue.at(-1)[0], `he covers them at ${ms} ms`);
  }
});

test('his own signature sits under ALUMNI inside the plaque, at every width', () => {
  // The outline from the About page, without the line under it.
  const about = text('partials/layout/_about-signature.qmd');
  const [, name] = about.match(/stroke-linejoin="round" d="([^"]+)"/), [, swash] = about.match(/signature-swash" d="([^"]+)"/);
  for (const width of [184, 200, 224, 280]) {
    for (const ms of [0, 1700, 29300, 29700]) {
      const shot = record(ms, true, width), { signature, alumni, shield, block } = words(shot), room = frame(shot, 'plaque'), zoom = (room.right - room.left)/35;
      assert.equal(signature.d, name);
      assert.ok(outlines(shot.fine.plaque).every(({ d }) => d !== swash), 'no underline');
      assert.ok(block.left > shield.left && block.right < shield.right && block.bottom < shield.bottom, 'the W sits on its shield');
      assert.ok(alumni[0].top > shield.bottom && signature.top > alumni[0].bottom - .2*zoom, `each under the last at ${width} dots, ${ms} ms`);
      assert.ok(signature.left > room.left + zoom && signature.right < room.right - zoom && signature.bottom < room.bottom - zoom, `inside at ${width} dots, ${ms} ms`);
    }
  }
  assert.equal(record(9000).fine.plaque, undefined, 'nothing to print at the bar');
});

test('the signs of the city are real katakana, and the band under the big screen loops without a jump', () => {
  const source = text('assets/projects/owlcot-scene.js');
  const strokes = Object.fromEntries([...source.match(/const KANA = \{([\s\S]*?)\n\};/)[1].matchAll(/"?([^\s",:]+)"?: "([^"]+)"/g)].map(([, letter, d]) => [d, letter]));
  // Each letter is stroked twice, a soft tube and then its bright core.
  const read = (calls = []) => calls.filter(([name, shape]) => name === 'stroke' && strokes[shape?.d]).map(([, shape]) => strokes[shape.d]).filter((_, i) => i % 2).join('');
  const seen = new Set();
  for (let ms = 0; ms < scene.cycle; ms += 500) seen.add(read(record(ms, true, 280).fine.sign));
  const said = [...seen].join(' ');
  for (const word of ['フクロウカフェ', 'エスプレッソ', 'マディソン']) assert.ok(said.includes(word), `${word} in ${said}`);
  assert.equal(read(record(18000).fine.coffee), 'コ|ヒ|');
  assert.ok('コーヒー・エスプレッソ・フクロウカフェ・'.repeat(2).includes(read(record(18000).fine.band)) && read(record(18000).fine.band).length > 6);
  const [last, first] = [29999, 0].map((ms) => read(record(ms).fine.band).slice(0, 7));
  assert.equal(first.length, 7, `the band says ${first || 'nothing'} as the film starts`);
  assert.equal(last, first, 'the last frame runs into the first');
  assert.equal(record(9000).fine.band, undefined, 'dark while the racks stand in front of it');
});
