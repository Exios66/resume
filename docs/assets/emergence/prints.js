import{compile as O}from"./render-passes.js?v=7a6e15e7db";import{typefaces as G}from"./lettering.js?v=398f8d8e3f";const{sin:P,cos:X,ceil:w,min:b,max:F}=Math,W=`#version 300 es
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
}`,Y=`#version 300 es
precision mediump float;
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
}`,h=8;export function arranged(e,a=4096,n=1100){for(let d=n;;d*=.94){const p=e.map((s,c)=>({i:c,w:w(s.w*(s.fine??1)*d),h:w(s.h*(s.fine??1)*d)})),m=[];let x=h,o=h,u=0;for(const{i:s,w:c,h:A}of[...p].sort((D,t)=>t.h-D.h))x+c+h>a&&(x=h,o+=u+h,u=0),m[s]={x,y:o,w:c,h:A},x+=c+h,u=F(u,A);if(o+u+h<=a&&p.every(({w:s})=>s+2*h<=a))return Object.assign(m,{high:o+u+h})}}export function onto({at:e,face:a,lean:n=0}){const d=[-X(a),P(a),0],p=[-P(a)*P(n),-X(a)*P(n),X(n)],m=[P(a)*X(n),X(a)*X(n),P(n)];return(x,o,u=0)=>e.map((s,c)=>s+x*d[c]+o*p[c]+u*m[c])}export function corners(e){const a=onto(e),{w:n,h:d}=e;return[[-1,1],[1,1],[-1,-1],[1,-1]].map(([p,m])=>a(p*n/2,m*d/2))}export function printPass(e,a,n,d=()=>{}){const p=b(e.getParameter(e.MAX_TEXTURE_SIZE),b(innerWidth,innerHeight)*b(2,devicePixelRatio)<1e3?2048:4096),m=O(e,W,Y),x=new Map,o=Object.fromEntries(["eye","stature","lift","scale","tint","sheet"].map(t=>[t,e.getUniformLocation(m,t)])),u=e.getExtension("EXT_texture_filter_anisotropic");e.useProgram(m),e.uniform1i(o.sheet,0),e.useProgram(a.program);let s=!1;function c(t,{w:r,h:f}){const T=Object.assign(document.createElement("canvas"),{width:r,height:f}),i=T.getContext("2d");return i.scale(r/1e3,r/1e3),i.textBaseline="alphabetic",t.draw(i,1e3,1e3*t.h/t.w),T}function A(t,r){e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),e.texSubImage2D(e.TEXTURE_2D,0,r.x,r.y,e.RGBA,e.UNSIGNED_BYTE,t),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1)}function D(t){const{prints:r}=n[t],f=arranged(r,p),T=[],i=e.createTexture(),v=e.createVertexArray();e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,i),e.texStorage2D(e.TEXTURE_2D,8,e.RGBA8,p,f.high),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),u&&e.texParameterf(e.TEXTURE_2D,u.TEXTURE_MAX_ANISOTROPY_EXT,b(16,e.getParameter(u.MAX_TEXTURE_MAX_ANISOTROPY_EXT))),r.forEach((R,U)=>{const _=f[U],L=corners(R),{light:M=1,glow:I=0,fall:S=.3}=R;A(c(R,_),_);const z=[_.x+.5,_.x+_.w-.5].map(E=>E/p),B=[_.y+.5,_.y+_.h-.5].map(E=>E/f.high),N=E=>[...L[E],z[E%2],B[E>>1],M,I,E%2?1:-1,E<2?1:-1,S];for(const E of[0,2,1,1,2,3])T.push(...N(E))}),e.generateMipmap(e.TEXTURE_2D),e.bindVertexArray(v),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array(T),e.STATIC_DRAW);for(const[R,U,_]of[[0,3,0],[1,4,12],[2,3,28]])e.enableVertexAttribArray(R),e.vertexAttribPointer(R,U,e.FLOAT,!1,40,_);e.bindVertexArray(null);const y={texture:i,vao:v,spots:f,count:6*r.length};return x.set(t,y),s||G().then(()=>{s=!0,e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,i),r.forEach((R,U)=>A(c(R,f[U]),f[U])),e.generateMipmap(e.TEXTURE_2D),d()}),y}return{draw({room:t,camera:r,zoom:f,lift:T}){if(!n[t])return;const{texture:i,vao:v,count:y}=x.get(t)??D(t);e.useProgram(m),e.uniform4f(o.eye,...r.slice(0,4)),e.uniform1f(o.stature,r[4]),e.uniform1f(o.lift,T),e.uniform2f(o.scale,...f),e.uniform3f(o.tint,...n[t].tint),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,i),e.bindVertexArray(v),e.drawArrays(e.TRIANGLES,0,y),e.bindVertexArray(null),e.useProgram(a.program)},redraw(t,r,f){const{prints:T}=n[t],i=T.findIndex(y=>y.name===r),v=x.get(t);T[i].draw=f,v&&(e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,v.texture),A(c(T[i],v.spots[i]),v.spots[i]),e.generateMipmap(e.TEXTURE_2D))}}}
