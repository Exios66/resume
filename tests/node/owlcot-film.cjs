// What the tests of the film share. It has no tests of its own. The film is assets/projects/owlcot*.js, the scene at the foot of Projects and the résumé.
//
// The tests are in seven files, by what a visitor would see go wrong. Put a new one where its failure would show:
//   owlcot-drawing     a frame cannot be drawn, or the loop does not close
//   owlcot-player      it runs badly, or readers with their own settings are left out
//   owlcot-lettering   words cannot be read
//   owlcot-screens     the terminal or the chat shows the wrong thing at the wrong time
//   owlcot-hermes      Hermes, his wings, his cups and his hearts
//   owlcot-dancer      the small pixel-art Hermes on the screen
//   owlcot-setting     the city, the kitchen, the machines and the light
// Each test has to fail when the thing it names is broken: break it by hand once, and see that it does.
//
// owlcot-scene.js is a pure function of time, so a stand-in canvas that writes down every call is enough to check it without a browser.
// What needs a real browser (pausing, reduced motion, system colours, printing) is in tests/browser/test_browser.py, under -k owlcot.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.join(__dirname, '../..');
const text = (file) => fs.readFileSync(path.join(root, file), 'utf8');

let scene, sprite;
/** Both modules of the film: before(async () => ({ scene, sprite } = await film)). */
const film = Promise.all(['sprite', 'scene'].map((name) => import(pathToFileURL(path.join(root, `assets/projects/owlcot-${name}.js`)))))
  .then((modules) => { [sprite, scene] = modules; return { scene, sprite }; });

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
    // Each method is made once a frame, because thousands of frames are recorded.
    get(target, name) {
      if (name in target) return target[name];
      if (name.endsWith('Gradient')) return target[name] = gradient;
      return target[name] = (...args) => {
        if (name === 'save') deepest = Math.max(deepest, ++depth);
        if (name === 'restore') depth -= 1;
        calls.push([name, ...(args.some(Array.isArray) ? args.flat() : args)]);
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
  const source = text('assets/projects/owlcot.js').replace('import("./owlcot-scene.js")', 'loaded');
  new Function(...Object.keys(page), source)(...Object.values(page));
  // Until its first frame is drawn, however busy the machine is
  for (let i = 0; i < 1000 && !painted; i++) await new Promise((done) => setImmediate(done));
  await new Promise((done) => setImmediate(done));
  return { button, log, step(ms) { now += ms; const due = [...waiting.values()]; waiting.clear(); due.forEach((run) => run(now)); } };
}

/** Find the cup by its rim, and read the transform applied to the porcelain. */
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

/** The small Hermes in a frame: the picture laid on the screen, and where. The dance fills the screen, 36 wide. */
function small({ fine }) {
  const [call] = (fine.chat || []).filter(([name]) => name === 'drawImage').slice(-1);
  if (!call) return null;
  const [, canvas, x, y, wide, high] = call;
  return { canvas, x, y, wide, high, dancing: wide === 36, look: JSON.stringify(canvas.squares) };
}

/** The colours of one skin by part. */
function skin(room) {
  return Object.fromEntries([...'CDWKGBLMN'].map((part, i) => [part, sprite.INKS[room][i + 1]]));
}

module.exports = { film, text, record, all, flat, play, tiltedCup, outlines, words, frame, wings, small, skin };
