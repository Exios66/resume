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
  const signature = scene.paint(context, width, 90, ms, night);
  return { calls, depth, deepest, signature };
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

/** Run the player against a stand-in page. step(ms) moves the clock on and runs the waiting frames. arcs holds the dots it draws one by one. */
async function play(paint, signature = null) {
  const arcs = [];
  const context = new Proxy({}, { get: (target, name) => {
    if (name in target) return target[name];
    if (name === 'getImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
    if (name === 'createImageData') return (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
    if (name === 'createLinearGradient') return () => ({ addColorStop() {} });
    if (name === 'arc') return (...dot) => { arcs.push(dot); };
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
    loaded: Promise.resolve({ ...scene, paint: (...args) => { now += paint(args[3]); return signature; } }),
  };
  const source = fs.readFileSync(path.join(__dirname, '../../assets/projects/owlcot.js'), 'utf8').replace('import("./owlcot-scene.js")', 'loaded');
  new Function(...Object.keys(page), source)(...Object.values(page));
  await new Promise((done) => setTimeout(done, 20));
  return { button, arcs, step(ms) { now += ms; const due = [...waiting.values()]; waiting.clear(); due.forEach((run) => run(now)); } };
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

test('the player engraves the signature where the scene puts it, one fine dot for each mark', async () => {
  const signature = { rows: ['1.2.', '.3.1'], left: 10, top: 20, across: 2, fade: 8, alpha: 1 };
  const signed = await play(() => 1, signature), plain = await play(() => 1);
  signed.arcs.length = plain.arcs.length = 0;
  signed.step(17); plain.step(17);
  assert.equal(plain.arcs.length, 0, 'nothing to engrave');
  assert.equal(signed.arcs.length, 4, 'a dot for each mark');
  // Five pixels to a wall dot, and here two marks to a wall dot.
  const middles = signed.arcs.map(([x, y]) => [x, y]).sort(([a, b], [c, d]) => b - d || a - c);
  assert.deepEqual(middles, [[51.25, 101.25], [56.25, 101.25], [53.75, 103.75], [58.75, 103.75]]);
  assert.ok(signed.arcs.every(([, , radius]) => radius < 2.5), 'finer than the wall');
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

/** The dots of each sharp word in a frame, drawn on the wall's own grid. */
function words(calls) {
  const found = [];
  calls.forEach(([name, ...transform], i) => {
    if (name !== 'setTransform' || transform.join() !== '1,0,0,1,0,0' || calls[i + 1][0] !== 'fillStyle') return;
    const dots = [];
    for (let n = i + 2; calls[n]?.[0] === 'fillRect' && calls[n][3] === 1 && calls[n][4] === 1; n += 2) dots.push(calls[n].slice(1, 3));
    if (dots.length) found.push(dots);
  });
  const word = (columns, rows) => found.find((dots) => { const size = [0, 1].map((axis) => span(dots, axis)).map(([from, to]) => to - from); return size[0] === columns && size[1] === rows; });
  return { chat: word(15, 5), alumni: word(25, 5), title: word(45, 7) || word(55, 7), count: found.length };
}
const span = (dots, axis) => [Math.min(...dots.map((dot) => dot[axis])), Math.max(...dots.map((dot) => dot[axis])) + 1];

test('the Morningstar title lands on whole dots inside the monitor, on a phone and on a desktop', () => {
  for (const [width, columns] of [[184, 45], [192, 45], [224, 55], [280, 55]]) {
    for (const ms of [900, 1300, 1700, 1900, 2300]) {
      const { calls } = record(ms, true, width);
      const { alumni, title } = words(calls);
      assert.ok(alumni && title, `both words at ${width} dots, ${ms} ms`);
      assert.ok([...alumni, ...title].flat().every(Number.isInteger), 'whole dots');
      const [left, right] = span(title, 0), [top, bottom] = span(title, 1);
      assert.equal(right - left, columns);
      assert.equal(bottom - top, 7);
      // The glass of the monitor, through the camera that was set when it was drawn.
      const glass = calls.findIndex(([name, x, y, w]) => name === 'roundRect' && x === 29.8 && w === 47.4);
      const [, zoom, , , , dx, dy] = calls.slice(0, glass).findLast(([name, scale]) => name === 'setTransform' && scale !== 1);
      const [, x, y, w, h] = calls[glass];
      assert.ok(left >= x*zoom + dx + 2 && right <= (x + w)*zoom + dx - 2, `margins at ${width} dots, ${ms} ms`);
      assert.ok(top > y*zoom + dy && bottom < (y + h)*zoom + dy);
    }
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
  const lengths = [300, 900, 1700].map((ms) => chartLine(record(ms).calls).length);
  assert.ok(lengths[0] < lengths[1] && lengths[1] < lengths[2] && lengths[2] < 64, `it grows as he types: ${lengths}`);
  for (const ms of [1900, 2300]) {
    const line = chartLine(record(ms).calls), heights = line.map(([, height]) => height);
    assert.equal(line.length, 64, `whole line at ${ms} ms`);
    [72.3, 32.9].forEach((value, axis) => assert.ok(Math.abs(line.at(-1)[axis] - value) < 1e-6, 'it ends at the top right'));
    assert.equal(Math.max(...heights), heights.at(-1), 'its highest point');
    assert.ok(heights.some((height, i) => i && height < heights[i - 1]), 'with dips on the way');
  }
});

test('his signature sits under ALUMNI inside the plaque, at every width', () => {
  for (const width of [184, 200, 224, 280]) {
    for (const ms of [0, 1700, 29300, 29700]) {
      const { calls, signature: { rows, left, top, across } } = record(ms, true, width);
      assert.ok(rows.every((row) => row.length === rows[0].length && /^[.123]+$/.test(row)));
      const bottom = top + rows.length*across/rows[0].length;
      assert.ok(top > span(words(calls).alumni, 1)[1], `clear of ALUMNI at ${width} dots, ${ms} ms`);
      const board = calls.findIndex(([name, x, y, w, h]) => name === 'fillRect' && [x, y, w, h].join() === '-8,-49,33,30');
      const [, zoom, , , , dx, dy] = calls.slice(0, board).findLast(([name, scale]) => name === 'setTransform' && scale !== 1);
      assert.ok(left > -8*zoom + dx && left + across < 25*zoom + dx && bottom < -19*zoom + dy, `inside at ${width} dots, ${ms} ms`);
    }
  }
  assert.equal(record(9000).signature, null, 'nothing to engrave at the bar');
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
  const chart = (calls) => calls.some(([name, x, y]) => name === 'moveTo' && Math.abs(x - 48.9) < 1e-6 && Math.abs(y + 22.1) < 1e-6);
  for (const width of [184, 224]) {
    for (let ms = 800; ms <= 2900; ms += 100) assert.ok(words(record(ms, true, width).calls).title, `written at ${ms} ms`);
    for (let ms = 3500; ms <= scene.cycle + 100; ms += 100) {
      const { calls } = record(ms, true, width);
      assert.equal(words(calls).title, undefined, `gone at ${ms} ms`);
      assert.ok(!chart(calls), `no chart at ${ms} ms`);
      // Only the plaque's own lettering and the chat's name are left, so no half-written title either.
      assert.equal(words(calls).count, words(calls).chat ? 2 : 1, `an empty prompt at ${ms} ms`);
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

test('the racks wake the chatbot, it answers a few words at a time, and he gives the answer a heart', () => {
  const named = (calls) => { const { chat } = words(calls); return Boolean(chat); };
  // The words of the answer are the only boxes this tall that start inside the screen.
  const said = (calls) => calls.filter(([name, x, , , h]) => name === 'fillRect' && h === 1.1 && x > 281 && x < 317).length;
  // The fans turn first. The chat opens after the screen has started, and is off again before the loop ends.
  for (const [ms, open] of [[3100, false], [3500, false], [4500, true], [9000, true], [12000, true], [17500, false], [29900, false]]) {
    for (const width of [184, 224]) assert.equal(named(record(ms, true, width).calls), open, `${open ? 'open' : 'closed'} at ${ms} ms, ${width} dots`);
  }
  let before = 0;
  for (let ms = 10900; ms <= 12700; ms += 50) {
    const now = said(record(ms).calls);
    assert.ok(now >= before && now <= before + 2, `${before} then ${now} words at ${ms} ms`);
    before = now;
  }
  assert.equal(said(record(11000).calls), 0, 'nothing is said before he turns to it');
  assert.equal(before, 13, 'the whole answer');
  // His left wingtip is on the screen when the heart appears beside the answer.
  const tip = wings(record(12680).calls)[0].edge;
  assert.ok(Math.min(...tip.map(([x, y]) => Math.hypot(x - 308, y + 31.1))) < 2, 'his wing touches the screen');
});

test('the label for screen readers tells of the chatbot, on both pages and as built', () => {
  for (const file of ['projects/index.qmd', 'resume.qmd', 'docs/projects/index.html', 'docs/resume.html']) {
    const [canvas] = fs.readFileSync(path.join(__dirname, '../..', file), 'utf8').match(/<canvas[^>]*aria-label="[^"]*"[^>]*>/) || [];
    assert.ok(canvas, `${file} has a labelled canvas`);
    assert.match(canvas, /aria-label="[^"]*chatbot[^"]*"/, file);
  }
});
