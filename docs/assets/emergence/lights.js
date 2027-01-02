import{compile as z}from"./render-passes.js?v=22b0a13eba";import{lamps as A,carry as g}from"./airport.js?v=41571452c5";const s=`#version 300 es
precision highp float;
layout(location=0) in vec4 lamp;
layout(location=1) in vec3 hue;
layout(location=2) in vec3 manner;
uniform vec4 eye;
uniform float stature;
uniform vec2 scale;
uniform float lift, clockTime, tall;
${g}
out vec3 tint;
flat out float core;
void main() {
  int how=int(manner.x), on=int(manner.z);
  vec3 at=lamp.xyz, viewer=vec3(eye.xy,stature);
  float size=lamp.w, bright=1., halo=1.;
  if (on>=0) {
    at=taken(on,lamp.xyz);
    size*=fleet[2*on].w;
    bright=fleet[2*on+1].w;
    // Which way the visitor is, as the aircraft sees it.
    float ahead=dot(normalize(viewer-at),turned(on,vec3(0.,1.,0.)));
    if (how==4) { bright*=smoothstep(.30,.98,ahead)*1.6; halo=1.+3.2*smoothstep(.80,1.,ahead); }
    if (how==5) { bright*=(1.-smoothstep(-.25,.55,ahead))*1.2; halo=1.7; }
    if (how==6) { bright*=(1.-smoothstep(-.95,-.35,ahead))*.8; halo=1.4; }
  }
  float beat=clockTime-manner.y;
  if (how==1) { float turn=fract(clockTime*.55+manner.y); bright=.30+1.25*exp(-turn*9.); }
  // Every pulse swells and fades: nothing here flashes.
  if (how==2) { float s=.5+.5*sin((clockTime*.62+manner.y)*6.28318); bright*=.10+1.1*s*s*s; }
  if (how==7) { float s=.5+.5*sin((clockTime*.62+manner.y)*6.28318); bright*=.85+.9*s*s*s; halo=2.1+.7*s*s; }
  if (how==3) { float s=fract(clockTime*.52+manner.y); bright*=.04+1.3*smoothstep(0.,.07,s)*(1.-smoothstep(.09,.26,s)); halo=1.5; }
  vec2 delta=at.xy-eye.xy;
  float z=dot(delta,eye.zw);
  if (z<.3 || bright<.004) { gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=1.; tint=vec3(0.); core=0.; return; }
  gl_Position=vec4(vec2(dot(delta,vec2(eye.w,-eye.z)),at.z-stature)*scale+vec2(0.,lift*z),z*1.002-.1,z);
  // Stand a little nearer than the thing that carries it, so its own housing does not cut it in half.
  gl_Position.z-=.0016*z;
  // A light too small to fill a pixel is drawn as one, fainter; its halo is a matter of brightness, not of size.
  float px=size*scale.y*tall/z;
  if (on>=0) px=max(px,tall*.0021);
  // Keep the red fin beacon visible between pixel centres on small render targets.
  if (how==7) px=max(px,1.5);
  float wide=px*(1.+2.1*halo)+tall*(on>=0 ? .0095 : .0035)*halo;
  gl_PointSize=clamp(wide,2.5,tall*.24);
  core=clamp(px/gl_PointSize,.10,.8);
  tint=hue*bright*min(1.25,(on>=0 ? .95 : .42)+px*.22);
}`,f=`#version 300 es
precision highp float;
in vec3 tint;
flat in float core;
out vec4 color;
void main() {
  float r=length(gl_PointCoord*2.-1.);
  if (r>1.) discard;
  float middle=(1.-smoothstep(core*.55,core*1.25,r)), air=pow(1.-r,3.);
  // The middle burns out toward white; the halo keeps the colour.
  vec3 rgb=tint*(air*.62)+mix(tint,vec3(dot(tint,vec3(.34))),.35)*middle*1.15;
  color=vec4(rgb,min(1.,(middle*.9+air*.25)*max(tint.r,max(tint.g,tint.b))));
}`;export const lightsSources=[s,f];export function lightsPass(e,i){const r=z(e,s,f),n=e.createVertexArray(),c=e.createBuffer(),l=A(),[h,m,u,d,p,v,y]=["eye","scale","lift","clockTime","tall","fleet","stature"].map(t=>e.getUniformLocation(r,t));return e.bindVertexArray(n),e.bindBuffer(e.ARRAY_BUFFER,c),e.bufferData(e.ARRAY_BUFFER,new Float32Array(l.flat()),e.STATIC_DRAW),[[4,0],[3,4],[3,7]].forEach(([t,o],a)=>{e.enableVertexAttribArray(a),e.vertexAttribPointer(a,t,e.FLOAT,!1,40,o*4)}),e.bindVertexArray(null),e.useProgram(i.program),(t,o,a,x,b,w)=>{e.useProgram(r),e.uniform4f(h,...o.slice(0,4)),e.uniform1f(y,o[4]),e.uniform2f(m,...a),e.uniform1f(u,x),e.uniform1f(d,t),e.uniform1f(p,b),e.uniform4fv(v,w),e.bindVertexArray(n),e.drawArrays(e.POINTS,0,l.length),e.bindVertexArray(null),e.useProgram(i.program)}}
