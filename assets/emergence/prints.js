// What is printed in the museum: framed charts, papers on a desk, name plates and signs. Each is drawn once with the
// browser's own type on a sheet they all share, and hung as a flat rectangle over the room's mesh. A room lists its prints
// as { at, w, h, face, lean, light, glow, name, draw }: the middle, the size in metres, the compass heading it looks
// toward, how far it leans back, how brightly it is lit, how much of its own light it gives, and how it is drawn.
import { compile } from "./render-passes.js";
import { typefaces } from "./lettering.js";
const { sin, cos, ceil, min, max } = Math;

const vertex = `#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec4 leaf;
layout(location=2) in vec3 pool;
uniform vec4 eye;
uniform float stature, lift;
uniform vec2 scale;
out vec2 uv;
out vec2 lamp;
out vec3 spread;
void main() {
  spread=pool;
  uv=leaf.xy;
  lamp=leaf.zw;
  vec2 delta=point.xy-eye.xy;
  float z=dot(delta,eye.zw);
  gl_Position=vec4(vec2(dot(delta,vec2(eye.w,-eye.z)),point.z-stature)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`;
const fragment = `#version 300 es
precision highp float;
in vec2 uv;
in vec2 lamp;
in vec3 spread;
uniform sampler2D sheet;
uniform vec3 tint;
out vec4 color;
void main() {
  // A little sharper than the default, which suits lettering.
  vec4 ink=texture(sheet,uv,-.45);
  // What is cut out of a print is not there at all, so a lit sign can stand on a pole or hang in the air.
  if (ink.a<.45) discard;
  vec3 rgb=ink.rgb/ink.a;
  // The lamp over a print pools on its upper half and falls off toward the corners.
  float lit=lamp.x*(1.+spread.z*(.10-.50*dot(spread.xy*vec2(.8,.7)-vec2(0.,.4),spread.xy*vec2(.8,.7)-vec2(0.,.4))));
  color=vec4(rgb*mix(tint*lit,vec3(max(lamp.x,1.)),min(1.,lamp.y*1.4)),lamp.y*max(rgb.r,max(rgb.g,rgb.b)));
}`;

const gap = 8;
// Where each print lies on the sheet: rows of prints, the tallest first. pixels: how many to a metre, the same for all but a
// print that asks for its own. Throws nothing away: a room that asks for too much gets all of it, a little coarser.
export function arranged(prints, side = 4096, wanted = 1100) {
  for (let pixels=wanted;;pixels*=.94) {
    const boxes = prints.map((print,i) => ({ i, w:ceil(print.w*(print.fine ?? 1)*pixels), h:ceil(print.h*(print.fine ?? 1)*pixels) }));
    const spots = [];
    let x = gap, y = gap, row = 0;
    for (const { i, w, h } of [...boxes].sort((a,b) => b.h-a.h)) {
      if (x+w+gap > side) { x = gap; y += row+gap; row = 0; }
      spots[i] = { x, y, w, h };
      x += w+gap;
      row = max(row,h);
    }
    if (y+row+gap <= side && boxes.every(({ w }) => w+2*gap <= side)) return Object.assign(spots,{ high:y+row+gap });
  }
}
// A point on a print, or before it: a along it to the right, b up it and c out toward the reader, in metres from its middle.
export function onto({ at, face, lean = 0 }) {
  const right = [-cos(face),sin(face),0], up = [-sin(face)*sin(lean),-cos(face)*sin(lean),cos(lean)];
  const out = [sin(face)*cos(lean),cos(face)*cos(lean),sin(lean)];
  return (a,b,c = 0) => at.map((v,k) => v+a*right[k]+b*up[k]+c*out[k]);
}
// The four corners of a print, from the top left as somebody who faces it sees them.
export function corners(print) {
  const p = onto(print), { w, h } = print;
  return [[-1,1],[1,1],[-1,-1],[1,-1]].map(([a,b]) => p(a*w/2,b*h/2));
}

