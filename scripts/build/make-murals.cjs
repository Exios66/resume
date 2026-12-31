#!/usr/bin/env node
// Paint what is seen through the six bays of the museum's hall: over each room, its own sky and horizon.
//
//   node scripts/build/make-murals.cjs [output file]
//
// Writes assets/emergence/murals.webp, three pictures across and two down in the order of the bays. They are drawn by the
// rooms' own sky (assets/emergence/firmament.js), so run this after a change to a sky or a horizon, and make-hall.cjs after it.
"use strict";
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "../..");
const out = path.resolve(process.argv[2] || path.join(root, "assets/emergence/murals.webp"));
const types = { ".js": "text/javascript", ".webp": "image/webp", ".json": "application/json", ".bin": "application/octet-stream" };
const server = http.createServer((request, response) => {
  const file = path.join(root, path.normalize(new URL(request.url, "http://localhost").pathname));
  if (request.url === "/") return response.setHeader("Content-Type", "text/html").end("<!doctype html><title>Murals</title>");
  if (!file.startsWith(path.join(root, "assets") + path.sep) || !fs.existsSync(file)) return response.writeHead(404).end();
  response.setHeader("Content-Type", types[path.extname(file)] || "text/plain");
  fs.createReadStream(file).pipe(response);
});

// Runs in the page. Each picture is drawn at twice its size and halved, which leaves the stars fine and the edges smooth.
async function paint() {
  const { firmament, skyPass, windows } = await import("/assets/emergence/firmament.js");
  const { stone } = await import("/assets/emergence/walk.js");
  const { compile } = await import("/assets/emergence/render-passes.js");
  const { behind, size, low, horizon, rooms, pixels } = windows, double = 2 * pixels;
  const canvas = new OffscreenCanvas(double, double), gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, alpha: false });
  gl.activeTexture(gl.TEXTURE5);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, stone());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.activeTexture(gl.TEXTURE0);
  const sky = skyPass(gl), sheet = new OffscreenCanvas(3 * pixels, 2 * pixels), pen = sheet.getContext("2d");
  pen.imageSmoothingQuality = "high";
  // From the middle of the hall the pictures hang this far off.
  const far = 7.58 + behind, lift = 2 * (horizon - low) / size - 1;
  // Seen as through a glass where the horizon is far off, and over a lake where the ground would only be dark.
  const closer = [1.1, 1.75, 1, 1, 1, 1.1], over = { 1: "water" };
  for (const [k, room] of rooms.entries()) {
    const zoom = [2, 2].map(v => v * closer[k] * far / size);
    await sky.prepare(room);
    const program = compile(gl, `#version 300 es
    out vec2 ndc;
    void main() { ndc=vec2(gl_VertexID==1 ? 3. : -1.,gl_VertexID==2 ? 3. : -1.); gl_Position=vec4(ndc,0.,1.); }`, `#version 300 es
    precision highp float;
    uniform float clockTime;
    uniform sampler2D grains;
    in vec2 ndc;
    out vec4 color;
    float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54); }
    float noise(vec2 p) {
      vec2 f=fract(p), i=floor(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
    }
    ${firmament(room, over[room])}
    void main() { vec3 c=heavens(normalize(vec3(ndc.x/${zoom[0].toFixed(5)},1.,(ndc.y-(${lift.toFixed(5)}))/${zoom[1].toFixed(5)}))).rgb; color=vec4(1.-exp(-c*(1.45+c*.9)),1.); }`);
    const shot = { camera: [0, 0, 0, 1, 1.8], zoom, lift, w: double, h: double, time: 40 }, at = {};
    for (const name of ["turned", "vista", "galaxy", "vantage", "pixel", "drifting", "clockTime", "grains"]) at[name] = gl.getUniformLocation(program, name);
    gl.viewport(0, 0, double, double);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(program);
    gl.uniform1i(at.grains, 5);
    gl.uniform1f(at.clockTime, shot.time);
    sky.bind(at, room, shot);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // The figures show a little more than from inside the room, for the hall is brighter.
    sky.look(-1, .25, false);
    sky.draw(room, shot, undefined, true);
    sky.draw(room, shot, undefined, true);
    pen.drawImage(canvas, (k % 3) * pixels, Math.floor(k / 3) * pixels, pixels, pixels);
  }
  const blob = await sheet.convertToBlob({ type: "image/webp", quality: .84 });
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
    const page = await browser.newPage();
    page.on("pageerror", error => { throw error; });
    await page.goto("http://127.0.0.1:" + server.address().port + "/");
    const bytes = Buffer.from(await page.evaluate(paint), "base64");
    fs.writeFileSync(out, bytes);
    console.log(path.basename(out) + " " + Math.round(bytes.length / 1024) + " KB");
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
