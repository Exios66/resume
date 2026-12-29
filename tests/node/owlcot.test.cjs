// The Projects footer scene, drawn on a plain array instead of a browser canvas.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '../../assets/projects/owlcot.js'), 'utf8');

function surface() {
  let canvas;
  const context = {
    fillStyle: '',
    fillRect(x, y, w, h) {
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
        if (i >= 0 && j >= 0 && i < canvas.width && j < canvas.height) canvas.cells[j * canvas.width + i] = context.fillStyle;
      }
    },
    drawImage() {},
    createPattern: () => 'dots',
  };
  canvas = { cells: [], style: {}, getContext: () => context };
  return canvas;
}

/** Load the scene at a content width, pixel ratio and theme. frame(ms) returns the logical grid. */
function scene(width, ratio = 1, theme = 'dark') {
  const surfaces = [];
  const element = () => ({ textContent: '...', addEventListener() {}, setAttribute() {}, classList: { toggle() {} } });
  const canvas = { style: {}, getContext: () => ({ drawImage() {}, fillRect() {}, createPattern: () => 'dots' }) };
  const figure = { clientWidth: width, querySelector: (q) => (q === 'canvas' ? canvas : element()) };
  const observer = class { observe() {} };
  const globals = {
    document: {
      querySelector: () => figure, documentElement: {}, addEventListener() {},
      createElement: () => (surfaces.push(surface()), surfaces.at(-1)),
    },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    getComputedStyle: () => ({ colorScheme: theme, getPropertyValue: () => '#fe01b1' }),
    IntersectionObserver: observer, ResizeObserver: observer, MutationObserver: observer,
    devicePixelRatio: ratio, performance, setTimeout, clearTimeout,
  };
  const load = new Function(...Object.keys(globals), `${source}\nreturn { draw, cycle, palette: () => palette };`);
  const api = load(...Object.values(globals));
  const grid = surfaces[0];
  return { ...api, canvas, grid, frame: (ms) => (api.draw(ms), grid.cells.slice()) };
}

const changed = (a, b) => a.filter((cell, i) => cell !== b[i]).length;

test('the loop closes without a jump', () => {
  for (const width of [333, 1118]) {
    const { frame, cycle } = scene(width);
    // Only the wing that types the first key may move.
    assert.ok(changed(frame(cycle - 1), frame(0)) <= 20, `${width}px`);
  }
});

test('one canvas pixel covers a whole number of screen pixels on wide pages', () => {
  for (const [width, ratio] of [[1118, 1], [1118, 2], [1118, 3], [1022, 1], [1022, 2]]) {
    const { canvas } = scene(width, ratio);
    const zoom = parseFloat(canvas.style.width) * ratio / canvas.width;
    assert.equal(zoom, Math.round(zoom), `${width}px at ${ratio}x`);
    const over = parseFloat(canvas.style.width) - width;
    assert.ok(over >= 0 && over < 5, `${width}px at ${ratio}x runs ${over}px past the frame`);
  }
  const phone = scene(333, 3).canvas;
  assert.equal(phone.width, 184 * 5);
  assert.equal(phone.style.width, '');
});

test('the cup stands out from his plumage while he sips', () => {
  for (const theme of ['dark', 'light']) {
    const { frame, grid, palette } = scene(1118, 1, theme);
    const cells = frame(8110), left = grid.width - 47 - 13 - 4;
    const at = (x, y) => palette().indexOf(cells[y * grid.width + x]);
    // The rim, the coffee under it and the gap above it.
    assert.deepEqual([at(left + 3, 52), at(left + 3, 53)], [0, 4], theme);
    assert.notEqual(at(left + 3, 54), at(left + 3, 53), theme);
  }
});
