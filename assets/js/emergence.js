// Studies in Emergence: the terminal's observation view. Three small systems of differential equations,
// integrated in the browser with fourth-order Runge–Kutta and drawn on a canvas as the reader scrolls.
// The page ships a still SVG of The Eternal Return for readers without JavaScript and for print;
// this script swaps in the live drawing only when the figure comes near the viewport.
// Node can require this file for the math alone (scripts/build/make-emergence-still.cjs and the tests).
(function () {
  "use strict";

  var STUDIES = [
    {
      key: "neuron", series: "Fig. I · Hindmarsh–Rose", title: "Between bursts",
      intro: "How does one neuron alternate between firing and falling quiet? Each loop traces a spike. A slow recovery process shifts the next loop, leaving a fan of fine lines.",
      caption: "Simulated neuron: slow variable z across, voltage x up. The strip below traces voltage over time, and pink marks the same moment in both.",
      method: "Start at (−1, −5, 3) and discard the first 1,000 time units. This is a model, not recorded neural data.",
      equations: ["y − x³ + 3x² − z + 3.25", "1 − 5x² − y", "0.006 [4(x + 1.6) − z]"],
      field: function (p) { var x = p[0], y = p[1], z = p[2]; return [y - x * x * x + 3 * x * x - z + 3.25, 1 - 5 * x * x - y, 0.006 * (4 * (x + 1.6) - z)]; },
      seeds: [[-1, -5, 3]], warm: 1000, duration: 1400, dt: 0.025, skip: 2,
      project: function (p) { return [p[2], p[0]]; }
    },
    {
      key: "lorenz", series: "Fig. II · Lorenz", title: "The Eternal Return",
      intro: "If every moment of your life returned exactly as it was, again and again, would you welcome it?",
      caption: "Two paths begin a millionth of a unit apart. They return to familiar places, but the traces below show how their histories diverge.",
      method: "Start at (1, 1, 1) and (1.000001, 1, 1). The portrait plots x against z; the strip compares x over time. Nietzsche imagines exact repetition; here, late turns depend on numerical precision.",
      equations: ["10(y − x)", "x(28 − z) − y", "xy − 8z/3"],
      field: function (p) { var x = p[0], y = p[1], z = p[2]; return [10 * (y - x), x * (28 - z) - y, x * y - 8 * z / 3]; },
      seeds: [[1, 1, 1], [1.000001, 1, 1]], warm: 0, duration: 48, dt: 0.005, skip: 1,
      project: function (p) { return [p[0], p[2]]; }
    },
    {
      key: "rossler", series: "Fig. III · Rössler", title: "A fold in time",
      intro: "Look straight down at the spiral, then tilt the plane. What looks like a flat ring lifts into a fold.",
      caption: "Tilt changes the view, while the trace below keeps the same rhythm.",
      // The museum's study notes show one still view, so they describe that one.
      notes: { tilt: 60, intro: "Straight down, the spiral looks like a flat ring. Tilt the plane and part of it lifts into a fold.",
        caption: "The plane tilted by 60°, so the fold stands above the ring. The trace below shows x." },
      method: "Start at (1, 0, 0) and discard 150 time units. The portrait plots x against y cos(α) + z sin(α), where α is the tilt; the strip shows x.",
      equations: ["−y − z", "x + 0.2y", "0.2 + z(x − 5.7)"],
      field: function (p) { var x = p[0], y = p[1], z = p[2]; return [-y - z, x + 0.2 * y, 0.2 + z * (x - 5.7)]; },
      seeds: [[1, 0, 0]], warm: 150, duration: 260, dt: 0.01, skip: 2,
      project: function (p) { return [p[0], p[1]]; },
      // One fixed vertical scale through the whole rotation, so changing the tilt never zooms the picture.
      fixedY: [-12, 26]
    }
  ];
  var DEFAULT_STUDY = 1;

  function step(p, f, h) {
    var a = f(p);
    var b = f([p[0] + h / 2 * a[0], p[1] + h / 2 * a[1], p[2] + h / 2 * a[2]]);
    var c = f([p[0] + h / 2 * b[0], p[1] + h / 2 * b[1], p[2] + h / 2 * b[2]]);
    var d = f([p[0] + h * c[0], p[1] + h * c[1], p[2] + h * c[2]]);
    return [0, 1, 2].map(function (j) { return p[j] + h * (a[j] + 2 * b[j] + 2 * c[j] + d[j]) / 6; });
  }

  // Each sample is [horizontal, vertical, x, y, z]: the portrait's two coordinates, then the full state.
  function integrate(study, seed) {
    var p = seed.slice(), samples = [], j;
    for (j = 0; j < Math.round(study.warm / study.dt); j++) p = step(p, study.field, study.dt);
    for (j = 0; j <= Math.round(study.duration / study.dt); j++) {
      if (j % study.skip === 0) { var uv = study.project(p); samples.push([uv[0], uv[1], p[0], p[1], p[2]]); }
      p = step(p, study.field, study.dt);
    }
    return samples;
  }

  // One integration per study, shared by the terminal's sky and the figure below it. Callers may retilt
  // column 1 (tiltPaths) but never change the state columns 2–4 that the sky reads.
  var memo = {};
  function runs(i) {
    var study = STUDIES[i];
    if (!memo[study.key]) memo[study.key] = study.seeds.map(function (seed) { return integrate(study, seed); });
    return memo[study.key];
  }

  function tiltPaths(paths, degrees) {
    var a = degrees * Math.PI / 180;
    paths.forEach(function (path) { path.forEach(function (s) { s[1] = s[3] * Math.cos(a) + s[4] * Math.sin(a); }); });
  }

  // Bounds of the portrait (columns 0 and 1) and of the strip's trace (x, column 2).
  function boundsOf(study, paths) {
    var b = [0, 1, 2].map(function (j) {
      var lo = Infinity, hi = -Infinity;
      paths.forEach(function (path) { path.forEach(function (s) { if (s[j] < lo) lo = s[j]; if (s[j] > hi) hi = s[j]; }); });
      return [lo, hi];
    });
    if (study.fixedY) b[1] = study.fixedY;
    return b;
  }

  // Map a sample to the 640 × 405 drawing: the portrait fills the top, a 53-unit strip runs along the bottom.
  function place(sample, index, count, bounds, strip) {
    var norm = function (j) { return (sample[j] - bounds[j][0]) / (bounds[j][1] - bounds[j][0]); };
    return strip ? [12 + 616 * index / (count - 1), 398 - 53 * norm(2)] : [12 + 616 * norm(0), 310 - 298 * norm(1)];
  }

  var api = { studies: STUDIES, step: step, integrate: integrate, runs: runs, tiltPaths: tiltPaths, boundsOf: boundsOf, place: place, DEFAULT_STUDY: DEFAULT_STUDY };
  if (typeof module === "object" && module.exports) { module.exports = api; return; }

  var scope = document.querySelector(".scope");
  if (!scope) return;
  scope.addEventListener("login", mount, { once: true });
  // Logging out hides the studies again; the next login reveals them as left.
  scope.addEventListener("login", function () { reveal(true); });
  scope.addEventListener("logout", function () { reveal(false); });
  function reveal(open) {
    var section = document.querySelector(".emergence");
    if (section) section.hidden = !open;
  }
  scope.dispatchEvent(new CustomEvent("models", { detail: api }));

  function mount() {
    var template = document.querySelector("#studies");
    template.replaceWith(template.content);
    startDrawing();
  }

  function startDrawing() {
  var section = document.querySelector(".emergence");
  if (!section || !section.querySelector("canvas").getContext) return;
  var q = function (s) { return section.querySelector(s); };
  var canvas = q("canvas"), ctx = canvas.getContext("2d"), still = q(".emergence-still");
  var picker = q(".emergence-studies"), buttons = [].slice.call(picker.querySelectorAll("button"));
  var controls = q(".emergence-controls"), time = q("#emergence-time"), timeOut = q("#emergence-time-value");
  var tilt = q("#emergence-tilt"), tiltOut = q("#emergence-tilt-value"), tiltRow = tilt.closest("label");
  var follow = q(".emergence-follow");
  var calm = window.matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
  var forced = window.matchMedia("(forced-colors: active)");
  // tilted is the angle the Rössler samples currently hold, so tilt input is applied once per frame.
  // The still's dark source follows the site theme toggle, then the system; paper always gets the light still.
  var darkStill = q(".emergence-still source");
  function stillTheme() {
    var set = document.documentElement.getAttribute("data-theme");
    darkStill.media = set === "dark" ? "screen" : set === "light" ? "not all" : "screen and (prefers-color-scheme: dark)";
  }
  stillTheme();
  new MutationObserver(stillTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  var study, paths, bounds, tilted = null, automatic = true, pending = false;

  function clamp(v) { return Math.min(1, Math.max(0, v)); }

  // Scroll draws the run from a quarter to the whole while the figure travels from the bottom of the
  // viewport to its middle. Near the end of the page that travel can be cut short, so the end is the
  // furthest the page can scroll; when there is no room left at all, the drawing is simply complete.
  function scrollProgress() {
    var rect = canvas.getBoundingClientRect(), top = rect.top + window.scrollY;
    var most = document.documentElement.scrollHeight - window.innerHeight;
    var begin = top - window.innerHeight, end = Math.min(top + rect.height / 2 - window.innerHeight / 2, most);
    if (end - begin < 40) return 1;
    return clamp((window.scrollY - begin) / (end - begin));
  }

  function sync() {
    var off = calm.matches;
    follow.disabled = off;
    follow.textContent = off ? "Manual time · motion off" : automatic ? "Pause scroll drawing" : "Follow scroll";
    if (automatic) time.value = off ? 100 : Math.round(25 + 75 * scrollProgress());
    if (study.key === "rossler" && tilted !== tilt.value) { tiltPaths(paths, Number(tilt.value)); tilted = tilt.value; }
    draw();
  }

  function schedule() {
    if (pending) return;
    pending = true;
    window.requestAnimationFrame(function () { pending = false; sync(); });
  }

  function colours() {
    var css = window.getComputedStyle(section);
    if (forced.matches) return { trace: css.color, point: css.color, dash: true };
    return { trace: css.getPropertyValue("--brand").trim(), point: css.getPropertyValue("--point").trim(), dash: false };
  }

  function draw() {
    var fraction = time.value / 100, colour = colours(), unit = 640 / Math.max(1, canvas.clientWidth);
    var shown = (study.duration * fraction).toFixed(1);
    timeOut.textContent = shown + " of " + study.duration;
    var positions = paths.map(function (path, i) {
      var s = path[Math.round(fraction * (path.length - 1))];
      return (paths.length > 1 ? "Path " + (i + 1) + " at " : "At ") + "(" + s[0].toFixed(1) + ", " + s[1].toFixed(1) + ")";
    }).join("; ");
    var description = study.title + ": " + shown + " of " + study.duration + " time units drawn. " + positions + ".";
    time.setAttribute("aria-valuetext", shown + " of " + study.duration + " time units");
    canvas.setAttribute("aria-label", description);
    ctx.setTransform(canvas.width / 640, 0, 0, canvas.height / 405, 0, 0);
    ctx.clearRect(0, 0, 640, 405);
    [false, true].forEach(function (strip) {
      paths.forEach(function (path, i) {
        var end = Math.round(fraction * (path.length - 1)), xy;
        ctx.beginPath();
        for (var j = 0; j <= end; j++) { xy = place(path[j], j, path.length, bounds, strip); ctx.lineTo(xy[0], xy[1]); }
        ctx.strokeStyle = i ? colour.point : colour.trace;
        ctx.setLineDash(colour.dash && i ? [6 * unit, 4 * unit] : []);
        ctx.globalAlpha = strip ? 0.96 : i ? 0.86 : 0.91;
        ctx.lineWidth = (strip ? 1.1 : 0.82) * unit;
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.setLineDash([]);
        ctx.fillStyle = paths.length === 1 || i ? colour.point : colour.trace;
        ctx.beginPath();
        ctx.arc(xy[0], xy[1], 3.3 * unit, 0, Math.PI * 2);
        ctx.fill();
      });
    });
  }

  function mathRow(name, expression) {
    return "<mtr><mtd><mover><mi>" + name + "</mi><mo>˙</mo></mover></mtd><mtd><mo>=</mo></mtd><mtd><mtext>" + expression + "</mtext></mtd></mtr>";
  }

  var live = false;
  function showStudy(i) {
    study = STUDIES[i];
    // Print shows the still of The Eternal Return only while that study is chosen (styles.css).
    section.setAttribute("data-study", study.key);
    buttons.forEach(function (b, j) { b.setAttribute("aria-pressed", String(i === j)); });
    q(".emergence-series").textContent = study.series;
    q(".emergence-title").textContent = study.title;
    q(".emergence-intro").textContent = study.intro;
    q(".emergence-credit").hidden = study.key !== "lorenz";
    q(".emergence-method p").textContent = study.method + " Fourth-order Runge–Kutta, step " + study.dt + "; time is in model units.";
    q(".emergence-method mtable").innerHTML = study.equations.map(function (e, j) { return mathRow("xyz"[j], e); }).join("");
    q(".emergence figcaption").textContent = study.caption;
    tiltRow.hidden = study.key !== "rossler";
  }

  function choose(i) {
    showStudy(i);
    // The terminal can name a study before the figure starts. Show its text now, and integrate only once the canvas is live.
    if (!live) return;
    paths = runs(i);
    bounds = boundsOf(study, paths);
    sync();
  }

  // The terminal sets data-study on the scope. The picker stays hidden until the figure starts, so a command
  // such as "open neuron" would otherwise leave the study text on The Eternal Return.
  new MutationObserver(function () {
    var i = Number(scope.dataset.study);
    if (scope.dataset.study !== undefined && i >= 0 && i < STUDIES.length) choose(i);
  }).observe(scope, { attributes: true, attributeFilter: ["data-study"] });

  function manual() { automatic = false; sync(); }

  function start() {
    live = true;
    still.hidden = true;
    canvas.hidden = false;
    controls.hidden = false;
    picker.hidden = false;
    buttons.forEach(function (b, i) { b.addEventListener("click", function () { choose(i); }); });
    time.addEventListener("input", manual);
    time.addEventListener("pointerdown", manual);
    time.addEventListener("keydown", function (e) {
      if (["Home", "End", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown"].indexOf(e.key) >= 0) manual();
    });
    tilt.addEventListener("input", function () {
      tiltOut.textContent = tilt.value + "°";
      schedule();
    });
    follow.addEventListener("click", function () { automatic = !automatic; sync(); });
    window.addEventListener("scroll", function () { if (automatic && !calm.matches) schedule(); }, { passive: true });
    window.addEventListener("resize", schedule);
    calm.addEventListener("change", sync);
    // calm already covers forced colours, so with reduced motion on it would not fire; redraw in the new colours.
    forced.addEventListener("change", schedule);
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", schedule);
    new MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    tiltOut.textContent = tilt.value + "°";
    choose(Number(scope.dataset.study || DEFAULT_STUDY));
  }

  // Integrate only when the figure is within a screen or so of the viewport: nothing runs for readers who never get there.
  // Watch the figure, not the section: on phones the study text above it would start the work early.
  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      if (!entries.some(function (e) { return e.isIntersecting; })) return;
      observer.disconnect();
      // Start in an idle moment: at login the figure can already be in range while the sky is still arriving.
      if (window.requestIdleCallback) window.requestIdleCallback(start, { timeout: 500 }); else start();
    }, { rootMargin: "600px 0px" });
    observer.observe(q(".emergence-figure"));
  } else {
    start();
  }
  }
})();
