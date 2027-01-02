// The blossom and the leaves of the garden's trees (boughs.js): a card for every spray, with the picture of one modelled in Blender
// (firmament/blossom.webp and blossom-relief.webp, from scripts/build/make-foliage.py). The garden fetches this when it opens.
import { compile, sunlight, frames, waterLight } from "./render-passes.js";
import { trees, grow, chances } from "./boughs.js";
import { lights, gardenPath } from "./garden.js";
import { layered } from "./leafage.js";
import { before } from "./afar.js";
const { cos, sin, PI, hypot, min, max, floor, sqrt, exp } = Math;
const golden = PI*(3-sqrt(5)), dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], unit = v => { const l = hypot(...v) || 1; return v.map(c => c/l); };

// The pictures from the top: three sprays of cherry, and three of maple. Of each, where its left and its right side lie from the middle of
// the picture, and how high up it ends, so that little of a card is empty. A picture is 1 wide and high.
export const pictures = { cherry:[0,1,2], maple:[3,4,5] };
export const outlines = [[-.33,.30,.97],[-.41,.29,.935],[-.28,.445,.835],[-.32,.31,.92],[-.455,.24,.83],[-.27,.31,1]];
// The way to the moon, as the room's shadows have it.
const moonward = unit([frames.garden[0],frames.garden[1],1]);

// How much light is left of what comes to p from the direction d through the clouds of blossom.
function passed(clouds, p, d, thick) {
  let way = 0;
  for (const { at, r } of clouds) {
    const o = p.map((c,k) => (c-at[k])/r[k]), v = d.map((c,k) => c/r[k]), a = dot(v,v), b = dot(o,v), h = b*b-a*(dot(o,o)-1);
    if (h > 0) way += max(0,(-b+sqrt(h))/a-max(0,(-b-sqrt(h))/a));
  }
  return exp(-thick*way);
}
// Every spray: of which tree, its foot, the way it rises and the way it faces, its height, picture, tone and sway; and its light: how much
// of the moon and of the sky comes to it, and how much of the lamps, and from where.
export function sprays() {
  const list = [], near = trees.map(tree => grow(tree).clouds);
  trees.forEach((tree,i) => {
    const chance = chances(tree.seed+5), pick = (a, b) => a+(b-a)*chance(), maple = tree.kind==="maple", clouds = near[i];
    // Trees close by shade each other.
    const shade = near.filter((_,j) => hypot(trees[j].x-tree.x,trees[j].y-tree.y) < 6).flat();
    clouds.forEach(({ at:middle, r },c) => {
      const n = Math.round((maple ? 30 : 27)*tree.full);
      for (let k=0;k<n;k++) {
        const h = 1-2*(k+.5)/n, a = k*golden+c, f = sqrt(1-h*h), way = [f*cos(a),f*sin(a),h], deep = pick(.45,.98), p = middle.map((v,j) => v+way[j]*r[j]*deep);
        // What lies inside another cloud is never seen.
        if (deep < .9 && clouds.some((other,j) => j!==c && other.at.reduce((sum,v,q) => sum+((p[q]-v)/other.r[q])**2,0) < .30)) continue;
        const up = unit(maple ? [way[0]+pick(-.5,.5),way[1]+pick(-.5,.5),pick(-.18,.30)] : [way[0]+pick(-.6,.6),way[1]+pick(-.6,.6),way[2]*.7+pick(-.2,.7)]), tall = maple ? pick(.46,.68) : pick(.58,.86);
        let out = maple ? [pick(-.5,.5)+way[0]*.3,pick(-.5,.5)+way[1]*.3,h<-.35 ? -1 : 1] : [way[0]+pick(-.6,.6),way[1]+pick(-.6,.6),way[2]+pick(-.3,.3)];
        out = unit(out.map((v,j) => v-up[j]*dot(out,up)));
        const foot = p.map((v,j) => v-up[j]*tall*.45), piece = pictures[tree.kind][floor(chance()*3)], tip = foot.map((v,j) => v+up[j]*tall);
        if (min(foot[2],tip[2]) < 2.05 && (gardenPath(foot[0],foot[1]) || gardenPath(tip[0],tip[1]))) continue;
        // The lamps near it: how strong, and from where on the whole.
        const sum = [0,0,0]; let lamp = 0;
        for (const l of lights) { const to = l.map((v,j) => v-p[j]), far = dot(to,to), s = .38/(.22+far); lamp += s; to.forEach((v,j) => { sum[j] += s*v/sqrt(far+1e-6); }); }
        list.push({ of:tree, at:foot, up, out, tall, wide:tall, piece, hue:pick(-1,1), sway:.5+.5*foot[2]/tree.high, moon:passed(shade,p,moonward,1.15), sky:.12+.88*passed(shade,p,[0,0,1],.95), lamp, toward:unit(sum) });
      }
    });
  });
  return list;
}

