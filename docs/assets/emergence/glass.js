// The aquarium's glass. It is drawn last, over the reef and the animals, so it only adds what glass
// adds: a sheen that grows toward grazing angles, the halls' lamps and the bright surface mirrored in
// it, and the light that crawls over it from the waves.
import { compile, waterLight } from "./render-passes.js?v=fe82b066b4";
import { aquariumGlass, lamps, tunnel, dome, tankShape } from "./aquarium.js?v=f7f5fc8444";

const vertex = `#version 300 es
layout(location=0) in vec4 point;
uniform vec4 eye;
uniform float stature;
uniform vec2 scale;
uniform float lift;
out vec3 world;
flat out int kind;
void main() {
  world=point.xyz;
  kind=int(point.w);
  vec2 delta=world.xy-eye.xy;
  float z=dot(delta,eye.zw);
  gl_Position=vec4(vec2(dot(delta,vec2(eye.w,-eye.z)),world.z-stature)*scale+vec2(0.,lift*z),z*1.002-.1,z);
}`;
const fragment = `#version 300 es
precision highp float;
in vec3 world;
flat in int kind;
uniform vec4 eye;
uniform float stature;
uniform float clockTime;
out vec4 color;
${waterLight}
${tankShape}
void main() {
  vec3 viewer=vec3(eye.xy,stature), V=normalize(viewer-world), n=vec3(0.,1.,0.);
  // The true curve, not its facets.
  if (kind==1) {
    float out2=length(vec2(world.x,world.y-${dome.y.toFixed(2)}));
    n=abs(world.x)<${(tunnel.half+.02).toFixed(3)} && out2>2.72 ? vec3(world.x,0.,max(0.,world.z-${tunnel.spring.toFixed(3)})) : vec3(world.x,world.y-${dome.y.toFixed(2)},max(0.,world.z-${dome.spring.toFixed(3)}));
  } else if (kind==2) n=vec3(world.x-3.7*sign(world.x),world.y-19.4,0.);
  else if (world.x>13.9) n=vec3(1.,0.,0.);
  n=normalize(n);
  n*=sign(dot(n,V)+1e-5);
  float face=clamp(dot(n,V),0.,1.), graze=pow(1.-face,4.);
  vec3 R=reflect(-V,n);
  // What it mirrors: the sea's bright ceiling from inside the tunnel, the dim hall from outside.
  vec3 seen=mix(vec3(.010,.05,.10),vec3(.16,.60,.72),smoothstep(.1,.95,R.z));
  float lit=0.;
  const vec3 lamps[${lamps.length}]=vec3[${lamps.length}](${lamps.map(l => "vec3("+l.map(v => v.toFixed(2)).join()+")").join()});
  if (kind!=1) for (int i=0;i<${lamps.length};i++) {
    // Each sconce is a short upright glow, a little doubled by the glass's two faces.
    vec3 to=lamps[i]-world;
    float far1=max(.5,dot(to,R));
    vec3 miss=(R*far1-to)/vec3(.11,.11,.30);
    lit+=exp(-dot(miss,miss))+.35*exp(-dot(miss-vec3(.9,.9,.12),miss-vec3(.9,.9,.12)));
  }
  // Rib lights and the curbs draw long soft lines on curved glass.
  float line=kind==1 ? smoothstep(.965,1.,R.z)*.35+pow(max(0.,1.-abs(R.z-.32)*9.),2.)*.20 : 0.;
  float crawl=caustic(kind==1 ? world.xy*1.2+world.z : vec2(world.x+world.y,world.z)*.8,clockTime*.8);
  float share=kind==2 ? .10+.62*graze : .025+.60*graze;
  vec3 rgb=seen*share+vec3(.55,.92,1.)*(line*.35+crawl*(kind==1 ? .055 : .018))+vec3(1.,.66,.30)*min(1.,lit)*(.10+.75*graze);
  float cover=share*.65;
  // A jelly's column holds deep blue water of its own.
  if (kind==2) { rgb+=vec3(.004,.022,.055)*(1.3-.7*graze)+vec3(.10,.34,.50)*pow(1.-face,2.5)*.5; cover=min(.85,.07+.42*pow(1.-face,1.5)); }
  // Glass on the far side of the tank fades into the water before it.
  float clear=exp(-.075*wet(viewer,world))*(1.-.5*smoothstep(8.,18.,length(viewer-world)));
  color=vec4(rgb*clear,min(1.,cover)*clear);
}`;

export const glassSources = [vertex, fragment];
export function glassPass(gl, scene) {
  const program = compile(gl,vertex,fragment);
  const [eye,scale,lift,clock,stature] = ["eye","scale","lift","clockTime","stature"].map(name => gl.getUniformLocation(program,name));
  const mesh = aquariumGlass(), vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER,null);
  gl.useProgram(scene.program);
  // Blending is on already: the light it adds is premultiplied, and the glow below shows through.
  return (time,camera,zoom,raise) => {
    gl.useProgram(program);
    gl.uniform4f(eye,...camera.slice(0,4));
    gl.uniform1f(stature,camera[4]);
    gl.uniform2f(scale,...zoom);
    gl.uniform1f(lift,raise);
    gl.uniform1f(clock,time);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES,0,mesh.length/4);
    gl.bindVertexArray(null);
    gl.useProgram(scene.program);
  };
}
