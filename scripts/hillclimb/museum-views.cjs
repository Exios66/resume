#!/usr/bin/env node
// Photograph the museum's 3D walk from fixed places, and say what each view costs to draw.
//
//   node scripts/hillclimb/museum-views.cjs [--root .] [--out .10x/evidence/museum-views] [--size 1280x800]
//        [--dpr 1] [--quality uhd|auto] [--browser chromium|firefox|webkit] [--headed] [--swatches] [view…]
//
// A view is a name from the list below or name:x,y,degrees,room,look (metres; room -1 is the hall; look above 0 is down). Without
// any, the hall's are taken. Give --root another checkout to photograph it from the same places, for a before and an after.
// --swatches swaps the hall's own stonework for one turned piece and one slab of every library material, beside the old
// brass and stone, in the hall's light. Each line of output is JSON: how high the eye is, draw calls, corners drawn, megabytes of geometry sent
// to the card since the start, milliseconds for a frame (compare these only between runs on one machine), and any WebGL error.
// Firefox draws WebGL only with a display: on a server run it under xvfb-run with --headed.
"use strict";
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { parseArgs } = require("node:util");

const places = {
  hall:[0,-4.5,0,-1,0], "hall-floor":[0,-1.9,0,-1,.75], "hall-plinth":[0,1.6,12,-1,.1], "hall-lift":[0,0,30,-1,0], "hall-up":[0,-4,0,-1,-.35],
  twin:[0,-5.5,0,0,0], flight:[0,-5.5,0,1,0], axon:[0,-5.5,0,2,0], tide:[0,-5.5,0,3,0], spiral:[0,-5.5,0,4,0], lattice:[0,-5.5,0,5,0],
  "tide-arrival":[0,-8.5,0,3,0], "tide-apron":[0,-7.4,0,3,.45], "tide-door":[0,-4.4,180,3,0],
  entrance:[0,-36,0,14,0], "entrance-path":[0,-21,0,14,.45], "entrance-steps":[0,-6,0,14,0], "entrance-doors":[0,6.2,0,14,0],
  lower:[0,2.05,0,13,0], "lower-left":[0,2.05,-45,13,0], "lower-right":[0,2.05,45,13,0], "lower-floor":[0,2.05,0,13,.6], "lower-lift":[0,5.2,180,13,0],
  garden:[0,-5.5,0,7,0], mailroom:[0,-5.5,0,8,0], gallery:[3.8,-6.6,-30,10,.70], swatches:[0,-2.3,0,-1,.40]
};
// The views asked for, as { name, at }: names from the list, places spelled out, or the hall's own when nothing is asked.
function readViews(asked, swatches = false) {
  const names = swatches ? ["swatches"] : asked.length ? asked : Object.keys(places).filter(name => name.startsWith("hall"));
  return names.map(text => {
    const [name,own] = text.split(":"), at = own ? own.split(",").map(Number) : Object.hasOwn(places,name) && places[name];
    if (!at || at.length !== 5 || at.some(Number.isNaN) || !/^[\w-]+$/.test(name)) throw new Error("No such view: "+text);
    return { name, at };
  });
}
module.exports = { places, readViews, tally };

const swatches = `import { made, library } from "./materials.js";
import { turned, rounded } from "./joinery.js";
export function hallwork(kit) {
  const all=[1,...Object.keys(library).map(name => made(name)),0];
  all.forEach((m,i) => {
    const x=(i-(all.length-1)/2)*.62, outline=[[.20,0],[.20,.05],...rounded([.20,.05],[.12,.16],false,5),[.12,.34],...rounded([.12,.34],[.20,.42],false,5),...rounded([.20,.42],[0,.62],true,8)];
    turned(kit,x,-.15,outline.map(([r,z]) => [r,z,m]),40);
    kit.box(x,.45,.42,.52,.05,.84,m);
  });
}`;
// The runs of the three studies, centred as scope.js centres them, for the rooms whose sculptures are made of them.
function portraits(root) {
  const models = require(path.join(root,"assets/js/emergence.js"));
  return [[4,2,3],[2,4,3],[2,3,4]].map((axes,i) => {
    const paths = models.runs(i).map(run => Array.from(run,p => Array.from(p)));
    const spans = axes.map(axis => { const all = paths.flat().map(p => p[axis]); return [all.reduce((a,b) => Math.min(a,b)),all.reduce((a,b) => Math.max(a,b))]; });
    return paths.map(run => run.map(p => axes.map((axis,k) => (p[axis]-spans[k][0])/(spans[k][1]-spans[k][0])-.5)));
  });
}

