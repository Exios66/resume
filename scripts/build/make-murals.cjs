#!/usr/bin/env node
// Paint what is seen through the six bays of the museum's hall: over each room, its own sky and horizon.
//
//   node scripts/build/make-murals.cjs [output folder]
//
// Writes assets/emergence/murals.webp, three pictures across and two down in the order of the bays. They are drawn by the
// rooms' own sky (assets/emergence/firmament.js), so run this after a change to a sky or a horizon, and make-hall.cjs after it.
//
// Also writes firmament/skylight.webp there: the night over the glass roofs of the hall of mirrors and the wave room, from
// the north horizon over the top to the south one, with every star the catalogue has and the figures between them.
"use strict";
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "../..");
const out = path.resolve(process.argv[2] || path.join(root, "assets/emergence"));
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

// Also in the page. The sky's glow comes from the rooms' shader; the stars and figures are set over it one by one.
async function overhead() {
  const { firmament, skyPass, overhead: { wide, high, aside }, unpacked, skyOver, apply } = await import("/assets/emergence/firmament.js");
  const { stone } = await import("/assets/emergence/walk.js");
  const { compile } = await import("/assets/emergence/render-passes.js");
  const canvas = new OffscreenCanvas(wide, high), gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, alpha: false }), lean = aside * Math.PI / 180;
  gl.activeTexture(gl.TEXTURE5);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, stone());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.activeTexture(gl.TEXTURE0);
  // Its galaxy is the full picture. What stands on the horizon is never seen from below.
  const sky = skyPass(gl), room = "skylight";
  await sky.whole(room);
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
  ${firmament(room)}
  void main() {
    float a=(ndc.x*.5+.5)*3.14159265, b=ndc.y*${lean.toFixed(6)};
    color=vec4(heavens(vec3(sin(b),cos(a)*cos(b),max(.02,sin(a)*cos(b)))).rgb,1.);
  }`), at = {};
  for (const name of ["turned", "vista", "galaxy", "vantage", "pixel", "drifting", "clockTime", "grains"]) at[name] = gl.getUniformLocation(program, name);
  gl.viewport(0, 0, wide, high);
  gl.useProgram(program);
  gl.uniform1i(at.grains, 5);
  sky.bind(at, room, { camera: [0, 0, 0, 1, 1.8], zoom: [2 / Math.PI, 1], w: wide, time: 0 });
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  const sheet = new OffscreenCanvas(wide, high), pen = sheet.getContext("2d");
  pen.drawImage(canvas, 0, 0);
  pen.globalCompositeOperation = "lighter";
  const turned = skyOver(room), spot = v => {
    const [x, y, z] = apply(turned, v);
    return z > .03 && Math.abs(Math.asin(x)) < lean * 1.1 ? [Math.atan2(z, y) / Math.PI * wide, (.5 - Math.asin(x) / (2 * lean)) * high] : null;
  };
  const told = await (await fetch("/assets/emergence/firmament/figures.json")).json();
  for (const file of ["faint", "stars"]) {
    const { n, at: where, look } = unpacked(await (await fetch("/assets/emergence/firmament/" + file + ".bin")).arrayBuffer());
    const star = k => [where[3 * k], where[3 * k + 1], where[3 * k + 2]];
    if (file === "stars") {
      pen.strokeStyle = "rgba(150,180,230,.20)";
      pen.lineWidth = 1.2;
      for (const figure of told.figures) for (const [a, b] of figure.lines) {
        const [u, v] = [star(a), star(b)].map(spot);
        if (!u || !v) continue;
        // From just beyond one star to just before the next.
        const far = Math.hypot(v[0] - u[0], v[1] - u[1]), gap = Math.min(.3, 9 / far), on = t => u.map((c, i) => c + (v[i] - c) * t);
        pen.beginPath();
        pen.moveTo(...on(gap));
        pen.lineTo(...on(1 - gap));
        pen.stroke();
      }
    }
    for (let k = 0; k < n; k++) {
      const p = spot(star(k));
      if (!p) continue;
      const bright = 10 ** (-.4 * (look[2 * k] - 2.2)), warm = Math.max(-.3, Math.min(1.6, look[2 * k + 1])), r = .75 + 1.15 * Math.min(1.7, bright ** .32), most = Math.min(1, .30 + bright ** .42);
      const tone = warm < .4 ? [205 + 60 * (warm + .3), 222 + 30 * (warm + .3), 255] : [255, 246 - 36 * (warm - .4), 236 - 88 * (warm - .4)], ink = a => "rgba(" + tone.map(Math.round).join(",") + "," + a.toFixed(3) + ")";
      const halo = pen.createRadialGradient(...p, 0, ...p, r * 3);
      halo.addColorStop(0, ink(most));
      halo.addColorStop(.28, ink(most * .62));
      halo.addColorStop(.5, ink(most * .13));
      halo.addColorStop(1, ink(0));
      pen.fillStyle = halo;
      pen.fillRect(p[0] - r * 3, p[1] - r * 3, r * 6, r * 6);
    }
  }
  const blob = await sheet.convertToBlob({ type: "image/webp", quality: .86 });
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
    fs.mkdirSync(path.join(out, "firmament"), { recursive: true });
    // Both pictures are there before the first one is replaced.
    const painted = [];
    for (const [name, picture] of [["murals.webp", paint], ["firmament/skylight.webp", overhead]]) painted.push([name, Buffer.from(await page.evaluate(picture), "base64")]);
    for (const [name, bytes] of painted) {
      fs.writeFileSync(path.join(out, name), bytes);
      console.log(name + " " + Math.round(bytes.length / 1024) + " KB");
    }
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