const leafUnit = 30, reliefUnit = 31, n = v => "("+Number(v).toFixed(5)+")";
const head = `#version 300 es
precision highp float;
precision highp int;
uniform vec4 eye;
uniform float stature, lift, clockTime;
uniform vec2 scale;`;
const standing = `${head}
layout(location=0) in vec4 foot;
layout(location=1) in vec4 rise;
layout(location=2) in vec4 front_;
layout(location=3) in vec4 own;
layout(location=4) in vec4 warm;
uniform float casting;
${sunlight}
out vec3 world, out_, side, up, toward, at3;
out float moon, sky, hue, lamp;
void main() {
  const vec3 EDGES[${outlines.length}]=vec3[](${outlines.map(row => "vec3("+row.map(n).join(",")+")").join(",")});
  vec2 q=vec2(gl_VertexID%2,gl_VertexID/2);
  int piece=int(own.x+.5);
  vec3 edges=EDGES[piece];
  float v=q.y*edges.z, u=q.x<.5 ? edges.x : edges.y;
  up=rise.xyz; out_=front_.xyz; side=cross(up,out_);
  vec3 p=foot.xyz+up*(v*foot.w)+side*(u*foot.w*own.w);
  // The same slow breeze as the rest of the garden's (render-passes.js), and a quicker one of each spray's own.
  p.xy+=vec2(.016,.01)*min(foot.z,5.)*sin(clockTime*.8+foot.x*.5+foot.y*.35)+own.z*v*vec2(.007,-.008)*sin(clockTime*2.1+foot.z*3.1+foot.x*5.);
  world=p; at3=vec3(.5+u,1.-v,own.x); moon=rise.w; hue=front_.w; sky=own.y; toward=warm.xyz; lamp=warm.w;
  if (casting>.5) { gl_Position=vec4(lightSpace(p),1.); return; }
  vec3 d=p-vec3(eye.xy,stature);
  float z=dot(d.xy,eye.zw);
  gl_Position=vec4(vec2(dot(d.xy,vec2(eye.w,-eye.z)),d.z)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`;
const shading = `${head}
in vec3 world, out_, side, up, toward, at3;
in float moon, sky, hue, lamp;
out vec4 color;
uniform mediump sampler2DArray foliage, shapes;
uniform float many, casting;
${waterLight}
void main() {
  vec4 a=texture(foliage,at3,-.6);
  if (casting>.5) { if (a.a<.45) discard; color=vec4(0.); return; }
  vec3 view=normalize(world-vec3(eye.xy,stature)), shape=texture(shapes,at3).rgb;
  // A card seen on its edge would be a line.
  float flat_=abs(dot(view,normalize(out_))), cover=a.a*(1.+.10*max(0.,log2(max(1e-4,length(dFdx(at3.xy))*512.))))*smoothstep(.20,.52,flat_);
  float sharp=clamp((cover-.48)/max(fwidth(cover),.08)+.5,0.,1.);
  if (sharp<(many>.5 ? .06 : .5)) discard;
  bool maple=at3.z>2.5;
  vec3 tone=a.rgb*(maple ? vec3(1.) : vec3(1.05,.86,1.02))*(1.+hue*(maple ? vec3(.10,.42,.05) : vec3(.02,.09,.05)));
  vec3 facing=normalize(out_); facing*=-sign(dot(facing,view));
  vec2 way=shape.xy*2.-1.;
  vec3 n=normalize(facing*.85+normalize(side)*way.x*.75+normalize(up)*way.y*.75);
  // Petals and thin leaves pass light on, most where the moon is behind them.
  const vec3 from=vec3(${moonward.map(n).join(",")});
  float face=max(0.,dot(n,from)), behind=pow(max(0.,dot(view,from)),2.), open_=.55+.45*shape.z;
  vec3 air=mix(vec3(.29,.21,.24),vec3(.56,.67,.86),.5+.5*n.z)*(.30+.70*sky);
  vec3 rgb=tone*(air+vec3(1.,.81,.54)*(.06+.94*moon)*(.62*face+.24+.55*behind))*open_;
  // Light goes on from petal to petal, so a crown glows from within.
  rgb=mix(rgb,tone*(.74+.30*sky+.55*behind)*open_,.46);
  rgb+=tone*vec3(1.,.58,.24)*1.8*lamp*(.35+.65*max(0.,dot(n,toward)))*open_;
  color=vec4(pixelate(rgb*vec3(1.05,1.,.93)),sharp);
}`;
export const orchardSources = [standing,shading];

