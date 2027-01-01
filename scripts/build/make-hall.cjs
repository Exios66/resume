#!/usr/bin/env node
// Bake the museum's guided hall from the walk's own scene.
//
//   node scripts/build/make-hall.cjs [output folder] [names…]
//
// Names (atrium plinth plinth1 … front) bake only those views, so several runs can share the work.
//
// Writes atrium.webp (4608×2304, the whole view from the centre), plinth.webp to plinth6.webp
// (2048×2048, the 180° in front of each exhibit) and front.webp (the same before the museum, where a
// visit begins, under the sky of one winter evening: see "evening"). All are equirectangular, and none holds the
// exhibits' dials: rotunda.js draws those over the bake so they stay sharp and can be tapped.
// Run it after a change to the hall's mesh, murals, materials, lights or finishing pass.
"use strict";
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "../..");
const out = path.resolve(process.argv[2] || path.join(root, "assets/emergence"));
// The sky before the museum is the evening's own. The picture has this one's, whenever it is baked, so that it only changes
// when what it shows does.
const evening = new Date("2027-01-15T18:00:00Z");
const types = { ".woff2": "font/woff2", ".js": "text/javascript", ".webp": "image/webp", ".png": "image/png", ".json": "application/json", ".bin": "application/octet-stream" };
// The words on the entrance are cut in the site's own typefaces.
const faces = [["Newsreader", "newsreader-core"], ["Newsreader", "newsreader-latin-opsz-normal"], ["Inter", "inter-latin-wght"]].map(([name, file]) =>
  `@font-face{font-family:${name};font-weight:200 900;src:url(/assets/fonts/${file}.woff2)}`).join("");
const page = `<!doctype html><style>${faces}</style><body class="rotunda"><select class="quality"><option value="uhd">UHD</option></select>
<canvas style="display:block;width:1100px;height:3840px"></canvas>`;

const server = http.createServer((request, response) => {
  const file = path.join(root, path.normalize(new URL(request.url, "http://localhost").pathname));
  if (request.url === "/") return response.setHeader("Content-Type", "text/html").end(page);
  if (!file.startsWith(path.join(root, "assets") + path.sep) || !fs.existsSync(file)) return response.writeHead(404).end();
  response.setHeader("Content-Type", types[path.extname(file)] || "text/plain");
  fs.createReadStream(file).pipe(response);
});

// Runs in the page. Tall slices of the live view overlap by more than half, so the glow at a
// slice's edge, which cannot see past it, never reaches the picture.
async function bake({ width, height, span, x, y, facing, quality, room = -1, look = 0 }) {
  if (!window.draw) {
    const { renderer } = await import("/assets/emergence/walk.js");
    const clear = Object.assign(document.createElement("canvas"), { width: 1, height: 1 });
    window.draw = await renderer(document.querySelector("canvas"), Array(7).fill(clear), null, new AbortController().signal);
  }
  if (room >= 0) {
    // The court's sky, stone and light come from files of their own.
    const { forecourt } = await import("/assets/emergence/forecourt.js");
    await window.draw.sky.prepare(room);
    window.draw.still = true;
    await forecourt(window.draw, { still: () => true, paint() {} });
  }
  const view = document.querySelector("canvas"), slices = Math.round(span * 12 / Math.PI);
  const step = span / slices, sheet = new OffscreenCanvas(width, height), ink = sheet.getContext("2d");
  const copy = new OffscreenCanvas(1, 1), pen = copy.getContext("2d", { willReadFrequently: true });
  const baked = ink.createImageData(width, height), scale = width / span;
  for (let k = 0; k < slices; k++) {
    const heading = -span / 2 + (k + .5) * step;
    window.draw(x, y, facing + heading, room, 0, false, 0, false, look);
    const w = view.width, h = view.height, f = w / 2 * window.draw.view.sx;
    if (copy.width !== w || copy.height !== h) Object.assign(copy, { width: w, height: h });
    pen.drawImage(view, 0, 0);
    const from = pen.getImageData(0, 0, w, h).data;
    const first = Math.round(k * width / slices), end = Math.round((k + 1) * width / slices);
    for (let i = first; i < end; i++) {
      const turn = (i + .5) / scale - span / 2 - heading, u = w / 2 + f * Math.tan(turn) - .5, a = Math.floor(u), s = u - a;
      for (let j = 0; j < height; j++) {
        // The walk's lens sits a little low (.07 in render space), so its horizon is above the middle.
        const v = Math.max(0, Math.min(h - 1.001, h * .465 + f * Math.tan((j + .5) / scale - Math.PI / 2) / Math.cos(turn) - .5));
        const b = Math.floor(v), t = v - b, at = 4 * (b * w + a), to = 4 * (j * width + i);
        for (let c = 0; c < 3; c++) {
          baked.data[to + c] = (from[at + c] * (1 - s) + from[at + 4 + c] * s) * (1 - t) +
            (from[at + 4 * w + c] * (1 - s) + from[at + 4 * w + 4 + c] * s) * t;
        }
        baked.data[to + 3] = 255;
      }
    }
  }
  ink.putImageData(baked, 0, 0);
  const blob = await sheet.convertToBlob({ type: "image/webp", quality });
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.readAsDataURL(blob);
  });
}

(async () => {
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  try {
    fs.mkdirSync(out, { recursive: true });
    const tab = await browser.newPage({ viewport: { width: 1120, height: 3840 } });
    tab.on("pageerror", error => { throw error; });
    await tab.clock.setFixedTime(evening);
    await tab.goto("http://127.0.0.1:" + server.address().port + "/");
    const jobs = [["atrium", { width: 4608, height: 2304, span: 2 * Math.PI, x: 0, y: 0, facing: 0, quality: .8 }]];
    // bays.js knows where a visitor stands before each exhibit.
    const stops = await tab.evaluate(async () => (await import("/assets/emergence/bays.js")).bays);
    stops.forEach(({ turn, stand }, i) => jobs.push(["plinth" + (i || ""), { width: 2048, height: 2048, span: Math.PI,
      x: stand * Math.sin(turn), y: stand * Math.cos(turn), facing: turn, quality: .8 }]));
    // The walk raises its view of the front by .34. The picture is taken level.
    jobs.push(["front", { width: 2048, height: 2048, span: Math.PI, x: 0, y: -37, facing: 0, quality: .82, room: 14, look: .34 }]);
    const wanted = process.argv.slice(3);
    const unknown = wanted.filter(name => !jobs.some(job => job[0] === name));
    if (unknown.length) throw Error("No such view: " + unknown.join(", "));
    // Every picture is there before the first one is replaced.
    const baked = [];
    for (const [name, job] of jobs) {
      if (wanted.length && !wanted.includes(name)) continue;
      const bytes = Buffer.from(await tab.evaluate(bake, job), "base64");
      baked.push([name + ".webp", bytes]);
      console.log(name + ".webp " + job.width + "×" + job.height + " " + Math.round(bytes.length / 1024) + " KB");
    }
    for (const [name, bytes] of baked) fs.writeFileSync(path.join(out, name), bytes);
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