// Counts what is asked of the card from here on, over the prototype of its context. An instanced mesh counts once for each copy.
function tally(own, cost) {
  const sent = own.bufferData;
  own.bufferData = function (...a) { cost.bytes += a[1]?.byteLength ?? (+a[1] || 0); return sent.apply(this,a); };
  for (const [name,count,copies] of [["drawArrays",2],["drawElements",1],["drawArraysInstanced",2,3],["drawElementsInstanced",1,4]]) {
    const asked = own[name];
    own[name] = function (...a) { cost.draws++; cost.corners += a[count]*(copies ? a[copies] : 1); return asked.apply(this,a); };
  }
}
// Runs in the page, once: starts the walk.
async function open(portraits) {
  const canvas = document.querySelector("canvas"), { renderer } = await import("/assets/emergence/walk.js");
  const clear = Object.assign(document.createElement("canvas"),{ width:1, height:1 });
  window.tally(WebGL2RenderingContext.prototype,window.cost = { draws:0, corners:0, bytes:0 });
  window.draw = await renderer(canvas,Array(7).fill(clear),i => portraits[i],new AbortController().signal);
}
// Draws one view twice: the first frame loads the room, and the second is counted. The gallery upstairs, the entrance and the
// lower level are fetched before, as the walk does.
async function shoot([x, y, degrees, room, look]) {
  const { standing } = await import("/assets/emergence/aquarium.js"), { lift } = await import("/assets/emergence/lift.js"), { nightOver } = await import("/assets/emergence/firmament.js");
  // The gallery is a storey up.
  let eye = room === 10 ? standing+lift.up : standing;
  const calm = { still:() => true };
  if (room === 13) await (window.below ??= (await import("/assets/emergence/lowerroom.js")).lowerroom(window.draw,calm));
  if (room === 14) eye += (await (window.front ??= (await import("/assets/emergence/forecourt.js")).forecourt(window.draw,calm))).ground(x,y);
  // The planetarium and the hall of mirrors are entered with the lights already down.
  const calmly = { ...calm, time:() => 0, here:() => true, horizon:0, space:() => ({ y:0, w:1, h:1, width:1, height:1 }), say() {}, sing() {}, paint() {}, lookUp() {}, rename() {}, go() {} };
  if (room === 11 || room === 12) {
    const name = room === 11 ? "starroom" : "mirrorroom", rooms = window.rooms ??= {};
    rooms[room] ??= await (await import("/assets/emergence/"+name+".js"))[name](window.draw,calmly);
    rooms[room].enter(true);
  }
  if (room === 10 && !window.raised) { window.draw.raise(await import("/assets/emergence/upper.js")); window.raised = true; }
  const canvas = document.querySelector("canvas"), gl = canvas.getContext("webgl2"), cost = window.cost, dot = new Uint8Array(4);
  const frame = () => { window.draw(x,y,degrees*Math.PI/180,room,1,false,0,false,look,eye); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,dot); };
  // A room that looks out on a night is photographed once its stars and horizon are there.
  const night = nightOver(room);
  if (night !== undefined) await window.draw.sky.prepare(night);
  if (room === 7) await window.draw.orchard?.();
  frame();
  cost.draws = cost.corners = 0;
  const start = performance.now();
  frame();
  const ms = Math.round(performance.now()-start);
  return { eye:window.draw.view.eye, draws:cost.draws, corners:cost.corners, megabytes:+(cost.bytes/1e6).toFixed(2), ms, error:gl.getError(), picture:canvas.toDataURL("image/png"), pixels:[canvas.width,canvas.height] };
}

async function main() {
  const { values: given, positionals } = parseArgs({ allowPositionals:true, options:{
    root:{ type:"string", default:path.resolve(__dirname,"../..") }, out:{ type:"string", default:".10x/evidence/museum-views" },
    size:{ type:"string", default:"1280x800" }, dpr:{ type:"string", default:"1" }, quality:{ type:"string", default:"uhd" },
    browser:{ type:"string", default:"chromium" }, headed:{ type:"boolean", default:false }, swatches:{ type:"boolean", default:false }
  } });
  const root = path.resolve(given.root), out = path.resolve(given.out), [width,height] = given.size.split("x").map(Number);
  const views = readViews(positionals,given.swatches);
  const types = { ".js":"text/javascript", ".webp":"image/webp" };
  const page = `<!doctype html><body class="rotunda" id="museum" style="margin:0"><select class="quality" style="display:none"><option value="${given.quality === "auto" ? "auto" : "uhd"}"></option></select>
  <canvas style="display:block;width:${width}px;height:${height}px"></canvas>`;
  const server = http.createServer((request, response) => {
    const name = path.normalize(new URL(request.url,"http://localhost").pathname), file = path.join(root,name);
    if (name === "/") return response.setHeader("Content-Type","text/html").end(page);
    if (given.swatches && name.endsWith("/hallwork.js")) return response.setHeader("Content-Type","text/javascript").end(swatches);
    if (!file.startsWith(path.join(root,"assets")+path.sep) || !fs.existsSync(file)) return response.writeHead(404).end();
    response.setHeader("Content-Type",types[path.extname(file)] || "application/octet-stream");
    fs.createReadStream(file).pipe(response);
  });
  fs.mkdirSync(out,{ recursive:true });
  const engine = require("playwright")[given.browser];
  if (!engine?.launch) throw new Error("No such browser: "+given.browser);
  await new Promise(done => server.listen(0,"127.0.0.1",done));
  let failed = false, browser;
  try {
    browser = await engine.launch({ headless:!given.headed, firefoxUserPrefs:{ "webgl.force-enabled":true }, args:given.browser === "chromium" ? ["--use-angle=swiftshader","--enable-unsafe-swiftshader"] : [] });
    const tab = await browser.newPage({ viewport:{ width, height }, deviceScaleFactor:+given.dpr });
    tab.on("pageerror",error => { failed = true; console.error(error.message); });
    await tab.goto(`http://127.0.0.1:${server.address().port}/`);
    await tab.addScriptTag({ content:`window.tally=${tally}` });
    await tab.evaluate(open,portraits(root));
    for (const { name, at } of views) {
      const { picture, ...told } = await tab.evaluate(shoot,at);
      fs.writeFileSync(path.join(out,name+".png"),Buffer.from(picture.split(",")[1],"base64"));
      failed ||= told.error !== 0;
      console.log(JSON.stringify({ view:name, ...told }));
    }
  } finally { await browser?.close(); server.close(); }
  if (failed) process.exitCode = 1;
}
if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });
