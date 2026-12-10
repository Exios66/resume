// Run from the repository root: node --test tests/node/theme.test.cjs
// Execute the real head script and site.js theme block in isolated contexts with a minimal DOM.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

function script(name) {
  const html = readFileSync(path.join(__dirname, '..', '..', 'partials', 'layout', name), 'utf8');
  const match = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(match, `Missing executable script in ${name}`);
  return match[1];
}

const bootstrap = script('head.html');
// The theme toggle and print button live in site.js between two marker lines; run that block alone.
function controlsBlock() {
  const js = readFileSync(path.join(__dirname, '..', '..', 'assets', 'js', 'site.js'), 'utf8');
  const match = js.match(/\/\/ theme-controls:start[^\n]*\n([\s\S]*?)\/\/ theme-controls:end/);
  assert.ok(match, 'Missing theme-controls block in site.js');
  return match[1];
}
const controls = controlsBlock();

function element() {
  const attributes = new Map();
  const styles = new Map();
  const listeners = new Map();
  const classes = new Set();
  return {
    textContent: '',
    classList: {
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
      contains: (name) => classes.has(name),
    },
    style: { setProperty: (name, value) => styles.set(name, value), getPropertyValue: (name) => styles.get(name) ?? '' },
    getBoundingClientRect: () => ({ left: 1000, top: 20, width: 40, height: 40 }),
    getAttribute: (name) => attributes.get(name) ?? null,
    setAttribute: (name, value) => attributes.set(name, value),
    addEventListener(name, callback) {
      const callbacks = listeners.get(name) ?? [];
      callbacks.push(callback);
      listeners.set(name, callbacks);
    },
    click(event = {}) {
      for (const callback of listeners.get('click') ?? []) callback(event);
    },
  };
}

function environment({ saved = null, dark = false, storageFails = false,
                       togglePresent = true, printPresent = true, reduced = false,
                       transitions = false, forced = false } = {}) {
  const root = element();
  const toggle = element();
  const sun = { hidden: true };
  const moon = { hidden: false };
  toggle.querySelector = (selector) => ({ '.i-sun': sun, '.i-moon': moon })[selector] ?? null;
  const print = element();
  const writes = [];
  let printCalls = 0;
  let nextTimer = 1;
  const timers = new Map();
  function setTimeout(callback) {
    const id = nextTimer++;
    timers.set(id, callback);
    return id;
  }
  function clearTimeout(id) {
    timers.delete(id);
  }
  function flushTimers() {
    const pending = [...timers.entries()];
    timers.clear();
    for (const [, callback] of pending) callback();
  }
  // A stand-in for document.startViewTransition: it records the update callback and lets a test run it
  // and then settle the transition, as the browser would after the snapshot.
  const started = [];
  function startViewTransition(update) {
    let settle;
    const finished = new Promise((resolve) => { settle = resolve; });
    const transition = { update, finished, run() { update(); settle(); } };
    started.push(transition);
    return transition;
  }
  const context = vm.createContext({
    document: {
      documentElement: root,
      ...(transitions ? { startViewTransition } : {}),
      querySelector(selector) {
        if (selector === '.theme-toggle') return togglePresent ? toggle : null;
        if (selector === '.print-btn') return printPresent ? print : null;
        throw new Error(`Unexpected selector: ${selector}`);
      },
    },
    localStorage: {
      getItem(key) {
        assert.equal(key, 'theme');
        if (storageFails) throw new Error('Storage denied');
        return saved;
      },
      setItem(key, value) {
        if (storageFails) throw new Error('Storage denied');
        writes.push([key, value]);
      },
    },
    window: {
      matchMedia(query) {
        if (query === '(prefers-reduced-motion: reduce)') return { matches: reduced };
        if (query === '(forced-colors: active)') return { matches: forced };
        assert.equal(query, '(prefers-color-scheme: dark)');
        return { matches: dark };
      },
      setTimeout,
      clearTimeout,
      innerWidth: 1280,
      innerHeight: 900,
      print() { printCalls += 1; },
    },
  });
  // Inline scripts may call timers without a window qualifier.
  context.setTimeout = setTimeout;
  context.clearTimeout = clearTimeout;
  return { root, toggle, print, writes, context, started, printCalls: () => printCalls, flushTimers,
    pendingTimers: () => timers.size };
}

