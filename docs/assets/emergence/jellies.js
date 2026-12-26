// Jellies are mostly water, so they are drawn after everything solid, with blending on: what shows is
// their edges, their stomachs and the light that runs through them. Space here is upright, bell on top,
// with the rim of the bell at z = 0 and its radius at half a unit.
import { compile, waterLight } from "./render-passes.js?v=516c919b0e";
import { tankShape } from "./aquarium.js?v=87ae608a10";
import { builder } from "./mesh.js?v=e566d5f341";
const { sin, cos, PI, sqrt } = Math;
const tau = PI*2;

// Rings of radius and height, closed into a surface of revolution with a scalloped rim.
function bell(b, outer, inner, lobes, depth, around, materials) {
  const ring = ([r,z]) => ({ c:[0,0,z], u:[r,0,0], v:[0,r,0] });
  const scallop = rows => (a,i) => { const k = 1-depth*Math.max(0,rows[i][0]/.5-.75)*4*(.5+.5*cos(lobes*a)); return [cos(a)*k,sin(a)*k]; };
  b.loft(outer.map(ring),around,materials[0],scallop(outer));
  b.loft(inner.map(ring),around,materials[1],scallop(inner));
}
// A hanging ribbon, thin across and ruffled along its edge.
function ribbon(b, at, out, length, width, ruffle, material, steps) {
  const [c,s] = [cos(at),sin(at)], rows = [];
  for (let i=0;i<=steps;i++) {
    const t = i/steps, r = out*(1-.45*t)+.03*sin(t*9+at*3), w = width*sqrt(Math.max(.02,1-t))*(1+ruffle*sin(i*2.3+at)), turn = at+ruffle*1.4*sin(i*1.7+at*2);
    rows.push({ c:[r*c,r*s,.05-length*t], u:[-sin(turn)*w,cos(turn)*w,0], v:[c*.006,s*.006,0] });
  }
  b.loft(rows,6,material);
}
export function moonJelly() {
  const b = builder(), arc = n => Array.from({ length:n+1 },(_,i) => { const a = .04+(PI/2-.04)*i/n; return [.5*sin(a),.235*cos(a)]; });
  bell(b,arc(11),arc(8).map(([r,z]) => [r*.94,z*.62+.005]),8,.05,40,[72,73]);
  for (let k=0;k<4;k++) ribbon(b,k*PI/2+PI/4,.10,.50,.06,.7,74,18);
  // A fringe of short, fine tentacles all round the rim.
  for (let k=0;k<72;k++) {
    const a = k*tau/72, rows = [];
    for (let i=0;i<=3;i++) { const t = i/3, w = .0045*(1-.6*t); rows.push({ c:[.492*cos(a),.492*sin(a),.012-(.13+.05*sin(k*2.4))*t], u:[-sin(a)*w,cos(a)*w,0], v:[cos(a)*w,sin(a)*w,0] }); }
    b.loft(rows,3,75);
  }
  return b.mesh();
}
export function seaNettle() {
  const b = builder(), arc = n => Array.from({ length:n+1 },(_,i) => { const a = .04+(PI/2-.04)*i/n; return [.42*sin(a)**.9,.36*cos(a)]; });
  bell(b,arc(12),arc(8).map(([r,z]) => [r*.93,z*.70+.005]),16,.07,48,[76,77]);
  for (let k=0;k<4;k++) { ribbon(b,k*PI/2+.3,.09,1.7,.10,.8,78,44); ribbon(b,k*PI/2+.9,.05,1.25,.07,1.0,78,34); }
  for (let k=0;k<24;k++) {
    const a = k*tau/24+.1, rows = [];
    for (let i=0;i<=18;i++) { const t = i/18, w = .0075*(1-.75*t); rows.push({ c:[.40*cos(a),.40*sin(a),.012-(1.75+.5*sin(k*2.4))*t], u:[-sin(a)*w,cos(a)*w,0], v:[cos(a)*w,sin(a)*w,0] }); }
    b.loft(rows,3,79);
  }
  return b.mesh();
}

