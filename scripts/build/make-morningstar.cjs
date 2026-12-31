#!/usr/bin/env node
// Draw the title card of Morningstar Unlimited: the morning star over its name in block letters. The page's own terminal
// shows it once someone has logged in, and the museum's computers show the same one (assets/emergence/terminal.js).
// Its letters are the alphabet the MAILROOM terminal uses (assets/emergence/blockletters.js).
// Run it after changing either; `--check` exits 1 when the committed drawing is out of date.
//
//   node scripts/build/make-morningstar.cjs [--check]
"use strict";
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..", "..");
const OUT = path.join(ROOT, "partials", "emergence", "_morningstar.html");
const GOLD = "#fde68a", ROSE = "#f9a8d4", VIOLET = "#c4b5fd";

(async () => {
  const { drawn, lettered, outline } = await import("../../assets/emergence/blockletters.js");
  const name = drawn(lettered("MORNINGSTAR")), middle = name.across / 2, top = 14.6, rays = 6.2;
  // The star, in fine cells: four long rays and four short ones, brighter toward the middle. Each layer lies under the next.
  const layers = { tip: [], ray: [], heart: [], core: [] }, cell = .5, bound = { tip: 1.12, ray: 1.02, heart: .92, core: .5 };
  for (let j = -14; j < 14; j++) for (let i = -30; i < 30; i++) {
    const x = Math.abs((i + .5) * cell), y = Math.abs((j + .5) * cell), long = (x / 14) ** .5 + (y / rays) ** .5;
    const [p, q] = [(x / 1.15 + y) / 1.42, Math.abs(x / 1.15 - y) / 1.42], glow = Math.min(long, (p / 5) ** .5 + (q / 4.2) ** .5 + .12);
    for (const name of Object.keys(layers)) if (glow < bound[name]) layers[name].push([middle + i * cell, rays + .2 + j * cell, cell, cell]);
  }
  // A few faint stars that stay out until it is light.
  const faint = [[9, 8, .5], [19.5, 3.5, .4], [29, 9.6, .35], [65, 10.4, .4], [73, 4, .5], [84, 8.6, .35]].flatMap(([x, y, r]) => [[x - r, y - .16, 2 * r, .32], [x - .16, y - r, .32, 2 * r]]);
  const low = top + name.down + 3.2, stop = (at, colour, much) => `<stop offset="${at}" stop-color="${colour}"${much === undefined ? "" : ` stop-opacity="${much}"`}/>`;
  const down = (id, stops) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="${name.down}">${stops}</linearGradient>`;
  const svg = `<svg viewBox="-1 -1 ${name.across + 2} ${low + 2.4}" focusable="false"><defs>` +
    down("dawn-face", stop(.04, GOLD) + stop(.46, ROSE) + stop(.86, VIOLET)) + down("dawn-back", stop(0, "#a8813f") + stop(.5, "#a4588a") + stop(1, "#6f5cc4")) +
    `<linearGradient id="dawn-shine">${stop(0, "#fffbeb", 0)}${stop(.5, "#fffbeb", .95)}${stop(1, "#fffbeb", 0)}</linearGradient>` +
    `<linearGradient id="dawn-rule">${stop(0, ROSE, 0)}${stop(.3, ROSE, .8)}${stop(.7, ROSE, .8)}${stop(1, ROSE, 0)}</linearGradient>` +
    `<clipPath id="dawn-name"><path d="${outline(name.blocks)}"/></clipPath></defs>` +
    `<path class="faint" fill="${VIOLET}" d="${outline(faint)}"/>` +
    `<g class="star"><path fill="#a78bfa" d="${outline(layers.tip)}"/><path fill="${ROSE}" d="${outline(layers.ray)}"/><path fill="${GOLD}" d="${outline(layers.heart)}"/><path fill="#fffbeb" d="${outline(layers.core)}"/></g>` +
    `<g class="banner"><g transform="translate(0 ${top})"><path fill="url(#dawn-back)" d="${outline(name.lines)}"/><path fill="url(#dawn-face)" d="${outline(name.blocks)}"/>` +
    `<path class="edge" fill="#fffbeb" opacity=".62" d="${outline(name.lit)}"/><path class="edge" fill="#4c2a7a" opacity=".42" d="${outline(name.shaded)}"/>` +
    `<g clip-path="url(#dawn-name)"><rect class="shine" x="-22" width="20" height="${name.down}" fill="url(#dawn-shine)"/></g></g></g>` +
    `<g class="unlimited"><path fill="url(#dawn-rule)" d="M4 ${low - .7}h24v.22h-24zM4 ${low - .1}h24v.22h-24z"/><path fill="url(#dawn-rule)" d="M65 ${low - .7}h24v.22h-24zM65 ${low - .1}h24v.22h-24z"/>` +
    `<text x="${middle}" y="${low + .55}" text-anchor="middle" font-size="2.9" textLength="31" fill="${ROSE}">UNLIMITED</text></g></svg>\n`;
  if (process.argv.includes("--check")) {
    if (!fs.existsSync(OUT) || fs.readFileSync(OUT, "utf8") !== svg) { console.error("out of date: " + path.relative(ROOT, OUT)); process.exit(1); }
  } else fs.writeFileSync(OUT, svg);
})();
