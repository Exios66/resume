// The Projects footer scene. owlcot-scene.js is a pure function of time, so a stand-in canvas that
// writes down every call is enough to check it without a browser.
const assert = require('node:assert/strict');
const path = require('node:path');
const { test, before } = require('node:test');
const { pathToFileURL } = require('node:url');

let scene;
before(async () => {
  scene = await import(pathToFileURL(path.join(__dirname, '../../assets/projects/owlcot-scene.js')));
});

/** Paint one frame. Returns every call and property set, in order, as [name, ...values]. */
function record(ms, night = true, width = 224) {
  const calls = [];
  let depth = 0, deepest = 0;
  const gradient = (...args) => ({ args, stops: [], addColorStop(...stop) { this.stops.push(stop); } });
  const context = new Proxy({ canvas: 'itself' }, {
    get(target, name) {
      if (name in target) return target[name];
      if (name.endsWith('Gradient')) return gradient;
      return (...args) => {
        if (name === 'save') deepest = Math.max(deepest, ++depth);
        if (name === 'restore') depth -= 1;
        calls.push([name, ...args.flat()]);
      };
    },
    set(target, name, value) {
      calls.push([name, ...(value.stops ? [...value.args, ...value.stops.flat()] : [value])]);
      return true;
    },
  });
  scene.paint(context, width, 90, ms, night);
  return { calls, depth, deepest };
}

const colours = (value) => (typeof value === 'string' && value.startsWith('rgba(') ? value.slice(5, -1).split(',').map(Number) : [value]);
const flat = (frame) => frame.calls.flat().flatMap(colours);

test('every frame is finite and leaves the canvas as it found it', () => {
  for (const night of [true, false]) {
    for (let ms = 0; ms < scene.cycle; ms += 40) {
      const frame = record(ms, night);
      assert.equal(frame.depth, 0, `unbalanced save at ${ms} ms`);
      const bad = frame.calls.find((call) => call.some((value) => (typeof value === 'number' && !Number.isFinite(value)) || String(value).includes('NaN')));
      assert.equal(bad, undefined, `${ms} ms: ${bad}`);
    }
  }
});

test('the loop closes: the last frame draws what the first one draws', () => {
  for (const night of [true, false]) {
    const first = flat(record(0, night)), last = flat(record(scene.cycle - 0.5, night));
    assert.equal(last.length, first.length);
    first.forEach((value, i) => {
      if (typeof value === 'number') assert.ok(Math.abs(value - last[i]) < 1.5, `value ${i}: ${last[i]} then ${value}`);
      else assert.equal(last[i], value);
    });
  }
});

test('a frame depends only on its time', () => {
  const alone = JSON.stringify(record(6000).calls);
  record(9000); record(100, false);
  assert.equal(JSON.stringify(record(6000).calls), alone);
});

// The city's neon stays a shade under full pink, so the hearts still stand out.
test('the purest pink belongs to the coffee: it is on the still and on no frame before the sip', () => {
  const pink = (ms) => record(ms).calls.some(([name, value]) => name === 'fillStyle' && /^rgba\(\d+,255,0,(1|0\.[1-9])/.test(String(value)));
  assert.ok(pink(scene.poster));
  for (let ms = 0; ms < 8400; ms += 100) assert.ok(!pink(ms), `${ms} ms`);
});

test('on wide pages one canvas pixel covers a whole number of screen pixels', () => {
  const cell = 5;
  for (const [width, ratio] of [[1118, 1], [1118, 1.1], [1118, 2], [1118, 3], [1022, 1], [1022, 2]]) {
    const { count, css } = scene.columns(width, ratio, cell);
    const zoom = css * ratio / (count * cell);
    assert.ok(Math.abs(zoom - Math.round(zoom)) < 1e-9, `${width}px at ${ratio}x`);
    assert.ok(css >= width - 1e-9 && css - width < cell * zoom / ratio + 1e-9, `${width}px at ${ratio}x is ${css}px wide`);
  }
  assert.deepEqual(scene.columns(333, 3, cell), { count: 184, css: 0 });
});
