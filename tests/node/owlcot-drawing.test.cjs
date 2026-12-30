// Every frame can be drawn, depends only on its time, and the loop closes.
// The seven groups of film tests are listed in owlcot-film.cjs.
const assert = require('node:assert/strict');
const { test, before } = require('node:test');
const { film, record, all, flat } = require('./owlcot-film.cjs');

let scene;
before(async () => { ({ scene } = await film); });

test('every frame is finite and leaves the canvas as it found it', () => {
  for (const night of [true, false]) {
    for (let ms = 0; ms < scene.cycle; ms += 40) {
      const frame = record(ms, night);
      assert.equal(frame.depth, 0, `unbalanced save at ${ms} ms`);
      const bad = all(frame).find((call) => call.some((value) => (typeof value === 'number' ? !Number.isFinite(value) : typeof value === 'string' && value.includes('NaN'))));
      assert.equal(bad, undefined, `${ms} ms: ${bad}`);
    }
  }
});

test('the loop closes: the last frame draws what the first one draws', () => {
  for (const night of [true, false]) {
    const first = flat(record(0, night)), last = flat(record(scene.cycle - 0.5, night));
    assert.ok(first.length > 5000, `only ${first.length} values drawn`);
    assert.equal(last.length, first.length);
    first.forEach((value, i) => {
      if (typeof value === 'number') assert.ok(Math.abs(value - last[i]) < 1.5, `value ${i}: ${last[i]} then ${value}`);
      else assert.equal(last[i], value);
    });
  }
});

test('a frame depends only on its time', () => {
  const alone = JSON.stringify(record(6000));
  record(9000); record(100, false);
  assert.equal(JSON.stringify(record(6000)), alone);
});

test('on wide pages one canvas pixel covers a whole number of screen pixels', () => {
  const cell = 5;
  for (const [width, ratio] of [[1118, 1], [1118, 1.1], [1118, 2], [1118, 3], [1022, 1], [1022, 2]]) {
    const { count, css } = scene.columns(width, ratio, cell);
    assert.ok(Number.isInteger(count), `${count} dots across`);
    const zoom = css * ratio / (count * cell);
    assert.ok(Math.abs(zoom - Math.round(zoom)) < 1e-9, `${width}px at ${ratio}x`);
    assert.ok(css >= width - 1e-9 && css - width < cell * zoom / ratio + 1e-9, `${width}px at ${ratio}x is ${css}px wide`);
  }
  assert.deepEqual(scene.columns(333, 3, cell), { count: 184, css: 0 });
});