// rooms: what each room's number asks for, { prints, tint }. draw(shot) lays them over the picture. redraw(room, name, draw)
// writes one of them again. fresh() is called when the museum's typefaces have come and a room's prints are set in them.
export function printPass(gl, scene, rooms, fresh = () => {}) {
  // A phone's screen shows no more than a sheet of 2048 holds.
  const side = min(gl.getParameter(gl.MAX_TEXTURE_SIZE),min(innerWidth,innerHeight)*min(2,devicePixelRatio) < 1000 ? 2048 : 4096);
  const program = compile(gl,vertex,fragment), hung = new Map();
  const at = Object.fromEntries(["eye","stature","lift","scale","tint","sheet"].map(name => [name,gl.getUniformLocation(program,name)]));
  const finer = gl.getExtension("EXT_texture_filter_anisotropic");
  gl.useProgram(program);
  gl.uniform1i(at.sheet,0);
  gl.useProgram(scene.program);

  let fontsReady = false;
  function drawn(print, { w, h }) {
    const leaf = Object.assign(document.createElement("canvas"),{ width:w, height:h }), ctx = leaf.getContext("2d");
    // A print is drawn in its own measure, a thousand across.
    ctx.scale(w/1000,w/1000);
    ctx.textBaseline = "alphabetic";
    print.draw(ctx,1000,1000*print.h/print.w);
    return leaf;
  }
  function send(leaf, spot) {
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texSubImage2D(gl.TEXTURE_2D,0,spot.x,spot.y,gl.RGBA,gl.UNSIGNED_BYTE,leaf);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  }
  function hang(room) {
    const { prints } = rooms[room], spots = arranged(prints,side), data = [];
    const texture = gl.createTexture(), vao = gl.createVertexArray();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texStorage2D(gl.TEXTURE_2D,8,gl.RGBA8,side,spots.high);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    if (finer) gl.texParameterf(gl.TEXTURE_2D,finer.TEXTURE_MAX_ANISOTROPY_EXT,min(16,gl.getParameter(finer.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    prints.forEach((print,i) => {
      const spot = spots[i], p = corners(print), { light = 1, glow = 0, fall = .3 } = print;
      send(drawn(print,spot),spot);
      const u = [spot.x+.5,spot.x+spot.w-.5].map(v => v/side), v = [spot.y+.5,spot.y+spot.h-.5].map(q => q/spots.high);
      const corner = k => [...p[k],u[k%2],v[k>>1],light,glow,k%2 ? 1 : -1,k<2 ? 1 : -1,fall];
      for (const k of [0,2,1,1,2,3]) data.push(...corner(k));
    });
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
    for (const [k,size,from] of [[0,3,0],[1,4,12],[2,3,28]]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k,size,gl.FLOAT,false,40,from); }
    gl.bindVertexArray(null);
    const made = { texture, vao, spots, count:6*prints.length };
    hung.set(room,made);
    // More than one gallery can open before the fonts arrive. Repaint every waiting sheet once.
    if (!fontsReady) typefaces().then(() => {
      fontsReady = true;
      if (gl.isContextLost()) return;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D,texture);
      prints.forEach((print,i) => send(drawn(print,spots[i]),spots[i]));
      gl.generateMipmap(gl.TEXTURE_2D);
      fresh();
    });
    return made;
  }
  return {
    draw({ room, camera, zoom, lift }) {
      if (!rooms[room]) return;
      const { texture, vao, count } = hung.get(room) ?? hang(room);
      gl.useProgram(program);
      gl.uniform4f(at.eye,...camera.slice(0,4));
      gl.uniform1f(at.stature,camera[4]);
      gl.uniform1f(at.lift,lift);
      gl.uniform2f(at.scale,...zoom);
      gl.uniform3f(at.tint,...rooms[room].tint);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES,0,count);
      gl.bindVertexArray(null);
      gl.useProgram(scene.program);
    },
    redraw(room, name, draw) {
      const { prints } = rooms[room], i = prints.findIndex(print => print.name===name), made = hung.get(room);
      prints[i].draw = draw;
      if (!made) return;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D,made.texture);
      send(drawn(prints[i],made.spots[i]),made.spots[i]);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
  };
}

// Intersect a viewing ray with the front of a print in the same local axes used by the shader.
export function hitsPrint(print, eye, ray) {
  const { at, face, lean = 0, w, h } = print;
  const dot = (a,b) => a.reduce((sum,v,i) => sum+v*b[i],0);
  const normal = [sin(face)*cos(lean),cos(face)*cos(lean),sin(lean)];
  const angle = dot(normal,ray);
  if (angle >= -1e-5) return false;
  const from = eye.map((v,i) => v-at[i]), t = -dot(normal,from)/angle;
  if (t <= 0 || t > 7) return false;
  const hit = from.map((v,i) => v+t*ray[i]);
  return Math.abs(dot(hit,[-cos(face),sin(face),0])) <= w/2 &&
    Math.abs(dot(hit,[-sin(face)*sin(lean),-cos(face)*sin(lean),cos(lean)])) <= h/2;
}
