// The Projects footer scene. owlcot-scene.js is a pure function of time, so a stand-in canvas that
// writes down every call is enough to check it without a browser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test, before } = require('node:test');
const { pathToFileURL } = require('node:url');

let scene, sprite;
before(async () => {
  sprite = await import(pathToFileURL(path.join(__dirname, '../../assets/projects/owlcot-sprite.js')));
  scene = await import(pathToFileURL(path.join(__dirname, '../../assets/projects/owlcot-scene.js')));
});

// Node has no canvas. A path only has to say what it was made of.
globalThis.Path2D ??= class { constructor(d) { this.d = d; } };

/** A small canvas that keeps the squares drawn on it, as [colour, x, y, wide, high]. */
const surface = (width, height) => ({ canvas: { width, height, squares: [] }, clearRect() { this.canvas.squares = []; }, fillRect(...at) { this.canvas.squares.push([this.fillStyle, ...at]); } });

/** Paint one frame. calls holds every call and property set on the wall, in order, as [name, ...values]. fine holds the same for each part of the fine print, by name. */
function record(ms, night = true, width = 224, size = 1) {
  let calls = [];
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
  const prints = scene.paint(context, width, 90, ms, night), wall = calls, fine = {};
  for (const part of prints) {
    calls = [];
    part.draw(context, (value, alpha, pink) => (typeof value === 'string' ? `${value} ${alpha}` : `rgba(${Math.round(255*value)},${Math.round(255*pink)},0,${alpha})`), size, surface);
    (fine[part.name] ??= []).push(...calls);
  }
  return { calls: wall, fine, prints, depth, deepest };
}

const colours = (value) => (typeof value === 'string' && value.startsWith('rgba(') ? value.slice(5, -1).split(',').map(Number) : [value]);
const all = (frame) => [frame.calls, ...Object.values(frame.fine)].flat();
const flat = (frame) => all(frame).flat().flatMap(colours).map((value) => value?.d ?? value);

test('every frame is finite and leaves the canvas as it found it', () => {
  for (const night of [true, false]) {
    for (let ms = 0; ms < scene.cycle; ms += 40) {
      const frame = record(ms, night);
      assert.equal(frame.depth, 0, `unbalanced save at ${ms} ms`);
      const bad = all(frame).find((call) => call.some((value) => (typeof value === 'number' && !Number.isFinite(value)) || String(value).includes('NaN')));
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
  const alone = JSON.stringify(record(6000));
  record(9000); record(100, false);
  assert.equal(JSON.stringify(record(6000)), alone);
});

// The city's neon stays a shade under full pink, so the hearts still stand out.
test('the purest pink belongs to the coffee: it is on the still and on no frame before the sip', () => {
  const pink = (ms) => all(record(ms)).some(([name, value]) => name === 'fillStyle' && /^rgba\(\d+,255,0,(1|0\.[1-9])/.test(String(value)));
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

/** Run the player against a stand-in page. step(ms) moves the clock on and runs the waiting frames. log holds what it does to its canvases. */
async function play(paint, prints = [], colours = null) {
  const log = [];
  const context = new Proxy({}, { get: (target, name) => {
    if (name in target) return target[name];
    if (name === 'getImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
    if (name === 'createImageData') return (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
    if (name === 'createLinearGradient') return () => ({ addColorStop() {} });
    return (...args) => { log.push([name, ...args]); };
  }, set(target, name, value) { target[name] = value; log.push([name, value]); return true; } });
  const element = () => ({ style: {}, textContent: '', classList: { toggle() {} }, setAttribute() {}, append() {}, after() {}, remove() {},
    addEventListener(name, run) { this[name] = run; }, getContext() { context.canvas = this; return context; } });
  const canvas = element(), dots = element(), button = element();
  const figure = { ...element(), clientWidth: 400, querySelector: (name) => ({ canvas, button })[name] || dots };
  let now = 0, waiting = new Map(), id = 0, painted = false;
  const page = {
    document: { querySelector: () => figure, createElement: element, addEventListener() {}, documentElement: {}, hidden: false },
    matchMedia: (query) => ({ matches: Boolean(colours) && query.includes('forced-colors'), addEventListener() {} }),
    getComputedStyle: () => ({ ...colours, colorScheme: 'light', getPropertyValue: () => '#fe01b1' }),
    IntersectionObserver: class { constructor(run) { this.run = run; } observe() { setImmediate(() => this.run([{ isIntersecting: true }])); } disconnect() {} },
    ResizeObserver: class { observe() {} }, MutationObserver: class { observe() {} },
    requestAnimationFrame: (run) => { waiting.set(++id, run); return id; }, cancelAnimationFrame: (old) => waiting.delete(old),
    devicePixelRatio: 1, performance: { now: () => now },
    loaded: Promise.resolve({ ...scene, paint: (...args) => { painted = true; now += paint(args[3]); return prints; } }),
  };
  const source = fs.readFileSync(path.join(__dirname, '../../assets/projects/owlcot.js'), 'utf8').replace('import("./owlcot-scene.js")', 'loaded');
  new Function(...Object.keys(page), source)(...Object.values(page));
  // Until its first frame is drawn, however busy the machine is
  for (let i = 0; i < 1000 && !painted; i++) await new Promise((done) => setImmediate(done));
  await new Promise((done) => setImmediate(done));
  return { button, log, step(ms) { now += ms; const due = [...waiting.values()]; waiting.clear(); due.forEach((run) => run(now)); } };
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

test('the player lays the fine print over the wall, keeps what the wall shows of it, and wipes it for the next frame', async () => {
  const drawn = [];
  const part = { name: 'sign', left: 10.4, top: 20.2, width: 8, height: 4, draw(context, shade, size) { drawn.push([shade(1, .5, 0), shade('#de7d52', 1, 0), size]); context.fill('the word'); } };
  const player = await play(() => 1, [part]);
  player.log.length = 0;
  player.step(17);
  const [ink, clay, size] = drawn.at(-1), names = player.log.map(([name]) => name);
  // By day the brightest tone is the paper, and a colour of its own stays that colour.
  assert.equal(ink, 'rgba(238,247,245,0.5)');
  assert.equal(clay, 'rgba(222,125,82,1)');
  // From dot 9 to dot 20 across and 19 to 26 down, in the glass's own pixels.
  const spot = [9, 19, 11, 7].map((value) => value*size);
  assert.deepEqual(player.log[names.indexOf('clearRect')].slice(1), spot, 'the last frame is wiped');
  assert.deepEqual(player.log[names.indexOf('rect')].slice(1), spot, 'it stays inside its own frame');
  const word = names.indexOf('fill'), kept = names.indexOf('drawImage', word);
  assert.ok(word > names.indexOf('clip') && kept > word);
  assert.deepEqual(player.log[kept].slice(2), [9, 19, 11, 7, ...spot], 'cut to what the wall shows');
  assert.deepEqual(player.log[kept - 1], ['globalCompositeOperation', 'destination-in']);
  player.log.length = 0;
  (await play(() => 1)).log.forEach(([name]) => assert.notEqual(name, 'clip', 'nothing to print'));
});

test('readers who set their own colours see a pale face on a dark screen, on dark pages and light ones', async () => {
  for (const [back, text] of [['rgb(0,0,0)', 'rgb(255,255,255)'], ['rgb(255,255,255)', 'rgb(0,0,0)']]) {
    const seen = [], part = { left: 10, top: 20, width: 8, height: 4, draw(context, shade) { seen.push([skin('night').W, skin('night').K, skin('night').C].map((ink) => shade(ink, 1, 0))); } };
    await play(() => 1, [part], { backgroundColor: back, color: text, borderTopColor: 'rgb(96,0,0)', outlineColor: 'rgb(0,0,159)' });
    assert.deepEqual(seen.at(-1), ['rgba(255,255,255,1)', 'rgba(0,0,0,1)', 'rgba(96,0,0,1)'], `face, eye and coat on ${back}`);
  }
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

test('all three sips tilt around the beak and level the cup before lowering', () => {
  for (const [start, end] of [[8450, 9750], [21540, 22460], [25300, 26300]]) {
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
  for (let ms = 15700; ms <= 20650; ms += 50) {
    const { calls } = record(ms);
    const onSill = calls.findIndex(([op, x, y]) => op === 'translate' && x === 179 && y === 0);
    assert.ok(onSill >= 0, `cup moved at ${ms} ms`);
    assert.deepEqual(calls[onSill + 1], ['rotate', 0]);
    assert.ok(calls.slice(onSill + 2, onSill + 20).some(([op, x, y]) =>
      op === 'ellipse' && x === 5.2 && y === -3.6), 'cup handle');
  }
});

/** The box round an outline made of absolute commands. */
function extent(d) {
  const xs = [], ys = [];
  for (const [, command, rest] of d.matchAll(/([A-Z])([^A-Z]*)/g)) {
    const values = (rest.match(/-?(?:\d+\.?\d*|\.\d+)/g) || []).map(Number);
    if (command === 'H') xs.push(...values);
    else if (command === 'V') ys.push(...values);
    else values.forEach((value, i) => (i % 2 ? ys : xs).push(value));
  }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

/** Every outline filled in one part of the fine print: where it lands on the wall, and how solid it is. */
function outlines(calls = []) {
  let matrix = [1, 0, 0, 1, 0, 0], ink;
  const kept = [], found = [];
  const times = ([a, b, c, d, e, f]) => {
    const [p, q, r, s, x, y] = matrix;
    matrix = [p*a + r*b, q*a + s*b, p*c + r*d, q*c + s*d, p*e + r*f + x, q*e + s*f + y];
  };
  for (const [name, ...n] of calls) {
    if (name === 'save') kept.push(matrix);
    else if (name === 'restore') matrix = kept.pop();
    else if (name === 'setTransform') matrix = n;
    else if (name === 'translate') times([1, 0, 0, 1, ...n]);
    else if (name === 'rotate') times([Math.cos(n[0]), Math.sin(n[0]), -Math.sin(n[0]), Math.cos(n[0]), 0, 0]);
    else if (name === 'scale') times([n[0], 0, 0, n[1], 0, 0]);
    else if (name === 'fillStyle') [ink] = n;
    else if (name === 'fill' && n[0]?.d) {
      const [a, b, c, d, e, f] = matrix, [x0, y0, x1, y1] = extent(n[0].d);
      const corners = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => [a*x + c*y + e, b*x + d*y + f]);
      const [left, right] = [Math.min, Math.max].map((pick) => pick(...corners.map(([x]) => x)));
      const [top, bottom] = [Math.min, Math.max].map((pick) => pick(...corners.map(([, y]) => y)));
      found.push({ d: n[0].d, left, right, top, bottom, turn: Math.atan2(b, a), solid: Number(String(ink).split(/[ ,]/).at(-1).replace(')', '')) });
    }
  }
  return found;
}

/** The words of a frame, as outlines. A letter stands on its feet, and a word is the letters in a row. */
function words({ fine }) {
  const letters = (part) => outlines(fine[part]);
  const [shield, block, ...rest] = letters('plaque');
  return { title: letters('terminal'), chat: letters('chat').filter(({ turn, d }) => turn === 0 && !d.startsWith('M0 0C')), shield, block, alumni: rest.slice(0, 6), signature: rest[6] };
}
/** Where a part of the fine print lies on the wall. */
const frame = ({ prints }, name) => { const { left, top, width, height } = prints.find((part) => part.name === name); return { left, top, right: left + width, bottom: top + height }; };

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

test('his own signature sits under ALUMNI inside the plaque, at every width', () => {
  // The outline from the About page, without the line under it.
  const about = fs.readFileSync(path.join(__dirname, '../../partials/layout/_about-signature.qmd'), 'utf8');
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

test('he looks out at the city for a good while', () => {
  // The collar across his back shows only while he faces the glass.
  for (let ms = 16600; ms <= 20200; ms += 100) {
    assert.ok(record(ms).calls.some(([name, x, y]) => name === 'moveTo' && x === -9 && y === -17.4), `he faces the glass at ${ms} ms`);
  }
});

/** His wings, left then right: the edge, how solid the wing is at a point, the shoulder, whether any of it shows, and whether it lies in front. Then his open eyes, each with a test for a point inside it, and the cups. */
function wings(calls) {
  let matrix = [1, 0, 0, 1, 0, 0], side = 0;
  let zoom = 1;
  const kept = [], found = [], eyes = [], cups = [];
  const times = ([a, b, c, d, e, f]) => {
    const [p, q, r, s, x, y] = matrix;
    matrix = [p*a + r*b, q*a + s*b, p*c + r*d, q*c + s*d, p*e + r*f + x, q*e + s*f + y];
  };
  const place = (x, y) => [matrix[0]*x + matrix[2]*y + matrix[4], matrix[1]*x + matrix[3]*y + matrix[5]];
  // From the wall back to the drawing's own coordinates
  const back = () => {
    const [a, b, c, d, e, f] = matrix, area = a*d - b*c;
    return ([x, y]) => [(d*(x - e) - c*(y - f))/area, (a*(y - f) - b*(x - e))/area];
  };
  calls.forEach(([name, ...n], i) => {
    if (name === 'save') kept.push([matrix, zoom]);
    else if (name === 'restore') [matrix, zoom] = kept.pop() || [matrix, zoom];
    else if (name === 'setTransform') { matrix = [1, 0, 0, 1, 0, 0]; [zoom] = n; }
    else if (name === 'translate') { times([1, 0, 0, 1, ...n]); if (n[1] === -14) side = n[0] === 0 ? 1 : 0; }
    else if (name === 'rotate') times([Math.cos(n[0]), Math.sin(n[0]), -Math.sin(n[0]), Math.cos(n[0]), 0, 0]);
    else if (name === 'scale') times([n[0], 0, 0, n[1], 0, 0]);
    else if (name === 'ellipse' && Math.abs(n[3]/n[2] - 3.3/2.5) < 1e-6) {
      const [x, y, rx, ry] = n, local = back();
      const inside = (point) => { const [px, py] = local(point); return Math.hypot((px - x)/rx, (py - y)/ry) < 1; };
      eyes.push({ centre: place(x, y), inside });
    }
    else if (name === 'ellipse' && n[1] === -6.4 && n[2] === 5) cups.push(place(0, -2));
    // Only a wing starts with one point and ten curves.
    else if (name === 'moveTo' && calls.slice(i + 1, i + 11).every(([curve]) => curve === 'quadraticCurveTo')) {
      const shoulder = place(0, 0);
      // How solid the wing is at a point: its root melts into the plumage, or passes behind him.
      const paint = calls.slice(i).find(([call]) => call === 'fillStyle').slice(1), local = back();
      const alpha = (colour) => Number(colour.split(',')[3].slice(0, -1));
      const solid = (point) => {
        if (paint.length < 5) return alpha(paint[0]);
        const [x, y] = local(point), [x0, y0, x1, y1, start, faint, end, full] = paint;
        const along = ((x - x0)*(x1 - x0) + (y - y0)*(y1 - y0))/Math.hypot(x1 - x0, y1 - y0)**2;
        const part = end > start ? Math.min(1, Math.max(0, (along - start)/(end - start))) : Number(along >= end);
        return alpha(faint) + part*(alpha(full) - alpha(faint));
      };
      // The edge itself, four steps to a curve.
      let from = n;
      const edge = calls.slice(i + 1, i + 11).flatMap(([, cx, cy, x, y]) => {
        const [fx, fy] = from;
        from = [x, y];
        return [.25, .5, .75, 1].map((u) => place((1 - u)**2*fx + 2*u*(1 - u)*cx + u*u*x, (1 - u)**2*fy + 2*u*(1 - u)*cy + u*u*y));
      });
      // A wing halfway to the front is drawn twice, in one place.
      found[side] = { zoom, edge, solid, shoulder, shown: Math.abs(matrix[0]*matrix[3] - matrix[1]*matrix[2]) > 1e-9, front: eyes.length > 0 };
    }
  });
  return Object.assign(found, { eyes, cups });
}

/** The furthest any point of a wing's edge moves from its shoulder, in pixels of the wall. */
const jump = (now, old) => Math.max(...now.edge.map(([x, y], n) => Math.hypot(x - now.shoulder[0] - old.edge[n][0] + old.shoulder[0], y - now.shoulder[1] - old.edge[n][1] + old.shoulder[1])))*now.zoom;

test('his wings never jump between frames, from one loop into the next', () => {
  assert.ok(jump({ zoom: 1.7, edge: [[4, 0]], shoulder: [0, 0] }, { edge: [[0, 0]], shoulder: [0, 0] }) > 6, 'the camera counts');
  let before = wings(record(0).calls);
  for (let frame = 1; frame <= 1800; frame += 1) {
    const now = wings(record((frame % 1800)*1000/60).calls);
    assert.ok(now[0] && now[1], `both wings at frame ${frame}`);
    now.forEach((wing, i) => {
      const old = before[i], { shoulder, shown } = wing;
      assert.ok(jump(wing, old) < 6, `wing ${i} jumps ${jump(wing, old).toFixed(1)} at ${(frame/60).toFixed(2)} s`);
      // A shoulder rides with him, and changes sides only while its wing is out of sight.
      if (shown && old.shown) assert.ok(Math.hypot(shoulder[0] - old.shoulder[0], shoulder[1] - old.shoulder[1]) < 7, `shoulder ${i} jumps at ${(frame/60).toFixed(2)} s`);
    });
    before = now;
  }
});

test('he leaves the empty cup on the counter as he lands, and it stays there until the camera has gone', () => {
  const empty = wings(record(7060).calls).cups[0];
  // Beside the machine, with its base above the bar's top at -15. Each cup is measured two above its base.
  assert.ok(empty[0] > 345 && empty[0] < 362 && empty[1] + 2 < -15, `set down at ${empty}`);
  for (let ms = 7060; ms < 16500; ms += 40) {
    const { cups } = wings(record(ms).calls);
    assert.ok(cups.some((cup) => Math.hypot(cup[0] - empty[0], cup[1] - empty[1]) < 1e-6), `the empty cup moves at ${ms} ms`);
  }
});

test('the landmarks stay while any of them is in the frame', () => {
  // The needle tower's own body, at its place in the city.
  const tower = (calls) => calls.findIndex(([name, x, y, w, h]) => name === 'fillRect' && [x, y, w, h].join() === '76,-68.2,16,1.5');
  for (const width of [184, 224, 280]) {
    let seen = 0;
    for (let ms = 0; ms < scene.cycle; ms += 100) {
      const { calls } = record(ms, true, width), at = tower(calls);
      // The sky and the far towers have the first two cameras of a frame, the landmarks the third.
      const layers = calls.filter(([name, scale]) => name === 'setTransform' && scale !== 1);
      const [, zoom, , , , dx] = layers[2];
      const inside = 92*zoom + dx > 0 && 76*zoom + dx < width;
      assert.ok(at >= 0 || !inside, `the tower is missing at ${width} dots, ${ms} ms`);
      seen += at >= 0;
    }
    assert.ok(seen > 40);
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

/** Is a point inside a closed edge? */
const within = (edge, [x, y]) => edge.reduce((inside, [ax, ay], i) => {
  const [bx, by] = edge.at(i - 1);
  return (ay > y) !== (by > y) && x < (bx - ax)*(y - ay)/(by - ay) + ax ? !inside : inside;
}, false);

test('his wings keep clear of his eyes', () => {
  let checked = 0;
  for (let ms = 0; ms < scene.cycle; ms += 50) {
    const now = wings(record(ms).calls);
    assert.ok(now[0] && now[1], `both wings at ${ms} ms`);
    // As he turns or leans, an eye slides out of sight past the root of the near wing, where the wing has melted away.
    for (const { edge, front, solid } of now) for (const eye of front ? now.eyes : []) {
      const over = [...edge.filter(eye.inside), ...within(edge, eye.centre) ? [eye.centre] : []];
      const cover = Math.max(0, ...over.map(solid));
      assert.ok(cover < .6, `a wing covers an eye at ${ms} ms, ${cover.toFixed(2)} solid`);
      checked += 1;
    }
  }
  assert.ok(checked > 200, `only ${checked} pairs compared`);
});

test('a wing is on the cup whenever he carries it on foot', () => {
  const far = ([ax, ay], [bx, by]) => Math.hypot(ax - bx, ay - by);
  const gap = ({ edge }, cup) => Math.min(...edge.map((point) => far(point, cup)));
  // One wing puts the empty cup down, fetches the full one, lifts it off the sill and sets it on the desk. The carried cup is the one that moves.
  for (const [side, start, end] of [[0, 4500, 4850], [1, 7300, 7800], [1, 20800, 21100], [0, 28450, 28750]]) {
    for (let ms = start; ms <= end; ms += 50) {
      const now = wings(record(ms).calls), before = wings(record(ms - 20).calls).cups;
      const moved = now.cups.map((cup, i) => far(cup, before[i])), carried = now.cups[moved.indexOf(Math.max(...moved))];
      assert.ok(Math.max(...moved) > .02, `a cup moves at ${ms} ms`);
      assert.ok(gap(now[side], carried) < 6, `${gap(now[side], carried).toFixed(1)} away at ${ms} ms`);
    }
  }
  // He has a wingtip on the full cup before he has steadied from the landing, and lifts it clear of the edge of the bar.
  // Each cup is measured two above its base, and the bar's top is at -15.
  const [tray, him] = [wings(record(7100).calls), wings(record(7850).calls)];
  const middle = (him[0].shoulder[0] + him[1].shoulder[0])/2;
  let full = tray.cups.reduce((a, b) => (b[0] > a[0] ? b : a));
  for (let ms = 7100; ms <= 7850; ms += 25) {
    const now = wings(record(ms).calls), last = full;
    full = now.cups.toSorted((a, b) => far(a, last) - far(b, last))[0];
    // His right eye, as we see it, reaches to 8 beside the middle and down to -13. A cup is ten wide and six high.
    if (full[1] - 4.4 < -13) assert.ok(full[0] - 5 - middle > 8, `the cup passes his eye at ${ms} ms`);
    if (ms <= 7450) assert.ok(gap(now[1], full) < 1.5, `${gap(now[1], full).toFixed(1)} away at ${ms} ms`);
    // It only comes down once it is beside him, clear of everything on the bar, and never passes his eyes.
    if (full[0] - middle > 15) assert.ok(full[1] + 2 < -15, `the cup dips to ${(full[1] + 2).toFixed(1)} at ${ms} ms`);
  }
  assert.ok(full[0] - middle < 10 && full[1] > -10, 'the full cup reaches his side');
  // Both hold it for each sip, between his shoulders.
  for (const ms of [8500, 9000, 9700, 21600, 22300, 25400, 26200]) {
    const now = wings(record(ms).calls), chest = [0, 1].map((axis) => (now[0].shoulder[axis] + now[1].shoulder[axis])/2);
    const held = now.cups.toSorted((a, b) => far(a, chest) - far(b, chest))[0];
    for (const wing of [now[0], now[1]]) assert.ok(gap(wing, held) < 7, `${gap(wing, held).toFixed(1)} away at ${ms} ms`);
  }
});

test('between sips the cup stays out at his side, with one wing on it and its handle in view', () => {
  // Straight under his beak, a cup looks like an open mouth.
  const away = ([ax, ay], [bx, by]) => Math.hypot(ax - bx, ay - by);
  for (const [side, start, end] of [[1, 7850, 8050], [1, 10250, 13150], [1, 21150, 21250], [0, 22850, 24850], [0, 26750, 27050]]) {
    for (let ms = start; ms <= end; ms += 50) {
      const now = wings(record(ms).calls), [left, right] = now;
      const middle = (left.shoulder[0] + right.shoulder[0])/2, height = left.shoulder[1];
      const held = now.cups.toSorted((a, b) => away(a, [middle, height + 10]) - away(b, [middle, height + 10]))[0];
      const out = (held[0] - middle)*(side ? 1 : -1);
      assert.ok(out > 8 && out < 12, `the cup is ${out.toFixed(1)} out at ${ms} ms`);
      const beak = now.eyes.length === 2 ? (now.eyes[0].centre[0] + now.eyes[1].centre[0])/2 : middle;
      assert.ok(Math.abs(held[0] - beak) > 7, `the cup is under his beak at ${ms} ms`);
      const holding = now[side];
      assert.ok(Math.min(...holding.edge.map((point) => away(point, held))) < 5 && (holding.front || !now.eyes.length), `no wing on the cup at ${ms} ms`);
    }
  }
});

/** The small Hermes in a frame: the picture laid on the screen, and where. The dance fills the screen, 36 wide. */
function small({ fine }) {
  const [call] = (fine.chat || []).filter(([name]) => name === 'drawImage').slice(-1);
  if (!call) return null;
  const [, canvas, x, y, wide, high] = call;
  return { canvas, x, y, wide, high, dancing: wide === 36, look: JSON.stringify(canvas.squares) };
}

test('the racks wake a small dancing Hermes, he makes way for the chat, and Hermes gives its answer a heart', () => {
  assert.equal(small(record(3400)), null, 'the screen is off until the fans turn');
  const poses = new Set();
  for (let ms = 3900; ms < 9800; ms += 50) {
    const shot = record(ms), him = small(shot);
    assert.ok(him?.dancing, `he dances at ${ms} ms`);
    assert.equal(words(shot).chat.length, 0, `no chat yet at ${ms} ms`);
    poses.add(him.look);
  }
  assert.ok(poses.size >= 45, `${poses.size} pictures`);
  // Then a smaller one stands beside the name, and stays there while the chat is on.
  for (const width of [184, 224]) for (const ms of [10500, 12000, 14300]) {
    const shot = record(ms, true, width), him = small(shot);
    assert.ok(him && !him.dancing, `he is there at ${ms} ms`);
    const { chat } = words(shot), room = frame(shot, 'chat'), zoom = (room.right - room.left)/36;
    assert.equal(chat.length, 4, `open at ${ms} ms`);
    assert.ok(room.left + (him.x + him.wide - 281)*zoom < chat[0].left, 'beside the name');
    assert.ok(him.x > 281 + 1.5 && him.y > -49.5 + 1.5, 'inside the screen');
  }
  assert.equal(record(29900).fine.chat, undefined);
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

/** A colour as [hue in degrees, relative luminance]. */
function read(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)/255), high = Math.max(r, g, b), span = high - Math.min(r, g, b);
  const hue = span ? 60*(high === r ? ((g - b)/span + 6)%6 : high === g ? (b - r)/span + 2 : (r - g)/span + 4) : NaN;
  const [x, y, z] = [r, g, b].map((v) => (v <= .04045 ? v/12.92 : ((v + .055)/1.055)**2.4));
  return [hue, .2126*x + .7152*y + .0722*z];
}
/** The colours of one skin by part, since both list the same ramps in the same order. */
function skin(room) {
  return Object.fromEntries([...'CDWKGBLMN'].map((part, i) => [part, sprite.INKS[room][i + 1]]));
}

/** One step of the dance, as rows of the letters its parts are set in. */
function drawn({ wide, high, cells }) {
  return Array.from({ length: high }, (_, y) => Array.from(cells.slice(y*wide, (y + 1)*wide), (ink) => ' CDWKGBLMN'[ink]).join(''));
}

test('the small Hermes is a few flat blocks, as plain as the film round him, and never leaves his screen', () => {
  // His coat, wings, face, eyes, beak and blush each have one colour, so there is no shading on him.
  assert.equal(new Set(sprite.INKS.night.slice(1, 7)).size, 6);
  assert.equal(sprite.INKS.night.length, 10, 'and three for the meter');
  for (let step = 3; step < sprite.LENGTH; step++) {
    const rows = drawn(sprite.dance(step, .5)), his = rows.flatMap((row, y) => [...row].flatMap((part, x) => ('CDWKGB'.includes(part) ? [[x, y, part]] : [])));
    assert.ok(his.every(([x, y]) => x > 2 && x < sprite.WIDE - 3 && y > 2), `inside the screen at step ${step}`);
    const parts = new Set(his.map(([, , part]) => part)), turning = step >= 43 && step <= 49;
    if (!turning) assert.equal([...parts].sort().join(''), 'BCDGKW', `his whole face at step ${step}`);
    // He is plain inside: at most three in ten neighbouring squares of his differ in colour. Texture or shading would make it more.
    const pairs = rows.flatMap((row) => [...row].map((part, x) => part + (row[x + 1] || ' '))).filter(([one, two]) => 'CDWKGB'.includes(one) && 'CDWKGB'.includes(two));
    const edges = pairs.filter(([one, two]) => one !== two).length/pairs.length;
    assert.ok(edges <= .3, `${edges.toFixed(2)} of his squares meet another colour at step ${step}`);
    // Two ears stand at the corners of a broad head, with nothing between them.
    const top = rows.findIndex((row) => row.includes('C')), ears = rows[top].match(/C+/g);
    assert.equal(ears.length, 2, `two ears at step ${step}`);
    // The film's top edge fades while the camera is close, so he dances lower then.
    if (step > 54) assert.ok(Math.min(...his.map(([, y]) => y)) >= 7, `his ears at step ${step}`);
  }
  assert.ok(!drawn(sprite.dance(sprite.LENGTH + 3, 1)).join('').match(/[CDWKGB]/), 'he has left over the top');
});

test('he wears the colours of the room, by night and by day, and stands clear of the screen in both', () => {
  // The darkest dots of each wall, which his screen is made of
  const screens = { night: '#06191f', day: '#12525a' }, skins = { night: skin('night'), day: skin('day') };
  for (const [room, screen] of Object.entries(screens)) {
    const { C, D, W, K, G, L, N } = skins[room], bright = (hex) => read(hex)[1] + .05, against = (one, two = screen) => Math.max(bright(one)/bright(two), bright(two)/bright(one));
    for (const hex of [C, D]) assert.ok(read(hex)[0] > 170 && read(hex)[0] < 200, `${hex} is one of the teals of the film`);
    assert.ok(read(G)[0] > 15 && read(G)[0] < 45, `${G} is warm`);
    assert.ok(against(C) >= 3, `coat ${against(C).toFixed(1)}:1 by ${room}`);
    assert.ok(against(W) >= 7, `face ${against(W).toFixed(1)}:1 by ${room}`);
    assert.ok(against(W, K) >= 7 && against(L, N) >= 3, `eyes on his face and lit cells beside dark ones, by ${room}`);
  }
  for (const part of 'CDW') assert.ok(read(skins.night[part])[1] < read(skins.day[part])[1], 'dimmer at night');
  const [dark, light] = [true, false].map((night) => new Set(small(record(9000, night)).canvas.squares.map(([colour]) => colour.split(' ')[0])));
  assert.ok(dark.size >= 6 && light.size >= 6, 'he is drawn in both');
  assert.ok([...dark].every((hex) => sprite.INKS.night.includes(hex)) && [...light].every((hex) => sprite.INKS.day.includes(hex)), 'each theme uses its own skin');
});

test('his squares are enlarged by a whole number and only ever taken down, so they stay even as the camera moves', () => {
  for (const [width, size] of [[184, 5], [224, 5], [224, 10]]) for (const ms of [4400, 5400, 7000, 9000, 12000]) {
    const shot = record(ms, true, width, size), him = small(shot), room = frame(shot, 'chat');
    const across = him.dancing ? sprite.WIDE : 10, by = him.canvas.width/across, on = him.wide*(room.right - room.left)/36*size;
    assert.ok(Number.isInteger(by), `${by} pixels to a square`);
    assert.ok(him.canvas.width >= on - 1 && him.canvas.width < on + across + 1, `${him.canvas.width} pixels taken down to ${on.toFixed(1)}`);
    assert.ok(him.canvas.squares.length > 20, `he is drawn at ${ms} ms`);
    assert.ok(him.canvas.squares.every(([, ...at]) => at.every((value) => value%by === 0)), 'whole squares');
  }
});

test('he is drawn no finer than the film: one of his squares is always larger than a dot of the wall', () => {
  for (const width of [184, 224]) for (const ms of [8200, 9000, 9700]) {
    const shot = record(ms, true, width), him = small(shot), room = frame(shot, 'chat');
    const dots = him.wide*(room.right - room.left)/36/sprite.WIDE;
    assert.ok(dots > 1.1 && dots < 2, `a square covers ${dots.toFixed(2)} dots at ${ms} ms on a wall of ${width}`);
  }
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
  assert.ok(at(14780)[0] === 0 && at(14780)[1] < 33, 'the line shrinks');
  assert.deepEqual(at(14900), [0, 0], 'dark again');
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

test('the label for screen readers tells of the chatbot, on both pages and as built', () => {
  for (const file of ['projects/index.qmd', 'resume.qmd', 'docs/projects/index.html', 'docs/resume.html']) {
    const [canvas] = fs.readFileSync(path.join(__dirname, '../..', file), 'utf8').match(/<canvas[^>]*aria-label="[^"]*"[^>]*>/) || [];
    assert.ok(canvas, `${file} has a labelled canvas`);
    assert.match(canvas, /aria-label="[^"]*chatbot[^"]*"/, file);
  }
});

test('the signs of the city are real katakana, and the band under the big screen loops without a jump', () => {
  const source = fs.readFileSync(path.join(__dirname, '../../assets/projects/owlcot-scene.js'), 'utf8');
  const strokes = Object.fromEntries([...source.match(/const KANA = \{([\s\S]*?)\n\};/)[1].matchAll(/"?([^\s",:]+)"?: "([^"]+)"/g)].map(([, letter, d]) => [d, letter]));
  // Each letter is stroked twice, a soft tube and then its bright core.
  const read = (calls = []) => calls.filter(([name, shape]) => name === 'stroke' && strokes[shape?.d]).map(([, shape]) => strokes[shape.d]).filter((_, i) => i % 2).join('');
  const seen = new Set();
  for (let ms = 0; ms < scene.cycle; ms += 500) seen.add(read(record(ms, true, 280).fine.sign));
  const said = [...seen].join(' ');
  for (const word of ['フクロウカフェ', 'エスプレッソ', 'マディソン']) assert.ok(said.includes(word), `${word} in ${said}`);
  assert.equal(read(record(18000).fine.coffee), 'コ|ヒ|');
  assert.ok('コーヒー・エスプレッソ・フクロウカフェ・'.repeat(2).includes(read(record(18000).fine.band)) && read(record(18000).fine.band).length > 6);
  assert.equal(read(record(29999).fine.band).slice(0, 7), read(record(0).fine.band).slice(0, 7), 'the last frame runs into the first');
  assert.equal(record(9000).fine.band, undefined, 'dark while the racks stand in front of it');
});

test('the espresso machine stands in a kitchen, which never covers the window he looks out of', () => {
  const wall = (calls) => calls.some(([name, x, y, w, h]) => name === 'fillRect' && [x, y, w, h].join() === '346,-98,86,98');
  for (const night of [true, false]) assert.ok(wall(record(9000, night).calls), 'the stone wall behind the machine');
  // The camera's right edge while he looks out at the city
  for (const width of [184, 224, 280]) for (let ms = 16600; ms <= 20200; ms += 200) {
    const { calls } = record(ms, true, width), at = calls.findIndex(([name, x, , w]) => name === 'fillRect' && x === 346 && w === 86);
    assert.ok(at > 0, `the kitchen is drawn at ${ms} ms`);
    const [, zoom, , , , dx] = calls.slice(0, at).findLast(([name, scale, , , , x]) => name === 'setTransform' && scale !== 1 && x !== 0);
    assert.ok(346*zoom + dx >= width, `the kitchen is out of the frame at ${ms} ms on a wall of ${width}`);
  }
});

test('by day a haze calms the scene while the camera sweeps, and Hermes stays in front of it', () => {
  const hazes = (ms, night) => record(ms, night).calls.flatMap(([name, x, y, w, h], i, calls) => (name === 'fillRect' && [x, y, w, h].join() === '0,0,224,90' && String(calls[i - 1][1]).startsWith('rgba(247,') ? [i] : []));
  for (const ms of [5800, 14500, 27900]) {
    const { calls } = record(ms, false), found = hazes(ms, false), hermes = wings(calls.slice(found[1])).cups;
    assert.equal(found.length, 2, `over the city and over the room at ${ms} ms`);
    assert.ok(hermes.length, `he and his cup come after the haze at ${ms} ms`);
    // The camera has to come back after the haze, or everything after it lands off the wall.
    assert.ok(calls[found[1] + 1][0] === 'setTransform' && calls[found[1] + 1][1] !== 1, `the camera is back at ${ms} ms`);
    assert.equal(hazes(ms, true).length, 0, 'none at night');
  }
  // The first pan to the racks keeps its own dimming, so MORNINGSTAR stays in view.
  for (const ms of [500, 2500, 3000, 9000, 12000, 18000]) assert.equal(hazes(ms, false).length, 0, `clear at ${ms} ms`);
});