const vertex = `#version 300 es
layout(location=0) in vec4 point;
layout(location=1) in vec4 pose;
layout(location=2) in vec4 motion;
layout(location=3) in vec3 surface;
layout(location=4) in float who;
uniform vec4 eye;
uniform float stature;
uniform vec2 scale;
uniform int chosen;
uniform float lift;
out vec3 world, local, turn;
flat out int material, picked;
// The bell snaps shut and opens slowly.
float squeeze(float beat) { float s=.5+.5*sin(beat+.55*sin(beat)); return s*s; }
void main() {
  local=point.xyz;
  material=int(point.w);
  picked=int(who)==chosen ? 1 : 0;
  vec3 p=local, n=surface;
  float beat=motion.y, out1=min(1.2,length(p.xy)/.5), down=max(0.,-p.z);
  // The squeeze starts at the crown, reaches the rim later and runs on down whatever hangs from it.
  float grip=squeeze(beat-1.1*out1-2.4*down)*exp(-down*.9);
  p.xy*=1.-.30*grip*out1*out1;
  if (p.z>=0.) p.z+=.07*grip*(1.-out1*.6)-.05*grip*out1;
  else p.z-=.05*grip;
  // Trailing parts sway in a slow current, wider toward their ends.
  vec2 drift=vec2(sin(beat*.31+down*2.1+motion.x),cos(beat*.27+down*1.7+motion.x*1.7));
  p.xy+=.16*down*drift*min(1.,down*1.4)+.03*down*vec2(sin(down*9.-beat+local.x*20.),cos(down*8.-beat*.9+local.y*20.));
  p.z+=.06*(squeeze(beat-.6)-.4);
  float cb=cos(motion.w), sb=sin(motion.w), cp=cos(motion.z), sp=sin(motion.z), cy=cos(motion.x), sy=sin(motion.x);
  #define ATTITUDE(v) v=vec3(v.x,v.y*cb-v.z*sb,v.y*sb+v.z*cb); v=vec3(v.x*cp-v.z*sp,v.y,v.x*sp+v.z*cp); v=vec3(v.x*cy-v.y*sy,v.x*sy+v.y*cy,v.z);
  ATTITUDE(p)
  ATTITUDE(n)
  world=pose.xyz+pose.w*p;
  turn=n;
  vec2 delta=world.xy-eye.xy;
  float z=dot(delta,eye.zw);
  gl_Position=vec4(vec2(dot(delta,vec2(eye.w,-eye.z)),world.z-stature)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`;
