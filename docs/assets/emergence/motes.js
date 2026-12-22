// What drifts in the tank: specks of plankton that sink and wander, blurred when they pass close to the
// eye, and strings of bubbles from the air stones in the reef, which wobble and swell as they rise.
import { compile } from "./render-passes.js?v=9435c15102";
import { daylight } from "./water.js?v=6bebbb692f";
import { tank } from "./aquarium.js?v=0cf13daaee";

const specks = 520, string = 44;
// Where the air stones lie, clear of the glass and of the animals' favourite corals.
export const airStones = [[-2.35,5.05],[2.5,11.4],[-8.6,2.6],[9.6,13.3],[12.4,6.9],[-5.2,13.2]];

const n = v => v.toFixed(3);
const vertex = `#version 300 es
precision highp float;
uniform vec4 eye;
uniform vec2 scale;
uniform float lift, clockTime, tall;
out vec4 tint;
flat out float bubble, soft1;
uniform highp sampler3D net;
float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54); }
${daylight}
vec3 scatter(float i) { return vec3(hash(vec2(i,1.7)),hash(vec2(i,9.2)),hash(vec2(i,23.4))); }
void main() {
  float i=float(gl_VertexID), t=clockTime, radius;
  vec3 at;
  vec3 h=scatter(i);
  bubble=i<${n(specks)} ? 0. : 1.;
  if (bubble<.5) {
    vec3 room=vec3(27.4,15.6,${n(tank.top-tank.floor-.15)});
    at=vec3(h.x*room.x,h.y*room.y,mod(h.z*room.z-t*(.012+.02*h.x),room.z))+vec3(-13.7,.2,${n(tank.floor+.08)});
    at+=vec3(sin(t*.11+h.y*50.),cos(t*.09+h.z*50.),.4*sin(t*.13+h.x*50.))*.45;
    radius=.0032+.0085*h.z*h.z*h.x;
  } else {
    float k=i-${n(specks)}, one=floor(k/${n(string)});
    const vec2 stones[${airStones.length}]=vec2[${airStones.length}](${airStones.map(a => `vec2(${n(a[0])},${n(a[1])})`).join()});
    // Air comes in breaths: a stone's bubbles bunch together and leave gaps.
    float order=(k-one*${n(string)})/${n(string)}, turn=order+.035*sin(order*19.+one*2.)+.02*h.x;
    float up=fract(turn+t*.075*(1.+.06*one)+one*.31), rise=pow(up,.94);
    at=vec3(stones[int(one)],mix(${n(tank.floor+.12)},${n(tank.top-.03)},rise));
    float wander=.05+.20*rise, a=t*1.7+h.y*40.+rise*(17.+6.*h.x);
    at.xy+=wander*vec2(cos(a),sin(a*1.13+h.z*6.))*(.35+.65*h.z)+(h.xy-.5)*.12;
    radius=(.0055+.014*h.z*h.z)*(1.+.7*rise);
  }
  vec3 viewer=vec3(eye.xy,1.8);
  vec2 delta=at.xy-eye.xy;
  float z=dot(delta,eye.zw);
  if (z<.25 || !submerged(at) || at.z>${n(tank.top-.02)}) { gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=1.; tint=vec4(0.); soft1=0.; return; }
  gl_Position=vec4(vec2(dot(delta,vec2(eye.w,-eye.z)),at.z-1.8)*scale+vec2(0.,lift*z),z*1.002-.1,z);
  // Specks nearer than the reef are out of focus: larger, fainter discs.
  float blur=bubble<.5 ? .0075*max(0.,1.-z/2.6) : 0., wide=(radius+blur)*scale.y*tall/z;
  gl_PointSize=clamp(wide,1.6,bubble<.5 ? 30. : 46.);
  soft1=blur/(radius+blur);
  float far1=wet(viewer,at), dim=min(1.,wide*wide/2.56)*(radius*radius)/((radius+blur)*(radius+blur));
  vec3 light=daylight(at.z);
  float beam=textureLod(net,vec3((at.xy-vec2(.0994,.2982)*(at.z-${n(tank.top)}))*.105,t*.055),2.).r;
  tint=vec4((bubble<.5 ? vec3(.72,.95,1.)*(.25+3.2*beam)*light : vec3(.62,.95,1.)*(.35+.65*light))*exp(-far1*vec3(.13,.09,.08)),dim);
}`;
const fragment = `#version 300 es
precision highp float;
in vec4 tint;
flat in float bubble, soft1;
out vec4 color;
void main() {
  vec2 q=gl_PointCoord*2.-1.;
  float r=length(q);
  if (r>1.) discard;
  if (bubble<.5) {
    float disc=mix(smoothstep(1.,.1,r),smoothstep(1.,.82,r)*(.75+.25*r),soft1);
    color=vec4(tint.rgb*disc*max(.10,tint.a)*.85,0.);
    return;
  }
  // A bubble is a mirror at its rim and a window in its middle, with the bright surface upside down in it.
  float rim=smoothstep(.55,.95,r)*smoothstep(1.,.93,r), top=smoothstep(.42,.12,length(q-vec2(-.28,-.38))), under=smoothstep(.75,.35,length(q-vec2(.05,.42)))*.35;
  color=vec4(tint.rgb*(rim*.85+top*1.1+under)*min(1.,tint.a*1.6),(.10+.25*rim)*min(1.,tint.a));
}`;

export function motesPass(gl, scene) {
  const program = compile(gl,vertex,fragment), vao = gl.createVertexArray();
  const [eye,scale,lift,clock,tall] = ["eye","scale","lift","clockTime","tall"].map(name => gl.getUniformLocation(program,name));
  gl.useProgram(scene.program);
  // Blending and depth writes are the caller's, as for the glass. A slow device gets the bubbles alone.
  return (time,view,zoom,raise,height,light) => {
    const first = light ? specks : 0;
    gl.useProgram(program);
    gl.uniform4f(eye,...view);
    gl.uniform2f(scale,...zoom);
    gl.uniform1f(lift,raise);
    gl.uniform1f(clock,time);
    gl.uniform1f(tall,height);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.POINTS,first,specks+string*airStones.length-first);
    gl.bindVertexArray(null);
    gl.useProgram(scene.program);
  };
}
