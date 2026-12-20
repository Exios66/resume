#!/usr/bin/env node
// Draw the still of The Eternal Return that the logged-in terminal shows before its canvas starts and prints.
// It uses the same integration as the live figure (assets/js/emergence.js), simplifies each path to
// within a fraction of a drawing unit, and writes a light and a dark SVG to assets/emergence/. The
// page picks one with <picture>: dark only on a dark screen, so print always gets the light one.
// Run it after changing the Lorenz study; `--check` exits 1 when the committed files are out of date.
//
//   node scripts/build/make-emergence-still.cjs [--check]
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const emergence = require("../../assets/js/emergence.js");

const ROOT = path.resolve(__dirname, "..", "..");
const OUT = path.join(ROOT, "assets", "emergence");
const TOLERANCE = 0.35;
// The site's trace and point colours (styles.css --brand and --point) for each theme.
const THEMES = { light: ["#0e6f7a", "#b32474"], dark: ["#5cc6d0", "#ff84c2"] };

// Ramer–Douglas–Peucker, iterative so long paths cannot overflow the stack.
function simplify(points, tolerance) {
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = points[a], [bx, by] = points[b];
    const dx = bx - ax, dy = by - ay, length = Math.hypot(dx, dy) || 1;
    let worst = -1, index = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * (points[i][0] - ax) - dx * (points[i][1] - ay)) / length;
      if (d > worst) { worst = d; index = i; }
    }
    if (worst > tolerance) { keep[index] = 1; stack.push([a, index], [index, b]); }
  }
  return points.filter((_, i) => keep[i]);
}

// Absolute start, then relative steps in tenths of a unit: short, and exact enough at any display size.
function pathData(points) {
  const r = (v) => Math.round(v * 10);
  let [x, y] = points[0].map(r);
  let d = "M" + (x / 10) + " " + (y / 10) + "l";
  const steps = [];
  for (const p of points.slice(1)) {
    const [px, py] = p.map(r);
    steps.push(((px - x) / 10) + " " + ((py - y) / 10));
    x = px; y = py;
  }
  return (d + steps.join(" ")).replace(/ -/g, "-").replace(/(^|[ l-])0\./g, "$1.");
}

function paths() {
  const study = emergence.studies[emergence.DEFAULT_STUDY];
  const runs = study.seeds.map((seed) => emergence.integrate(study, seed));
  const bounds = emergence.boundsOf(study, runs);
  const lines = [];
  for (const strip of [false, true]) {
    runs.forEach((p, i) => {
      const points = simplify(p.map((s, j) => emergence.place(s, j, p.length, bounds, strip)), TOLERANCE);
      lines.push({ second: i === 1, strip, d: pathData(points) });
    });
  }
  return lines;
}

function svg(lines, [first, second]) {
  const body = lines.map((l) =>
    `<path vector-effect="non-scaling-stroke" stroke="${l.second ? second : first}" stroke-opacity="${l.strip ? 0.96 : l.second ? 0.86 : 0.91}" stroke-width="${l.strip ? 1.1 : 0.82}" d="${l.d}"/>`);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 405" width="640" height="405">\n' +
    '<g fill="none" stroke-linejoin="round" stroke-linecap="round">\n' + body.join("\n") + "\n</g>\n</svg>\n";
}

const lines = paths();
let stale = false;
for (const [theme, colours] of Object.entries(THEMES)) {
  const file = path.join(OUT, `eternal-return-${theme}.svg`), text = svg(lines, colours);
  if (process.argv.includes("--check")) {
    if (!fs.existsSync(file) || fs.readFileSync(file, "utf8") !== text) { console.error(`${path.relative(ROOT, file)} is out of date`); stale = true; }
  } else {
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(file, text);
    console.log(`wrote ${path.relative(ROOT, file)} (${Buffer.byteLength(text)} bytes)`);
  }
}
if (stale) { console.error("run node scripts/build/make-emergence-still.cjs"); process.exit(1); }
