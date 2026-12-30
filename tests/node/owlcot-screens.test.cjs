// The terminal and the chat screen show the right thing at the right time, and boot and power down like the museum's terminal.
// The seven groups of film tests are listed in owlcot-film.cjs.
const assert = require('node:assert/strict');
const { test, before } = require('node:test');
const { film, record, words, wings, small, skin } = require('./owlcot-film.cjs');

let scene, sprite;
before(async () => { ({ scene, sprite } = await film); });

/** The chart's line, from its first point to its stroke, and nothing drawn after it. */
function chartLine(calls) {
  const start = calls.findIndex(([name, x, y]) => name === 'moveTo' && Math.abs(x - 48.9) < 1e-6 && Math.abs(y + 22.1) < 1e-6);
  assert.ok(start >= 0, 'the line starts at the bottom left');
  const end = calls.findIndex(([name], i) => i > start && name === 'stroke');
  return calls.slice(start, end).filter(([name]) => name === 'moveTo' || name === 'lineTo').map(([, x, y]) => [x, -y]);
}

test('the chart shares the screen with the title and climbs as he types', () => {
  const lengths = [300, 900, 1700].map((ms) => chartLine(record(ms).fine.terminal).length);
  assert.ok(lengths[0] < lengths[1] && lengths[1] < lengths[2] && lengths[2] < 64, `it grows as he types: ${lengths}`);
  for (const ms of [1900, 2300]) {
    const line = chartLine(record(ms).fine.terminal), heights = line.map(([, height]) => height);
    assert.equal(line.length, 64, `whole line at ${ms} ms`);
    [72.3, 32.9].forEach((value, axis) => assert.ok(Math.abs(line.at(-1)[axis] - value) < 1e-6, 'it ends at the top right'));
    assert.equal(Math.max(...heights), heights.at(-1), 'its highest point');
    assert.ok(heights.some((height, i) => i && height < heights[i - 1]), 'with dips on the way');
  }
});

test('Morningstar writes itself in as he types, and is off the screen long before he comes back', () => {
  const chart = (calls = []) => calls.some(([name, x, y]) => name === 'moveTo' && Math.abs(x - 48.9) < 1e-6 && Math.abs(y + 22.1) < 1e-6);
  const there = [100, 300, 500, 700, 900].map((ms) => words(record(ms)).title.length);
  assert.ok(there[0] === 0 && there.at(-1) === 11 && there.every((count, i) => !i || count > there[i - 1]), `letter by letter: ${there}`);
  for (const width of [184, 224]) {
    for (let ms = 800; ms <= 2400; ms += 100) {
      const { title } = words(record(ms, true, width));
      assert.ok(title.length === 11 && title.every(({ solid }) => solid === 1), `written at ${ms} ms`);
    }
    for (let ms = 3500; ms <= scene.cycle + 100; ms += 100) {
      const shot = record(ms, true, width);
      assert.equal(words(shot).title.length, 0, `gone at ${ms} ms`);
      assert.ok(!chart(shot.fine.terminal), `no chart at ${ms} ms`);
    }
  }
});

test('a meter fills on the terminal as he types, and is gone soon after he presses the key', () => {
  const lit = (ms) => new Set((record(ms).fine.terminal ?? []).filter(([name, x, y, w, h]) => name === 'fillRect' && w === .66 && h === 1 && Math.abs(y + 24.1) < .6).map(([, x, y]) => `${x} ${y}`)).size;
  // An empty cell has two dots and a lit one four.
  assert.equal(lit(100), 0);
  assert.equal(lit(400), 14);
  let before = 14;
  for (let ms = 400; ms <= 2000; ms += 50) { const now = lit(ms); assert.ok(now >= before, `${before} then ${now} at ${ms} ms`); before = now; }
  assert.equal(before, 28);
  // Then its pieces fly apart, and none of it stays beside the log.
  const pieces = (ms) => record(ms).fine.terminal.filter(([name, , , w, h]) => name === 'fillRect' && w === .6 && h === .95).length;
  assert.equal(pieces(2300), 28);
  assert.deepEqual([lit(2700), pieces(2700)], [0, 0]);
});