const size = 20;
export function orchardMesh() {
  const all = sprays().sort((a,b) => a.of.y-b.of.y || a.of.x-b.of.x), data = new Float32Array(size*all.length);
  const rows = trees.slice().sort((a,b) => a.y-b.y || a.x-b.x).map(tree => { const own = all.filter(({ of }) => of===tree), from = all.indexOf(own[0]); return { x:tree.x, y:tree.y, from, to:from+own.length, r:max(...own.map(({ at }) => hypot(at[0]-tree.x,at[1]-tree.y)))+.7 }; });
  all.forEach(({ at, up, out, tall, piece, hue, sway, moon, sky, lamp, toward },k) => data.set([...at,tall,...up,moon,...out,hue,piece,sky,sway,k%2 ? 1 : -1,...toward,lamp],size*k));
  return { data, count:all.length, rows };
}
async function fetched(name) {
  const answer = await fetch(new URL(name,import.meta.url),{ signal:AbortSignal.timeout(20000) });
  if (!answer.ok) throw Error("The garden's blossom did not load");
  return createImageBitmap(await answer.blob(),{ colorSpaceConversion:"none", premultiplyAlpha:"none" });
}
// The pictures, and then what draws them: draw(shot) for the eye, cast(frame, time) into the map of shadows.
export async function orchard() {
  const bring = async (name, unit) => layered(unit,await fetched(name)), sheets = await Promise.all([bring("firmament/blossom.webp",leafUnit),bring("firmament/blossom-relief.webp",reliefUnit)]);
  return gl => {
    for (const sheet of sheets) sheet(gl);
    const program = compile(gl,standing,shading), at = Object.fromEntries(["eye","stature","lift","clockTime","scale","casting","sunFrame","many","foliage","shapes"].map(name => [name,gl.getUniformLocation(program,name)]));
    const { data, rows } = orchardMesh(), vao = gl.createVertexArray(), buffer = gl.createBuffer();
    const kept = [gl.getParameter(gl.ARRAY_BUFFER_BINDING),gl.getParameter(gl.CURRENT_PROGRAM)];
    gl.useProgram(program); gl.uniform1i(at.foliage,leafUnit); gl.uniform1i(at.shapes,reliefUnit); gl.useProgram(kept[1]);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer); gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    for (let k=0;k<size/4;k++) { gl.enableVertexAttribArray(k); gl.vertexAttribDivisor(k,1); }
    gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER,kept[0]);
    // The sprays from one to another. WebGL has no first instance, so the numbers are read from there on.
    function put(from, to) {
      const held = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      for (let k=0;k<size/4;k++) gl.vertexAttribPointer(k,4,gl.FLOAT,false,4*size,4*size*from+16*k);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,to-from);
      gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER,held);
    }
    return {
      draw({ camera:[x,y,s,c,tall], zoom, lift, time }) {
        gl.useProgram(program);
        gl.uniform4f(at.eye,x,y,s,c); gl.uniform1f(at.stature,tall); gl.uniform1f(at.lift,lift); gl.uniform1f(at.clockTime,time); gl.uniform2f(at.scale,...zoom); gl.uniform1f(at.casting,0);
        const many = gl.getParameter(gl.SAMPLES) > 1;
        gl.uniform1f(at.many,many ? 1 : 0);
        // The fourth number of a picture is light that is given off, and leaves have none (facade.js).
        const clear = gl.getParameter(gl.COLOR_CLEAR_VALUE); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); gl.clearColor(...clear); gl.colorMask(true,true,true,false);
        if (many) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
        // All in one go, from the first tree before the visitor to the last. They stand from south to north, as visitors come.
        const [from,to] = before(rows,x,y,s,c);
        if (to > from) put(from,to);
        gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
        gl.colorMask(true,true,true,true);
      },
      cast(frame, time) {
        gl.useProgram(program);
        gl.uniform4f(at.sunFrame,...frame); gl.uniform1f(at.clockTime,time); gl.uniform1f(at.casting,1);
        put(0,rows.at(-1).to);
      }
    };
  };
}
