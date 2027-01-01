#!/usr/bin/env node
// Take each room's picture for browsers that cannot draw the museum in 3D.
//
//   node scripts/build/make-stills.cjs [output folder] [names…]
//
// Names (mailroom garden …) take only those rooms, so several runs can share the work.
//
// Writes <name>.webp (1600×1000) and <name>-tall.webp (900×1350) for every room in addresses.js, as a visitor sees it
// on coming in, without the controls. It opens the built site, so render emergence.qmd first. Run it after a change to
// how a room looks from its door, and render once more to publish the pictures.
"use strict";
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "../..");
const out = path.resolve(process.argv[2] || path.join(root, "assets/emergence/stills"));
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const shapes = [["", 1600, 1000], ["-tall", 900, 1350]];

const server = http.createServer((request, response) => {
  const file = path.join(root, "docs", path.normalize(new URL(request.url, "http://localhost").pathname));
  if (!file.startsWith(path.join(root, "docs") + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return response.writeHead(404).end();
  response.setHeader("Content-Type", types[path.extname(file)] || "application/octet-stream");
  fs.createReadStream(file).pipe(response);
});

(async () => {
  const { addressOf } = await import(path.join(root, "assets/emergence/addresses.js"));
  const wanted = process.argv.slice(3), names = new Set(), captured = new Map();
  for (let room = 0; addressOf(room) !== "#museum"; room++) names.add(addressOf(room).split("/")[1]);
  for (const name of wanted) if (!names.has(name)) throw new Error("Unknown room: " + name);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const base = "http://127.0.0.1:" + server.address().port + "/";
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  try {
    fs.mkdirSync(out, { recursive: true });
    for (let room = 0; addressOf(room) !== "#museum"; room++) {
      const name = addressOf(room).split("/")[1];
      if (wanted.length && !wanted.includes(name)) continue;
      for (const [shape, width, height] of shapes) {
        // With reduced motion a room stands still at its first moment, so two runs take the same picture, at full sharpness.
        const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
        page.on("pageerror", error => { throw error; });
        // The clocks in two of the rooms tell the real time.
        await page.clock.setFixedTime("2026-06-21T15:10:00Z");
        await page.goto(base + "emergence.html" + addressOf(room));
        await page.locator(`.rotunda.walking[data-space="${room}"] .walk:enabled`).waitFor({ timeout: 180000 });
        await page.waitForFunction(() => document.querySelector(".walk-view")?.width >= innerWidth, null, { timeout: 60000 });
        await page.addStyleTag({ content: ".rotunda > :not(.walk-view) { visibility: hidden !important; }" });
        await page.waitForTimeout(4000);
        const png = await page.screenshot({ timeout: 120000 });
        const webp = await page.evaluate(async data => {
          const image = await createImageBitmap(await (await fetch("data:image/png;base64," + data)).blob());
          const sheet = new OffscreenCanvas(image.width, image.height);
          sheet.getContext("2d").drawImage(image, 0, 0);
          const bytes = new Uint8Array(await (await sheet.convertToBlob({ type: "image/webp", quality: .8 })).arrayBuffer());
          let text = "";
          for (const byte of bytes) text += String.fromCharCode(byte);
          return btoa(text);
        }, png.toString("base64"));
        const bytes = Buffer.from(webp, "base64");
        captured.set(path.join(out, name + shape + ".webp"), bytes);
        console.log(name + shape + ".webp " + width + "×" + height + " " + Math.round(bytes.length / 1024) + " KB");
        await page.close();
      }
    }
    for (const [file, bytes] of captured) fs.writeFileSync(file, bytes);
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