function assertTheme(ui, theme) {
  assert.equal(ui.root.getAttribute('data-theme'), theme);
  assert.equal(ui.toggle.getAttribute('aria-label'),
    theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  // The button shows the icon of the theme it offers: sun while dark, moon while light.
  assert.equal(ui.toggle.getAttribute('data-mode'), theme);
  const sun = ui.toggle.querySelector('.i-sun');
  const moon = ui.toggle.querySelector('.i-moon');
  assert.equal(sun.hidden, theme !== 'dark');
  assert.equal(moon.hidden, theme === 'dark');
}

for (const saved of ['light', 'dark']) {
  test(`saved ${saved} theme overrides the opposite system preference before paint`, () => {
    const ui = environment({ saved, dark: saved === 'light' });
    vm.runInContext(bootstrap, ui.context);
    assert.equal(ui.root.getAttribute('data-theme'), saved);
    vm.runInContext(controls, ui.context);
    assertTheme(ui, saved);
    assert.deepEqual(ui.writes, []);
    ui.toggle.click();
    const next = saved === 'light' ? 'dark' : 'light';
    assertTheme(ui, next);
    assert.deepEqual(ui.writes, [['theme', next]]);
  });
}

for (const saved of [null, '', 'sepia', 'DARK', ' light ']) {
  for (const dark of [false, true]) {
    test(`invalid or missing saved theme ${JSON.stringify(saved)}, system dark=${dark}`, () => {
      const ui = environment({ saved, dark });
      vm.runInContext(bootstrap, ui.context);
      assert.equal(ui.root.getAttribute('data-theme'), null);
      vm.runInContext(controls, ui.context);
      assert.equal(ui.toggle.getAttribute('aria-label'),
        dark ? 'Switch to light theme' : 'Switch to dark theme');
      assert.equal(ui.toggle.getAttribute('data-mode'), dark ? 'dark' : 'light');
      assert.deepEqual(ui.writes, []);
      ui.toggle.click();
      assertTheme(ui, dark ? 'light' : 'dark');
      ui.toggle.click();
      assertTheme(ui, dark ? 'dark' : 'light');
      assert.deepEqual(ui.writes, [
        ['theme', dark ? 'light' : 'dark'], ['theme', dark ? 'dark' : 'light'],
      ]);
    });
  }
}

for (const dark of [false, true]) {
  test(`storage access errors still allow toggling, system dark=${dark}`, () => {
    const ui = environment({ dark, storageFails: true });
    vm.runInContext(bootstrap, ui.context);
    assert.equal(ui.root.getAttribute('data-theme'), null);
    vm.runInContext(controls, ui.context);
    ui.toggle.click();
    assertTheme(ui, dark ? 'light' : 'dark');
    ui.toggle.click();
    assertTheme(ui, dark ? 'dark' : 'light');
    assert.deepEqual(ui.writes, []);
  });
}

for (const togglePresent of [false, true]) {
  test(`print cancels link navigation and opens one dialog, toggle present=${togglePresent}`, () => {
    const ui = environment({ togglePresent });
    vm.runInContext(controls, ui.context);
    assert.equal(ui.printCalls(), 0);
    let prevented = 0;
    ui.print.click({ preventDefault() { prevented += 1; } });
    assert.equal(prevented, 1);
    assert.equal(ui.printCalls(), 1);
    assert.deepEqual(ui.writes, []);
  });
}

test('theme toggle works on pages without a print button', () => {
  const ui = environment({ printPresent: false });
  vm.runInContext(controls, ui.context);
  ui.toggle.click();
  assertTheme(ui, 'dark');
  assert.equal(ui.printCalls(), 0);
});

test('pages without either control initialize safely', () => {
  const ui = environment({ printPresent: false, togglePresent: false });
  vm.runInContext(controls, ui.context);
  assert.equal(ui.root.getAttribute('data-theme'), null);
  assert.equal(ui.printCalls(), 0);
  assert.deepEqual(ui.writes, []);
});

for (const reduced of [false, true]) {
  test(`motion class is set only without a reduced-motion preference, reduced=${reduced}`, () => {
    const ui = environment({ reduced });
    vm.runInContext(bootstrap, ui.context);
    assert.equal(ui.root.classList.contains('js-motion'), !reduced);
  });
}

test('theme click adds theme-switching then clears it after the queued cleanup', () => {
  const ui = environment({ saved: 'light', reduced: false });
  vm.runInContext(bootstrap, ui.context);
  vm.runInContext(controls, ui.context);
  ui.toggle.click();
  assert.equal(ui.root.classList.contains('theme-switching'), true);
  assert.equal(ui.pendingTimers(), 1);
  assertTheme(ui, 'dark');
  ui.flushTimers();
  assert.equal(ui.root.classList.contains('theme-switching'), false);
  assert.equal(ui.pendingTimers(), 0);
});

test('reduced-motion theme click does not add theme-switching', () => {
  const ui = environment({ saved: 'light', reduced: true });
  vm.runInContext(bootstrap, ui.context);
  vm.runInContext(controls, ui.context);
  ui.toggle.click();
  assert.equal(ui.root.classList.contains('theme-switching'), false);
  assert.equal(ui.pendingTimers(), 0);
  assertTheme(ui, 'dark');
});

test('a second theme click cancels the prior cleanup timer', () => {
  const ui = environment({ saved: 'light', reduced: false });
  vm.runInContext(bootstrap, ui.context);
  vm.runInContext(controls, ui.context);
  ui.toggle.click();
  assert.equal(ui.pendingTimers(), 1);
  ui.toggle.click();
  assert.equal(ui.root.classList.contains('theme-switching'), true);
  assert.equal(ui.pendingTimers(), 1);
  assertTheme(ui, 'light');
  ui.flushTimers();
  assert.equal(ui.root.classList.contains('theme-switching'), false);
});

test('a failing media query does not stop the saved theme or the toggle', () => {
  const ui = environment({ saved: 'dark' });
  ui.context.window.matchMedia = (query) => {
    if (query === '(prefers-reduced-motion: reduce)') throw new Error('unsupported');
    return { matches: false };
  };
  vm.runInContext(bootstrap, ui.context);
  assert.equal(ui.root.getAttribute('data-theme'), 'dark');
  assert.equal(ui.root.classList.contains('js-motion'), false);
  vm.runInContext(controls, ui.context);
  assertTheme(ui, 'dark');
});

test('with view transitions, a click reveals the new theme as a circle from the toggle', async () => {
  const ui = environment({ saved: 'light', transitions: true });
  vm.runInContext(bootstrap, ui.context);
  vm.runInContext(controls, ui.context);
  ui.toggle.click();
  assert.equal(ui.started.length, 1);
  assert.equal(ui.root.classList.contains('theme-reveal'), true);
  assert.equal(ui.root.classList.contains('theme-switching'), false);
  // Centre of the 40px toggle at (1000, 20); the far corner is the bottom-left one.
  assert.equal(ui.root.style.getPropertyValue('--reveal-x'), '1020px');
  assert.equal(ui.root.style.getPropertyValue('--reveal-y'), '40px');
  assert.equal(ui.root.style.getPropertyValue('--reveal-r'), `${Math.ceil(Math.hypot(1020, 860))}px`);
  // The choice is saved at the click, so a navigation before the update cannot lose it; the theme itself
  // changes inside the transition's update, not before the old snapshot.
  assert.deepEqual(ui.writes, [['theme', 'dark']]);
  assertTheme(ui, 'light');
  ui.started[0].run();
  assertTheme(ui, 'dark');
  assert.deepEqual(ui.writes, [['theme', 'dark']]);
  await ui.started[0].finished;
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(ui.root.classList.contains('theme-reveal'), false);
});

test('two quick clicks during a reveal switch twice and keep the reveal class until the last ends', async () => {
  const ui = environment({ saved: 'light', transitions: true });
  vm.runInContext(bootstrap, ui.context);
  vm.runInContext(controls, ui.context);
  ui.toggle.click();
  ui.toggle.click();
  assert.equal(ui.started.length, 2);
  assert.deepEqual(ui.writes, [['theme', 'dark'], ['theme', 'light']]);
  ui.started[0].run();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(ui.root.classList.contains('theme-reveal'), true);
  ui.started[1].run();
  await new Promise((resolve) => setImmediate(resolve));
  assertTheme(ui, 'light');
  assert.equal(ui.root.classList.contains('theme-reveal'), false);
});

for (const [name, options] of [['reduced motion', { reduced: true }], ['forced colours', { forced: true }]]) {
  test(`no reveal under ${name}, even where view transitions exist`, () => {
    const ui = environment({ saved: 'light', transitions: true, ...options });
    vm.runInContext(bootstrap, ui.context);
    vm.runInContext(controls, ui.context);
    ui.toggle.click();
    assert.equal(ui.started.length, 0);
    assert.equal(ui.root.classList.contains('theme-reveal'), false);
    assert.equal(ui.root.classList.contains('theme-switching'), false);
    assertTheme(ui, 'dark');
  });
}
