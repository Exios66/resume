#!/usr/bin/env node
// Draw the aquarium's signs once, so a visitor needs no Japanese font of their own.
//
//   npm pack @fontsource/shippori-mincho@5 && tar xzf fontsource-shippori-mincho-5*.tgz
//   node scripts/build/make-signs.cjs package/files/shippori-mincho-japanese-600-normal.woff2 [output folder]
//
// Writes signs.webp: two columns of four cells, 600 by 400 each, in the order of signs in
// assets/emergence/aquarium.js. The Japanese is set in Shippori Mincho (SIL Open Font License), upright and
// read from the top as a museum in Japan would set it, and the English in the site's own Newsreader and Inter.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "../..");
const [mincho, out = path.join(root, "assets/emergence")] = process.argv.slice(2);
if (!mincho) throw Error("Give the path of Shippori Mincho's Japanese 600 font file (see the top of this script)");

const signs = [
  ["ニタリクジラ", "Bryde’s whale", "Balaenoptera edeni", "Fifty-four vertebrae, thirteen pairs of ribs, and two small hip bones left from ancestors that walked on land."],
  ["大水槽", "The great tank", "", "The way on goes through it, under glass. Go slowly: the whale sharks and the mantas keep their own time."],
  ["スナメリ", "Finless porpoises", "Neophocaena asiaeorientalis", "A mother and her calf. This small porpoise has a low ridge along its back in place of a fin."],
  ["クラゲ", "Jellies", "Aurelia aurita, Chrysaora fuscescens", "No heart, no brain and no blood. A net of nerves keeps the bell in time."],
  ["リュウグウノツカイ", "Oarfish", "Regalecus russelii", "Its Japanese name means the messenger from the sea god’s palace. It is seldom seen alive."],
  ["シードラゴン", "Leafy sea dragon", "Phycodurus eques", "The leaves are only for show. Two small fins, almost too clear to see, do the swimming."],
  ["オウムガイ", "Chambered nautilus", "Nautilus pompilius", "It adds a larger room to its shell as it grows, and lives in the newest one."]
];
const font = (name, file, style = "") => `@font-face { font-family: "${name}"; src: url(data:font/woff2;base64,${fs.readFileSync(file).toString("base64")}); ${style} }`;
const site = file => path.join(root, "assets/fonts", file);
const html = `<!doctype html><meta charset="utf-8"><style>
${font("Mincho", mincho)}
${font("Reader", site("newsreader-core.woff2"), "font-weight: 200 800;")}
${font("Plain", site("inter-latin-wght.woff2"), "font-weight: 100 900;")}
body { margin: 0; width: 1200px; display: grid; grid-template-columns: 600px 600px; grid-auto-rows: 400px; background: #0c1220; }
section { position: relative; box-sizing: border-box; padding: 40px 150px 0 44px; color: #efe6d2; background: #0c1220; }
h2 { margin: 0; font: 500 50px/1.04 Reader; letter-spacing: -.012em; }
em { display: block; margin-top: 12px; font: normal 500 22px/1.3 Plain; color: #a9bccb; }
p { position: absolute; left: 44px; bottom: 38px; width: 372px; margin: 0; font: 480 25px/1.36 Plain; color: #ddd5c4; }
b { position: absolute; right: 42px; top: 38px; font: 600 60px/1 Mincho; letter-spacing: .06em; writing-mode: vertical-rl; }
b.long { font-size: 36px; letter-spacing: .02em; }
section:has(b)::after { content: ""; position: absolute; right: 126px; top: 40px; bottom: 40px; width: 2px; background: #b98a4a; }
</style>${signs.map(([ja, en, latin, note]) => `<section><h2>${en}</h2>${latin && `<em>${latin}</em>`}<p>${note}</p><b lang="ja"${ja.length > 5 ? ` class="long"` : ""}>${ja}</b></section>`).join("")}<section></section>`;

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 1600 } });
    await page.setContent(html);
    await page.evaluate(() => document.fonts.ready);
    const cut = await page.evaluate(() => [...document.querySelectorAll("section")].filter(s => {
      const [title, note, name] = ["h2, em", "p", "b"].map(q => [...s.querySelectorAll(q)].at(-1)?.getBoundingClientRect());
      return note && (title.bottom > note.top - 8 || name.bottom > s.getBoundingClientRect().bottom - 30);
    }).map(s => s.textContent));
    if (cut.length) throw Error("These signs do not fit: " + cut.join("; "));
    const png = (await page.screenshot({ type: "png" })).toString("base64");
    const webp = await page.evaluate(async source => {
      const image = Object.assign(new Image(), { src: "data:image/png;base64," + source });
      await image.decode();
      const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
      canvas.getContext("2d").drawImage(image, 0, 0);
      return canvas.toDataURL("image/webp", .5).split(",")[1];
    }, png);
    fs.writeFileSync(path.join(out, "signs.webp"), Buffer.from(webp, "base64"));
  } finally {
    await browser.close();
  }
})();