test('the chat screen comes on and goes off as the museum terminal does: a point, a line, and the picture', () => {
  // How far the picture is open, out of 24, and how long the line across the middle is
  const at = (ms) => {
    const drawn = record(ms).fine.chat ?? [], open = drawn.find(([name, x, , w]) => name === 'rect' && x === 281 && w === 36), line = drawn.find(([name, , , , h]) => name === 'roundRect' && h === .9);
    return [open?.[4] ?? 0, line?.[3] ?? 0];
  };
  assert.deepEqual(at(3500), [0, 0], 'dark');
  assert.ok(at(3560)[0] === 0 && at(3560)[1] > 1 && at(3560)[1] < 33, 'the line grows');
  assert.ok(at(3780)[0] > 1 && at(3780)[0] < 23, 'the picture opens');
  for (const ms of [4000, 9000, 12000, 14450]) assert.deepEqual(at(ms), [24, 0], `open at ${ms} ms`);
  assert.notEqual(small(record(14450)).look, small(record(14300)).look, 'he shuts his eyes first');
  assert.ok(at(14600)[0] > 1 && at(14600)[0] < 23, 'the picture closes');
  assert.ok(at(14780)[0] === 0 && at(14780)[1] > 1 && at(14780)[1] < 33, 'the line shrinks');
  assert.deepEqual(at(14900), [0, 0], 'dark again');
});

test('the meter he dances on lights cell by cell, flies apart, and its brackets become the box to type in', () => {
  const lit = skin('night').L;
  // The squares lit in the lowest row of the cells, which are two wide
  const filled = (ms) => {
    const { canvas } = small(record(ms)), by = canvas.width/sprite.WIDE;
    return canvas.squares.filter(([colour, , y]) => y === 26*by && colour.split(' ')[0] === lit).reduce((sum, [, , , wide]) => sum + wide/by, 0);
  };
  let before = 0;
  for (let ms = 3700; ms <= 9800; ms += 100) {
    const now = filled(ms);
    assert.ok(now >= before && now % 2 === 0, `${before} then ${now} at ${ms} ms`);
    before = now;
  }
  assert.equal(filled(3700), 0);
  assert.equal(before, 2*sprite.CELLS, 'full before the chat opens');
  // The pieces thin out until none is left.
  const pieces = Array.from({ length: sprite.BURST + 1 }, (_, age) => sprite.dance(sprite.LENGTH + age, 1).cells.slice(sprite.WIDE*12).filter(Boolean).length);
  assert.ok(pieces[3] > 55 && pieces.at(-1) === 0 && pieces.at(-2) < 25, `${pieces}`);
  const box = (ms) => record(ms).fine.chat.find(([name, , , , h]) => name === 'roundRect' && h === 2.9);
  box(10060).slice(1, 4).forEach((value, i) => assert.ok(Math.abs(value - [284.6, -28, 28.8][i]) < 1.1, `it starts where the brackets were: ${value}`));
  assert.deepEqual(box(10800).slice(1, 4), [284, -27.5, 30], 'and spreads to the width of the chat');
});

test('a question comes in, three dots wait, the answer arrives word by word, and gets a heart as he taps', () => {
  const bubble = ({ fine }) => fine.chat.some(([name, ...at]) => name === 'roundRect' && at.slice(0, 4).join() === '-14,-3.6,14,3.6');
  const dots = ({ fine }) => fine.chat.filter(([name, , , rx, ry]) => name === 'ellipse' && rx === .7 && ry === .7).length;
  assert.deepEqual([10300, 10700, 11500, 14300].map((ms) => bubble(record(ms))), [false, true, true, true], 'the question');
  assert.deepEqual([10500, 10900, 11500].map((ms) => dots(record(ms))), [0, 3, 0], 'the dots, until the answer starts');
  // The words of the answer are the only bars this tall, and each fades in on its turn.
  const said = ({ fine }) => fine.chat.filter(([name, , , , h]) => name === 'roundRect' && h === 1.1).length;
  let before = 0;
  for (let ms = 10900; ms <= 12700; ms += 50) {
    const now = said(record(ms));
    assert.ok(now >= before && now <= before + 2, `${before} then ${now} words at ${ms} ms`);
    before = now;
  }
  assert.equal(said(record(11000)), 0, 'nothing is said before he turns to it');
  assert.equal(before, 13, 'the whole answer');
  // The answer gets its heart as he taps, not before: that outline, in the purest pink, at that spot on the screen.
  const heart = ({ fine: { chat } }) => chat.some(([name, x, y], i) => name === 'translate' && Math.hypot(x - 311, y + 31.7) < .5
    && chat.slice(i, i + 6).some((call) => String(call) === 'moveTo,0,3.6')
    && chat.slice(i, i + 12).some(([what, value]) => what === 'fillStyle' && /^rgba\(\d+,255,0,1\)/.test(String(value))));
  for (let ms = 9000; ms <= 12500; ms += 100) assert.ok(!heart(record(ms)), `no heart yet at ${ms} ms`);
  for (let ms = 13000; ms <= 14300; ms += 100) assert.ok(heart(record(ms)), `the heart is there at ${ms} ms`);
  // His left wingtip is on the screen when it appears.
  const tip = wings(record(12680).calls)[0].edge;
  assert.ok(Math.min(...tip.map(([x, y]) => Math.hypot(x - 308, y + 31.1))) < 2, 'his wing touches the screen');
});