const fragment = `#version 300 es
precision highp float;
in vec3 world, local, turn;
flat in int material, picked;
uniform vec4 eye;
uniform float stature;
uniform float clockTime;
out vec4 color;
${waterLight}
${tankShape}
void main() {
  vec3 viewer=vec3(eye.xy,stature), V=normalize(viewer-world), n=normalize(turn);
  float graze=1.-min(1.,abs(dot(n,V))), r=length(local.xy), a=atan(local.y,local.x);
  // Lit from the column's floor, and faintly from its hood.
  vec3 light=mix(vec3(.50,.86,1.25),vec3(.62,.62,1.15),smoothstep(.6,4.2,world.z))*(1.25-.35*smoothstep(.5,3.4,world.z));
  vec3 rgb=vec3(0.);
  float cover=0., glint=pow(max(0.,dot(reflect(-V,n),normalize(vec3(.2,-.3,.93)))),46.);
  // A film a few hundred nanometres thick: its colour runs through the spectrum as the bell turns away.
  float film=1.9*sqrt(max(0.,1.-.56*(1.-(1.-graze)*(1.-graze))))+.45*noise(local.xy*9.);
  vec3 sheen=.5+.5*cos(6.2832*(film*vec3(1.,1.22,1.48)+vec3(.02,.12,.30)));
  if (material==72 || material==76) {
    bool moon=material==72;
    vec3 tint=moon ? vec3(.50,.74,1.) : vec3(1.,.52,.14);
    float spokes=moon ? 16. : 32., line=abs(fract(a*spokes/6.28318)-.5)*2.;
    // Canals branch as they near the rim.
    float fork=abs(fract(a*spokes/3.14159+.25*sin(r*30.))-.5)*2.;
    float canal=moon ? smoothstep(.86,.98,line)*smoothstep(.08,.26,r)*.30+smoothstep(.86,.98,fork)*smoothstep(.27,.40,r)*.26 : smoothstep(.45,.9,line)*smoothstep(.03,.34,r)*.55;
    float rim=smoothstep(moon ? .455 : .375,moon ? .5 : .42,r);
    // Stinging cells: pale grains scattered over the crown.
    vec2 q=vec2(a*r*36.,local.z*36.+r*20.);
    float grain=step(.80,hash(floor(q)))*(1.-smoothstep(.15,.42,length(fract(q)-.5)));
    float body=(moon ? .10 : .30)+.85*pow(graze,2.);
    rgb=tint*(body+canal+rim*.70)+sheen*pow(graze,1.5)*(moon ? .55 : .30)+tint*grain*.30;
    cover=(moon ? .05 : .30)+.26*pow(graze,2.)+.20*rim;
    rgb+=vec3(1.)*glint*.9;
  } else if (material==73) {
    // Four horseshoes, the jelly's gonads, show through the bell.
    vec2 q=abs(local.xy);
    q=vec2(q.x+q.y,q.y-q.x)*.70711;
    vec2 d=q-vec2(.165,0.);
    float ring=abs(length(d)-.075), shoe=(1.-smoothstep(.012,.032,ring))*smoothstep(-.075,-.035,d.x);
    float frill=.65+.35*sin(atan(d.y,d.x)*22.);
    rgb=vec3(1.,.50,.92)*shoe*frill*1.25+vec3(.30,.55,1.)*(.07+.10*graze);
    cover=shoe*.5+.02;
  } else if (material==77) { rgb=vec3(1.,.40,.08)*(.16+.45*graze); cover=.10; }
  else if (material==74 || material==78) {
    // Lace: folds catch the light at their edges, and the web between them is nearly clear.
    float fold=noise(vec2(local.z*34.,a*5.)), web=noise(vec2(local.z*90.+fold*4.,a*14.)), hem=pow(graze,1.4);
    float lace=smoothstep(.30,.72,fold*.6+web*.5);
    rgb=(material==74 ? vec3(.62,.76,1.) : mix(vec3(1.,.86,.74),vec3(1.,.62,.44),smoothstep(-.9,.0,local.z)))*(.08+.36*lace+.52*hem);
    if (material==78) rgb*=.52;
    cover=(material==74 ? .10 : .20)+.28*lace;
  } else {
    float bead1=.65+.35*sin(local.z*120.);
    rgb=(material==75 ? vec3(.60,.80,1.)*.62 : vec3(1.,.30,.16)*.95)*bead1; cover=material==75 ? .12 : .34;
  }
  rgb*=light*(1.15+.7*caustic(world.xy*2.+world.z,clockTime));
  if (picked==1) rgb=rgb*1.35+vec3(.95,.75,.30)*pow(graze,2.)*.8;
  float clear=exp(-wet(viewer,world)*.075);
  color=vec4(rgb*clear,cover*clear);
}`;

export const jellySources = [vertex, fragment];
// Draws the clear animals. Blending and depth writes are the caller's, as for the glass.
export function jellyPass(gl, scene) {
  const program = compile(gl,vertex,fragment);
  const [eye,scale,chosen,clock,raise,stature] = ["eye","scale","chosen","clockTime","lift","stature"].map(name => gl.getUniformLocation(program,name));
  gl.useProgram(scene.program);
  return (time,view,zoom,lift,batches) => {
    gl.useProgram(program);
    gl.uniform4f(eye,...view.slice(0,4));
    gl.uniform1f(stature,view[4]);
    gl.uniform2f(scale,...zoom);
    gl.uniform1f(clock,time);
    gl.uniform1f(raise,lift);
    for (const { vao, count, type, n, picked } of batches) {
      gl.uniform1i(chosen,picked);
      gl.bindVertexArray(vao);
      gl.drawElementsInstanced(gl.TRIANGLES,count,type,0,n);
    }
    gl.bindVertexArray(null);
    gl.useProgram(scene.program);
  };
}
