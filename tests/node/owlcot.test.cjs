// The Projects footer scene. owlcot-scene.js is a pure function of time, so a stand-in canvas that
// writes down every call is enough to check it without a browser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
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

/** Run the player against a stand-in page. step(ms) moves the clock on and runs the waiting frames. */
async function play(paint) {
  const context = new Proxy({}, { get: (target, name) => {
    if (name in target) return target[name];
    if (name === 'getImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
    if (name === 'createImageData') return (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
    return () => {};
  } });
  const element = () => ({ style: {}, textContent: '', classList: { toggle() {} }, setAttribute() {}, append() {}, remove() {},
    addEventListener(name, run) { this[name] = run; }, getContext() { context.canvas = this; return context; } });
  const canvas = element(), dots = element(), button = element();
  const figure = { ...element(), clientWidth: 400, querySelector: (name) => ({ canvas, button })[name] || dots };
  let now = 0, waiting = new Map(), id = 0;
  const page = {
    document: { querySelector: () => figure, createElement: element, addEventListener() {}, documentElement: {}, hidden: false },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    getComputedStyle: () => ({ colorScheme: 'light', getPropertyValue: () => '#fe01b1' }),
    IntersectionObserver: class { constructor(run) { this.run = run; } observe() { setImmediate(() => this.run([{ isIntersecting: true }])); } disconnect() {} },
    ResizeObserver: class { observe() {} }, MutationObserver: class { observe() {} },
    requestAnimationFrame: (run) => { waiting.set(++id, run); return id; }, cancelAnimationFrame: (old) => waiting.delete(old),
    devicePixelRatio: 1, performance: { now: () => now },
    loaded: Promise.resolve({ ...scene, paint: (...args) => { now += paint(args[3]); } }),
  };
  const source = fs.readFileSync(path.join(__dirname, '../../assets/projects/owlcot.js'), 'utf8').replace('import("./owlcot-scene.js")', 'loaded');
  new Function(...Object.keys(page), source)(...Object.values(page));
  await new Promise((done) => setTimeout(done, 20));
  return { button, step(ms) { now += ms; const due = [...waiting.values()]; waiting.clear(); due.forEach((run) => run(now)); } };
}

test('a slow machine drops to 30 frames a second and still resumes after a pause', async () => {
  const times = [];
  const player = await play((ms) => { times.push(ms); return 12; });
  for (let i = 0; i < 120; i++) player.step(17);
  const before = times.length;
  for (let i = 0; i < 60; i++) player.step(17);
  assert.ok(times.length - before <= 31, `${times.length - before} frames drawn in 60`);
  player.button.click(); player.button.click();
  const paused = times.at(-1);
  for (let i = 0; i < 10; i++) player.step(17);
  assert.ok(times.at(-1) > paused, 'the clock moves again');
});

// Find the cup by its rim and read the transform applied to the porcelain.
function tiltedCup(ms) {
  const { calls } = record(ms);
  const rims = calls.flatMap(([name, x, y, rx], i) =>
    name === 'ellipse' && x === 0 && y === -6.4 && rx === 5 ? [i] : []);
  assert.equal(rims.length, 2, `both cups at ${ms} ms`);
  for (const i of rims) {
    const prior = calls.slice(0, i);
    const [, angle] = prior.findLast(([name]) => name === 'rotate');
    if (Math.abs(angle) < .01) continue;
    const [, x, y] = prior.findLast(([name]) => name === 'translate');
    return { angle, rimX: x + 6.4*Math.sin(angle), rimY: y - 6.4*Math.cos(angle) };
  }
}

test('both sips tilt around the beak and level the cup before lowering', () => {
  for (const [start, end] of [[8450, 9750], [15360, 16040]]) {
    assert.equal(tiltedCup(start), undefined);
    for (let ms = start+150; ms < end-100; ms += 50) {
      const cup = tiltedCup(ms);
      assert.ok(cup && cup.angle < -.05, `tilted at ${ms} ms`);
      assert.ok(Math.abs(cup.rimX) < .1 && Math.abs(cup.rimY + 11.2) < .4, `rim at beak at ${ms} ms`);
    }
    assert.equal(tiltedCup(end), undefined);
  }
});

test('Hermes leaves the cup on the sill throughout the pivot', () => {
  for (let ms = 12700; ms <= 14500; ms += 50) {
    const { calls } = record(ms);
    const onSill = calls.findIndex(([op, x, y]) => op === 'translate' && x === 179 && y === 0);
    assert.ok(onSill >= 0, `cup moved at ${ms} ms`);
    assert.deepEqual(calls[onSill + 1], ['rotate', 0]);
    assert.ok(calls.slice(onSill + 2, onSill + 20).some(([op, x, y]) =>
      op === 'ellipse' && x === 5.2 && y === -3.6), 'cup handle');
  }
});

test('the Morningstar header stays inside the terminal and clears for the results', () => {
  const pixels = ms => record(ms).calls.filter(([op,x,y,w,h]) =>
    op === 'fillRect' && x>=0 && x<47 && y>=0 && y<5 && w===1 && h===1);
  const header = pixels(1200);
  assert.ok(header.length > 90);
  assert.deepEqual(pixels(0), header);
  assert.equal(pixels(3000).length, 0);
});
